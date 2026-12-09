"""Read-only calendar with the drinking windows (B.8.11).

The events are computed from the stock on every request and never stored; the
rules for which wines make an event, and the privacy limits on the text, are in
``drinking.py``. Only all-day events on 1 January exist, so the time zone
matters for one thing: where "today" and the edges of a query fall.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.event import async_track_time_change
from homeassistant.util import dt as dt_util

from .const import DOMAIN, NAME, SIGNAL_CHANGED
from .runtime import WineInventory, WineInventoryConfigEntry


async def async_setup_entry(
    hass: HomeAssistant,
    entry: WineInventoryConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the calendar."""
    async_add_entities([WineInventoryCalendar(entry.runtime_data)])


class WineInventoryCalendar(CalendarEntity):
    """All-day events on the days the drinking status of wines changes."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_translation_key = "drinking_windows"
    _attr_icon = "mdi:calendar-clock"

    def __init__(self, inventory: WineInventory) -> None:
        """Describe the calendar."""
        self._inventory = inventory
        # Fixed by the specification, independent of the system language.
        self.entity_id = f"calendar.{DOMAIN}_drinking_windows"
        self._attr_unique_id = f"{DOMAIN}_drinking_windows"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, DOMAIN)},
            name=NAME,
            entry_type=DeviceEntryType.SERVICE,
        )

    def _events(self) -> list[CalendarEvent]:
        events = []
        for item in self._inventory.drinking_events():
            day = date(item["year"], 1, 1)
            events.append(
                CalendarEvent(
                    start=day,
                    end=day + timedelta(days=1),
                    summary=item["summary"],
                    description=item["description"],
                    uid=item["uid"],
                )
            )
        return events

    @property
    def event(self) -> CalendarEvent | None:
        """Return the running event of today or the next one.

        ``end`` of an all-day event is exclusive, so the event of 1 January is
        over on 2 January; ``_events`` is sorted by year, so the first hit is
        the right one.
        """
        today = dt_util.now().date()
        for event in self._events():
            if event.end > today:
                return event
        return None

    async def async_get_events(
        self, hass: HomeAssistant, start_date: datetime, end_date: datetime
    ) -> list[CalendarEvent]:
        """Return the events whose day overlaps the range.

        The calendar trigger asks for short windows such as 23:50 to 00:05, so
        an all-day event counts from local midnight to the next midnight.
        """
        return [
            event
            for event in self._events()
            if event.start_datetime_local < end_date
            and event.end_datetime_local > start_date
        ]

    async def async_added_to_hass(self) -> None:
        """Follow changes of the stock and of the date."""

        @callback
        def refresh(*_: object) -> None:
            self.async_write_ha_state()

        self.async_on_remove(
            async_dispatcher_connect(self.hass, SIGNAL_CHANGED, refresh)
        )
        self.async_on_remove(
            async_track_time_change(self.hass, refresh, hour=0, minute=0, second=1)
        )

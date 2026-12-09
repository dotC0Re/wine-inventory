"""Sensors with bottle counts (B.8, B.8.8, B.8.11, B.8.12).

The state is always a number of bottles. Attributes stay numbers, with two
exceptions that carry a short list (``most_urgent`` of the drinking sensors,
``bottles`` of the opened-bottle sensor); both are listed in
``_unrecorded_attributes`` so that they never reach the recorder database.
All of them refresh on every change of the data and daily at 00:00:01.
"""

from __future__ import annotations

from datetime import datetime
from typing import Any

from homeassistant.components.sensor import SensorEntity, SensorStateClass
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.event import async_track_time_change

from .const import DOMAIN, NAME, SIGNAL_CHANGED
from .runtime import WineInventory, WineInventoryConfigEntry


async def async_setup_entry(
    hass: HomeAssistant,
    entry: WineInventoryConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the sensors."""
    async_add_entities(
        WineInventorySensor(entry.runtime_data, key, summary_key, icon)
        for key, summary_key, icon in (
            ("bottles", "bottles", "mdi:bottle-wine"),
            ("priority", "priority_bottles", "mdi:glass-wine"),
        )
    )
    async_add_entities([WineInventoryConsumedSensor(entry.runtime_data)])
    async_add_entities(
        WineInventoryDrinkingSensor(entry.runtime_data, status, icon)
        for status, icon in (
            ("ready", "mdi:glass-wine"),
            ("due_soon", "mdi:clock-alert-outline"),
            ("past_window", "mdi:alert-circle-outline"),
        )
    )
    async_add_entities(
        WineInventoryOpenSensor(entry.runtime_data, key, icon)
        for key, icon in (
            ("open_bottles", "mdi:bottle-wine-outline"),
            ("open_overdue", "mdi:bottle-wine"),
        )
    )


class WineInventorySensor(SensorEntity):
    """One number from the summary of the stock."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(
        self, inventory: WineInventory, key: str, summary_key: str, icon: str
    ) -> None:
        """Describe the sensor."""
        self._inventory = inventory
        self._summary_key = summary_key
        # Fixed by the specification, independent of the system language.
        self.entity_id = f"sensor.{DOMAIN}_{key}"
        self._attr_unique_id = f"{DOMAIN}_{key}"
        self._attr_translation_key = key
        self._attr_icon = icon
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, DOMAIN)},
            name=NAME,
            entry_type=DeviceEntryType.SERVICE,
        )

    @property
    def native_value(self) -> int:
        """Return the current number of bottles."""
        return self._inventory.summary()[self._summary_key]

    async def async_added_to_hass(self) -> None:
        """Follow changes of the stock and of the date."""

        @callback
        def changed(revision: int) -> None:
            self.async_write_ha_state()

        @callback
        def new_day(now: datetime) -> None:
            # A new year changes which bottles have priority, and the
            # consumed count and the days of opened bottles also change with
            # the date. ``async_track_time_change`` uses Home Assistant's own
            # time zone, so the "day" is the local one. One second past
            # midnight, so that the new date is surely the current one.
            self.async_write_ha_state()

        self.async_on_remove(
            async_dispatcher_connect(self.hass, SIGNAL_CHANGED, changed)
        )
        self.async_on_remove(
            async_track_time_change(self.hass, new_day, hour=0, minute=0, second=1)
        )


class WineInventoryConsumedSensor(WineInventorySensor):
    """Bottles consumed in the current local year (B.8.8).

    A measurement like the other two: the value falls at the turn of the year
    and when an entry is deleted, which a total would misread.
    """

    def __init__(self, inventory: WineInventory) -> None:
        """Describe the sensor."""
        super().__init__(inventory, "consumed_this_year", "", "mdi:glass-fragile")

    @property
    def native_value(self) -> int:
        """Return the bottles of all reasons."""
        return sum(self._inventory.consumed_this_year().values())

    @property
    def extra_state_attributes(self) -> dict[str, int]:
        """Return the bottles by reason, numbers only."""
        return self._inventory.consumed_this_year()


class WineInventoryDrinkingSensor(WineInventorySensor):
    """Unreserved bottles in one drinking status (B.8.11)."""

    # The list of the most urgent wines stays out of the recorder.
    _unrecorded_attributes = frozenset({"most_urgent"})

    def __init__(self, inventory: WineInventory, status: str, icon: str) -> None:
        """Describe the sensor."""
        super().__init__(inventory, status, "", icon)
        self._status = status

    @property
    def native_value(self) -> int:
        """Return the unreserved bottles with the status."""
        return self._inventory.drinking_overview()[self._status]["bottles"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return the number of wines and the most urgent ones."""
        counted = self._inventory.drinking_overview()[self._status]
        attributes: dict[str, Any] = {"wines": counted["wines"]}
        if "most_urgent" in counted:
            attributes["most_urgent"] = counted["most_urgent"]
        return attributes


class WineInventoryOpenSensor(WineInventorySensor):
    """Opened bottles, or those past their usual keeping time (B.8.12).

    ``open_bottles`` counts the records, ``open_overdue`` those in the state
    ``past``. Without records both are 0. The new day matters here as well: a
    bottle changes its state at midnight.
    """

    # The list of the opened bottles stays out of the recorder.
    _unrecorded_attributes = frozenset({"bottles"})

    def __init__(self, inventory: WineInventory, key: str, icon: str) -> None:
        """Describe the sensor."""
        super().__init__(inventory, key, "", icon)
        self._count_key = "count" if key == "open_bottles" else "overdue"

    @property
    def native_value(self) -> int:
        """Return the number of records, or of those past their time."""
        return self._inventory.open_overview()[self._count_key]

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        """Return up to ten opened bottles with their days and state."""
        if self._count_key != "count":
            return None
        return {"bottles": self._inventory.open_overview()["bottles"]}

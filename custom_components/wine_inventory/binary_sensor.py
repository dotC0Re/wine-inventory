"""The cellar climate problem sensor (B.8.13).

The monitor around ``ClimateRule`` (``climate.py``): it follows the chosen
sensors by state changes (no polling), asks the rule for the status and sets
one timer for the next time the status can change without a reading. It owns
everything that touches Home Assistant (restore after a restart, renamed
entities, the repair issue); the decisions about ranges, delays and hysteresis
are made in the rule.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime
from typing import Any

from homeassistant.components.binary_sensor import (
    BinarySensorDeviceClass,
    BinarySensorEntity,
)
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.event import (
    async_track_point_in_utc_time,
    async_track_state_change_event,
)
from homeassistant.helpers.restore_state import RestoreEntity
from homeassistant.helpers.start import async_at_started
from homeassistant.util import dt as dt_util

from .climate import (
    HUMIDITY,
    TEMPERATURE,
    ClimateConfig,
    ClimateRule,
    climate_configured,
    parse_reading,
)
from .const import (
    CLIMATE_PROBLEM_UNIQUE_ID,
    CLIMATE_WARNING_DATA,
    CONF_CLIMATE_ENABLED_AT,
    CONF_CLIMATE_HUMIDITY_ENTITY,
    CONF_CLIMATE_TEMPERATURE_ENTITY,
    DOMAIN,
    ISSUE_CLIMATE_ENTITY_MISSING,
    NAME,
    SIGNAL_CLIMATE_OPTIONS,
    SIGNAL_CLIMATE_WARNING,
)
from .runtime import WineInventoryConfigEntry


async def async_setup_entry(
    hass: HomeAssistant,
    entry: WineInventoryConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the problem sensor, only while the climate is configured."""
    if climate_configured(entry.options):
        async_add_entities([ClimateProblemBinarySensor(entry)])


def _restored_active(raw: Any) -> dict[str, datetime]:
    """Read the ``active`` attribute of a stored state; bad items are skipped.

    The attribute comes back from the state machine's storage, which an older
    release or a user may have changed, so nothing in it is trusted.
    """
    result: dict[str, datetime] = {}
    if not isinstance(raw, list):
        return result
    for item in raw:
        if not isinstance(item, dict):
            continue
        since = dt_util.parse_datetime(str(item.get("since") or ""))
        reason = item.get("reason")
        if since is not None and isinstance(reason, str):
            result[reason] = since
    return result


class ClimateProblemBinarySensor(RestoreEntity, BinarySensorEntity):
    """On while the cellar is out of range or a sensor has no data."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_translation_key = "climate_problem"
    _attr_device_class = BinarySensorDeviceClass.PROBLEM
    # The start times change only with the state and would only add rows to
    # the recorder; ``since`` is not part of the history (B.8.13).
    _unrecorded_attributes = frozenset({"since", "active"})

    def __init__(self, entry: WineInventoryConfigEntry) -> None:
        """Describe the sensor."""
        self._entry = entry
        self.entity_id = f"binary_sensor.{CLIMATE_PROBLEM_UNIQUE_ID}"
        self._attr_unique_id = CLIMATE_PROBLEM_UNIQUE_ID
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, DOMAIN)},
            name=NAME,
            entry_type=DeviceEntryType.SERVICE,
        )
        self._rule: ClimateRule | None = None
        self._reason: str | None = None
        self._since: datetime | None = None
        self._active: tuple[tuple[str, datetime], ...] = ()
        self._unsubscribe: Callable[[], None] | None = None
        self._cancel_timer: Callable[[], None] | None = None
        # Renamed source sensors (old ID -> new ID) until the options apply them.
        self._renames: dict[str, str] = {}

    @property
    def is_on(self) -> bool:
        """Return whether there is a problem and the warning is on."""
        return self._reason is not None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return the reason, the start and the last valid values."""
        rule = self._rule
        temperature = rule.temperature if rule else None
        humidity = rule.humidity if rule else None
        return {
            "reason": self._reason,
            "since": self._since.isoformat() if self._since else None,
            "active": [
                {"reason": reason, "since": since.isoformat()}
                for reason, since in self._active
            ],
            "temperature": None if temperature is None else round(temperature, 1),
            "humidity": None if humidity is None else round(humidity, 1),
            "warning": rule.warning if rule else True,
        }

    async def async_added_to_hass(self) -> None:
        """Restore the state, read the sensors and follow them."""
        now = dt_util.utcnow()
        config = ClimateConfig.from_options(self._entry.options)
        # The switch publishes its state here; it may not exist yet (default on).
        warning = self.hass.data.get(CLIMATE_WARNING_DATA, True)
        self._rule = ClimateRule(config, now, warning)
        # Restore comes before the first reading: ``restore`` must run before
        # ``feed``, so a running problem keeps its start across a restart.
        if (last := await self.async_get_last_state()) is not None:
            since = dt_util.parse_datetime(last.attributes.get("since") or "")
            enabled = dt_util.parse_datetime(
                str(self._entry.options.get(CONF_CLIMATE_ENABLED_AT) or "")
            )
            # A problem from before the climate was last switched on is over
            # (``climate_enabled_at``): the sensors or the ranges may be new.
            fresh = enabled is None or last.last_updated >= enabled
            if last.state == "on" and fresh:
                self._rule.restore(
                    last.attributes.get("reason"),
                    since,
                    _restored_active(last.attributes.get("active")),
                )
        self._subscribe(config)
        self._read_all(now)
        self._update(now)

        @callback
        def warning_changed(on: bool) -> None:
            self._at(lambda rule, now: rule.set_warning(on, now))

        @callback
        def options_changed() -> None:
            self._options_changed()

        self.async_on_remove(
            async_dispatcher_connect(self.hass, SIGNAL_CLIMATE_WARNING, warning_changed)
        )
        self.async_on_remove(
            async_dispatcher_connect(self.hass, SIGNAL_CLIMATE_OPTIONS, options_changed)
        )
        # The switch may have restored its state while this entity waited for
        # its own last state, before the signal above was connected.
        if (on := self.hass.data.get(CLIMATE_WARNING_DATA, True)) != self._rule.warning:
            warning_changed(on)
        self.async_on_remove(self._release)
        # At boot the source sensors of other integrations may not exist yet;
        # looking for missing ones earlier would raise a false repair issue.
        self.async_on_remove(async_at_started(self.hass, self._started))
        self.async_on_remove(
            self.hass.bus.async_listen(
                er.EVENT_ENTITY_REGISTRY_UPDATED, self._registry_updated
            )
        )

    @callback
    def _release(self) -> None:
        if self._unsubscribe:
            self._unsubscribe()
            self._unsubscribe = None
        if self._cancel_timer:
            self._cancel_timer()
            self._cancel_timer = None

    def _entity_ids(self, config: ClimateConfig) -> list[str]:
        return [e for e in (config.temperature_entity, config.humidity_entity) if e]

    def _subscribe(self, config: ClimateConfig) -> None:
        if self._unsubscribe:
            self._unsubscribe()
        self._unsubscribe = async_track_state_change_event(
            self.hass, self._entity_ids(config), self._state_changed
        )

    def _read(self, kind: str, entity_id: str | None, now: datetime) -> None:
        if self._rule is None or entity_id is None:
            return
        state = self.hass.states.get(entity_id)
        value = (
            parse_reading(
                kind, state.state, state.attributes.get("unit_of_measurement")
            )
            if state
            else None
        )
        self._rule.feed(kind, value, now)

    def _read_all(self, now: datetime) -> None:
        config = self._rule.config  # type: ignore[union-attr]
        self._read(TEMPERATURE, config.temperature_entity, now)
        self._read(HUMIDITY, config.humidity_entity, now)

    @callback
    def _state_changed(self, event: Event) -> None:
        if self._rule is None:
            return
        entity_id = event.data["entity_id"]
        config = self._rule.config
        kind = TEMPERATURE if entity_id == config.temperature_entity else HUMIDITY
        self._at(lambda rule, now: self._read(kind, entity_id, now))
        self._check_missing()

    @callback
    def _at(self, change: Callable[[ClimateRule, datetime], None]) -> None:
        """Apply a change to the rule, then update the state once."""
        if self._rule is None:
            return
        now = dt_util.utcnow()
        change(self._rule, now)
        self._update(now)

    @callback
    def _update(self, now: datetime) -> None:
        """Evaluate, schedule the next check and write the state.

        The single place that evaluates the rule. The timer is replaced on
        every call, so there is at most one pending; it is what turns a value
        that stayed outside into a problem when no new reading arrives.
        """
        rule = self._rule
        assert rule is not None
        status = rule.evaluate(now)
        self._reason, self._since = status.reason, status.since
        self._active = status.active
        if self._cancel_timer:
            self._cancel_timer()
            self._cancel_timer = None
        if (when := rule.next_check(now)) is not None:
            self._cancel_timer = async_track_point_in_utc_time(
                self.hass, self._timer, when
            )
        if self.hass is not None and self.platform is not None:
            self.async_write_ha_state()

    @callback
    def _timer(self, now: datetime) -> None:
        self._cancel_timer = None
        self._update(dt_util.utcnow())

    @callback
    def _options_changed(self) -> None:
        """Apply new ranges, delay and sensors without a reload.

        Changing only a range, the delay or one of two sensors keeps a running
        problem and its start (B.8.13). Only switching the climate on or off
        reloads the entry (the one exception to F-20).
        """
        rule = self._rule
        if rule is None:
            return
        config = ClimateConfig.from_options(self._entry.options)
        now = dt_util.utcnow()
        old = rule.config
        renamed = frozenset(
            kind
            for kind, before, after in (
                (TEMPERATURE, old.temperature_entity, config.temperature_entity),
                (HUMIDITY, old.humidity_entity, config.humidity_entity),
            )
            if before is not None and self._renames.get(before) == after
        )
        self._renames.clear()
        rule.set_config(config, now, renamed)
        if (old.temperature_entity, old.humidity_entity) != (
            config.temperature_entity,
            config.humidity_entity,
        ):
            self._subscribe(config)
            self._read_all(now)
        self._update(now)
        self._check_missing()

    @callback
    def _started(self, hass: HomeAssistant) -> None:
        self._check_missing()

    @callback
    def _registry_updated(self, event: Event) -> None:
        data = event.data
        old = data.get("old_entity_id")
        renamed = (
            data.get("action") == "update"
            and old
            and self._rule is not None
            and self._follow_rename(old, data["entity_id"])
        )
        if not renamed:  # otherwise the options update re-checks once applied
            self._check_missing()

    def _follow_rename(self, old: str, new: str) -> bool:
        """Store the new ID of a renamed source sensor in the options.

        The options listener applies it live and keeps a running problem.
        ``_renames`` tells ``_options_changed`` that the changed ID is the
        same sensor, so its state is kept instead of starting empty. Returns
        whether the rename concerned a chosen sensor.
        """
        options = dict(self._entry.options)
        changed = False
        for key in (CONF_CLIMATE_TEMPERATURE_ENTITY, CONF_CLIMATE_HUMIDITY_ENTITY):
            if options.get(key) == old:
                options[key] = new
                changed = True
        if changed:
            self._renames[old] = new
        if changed:
            self.hass.config_entries.async_update_entry(self._entry, options=options)
        return changed

    @callback
    def _check_missing(self) -> None:
        """Raise the repair issue while a chosen entity no longer exists.

        Missing means: no state and no registry entry. A sensor that is only
        unavailable is not missing; that is the ``no_data`` problem. The issue
        carries no entity ID, because placeholders are not translated (B.8.13).
        """
        if self._rule is None or not self.hass.is_running:
            return
        registry = er.async_get(self.hass)
        missing = [
            entity_id
            for entity_id in self._entity_ids(self._rule.config)
            if self.hass.states.get(entity_id) is None
            and registry.async_get(entity_id) is None
        ]
        if missing:
            ir.async_create_issue(
                self.hass,
                DOMAIN,
                ISSUE_CLIMATE_ENTITY_MISSING,
                is_fixable=False,
                severity=ir.IssueSeverity.WARNING,
                translation_key=ISSUE_CLIMATE_ENTITY_MISSING,
            )
        else:
            ir.async_delete_issue(self.hass, DOMAIN, ISSUE_CLIMATE_ENTITY_MISSING)

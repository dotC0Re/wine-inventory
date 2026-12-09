"""The warning switch of the cellar climate (B.8.13).

The switch holds no logic of its own. It keeps its state in ``hass.data`` and
sends a signal, and the problem sensor (``binary_sensor.py``) applies it to the
rule. The state goes out twice (data and signal) because either entity can
finish loading first.
"""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.restore_state import RestoreEntity

from .climate import climate_configured
from .const import (
    CLIMATE_WARNING_DATA,
    CLIMATE_WARNING_UNIQUE_ID,
    DOMAIN,
    NAME,
    SIGNAL_CLIMATE_WARNING,
)
from .runtime import WineInventoryConfigEntry


async def async_setup_entry(
    hass: HomeAssistant,
    entry: WineInventoryConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the switch, only while the climate is configured."""
    if climate_configured(entry.options):
        async_add_entities([ClimateWarningSwitch()])


class ClimateWarningSwitch(RestoreEntity, SwitchEntity):
    """Off: the problem sensor stays off, values and chart stay visible."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_translation_key = "climate_warning"
    _attr_icon = "mdi:bell-ring-outline"
    _attr_is_on = True

    def __init__(self) -> None:
        """Describe the switch."""
        self.entity_id = f"switch.{CLIMATE_WARNING_UNIQUE_ID}"
        self._attr_unique_id = CLIMATE_WARNING_UNIQUE_ID
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, DOMAIN)},
            name=NAME,
            entry_type=DeviceEntryType.SERVICE,
        )

    async def async_added_to_hass(self) -> None:
        """Restore the state and tell the problem sensor.

        Anything but ``off`` restores to on, so an unavailable or unknown last
        state (and a first start) leaves the warning on, the safe default.
        """
        if (last := await self.async_get_last_state()) is not None:
            self._attr_is_on = last.state != "off"
        self._publish()

    def _publish(self) -> None:
        # Both ways: the data for a sensor that loads later, the signal for one
        # that is already listening.
        self.hass.data[CLIMATE_WARNING_DATA] = bool(self._attr_is_on)
        async_dispatcher_send(self.hass, SIGNAL_CLIMATE_WARNING, self._attr_is_on)

    async def async_turn_on(self, **kwargs: Any) -> None:
        """Switch the warning on; a value outside starts its delay anew."""
        self._attr_is_on = True
        self._publish()
        self.async_write_ha_state()

    async def async_turn_off(self, **kwargs: Any) -> None:
        """Switch the warning off; the problem sensor turns off."""
        self._attr_is_on = False
        self._publish()
        self.async_write_ha_state()

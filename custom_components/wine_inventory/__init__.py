"""Wine Inventory: household wine stock for Home Assistant.

Scaffold only. The behaviour is specified in docs/spezifikation.md; stage 1
adds storage, the panel, the WebSocket API, sensors and the adjust action.
"""

from __future__ import annotations

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Wine Inventory from a config entry."""
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry."""
    return True

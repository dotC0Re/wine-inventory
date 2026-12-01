"""Config flow for Wine Inventory."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from .const import CONF_CREATE_EMPTY, DOMAIN, NAME
from .storage import InventoryStorage


class WineInventoryConfigFlow(ConfigFlow, domain=DOMAIN):
    """Set up the single Wine Inventory instance."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Confirm the first setup, or ask about data that already exists."""
        if await InventoryStorage(self.hass).async_has_data():
            return await self.async_step_takeover()
        if user_input is not None:
            return self.async_create_entry(title=NAME, data={CONF_CREATE_EMPTY: True})
        return self.async_show_form(step_id="user")

    async def async_step_takeover(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Take over the existing stock after confirmation (B.4).

        Declining means cancelling the flow; the data is never touched here.
        """
        if user_input is not None:
            return self.async_create_entry(title=NAME, data={})
        return self.async_show_form(step_id="takeover")

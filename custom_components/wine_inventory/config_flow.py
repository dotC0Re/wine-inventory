"""Config flow for Wine Inventory."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import (
    CONF_AI_ENTITY,
    CONF_AI_FALLBACK_ENTITY,
    CONF_CREATE_EMPTY,
    DOMAIN,
    NAME,
)
from .storage import InventoryStorage

_AI_TASK_SELECTOR = selector.EntitySelector(
    selector.EntitySelectorConfig(domain="ai_task")
)

OPTIONS_SCHEMA = vol.Schema(
    {
        vol.Optional(CONF_AI_ENTITY): _AI_TASK_SELECTOR,
        vol.Optional(CONF_AI_FALLBACK_ENTITY): _AI_TASK_SELECTOR,
    }
)


class WineInventoryConfigFlow(ConfigFlow, domain=DOMAIN):
    """Set up the single Wine Inventory instance."""

    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        """Choose the AI Task entities for stage 2."""
        return WineInventoryOptionsFlow()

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


class WineInventoryOptionsFlow(OptionsFlow):
    """Choose the AI Task entity and an optional fallback (B.8.3).

    The commands read the options on every call, so a change applies at once
    without a reload; a reload would also discard the undo entries.
    """

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Show and check the form."""
        errors: dict[str, str] = {}
        if user_input is not None:
            primary = user_input.get(CONF_AI_ENTITY)
            fallback = user_input.get(CONF_AI_FALLBACK_ENTITY)
            if fallback and not primary:
                errors[CONF_AI_FALLBACK_ENTITY] = "fallback_without_primary"
            elif fallback and fallback == primary:
                errors[CONF_AI_FALLBACK_ENTITY] = "same_entity"
            else:
                options = {
                    key: value
                    for key, value in user_input.items()
                    if key in (CONF_AI_ENTITY, CONF_AI_FALLBACK_ENTITY) and value
                }
                return self.async_create_entry(data=options)
        return self.async_show_form(
            step_id="init",
            data_schema=self.add_suggested_values_to_schema(
                OPTIONS_SCHEMA, user_input or self.config_entry.options
            ),
            errors=errors,
        )

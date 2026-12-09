"""Config flow for Wine Inventory.

The flow sets up the single instance and asks before taking over existing data
(B.4). The options flow chooses the AI Task entities (B.8.3) and the cellar
climate (B.8.13). It checks the form only; what the options mean is decided by
``climate`` and ``ai``.
"""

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
from homeassistant.util import dt as dt_util

from .climate import ClimateConfig, climate_configured, from_celsius, to_celsius
from .const import (
    CLIMATE_DELAY_LIMITS,
    CLIMATE_HUMIDITY_LIMITS,
    CLIMATE_TEMPERATURE_LIMITS,
    CONF_AI_ENTITY,
    CONF_AI_FALLBACK_ENTITY,
    CONF_CLIMATE_DELAY_MINUTES,
    CONF_CLIMATE_ENABLED_AT,
    CONF_CLIMATE_HUMIDITY_ENTITY,
    CONF_CLIMATE_HUMIDITY_MAX,
    CONF_CLIMATE_HUMIDITY_MIN,
    CONF_CLIMATE_TEMPERATURE_ENTITY,
    CONF_CLIMATE_TEMPERATURE_MAX,
    CONF_CLIMATE_TEMPERATURE_MIN,
    CONF_CREATE_EMPTY,
    DOMAIN,
    MIN_HUMIDITY_RANGE,
    MIN_TEMPERATURE_RANGE,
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

_AI_KEYS = (CONF_AI_ENTITY, CONF_AI_FALLBACK_ENTITY)
_CLIMATE_KEYS = (
    CONF_CLIMATE_TEMPERATURE_ENTITY,
    CONF_CLIMATE_HUMIDITY_ENTITY,
    CONF_CLIMATE_TEMPERATURE_MIN,
    CONF_CLIMATE_TEMPERATURE_MAX,
    CONF_CLIMATE_HUMIDITY_MIN,
    CONF_CLIMATE_HUMIDITY_MAX,
    CONF_CLIMATE_DELAY_MINUTES,
    CONF_CLIMATE_ENABLED_AT,
)


def _number(unit: str, low: float, high: float, step: float) -> selector.NumberSelector:
    return selector.NumberSelector(
        selector.NumberSelectorConfig(
            min=low,
            max=high,
            step=step,
            mode=selector.NumberSelectorMode.BOX,
            unit_of_measurement=unit,
        )
    )


class WineInventoryConfigFlow(ConfigFlow, domain=DOMAIN):
    """Set up the single Wine Inventory instance."""

    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        """Choose the AI Task entities and the cellar climate."""
        return WineInventoryOptionsFlow()

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Confirm the first setup, or ask about data that already exists.

        ``CONF_CREATE_EMPTY`` in the entry is the only permission to start with
        an empty stock; the setup refuses a missing store without it (B.4).
        Only one entry is possible, so a second call aborts in Home Assistant.
        """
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
    """Menu: AI capture (B.8.3) and cellar climate (B.8.13).

    Each step merges into the options. The commands read the options on every
    call, so a change applies at once without a reload; a reload would also
    discard the undo entries. Only switching the climate on or off reloads.
    """

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Choose what to set up."""
        return self.async_show_menu(step_id="init", menu_options=["ai", "climate"])

    async def async_step_ai(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Show and check the AI form.

        A fallback needs a primary and must differ from it (E-03). The step
        replaces only the AI keys and keeps the other options, such as the
        climate ones; a cleared field is removed, not stored empty.
        """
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
                    for key, value in self.config_entry.options.items()
                    if key not in _AI_KEYS
                }
                options.update(
                    {key: user_input[key] for key in _AI_KEYS if user_input.get(key)}
                )
                return self.async_create_entry(data=options)
        return self.async_show_form(
            step_id="ai",
            data_schema=self.add_suggested_values_to_schema(
                OPTIONS_SCHEMA, user_input or self.config_entry.options
            ),
            errors=errors,
        )

    async def async_step_climate(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Show and check the cellar climate form.

        The user enters ranges in the unit of Home Assistant; they are stored
        in °C (B.8.13). The fields keep the user's input after an error, so a
        wrong number does not cost the rest of the form.
        """
        unit = self.hass.config.units.temperature_unit
        errors: dict[str, str] = {}
        if user_input is not None:
            errors = self._climate_errors(user_input, unit)
            if not errors:
                return self.async_create_entry(
                    data=self._merged_climate(user_input, unit)
                )
        current = ClimateConfig.from_options(self.config_entry.options)
        defaults: dict[str, Any] = {
            CONF_CLIMATE_TEMPERATURE_MIN: round(
                from_celsius(current.temperature_min, unit), 1
            ),
            CONF_CLIMATE_TEMPERATURE_MAX: round(
                from_celsius(current.temperature_max, unit), 1
            ),
            CONF_CLIMATE_HUMIDITY_MIN: current.humidity_min,
            CONF_CLIMATE_HUMIDITY_MAX: current.humidity_max,
            CONF_CLIMATE_DELAY_MINUTES: current.delay_minutes,
        }
        if user_input is not None:
            defaults.update(
                {key: user_input[key] for key in defaults if key in user_input}
            )
            suggested = user_input
        else:
            suggested = {
                CONF_CLIMATE_TEMPERATURE_ENTITY: current.temperature_entity,
                CONF_CLIMATE_HUMIDITY_ENTITY: current.humidity_entity,
            }
        # Wide bounds in the selector; the exact 0 to 30 °C check is ours.
        wide_low = round(from_celsius(-30.0, unit), 1)
        wide_high = round(from_celsius(60.0, unit), 1)
        humidity_low, humidity_high = CLIMATE_HUMIDITY_LIMITS
        delay_low, delay_high = CLIMATE_DELAY_LIMITS
        schema = vol.Schema(
            {
                vol.Optional(CONF_CLIMATE_TEMPERATURE_ENTITY): selector.EntitySelector(
                    selector.EntitySelectorConfig(
                        domain="sensor", device_class="temperature"
                    )
                ),
                vol.Optional(CONF_CLIMATE_HUMIDITY_ENTITY): selector.EntitySelector(
                    selector.EntitySelectorConfig(
                        domain="sensor", device_class="humidity"
                    )
                ),
                vol.Optional(
                    CONF_CLIMATE_TEMPERATURE_MIN,
                    default=defaults[CONF_CLIMATE_TEMPERATURE_MIN],
                ): _number(unit, wide_low, wide_high, 0.1),
                vol.Optional(
                    CONF_CLIMATE_TEMPERATURE_MAX,
                    default=defaults[CONF_CLIMATE_TEMPERATURE_MAX],
                ): _number(unit, wide_low, wide_high, 0.1),
                vol.Optional(
                    CONF_CLIMATE_HUMIDITY_MIN,
                    default=defaults[CONF_CLIMATE_HUMIDITY_MIN],
                ): _number("%", humidity_low, humidity_high, 1),
                vol.Optional(
                    CONF_CLIMATE_HUMIDITY_MAX,
                    default=defaults[CONF_CLIMATE_HUMIDITY_MAX],
                ): _number("%", humidity_low, humidity_high, 1),
                vol.Optional(
                    CONF_CLIMATE_DELAY_MINUTES,
                    default=defaults[CONF_CLIMATE_DELAY_MINUTES],
                ): _number("min", delay_low, delay_high, 1),
            }
        )
        return self.async_show_form(
            step_id="climate",
            data_schema=self.add_suggested_values_to_schema(schema, suggested),
            errors=errors,
        )

    @staticmethod
    def _temperature_c(user_input: dict[str, Any], key: str, unit: str) -> float | None:
        value = user_input.get(key)
        return None if value is None else to_celsius(float(value), unit)

    def _climate_errors(self, user_input: dict[str, Any], unit: str) -> dict[str, str]:
        """Check the form; every key names the field of its error.

        Temperatures are checked in °C, after conversion, against 0 to 30 °C.
        The tolerance of 0.01 absorbs the rounding of the one-decimal inputs
        in °F, so the displayed limit itself is accepted. The range errors go
        on the upper field, and only if that field has no error of its own.
        The shortest range is twice the hysteresis of the rule (B.8.13).
        """
        errors: dict[str, str] = {}
        low = self._temperature_c(user_input, CONF_CLIMATE_TEMPERATURE_MIN, unit)
        high = self._temperature_c(user_input, CONF_CLIMATE_TEMPERATURE_MAX, unit)
        limit_low, limit_high = CLIMATE_TEMPERATURE_LIMITS
        for key, value in (
            (CONF_CLIMATE_TEMPERATURE_MIN, low),
            (CONF_CLIMATE_TEMPERATURE_MAX, high),
        ):
            if value is not None and not limit_low - 0.01 <= value <= limit_high + 0.01:
                errors[key] = "climate_value_out_of_bounds"
        if (
            low is not None
            and high is not None
            and low >= high
            and CONF_CLIMATE_TEMPERATURE_MAX not in errors
        ):
            errors[CONF_CLIMATE_TEMPERATURE_MAX] = "climate_range_invalid"
        elif (
            low is not None
            and high is not None
            and CONF_CLIMATE_TEMPERATURE_MAX not in errors
            and high - low < MIN_TEMPERATURE_RANGE - 0.01
        ):
            errors[CONF_CLIMATE_TEMPERATURE_MAX] = "climate_range_too_narrow"
        humidity_low = user_input.get(CONF_CLIMATE_HUMIDITY_MIN)
        humidity_high = user_input.get(CONF_CLIMATE_HUMIDITY_MAX)
        limit_low, limit_high = CLIMATE_HUMIDITY_LIMITS
        for key, value in (
            (CONF_CLIMATE_HUMIDITY_MIN, humidity_low),
            (CONF_CLIMATE_HUMIDITY_MAX, humidity_high),
        ):
            if value is not None and not limit_low <= value <= limit_high:
                errors[key] = "climate_value_out_of_bounds"
        if (
            humidity_low is not None
            and humidity_high is not None
            and humidity_low >= humidity_high
            and CONF_CLIMATE_HUMIDITY_MAX not in errors
        ):
            errors[CONF_CLIMATE_HUMIDITY_MAX] = "climate_range_invalid"
        elif (
            humidity_low is not None
            and humidity_high is not None
            and CONF_CLIMATE_HUMIDITY_MAX not in errors
            and humidity_high - humidity_low < MIN_HUMIDITY_RANGE
        ):
            errors[CONF_CLIMATE_HUMIDITY_MAX] = "climate_range_too_narrow"
        delay = user_input.get(CONF_CLIMATE_DELAY_MINUTES)
        delay_low, delay_high = CLIMATE_DELAY_LIMITS
        if delay is not None and not delay_low <= delay <= delay_high:
            errors[CONF_CLIMATE_DELAY_MINUTES] = "climate_value_out_of_bounds"
        return errors

    def _merged_climate(self, user_input: dict[str, Any], unit: str) -> dict[str, Any]:
        """Merge the checked form into the options; ranges are stored in °C."""
        options = {
            key: value
            for key, value in self.config_entry.options.items()
            if key not in _CLIMATE_KEYS
        }
        # The options are rebuilt from the old ones without the climate keys,
        # so a field that was left out is cleared, not kept.
        # Clearing the temperature sensor switches the climate off, and the
        # humidity sensor goes with it.
        if user_input.get(CONF_CLIMATE_TEMPERATURE_ENTITY):
            for key in (CONF_CLIMATE_TEMPERATURE_ENTITY, CONF_CLIMATE_HUMIDITY_ENTITY):
                if user_input.get(key):
                    options[key] = user_input[key]
        for key in (CONF_CLIMATE_TEMPERATURE_MIN, CONF_CLIMATE_TEMPERATURE_MAX):
            if (value := self._temperature_c(user_input, key, unit)) is not None:
                options[key] = round(value, 2)
        for key in (CONF_CLIMATE_HUMIDITY_MIN, CONF_CLIMATE_HUMIDITY_MAX):
            if user_input.get(key) is not None:
                options[key] = float(user_input[key])
        if user_input.get(CONF_CLIMATE_DELAY_MINUTES) is not None:
            options[CONF_CLIMATE_DELAY_MINUTES] = int(
                user_input[CONF_CLIMATE_DELAY_MINUTES]
            )
        # Remember when the climate was switched on, so that a problem stored
        # before a switch-off is not restored (M-4).
        before = self.config_entry.options
        if climate_configured(options):
            options[CONF_CLIMATE_ENABLED_AT] = (
                before.get(CONF_CLIMATE_ENABLED_AT)
                if climate_configured(before)
                else None
            ) or dt_util.utcnow().isoformat()
        return options

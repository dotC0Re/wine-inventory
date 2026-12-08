"""Wine Inventory: household wine stock for Home Assistant.

The behaviour is specified in docs/specification.md. This module sets the
integration up: the panel, the card, the actions and the config entry. The
loaded stock and the only path that changes it are in ``runtime``.
"""

from __future__ import annotations

import hashlib
import logging
import time
from decimal import Decimal
from pathlib import Path
from typing import Any, Final

import voluptuous as vol
from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import (
    Context,
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    SupportsResponse,
)
from homeassistant.exceptions import (
    ConfigEntryError,
    HomeAssistantError,
    ServiceValidationError,
    Unauthorized,
)
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.typing import ConfigType

from . import websocket_api
from .climate import climate_configured
from .const import (
    CARD_COMPONENT,
    CARD_STATIC_URL,
    CLIMATE_PROBLEM_UNIQUE_ID,
    CLIMATE_WARNING_UNIQUE_ID,
    CONF_CREATE_EMPTY,
    DOMAIN,
    ISSUE_ACQUISITION_LOG_NEARLY_FULL,
    ISSUE_CLIMATE_ENTITY_MISSING,
    ISSUE_DATA_UNAVAILABLE,
    ISSUE_LOG_NEARLY_FULL,
    PANEL_COMPONENT,
    PANEL_ICON,
    PANEL_TITLE_DE,
    PANEL_TITLE_EN,
    PANEL_URL_PATH,
    SERVICE_ADJUST,
    SERVICE_FINISH,
    SERVICE_LIST,
    SERVICE_OPEN,
    SIGNAL_CLIMATE_OPTIONS,
    STATIC_URL,
)
from .inventory import (
    ACQUISITION_TYPES,
    ANY_LOCATION,
    ANY_VINTAGE,
    CONSUMPTION_REASONS,
    MAX_VALUE_CENTS,
    PRESERVATIONS,
    STATUSES,
    WINE_TYPES,
    Inventory,
    InventoryError,
    normalize_text,
)
from .knowledge import KNOWLEDGE_DIR, LOCAL_DB_RELATIVE, load_knowledge
from .runtime import WineInventory, WineInventoryConfigEntry, async_get_inventory
from .storage import InventoryStorage, StorageUnreadableError

_LOGGER = logging.getLogger(__name__)

# The names of the package root: setup, the facade and what tests patch.
__all__ = [
    "BUNDLE_PATH",
    "CARD_BUNDLE_PATH",
    "CONFIG_SCHEMA",
    "KNOWLEDGE_DIR",
    "PLATFORMS",
    "WineInventory",
    "WineInventoryConfigEntry",
    "async_get_inventory",
    "async_remove_entry",
    "async_setup",
    "async_setup_entry",
    "async_unload_entry",
]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
PLATFORMS: Final = [
    Platform.SENSOR,
    Platform.CALENDAR,
    Platform.BINARY_SENSOR,
    Platform.SWITCH,
]
BUNDLE_PATH: Path = Path(__file__).parent / "frontend" / f"{PANEL_COMPONENT}.js"
CARD_BUNDLE_PATH: Path = Path(__file__).parent / "frontend" / f"{CARD_COMPONENT}.js"

# --- Action wine_inventory.adjust ---------------------------------------------


def _whole_number(value: Any) -> int:
    """Accept whole numbers; number selectors may send them as floats."""
    if isinstance(value, float) and value.is_integer():
        return int(value)
    if isinstance(value, int) and not isinstance(value, bool):
        return value
    raise vol.Invalid("expected a whole number")


def _euros_to_cents(value: Any) -> int:
    """Read a price in euros, 0 to 100,000 with at most two decimals, as cents."""
    if isinstance(value, bool) or not isinstance(value, int | float | str):
        raise vol.Invalid("expected a price in euros")
    try:
        euros = Decimal(str(value).strip())
        # Signalling NaN and huge exponents raise here, not at the parse.
        cents = euros * 100
        # A tiny value underflows to zero and would pass as a free bottle.
        if (
            not cents.is_finite()
            or cents != cents.to_integral_value()
            or (cents == 0 and euros != 0)
        ):
            raise vol.Invalid("at most two decimals")
    except ArithmeticError as err:
        raise vol.Invalid("expected a price in euros") from err
    if not 0 <= cents <= MAX_VALUE_CENTS:
        raise vol.Invalid("price from 0 to 100000 euros")
    return int(cents)


def _narrowing_needs_name(data: dict[str, Any]) -> dict[str, Any]:
    for key in ("vintage", "location"):
        if key in data and "name" not in data:
            raise vol.Invalid(f"{key} can only be used together with name")
    return data


ADJUST_SCHEMA: Final = vol.All(
    vol.Schema(
        {
            vol.Required("delta"): _whole_number,
            vol.Optional("wine_id"): cv.string,
            vol.Optional("name"): cv.string,
            vol.Optional("vintage"): vol.Any(None, _whole_number),
            vol.Optional("location"): cv.string,
            vol.Optional("reason"): vol.In(CONSUMPTION_REASONS),
            vol.Optional("note"): cv.string,
            vol.Optional("source_type"): vol.In(ACQUISITION_TYPES),
            vol.Optional("source"): cv.string,
            vol.Optional("price"): _euros_to_cents,
            vol.Optional("origin_note"): cv.string,
        }
    ),
    cv.has_at_least_one_key("wine_id", "name"),
    cv.has_at_most_one_key("wine_id", "name"),
    _narrowing_needs_name,
)


OPEN_SCHEMA: Final = vol.All(
    vol.Schema(
        {
            vol.Optional("wine_id"): cv.string,
            vol.Optional("name"): cv.string,
            vol.Optional("vintage"): vol.Any(None, _whole_number),
            vol.Optional("location"): cv.string,
            vol.Optional("withdraw", default=True): cv.boolean,
            vol.Optional("preservation"): vol.In(PRESERVATIONS),
            vol.Optional("note"): cv.string,
        }
    ),
    cv.has_at_least_one_key("wine_id", "name"),
    cv.has_at_most_one_key("wine_id", "name"),
    _narrowing_needs_name,
)

FINISH_SCHEMA: Final = vol.All(
    vol.Schema(
        {
            vol.Optional("wine_id"): cv.string,
            vol.Optional("name"): cv.string,
            vol.Optional("vintage"): vol.Any(None, _whole_number),
            vol.Optional("location"): cv.string,
        }
    ),
    cv.has_at_least_one_key("wine_id", "name"),
    cv.has_at_most_one_key("wine_id", "name"),
    _narrowing_needs_name,
)


async def _async_check_caller(hass: HomeAssistant, context: Context) -> None:
    """Refuse read-only users; automations have no user and may book."""
    if context.user_id is None:
        return
    user = await hass.auth.async_get_user(context.user_id)
    if user is None or not websocket_api.can_write(user):
        raise Unauthorized(context=context)


async def _async_handle_adjust(call: ServiceCall) -> None:
    await _async_check_caller(call.hass, call.context)
    if (inventory := async_get_inventory(call.hass)) is None:
        raise ServiceValidationError(
            translation_domain=DOMAIN, translation_key="not_loaded"
        )
    try:
        await inventory.async_adjust(
            call.data["delta"],
            wine_id=call.data.get("wine_id"),
            name=call.data.get("name"),
            vintage=call.data.get("vintage", ANY_VINTAGE),
            location=call.data.get("location", ANY_LOCATION),
            reason=call.data.get("reason"),
            note=call.data.get("note"),
            booked_by=call.context.user_id,
            source_type=call.data.get("source_type"),
            source=call.data.get("source"),
            price_cents=call.data.get("price"),
            origin_note=call.data.get("origin_note"),
        )
    except InventoryError as err:
        raise _service_error(err) from err


def _service_error(err: InventoryError) -> HomeAssistantError:
    """Turn a rejected request into the error of an action."""
    error = (
        HomeAssistantError if err.code == "storage_error" else ServiceValidationError
    )
    return error(
        translation_domain=DOMAIN,
        translation_key=err.key,
        translation_placeholders=err.placeholders,
    )


async def _async_handle_open(call: ServiceCall) -> None:
    await _async_check_caller(call.hass, call.context)
    if (inventory := async_get_inventory(call.hass)) is None:
        raise ServiceValidationError(
            translation_domain=DOMAIN, translation_key="not_loaded"
        )
    try:
        await inventory.async_open(
            wine_id=call.data.get("wine_id"),
            name=call.data.get("name"),
            vintage=call.data.get("vintage", ANY_VINTAGE),
            location=call.data.get("location", ANY_LOCATION),
            withdraw=call.data["withdraw"],
            preservation=call.data.get("preservation"),
            note=call.data.get("note"),
            user_id=call.context.user_id,
        )
    except InventoryError as err:
        raise _service_error(err) from err


async def _async_handle_finish(call: ServiceCall) -> None:
    await _async_check_caller(call.hass, call.context)
    if (inventory := async_get_inventory(call.hass)) is None:
        raise ServiceValidationError(
            translation_domain=DOMAIN, translation_key="not_loaded"
        )
    try:
        await inventory.async_finish_oldest(
            wine_id=call.data.get("wine_id"),
            name=call.data.get("name"),
            vintage=call.data.get("vintage", ANY_VINTAGE),
            location=call.data.get("location", ANY_LOCATION),
            user_id=call.context.user_id,
        )
    except InventoryError as err:
        raise _service_error(err) from err


# --- Action wine_inventory.list (B.12, V-03) ------------------------------------

LIST_SCHEMA: Final = vol.Schema(
    {
        vol.Optional("status"): vol.All(cv.ensure_list, [vol.In(STATUSES)]),
        vol.Optional("wine_type"): vol.All(cv.ensure_list, [vol.In(WINE_TYPES)]),
        vol.Optional("in_stock", default=True): cv.boolean,
        # Compared like a name (B.5.2); empty lists the wines without a place.
        vol.Optional("location"): cv.string,
        # All of them must match, compared like names (B.8.12).
        vol.Optional("tags"): vol.All(cv.ensure_list, [cv.string]),
        # Only wines with an opened bottle.
        vol.Optional("open"): cv.boolean,
    }
)


async def _async_handle_list(call: ServiceCall) -> ServiceResponse:
    """Return wines in priority order; reading is open to every user."""
    if (inventory := async_get_inventory(call.hass)) is None:
        raise ServiceValidationError(
            translation_domain=DOMAIN, translation_key="not_loaded"
        )
    view = inventory.view()
    statuses = set(call.data.get("status") or STATUSES)
    types = set(call.data.get("wine_type") or WINE_TYPES)
    place = normalize_text(call.data["location"]) if "location" in call.data else None
    wanted_tags = {normalize_text(tag) for tag in call.data.get("tags", [])}
    only_open = call.data.get("open", False)
    wines = [
        wine
        for wine in view["wines"]
        if wine["status"] in statuses
        and wine["wine_type"] in types
        and (wine["quantity"] > 0 or not call.data["in_stock"])
        and (place is None or normalize_text(wine["location"]) == place)
        and wanted_tags <= {normalize_text(tag) for tag in wine["tags"]}
        and (not only_open or wine["open_bottles"])
    ]
    return {
        "as_of_year": view["as_of_year"],
        "bottles": sum(wine["quantity"] for wine in wines),
        "wines": wines,
    }


# --- Setup ---------------------------------------------------------------------


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register what exists once per Home Assistant run."""
    websocket_api.async_register_commands(hass)
    hass.services.async_register(
        DOMAIN, SERVICE_ADJUST, _async_handle_adjust, schema=ADJUST_SCHEMA
    )
    hass.services.async_register(
        DOMAIN, SERVICE_OPEN, _async_handle_open, schema=OPEN_SCHEMA
    )
    hass.services.async_register(
        DOMAIN, SERVICE_FINISH, _async_handle_finish, schema=FINISH_SCHEMA
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_LIST,
        _async_handle_list,
        schema=LIST_SCHEMA,
        supports_response=SupportsResponse.ONLY,
    )
    # The URL changes with the content, so browsers may cache the file.
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(STATIC_URL, str(BUNDLE_PATH), True),
            StaticPathConfig(CARD_STATIC_URL, str(CARD_BUNDLE_PATH), True),
        ]
    )
    return True


def _data_unavailable(hass: HomeAssistant) -> ConfigEntryError:
    """Raise a repair issue and return the error that stops the setup."""
    ir.async_create_issue(
        hass,
        DOMAIN,
        ISSUE_DATA_UNAVAILABLE,
        is_fixable=False,
        severity=ir.IssueSeverity.ERROR,
        translation_key=ISSUE_DATA_UNAVAILABLE,
    )
    return ConfigEntryError(
        translation_domain=DOMAIN, translation_key=ISSUE_DATA_UNAVAILABLE
    )


async def _async_load_or_create(
    hass: HomeAssistant, entry: ConfigEntry, storage: InventoryStorage
) -> Inventory:
    """Load the stock; create an empty one on the very first setup only."""
    try:
        stock = await storage.async_load()
    except StorageUnreadableError as err:
        _LOGGER.error("The stored stock cannot be read: %s", err)
        raise _data_unavailable(hass) from err

    if stock is None:
        if not entry.data.get(CONF_CREATE_EMPTY):
            raise _data_unavailable(hass)
        stock = Inventory()
        try:
            await storage.async_save(stock)
        except InventoryError as err:
            raise ConfigEntryError(
                translation_domain=DOMAIN, translation_key="storage_error"
            ) from err

    if CONF_CREATE_EMPTY in entry.data:
        hass.config_entries.async_update_entry(
            entry,
            data={k: v for k, v in entry.data.items() if k != CONF_CREATE_EMPTY},
        )
    return stock


def _bundle_hash(path: Path) -> str | None:
    try:
        return hashlib.sha256(path.read_bytes()).hexdigest()[:16]
    except FileNotFoundError:
        return None


async def _async_register_panel(hass: HomeAssistant) -> None:
    digest = await hass.async_add_executor_job(_bundle_hash, BUNDLE_PATH)
    if digest is None:
        _LOGGER.error("Panel not registered, bundle is missing: %s", BUNDLE_PATH)
        return
    german = hass.config.language.lower().startswith("de")
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL_PATH,
        webcomponent_name=PANEL_COMPONENT,
        sidebar_title=PANEL_TITLE_DE if german else PANEL_TITLE_EN,
        sidebar_icon=PANEL_ICON,
        module_url=f"{STATIC_URL}?v={digest}",
        require_admin=False,
    )


async def _async_register_card(
    hass: HomeAssistant, entry: WineInventoryConfigEntry
) -> None:
    """Load the dashboard card on every frontend page while set up (B.8.4)."""
    digest = await hass.async_add_executor_job(_bundle_hash, CARD_BUNDLE_PATH)
    if digest is None:
        _LOGGER.error("Card not registered, bundle is missing: %s", CARD_BUNDLE_PATH)
        return
    url = f"{CARD_STATIC_URL}?v={digest}"
    frontend.add_extra_js_url(hass, url)
    entry.async_on_unload(lambda: frontend.remove_extra_js_url(hass, url))


def _remove_climate_entities(hass: HomeAssistant) -> None:
    """Drop the climate entities and the issue while the climate is off (B.8.13)."""
    registry = er.async_get(hass)
    for platform, unique_id in (
        ("binary_sensor", CLIMATE_PROBLEM_UNIQUE_ID),
        ("switch", CLIMATE_WARNING_UNIQUE_ID),
    ):
        if entity_id := registry.async_get_entity_id(platform, DOMAIN, unique_id):
            registry.async_remove(entity_id)
    ir.async_delete_issue(hass, DOMAIN, ISSUE_CLIMATE_ENTITY_MISSING)


def _watch_climate_options(
    hass: HomeAssistant, entry: WineInventoryConfigEntry
) -> None:
    """Reload only when the climate is switched on or off; apply the rest live."""
    configured = climate_configured(entry.options)

    async def options_updated(
        hass: HomeAssistant, entry: WineInventoryConfigEntry
    ) -> None:
        if climate_configured(entry.options) != configured:
            await hass.config_entries.async_reload(entry.entry_id)
        else:
            async_dispatcher_send(hass, SIGNAL_CLIMATE_OPTIONS)

    entry.async_on_unload(entry.add_update_listener(options_updated))


async def async_setup_entry(
    hass: HomeAssistant, entry: WineInventoryConfigEntry
) -> bool:
    """Set up Wine Inventory from a config entry."""
    storage = InventoryStorage(hass)
    started = time.perf_counter()
    stock = await _async_load_or_create(hass, entry, storage)
    loaded = time.perf_counter()
    ir.async_delete_issue(hass, DOMAIN, ISSUE_DATA_UNAVAILABLE)
    knowledge = await hass.async_add_executor_job(
        load_knowledge,
        KNOWLEDGE_DIR,
        Path(hass.config.path(*LOCAL_DB_RELATIVE)),
    )
    entry.runtime_data = WineInventory(hass, storage, stock, knowledge)
    entry.runtime_data.setup_ms = {
        "storage_load": (loaded - started) * 1000,
        "knowledge_load": (time.perf_counter() - loaded) * 1000,
    }
    if not climate_configured(entry.options):
        _remove_climate_entities(hass)
    _watch_climate_options(hass, entry)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    await _async_register_panel(hass)
    await _async_register_card(hass, entry)
    return True


async def async_unload_entry(
    hass: HomeAssistant, entry: WineInventoryConfigEntry
) -> bool:
    """Unload a config entry."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    frontend.async_remove_panel(hass, PANEL_URL_PATH, warn_if_unknown=False)
    await entry.runtime_data.async_close()
    return True


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Keep the data (B.4); only drop the repair issues."""
    ir.async_delete_issue(hass, DOMAIN, ISSUE_DATA_UNAVAILABLE)
    ir.async_delete_issue(hass, DOMAIN, ISSUE_LOG_NEARLY_FULL)
    ir.async_delete_issue(hass, DOMAIN, ISSUE_ACQUISITION_LOG_NEARLY_FULL)
    ir.async_delete_issue(hass, DOMAIN, ISSUE_CLIMATE_ENTITY_MISSING)

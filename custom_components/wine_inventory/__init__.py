"""Wine Inventory: household wine stock for Home Assistant.

The behaviour is specified in docs/specification.md. This module sets the
integration up: the panel, the card, the actions and the config entry. The
loaded stock and the only path that changes it are in ``runtime``.

Two levels of setup: ``async_setup`` runs once per Home Assistant run and
registers what does not depend on the entry (WebSocket commands, actions,
static files). ``async_setup_entry`` runs per entry and may run again on a
reload, which discards the undo entries (F-20).
"""

from __future__ import annotations

import hashlib
import logging
import time
from pathlib import Path
from typing import Final

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryError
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
    SIGNAL_CLIMATE_OPTIONS,
    STATIC_URL,
)
from .errors import InventoryError
from .inventory import Inventory
from .knowledge import KNOWLEDGE_DIR, LOCAL_DB_RELATIVE, load_knowledge
from .runtime import WineInventory, WineInventoryConfigEntry, async_get_inventory
from .services import async_setup_services
from .storage import InventoryStorage, StorageUnreadableError

_LOGGER = logging.getLogger(__name__)

# The names Home Assistant looks up here (setup, schema, platforms) plus the
# few that tests patch through the package root. Everything else is imported
# from its own module.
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

# --- Setup ---------------------------------------------------------------------


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register what exists once per Home Assistant run."""
    websocket_api.async_register_commands(hass)
    async_setup_services(hass)
    # The URL changes with the content, so browsers may cache the file.
    # The panel and the dashboard card are two separate bundles (B.8.4).
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(STATIC_URL, str(BUNDLE_PATH), True),
            StaticPathConfig(CARD_STATIC_URL, str(CARD_BUNDLE_PATH), True),
        ]
    )
    return True


def _data_unavailable(hass: HomeAssistant) -> ConfigEntryError:
    """Create the repair issue and return the error that stops the setup.

    The caller raises the returned error. The issue stays until a later setup
    succeeds (B.4): the stored data is never replaced by an empty stock.
    """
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
    """Load the stock; create an empty one on the very first setup only.

    A missing or unreadable store stops the setup with a repair issue (B.4).
    Only the config flow of a first setup sets ``CONF_CREATE_EMPTY``, so a store
    that went missing later can never start as an empty stock. The marker is
    removed once it has been used.
    """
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
    """Return a short hash of a bundle for its URL, or ``None`` if it is missing.

    Reads a file, so it runs in the executor. The hash in the URL lets the
    browser cache the file for good and still load a new one after an update.
    """
    try:
        return hashlib.sha256(path.read_bytes()).hexdigest()[:16]
    except FileNotFoundError:
        return None


async def _async_register_panel(hass: HomeAssistant) -> None:
    """Add the sidebar panel for every user; a missing bundle only logs.

    ``require_admin`` is off: read-only users may open the panel, and the
    commands decide what each user may do (E-02). The title is chosen once,
    from the language of Home Assistant, when the panel is registered.
    """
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
    """Reload only when the climate is switched on or off; apply the rest live.

    A reload discards the undo entries (F-20), so it is the one exception;
    every other option is read on the next command or signalled to the climate
    entities (B.8.13).
    """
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
    """Set up Wine Inventory from a config entry.

    Order matters: the stock is loaded before anything else, so that an
    unreadable store stops the setup before a single entity or panel exists.
    The platforms are forwarded after ``runtime_data`` is set, because they read
    the stock while they are being added.
    """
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
    """Unload a config entry.

    ``async_close`` waits for a change in progress and refuses later ones, so
    an unload never cuts a save in half. The card is removed by the callback
    registered at setup.
    """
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

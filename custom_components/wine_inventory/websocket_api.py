"""WebSocket API, the contract between server and panel (B.8, B.8.1, B.8.3, B.8.4).

The schemas only name the keys. Values are checked by the domain logic, so
that every bad value is answered with ``invalid_input`` and an English
message. Every error also names a translation (key and placeholders) that
clients use to show the message in the language of the user.

A handler here only unpacks the payload, adds the identity of the caller and
calls ``WineInventory``. It holds no domain rule and takes no lock; both belong
to ``runtime`` and ``inventory``. Permissions are decided in ``_command``, once
for all commands.
"""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from functools import wraps
from typing import TYPE_CHECKING, Any

import voluptuous as vol
from homeassistant.auth.const import GROUP_ID_READ_ONLY
from homeassistant.auth.models import User
from homeassistant.components import websocket_api
from homeassistant.core import Context, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_connect

from . import advice, ai
from .climate import ClimateConfig, climate_configured, from_celsius
from .const import (
    CLIMATE_PROBLEM_UNIQUE_ID,
    CLIMATE_WARNING_UNIQUE_ID,
    DOMAIN,
    SIGNAL_CHANGED,
)
from .errors import InventoryError
from .knowledge import language_code
from .model import KEEP

if TYPE_CHECKING:
    from .runtime import WineInventory

type Handler = Callable[
    [WineInventory, User, dict[str, Any]], Awaitable[dict[str, Any]]
]


def can_write(user: User) -> bool:
    """Everyone who is signed in may write, except read-only users (B.8, E-02).

    Also used by the actions, so both interfaces agree on who may book.
    A user who is in the read-only group and in any other group may write.
    """
    return user.is_admin or any(group.id != GROUP_ID_READ_ONLY for group in user.groups)


@callback
def _send_error(
    connection: websocket_api.ActiveConnection,
    msg_id: int,
    error: InventoryError,
) -> None:
    """Answer with the contract code, the English text and a translation."""
    connection.send_error(
        msg_id,
        error.code,
        error.message,
        translation_key=error.key,
        translation_domain=DOMAIN,
        translation_placeholders=error.placeholders,
    )


@callback
def _loaded_inventory(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg_id: int
) -> WineInventory | None:
    """Return the stock or answer that the integration is not loaded."""
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        _send_error(
            connection,
            msg_id,
            InventoryError(
                "not_found", "Wine Inventory is not loaded.", key="not_loaded"
            ),
        )
        return None
    return entries[0].runtime_data


# Every command: its handler and the keys it declares. The handler gets a
# payload with these keys only; ``tests/test_websocket_api.py`` checks that it
# reads each one.
COMMANDS: dict[str, tuple[Handler, tuple[str, ...]]] = {}


def _command(
    name: str,
    *keys: str,
    write: bool = False,
    admin: bool = False,
) -> Callable[[Handler], websocket_api.const.WebSocketCommandHandler]:
    """Turn a handler into a command with permission and error handling.

    The handler gets the declared ``keys`` that the message carries as one
    ``payload`` dict, and nothing else.

    ``write`` refuses read-only users and ``admin`` refuses everyone but
    administrators (E-02). Both answer ``forbidden``. The permission is
    checked before the stock is looked up, so a refused call never reaches the
    domain. The schema accepts any value for a key (``object``): the domain
    checks the values and so answers every bad one with the same error shape.
    """

    def decorate(handler: Handler) -> websocket_api.const.WebSocketCommandHandler:
        COMMANDS[name] = (handler, keys)

        @wraps(handler)
        async def handle(
            hass: HomeAssistant,
            connection: websocket_api.ActiveConnection,
            msg: dict[str, Any],
        ) -> None:
            user = connection.user
            # Permission first: a refused call is recorded for the
            # diagnostics (code only) but never touches the stock.
            if (write and not can_write(user)) or (admin and not user.is_admin):
                denied = InventoryError(
                    "forbidden",
                    "You do not have permission for this.",
                    key="forbidden",
                )
                if entries := hass.config_entries.async_loaded_entries(DOMAIN):
                    entries[0].runtime_data.record_error(denied)
                _send_error(connection, msg["id"], denied)
                return
            if (inventory := _loaded_inventory(hass, connection, msg["id"])) is None:
                return
            try:
                payload = {key: msg[key] for key in keys if key in msg}
                result = await handler(inventory, user, payload)
            except InventoryError as err:
                # Codes only; an error that came through the change lock is
                # already marked and not counted twice.
                inventory.record_error(err)
                _send_error(connection, msg["id"], err)
                return
            except Exception as err:
                # Anything else is answered by Home Assistant as unknown_error;
                # the diagnostics still get its type (N-1).
                inventory.record_error(err)
                raise
            connection.send_result(msg["id"], result)

        schema = {
            vol.Required("type"): f"{DOMAIN}/{name}",
            **{vol.Optional(key): object for key in keys},
        }
        return websocket_api.websocket_command(schema)(
            websocket_api.async_response(handle)
        )

    return decorate


def _flag(payload: dict[str, Any], key: str, default: bool = False) -> bool:
    value = payload.get(key, default)
    if not isinstance(value, bool):
        raise InventoryError(
            "invalid_input",
            f"{key}: boolean required.",
            key="flag_required",
            placeholders={"field": key},
        )
    return value


@_command("list")
async def ws_list(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Return all wines, empty ones included, with status and totals."""
    return inventory.view()


@_command("suggest", "count", "wine_type", "tags", "location", "exclude")
async def ws_suggest(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Return the wines to open now and the open bottles; nothing is stored."""
    # A missing ``location`` is "any place"; ``null`` or an empty text is "no place".
    place = {"location": payload["location"]} if "location" in payload else {}
    return inventory.suggest(
        count=payload.get("count"),
        wine_type=payload.get("wine_type"),
        tags=payload.get("tags"),
        exclude=payload.get("exclude"),
        **place,
    )


@_command("create", "wine", "confirm_duplicate", "origin", write=True)
async def ws_create(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Add a wine; its bottles are an acquisition with an optional origin."""
    return await inventory.async_create(
        payload.get("wine"),
        confirm_duplicate=_flag(payload, "confirm_duplicate"),
        origin=payload.get("origin"),
        booked_by=user.id,
    )


@_command("save", "revision", "wine_id", "fields", "confirm_duplicate", write=True)
async def ws_save(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Change master data."""
    return await inventory.async_save(
        payload.get("revision"),
        payload.get("wine_id"),
        payload.get("fields"),
        confirm_duplicate=_flag(payload, "confirm_duplicate"),
    )


@_command(
    "adjust",
    "wine_id",
    "delta",
    "reason",
    "note",
    "source_type",
    "source",
    "price_cents",
    "origin_note",
    "at",
    write=True,
)
async def ws_adjust(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Add or remove bottles; both are logged (B.8.7, B.8.10).

    Unlike the action of the same name, the panel passes ``user_id``, so this
    booking can be undone by the user (B.5.5, F-04).
    """
    return await inventory.async_adjust(
        payload.get("delta"),
        wine_id=payload.get("wine_id"),
        reason=payload.get("reason"),
        note=payload.get("note"),
        user_id=user.id,
        booked_by=user.id,
        source_type=payload.get("source_type"),
        source=payload.get("source"),
        price_cents=payload.get("price_cents"),
        origin_note=payload.get("origin_note"),
        at=payload.get("at"),
    )


@_command("tag_rename", "revision", "from", "to", write=True)
async def ws_tag_rename(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Rename a tag on every wine; an existing target tag merges (B.8.12)."""
    return await inventory.async_tag_rename(
        payload.get("revision"), payload.get("from"), payload.get("to")
    )


@_command("tag_delete", "revision", "tag", write=True)
async def ws_tag_delete(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Remove a tag from every wine (B.8.12)."""
    return await inventory.async_tag_delete(payload.get("revision"), payload.get("tag"))


@_command(
    "open",
    "wine_id",
    "withdraw",
    "preservation",
    "note",
    "opened_at",
    write=True,
)
async def ws_open(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Open a bottle: a record and, by default, a withdrawal (B.8.12)."""
    return await inventory.async_open(
        wine_id=payload.get("wine_id"),
        withdraw=_flag(payload, "withdraw", True),
        preservation=payload.get("preservation"),
        note=payload.get("note"),
        opened_at=payload.get("opened_at"),
        user_id=user.id,
        booked_by=user.id,
    )


@_command(
    "opened_update",
    "revision",
    "entry_id",
    "preservation",
    "note",
    "opened_at",
    write=True,
)
async def ws_opened_update(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Change way of keeping, note and optionally the time of an opened bottle."""
    return await inventory.async_opened_update(
        payload.get("revision"),
        payload.get("entry_id"),
        payload.get("preservation"),
        payload.get("note"),
        user_id=user.id,
        opened_at=payload.get("opened_at"),
    )


@_command("opened_finish", "revision", "entry_id", write=True)
async def ws_opened_finish(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """End an opened bottle; the stock stays as it is."""
    return await inventory.async_opened_finish(
        payload.get("revision"), payload.get("entry_id"), user_id=user.id
    )


@_command("consumption", "wine_id")
async def ws_consumption(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Return the consumption log, newest first; of one wine if asked."""
    return inventory.consumption(payload.get("wine_id"))


@_command("acquisitions", "wine_id")
async def ws_acquisitions(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Return the acquisition log, newest first; of one wine if asked."""
    return inventory.acquisitions(payload.get("wine_id"))


@_command("acquisition_sources")
async def ws_acquisition_sources(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Return the known sources per type for suggestions (B.8.10)."""
    return inventory.acquisition_sources()


_HISTORY_FILTERS = (
    "direction",
    "year",
    "start",
    "end",
    "reason",
    "source_type",
    "wine_id",
    "query",
    "user_id",
)


@_command("history", *_HISTORY_FILTERS, "before", "limit")
async def ws_history(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Return the filtered history with totals and years (B.8.8)."""
    return await inventory.async_history(
        **{key: payload.get(key) for key in (*_HISTORY_FILTERS, "before", "limit")}
    )


@_command("history_csv", *_HISTORY_FILTERS, "language")
async def ws_history_csv(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Return the filtered history as a CSV file (B.8.8, H3)."""
    return await inventory.async_history_csv(
        language_code(payload.get("language")),
        **{key: payload.get(key) for key in _HISTORY_FILTERS},
    )


@_command("history_stats", "year", "start", "end")
async def ws_history_stats(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Return the statistics and the runway of the stock (B.8.9)."""
    return await inventory.async_history_stats(
        **{key: payload.get(key) for key in ("year", "start", "end")}
    )


@_command(
    "consumption_update",
    "revision",
    "entry_id",
    "reason",
    "note",
    "at",
    "rating",
    write=True,
)
async def ws_consumption_update(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Change reason, note and optionally the time of a consumption entry."""
    return await inventory.async_consumption_update(
        payload.get("revision"),
        payload.get("entry_id"),
        payload.get("reason"),
        payload.get("note"),
        user_id=user.id,
        at=payload.get("at"),
        rating=payload.get("rating", KEEP),
    )


@_command("consumption_delete", "revision", "entry_id", write=True)
async def ws_consumption_delete(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Delete a consumption entry; the stock stays as it is."""
    return await inventory.async_consumption_delete(
        payload.get("revision"), payload.get("entry_id"), user_id=user.id
    )


@_command(
    "acquisition_add",
    "revision",
    "wine_id",
    "count",
    "source_type",
    "source",
    "price_cents",
    "note",
    "at",
    write=True,
)
async def ws_acquisition_add(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Record the origin of bottles already in stock; the stock stays."""
    return await inventory.async_acquisition_add(
        payload.get("revision"),
        payload.get("wine_id"),
        payload.get("count"),
        source_type=payload.get("source_type"),
        source=payload.get("source"),
        price_cents=payload.get("price_cents"),
        note=payload.get("note"),
        at=payload.get("at"),
        user_id=user.id,
    )


@_command(
    "acquisition_update",
    "revision",
    "entry_id",
    "source_type",
    "source",
    "price_cents",
    "note",
    "at",
    write=True,
)
async def ws_acquisition_update(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Change type, source, price, note and optionally the time of an entry."""
    return await inventory.async_acquisition_update(
        payload.get("revision"),
        payload.get("entry_id"),
        payload.get("source_type"),
        payload.get("source"),
        payload.get("price_cents"),
        payload.get("note"),
        user_id=user.id,
        at=payload.get("at"),
    )


@_command("acquisition_delete", "revision", "entry_id", write=True)
async def ws_acquisition_delete(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Delete an acquisition entry; the stock stays as it is."""
    return await inventory.async_acquisition_delete(
        payload.get("revision"), payload.get("entry_id"), user_id=user.id
    )


@_command("set_quantity", "revision", "wine_id", "quantity", write=True)
async def ws_set_quantity(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Correct the quantity."""
    return await inventory.async_set_quantity(
        payload.get("revision"),
        payload.get("wine_id"),
        payload.get("quantity"),
        user_id=user.id,
    )


@_command("count", "wine_id", "quantity", "expected", write=True)
async def ws_count(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Record a stocktake of one wine; the stock must still be ``expected``."""
    return await inventory.async_count(
        payload.get("wine_id"),
        payload.get("quantity"),
        payload.get("expected"),
        user_id=user.id,
    )


@_command("delete", "revision", "wine_id", "with_history", write=True)
async def ws_delete(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Delete an empty wine; with a history it is archived unless told otherwise."""
    return await inventory.async_delete(
        payload.get("revision"),
        payload.get("wine_id"),
        with_history=_flag(payload, "with_history"),
    )


@_command("undo", "revision", write=True)
async def ws_undo(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Take back the own last booking.

    Answers ``undo_unavailable`` once anyone has changed anything since (B.5.5).
    """
    return await inventory.async_undo(payload.get("revision"), user_id=user.id)


@_command("export")
async def ws_export(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Return a backup of the stock.

    It only reads, so read-only users may export too.
    """
    return inventory.export()


@_command(
    "restore", "revision", "json", "json_gzip", "confirmed", write=True, admin=True
)
async def ws_restore(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Replace the stock with a backup; administrators only (E-02, B.4)."""
    return await inventory.async_restore(
        payload.get("revision"),
        payload.get("json"),
        confirmed=payload.get("confirmed"),
        json_gzip=payload.get("json_gzip"),
    )


@_command("settings")
async def ws_settings(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Return the AI Task entities and whether they can read photos."""
    return ai.settings(inventory.hass)


def _climate_entry(inventory: WineInventory) -> Any:
    """Return the loaded config entry, which holds the options, or ``None``."""
    entries = inventory.hass.config_entries.async_loaded_entries(DOMAIN)
    return entries[0] if entries else None


@_command("climate")
async def ws_climate(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Return the cellar climate setup, ranges in the unit of the user (B.8.13).

    The ranges are stored in °C and converted here, so that the panel shows
    them in the unit Home Assistant is set to. The entity IDs are looked up by
    unique ID, because the user may have renamed the entities.
    """
    hass = inventory.hass
    entry = _climate_entry(inventory)
    options = entry.options if entry else {}
    config = ClimateConfig.from_options(options)
    configured = climate_configured(options)
    unit = hass.config.units.temperature_unit
    registry = er.async_get(hass)

    def shown(value: float) -> float:
        return round(from_celsius(value, unit), 1)

    return {
        "configured": configured,
        "temperature_entity": config.temperature_entity,
        "humidity_entity": config.humidity_entity,
        "temperature_min": shown(config.temperature_min),
        "temperature_max": shown(config.temperature_max),
        "temperature_unit": unit,
        "humidity_min": config.humidity_min,
        "humidity_max": config.humidity_max,
        "delay_minutes": config.delay_minutes,
        "problem_entity": registry.async_get_entity_id(
            "binary_sensor", DOMAIN, CLIMATE_PROBLEM_UNIQUE_ID
        )
        if configured
        else None,
        "warning_entity": registry.async_get_entity_id(
            "switch", DOMAIN, CLIMATE_WARNING_UNIQUE_ID
        )
        if configured
        else None,
    }


@_command("climate_warning", "on", write=True)
async def ws_climate_warning(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Switch the warning of the cellar climate on or off (B.8.13).

    The call goes through the switch entity, with the context of the user, so
    that the logbook shows who did it and the entity's own rules apply.
    """
    if not isinstance(payload.get("on"), bool):
        raise InventoryError(
            "invalid_input",
            "on: boolean required.",
            key="flag_required",
            placeholders={"field": "on"},
        )
    hass = inventory.hass
    entry = _climate_entry(inventory)
    entity_id = (
        er.async_get(hass).async_get_entity_id(
            "switch", DOMAIN, CLIMATE_WARNING_UNIQUE_ID
        )
        if entry and climate_configured(entry.options)
        else None
    )
    if entity_id is None:
        raise InventoryError(
            "not_found",
            "The cellar climate is not set up.",
            key="climate_not_configured",
        )
    try:
        await hass.services.async_call(
            "switch",
            "turn_on" if payload["on"] else "turn_off",
            {"entity_id": entity_id},
            blocking=True,
            context=Context(user_id=user.id),
        )
    except HomeAssistantError as err:
        raise InventoryError(
            "not_found",
            "The cellar climate warning could not be switched.",
            key="climate_warning_failed",
        ) from err
    return {"on": payload["on"]}


@_command("analyze", "text", "images", "ai_entity", write=True)
async def ws_analyze(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Turn a text or label photos into suggestions; nothing is stored."""
    return await ai.async_analyze(
        inventory,
        text=payload.get("text"),
        images=payload.get("images"),
        ai_entity=payload.get("ai_entity"),
        user_id=user.id,
    )


@_command("import", "items", write=True)
async def ws_import(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Add and create wines in one change."""
    return await inventory.async_import(payload.get("items"), user_id=user.id)


@_command("enrich", "wine", "wine_id", "ai_entity", "language", "context", write=True)
async def ws_enrich(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Suggest supplementary data for one wine; nothing is stored."""
    return await advice.async_enrich(
        inventory,
        wine=payload.get("wine"),
        wine_id=payload.get("wine_id"),
        ai_entity=payload.get("ai_entity"),
        user_id=user.id,
        language=payload.get("language"),
        context=payload.get("context"),
    )


@_command("vocabulary", "language")
async def ws_vocabulary(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Return grape and region names for suggestions (B.8.6 part 3)."""
    return inventory.knowledge.vocabulary(language_code(payload.get("language")))


@_command("pair", "dish", "ai_entity", "language", write=True)
async def ws_pair(
    inventory: WineInventory, user: User, payload: dict[str, Any]
) -> dict[str, Any]:
    """Suggest wines in stock for a dish; nothing is stored."""
    return await advice.async_pair(
        inventory,
        dish=payload.get("dish"),
        ai_entity=payload.get("ai_entity"),
        user_id=user.id,
        language=payload.get("language"),
    )


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe"})
@callback
def ws_subscribe(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Send ``{revision}`` after every change.

    The subscription is independent of the config entry and survives a reload.
    The revision is only a signal: clients load the data again with ``list``.
    """
    if _loaded_inventory(hass, connection, msg["id"]) is None:
        return

    @callback
    def forward(revision: int) -> None:
        connection.send_message(
            websocket_api.event_message(msg["id"], {"revision": revision})
        )

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(
        hass, SIGNAL_CHANGED, forward
    )
    connection.send_result(msg["id"])


@callback
def async_register_commands(hass: HomeAssistant) -> None:
    """Register every command once; called from ``async_setup``.

    Registration is per Home Assistant run, not per config entry. A command
    that arrives while no entry is loaded is answered with ``not_loaded``.
    """
    for command in (
        ws_list,
        ws_suggest,
        ws_subscribe,
        ws_create,
        ws_save,
        ws_adjust,
        ws_consumption,
        ws_acquisitions,
        ws_acquisition_sources,
        ws_acquisition_add,
        ws_acquisition_update,
        ws_acquisition_delete,
        ws_tag_rename,
        ws_tag_delete,
        ws_open,
        ws_opened_update,
        ws_opened_finish,
        ws_history,
        ws_history_csv,
        ws_history_stats,
        ws_consumption_update,
        ws_consumption_delete,
        ws_set_quantity,
        ws_count,
        ws_delete,
        ws_undo,
        ws_export,
        ws_restore,
        ws_settings,
        ws_climate,
        ws_climate_warning,
        ws_analyze,
        ws_import,
        ws_enrich,
        ws_pair,
        ws_vocabulary,
    ):
        websocket_api.async_register_command(hass, command)

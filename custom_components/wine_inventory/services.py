"""The actions adjust, open, finish, list and suggest (B.12, V-03, V-27).

The actions are the interface for automations, scripts and Assist, next to the
WebSocket commands of the panel. They validate the shape of the call with
voluptuous, check the caller and hand over to ``WineInventory``; the rules are
the same as for the panel and live in ``inventory``. Differences: the actions
need no revision (they are relative or read-only) and their bookings leave no
undo entry (F-04).
"""

from __future__ import annotations

from typing import Any, Final

import voluptuous as vol
from homeassistant.core import (
    Context,
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    SupportsResponse,
)
from homeassistant.exceptions import (
    HomeAssistantError,
    ServiceValidationError,
    Unauthorized,
)
from homeassistant.helpers import config_validation as cv

from . import websocket_api
from .const import (
    DOMAIN,
    SERVICE_ADJUST,
    SERVICE_FINISH,
    SERVICE_LIST,
    SERVICE_OPEN,
    SERVICE_SUGGEST,
)
from .errors import InventoryError
from .identity import normalize_text
from .model import (
    ACQUISITION_TYPES,
    ANY_LOCATION,
    ANY_VINTAGE,
    CONSUMPTION_REASONS,
    PRESERVATIONS,
    STATUSES,
    WINE_TYPES,
)
from .runtime import async_get_inventory
from .validation import euros_to_cents

# --- Action wine_inventory.adjust ---------------------------------------------


def _whole_number(value: Any) -> int:
    """Accept whole numbers; number selectors may send them as floats."""
    if isinstance(value, float) and value.is_integer():
        return int(value)
    if isinstance(value, int) and not isinstance(value, bool):
        return value
    raise vol.Invalid("expected a whole number")


def _euros_to_cents(value: Any) -> int:
    """Read a price in euros as cents; a refusal becomes a schema error."""
    try:
        return euros_to_cents(value)
    except ValueError as err:
        raise vol.Invalid(str(err)) from err


def _narrowing_needs_name(data: dict[str, Any]) -> dict[str, Any]:
    """Allow ``vintage`` and ``location`` only to narrow a lookup by name.

    With a ``wine_id`` there is nothing to narrow, and a silently ignored key
    would hide a mistake in the automation.
    """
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
    """Refuse read-only users; automations have no user and may book.

    A call without ``user_id`` comes from an automation, a script or the
    system and is trusted like one: Home Assistant already decided who may
    edit those. The same ``can_write`` as in the panel applies otherwise (E-02).
    """
    if context.user_id is None:
        return
    user = await hass.auth.async_get_user(context.user_id)
    if user is None or not websocket_api.can_write(user):
        raise Unauthorized(context=context)


async def _async_handle_adjust(call: ServiceCall) -> None:
    # ``booked_by`` only names the person in the log. ``user_id`` is left out
    # on purpose: an action books no undo entry (F-04).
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
    """Turn a rejected request into the error of an action.

    A failed save is a fault of the system (``HomeAssistantError``, logged).
    Everything else is the caller's input or state, and
    ``ServiceValidationError`` shows it in the automation trace without a
    stack trace in the log. The text comes from ``translations/`` by key.
    """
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
            booked_by=call.context.user_id,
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
    """Return wines in priority order; reading is open to every user.

    The filters are cumulative. The text filters compare like names (B.5.2),
    so case and spacing do not matter. ``in_stock`` defaults to true
    and leaves out empty wines.
    """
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


# --- Action wine_inventory.suggest (B.8.14, V-27) ----------------------------------

SUGGEST_SCHEMA: Final = vol.Schema(
    {
        vol.Optional("count"): _whole_number,
        vol.Optional("wine_type"): vol.In(WINE_TYPES),
        vol.Optional("tags"): vol.All(cv.ensure_list, [cv.string]),
        # Compared like a name (B.5.2); empty means the wines without a place.
        vol.Optional("location"): cv.string,
        vol.Optional("exclude"): vol.All(cv.ensure_list, [cv.string]),
    }
)


async def _async_handle_suggest(call: ServiceCall) -> ServiceResponse:
    """Return the wines to open now and the open bottles; reading is open to all.

    The rules are those of the panel's command; the answer also names the wines.
    """
    if (inventory := async_get_inventory(call.hass)) is None:
        raise ServiceValidationError(
            translation_domain=DOMAIN, translation_key="not_loaded"
        )
    fields = {
        key: call.data[key]
        for key in ("count", "wine_type", "tags", "exclude")
        if key in call.data
    }
    if "location" in call.data:
        fields["location"] = call.data["location"]
    try:
        return inventory.suggest(details=True, **fields)
    except InventoryError as err:
        raise _service_error(err) from err


def async_setup_services(hass: HomeAssistant) -> None:
    """Register the actions once per Home Assistant run.

    They are registered in ``async_setup``, not per config entry, so that an
    automation sees them even while the entry reloads; a call then answers
    ``not_loaded``. ``list`` and ``suggest`` return data
    (``SupportsResponse.ONLY``).
    """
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
    hass.services.async_register(
        DOMAIN,
        SERVICE_SUGGEST,
        _async_handle_suggest,
        schema=SUGGEST_SCHEMA,
        supports_response=SupportsResponse.ONLY,
    )

"""AI capture through ``ai_task.generate_data`` (B.7, B.8.3).

The integration never talks to an AI provider itself. Text and photos go to
the AI Task entity only: they are not stored, not logged and never part of an
error message. The answer is untrusted; every value passes the rules of B.3
before it reaches the panel as an editable suggestion. Nothing is stored here.

This module is the Home Assistant side: it picks the entity, checks that the
call can work and maps every failure to one error. What is sent and how the
answer is checked is pure code in ``capture.py``. A photo or pasted text may
carry written instructions, so the model is never given a tool or an action
to call: its only way to act is the structured answer, and that only fills an
editable preview that the user must confirm (B.7).
"""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, Final

from homeassistant.const import ATTR_SUPPORTED_FEATURES, STATE_UNAVAILABLE
from homeassistant.core import Context, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util

from .attachments import image_attachments
from .capture import (
    Image,
    ai_unavailable,
    answer_data,
    answer_unusable,
    instructions,
    invalid,
    parse_input,
    sanitize_item,
    structure,
)
from .const import CONF_AI_ENTITY, CONF_AI_FALLBACK_ENTITY, DOMAIN
from .model import MAX_IMPORT_ITEMS

if TYPE_CHECKING:
    from .runtime import WineInventory

_LOGGER = logging.getLogger(__name__)

AI_TASK_DOMAIN: Final = "ai_task"
AI_TASK_SERVICE: Final = "generate_data"
# ai_task.AITaskEntityFeature.SUPPORT_ATTACHMENTS. Importing ai_task would load
# conversation and its dependencies, which this integration does not need.
SUPPORT_ATTACHMENTS: Final = 2
AI_TIMEOUT: Final = 60
TASK_NAME: Final = "Wine Inventory capture"

ENTITY_CHOICES: Final = {"primary": CONF_AI_ENTITY, "fallback": CONF_AI_FALLBACK_ENTITY}


# --- Settings ------------------------------------------------------------------


@callback
def _options(hass: HomeAssistant) -> Mapping[str, Any]:
    # The integration has one config entry; the options are read live, so a
    # change in the options flow applies to the next call without a reload.
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    return entries[0].options if entries else {}


@callback
def supports_attachments(hass: HomeAssistant, entity_id: str | None) -> bool:
    """Tell whether an AI Task entity can take photos.

    The live state is asked first. A disabled or not yet started entity has no
    state, so the registry entry is the fallback; without either, the answer
    is no, and the panel hides the photo button.
    """
    if entity_id is None:
        return False
    features = None
    if (state := hass.states.get(entity_id)) is not None:
        features = state.attributes.get(ATTR_SUPPORTED_FEATURES)
    if features is None and (entry := er.async_get(hass).async_get(entity_id)):
        features = entry.supported_features
    return isinstance(features, int) and bool(features & SUPPORT_ATTACHMENTS)


@callback
def settings(hass: HomeAssistant) -> dict[str, Any]:
    """Return the result of the ``settings`` command."""
    options = _options(hass)
    primary = options.get(CONF_AI_ENTITY)
    fallback = options.get(CONF_AI_FALLBACK_ENTITY)
    return {
        "ai_entity": primary,
        "ai_fallback_entity": fallback,
        "photo": {
            "primary": supports_attachments(hass, primary),
            "fallback": supports_attachments(hass, fallback),
        },
    }


# --- Input ---------------------------------------------------------------------


def entity_for(hass: HomeAssistant, choice: Any) -> str:
    """Return the configured entity for ``primary`` or ``fallback``.

    The client names a role, never an entity ID, so it cannot make the server
    call an arbitrary entity. Raises ``unknown_value``, ``fallback_not_configured``
    or ``ai_not_configured``. The confirmation before a cloud fallback (E-03)
    is the panel's job; the server only resolves the choice.
    """
    if not isinstance(choice, str) or choice not in ENTITY_CHOICES:
        raise invalid("unknown_value", "AI entity: unknown value.", field="ai_entity")
    entity_id = _options(hass).get(ENTITY_CHOICES[choice])
    if entity_id:
        return entity_id
    if choice == "fallback":
        raise invalid(
            "fallback_not_configured", "No fallback AI Task entity is set up."
        )
    raise invalid("ai_not_configured", "No AI Task entity is set up.")


# --- Command -------------------------------------------------------------------


@callback
def ensure_available(hass: HomeAssistant, entity_id: str) -> None:
    """Refuse a call when the entity or the ``ai_task`` action is missing.

    A cheap early check, so that the user gets ``ai_unavailable`` at once and
    not after the time limit. The ``ai_task`` integration is not a dependency
    (it is optional), hence the look at the action instead of an import.
    """
    state = hass.states.get(entity_id)
    if (
        state is None
        or state.state == STATE_UNAVAILABLE
        or not hass.services.has_service(AI_TASK_DOMAIN, AI_TASK_SERVICE)
    ):
        raise ai_unavailable()


async def async_generate_data(
    hass: HomeAssistant,
    entity_id: str,
    data: Mapping[str, Any],
    *,
    context: Context,
    images: list[Image] | None = None,
) -> Mapping[str, Any]:
    """Call the AI Task within the time limit and return the answered object.

    ``data`` holds ``task_name``, ``instructions`` and ``structure``. Photos
    exist only inside this call. Every failure is reported the same way, and
    only the type of an exception is logged: messages of the AI or its
    provider may quote the input.

    The call carries the user's ``context``, so the AI request is attributed to
    the person who pressed the button. ``blocking`` and ``return_response``
    are both needed for ``generate_data`` to hand back its data. The timeout
    covers the photo staging as well as the call. ``from None`` drops the
    original exception on purpose, so no text of the provider reaches a
    traceback or the client.
    """
    payload: dict[str, Any] = {**data, "entity_id": entity_id}

    async def call() -> Any:
        return await hass.services.async_call(
            AI_TASK_DOMAIN,
            AI_TASK_SERVICE,
            payload,
            blocking=True,
            context=context,
            return_response=True,
        )

    try:
        async with asyncio.timeout(AI_TIMEOUT):
            if images is None:
                response = await call()
            else:
                async with image_attachments(hass, images) as attachments:
                    payload["attachments"] = attachments
                    response = await call()
    except TimeoutError as err:
        _LOGGER.warning("%s did not answer within %s s", entity_id, AI_TIMEOUT)
        raise ai_unavailable() from err
    except Exception as err:
        _LOGGER.warning("%s failed: %s", entity_id, type(err).__name__)
        raise ai_unavailable() from None
    return answer_data(response)


async def async_analyze(
    inventory: WineInventory,
    *,
    text: Any,
    images: Any,
    ai_entity: Any,
    user_id: str,
) -> dict[str, Any]:
    """Return editable suggestions from a text or photos; stores nothing.

    The checks run before the AI is called, in this order: the entity choice,
    the input, then availability and photo support, so a bad request never
    costs a call (a cloud call may cost money). Each suggestion also names the
    existing wine it may belong to, so the panel can offer an addition (B.5.2).
    """
    hass = inventory.hass
    entity_id = entity_for(hass, ai_entity)
    text, photos = parse_input(text, images)

    ensure_available(hass, entity_id)
    if photos is not None and not supports_attachments(hass, entity_id):
        raise invalid("photo_not_supported", "This AI Task entity cannot read photos.")

    data = await async_generate_data(
        hass,
        entity_id,
        {
            "task_name": TASK_NAME,
            "instructions": instructions(text),
            "structure": structure(photos=photos is not None),
        },
        context=Context(user_id=user_id),
        images=photos,
    )
    # The answer "no label" needs no items (F-141).
    if photos is not None and data.get("is_wine_label") is False:
        raise invalid("not_a_label", "The photo does not show a wine label.")
    if not isinstance(data.get("items"), list):
        raise answer_unusable()

    answered = data["items"]
    # A photo is one bottle: only the first entry counts, the rest is skipped (F-146).
    limit = 1 if photos is not None else MAX_IMPORT_ITEMS
    items: list[dict[str, Any]] = []
    # "Today" is the HA local day: it bounds the order date (an invoice dated
    # tomorrow is not a purchase date, B.8.10).
    today = dt_util.now().date()
    skipped = max(0, len(answered) - limit)
    for raw in answered[:limit]:
        if (item := sanitize_item(raw, today, photo=photos is not None)) is None:
            skipped += 1
            continue
        match_id, match_kind = inventory.match_wine(item["wine"])
        entry: dict[str, Any] = {
            "wine": item["wine"],
            "quantity": item["quantity"],
            "match_wine_id": match_id,
            "match_kind": match_kind,
            "shop": item["shop"],
            "order_date": item["order_date"],
            "dropped": item["dropped"],
        }
        if photos is not None:
            # Scan to take (B.8.14): the catalog wines this bottle may be.
            entry["candidates"] = inventory.candidates(item["wine"])
        items.append(entry)
    return {"entity_id": entity_id, "items": items, "skipped": skipped}

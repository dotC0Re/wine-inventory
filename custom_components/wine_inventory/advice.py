"""AI advice: "Complete with AI" and "What goes with …?" (B.8.4).

Both commands call ``ai_task.generate_data`` like the capture in ``ai.py``,
with the same options, time limit, error keys and fallback rule. They store
nothing and log neither input nor answer. The answer is untrusted: every
suggested value passes the rules of B.3, and every suggested wine must be one
of the wines that were sent.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, Final

from homeassistant.core import Context

from .advice_rules import (
    enrich_instructions,
    enrich_structure,
    known_producer,
    pair_instructions,
    pair_structure,
    pair_wines,
    parse_context,
    parse_dish,
    parse_wine,
    reason_language,
    related_entries,
    rules_of_thumb,
    sanitize_enrichment,
    sanitize_pairings,
    stock_profile,
)
from .ai import async_generate_data, ensure_available, entity_for
from .capture import invalid
from .knowledge import language_code

if TYPE_CHECKING:
    from .runtime import WineInventory

ENRICH_TASK_NAME: Final = "Wine Inventory completion"
PAIR_TASK_NAME: Final = "Wine Inventory pairing"


async def async_enrich(
    inventory: WineInventory,
    *,
    wine: Any,
    ai_entity: Any,
    user_id: str,
    language: Any = None,
    wine_id: Any = None,
    context: Any = None,
) -> dict[str, Any]:
    """Suggest supplementary data for one wine; stores nothing."""
    hass = inventory.hass
    entity_id = entity_for(hass, ai_entity)
    checked = parse_wine(wine)
    blocks = parse_context(context)
    ensure_available(hass, entity_id)
    knowledge = inventory.knowledge
    code = language_code(language)
    records = (
        await hass.async_add_executor_job(
            knowledge.local_lookup, checked["name"], checked["producer"]
        )
        if "records" in blocks
        else None
    )
    data = await async_generate_data(
        hass,
        entity_id,
        {
            "task_name": ENRICH_TASK_NAME,
            "instructions": enrich_instructions(
                checked,
                reason_language(language),
                related=(
                    related_entries(
                        inventory.view()["wines"],
                        checked,
                        wine_id if isinstance(wine_id, str) else None,
                    )
                    if "own" in blocks
                    else None
                ),
                profile=stock_profile(knowledge, inventory.view()["wines"])
                if "profile" in blocks
                else None,
                rules=rules_of_thumb(knowledge, checked, code)
                if "rules" in blocks
                else None,
                producer=known_producer(knowledge, checked)
                if "producer" in blocks
                else None,
                records=records,
            ),
            "structure": enrich_structure(),
        },
        context=Context(user_id=user_id),
    )
    return {
        "entity_id": entity_id,
        **sanitize_enrichment(data, checked, knowledge, code),
    }


async def async_pair(
    inventory: WineInventory,
    *,
    dish: Any,
    ai_entity: Any,
    user_id: str,
    language: Any = None,
) -> dict[str, Any]:
    """Suggest up to three wines in stock for a dish; stores nothing."""
    hass = inventory.hass
    entity_id = entity_for(hass, ai_entity)
    checked = parse_dish(dish)
    refs = pair_wines(inventory.view()["wines"])
    if not refs:
        raise invalid("no_stock", "There are no wines in stock to choose from.")
    ensure_available(hass, entity_id)
    data = await async_generate_data(
        hass,
        entity_id,
        {
            "task_name": PAIR_TASK_NAME,
            "instructions": pair_instructions(checked, refs, reason_language(language)),
            "structure": pair_structure(),
        },
        context=Context(user_id=user_id),
    )
    return {"entity_id": entity_id, "suggestions": sanitize_pairings(data, refs)}

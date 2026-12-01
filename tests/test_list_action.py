"""The action wine_inventory.list (B.12, V-03)."""

from typing import Any

import pytest
import voluptuous as vol
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.setup import async_setup_component

from custom_components.wine_inventory.const import DOMAIN

from .test_action_and_sensors import add


async def call_list(
    hass: HomeAssistant, context: Context | None = None, **data: Any
) -> dict[str, Any]:
    """Call the action and return its response."""
    return await hass.services.async_call(
        DOMAIN, "list", data, blocking=True, return_response=True, context=context
    )


@pytest.fixture
async def cellar(hass: HomeAssistant, entry, freezer) -> dict[str, str]:
    """Five wines with different status, type and stock in 2026."""
    freezer.move_to("2026-06-01 12:00:00+00:00")
    return {
        "past": await add(
            entry, name="Alt", quantity=2, drink_from=2015, drink_until=2020
        ),
        "soon": await add(
            entry,
            name="Bald",
            quantity=3,
            wine_type="white",
            drink_from=2022,
            drink_until=2027,
        ),
        "ready": await add(
            entry, name="Reif", quantity=1, drink_from=2024, drink_until=2032
        ),
        "early": await add(
            entry, name="Jung", quantity=4, drink_from=2030, drink_until=2040
        ),
        "empty": await add(entry, name="Leer", quantity=1),
    }


def names(response: dict[str, Any]) -> list[str]:
    return [wine["name"] for wine in response["wines"]]


async def test_lists_stock_in_priority_order(
    hass: HomeAssistant, entry, cellar
) -> None:
    """Without filters: every wine in stock, priority first, with totals."""
    await entry.runtime_data.async_adjust(-1, wine_id=cellar["empty"])

    response = await call_list(hass)

    assert response["as_of_year"] == 2026
    assert names(response) == ["Alt", "Bald", "Reif", "Jung"]
    assert response["bottles"] == 10
    wine = response["wines"][1]
    assert wine["status"] == "due_soon"
    assert wine["id"] == cellar["soon"]

    everything = await call_list(hass, in_stock=False)
    assert names(everything) == ["Alt", "Bald", "Reif", "Jung", "Leer"]


async def test_filters(hass: HomeAssistant, entry, cellar) -> None:
    """Status and type filters combine; a single value is accepted too."""
    priority = await call_list(hass, status=["due_soon", "past_window"])
    assert names(priority) == ["Alt", "Bald"]
    assert priority["bottles"] == 5

    assert names(await call_list(hass, status="ready")) == ["Reif"]
    assert names(await call_list(hass, wine_type=["white"])) == ["Bald"]
    assert names(await call_list(hass, status="ready", wine_type="white")) == []


@pytest.mark.parametrize(
    "data",
    [{"status": ["soon"]}, {"wine_type": "beer"}, {"in_stock": "maybe"}],
)
async def test_rejects_unknown_values(hass: HomeAssistant, entry, data) -> None:
    with pytest.raises(vol.Invalid):
        await call_list(hass, **data)


async def test_read_only_users_may_read(
    hass: HomeAssistant, entry, cellar, hass_read_only_user
) -> None:
    """Reading is open to everyone, like the list command (E-02)."""
    response = await call_list(hass, Context(user_id=hass_read_only_user.id))
    assert len(response["wines"]) == 5


async def test_usable_from_a_script(hass: HomeAssistant, entry, cellar) -> None:
    """A script can read the response into a variable, as the blueprint does."""
    assert await async_setup_component(
        hass,
        "script",
        {
            "script": {
                "count_priority": {
                    "sequence": [
                        {
                            "action": "wine_inventory.list",
                            "data": {"status": ["due_soon", "past_window"]},
                            "response_variable": "result",
                        },
                        {"stop": "done", "response_variable": "result"},
                    ]
                }
            }
        },
    )

    response = await hass.services.async_call(
        "script", "count_priority", blocking=True, return_response=True
    )

    assert response["bottles"] == 5


async def test_without_a_loaded_entry(hass: HomeAssistant, entry) -> None:
    assert await hass.config_entries.async_unload(entry.entry_id)

    with pytest.raises(ServiceValidationError) as caught:
        await call_list(hass)

    assert caught.value.translation_key == "not_loaded"

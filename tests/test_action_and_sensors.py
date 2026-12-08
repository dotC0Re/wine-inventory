"""The sensors and the action wine_inventory.adjust (B.8)."""

import json
import re
from pathlib import Path
from typing import Any
from unittest.mock import patch

import pytest
import voluptuous as vol
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import (
    HomeAssistantError,
    ServiceValidationError,
    Unauthorized,
)
from homeassistant.helpers import entity_registry as er
from homeassistant.setup import async_setup_component
from homeassistant.util.file import WriteError
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from custom_components.wine_inventory.const import DOMAIN

from .conftest import set_up_first_entry

BOTTLES = "sensor.wine_inventory_bottles"
PRIORITY = "sensor.wine_inventory_priority"
WRITE = "homeassistant.helpers.storage.Store._async_write_data"


async def add(entry, **wine: Any) -> str:
    """Create a wine directly."""
    result = await entry.runtime_data.async_create(
        {"name": "Test Red", "quantity": 1, **wine}
    )
    return result["wine_id"]


async def act(hass: HomeAssistant, context: Context | None = None, **data) -> None:
    """Call the action and wait for it."""
    await hass.services.async_call(
        DOMAIN, "adjust", data, blocking=True, context=context
    )
    await hass.async_block_till_done()


def states(hass: HomeAssistant) -> tuple[str, str]:
    """Return both sensor values."""
    return hass.states.get(BOTTLES).state, hass.states.get(PRIORITY).state


@pytest.mark.parametrize("language", ["en", "de"])
async def test_sensors(hass: HomeAssistant, language: str) -> None:
    """Fixed entity IDs, counts only, updated on every change."""
    hass.config.language = language
    entry = await set_up_first_entry(hass)
    assert states(hass) == ("0", "0")

    wine_id = await add(entry, quantity=3, drink_from=2000, drink_until=2001)
    await add(entry, name="Other", quantity=4)
    await hass.async_block_till_done()
    assert states(hass) == ("7", "3")

    await entry.runtime_data.async_adjust(-1, wine_id=wine_id)
    await hass.async_block_till_done()
    assert states(hass) == ("6", "2")

    for entity_id in (BOTTLES, PRIORITY):
        attributes = hass.states.get(entity_id).attributes
        assert set(attributes) == {"friendly_name", "icon", "state_class"}
    registry = er.async_get(hass)
    assert len(er.async_entries_for_config_entry(registry, entry.entry_id)) == 9


async def test_new_year_updates_status_and_sensor(hass: HomeAssistant, freezer) -> None:
    """T-12: the year changes status and priority, not the revision."""
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to("2026-12-31T22:00:00+00:00")  # 23:00 local
    entry = await set_up_first_entry(hass)
    await add(entry, quantity=2, drink_from=2024, drink_until=2028)
    await hass.async_block_till_done()
    assert states(hass) == ("2", "0")
    before = entry.runtime_data.view()

    freezer.move_to("2026-12-31T23:00:02+00:00")  # 00:00:02 local, 2027
    async_fire_time_changed(hass)
    await hass.async_block_till_done()

    after = entry.runtime_data.view()
    assert (before["as_of_year"], after["as_of_year"]) == (2026, 2027)
    assert before["wines"][0]["status"] == "ready"
    assert after["wines"][0]["status"] == "due_soon"
    assert before["revision"] == after["revision"]
    assert states(hass) == ("2", "2")


async def test_action_from_a_script(hass: HomeAssistant, entry) -> None:
    """T-25: a script books and the sensors follow."""
    await add(entry, name="Cuvée Script", vintage=2020, quantity=5)
    assert await async_setup_component(
        hass,
        "script",
        {
            "script": {
                "open_bottle": {
                    "sequence": [
                        {
                            "action": "wine_inventory.adjust",
                            "data": {"name": "cuvée  SCRIPT", "delta": "{{ -2 }}"},
                        }
                    ]
                }
            }
        },
    )

    await hass.services.async_call("script", "open_bottle", blocking=True)
    await hass.async_block_till_done()

    assert entry.runtime_data.view()["wines"][0]["quantity"] == 3
    assert hass.states.get(BOTTLES).state == "3"


async def test_action_targets(hass: HomeAssistant, entry) -> None:
    """By ID, or by name with an optional vintage."""
    old = await add(entry, name="Twin", vintage=2019, quantity=2)
    new = await add(entry, name="Twin", vintage=2020, quantity=2)
    plain = await add(entry, name="Twin", quantity=2)

    await act(hass, wine_id=old, delta=1)
    await act(hass, name="twin", vintage=2020, delta=-1.0)
    await act(hass, name="twin", vintage=None, delta=5)

    quantities = {w["id"]: w["quantity"] for w in entry.runtime_data.view()["wines"]}
    assert quantities == {old: 3, new: 1, plain: 7}


@pytest.mark.parametrize(
    ("data", "key"),
    [
        ({"name": "Twin", "delta": -1}, "name_ambiguous"),
        ({"name": "Nobody", "delta": -1}, "name_not_found"),
        ({"name": "Twin", "vintage": 2001, "delta": -1}, "name_not_found"),
        ({"name": "  ", "delta": -1}, "invalid_target"),
        ({"wine_id": "unknown", "delta": -1}, "wine_not_found"),
        ({"name": "Single", "delta": -9}, "quantity_below_zero"),
        ({"name": "Single", "delta": 999}, "quantity_above_maximum"),
        ({"name": "Single", "delta": 0}, "invalid_delta"),
        ({"name": "Single", "delta": 1001}, "invalid_delta"),
    ],
)
async def test_action_rejections(
    hass: HomeAssistant, entry, data: dict[str, Any], key: str
) -> None:
    """The action fails with a translatable message and books nothing."""
    await add(entry, name="Twin", vintage=2019, quantity=2)
    await add(entry, name="Twin", vintage=2020, quantity=2)
    await add(entry, name="Single", quantity=2)

    with pytest.raises(ServiceValidationError) as caught:
        await act(hass, **data)

    assert caught.value.translation_key == key
    assert entry.runtime_data.view()["revision"] == 3


@pytest.mark.parametrize(
    "data",
    [
        {"delta": -1},
        {"wine_id": "a", "name": "b", "delta": -1},
        {"wine_id": "a", "vintage": 2020, "delta": -1},
        {"name": "b"},
        {"name": "b", "delta": 1.5},
        {"name": "b", "delta": "1"},
        {"name": "b", "delta": True},
        {"name": "b", "delta": -1, "extra": 1},
    ],
)
async def test_action_schema(hass: HomeAssistant, entry, data) -> None:
    """Malformed calls are refused before anything happens."""
    with pytest.raises(vol.Invalid):
        await act(hass, **data)


async def test_action_storage_failure(hass: HomeAssistant, entry) -> None:
    """A failed write fails the action."""
    wine_id = await add(entry, quantity=2)

    with (
        patch(WRITE, side_effect=WriteError("disk full")),
        pytest.raises(HomeAssistantError) as caught,
    ):
        await act(hass, wine_id=wine_id, delta=-1)

    assert caught.value.translation_key == "storage_error"
    assert hass.states.get(BOTTLES).state == "2"


async def test_action_permissions(
    hass: HomeAssistant, entry, hass_read_only_user, hass_admin_user
) -> None:
    """T-21: read-only users cannot book through the action either."""
    wine_id = await add(entry, quantity=2)

    for user_id in (hass_read_only_user.id, "no-such-user"):
        with pytest.raises(Unauthorized):
            await act(hass, Context(user_id=user_id), wine_id=wine_id, delta=-1)
    assert entry.runtime_data.view()["wines"][0]["quantity"] == 2

    await act(hass, Context(user_id=hass_admin_user.id), wine_id=wine_id, delta=-1)
    assert entry.runtime_data.view()["wines"][0]["quantity"] == 1


async def test_action_without_a_loaded_entry(hass: HomeAssistant, entry) -> None:
    """The action stays registered and says why it cannot run."""
    assert await hass.config_entries.async_unload(entry.entry_id)

    with pytest.raises(ServiceValidationError) as caught:
        await act(hass, wine_id="x", delta=1)

    assert caught.value.translation_key == "not_loaded"
    assert hass.states.get(BOTTLES).state == "unavailable"


def used_exception_keys(root: Path) -> set[str]:
    """Collect the translation keys named in the integration's source."""
    source = "".join(path.read_text(encoding="utf-8") for path in root.glob("*.py"))
    keys = set(re.findall(r'\b_?(?:field_)?invalid\(\s*"(\w+)"', source))
    keys |= set(re.findall(r'\bkey="(\w+)"', source))
    keys |= set(re.findall(r'translation_key="(\w+)"', source))
    # Keys that are not written out in the source.
    return keys | {"data_unavailable", "storage_error"}


@pytest.mark.parametrize("language", ["de", "en"])
def test_translations_cover_the_same_keys(language: str) -> None:
    """German and English offer the same texts, and services.yaml matches."""
    root = Path(__file__).parent.parent / "custom_components" / DOMAIN

    def keys(node: Any, prefix: str = "") -> set[str]:
        if not isinstance(node, dict):
            return {prefix}
        return set().union(*(keys(v, f"{prefix}.{k}") for k, v in node.items()))

    def load(code: str) -> dict[str, Any]:
        text = (root / "translations" / f"{code}.json").read_text(encoding="utf-8")
        return json.loads(text)

    assert keys(load(language)) == keys(load("en"))
    # Every key the action, the setup or the panel can be sent.
    assert set(load(language)["exceptions"]) == used_exception_keys(root)
    services = (root / "services.yaml").read_text(encoding="utf-8")
    assert set(load(language)["services"]) == {"adjust", "list", "open", "finish"}
    for service in ("adjust", "list", "open", "finish"):
        for field in load(language)["services"][service]["fields"]:
            assert f"    {field}:" in services

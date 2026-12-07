"""The storage place over the WebSocket and in the actions (B.8.5, E-09)."""

import json
from pathlib import Path
from typing import Any

import pytest
import voluptuous as vol
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError

from .test_action_and_sensors import act, add
from .test_list_action import call_list, names
from .test_websocket_api import stored

# --- WebSocket -------------------------------------------------------------------


async def test_create_save_and_list(entry, connect, hass_storage) -> None:
    """The place is created, changed, cleared and listed like region."""
    panel = await connect()
    wine_id = await panel.add(name="Placed", location="  Keller  ")
    plain = await panel.add(name="Plain")

    assert (await panel.wine(wine_id))["location"] == "Keller"
    assert (await panel.wine(plain))["location"] is None
    assert stored(hass_storage)["wines"][0]["location"] == "Keller"

    await panel.ok("save", revision=2, wine_id=wine_id, fields={"location": "Fridge"})
    assert (await panel.wine(wine_id))["location"] == "Fridge"
    await panel.ok("save", revision=3, wine_id=wine_id, fields={"location": " "})
    assert (await panel.wine(wine_id))["location"] is None

    error = await panel.error_response(
        "invalid_input",
        "save",
        revision=4,
        wine_id=wine_id,
        fields={"location": "x" * 61},
    )
    assert error["translation_key"] == "text_too_long"
    assert error["translation_placeholders"] == {"field": "location", "max": 60}
    await panel.error(
        "invalid_input", "create", wine={"name": "Bad", "quantity": 1, "location": 5}
    )
    assert await panel.revision() == 4


async def test_second_place_needs_confirmation(entry, connect) -> None:
    """The place is not part of the duplicate key (E-09)."""
    panel = await connect()
    await panel.add(name="Twin", vintage=2020, location="Cellar")

    await panel.error(
        "duplicate",
        "create",
        wine={"name": "Twin", "vintage": 2020, "quantity": 1, "location": "Fridge"},
    )
    result = await panel.ok(
        "create",
        wine={"name": "Twin", "vintage": 2020, "quantity": 1, "location": "Fridge"},
        confirm_duplicate=True,
    )

    assert (await panel.wine(result["wine_id"]))["location"] == "Fridge"


async def test_import_of_new_items_takes_the_place(entry, connect) -> None:
    """New import items may carry a place; additions may set it as a field."""
    panel = await connect()
    known = await panel.add(name="Known")

    result = await panel.ok(
        "import",
        items=[
            {"wine": {"name": "New", "quantity": 2, "location": "Rack 3"}},
            {"wine_id": known, "add": 1, "fields": {"location": "Cellar"}},
        ],
    )

    new, added = result["wine_ids"]
    assert (await panel.wine(new))["location"] == "Rack 3"
    assert (await panel.wine(added))["location"] == "Cellar"


async def test_export_and_restore_keep_the_place(entry, connect) -> None:
    """Export writes format 4 with the place; restoring it gives it back."""
    panel = await connect()
    wine_id = await panel.add(name="Placed", location="Cellar")
    exported = json.loads((await panel.ok("export"))["json"])

    assert exported["format_version"] == 4
    assert exported["wines"][0]["location"] == "Cellar"

    await panel.ok("save", revision=1, wine_id=wine_id, fields={"location": None})
    await panel.ok("restore", revision=2, json=json.dumps(exported), confirmed=True)

    assert (await panel.wine(wine_id))["location"] == "Cellar"


async def test_restore_of_an_older_export(entry, connect) -> None:
    """An export of 0.4.x (format 1) restores with no place for every wine."""
    panel = await connect()
    wine_id = await panel.add(name="Placed", location="Cellar")
    document = json.loads((await panel.ok("export"))["json"])
    document["format_version"] = 1
    del document["consumption"], document["archive"]
    for wine in document["wines"]:
        del wine["location"]

    await panel.ok("restore", revision=1, json=json.dumps(document), confirmed=True)

    wine = await panel.wine(wine_id)
    assert (wine["name"], wine["location"]) == ("Placed", None)


async def test_unsupported_export_version(entry, connect, hass_storage) -> None:
    """Any version other than 1 to 4 is refused and changes nothing."""
    panel = await connect()
    await panel.add(name="Placed", location="Cellar")
    document = json.loads((await panel.ok("export"))["json"])
    document["format_version"] = 5
    before = stored(hass_storage)

    error = await panel.error_response(
        "invalid_input",
        "restore",
        revision=1,
        json=json.dumps(document),
        confirmed=True,
    )

    assert error["translation_key"] == "backup_unsupported_version"
    assert stored(hass_storage) == before


# --- Actions -------------------------------------------------------------------


@pytest.fixture
async def places(hass: HomeAssistant, entry) -> dict[str, str]:
    """The same wine in two places and once without a place."""
    return {
        "cellar": await add(
            entry, name="Twin", vintage=2020, quantity=4, location="Keller Süd"
        ),
        "fridge": await add_confirmed(
            entry, name="Twin", vintage=2020, quantity=2, location="Fridge"
        ),
        "loose": await add_confirmed(entry, name="Twin", vintage=2020, quantity=1),
        "other": await add(entry, name="Other", quantity=3, location="Fridge"),
    }


async def add_confirmed(entry, **wine: Any) -> str:
    """Create a deliberate second variant."""
    result = await entry.runtime_data.async_create(
        {"name": "Test Red", "quantity": 1, **wine}, confirm_duplicate=True
    )
    return result["wine_id"]


def quantities(entry) -> dict[str, int]:
    return {w["id"]: w["quantity"] for w in entry.runtime_data.view()["wines"]}


async def test_list_filters_by_place(hass: HomeAssistant, entry, places) -> None:
    """Normalized match; an empty text lists the wines without a place."""
    fridge = await call_list(hass, location=" FRIDGE ")
    assert sorted(names(fridge)) == ["Other", "Twin"]
    assert fridge["bottles"] == 5
    assert all(wine["location"] == "Fridge" for wine in fridge["wines"])

    cellar = await call_list(hass, location="keller  süd")
    assert [wine["id"] for wine in cellar["wines"]] == [places["cellar"]]

    loose = await call_list(hass, location="")
    assert [wine["id"] for wine in loose["wines"]] == [places["loose"]]
    assert loose["wines"][0]["location"] is None

    assert names(await call_list(hass, location="Garage")) == []
    everything = await call_list(hass)
    assert len(everything["wines"]) == 4
    assert all("location" in wine for wine in everything["wines"])


async def test_adjust_narrowed_by_place(hass: HomeAssistant, entry, places) -> None:
    """The place narrows the name like the vintage."""
    await act(hass, name="twin", location="fridge", delta=-1)
    await act(hass, name="twin", vintage=2020, location=" Keller Süd ", delta=2)
    await act(hass, name="twin", location="", delta=1)

    assert quantities(entry) == {
        places["cellar"]: 6,
        places["fridge"]: 1,
        places["loose"]: 2,
        places["other"]: 3,
    }


@pytest.mark.parametrize(
    ("data", "key"),
    [
        ({"name": "Twin", "delta": -1}, "name_ambiguous"),
        ({"name": "Twin", "vintage": 2020, "delta": -1}, "name_ambiguous"),
        ({"name": "Twin", "location": "Garage", "delta": -1}, "name_not_found"),
        ({"name": "Other", "location": "", "delta": -1}, "name_not_found"),
    ],
)
async def test_adjust_rejections_with_places(
    hass: HomeAssistant, entry, places, data: dict[str, Any], key: str
) -> None:
    """A name in two places stays ambiguous without the place."""
    revision = entry.runtime_data.view()["revision"]

    with pytest.raises(ServiceValidationError) as caught:
        await act(hass, **data)

    assert caught.value.translation_key == key
    assert entry.runtime_data.view()["revision"] == revision


@pytest.mark.parametrize(
    ("language", "word"), [("en", "storage place"), ("de", "Lagerort")]
)
def test_ambiguity_message_names_the_place(language: str, word: str) -> None:
    """Both languages tell the user to give the place."""
    path = (
        Path(__file__).parents[1]
        / "custom_components"
        / "wine_inventory"
        / "translations"
        / f"{language}.json"
    )
    exceptions = json.loads(path.read_text(encoding="utf-8"))["exceptions"]
    assert word in exceptions["name_ambiguous"]["message"]


@pytest.mark.parametrize(
    "data",
    [
        {"wine_id": "a", "location": "Cellar", "delta": -1},
        {"location": "Cellar", "delta": -1},
        {"name": "b", "location": None, "delta": -1},
    ],
)
async def test_adjust_schema_with_place(hass: HomeAssistant, entry, data) -> None:
    """The place only narrows a name and must be text."""
    with pytest.raises(vol.Invalid):
        await act(hass, **data)


async def test_list_schema_with_place(hass: HomeAssistant, entry) -> None:
    with pytest.raises(vol.Invalid):
        await call_list(hass, location=None)

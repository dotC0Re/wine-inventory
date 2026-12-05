"""Stage 2 import and its undo (B.8.3, B.5.5, T-32, T-34, T-35)."""

import uuid
from typing import Any

import pytest
from homeassistant.auth.const import GROUP_ID_USER
from homeassistant.core import HomeAssistant

from .test_websocket_api import stored, token_for


async def test_import_adds_and_creates(entry, connect, hass_storage) -> None:
    """One change: additions to existing wines, new wines created."""
    panel = await connect()
    known = await panel.add(name="Known", quantity=6)

    result = await panel.ok(
        "import",
        items=[
            {"wine": {"name": "New", "quantity": 2, "vintage": 2020}},
            {"wine_id": known, "add": 3},
            {
                "wine": {
                    "name": "Window",
                    "quantity": 1,
                    "drink_from": 2025,
                    "drink_until": 2030,
                    "maturity_source": "source_text",
                    "value_cents": 1290,
                }
            },
        ],
    )

    assert set(result) == {"revision", "wine_ids", "undo"}
    assert result["revision"] == 2
    assert result["undo"] is True
    new, added, window = result["wine_ids"]
    assert added == known
    assert uuid.UUID(new).version == 4
    assert (await panel.wine(known))["quantity"] == 9
    created = await panel.wine(new)
    assert (created["quantity"], created["vintage_kind"]) == (2, "known")
    assert (await panel.wine(window))["maturity_source"] == "source_text"
    assert stored(hass_storage)["revision"] == 2
    assert len(stored(hass_storage)["wines"]) == 3


async def test_import_keeps_master_data(entry, connect) -> None:
    """T-32: an addition without fields leaves value, window and data alone."""
    panel = await connect()
    known = await panel.add(
        name="Known", value_cents=1500, drink_from=2024, drink_until=2030
    )
    before = await panel.wine(known)

    await panel.ok("import", items=[{"wine_id": known, "add": 2}])

    after = await panel.wine(known)
    assert after["quantity"] == 3
    assert {k: v for k, v in after.items() if k not in ("quantity", "updated_at")} == {
        k: v for k, v in before.items() if k not in ("quantity", "updated_at")
    }


async def test_import_overwrites_only_when_chosen(entry, connect) -> None:
    """B.8.3: ``fields`` are applied like ``save``."""
    panel = await connect()
    known = await panel.add(name="Known", value_cents=1500)

    await panel.ok(
        "import",
        items=[{"wine_id": known, "add": 1, "fields": {"value_cents": 1700}}],
    )

    assert (await panel.wine(known))["value_cents"] == 1700


@pytest.mark.parametrize(
    ("items", "code", "key", "placeholders"),
    [
        (
            [{"wine": {"name": "Fine", "quantity": 1}}, {"wine": {"name": "No qty"}}],
            "invalid_input",
            "field_required",
            {"field": "quantity", "item": 2},
        ),
        (
            [{"wine_id": "{id}", "add": 1}, {"wine_id": "{id}", "add": 0}],
            "invalid_input",
            "invalid_integer",
            {"field": "add", "min": 1, "max": 1000, "item": 2},
        ),
        (
            [{"wine_id": "{id}", "add": 1}, {"wine_id": str(uuid.uuid4()), "add": 1}],
            "not_found",
            "wine_not_found",
            {"item": 2},
        ),
        (
            [{"wine_id": "{id}", "add": 1}, {"wine_id": "{id}", "add": 1000}],
            "invalid_input",
            "quantity_above_maximum",
            {"maximum": 1000, "item": 2},
        ),
        (
            [{"wine_id": "{id}", "add": 1, "fields": {"quantity": 5}}],
            "invalid_input",
            "unknown_fields",
            {"subject": "change", "item": 1},
        ),
        (
            [{"wine": {"name": "New", "quantity": 1}}, {"wine_id": "{id}"}],
            "invalid_input",
            "import_item_invalid",
            {"item": 2},
        ),
        (
            [{"wine": {"name": "New", "quantity": 1}, "wine_id": "{id}", "add": 1}],
            "invalid_input",
            "import_item_invalid",
            {"item": 1},
        ),
        ([], "invalid_input", "import_items", {"maximum": 100}),
        ({"wine": {}}, "invalid_input", "import_items", {"maximum": 100}),
        (
            [{"wine_id": "{id}", "add": 1}] * 101,
            "invalid_input",
            "import_items",
            {"maximum": 100},
        ),
        (
            [{"wine_id": "{id}", "add": 1}, "Red"],
            "invalid_input",
            "import_item_invalid",
            {"item": 2},
        ),
        (
            [{"wine_id": "{id}", "add": 1}, {"wine": "Red"}],
            "invalid_input",
            "object_required",
            {"subject": "wine", "item": 2},
        ),
    ],
)
async def test_invalid_import_changes_nothing(
    entry,
    connect,
    hass_storage,
    items: Any,
    code: str,
    key: str,
    placeholders: dict[str, Any],
) -> None:
    """T-34: one bad item rejects the whole import; the item is named."""
    panel = await connect()
    known = await panel.add(name="Known", quantity=6)
    before = await panel.ok("list")
    if isinstance(items, list):
        items = [
            {k: known if v == "{id}" else v for k, v in item.items()}
            if isinstance(item, dict)
            else item
            for item in items
        ]

    error = await panel.error_response(code, "import", items=items)

    assert error["translation_key"] == key
    assert error["translation_placeholders"] == placeholders
    assert error["message"].isascii()
    assert await panel.ok("list") == before
    assert stored(hass_storage)["revision"] == before["revision"]


async def test_import_rejects_duplicates(entry, connect) -> None:
    """B.8.3: new wines may not repeat stock or each other."""
    panel = await connect()
    await panel.add(name="Known", vintage=2019)

    error = await panel.error_response(
        "duplicate",
        "import",
        items=[
            {"wine": {"name": "Other", "quantity": 1}},
            {"wine": {"name": " KNOWN ", "vintage": 2019, "quantity": 1}},
        ],
    )
    assert error["translation_placeholders"] == {"item": 2}

    error = await panel.error_response(
        "duplicate",
        "import",
        items=[
            {"wine": {"name": "Twice", "quantity": 1}},
            {"wine": {"name": "Known", "vintage": 2020, "quantity": 1}},
            {"wine": {"name": "twice", "quantity": 3}},
        ],
    )
    assert error["translation_placeholders"] == {"item": 3}
    assert await panel.revision() == 1

    # A different size is a different wine (B.7).
    await panel.ok(
        "import",
        items=[
            {
                "wine": {
                    "name": "Known",
                    "vintage": 2019,
                    "bottle_size_ml": 375,
                    "quantity": 1,
                }
            }
        ],
    )


async def test_import_and_undo(entry, connect, hass_storage) -> None:
    """T-35: a known wine with 6 plus 3 is 9; undo goes back to 6."""
    panel = await connect()
    known = await panel.add(name="Known", quantity=6, value_cents=1000)
    before = await panel.wine(known)

    result = await panel.ok(
        "import",
        items=[
            {"wine_id": known, "add": 3, "fields": {"value_cents": 1200}},
            {"wine": {"name": "New", "quantity": 2}},
        ],
    )
    assert (await panel.wine(known))["quantity"] == 9

    undone = await panel.ok("undo", revision=result["revision"])

    assert undone == {
        "revision": result["revision"] + 1,
        "wine_id": None,
        "quantity": None,
        "imported": True,
    }
    listed = await panel.ok("list")
    assert [wine["id"] for wine in listed["wines"]] == [known]
    after = listed["wines"][0]
    assert (after["quantity"], after["value_cents"]) == (6, 1000)
    assert {k: v for k, v in after.items() if k != "updated_at"} == {
        k: v for k, v in before.items() if k != "updated_at"
    }
    assert [wine["id"] for wine in stored(hass_storage)["wines"]] == [known]
    # The undo itself cannot be undone.
    await panel.error("undo_unavailable", "undo", revision=undone["revision"])


async def test_import_undo_with_repeated_wine(entry, connect) -> None:
    """Two additions to the same wine are undone to the state before both."""
    panel = await connect()
    known = await panel.add(name="Known", quantity=6)

    result = await panel.ok(
        "import",
        items=[{"wine_id": known, "add": 1}, {"wine_id": known, "add": 2}],
    )
    assert result["wine_ids"] == [known, known]
    assert (await panel.wine(known))["quantity"] == 9

    await panel.ok("undo", revision=result["revision"])
    assert (await panel.wine(known))["quantity"] == 6


async def test_import_undo_only_while_unchanged(
    hass: HomeAssistant, entry, connect
) -> None:
    """B.5.5: any later change, also by others, ends the undo."""
    anna = await connect()
    ben = await connect(await token_for(hass, GROUP_ID_USER))
    known = await anna.add(name="Known", quantity=6)
    imported = await anna.ok("import", items=[{"wine_id": known, "add": 3}])

    await ben.error("undo_unavailable", "undo", revision=imported["revision"])
    await ben.ok("adjust", wine_id=known, delta=-1)

    await anna.error("undo_unavailable", "undo", revision=imported["revision"])
    assert (await anna.wine(known))["quantity"] == 8


async def test_booking_after_import_replaces_its_undo(entry, connect) -> None:
    """Only the last own booking can be undone, as in stage 1."""
    panel = await connect()
    known = await panel.add(name="Known", quantity=6)
    imported = await panel.ok("import", items=[{"wine_id": known, "add": 3}])
    booked = await panel.ok("adjust", wine_id=known, delta=-1)

    await panel.error("undo_unavailable", "undo", revision=imported["revision"])
    assert await panel.ok("undo", revision=booked["revision"]) == {
        "revision": booked["revision"] + 1,
        "wine_id": known,
        "quantity": 9,
    }


async def test_import_undo_is_forgotten_on_restart(
    hass: HomeAssistant, entry, connect
) -> None:
    """B.5.5: undo is held in memory only."""
    panel = await connect()
    imported = await panel.ok(
        "import", items=[{"wine": {"name": "New", "quantity": 1}}]
    )

    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()

    await panel.error("undo_unavailable", "undo", revision=imported["revision"])

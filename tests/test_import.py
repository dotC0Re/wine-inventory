"""Stage 2 import and its undo (B.8.3, B.5.5, T-32, T-34, T-35).

The rules of an item are checked on the stock itself. The WebSocket tests
cover the command, its error mapping, the all-or-nothing change and the undo.
The undo's end by a later change or a restart is the same for every booking
and is covered in test_websocket_api.py.
"""

import uuid
from typing import Any

import pytest

from custom_components.wine_inventory.errors import InventoryError
from custom_components.wine_inventory.inventory import Inventory

from .test_websocket_api import stored

NOW = "2026-12-08T10:00:00+00:00"


def stock_with(**wine: Any) -> tuple[Inventory, str]:
    """Return a stock with one wine "Known" of six bottles."""
    stock = Inventory()
    wine_id = str(uuid.uuid4())
    stock.create(
        {"name": "Known", "quantity": 6, **wine},
        wine_id=wine_id,
        now="2026-01-01T10:00:00+00:00",
    )
    return stock, wine_id


def run_import(stock: Inventory, items: Any) -> tuple[list[str], dict[str, Any]]:
    """Import into the stock as the runtime does."""
    return stock.import_items(items, now=NOW, new_id=lambda: str(uuid.uuid4()))


# --- Rules of an item ---------------------------------------------------------------


def test_an_addition_keeps_master_data_unless_fields_are_chosen() -> None:
    """T-32: an addition alone changes the quantity; ``fields`` work like save."""
    stock, known = stock_with(value_cents=1500, drink_from=2024, drink_until=2030)
    before = dict(stock.get(known))

    run_import(stock, [{"wine_id": known, "add": 2}])

    after = stock.get(known)
    assert after["quantity"] == 8
    unchanged = {"quantity", "updated_at"}
    assert {k: v for k, v in after.items() if k not in unchanged} == {
        k: v for k, v in before.items() if k not in unchanged
    }

    run_import(stock, [{"wine_id": known, "add": 1, "fields": {"value_cents": 1700}}])
    assert stock.get(known)["value_cents"] == 1700


def test_a_repeated_wine_is_reverted_to_its_state_before_both() -> None:
    """The state before the first touch is kept for the undo."""
    stock, known = stock_with()

    wine_ids, previous = run_import(
        stock, [{"wine_id": known, "add": 1}, {"wine_id": known, "add": 2}]
    )

    assert wine_ids == [known, known]
    assert stock.get(known)["quantity"] == 9
    assert previous[known]["quantity"] == 6
    stock.revert(previous, now=NOW)
    assert stock.get(known)["quantity"] == 6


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
def test_a_bad_item_is_named(
    items: Any, code: str, key: str, placeholders: dict[str, Any]
) -> None:
    """T-34: the first bad item names the error, counted from 1."""
    stock, known = stock_with()
    if isinstance(items, list):
        items = [
            {k: known if v == "{id}" else v for k, v in item.items()}
            if isinstance(item, dict)
            else item
            for item in items
        ]

    with pytest.raises(InventoryError) as caught:
        run_import(stock, items)

    assert (caught.value.code, caught.value.key) == (code, key)
    assert caught.value.placeholders == placeholders
    assert caught.value.message.isascii()


def test_new_wines_may_not_repeat_the_stock_or_each_other() -> None:
    """B.8.3 and B.7: case and spaces do not matter, a different size does."""
    stock, _ = stock_with(vintage=2019)

    for items, item in (
        (
            [
                {"wine": {"name": "Other", "quantity": 1}},
                {"wine": {"name": " KNOWN ", "vintage": 2019, "quantity": 1}},
            ],
            2,
        ),
        (
            [
                {"wine": {"name": "Twice", "quantity": 1}},
                {"wine": {"name": "Known", "vintage": 2020, "quantity": 1}},
                {"wine": {"name": "twice", "quantity": 3}},
            ],
            3,
        ),
    ):
        with pytest.raises(InventoryError) as caught:
            run_import(stock.copy(), items)
        assert caught.value.code == "duplicate"
        assert caught.value.placeholders == {"item": item}

    sized = {"name": "Known", "vintage": 2019, "bottle_size_ml": 375, "quantity": 1}
    run_import(stock, [{"wine": sized}])
    assert len(stock.wines) == 2


# --- Through the panel --------------------------------------------------------------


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

    assert set(result) == {"revision", "wine_ids", "acquisition_ids", "undo"}
    assert result["revision"] == 2
    # One acquisition entry per item, in the order of the items (M-8).
    entries = {entry["id"]: entry for entry in stored(hass_storage)["acquisitions"]}
    assert [entries[entry_id]["wine_id"] for entry_id in result["acquisition_ids"]] == (
        result["wine_ids"]
    )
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


async def test_invalid_import_changes_nothing(entry, connect, hass_storage) -> None:
    """T-34: a bad second item rejects the first as well; the item is named."""
    panel = await connect()
    known = await panel.add(name="Known", quantity=6)
    before = await panel.ok("list")

    error = await panel.error_response(
        "invalid_input",
        "import",
        items=[{"wine_id": known, "add": 1}, {"wine": {"name": "No qty"}}],
    )

    assert error["translation_key"] == "field_required"
    assert error["translation_placeholders"] == {"field": "quantity", "item": 2}
    assert await panel.ok("list") == before
    assert stored(hass_storage)["revision"] == before["revision"]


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

"""Applying an undo and counting consumption per year, without Home Assistant."""

from __future__ import annotations

import uuid
from datetime import UTC
from zoneinfo import ZoneInfo

import pytest

from custom_components.wine_inventory.inventory import (
    ImportUndoEntry,
    Inventory,
    UndoEntry,
    apply_undo,
)

NOW = "2026-12-01T10:00:00+00:00"
LATER = "2026-12-02T10:00:00+00:00"


def add(stock: Inventory, quantity: int = 5, **payload) -> str:
    wine_id = str(uuid.uuid4())
    stock.create(
        {"name": "Test Red", "quantity": quantity, **payload},
        wine_id=wine_id,
        now=NOW,
        confirm_duplicate=True,
    )
    return wine_id


def test_undo_entry_is_keyword_only() -> None:
    with pytest.raises(TypeError):
        UndoEntry("wine", 3, 5)  # type: ignore[misc]


def test_undo_of_a_withdrawal_restores_stock_and_removes_the_entry() -> None:
    stock = Inventory()
    wine_id = add(stock)
    stock.save(wine_id, {"reserved": 2, "reserved_note": "Sunday"}, now=NOW)
    reservation = stock.reservation(wine_id)
    draft = stock.copy()
    draft.adjust(wine_id, -2, now=LATER, entry_id="drink")
    entry = UndoEntry(
        wine_id=wine_id,
        previous_quantity=5,
        revision=1,
        consumption_id="drink",
        reservation=reservation,
    )
    assert draft.get(wine_id)["quantity"] == 3
    assert [item["id"] for item in draft.consumption] == ["drink"]

    result = apply_undo(draft, entry, now=LATER)

    assert result == {"wine_id": wine_id, "quantity": 5}
    assert draft.get(wine_id)["quantity"] == 5
    assert draft.consumption == []
    assert draft.reservation(wine_id) == (2, "Sunday")


def test_undo_of_an_addition_restores_value_and_removes_the_acquisition() -> None:
    stock = Inventory()
    wine_id = add(stock, quantity=1, value_cents=900)
    before = stock.get(wine_id)["value_cents"]
    draft = stock.copy()
    draft.adjust(
        wine_id,
        3,
        now=LATER,
        entry_id="buy",
        origin={"source_type": "bought", "price_cents": 1200},
    )
    assert any(item["id"] == "buy" for item in draft.acquisitions)
    entry = UndoEntry(
        wine_id=wine_id,
        previous_quantity=1,
        revision=1,
        acquisition_id="buy",
        value_cents=before,
    )

    result = apply_undo(draft, entry, now=LATER)

    assert result == {"wine_id": wine_id, "quantity": 1}
    assert not any(item["id"] == "buy" for item in draft.acquisitions)
    assert draft.get(wine_id)["value_cents"] == before


def test_undo_of_an_opening_removes_the_opened_record() -> None:
    stock = Inventory()
    wine_id = add(stock)
    draft = stock.copy()
    draft.open_bottle(wine_id, now=LATER, opened_id="open", entry_id="drink")
    assert [item["id"] for item in draft.opened] == ["open"]
    entry = UndoEntry(
        wine_id=wine_id,
        previous_quantity=5,
        revision=1,
        consumption_id="drink",
        opened_id="open",
    )

    result = apply_undo(draft, entry, now=LATER)

    assert result == {"wine_id": wine_id, "quantity": 5}
    assert draft.opened == []
    assert draft.consumption == []


def test_undo_of_an_import_reverts_wines_and_acquisitions() -> None:
    stock = Inventory()
    old = add(stock, quantity=2)
    draft = stock.copy()
    created: list[str] = []
    acquisition_ids: list[str] = []
    wine_ids, previous = draft.import_items(
        [
            {"wine_id": old, "add": 3},
            {"wine": {"name": "Brand New", "quantity": 1}},
        ],
        now=LATER,
        new_id=lambda: created.append(str(uuid.uuid4())) or created[-1],
        booked_by="ann",
        acquisition_ids=acquisition_ids,
    )
    assert draft.get(old)["quantity"] == 5
    assert len(wine_ids) == 2
    entry = ImportUndoEntry(
        previous=previous, revision=1, acquisition_ids=tuple(acquisition_ids)
    )

    result = apply_undo(draft, entry, now=LATER)

    assert result == {"wine_id": None, "quantity": None, "imported": True}
    assert draft.get(old)["quantity"] == 2
    assert set(draft.wines) == {old}
    assert not any(item["id"] in acquisition_ids for item in draft.acquisitions)


def test_consumed_in_year_counts_by_reason_in_the_local_year() -> None:
    stock = Inventory()
    wine_id = add(stock, quantity=20)
    for at, count, reason in (
        ("2026-12-31T23:30:00+00:00", 1, "drunk"),  # 2027 in Berlin
        ("2026-06-01T12:00:00+00:00", 2, "gifted"),
        ("2026-06-02T12:00:00+00:00", 3, "other"),
        ("2026-06-03T12:00:00+00:00", 4, "drunk"),
        ("2025-06-03T12:00:00+00:00", 5, "drunk"),
    ):
        stock.adjust(wine_id, -count, now=at, reason=reason)

    berlin = ZoneInfo("Europe/Berlin")
    assert stock.consumed_in_year(2026, berlin) == {
        "drunk": 4,
        "gifted": 2,
        "other": 3,
    }
    assert stock.consumed_in_year(2027, berlin) == {
        "drunk": 1,
        "gifted": 0,
        "other": 0,
    }
    assert stock.consumed_in_year(2026, UTC)["drunk"] == 5

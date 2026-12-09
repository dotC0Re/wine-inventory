"""The stocktake: the field ``counted_at`` and the command ``count`` (B.8.14)."""

import json
import uuid
from typing import Any

import pytest
from homeassistant.core import HomeAssistant

from custom_components.wine_inventory.backup import export_json, parse_export
from custom_components.wine_inventory.inventory import Inventory
from custom_components.wine_inventory.model import STORED_FIELDS
from custom_components.wine_inventory.undo import UndoEntry, apply_undo

from .test_inventory import LATER, NOW, add, rejected

EARLIER_COUNT = "2026-12-01T12:00:00+00:00"


def test_counted_at_follows_updated_at_in_the_stored_fields() -> None:
    assert STORED_FIELDS[-2:] == ("updated_at", "counted_at")


def test_a_new_wine_starts_uncounted() -> None:
    stock = Inventory()

    assert stock.wines[add(stock)]["counted_at"] is None


# --- Domain -----------------------------------------------------------------------


def counted(stock: Inventory, wine_id: str, quantity: int, expected: int, now: str):
    return stock.count(wine_id, quantity, expected, now=now)


def test_an_unchanged_count_sets_only_counted_at() -> None:
    stock = Inventory()
    wine_id = add(stock, quantity=4)

    previous, before = counted(stock, wine_id, 4, 4, LATER)

    wine = stock.wines[wine_id]
    assert (previous, before) == (4, None)
    assert wine["quantity"] == 4
    assert wine["counted_at"] == LATER
    # The wine did not change: updated_at stays.
    assert wine["updated_at"] == NOW


def test_a_corrected_count_sets_the_quantity_and_both_times() -> None:
    stock = Inventory()
    wine_id = add(stock, quantity=4)

    previous, _ = counted(stock, wine_id, 2, 4, LATER)

    wine = stock.wines[wine_id]
    assert previous == 4
    assert (wine["quantity"], wine["counted_at"], wine["updated_at"]) == (
        2,
        LATER,
        LATER,
    )


@pytest.mark.parametrize("quantity", [0, 6])
def test_a_count_writes_no_log_entry(quantity: int) -> None:
    stock = Inventory()
    wine_id = add(stock, quantity=4)
    consumption, acquisitions = list(stock.consumption), list(stock.acquisitions)

    counted(stock, wine_id, quantity, 4, LATER)

    assert stock.consumption == consumption
    assert stock.acquisitions == acquisitions


def test_a_changed_stock_is_a_conflict_and_changes_nothing() -> None:
    stock = Inventory()
    wine_id = add(stock, quantity=4)
    before = dict(stock.wines[wine_id])

    error = rejected("conflict", stock.count, wine_id, 2, 5, now=LATER)

    assert error.key == "count_changed"
    assert error.placeholders == {"quantity": 4}
    assert stock.wines[wine_id] == before


def test_a_reservation_above_the_new_stock_is_lowered() -> None:
    stock = Inventory()
    wine_id = add(stock, quantity=5)
    stock.save(wine_id, {"reserved": 3, "reserved_note": "Anna"}, now=NOW)

    counted(stock, wine_id, 2, 5, LATER)

    wine = stock.wines[wine_id]
    assert (wine["reserved"], wine["reserved_note"]) == (2, "Anna")
    counted(stock, wine_id, 0, 2, LATER)
    assert (wine["reserved"], wine["reserved_note"]) == (0, None)


@pytest.mark.parametrize("bad", [-1, 1001, 1.5, "3", None, True])
def test_quantity_and_expected_are_whole_numbers_from_0_to_1000(bad: Any) -> None:
    stock = Inventory()
    wine_id = add(stock, quantity=3)

    rejected("invalid_input", stock.count, wine_id, bad, 3, now=LATER)
    rejected("invalid_input", stock.count, wine_id, 3, bad, now=LATER)

    assert stock.wines[wine_id]["counted_at"] is None


def test_the_limits_are_valid() -> None:
    stock = Inventory()
    wine_id = add(stock, quantity=1000)

    counted(stock, wine_id, 0, 1000, LATER)
    counted(stock, wine_id, 1000, 0, LATER)

    assert stock.wines[wine_id]["quantity"] == 1000


def test_an_unknown_wine_is_not_found() -> None:
    rejected("not_found", Inventory().count, str(uuid.uuid4()), 1, 1, now=LATER)


def test_save_refuses_counted_at() -> None:
    stock = Inventory()
    wine_id = add(stock)

    error = rejected(
        "invalid_input", stock.save, wine_id, {"counted_at": LATER}, now=LATER
    )

    assert error.key == "unknown_fields"
    assert stock.wines[wine_id]["counted_at"] is None


def test_the_undo_brings_back_quantity_reservation_and_the_earlier_count() -> None:
    stock = Inventory()
    wine_id = add(stock, quantity=5)
    stock.save(wine_id, {"reserved": 3, "reserved_note": "Anna"}, now=NOW)
    draft = stock.copy()
    counted(draft, wine_id, 1, 5, EARLIER_COUNT)
    stock = draft
    draft = stock.copy()
    _, before = counted(draft, wine_id, 0, 1, LATER)
    assert before == EARLIER_COUNT

    result = apply_undo(
        draft,
        UndoEntry(
            wine_id=wine_id,
            previous_quantity=1,
            revision=1,
            reservation=(1, "Anna"),
            counted_at=before,
        ),
        now=LATER,
    )

    wine = draft.wines[wine_id]
    assert result == {"wine_id": wine_id, "quantity": 1}
    assert (wine["quantity"], wine["reserved"], wine["reserved_note"]) == (1, 1, "Anna")
    assert wine["counted_at"] == EARLIER_COUNT


def test_the_undo_of_a_first_count_makes_the_wine_uncounted_again() -> None:
    stock = Inventory()
    wine_id = add(stock, quantity=2)
    draft = stock.copy()
    counted(draft, wine_id, 2, 2, LATER)

    apply_undo(
        draft,
        UndoEntry(wine_id=wine_id, previous_quantity=2, revision=1, counted_at=None),
        now=LATER,
    )

    assert draft.wines[wine_id]["counted_at"] is None


def test_other_undos_leave_counted_at_alone() -> None:
    stock = Inventory()
    wine_id = add(stock, quantity=3)
    counted(stock, wine_id, 3, 3, LATER)
    draft = stock.copy()
    draft.adjust(wine_id, -1, now=LATER)

    apply_undo(
        draft, UndoEntry(wine_id=wine_id, previous_quantity=3, revision=1), now=LATER
    )

    assert draft.wines[wine_id]["counted_at"] == LATER


def test_a_counted_wine_keeps_its_time_in_the_archive_and_the_export() -> None:
    stock = Inventory()
    wine_id = add(stock, quantity=1)
    counted(stock, wine_id, 1, 1, LATER)
    stock.adjust(wine_id, -1, now=LATER)
    stock.delete(wine_id)
    other = add(stock, name="Other", quantity=2)
    counted(stock, other, 2, 2, EARLIER_COUNT)

    document = json.loads(export_json(stock))
    wines, consumption, archive, acquisitions, opened = parse_export(
        json.dumps(document)
    )

    assert document["format_version"] == 8
    assert wines[other]["counted_at"] == EARLIER_COUNT
    assert archive[wine_id]["counted_at"] == LATER
    assert (wines, archive) == (stock.wines, stock.archive)
    assert consumption == stock.consumption


def test_stored_counts_load_and_a_diagnostic_count_follows() -> None:
    stock = Inventory()
    one, two = add(stock, name="One"), add(stock, name="Two")
    counted(stock, one, 1, 1, LATER)

    loaded = Inventory.from_dict(stock.as_dict())

    assert loaded.wines[one]["counted_at"] == LATER
    assert loaded.wines[two]["counted_at"] is None
    assert loaded.diagnostic_counts()["wines_counted"] == 1


# --- WebSocket --------------------------------------------------------------------


async def test_count_over_the_websocket(entry, connect, hass_storage) -> None:
    """Result shape, the list, no log entries and no revision check."""
    panel = await connect()
    wine_id = await panel.add(name="Red", quantity=4)
    other = await panel.add(name="Other", quantity=1)
    await panel.ok("adjust", wine_id=other, delta=1)
    log = (await panel.ok("acquisitions"))["entries"]
    revision = await panel.revision()

    result = await panel.ok("count", wine_id=wine_id, quantity=3, expected=4)

    assert set(result) == {"revision", "wine_id", "quantity", "counted_at", "undo"}
    assert result["revision"] == revision + 1
    assert (result["wine_id"], result["quantity"], result["undo"]) == (wine_id, 3, True)
    wine = await panel.wine(wine_id)
    assert (wine["quantity"], wine["counted_at"]) == (3, result["counted_at"])
    assert wine["updated_at"] == result["counted_at"]
    assert (await panel.wine(other))["counted_at"] is None
    assert (await panel.ok("acquisitions"))["entries"] == log
    assert (await panel.ok("consumption"))["entries"] == []
    saved = hass_storage["wine_inventory.data"]["data"]["wines"]
    assert {w["id"]: w["counted_at"] for w in saved}[wine_id] == result["counted_at"]


async def test_an_unchanged_count_keeps_updated_at(entry, connect) -> None:
    panel = await connect()
    wine_id = await panel.add(quantity=2)
    before = await panel.wine(wine_id)

    result = await panel.ok("count", wine_id=wine_id, quantity=2, expected=2)

    wine = await panel.wine(wine_id)
    assert wine["updated_at"] == before["updated_at"]
    assert wine["counted_at"] == result["counted_at"] != before["counted_at"]


async def test_a_changed_stock_answers_count_changed(entry, connect) -> None:
    panel = await connect()
    wine_id = await panel.add(quantity=4)
    await panel.ok("adjust", wine_id=wine_id, delta=-1)
    before = await panel.ok("list")

    error = await panel.error_response(
        "conflict", "count", wine_id=wine_id, quantity=4, expected=4
    )

    assert error["translation_key"] == "count_changed"
    assert error["translation_domain"] == "wine_inventory"
    assert error["translation_placeholders"] == {"quantity": 3}
    assert await panel.ok("list") == before


async def test_a_booking_of_another_wine_does_not_stop_the_count(
    entry, connect
) -> None:
    """The expected stock replaces the revision (B.4 deviation)."""
    panel = await connect()
    wine_id = await panel.add(name="Red", quantity=4)
    other = await panel.add(name="Other", quantity=4)
    await panel.ok("adjust", wine_id=other, delta=-1)

    result = await panel.ok("count", wine_id=wine_id, quantity=4, expected=4)

    assert (await panel.wine(wine_id))["counted_at"] == result["counted_at"]


async def test_count_clamps_the_reservation(entry, connect) -> None:
    panel = await connect()
    wine_id = await panel.add(quantity=5)
    await panel.ok(
        "save",
        revision=await panel.revision(),
        wine_id=wine_id,
        fields={"reserved": 4, "reserved_note": "Anna"},
    )

    await panel.ok("count", wine_id=wine_id, quantity=2, expected=5)

    wine = await panel.wine(wine_id)
    assert (wine["quantity"], wine["reserved"], wine["reserved_note"]) == (2, 2, "Anna")


async def test_count_undo(entry, connect) -> None:
    """Quantity, reservation and the earlier counted_at come back."""
    panel = await connect()
    wine_id = await panel.add(quantity=5)
    await panel.ok(
        "save",
        revision=await panel.revision(),
        wine_id=wine_id,
        fields={"reserved": 4, "reserved_note": "Anna"},
    )
    first = await panel.ok("count", wine_id=wine_id, quantity=5, expected=5)
    second = await panel.ok("count", wine_id=wine_id, quantity=1, expected=5)
    assert (await panel.wine(wine_id))["reserved"] == 1

    undone = await panel.ok("undo", revision=second["revision"])

    assert (undone["wine_id"], undone["quantity"]) == (wine_id, 5)
    wine = await panel.wine(wine_id)
    assert (wine["quantity"], wine["reserved"], wine["reserved_note"]) == (5, 4, "Anna")
    assert wine["counted_at"] == first["counted_at"]
    # One step only: the undo of the first count is gone with the second.
    await panel.error("undo_unavailable", "undo", revision=undone["revision"])


async def test_the_undo_of_a_first_count_clears_counted_at(entry, connect) -> None:
    panel = await connect()
    wine_id = await panel.add(quantity=2)
    result = await panel.ok("count", wine_id=wine_id, quantity=2, expected=2)

    await panel.ok("undo", revision=result["revision"])

    assert (await panel.wine(wine_id))["counted_at"] is None


async def test_a_change_after_the_count_ends_its_undo(entry, connect) -> None:
    panel = await connect()
    wine_id = await panel.add(quantity=2)
    result = await panel.ok("count", wine_id=wine_id, quantity=1, expected=2)
    await panel.ok("adjust", wine_id=wine_id, delta=1)

    await panel.error("undo_unavailable", "undo", revision=result["revision"])


@pytest.mark.parametrize(
    "payload",
    [
        {"quantity": 1},
        {"wine_id": "x", "quantity": 1, "expected": 1},
        {"quantity": -1, "expected": 1},
        {"quantity": 1, "expected": 1001},
        {"quantity": "1", "expected": 1},
        {"quantity": 1, "expected": None},
    ],
)
async def test_count_rejects_a_bad_payload(entry, connect, payload: dict) -> None:
    panel = await connect()
    wine_id = await panel.add(quantity=1)
    revision = await panel.revision()

    await panel.error_response(
        "not_found" if payload.get("wine_id") == "x" else "invalid_input",
        "count",
        **{"wine_id": wine_id, **payload},
    )

    assert await panel.revision() == revision
    assert (await panel.wine(wine_id))["counted_at"] is None


async def test_a_user_who_may_book_may_count(
    hass: HomeAssistant, entry, connect, hass_read_only_access_token
) -> None:
    """Write permission: read-only users get ``forbidden`` and nothing changes."""
    admin = await connect()
    wine_id = await admin.add(quantity=3)
    reader = await connect(hass_read_only_access_token)
    revision = await admin.revision()

    await reader.error("forbidden", "count", wine_id=wine_id, quantity=0, expected=3)

    assert await admin.revision() == revision
    assert (await admin.wine(wine_id))["counted_at"] is None
    await admin.ok("count", wine_id=wine_id, quantity=3, expected=3)


async def test_counted_at_is_never_sent_by_a_client(entry, connect) -> None:
    """``create``, ``save`` and ``import`` refuse the field; it is set by count only."""
    panel = await connect()
    wine_id = await panel.add(quantity=2)
    revision = await panel.revision()
    stamp = "2026-12-01T10:00:00+00:00"

    for command, payload in (
        ("create", {"wine": {"name": "New", "quantity": 1, "counted_at": stamp}}),
        (
            "save",
            {"revision": revision, "wine_id": wine_id, "fields": {"counted_at": stamp}},
        ),
        (
            "import",
            {"items": [{"wine": {"name": "New", "quantity": 1, "counted_at": stamp}}]},
        ),
        (
            "import",
            {
                "items": [
                    {"wine_id": wine_id, "add": 1, "fields": {"counted_at": stamp}}
                ]
            },
        ),
    ):
        error = await panel.error_response("invalid_input", command, **payload)
        assert error["translation_key"] == "unknown_fields", command

    assert await panel.revision() == revision
    assert (await panel.wine(wine_id))["counted_at"] is None


async def test_import_and_create_start_uncounted(entry, connect) -> None:
    panel = await connect()
    created = await panel.add(name="Created")
    imported = (
        await panel.ok("import", items=[{"wine": {"name": "Imported", "quantity": 1}}])
    )["wine_ids"][0]

    assert (await panel.wine(created))["counted_at"] is None
    assert (await panel.wine(imported))["counted_at"] is None
    await panel.ok("count", wine_id=imported, quantity=1, expected=1)
    await panel.ok("import", items=[{"wine_id": imported, "add": 1}])
    # An import adds bottles to a counted wine and keeps the time of the count.
    assert (await panel.wine(imported))["counted_at"] is not None


async def test_the_diagnostics_count_the_counted_wines(
    hass: HomeAssistant, entry, connect
) -> None:
    from custom_components.wine_inventory.diagnostics import (
        async_get_config_entry_diagnostics,
    )

    panel = await connect()
    one = await panel.add(name="One")
    await panel.add(name="Two")
    before = await async_get_config_entry_diagnostics(hass, entry)
    assert before["counts"]["wines_counted"] == 0
    result = await panel.ok("count", wine_id=one, quantity=1, expected=1)

    data = json.loads(json.dumps(await async_get_config_entry_diagnostics(hass, entry)))

    assert data["counts"]["wines_counted"] == 1
    assert result["counted_at"] not in json.dumps(data)

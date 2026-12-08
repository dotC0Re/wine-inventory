"""Opened bottles (B.8.12, stages O1 and the server part of O3)."""

import json
import uuid
from datetime import date
from typing import Any
from zoneinfo import ZoneInfo

import pytest
import voluptuous as vol
from homeassistant.auth.const import GROUP_ID_READ_ONLY
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import ServiceValidationError, Unauthorized
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from custom_components.wine_inventory.const import DOMAIN, OPEN_KEEPING_DAYS
from custom_components.wine_inventory.inventory import (
    MAX_OPENED,
    OPENED_FIELDS,
    Inventory,
    InventoryError,
    UndoBook,
    UndoEntry,
    export_json,
    keeping_days,
    open_days,
    open_state,
    parse_export,
)

from .conftest import set_up_first_entry
from .test_action_and_sensors import add as add_wine
from .test_inventory import LATER, NOW, YEAR, add, downgrade, rejected
from .test_websocket_api import token_for

BERLIN = ZoneInfo("Europe/Berlin")
OPEN_BOTTLES = "sensor.wine_inventory_open_bottles"
OPEN_OVERDUE = "sensor.wine_inventory_open_overdue"

# --- Keeping time and state ---------------------------------------------------


def test_keeping_table() -> None:
    """Every wine type has both ways of keeping; gas is always up to 28 days."""
    assert set(OPEN_KEEPING_DAYS) == {
        "sparkling",
        "white",
        "rose",
        "red",
        "orange",
        "other",
        "unknown",
        "dessert",
        "fortified",
    }
    assert keeping_days("sparkling", "standard") == (1, 3)
    for kind in ("white", "rose", "red", "orange", "other", "unknown"):
        assert keeping_days(kind, "standard") == (3, 5)
    assert keeping_days("dessert", "standard") == (5, 7)
    assert keeping_days("fortified", "standard") == (7, 28)
    for kind in OPEN_KEEPING_DAYS:
        assert keeping_days(kind, "gas") == (None, 28)


def test_days_are_whole_local_calendar_days() -> None:
    """Opened at 23:00 local, a bottle is open for 1 day at 00:01 (F-155)."""
    opened = "2026-06-01T21:00:00+00:00"  # 23:00 in Berlin
    assert open_days(opened, date(2026, 6, 1), BERLIN) == 0
    assert open_days(opened, date(2026, 6, 2), BERLIN) == 1
    assert open_days(opened, date(2026, 6, 9), BERLIN) == 8
    # A day in the future never counts backwards.
    assert open_days(opened, date(2026, 5, 30), BERLIN) == 0
    # The same instant is the next day for a zone further east.
    assert open_days("2026-06-01T23:00:00+00:00", date(2026, 6, 2), BERLIN) == 0


@pytest.mark.parametrize(
    ("wine_type", "preservation", "days", "state"),
    [
        ("red", "standard", 0, "fresh"),
        ("red", "standard", 4, "fresh"),
        ("red", "standard", 5, "last_day"),
        ("red", "standard", 6, "past"),
        ("sparkling", "standard", 2, "fresh"),
        ("sparkling", "standard", 3, "last_day"),
        ("sparkling", "standard", 4, "past"),
        ("fortified", "standard", 28, "last_day"),
        ("fortified", "standard", 29, "past"),
        ("red", "gas", 27, "fresh"),
        ("red", "gas", 28, "last_day"),
        ("red", "gas", 29, "past"),
    ],
)
def test_state_of_a_record(
    wine_type: str, preservation: str, days: int, state: str
) -> None:
    assert open_state(wine_type, preservation, days) == state


# --- Rules in the domain ------------------------------------------------------

AT = "2026-12-01T18:00:00+00:00"


def opened_stock(**fields: Any) -> tuple[Inventory, str]:
    stock = Inventory()
    return stock, add(stock, quantity=3, wine_type="red", **fields)


def test_open_with_a_withdrawal() -> None:
    """The withdrawal is the one of -1: reservation, entry, user."""
    stock, wine_id = opened_stock()
    stock.save(wine_id, {"reserved": 3, "reserved_note": "gift"}, now=NOW)
    opened_id, entry_id = str(uuid.uuid4()), str(uuid.uuid4())

    result = stock.open_bottle(
        wine_id,
        now=LATER,
        preservation="gas",
        note="  Anna's birthday ",
        opened_at=AT,
        opened_id=opened_id,
        entry_id=entry_id,
        booked_by="ann",
    )

    assert result == (3, 2)
    assert stock.wines[wine_id]["quantity"] == 2
    assert stock.wines[wine_id]["reserved"] == 2
    assert stock.consumption[-1] == {
        "id": entry_id,
        "wine_id": wine_id,
        "at": LATER,
        "count": 1,
        "value_cents": None,
        "reason": "drunk",
        "note": None,
        "rating": None,
        "user_id": "ann",
    }
    assert stock.opened == [
        {
            "id": opened_id,
            "wine_id": wine_id,
            "opened_at": AT,
            "preservation": "gas",
            "note": "Anna's birthday",
            "user_id": "ann",
        }
    ]
    assert tuple(stock.opened[0]) == OPENED_FIELDS


def test_open_without_a_withdrawal_and_defaults() -> None:
    stock, wine_id = opened_stock()

    assert stock.open_bottle(wine_id, now=LATER, withdraw=False) == (3, 3)

    record = stock.opened[0]
    assert (record["opened_at"], record["preservation"]) == (LATER, "standard")
    assert (record["note"], record["user_id"]) == (None, None)
    assert stock.consumption == []
    assert stock.wines[wine_id]["quantity"] == 3


def test_open_at_stock_zero() -> None:
    """The withdrawal is refused and nothing changes; recording alone works."""
    stock = Inventory()
    wine_id = add(stock, quantity=1)
    stock.adjust(wine_id, -1, now=LATER)
    before = stock.copy()

    error = rejected("invalid_input", stock.open_bottle, wine_id, now=LATER)

    assert error.key == "quantity_below_zero"
    assert stock == before
    stock.open_bottle(wine_id, now=LATER, withdraw=False)
    assert len(stock.opened) == 1
    rejected("invalid_input", stock.open_bottle, wine_id, now=LATER, withdraw="yes")


@pytest.mark.parametrize(
    ("changes", "key"),
    [
        ({"preservation": "cold"}, "unknown_value"),
        ({"note": "x" * 161}, "text_too_long"),
        ({"note": "two\nlines"}, "control_characters"),
        ({"note": 7}, "text_required"),
        ({"opened_at": "2026-12-03T10:00:00+00:00"}, "at_in_future"),
        ({"opened_at": "1899-12-31T23:00:00+00:00"}, "at_too_old"),
        ({"opened_at": "2026-12-01T10:00:00"}, "at_invalid"),
        ({"opened_at": 5}, "at_invalid"),
    ],
)
def test_bad_input_is_refused_and_changes_nothing(
    changes: dict[str, Any], key: str
) -> None:
    stock, wine_id = opened_stock()
    before = stock.copy()

    error = rejected("invalid_input", stock.open_bottle, wine_id, now=LATER, **changes)

    assert error.key == key
    if key.startswith("at_"):
        assert error.placeholders["field"] == "opened_at"
    assert stock == before


def test_an_empty_note_becomes_none_and_unknown_wines_are_refused() -> None:
    stock, wine_id = opened_stock()
    stock.open_bottle(wine_id, now=LATER, note="   ", withdraw=False)
    assert stock.opened[0]["note"] is None
    error = rejected("not_found", stock.open_bottle, str(uuid.uuid4()), now=LATER)
    assert error.key == "wine_not_found"


def test_records_are_ordered_by_time_and_limited() -> None:
    stock, wine_id = opened_stock()
    for at in (
        "2026-12-01T12:00:00+00:00",
        "2026-12-01T08:00:00+00:00",
        "2026-12-01T10:00:00+00:00",
    ):
        stock.open_bottle(wine_id, now=LATER, withdraw=False, opened_at=at)
    assert [r["opened_at"] for r in stock.opened] == [
        "2026-12-01T08:00:00+00:00",
        "2026-12-01T10:00:00+00:00",
        "2026-12-01T12:00:00+00:00",
    ]
    for _ in range(MAX_OPENED - 3):
        stock.open_bottle(wine_id, now=LATER, withdraw=False)
    before = stock.copy()

    error = rejected("invalid_input", stock.open_bottle, wine_id, now=LATER)

    assert error.key == "too_many_opened"
    assert error.placeholders == {"maximum": 50}
    assert stock == before


def test_update_and_finish() -> None:
    stock, wine_id = opened_stock()
    for at in ("2026-12-01T08:00:00+00:00", "2026-12-01T10:00:00+00:00"):
        stock.open_bottle(wine_id, now=LATER, withdraw=False, opened_at=at, note="x")
    first, second = (r["id"] for r in stock.opened)

    stock.update_opened(
        first, "gas", None, opened_at="2026-12-01T12:00:00+00:00", now=LATER
    )

    assert [r["id"] for r in stock.opened] == [second, first]
    assert (stock.opened[1]["preservation"], stock.opened[1]["note"]) == ("gas", None)
    # Without ``opened_at`` the time stays.
    stock.update_opened(first, "standard", "again", now=LATER)
    assert stock.opened[1]["opened_at"] == "2026-12-01T12:00:00+00:00"
    rejected("invalid_input", stock.update_opened, first, "x", None, now=LATER)
    rejected(
        "invalid_input",
        stock.update_opened,
        first,
        "gas",
        None,
        opened_at="2027-01-01T00:00:00+00:00",
        now=LATER,
    )
    missing = rejected(
        "not_found", stock.update_opened, str(uuid.uuid4()), "gas", None, now=LATER
    )
    assert missing.key == "opened_not_found"

    stock.finish_opened(second)
    assert [r["id"] for r in stock.opened] == [first]
    assert stock.wines[wine_id]["quantity"] == 3
    assert rejected("not_found", stock.finish_opened, second).key == "opened_not_found"
    assert stock.oldest_opened(wine_id) == first
    stock.finish_opened(first)
    assert rejected("not_found", stock.oldest_opened, wine_id).key == "no_open_bottle"


def test_deleting_a_wine_removes_its_records_but_never_archives_it() -> None:
    stock = Inventory()
    kept = add(stock, name="Kept", quantity=2)
    gone = add(stock, name="Gone", quantity=1)
    stock.open_bottle(kept, now=LATER, withdraw=False)
    stock.open_bottle(gone, now=LATER, withdraw=True)
    assert stock.wines[gone]["quantity"] == 0

    assert stock.delete(gone, with_history=True) is False

    assert [r["wine_id"] for r in stock.opened] == [kept]
    assert gone not in stock.archive
    # Without ``with_history`` the wine is archived; its record still goes.
    other = add(stock, name="Other", quantity=1)
    stock.open_bottle(other, now=LATER, withdraw=True)
    assert stock.delete(other) is True
    assert [r["wine_id"] for r in stock.opened] == [kept]
    assert other in stock.archive


def test_view_carries_the_records_and_the_summary() -> None:
    stock, wine_id = opened_stock()
    other = add(stock, name="Fizz", wine_type="sparkling")
    stock.open_bottle(
        wine_id,
        now=LATER,
        withdraw=False,
        opened_at="2026-12-01T10:00:00+00:00",
        note="n",
    )
    stock.open_bottle(
        wine_id,
        now=LATER,
        withdraw=False,
        opened_at="2026-11-20T10:00:00+00:00",
        preservation="gas",
    )
    stock.open_bottle(
        other, now=LATER, withdraw=False, opened_at="2026-11-30T10:00:00+00:00"
    )

    view = stock.view(YEAR, date(2026, 12, 2), BERLIN)

    by_name = {wine["name"]: wine for wine in view["wines"]}
    red = by_name["Test Red"]["open_bottles"]
    assert [record["opened_at"] for record in red] == [
        "2026-11-20T10:00:00+00:00",
        "2026-12-01T10:00:00+00:00",
    ]
    assert set(red[0]) == {
        "id",
        "opened_at",
        "preservation",
        "note",
        "keeps_min_days",
        "keeps_max_days",
    }
    assert (red[0]["keeps_min_days"], red[0]["keeps_max_days"]) == (None, 28)
    assert (red[1]["keeps_min_days"], red[1]["keeps_max_days"]) == (3, 5)
    assert (by_name["Fizz"]["open_bottles"][0]["keeps_max_days"]) == 3
    # Only the sparkling one is past its time: opened 2 days ago, last day is 3.
    assert view["summary"]["open_bottles"] == 3
    assert view["summary"]["open_overdue"] == 0
    later = stock.view(YEAR, date(2026, 12, 4), BERLIN)
    assert later["summary"]["open_overdue"] == 1
    listed = stock.open_overview(date(2026, 12, 4), BERLIN)["bottles"]
    # The overdue sparkling wine comes before the bottle that is open longer.
    assert (listed[0]["wine"], listed[0]["state"]) == ("Fizz", "past")
    assert listed[1]["days"] == 14


def test_overview_lists_at_most_ten_longest_open_first() -> None:
    stock, wine_id = opened_stock()
    for day in range(1, 13):
        stock.open_bottle(
            wine_id,
            now=LATER,
            withdraw=False,
            opened_at=f"2026-11-{day:02d}T10:00:00+00:00",
        )

    overview = stock.open_overview(date(2026, 12, 2), BERLIN)

    assert overview["count"] == 12
    assert overview["overdue"] == 12
    assert len(overview["bottles"]) == 10
    assert overview["bottles"][0] == {"wine": "Test Red", "days": 31, "state": "past"}
    assert [b["days"] for b in overview["bottles"]] == sorted(
        (b["days"] for b in overview["bottles"]), reverse=True
    )


# --- Storage and export -------------------------------------------------------


def exported() -> tuple[Inventory, str, dict[str, Any]]:
    stock, wine_id = opened_stock()
    stock.open_bottle(wine_id, now=LATER, opened_at=AT, note="n", booked_by="ann")
    return stock, wine_id, json.loads(export_json(stock))


def test_storage_and_export_round_trip() -> None:
    stock, wine_id, document = exported()

    assert Inventory.from_dict(stock.as_dict()) == stock
    assert document["format_version"] == 7
    assert [tuple(record) for record in document["opened"]] == [OPENED_FIELDS]
    wines, _, _, _, opened = parse_export(json.dumps(document))
    assert (wines, opened) == (stock.wines, stock.opened)


@pytest.mark.parametrize("version", [1, 2, 3, 4, 5, 6])
def test_older_formats_have_no_opened_bottles(version: int) -> None:
    stock, _, _ = exported()
    document = downgrade(json.loads(export_json(stock)), version)

    assert parse_export(json.dumps(document))[4] == []
    document["opened"] = []
    error = rejected("invalid_input", parse_export, json.dumps(document))
    assert error.key == "backup_unknown_format"


def test_format_7_requires_the_key() -> None:
    _, _, document = exported()
    del document["opened"]
    error = rejected("invalid_input", parse_export, json.dumps(document))
    assert error.key == "backup_unknown_format"


def test_bad_records_are_refused_with_position_and_log() -> None:
    """Every error key of the opened list (concept 4.3)."""
    stock, wine_id, document = exported()
    record = document["opened"][0]
    other = {**record, "id": str(uuid.uuid4())}
    gone = add(stock, name="Gone", quantity=1)
    stock.adjust(gone, -1, now=LATER)
    stock.delete(gone)
    archived = {**record, "id": str(uuid.uuid4()), "wine_id": gone}

    def refuse(opened: Any, **extra: Any) -> Any:
        return rejected(
            "invalid_input",
            parse_export,
            json.dumps({**document, "opened": opened, **extra}),
        )

    assert refuse({}).key == "opened_list_required"
    assert refuse(None).key == "opened_list_required"
    assert refuse([record] * 51).key == "too_many_opened"
    assert refuse([record] * 51).placeholders == {"maximum": 50}
    missing = refuse([record, {k: v for k, v in other.items() if k != "note"}])
    assert (missing.key, missing.placeholders) == (
        "opened_fields_missing",
        {"position": 2, "log": "opened"},
    )
    assert refuse([record, {**other, "extra": 1}]).key == "unknown_fields"
    duplicate = refuse([record, dict(record)])
    assert (duplicate.key, duplicate.placeholders) == (
        "duplicate_opened_id",
        {"position": 2, "log": "opened"},
    )
    unknown = refuse([{**record, "wine_id": str(uuid.uuid4())}])
    assert (unknown.key, unknown.placeholders) == (
        "opened_wine_unknown",
        {"position": 1, "log": "opened"},
    )
    # A record names a wine of the catalog, never an archived one.
    stock_document = json.loads(export_json(stock))
    stock_document["opened"] = [archived]
    assert (
        rejected("invalid_input", parse_export, json.dumps(stock_document)).key
        == "opened_wine_unknown"
    )
    for changes, key in (
        ({"preservation": "cold"}, "unknown_value"),
        ({"note": "x" * 161}, "text_too_long"),
        ({"note": "a\nb"}, "control_characters"),
        ({"opened_at": "yesterday"}, "invalid_timestamp"),
        ({"opened_at": "2026-12-01T10:00:00+01:00"}, "invalid_timestamp"),
        ({"opened_at": "1899-01-01T00:00:00+00:00"}, "at_too_old"),
        ({"id": "x"}, "invalid_wine_id"),
        ({"user_id": 5}, "text_required"),
    ):
        error = refuse([{**record, **changes}])
        assert error.key == key, changes
        assert error.placeholders["position"] == 1
        assert error.placeholders["log"] == "opened"


def test_a_stored_state_needs_the_key_and_valid_records() -> None:
    stock, _, _ = exported()
    data = stock.as_dict()
    del data["opened"]
    rejected("invalid_input", Inventory.from_dict, data)
    data = stock.as_dict()
    data["opened"][0]["wine_id"] = str(uuid.uuid4())
    rejected("invalid_input", Inventory.from_dict, data)


def test_records_are_ordered_when_read() -> None:
    stock, wine_id = opened_stock()
    for at in ("2026-12-01T08:00:00+00:00", "2026-12-01T10:00:00+00:00"):
        stock.open_bottle(wine_id, now=LATER, withdraw=False, opened_at=at)
    data = stock.as_dict()
    data["opened"].reverse()

    assert [r["opened_at"] for r in Inventory.from_dict(data).opened] == [
        "2026-12-01T08:00:00+00:00",
        "2026-12-01T10:00:00+00:00",
    ]


def test_undo_entry_carries_the_opened_id() -> None:
    book = UndoBook()
    opened_id = str(uuid.uuid4())
    book.record(
        "ann",
        UndoEntry(wine_id="w", previous_quantity=3, revision=5, opened_id=opened_id),
    )

    book.carry_forward("ann", "other", 5, 6)
    rejected("undo_unavailable", book.lookup, "ann", 6, 6)
    book.carry_forward("ann", opened_id, 5, 6)
    assert book.lookup("ann", 6, 6).opened_id == opened_id
    book.end_for_entry("ann", opened_id)
    rejected("undo_unavailable", book.lookup, "ann", 6, 6)


# --- Commands -----------------------------------------------------------------


async def test_open_command_and_list(
    hass: HomeAssistant, entry, connect, freezer
) -> None:
    await hass.config.async_set_time_zone("Europe/Berlin")
    panel = await connect()
    freezer.move_to("2026-06-10T12:00:00+00:00")
    wine_id = await panel.add(quantity=2, wine_type="red")
    revision = await panel.revision()

    result = await panel.ok(
        "open",
        wine_id=wine_id,
        preservation="gas",
        note="Anna",
        opened_at="2026-06-08T10:00:00+00:00",
    )

    assert uuid.UUID(result.pop("opened_id")).version == 4
    consumption_id = result.pop("consumption_id")
    assert result == {
        "revision": revision + 1,
        "previous": 2,
        "quantity": 1,
        "undo": True,
    }
    log = (await panel.ok("consumption"))["entries"]
    assert [(e["id"], e["reason"], e["count"]) for e in log] == [
        (consumption_id, "drunk", 1)
    ]
    assert log[0]["user_id"] is not None
    listed = await panel.ok("list")
    wine = listed["wines"][0]
    assert wine["quantity"] == 1
    assert [
        (r["preservation"], r["note"], r["keeps_min_days"], r["keeps_max_days"])
        for r in wine["open_bottles"]
    ] == [("gas", "Anna", None, 28)]
    assert listed["summary"]["open_bottles"] == 1
    assert listed["summary"]["open_overdue"] == 0
    assert stored_opened(hass)[0]["user_id"] == log[0]["user_id"]


def stored_opened(hass: HomeAssistant) -> list[dict[str, Any]]:
    inventory = hass.config_entries.async_loaded_entries(DOMAIN)[0].runtime_data
    return inventory._stock.opened


async def test_open_without_a_withdrawal(entry, connect) -> None:
    panel = await connect()
    wine_id = await panel.add(quantity=2)

    result = await panel.ok("open", wine_id=wine_id, withdraw=False)

    assert result["consumption_id"] is None
    assert (result["previous"], result["quantity"]) == (2, 2)
    assert (await panel.ok("consumption"))["entries"] == []
    assert (await panel.wine(wine_id))["quantity"] == 2
    assert len((await panel.wine(wine_id))["open_bottles"]) == 1


async def test_open_at_stock_zero_and_bad_input(entry, connect) -> None:
    panel = await connect()
    wine_id = await panel.add(quantity=1)
    await panel.ok("adjust", wine_id=wine_id, delta=-1)
    revision = await panel.revision()

    error = await panel.error_response("invalid_input", "open", wine_id=wine_id)
    assert error["translation_key"] == "quantity_below_zero"
    assert await panel.revision() == revision
    await panel.ok("open", wine_id=wine_id, withdraw=False)

    for payload, key in (
        ({"withdraw": "yes"}, "flag_required"),
        ({"preservation": "cold"}, "unknown_value"),
        ({"note": "a\nb"}, "control_characters"),
        ({"opened_at": "2999-01-01T00:00:00+00:00"}, "at_in_future"),
        ({"wine_id": None}, "text_required"),
    ):
        data = {"wine_id": wine_id, "withdraw": False, **payload}
        error = await panel.error_response("invalid_input", "open", **data)
        assert error["translation_key"] == key, payload
    error = await panel.error_response("not_found", "open", wine_id=str(uuid.uuid4()))
    assert error["translation_key"] == "wine_not_found"


async def test_open_keeps_a_wine_at_stock_zero_in_the_list(entry, connect) -> None:
    panel = await connect()
    wine_id = await panel.add(quantity=1)

    await panel.ok("open", wine_id=wine_id)

    wine = await panel.wine(wine_id)
    assert (wine["quantity"], len(wine["open_bottles"])) == (0, 1)


async def test_undo_of_an_opening(entry, connect) -> None:
    """The record goes, the bottle, the reservation and the entry come back."""
    panel = await connect()
    wine_id = await panel.add(quantity=3)
    revision = await panel.revision()
    await panel.ok("save", revision=revision, wine_id=wine_id, fields={"reserved": 3})
    opened = await panel.ok("open", wine_id=wine_id)

    undone = await panel.ok("undo", revision=opened["revision"])

    assert undone["quantity"] == 3
    wine = await panel.wine(wine_id)
    assert (wine["quantity"], wine["reserved"], wine["open_bottles"]) == (3, 3, [])
    assert (await panel.ok("consumption"))["entries"] == []
    await panel.error("undo_unavailable", "undo", revision=undone["revision"])


async def test_undo_of_a_record_only_opening_keeps_the_stock(entry, connect) -> None:
    panel = await connect()
    wine_id = await panel.add(quantity=2)
    opened = await panel.ok("open", wine_id=wine_id, withdraw=False)

    undone = await panel.ok("undo", revision=opened["revision"])

    assert undone["quantity"] == 2
    assert (await panel.wine(wine_id))["open_bottles"] == []


async def test_editing_moves_the_undo_along_and_finishing_ends_it(
    entry, connect
) -> None:
    panel = await connect()
    wine_id = await panel.add(quantity=3)
    opened = await panel.ok("open", wine_id=wine_id)
    entry_id = opened["opened_id"]

    updated = await panel.ok(
        "opened_update",
        revision=opened["revision"],
        entry_id=entry_id,
        preservation="gas",
        note="edited",
    )
    record = (await panel.wine(wine_id))["open_bottles"][0]
    assert (record["preservation"], record["note"]) == ("gas", "edited")

    again = await panel.ok(
        "opened_update",
        revision=updated["revision"],
        entry_id=entry_id,
        preservation="standard",
        opened_at="2026-01-01T10:00:00+00:00",
    )
    record = (await panel.wine(wine_id))["open_bottles"][0]
    assert (record["note"], record["opened_at"]) == (None, "2026-01-01T10:00:00+00:00")

    undone = await panel.ok("undo", revision=again["revision"])
    assert undone["quantity"] == 3
    assert (await panel.wine(wine_id))["open_bottles"] == []

    second = await panel.ok("open", wine_id=wine_id)
    finished = await panel.ok(
        "opened_finish", revision=second["revision"], entry_id=second["opened_id"]
    )
    assert set(finished) == {"revision"}
    wine = await panel.wine(wine_id)
    # Finishing books nothing: the stock stays as the opening left it.
    assert (wine["quantity"], wine["open_bottles"]) == (2, [])
    assert len((await panel.ok("consumption"))["entries"]) == 1
    await panel.error("undo_unavailable", "undo", revision=finished["revision"])


async def test_update_and_finish_check_revision_and_entry(entry, connect) -> None:
    panel = await connect()
    wine_id = await panel.add()
    opened = await panel.ok("open", wine_id=wine_id, withdraw=False)
    revision, entry_id = opened["revision"], opened["opened_id"]

    await panel.error(
        "conflict",
        "opened_update",
        revision=revision - 1,
        entry_id=entry_id,
        preservation="gas",
    )
    await panel.error(
        "conflict", "opened_finish", revision=revision - 1, entry_id=entry_id
    )
    for command, extra in (
        ("opened_update", {"preservation": "gas"}),
        ("opened_finish", {}),
    ):
        error = await panel.error_response(
            "not_found", command, revision=revision, entry_id=str(uuid.uuid4()), **extra
        )
        assert error["translation_key"] == "opened_not_found"
    await panel.error(
        "invalid_input",
        "opened_update",
        revision=revision,
        entry_id=entry_id,
        preservation="cold",
    )
    await panel.error(
        "invalid_input",
        "opened_update",
        revision=revision,
        entry_id=entry_id,
        preservation="gas",
        opened_at="2999-01-01T00:00:00+00:00",
    )


async def test_permissions(hass: HomeAssistant, entry, connect) -> None:
    admin = await connect()
    wine_id = await admin.add()
    opened = await admin.ok("open", wine_id=wine_id, withdraw=False)
    reader = await connect(await token_for(hass, GROUP_ID_READ_ONLY))

    assert len((await reader.ok("list"))["wines"][0]["open_bottles"]) == 1
    await reader.error("forbidden", "open", wine_id=wine_id)
    await reader.error(
        "forbidden",
        "opened_update",
        revision=opened["revision"],
        entry_id=opened["opened_id"],
        preservation="gas",
    )
    await reader.error(
        "forbidden",
        "opened_finish",
        revision=opened["revision"],
        entry_id=opened["opened_id"],
    )


async def test_delete_removes_the_records_and_restore_replaces_them(
    entry, connect
) -> None:
    panel = await connect()
    wine_id = await panel.add(quantity=1)
    opened = await panel.ok("open", wine_id=wine_id)
    document = (await panel.ok("export"))["json"]
    assert json.loads(document)["opened"][0]["id"] == opened["opened_id"]

    deleted = await panel.ok(
        "delete", revision=opened["revision"], wine_id=wine_id, with_history=True
    )
    listed = await panel.ok("list")
    assert (listed["wines"], listed["summary"]["open_bottles"]) == ([], 0)

    await panel.ok(
        "restore", revision=deleted["revision"], json=document, confirmed=True
    )
    wine = await panel.wine(wine_id)
    assert [r["id"] for r in wine["open_bottles"]] == [opened["opened_id"]]

    format_6 = downgrade(json.loads(document), 6)
    await panel.ok(
        "restore",
        revision=await panel.revision(),
        json=json.dumps(format_6),
        confirmed=True,
    )
    assert (await panel.wine(wine_id))["open_bottles"] == []
    await panel.error(
        "invalid_input",
        "restore",
        revision=await panel.revision(),
        json=json.dumps({**json.loads(document), "opened": [{}]}),
        confirmed=True,
    )


# --- Actions ------------------------------------------------------------------


async def call(hass: HomeAssistant, service: str, **data: Any) -> Any:
    context = data.pop("context", None)
    return await hass.services.async_call(
        DOMAIN,
        service,
        data,
        blocking=True,
        context=context,
        return_response=service == "list",
    )


async def test_open_and_finish_actions(hass: HomeAssistant, entry) -> None:
    wine_id = await add_wine(entry, name="Cuvée Open", quantity=3)
    await add_wine(entry, name="Cuvée Open", vintage=2020, quantity=1)

    with pytest.raises(ServiceValidationError) as ambiguous:
        await call(hass, "open", name="cuvée  open")
    assert ambiguous.value.translation_key == "name_ambiguous"

    await call(hass, "open", wine_id=wine_id, preservation="gas", note="Dinner")
    await call(hass, "open", name="Cuvée Open", vintage=2020, withdraw=False)
    await call(hass, "open", wine_id=wine_id, withdraw=False)

    listed = await call(hass, "list", in_stock=False)
    by_quantity = {w["id"]: w for w in listed["wines"]}
    assert by_quantity[wine_id]["quantity"] == 2
    records = by_quantity[wine_id]["open_bottles"]
    assert [r["preservation"] for r in records] == ["gas", "standard"]
    only_open = await call(hass, "list", open=True)
    assert len(only_open["wines"]) == 2
    assert len((await call(hass, "list", open=False))["wines"]) == 2

    await call(hass, "finish", wine_id=wine_id)
    remaining = await call(hass, "list")
    assert [
        len(w["open_bottles"]) for w in remaining["wines"] if w["id"] == wine_id
    ] == [1]
    await call(hass, "finish", name="Cuvée Open", vintage=2020)
    await call(hass, "finish", wine_id=wine_id)
    assert (await call(hass, "list", open=True))["wines"] == []
    with pytest.raises(ServiceValidationError) as nothing:
        await call(hass, "finish", wine_id=wine_id)
    assert nothing.value.translation_key == "no_open_bottle"
    with pytest.raises(ServiceValidationError) as unknown:
        await call(hass, "open", name="Nobody")
    assert unknown.value.translation_key == "name_not_found"
    empty_id = await _empty(entry)
    with pytest.raises(ServiceValidationError) as empty:
        await call(hass, "open", wine_id=empty_id)
    assert empty.value.translation_key == "quantity_below_zero"


async def _empty(entry) -> str:
    wine_id = await add_wine(entry, name="Empty", quantity=1)
    await entry.runtime_data.async_adjust(-1, wine_id=wine_id)
    return wine_id


async def test_action_schemas_and_callers(
    hass: HomeAssistant, entry, hass_read_only_user
) -> None:
    wine_id = await add_wine(entry)
    for service, data in (
        ("open", {}),
        ("open", {"wine_id": wine_id, "name": "x"}),
        ("open", {"wine_id": wine_id, "vintage": 2020}),
        ("open", {"wine_id": wine_id, "preservation": "cold"}),
        ("open", {"wine_id": wine_id, "withdraw": "maybe"}),
        ("finish", {}),
        ("finish", {"wine_id": wine_id, "name": "x"}),
        ("finish", {"wine_id": wine_id, "location": "x"}),
    ):
        with pytest.raises(vol.Invalid):
            await call(hass, service, **data)

    for service in ("open", "finish"):
        with pytest.raises(Unauthorized):
            await call(
                hass,
                service,
                wine_id=wine_id,
                context=Context(user_id=hass_read_only_user.id),
            )
    assert (await call(hass, "list"))["wines"][0]["open_bottles"] == []


async def test_action_booking_can_be_undone_by_its_user(
    hass: HomeAssistant, entry
) -> None:
    """A user's opening through the action records the user and the undo."""
    wine_id = await add_wine(entry, quantity=2)
    user = await hass.auth.async_create_user("Cook", group_ids=["system-users"])

    await call(hass, "open", wine_id=wine_id, context=Context(user_id=user.id))

    inventory = entry.runtime_data
    assert inventory.consumption(wine_id)["entries"][0]["user_id"] == user.id
    revision = inventory.view()["revision"]
    result = await inventory.async_undo(revision, user_id=user.id)
    assert result["quantity"] == 2
    assert inventory.view()["wines"][0]["open_bottles"] == []
    with pytest.raises(InventoryError):
        await inventory.async_undo(revision, user_id=user.id)


# --- Sensors ------------------------------------------------------------------


async def test_sensors(hass: HomeAssistant, freezer) -> None:
    # The daily tick follows the time zone in force when the entry is set up.
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to("2026-06-09T12:00:00+00:00")
    entry = await set_up_first_entry(hass)
    assert hass.states.get(OPEN_BOTTLES).state == "0"
    assert hass.states.get(OPEN_OVERDUE).state == "0"
    assert hass.states.get(OPEN_BOTTLES).attributes["bottles"] == []
    assert "bottles" not in hass.states.get(OPEN_OVERDUE).attributes
    wine_id = await add_wine(entry, name="Open Red", quantity=3, wine_type="red")
    inventory = entry.runtime_data

    await inventory.async_open(
        wine_id=wine_id, withdraw=False, opened_at="2026-06-04T12:00:00+00:00"
    )
    await inventory.async_open(
        wine_id=wine_id, withdraw=False, opened_at="2026-06-08T12:00:00+00:00"
    )
    await hass.async_block_till_done()

    assert hass.states.get(OPEN_BOTTLES).state == "2"
    assert hass.states.get(OPEN_OVERDUE).state == "0"
    assert hass.states.get(OPEN_BOTTLES).attributes["bottles"] == [
        {"wine": "Open Red", "days": 5, "state": "last_day"},
        {"wine": "Open Red", "days": 1, "state": "fresh"},
    ]

    # At 00:00:01 local the new day turns the first bottle into one past its time.
    freezer.move_to("2026-06-09T22:00:02+00:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done()

    assert hass.states.get(OPEN_OVERDUE).state == "1"
    assert hass.states.get(OPEN_BOTTLES).attributes["bottles"][0]["state"] == "past"

    await inventory.async_opened_finish(
        inventory.view()["revision"],
        inventory.view()["wines"][0]["open_bottles"][0]["id"],
        user_id=None,
    )
    await hass.async_block_till_done()
    assert hass.states.get(OPEN_BOTTLES).state == "1"
    assert hass.states.get(OPEN_OVERDUE).state == "0"


async def test_sensor_names_attributes_and_recorder(hass: HomeAssistant, entry) -> None:
    from custom_components.wine_inventory.sensor import WineInventoryOpenSensor

    assert WineInventoryOpenSensor._unrecorded_attributes == {"bottles"}
    registry = er.async_get(hass)
    assert registry.async_get(OPEN_BOTTLES).translation_key == "open_bottles"
    assert registry.async_get(OPEN_OVERDUE).translation_key == "open_overdue"
    assert hass.states.get(OPEN_BOTTLES).name == "Wine Inventory Open bottles"
    assert hass.states.get(OPEN_OVERDUE).name == "Wine Inventory Open bottles overdue"


async def test_german_sensor_names(hass: HomeAssistant) -> None:
    hass.config.language = "de"
    await set_up_first_entry(hass)

    assert hass.states.get(OPEN_BOTTLES).name == "Wine Inventory Geöffnete Flaschen"
    assert hass.states.get(OPEN_OVERDUE).name == "Wine Inventory Geöffnet, überfällig"


async def test_sensors_follow_the_time_zone(hass: HomeAssistant, freezer) -> None:
    """A bottle opened at 23:00 local is open for one day at 00:01 local."""
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to("2026-06-01T21:30:00+00:00")  # 23:30 local
    entry = await set_up_first_entry(hass)
    wine_id = await add_wine(entry, quantity=2, wine_type="sparkling")
    await entry.runtime_data.async_open(wine_id=wine_id, withdraw=False)
    await hass.async_block_till_done()
    assert hass.states.get(OPEN_BOTTLES).attributes["bottles"][0]["days"] == 0

    freezer.move_to("2026-06-01T22:01:00+00:00")  # 00:01 local
    async_fire_time_changed(hass)
    await hass.async_block_till_done()

    assert hass.states.get(OPEN_BOTTLES).attributes["bottles"][0]["days"] == 1


def test_overview_lists_the_most_urgent_first() -> None:
    """M-8: ten gas-preserved bottles do not hide an overdue white."""
    stock, red = opened_stock()
    white = add(stock, name="Test White", wine_type="white")
    for _ in range(10):
        stock.open_bottle(
            red,
            now=LATER,
            withdraw=False,
            opened_at="2026-11-14T10:00:00+00:00",
            preservation="gas",
        )
    stock.open_bottle(
        white, now=LATER, withdraw=False, opened_at="2026-11-25T10:00:00+00:00"
    )

    overview = stock.open_overview(date(2026, 12, 2), BERLIN)

    assert overview["count"] == 11
    assert overview["overdue"] == 1
    assert len(overview["bottles"]) == 10
    assert overview["bottles"][0] == {"wine": "Test White", "days": 7, "state": "past"}
    assert {b["state"] for b in overview["bottles"][1:]} == {"fresh"}


def test_overview_sorts_by_state_then_days() -> None:
    stock, red = opened_stock()
    sparkling = add(stock, name="Fizz", wine_type="sparkling")
    for wine_id, day in ((red, 1), (sparkling, 9), (sparkling, 8), (red, 28)):
        stock.open_bottle(
            wine_id,
            now=LATER,
            withdraw=False,
            opened_at=f"2026-11-{day:02d}T10:00:00+00:00",
        )

    states = [
        (b["state"], b["days"])
        for b in stock.open_overview(date(2026, 12, 2), BERLIN)["bottles"]
    ]

    assert states == sorted(
        states, key=lambda s: ({"past": 0, "last_day": 1, "fresh": 2}[s[0]], -s[1])
    )
    assert states[0][0] == "past"

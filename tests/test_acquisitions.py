"""The acquisition log: where bottles come from (B.8.10, E-16)."""

import json
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
import voluptuous as vol
from homeassistant.auth.const import GROUP_ID_READ_ONLY, GROUP_ID_USER
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import issue_registry as ir
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.wine_inventory.const import DOMAIN
from custom_components.wine_inventory.inventory import (
    ACQUISITION_FIELDS,
    ACQUISITION_WARN,
    MAX_ACQUISITIONS,
    MAX_SOURCES_LISTED,
    ImportUndoEntry,
    Inventory,
    UndoBook,
    UndoEntry,
    export_json,
    parse_export,
    validate_acquisition_entry,
)

from .test_action_and_sensors import act
from .test_history import book
from .test_inventory import LATER, NOW, add, downgrade, rejected
from .test_websocket_api import stored, token_for

# --- Entries ---------------------------------------------------------------


def acquisition_of(**changes: Any) -> dict[str, Any]:
    """Return a valid stored acquisition entry, with changes applied."""
    entry = {
        "id": str(uuid.uuid4()),
        "wine_id": str(uuid.uuid4()),
        "at": NOW,
        "count": 1,
        "source_type": "bought",
        "source": None,
        "price_cents": None,
        "note": None,
        "stock_neutral": False,
        "user_id": None,
    }
    return {**entry, **changes}


def test_valid_entry() -> None:
    """Texts are trimmed, empty becomes null, the key order is fixed."""
    checked = validate_acquisition_entry(
        acquisition_of(source="  Shop  ", price_cents=0, note=" gift card ")
    )

    assert tuple(checked) == ACQUISITION_FIELDS
    assert (checked["source"], checked["price_cents"], checked["note"]) == (
        "Shop",
        0,
        "gift card",
    )
    assert validate_acquisition_entry(acquisition_of(source="  "))["source"] is None
    assert validate_acquisition_entry(acquisition_of(count=1000))["count"] == 1000
    assert validate_acquisition_entry(acquisition_of(source="x" * 100))
    assert validate_acquisition_entry(acquisition_of(note="x" * 500))
    assert validate_acquisition_entry(acquisition_of(price_cents=10_000_000))
    gift = validate_acquisition_entry(
        acquisition_of(source_type="gift", stock_neutral=True, user_id="anna")
    )
    assert (gift["source_type"], gift["stock_neutral"], gift["user_id"]) == (
        "gift",
        True,
        "anna",
    )


@pytest.mark.parametrize(
    ("changes", "key"),
    [
        ({"id": "1"}, "invalid_wine_id"),
        ({"wine_id": None}, "invalid_wine_id"),
        ({"at": "yesterday"}, "invalid_timestamp"),
        ({"at": "2026-12-01T10:00:00"}, "invalid_timestamp"),
        ({"count": 0}, "invalid_integer"),
        ({"count": 1001}, "invalid_integer"),
        ({"count": True}, "invalid_integer"),
        ({"source_type": "stolen"}, "unknown_value"),
        ({"source_type": None}, "unknown_value"),
        ({"source": 5}, "text_required"),
        ({"source": "x" * 101}, "text_too_long"),
        ({"source": "two\nlines"}, "control_characters"),
        ({"price_cents": -1}, "invalid_integer"),
        ({"price_cents": 10_000_001}, "invalid_integer"),
        ({"price_cents": 1.5}, "invalid_integer"),
        ({"price_cents": 100, "source_type": "gift"}, "price_needs_purchase"),
        ({"price_cents": 0, "source_type": "other"}, "price_needs_purchase"),
        ({"note": "x" * 501}, "text_too_long"),
        ({"note": "two\nlines"}, "control_characters"),
        ({"stock_neutral": None}, "flag_required"),
        ({"stock_neutral": 1}, "flag_required"),
        ({"user_id": "x" * 65}, "text_too_long"),
    ],
)
def test_invalid_entries(changes: dict[str, Any], key: str) -> None:
    """Every field follows its rule; nothing is repaired silently."""
    error = rejected(
        "invalid_input", validate_acquisition_entry, acquisition_of(**changes)
    )
    assert error.key == key


def test_entries_need_every_field_and_no_other() -> None:
    """A missing field and an unknown one are both refused."""
    for name in ACQUISITION_FIELDS:
        entry = acquisition_of()
        del entry[name]
        error = rejected("invalid_input", validate_acquisition_entry, entry)
        assert error.key == "acquisition_fields_missing"
    error = rejected(
        "invalid_input", validate_acquisition_entry, {**acquisition_of(), "x": 1}
    )
    assert error.key == "unknown_fields"
    rejected("invalid_input", validate_acquisition_entry, [])


# --- Which bookings write an entry -----------------------------------------


def test_adjust_with_a_positive_delta_writes_an_entry() -> None:
    """The default is *bought* without source, price or note, at the booking time."""
    stock = Inventory()
    wine_id = add(stock, quantity=2)
    stock.acquisitions.clear()

    entry_id = str(uuid.uuid4())
    stock.adjust(wine_id, 3, now=LATER, entry_id=entry_id, booked_by="anna")

    assert stock.acquisitions == [
        {
            "id": entry_id,
            "wine_id": wine_id,
            "at": LATER,
            "count": 3,
            "source_type": "bought",
            "source": None,
            "price_cents": None,
            "note": None,
            "stock_neutral": False,
            "user_id": "anna",
        }
    ]
    assert stock.wines[wine_id]["quantity"] == 5
    assert Inventory.from_dict(stock.as_dict()) == stock


def test_adjust_takes_the_origin_and_the_time() -> None:
    """Origin fields and an earlier time are stored; the log stays ordered."""
    stock = Inventory()
    wine_id = add(stock, quantity=1)
    stock.acquisitions.clear()
    stock.adjust(wine_id, 1, now=LATER)

    stock.adjust(
        wine_id,
        6,
        now=LATER,
        origin={
            "source_type": "bought",
            "source": " Weinhandel ",
            "price_cents": 1190,
            "note": "case",
            "at": "2026-11-20T19:30:00+01:00",
        },
    )

    first, second = stock.acquisitions
    assert (first["at"], first["count"]) == ("2026-11-20T18:30:00+00:00", 6)
    assert (first["source"], first["price_cents"], first["note"]) == (
        "Weinhandel",
        1190,
        "case",
    )
    assert (second["at"], second["count"]) == (LATER, 1)


def test_adjust_origin_rules() -> None:
    """Origin only with an addition; a price only with *bought*; the time rules."""
    stock = Inventory()
    wine_id = add(stock, quantity=3)
    before = stock.copy()

    for origin, key in (
        ({"source_type": "gift", "price_cents": 5}, "price_needs_purchase"),
        ({"source_type": "x"}, "unknown_value"),
        ({"source": "x" * 101}, "text_too_long"),
        ({"price_cents": -1}, "invalid_integer"),
        ({"note": "a\nb"}, "control_characters"),
        ({"at": "2026-12-01T10:00:00"}, "at_invalid"),
        ({"at": "2026-12-02T10:00:01+00:00"}, "at_in_future"),
        ({"at": "1899-12-31T00:00:00+00:00"}, "at_too_old"),
        ({"unknown": 1}, "unknown_fields"),
    ):
        error = rejected(
            "invalid_input", stock.adjust, wine_id, 1, now=LATER, origin=origin
        )
        assert error.key == key, origin
    error = rejected(
        "invalid_input", stock.adjust, wine_id, -1, now=LATER, origin={"source": "x"}
    )
    assert error.key == "origin_needs_addition"
    assert stock == before


def test_create_writes_an_entry_with_an_optional_origin() -> None:
    """The bottles of a new wine are an acquisition; a bad origin creates nothing."""
    stock = Inventory()
    plain = add(stock, quantity=4)
    given = str(uuid.uuid4())
    stock.create(
        {"name": "Gift", "quantity": 2},
        wine_id=given,
        now=LATER,
        origin={"source_type": "gift", "source": "Anna"},
        acquisition_id="e2",
        booked_by="ben",
    )

    first, second = stock.acquisitions
    assert (first["wine_id"], first["count"], first["source_type"]) == (
        plain,
        4,
        "bought",
    )
    assert (second["id"], second["source"], second["user_id"]) == ("e2", "Anna", "ben")
    assert second["stock_neutral"] is False

    before = stock.copy()
    rejected(
        "invalid_input",
        stock.create,
        {"name": "Bad", "quantity": 1},
        wine_id=str(uuid.uuid4()),
        now=LATER,
        origin={"source_type": "gift", "price_cents": 100},
    )
    rejected(
        "invalid_input",
        stock.create,
        {"name": "Bad", "quantity": 1},
        wine_id=str(uuid.uuid4()),
        now=LATER,
        origin="shop",
    )
    assert stock == before


def test_import_writes_entries_and_takes_an_origin_per_item() -> None:
    """New wines and additions both record their bottles."""
    stock = Inventory()
    known = add(stock, quantity=2)
    stock.acquisitions.clear()
    ids: list[str] = []

    wine_ids, previous = stock.import_items(
        [
            {"wine": {"name": "New", "quantity": 6}},
            {
                "wine": {"name": "Other", "quantity": 1},
                "origin": {"source_type": "other", "source": "inherited"},
            },
            {
                "wine_id": known,
                "add": 3,
                "origin": {"source": "Shop", "price_cents": 900, "at": NOW},
            },
            {"wine_id": known, "add": 1},
        ],
        now=LATER,
        new_id=lambda: str(uuid.uuid4()),
        booked_by="anna",
        acquisition_ids=ids,
    )

    assert [e["id"] for e in stock.acquisitions] == [ids[2], ids[0], ids[1], ids[3]]
    by_id = {e["id"]: e for e in stock.acquisitions}
    assert [by_id[i]["count"] for i in ids] == [6, 1, 3, 1]
    assert by_id[ids[1]]["source_type"] == "other"
    assert by_id[ids[2]]["at"] == NOW
    assert {e["user_id"] for e in stock.acquisitions} == {"anna"}
    assert wine_ids[2] == wine_ids[3] == known
    assert previous[known]["quantity"] == 2


def test_import_with_a_bad_origin_changes_nothing() -> None:
    """The item number is reported and nothing is kept."""
    stock = Inventory()
    known = add(stock, quantity=2)
    draft = stock.copy()

    error = rejected(
        "invalid_input",
        draft.import_items,
        [
            {"wine": {"name": "New", "quantity": 6}},
            {
                "wine_id": known,
                "add": 1,
                "origin": {"price_cents": 5, "source_type": "gift"},
            },
        ],
        now=LATER,
        new_id=lambda: str(uuid.uuid4()),
    )

    assert error.key == "price_needs_purchase"
    assert error.placeholders["item"] == 2
    rejected(
        "invalid_input",
        stock.copy().import_items,
        [{"wine": {"name": "x", "quantity": 1}, "extra": 1}],
        now=LATER,
        new_id=lambda: "id",
    )


def test_set_quantity_and_withdrawals_write_no_entry() -> None:
    """A correction and a withdrawal are not acquisitions."""
    stock = Inventory()
    wine_id = add(stock, quantity=2)
    stock.acquisitions.clear()

    stock.set_quantity(wine_id, 9, now=LATER)
    stock.adjust(wine_id, -2, now=LATER)

    assert stock.acquisitions == []


# --- Afterwards, update, delete --------------------------------------------


def test_acquisition_add_records_bottles_in_stock() -> None:
    """Stock-neutral: the stock stays; the count is at most the stock."""
    stock = Inventory()
    wine_id = add(stock, quantity=4)
    stock.acquisitions.clear()

    entry_id = stock.add_acquisition(
        wine_id,
        4,
        source_type="gift",
        source="Anna",
        note="birthday",
        at=NOW,
        now=LATER,
        booked_by="ben",
    )

    entry = stock.acquisitions[0]
    assert entry["id"] == entry_id
    assert (entry["count"], entry["stock_neutral"], entry["user_id"]) == (
        4,
        True,
        "ben",
    )
    assert (entry["source_type"], entry["source"], entry["at"]) == ("gift", "Anna", NOW)
    assert stock.wines[wine_id]["quantity"] == 4
    assert stock.wines[wine_id]["updated_at"] == NOW


def test_acquisition_add_rules() -> None:
    """Count, type and stock are checked; archived wines are not in the catalog."""
    stock = Inventory()
    wine_id = add(stock, quantity=3)
    before = stock.copy()

    error = rejected(
        "invalid_input",
        stock.add_acquisition,
        wine_id,
        4,
        source_type="bought",
        now=LATER,
    )
    assert (error.key, error.placeholders) == (
        "acquisition_above_stock",
        {"quantity": 3},
    )
    for count in (0, 1001, "1", True, None):
        rejected(
            "invalid_input",
            stock.add_acquisition,
            wine_id,
            count,
            source_type="gift",
            now=LATER,
        )
    for kind in (None, "x", 5):
        error = rejected(
            "invalid_input",
            stock.add_acquisition,
            wine_id,
            1,
            source_type=kind,
            now=LATER,
        )
        assert error.key == "unknown_value"
        assert error.placeholders == {"field": "source_type"}
    rejected(
        "invalid_input",
        stock.add_acquisition,
        wine_id,
        1,
        source_type="other",
        price_cents=1,
        now=LATER,
    )
    rejected(
        "not_found", stock.add_acquisition, "nope", 1, source_type="gift", now=LATER
    )
    rejected(
        "invalid_input",
        stock.add_acquisition,
        wine_id,
        1,
        source_type="gift",
        at="2026-12-03T00:00:00+00:00",
        now=LATER,
    )
    assert stock == before

    stock.adjust(wine_id, -3, now=LATER)
    rejected(
        "invalid_input",
        stock.add_acquisition,
        wine_id,
        1,
        source_type="gift",
        now=LATER,
    )
    stock.delete(wine_id)
    rejected(
        "not_found", stock.add_acquisition, wine_id, 1, source_type="gift", now=LATER
    )


def test_update_changes_the_origin_only() -> None:
    """A missing source, price or note clears it; count and kind stay."""
    stock = Inventory()
    wine_id = add(stock, quantity=4)
    stock.acquisitions.clear()
    entry_id = stock.add_acquisition(
        wine_id,
        3,
        source_type="bought",
        source="Shop",
        price_cents=500,
        note="n",
        at=NOW,
        now=NOW,
    )

    stock.update_acquisition(entry_id, "gift", " Anna ", None, None, now=LATER)

    entry = stock.acquisitions[0]
    assert (entry["source_type"], entry["source"]) == ("gift", "Anna")
    assert (entry["price_cents"], entry["note"]) == (None, None)
    assert (entry["count"], entry["stock_neutral"], entry["at"]) == (3, True, NOW)

    stock.update_acquisition(entry_id, "other", "", None, "x", at=LATER, now=LATER)
    assert (stock.acquisitions[0]["source"], stock.acquisitions[0]["at"]) == (
        None,
        LATER,
    )

    for kind, price, key in (
        ("gift", 5, "price_needs_purchase"),
        (None, None, "unknown_value"),
        ("x", None, "unknown_value"),
    ):
        error = rejected(
            "invalid_input",
            stock.update_acquisition,
            entry_id,
            kind,
            None,
            price,
            None,
            now=LATER,
        )
        assert error.key == key
    rejected(
        "invalid_input",
        stock.update_acquisition,
        entry_id,
        "gift",
        None,
        None,
        None,
        at="2027-01-01T00:00:00+00:00",
        now=LATER,
    )
    error = rejected(
        "not_found",
        stock.update_acquisition,
        "nope",
        "gift",
        None,
        None,
        None,
        now=LATER,
    )
    assert error.key == "acquisition_not_found"
    rejected(
        "invalid_input",
        stock.update_acquisition,
        5,
        "gift",
        None,
        None,
        None,
        now=LATER,
    )


def test_update_moves_the_entry_to_its_place() -> None:
    """The log stays ordered by time."""
    stock = Inventory()
    wine_id = add(stock, quantity=9)
    stock.acquisitions.clear()
    noon = "2026-12-01T12:00:00+00:00"
    first = stock.add_acquisition(wine_id, 1, source_type="gift", at=NOW, now=LATER)
    second = stock.add_acquisition(wine_id, 2, source_type="gift", at=noon, now=LATER)

    stock.update_acquisition(first, "gift", None, None, None, at=LATER, now=LATER)
    assert [e["id"] for e in stock.acquisitions] == [second, first]
    stock.update_acquisition(first, "gift", None, None, None, at=NOW, now=LATER)
    assert [e["id"] for e in stock.acquisitions] == [first, second]
    assert [e["id"] for e in stock.acquisition_entries()] == [second, first]
    assert [e["id"] for e in stock.acquisition_entries(wine_id)] == [second, first]


def test_delete_keeps_the_stock() -> None:
    """Deleting an entry never changes the bottles."""
    stock = Inventory()
    wine_id = add(stock, quantity=4)
    entry_id = stock.acquisitions[0]["id"]

    stock.delete_acquisition(entry_id)

    assert stock.acquisitions == []
    assert stock.wines[wine_id]["quantity"] == 4
    error = rejected("not_found", stock.delete_acquisition, entry_id)
    assert error.key == "acquisition_not_found"


def test_acquisition_entries_of_a_wine() -> None:
    """One wine, archived or not; an unknown wine is refused."""
    stock = Inventory()
    one = add(stock, name="One", quantity=1)
    add(stock, name="Two", quantity=1)
    stock.adjust(one, -1, now=LATER)
    stock.delete(one)

    assert len(stock.acquisition_entries()) == 2
    assert [e["wine_id"] for e in stock.acquisition_entries(one)] == [one]
    rejected("not_found", stock.acquisition_entries, "nope")


# --- Sources ---------------------------------------------------------------


def test_sources_are_distinct_per_type_and_most_recent_first() -> None:
    """Equal spellings count once, in the newest spelling; at most 20 each."""
    stock = Inventory()
    wine_id = add(stock, quantity=1000)
    stock.acquisitions.clear()
    base = datetime(2026, 1, 1, tzinfo=UTC)

    def record(kind: str, source: str | None, day: int) -> None:
        stock.add_acquisition(
            wine_id,
            1,
            source_type=kind,
            source=source,
            at=(base + timedelta(days=day)).isoformat(),
            now=NOW,
        )

    record("bought", "Alpha", 1)
    record("bought", "Beta", 2)
    record("bought", "alpha", 3)
    record("bought", None, 4)
    record("gift", "Anna", 5)
    record("other", "inherited", 6)
    for number in range(30):
        record("bought", f"Shop {number:02d}", 10 + number)

    sources = stock.acquisition_sources()

    assert set(sources) == {"bought", "gift", "other"}
    assert sources["gift"] == ["Anna"]
    assert sources["other"] == ["inherited"]
    assert len(sources["bought"]) == MAX_SOURCES_LISTED == 20
    assert sources["bought"][:2] == ["Shop 29", "Shop 28"]
    stock.acquisitions = [e for e in stock.acquisitions if e["source"] != "Shop 29"]
    assert "Shop 29" not in stock.acquisition_sources()["bought"]
    assert Inventory().acquisition_sources() == {"bought": [], "gift": [], "other": []}
    older = Inventory()
    wine = add(older, quantity=5)
    older.acquisitions.clear()
    for day, source in ((1, "Alpha"), (2, "Beta"), (3, "alpha")):
        older.add_acquisition(
            wine,
            1,
            source_type="bought",
            source=source,
            at=(base + timedelta(days=day)).isoformat(),
            now=NOW,
        )
    assert older.acquisition_sources()["bought"] == ["alpha", "Beta"]


# --- Reference value rule --------------------------------------------------


def test_reference_value_from_a_priced_bought_entry() -> None:
    """A wine without a value takes the price; an existing value never changes."""
    stock = Inventory()
    bare = add(stock, name="Bare", quantity=1)
    valued = add(stock, name="Valued", quantity=1, value_cents=2000)

    stock.adjust(bare, 1, now=LATER, origin={"price_cents": 1190})
    stock.adjust(valued, 1, now=LATER, origin={"price_cents": 1190})

    assert stock.wines[bare]["value_cents"] == 1190
    assert stock.wines[valued]["value_cents"] == 2000


def test_reference_value_on_create_and_import() -> None:
    """The new wine and an imported wine take the price in the same change."""
    stock = Inventory()
    wine_id = str(uuid.uuid4())
    stock.create(
        {"name": "New", "quantity": 1},
        wine_id=wine_id,
        now=NOW,
        origin={"price_cents": 800},
    )
    assert stock.wines[wine_id]["value_cents"] == 800

    wine_ids, _ = stock.import_items(
        [
            {"wine": {"name": "Imp", "quantity": 1}, "origin": {"price_cents": 700}},
            {
                "wine": {"name": "Own", "quantity": 1, "value_cents": 100},
                "origin": {"price_cents": 700},
            },
        ],
        now=NOW,
        new_id=lambda: str(uuid.uuid4()),
    )
    assert [stock.wines[i]["value_cents"] for i in wine_ids] == [700, 100]


def test_reference_value_from_update_and_add() -> None:
    """A price that is added later fills a missing value, only once."""
    stock = Inventory()
    wine_id = add(stock, quantity=3)
    entry_id = stock.acquisitions[0]["id"]
    assert stock.wines[wine_id]["value_cents"] is None

    stock.update_acquisition(entry_id, "bought", "Shop", 650, None, now=LATER)
    assert stock.wines[wine_id]["value_cents"] == 650
    assert stock.wines[wine_id]["updated_at"] == LATER

    stock.update_acquisition(entry_id, "bought", "Shop", 900, None, now=LATER)
    assert stock.wines[wine_id]["value_cents"] == 650

    stock.save(wine_id, {"value_cents": None}, now=LATER)
    stock.update_acquisition(entry_id, "bought", "Shop", 900, "note", now=LATER)
    assert stock.wines[wine_id]["value_cents"] is None  # the price did not change
    stock.update_acquisition(entry_id, "bought", "Shop", 910, "note", now=LATER)
    assert stock.wines[wine_id]["value_cents"] == 910

    stock.save(wine_id, {"value_cents": None}, now=LATER)
    stock.add_acquisition(wine_id, 1, source_type="bought", price_cents=400, now=LATER)
    assert stock.wines[wine_id]["value_cents"] == 400
    stock.save(wine_id, {"value_cents": None}, now=LATER)
    stock.add_acquisition(wine_id, 1, source_type="gift", now=LATER)
    assert stock.wines[wine_id]["value_cents"] is None


def test_reference_value_leaves_archived_wines_alone() -> None:
    """Only wines in the catalog take a price."""
    stock = Inventory()
    wine_id = add(stock, quantity=1)
    entry_id = stock.acquisitions[0]["id"]
    stock.adjust(wine_id, -1, now=LATER)
    stock.delete(wine_id)

    stock.update_acquisition(entry_id, "bought", None, 500, None, now=LATER)

    assert stock.archive[wine_id]["value_cents"] is None


# --- Archive and delete (B.8.8, B.8.10) ------------------------------------


def test_a_wine_with_an_acquisition_entry_is_archived() -> None:
    """Either log keeps the wine; deleting with history removes both."""
    stock = Inventory()
    only_added = add(stock, name="Added", quantity=1)
    stock.set_quantity(only_added, 0, now=LATER)

    assert stock.delete(only_added) is True
    assert only_added in stock.archive
    assert [e["wine_id"] for e in stock.acquisitions] == [only_added]
    assert Inventory.from_dict(stock.as_dict()) == stock

    both = add(stock, name="Both", quantity=1)
    book(stock, both, LATER)
    assert stock.delete(both, with_history=True) is False
    assert both not in stock.archive
    assert all(e["wine_id"] != both for e in (*stock.consumption, *stock.acquisitions))
    assert only_added in stock.archive


def test_the_last_entry_of_either_log_removes_an_archived_wine() -> None:
    """An archived wine needs one entry in one log."""
    stock = Inventory()
    wine_id = add(stock, quantity=1)
    first = stock.acquisitions[0]["id"]
    second = book(stock, wine_id, LATER)
    stock.delete(wine_id)

    stock.delete_acquisition(first)
    assert wine_id in stock.archive
    stock.delete_consumption(second)
    assert wine_id not in stock.archive
    assert Inventory.from_dict(stock.as_dict()) == stock


def test_the_cap_drops_the_oldest_entry_and_its_archived_wine() -> None:
    """An addition never fails; across both logs an unused archived wine goes."""
    stock = Inventory()
    old = add(stock, name="Old", quantity=1)
    stock.acquisitions[0]["at"] = "2020-01-01T10:00:00+00:00"
    stock.set_quantity(old, 0, now=NOW)
    stock.delete(old)
    live = add(stock, name="Live", quantity=500)
    stock.acquisitions.extend(
        acquisition_of(wine_id=live, at=NOW) for _ in range(MAX_ACQUISITIONS - 2)
    )
    assert len(stock.acquisitions) == MAX_ACQUISITIONS and old in stock.archive

    stock.adjust(live, 1, now=LATER)

    assert len(stock.acquisitions) == MAX_ACQUISITIONS
    assert old not in stock.archive
    assert stock.acquisitions[-1]["at"] == LATER
    assert Inventory.from_dict(stock.as_dict()) == stock


def test_the_cap_keeps_an_archived_wine_with_a_consumption_entry() -> None:
    """The other log still holds the wine."""
    stock = Inventory()
    old = add(stock, name="Old", quantity=1)
    stock.acquisitions[0]["at"] = "2020-01-01T10:00:00+00:00"
    book(stock, old, LATER)
    stock.delete(old)
    live = add(stock, name="Live", quantity=500)
    stock.acquisitions.extend(
        acquisition_of(wine_id=live, at=NOW) for _ in range(MAX_ACQUISITIONS - 2)
    )

    stock.adjust(live, 1, now=LATER)

    assert old in stock.archive
    assert all(e["wine_id"] != old for e in stock.acquisitions)


def test_the_cap_gives_no_reference_value_to_an_entry_dropped_at_once() -> None:
    """An entry older than all the others falls out and sets nothing."""
    stock = Inventory()
    live = add(stock, name="Live", quantity=500, value_cents=None)
    stock.acquisitions.extend(
        acquisition_of(wine_id=live, at=NOW) for _ in range(MAX_ACQUISITIONS - 1)
    )

    stock.add_acquisition(
        live,
        1,
        source_type="bought",
        price_cents=900,
        at="2019-01-01T10:00:00+00:00",
        now=LATER,
    )

    assert len(stock.acquisitions) == MAX_ACQUISITIONS
    assert all(e["at"] != "2019-01-01T10:00:00+00:00" for e in stock.acquisitions)
    assert stock.get(live)["value_cents"] is None
    # An entry that stays at the cap still sets it.
    stock.add_acquisition(
        live, 1, source_type="bought", price_cents=700, at=LATER, now=LATER
    )
    assert stock.get(live)["value_cents"] == 700


# --- Archive across both logs ----------------------------------------------


def archived_with_one_acquisition() -> tuple[Inventory, str, str]:
    """Return a stock with an archived wine that only has an acquisition."""
    stock = Inventory()
    wine_id = add(stock, name="Gone", quantity=1)
    stock.set_quantity(wine_id, 0, now=LATER)
    stock.delete(wine_id)
    assert wine_id in stock.archive
    return stock, wine_id, stock.acquisitions[0]["id"]


def test_removing_the_last_acquisition_removes_the_archived_wine() -> None:
    """Undo of an addition (remove_acquisition) cleans the archive as well."""
    stock, wine_id, entry_id = archived_with_one_acquisition()

    stock.remove_acquisition(entry_id)

    assert wine_id not in stock.archive
    assert Inventory.from_dict(stock.as_dict()) == stock


def test_the_consumption_log_keeps_an_archived_wine_with_an_acquisition() -> None:
    """Clearing the other log's entry must not take a wine the acquisition holds."""
    stock, wine_id, _ = archived_with_one_acquisition()
    other = add(stock, name="Other", quantity=1)
    entry_id = book(stock, other, LATER)

    stock.remove_consumption(entry_id)

    assert wine_id in stock.archive
    assert Inventory.from_dict(stock.as_dict()) == stock


# --- Stored and restored data ----------------------------------------------


def test_stored_log_is_sorted_and_checked() -> None:
    """A log in the wrong order is repaired; every error key is reported."""
    stock = Inventory()
    wine_id = add(stock, quantity=2)
    stock.add_acquisition(wine_id, 1, source_type="gift", at=NOW, now=LATER)
    data = stock.as_dict()
    data["acquisitions"][1]["at"] = LATER
    data["acquisitions"].reverse()
    assert data["acquisitions"][0]["at"] == LATER
    assert [e["at"] for e in Inventory.from_dict(data).acquisitions] == [NOW, LATER]

    data = stock.as_dict()
    one = data["acquisitions"][0]
    for changes, key in (
        ({"acquisitions": {}}, "acquisition_list_required"),
        ({"acquisitions": [one, dict(one)]}, "duplicate_acquisition_id"),
        (
            {"acquisitions": [{**one, "wine_id": str(uuid.uuid4())}]},
            "acquisition_wine_unknown",
        ),
        (
            {"acquisitions": [{k: v for k, v in one.items() if k != "note"}]},
            "acquisition_fields_missing",
        ),
        ({"acquisitions": [{**one, "source_type": "x"}]}, "unknown_value"),
        (
            {"acquisitions": [one] * 2 + [{**one, "id": str(uuid.uuid4())}]},
            "duplicate_acquisition_id",
        ),
    ):
        error = rejected("invalid_input", Inventory.from_dict, {**data, **changes})
        assert error.key == key, changes
    position = rejected(
        "invalid_input",
        Inventory.from_dict,
        {**data, "acquisitions": [one, {**one, "id": str(uuid.uuid4()), "count": 0}]},
    )
    assert position.placeholders["position"] == 2
    assert position.placeholders["log"] == "acquisition"
    # The panel names the log from the placeholder, not "Wine N".
    data = stock.as_dict()
    data["consumption"] = [{"id": "x"}]
    assert rejected("invalid_input", Inventory.from_dict, data).placeholders == {
        "position": 1,
        "log": "consumption",
    }
    data = stock.as_dict()
    data["wines"][0]["name"] = None
    assert (
        rejected("invalid_input", Inventory.from_dict, data).placeholders["log"]
        == "wine"
    )
    missing = {k: v for k, v in data.items() if k != "acquisitions"}
    error = rejected("invalid_input", Inventory.from_dict, missing)
    assert error.key == "stored_state_incomplete"


def test_too_many_stored_entries() -> None:
    """More than 10,000 entries make the file unreadable."""
    stock = Inventory()
    wine_id = add(stock, quantity=1)
    data = stock.as_dict()
    data["acquisitions"] = [
        acquisition_of(wine_id=wine_id) for _ in range(MAX_ACQUISITIONS + 1)
    ]

    error = rejected("invalid_input", Inventory.from_dict, data)

    assert error.key == "too_many_acquisitions"
    assert error.placeholders == {"maximum": MAX_ACQUISITIONS}
    data["acquisitions"].pop()
    assert len(Inventory.from_dict(data).acquisitions) == MAX_ACQUISITIONS


def test_an_archived_wine_needs_an_entry_in_one_log() -> None:
    """Without any entry the archive is refused; one acquisition is enough."""
    stock = Inventory()
    wine_id = add(stock, quantity=1)
    stock.set_quantity(wine_id, 0, now=LATER)
    stock.delete(wine_id)
    data = stock.as_dict()
    assert Inventory.from_dict(data).archive

    data["acquisitions"] = []
    error = rejected("invalid_input", Inventory.from_dict, data)
    assert error.key == "archive_wine_unused"


def sample(*, archived: bool = True) -> Inventory:
    """Return a stock with both logs and, if asked, an archived wine."""
    stock = Inventory()
    one = add(stock, name="One", quantity=3, location="Cellar")
    two = add(stock, name="Two", quantity=1)
    stock.adjust(one, 2, now=LATER, origin={"source": "Shop", "price_cents": 700})
    stock.add_acquisition(
        one, 2, source_type="gift", source="Anna", at=NOW, now=LATER, booked_by="ben"
    )
    stock.adjust(one, -1, now=LATER, booked_by="anna")
    book(stock, two, LATER)
    if archived:
        stock.delete(two)
    return stock


def test_export_format_7_round_trip() -> None:
    """Format 7 carries the acquisition log and restores identically."""
    stock = sample()

    document = json.loads(export_json(stock))
    wines, consumption, archive, acquisitions, _ = parse_export(json.dumps(document))

    assert document["format_version"] == 7
    assert list(document)[-2:] == ["acquisitions", "opened"]
    assert len(document["acquisitions"]) == 4
    assert [tuple(e) for e in document["acquisitions"]] == [ACQUISITION_FIELDS] * 4
    assert (wines, consumption, archive, acquisitions) == (
        stock.wines,
        stock.consumption,
        stock.archive,
        stock.acquisitions,
    )


@pytest.mark.parametrize("version", [1, 2, 3, 4, 5, 6, 7])
def test_restore_of_every_format(version: int) -> None:
    """Formats 1 to 5 give an empty acquisition log; 6 and 7 keep it."""
    stock = sample(archived=version >= 4)
    document = downgrade(json.loads(export_json(stock)), version)

    wines, consumption, archive, acquisitions, _ = parse_export(json.dumps(document))

    assert acquisitions == (stock.acquisitions if version >= 6 else [])
    assert len(wines) == len(stock.wines)
    assert len(consumption) == (0 if version < 3 else len(stock.consumption))
    assert len(archive) == (1 if version >= 4 else 0)


def test_older_formats_know_no_acquisitions() -> None:
    """A key that belongs to format 6 is not allowed before, and is required in 6."""
    for version in (1, 2, 3, 4, 5):
        document = downgrade(json.loads(export_json(sample())), version)
        document["acquisitions"] = []
        error = rejected("invalid_input", parse_export, json.dumps(document))
        assert error.key == "backup_unknown_format", version

    document = json.loads(export_json(sample()))
    del document["acquisitions"]
    error = rejected("invalid_input", parse_export, json.dumps(document))
    assert error.key == "backup_unknown_format"
    document["format_version"] = 8
    document["acquisitions"] = []
    error = rejected("invalid_input", parse_export, json.dumps(document))
    assert error.key == "backup_unsupported_version"


@pytest.mark.parametrize(
    ("mutate", "key"),
    [
        (lambda d: d.__setitem__("acquisitions", {}), "acquisition_list_required"),
        (
            lambda d: d["acquisitions"].append(dict(d["acquisitions"][0])),
            "duplicate_acquisition_id",
        ),
        (
            lambda d: d["acquisitions"][0].__setitem__("wine_id", str(uuid.uuid4())),
            "acquisition_wine_unknown",
        ),
        (
            lambda d: d["acquisitions"][0].pop("stock_neutral"),
            "acquisition_fields_missing",
        ),
        (
            lambda d: d["acquisitions"][0].__setitem__("price_cents", -1),
            "invalid_integer",
        ),
        (
            lambda d: d["acquisitions"][0].__setitem__("source_type", "gift"),
            "price_needs_purchase",
        ),
        (
            lambda d: d.__setitem__(
                "acquisitions",
                [acquisition_of(wine_id=d["wines"][0]["id"]) for _ in range(10_001)],
            ),
            "too_many_acquisitions",
        ),
        (lambda d: d["acquisitions"].clear(), "archive_wine_unused"),
    ],
)
def test_restore_rejects_a_bad_log(mutate: Any, key: str) -> None:
    """Every entry is checked; the whole file is refused with a position."""
    document = json.loads(export_json(sample()))
    # The archived wine has a withdrawal; make it depend on the acquisition log.
    archived = document["archive"][0]["id"]
    document["consumption"] = [
        e for e in document["consumption"] if e["wine_id"] != archived
    ]
    document["acquisitions"][0]["price_cents"] = 700
    mutate(document)

    error = rejected("invalid_input", parse_export, json.dumps(document))

    assert error.key == key
    if key in ("duplicate_acquisition_id", "acquisition_wine_unknown"):
        assert "position" in error.placeholders


# --- Undo ------------------------------------------------------------------


def test_undo_book_follows_acquisition_entries() -> None:
    """Editing the entry of an undoable addition keeps its undo, deleting ends it."""
    book_ = UndoBook()
    book_.record(
        "ann",
        UndoEntry(wine_id="w", previous_quantity=3, revision=5, acquisition_id="entry"),
    )
    book_.record("ben", ImportUndoEntry({}, 5, ("one", "two")))

    book_.carry_forward("ann", "other", 5, 6)
    book_.carry_forward("ann", "entry", 4, 6)
    assert book_.lookup("ann", 5, 5)
    book_.carry_forward("ann", "entry", 5, 6)
    assert book_.lookup("ann", 6, 6).acquisition_id == "entry"

    book_.carry_forward("ben", "two", 5, 6)
    assert book_.lookup("ben", 6, 6).acquisition_ids == ("one", "two")
    book_.end_for_entry("ben", "other")
    book_.end_for_entry("ann", "other")
    assert book_.lookup("ann", 6, 6)
    book_.end_for_entry("ann", "entry")
    book_.end_for_entry("ben", "one")
    rejected("invalid_input", book_.lookup, "ann", "x", 6)
    assert book_._entries == {}


# --- Server ----------------------------------------------------------------


async def test_adjust_adds_an_entry_and_the_undo_removes_it(
    entry, connect, hass_admin_user
) -> None:
    """An addition answers with the entry; undo takes it back with the value."""
    panel = await connect()
    wine_id = await panel.add(quantity=2)
    first = (await panel.ok("acquisitions"))["entries"]
    assert len(first) == 1 and first[0]["count"] == 2

    booked = await panel.ok(
        "adjust",
        wine_id=wine_id,
        delta=3,
        source_type="bought",
        source=" Weinhandel ",
        price_cents=1190,
        origin_note="case",
        at="2026-01-02T12:00:00+01:00",
    )

    assert booked["quantity"] == 5
    listed = (await panel.ok("acquisitions", wine_id=wine_id))["entries"]
    entry_ = next(e for e in listed if e["id"] == booked["acquisition_id"])
    assert (entry_["count"], entry_["source"], entry_["price_cents"]) == (
        3,
        "Weinhandel",
        1190,
    )
    assert (entry_["note"], entry_["at"]) == ("case", "2026-01-02T11:00:00+00:00")
    assert (entry_["stock_neutral"], entry_["user_id"]) == (False, hass_admin_user.id)
    # The first wine had no value: the price became the reference value.
    assert (await panel.wine(wine_id))["value_cents"] == 1190

    undone = await panel.ok("undo", revision=booked["revision"])

    assert undone["quantity"] == 2
    assert [e["id"] for e in (await panel.ok("acquisitions"))["entries"]] == [
        first[0]["id"]
    ]
    assert (await panel.wine(wine_id))["value_cents"] is None


async def test_undo_survives_an_update_and_ends_with_a_delete(entry, connect) -> None:
    """Like a withdrawal: changing the entry moves the undo along."""
    panel = await connect()
    wine_id = await panel.add(quantity=2)
    booked = await panel.ok("adjust", wine_id=wine_id, delta=2)

    changed = await panel.ok(
        "acquisition_update",
        revision=booked["revision"],
        entry_id=booked["acquisition_id"],
        source_type="gift",
        source="Anna",
    )
    undone = await panel.ok("undo", revision=changed["revision"])
    assert undone["quantity"] == 2
    assert len((await panel.ok("acquisitions"))["entries"]) == 1

    again = await panel.ok("adjust", wine_id=wine_id, delta=1)
    deleted = await panel.ok(
        "acquisition_delete",
        revision=again["revision"],
        entry_id=again["acquisition_id"],
    )
    await panel.error("undo_unavailable", "undo", revision=deleted["revision"])
    assert (await panel.wine(wine_id))["quantity"] == 3


async def test_adjust_origin_errors(entry, connect, hass_storage) -> None:
    """Rejections change nothing and carry their keys."""
    panel = await connect()
    wine_id = await panel.add(quantity=2)
    before = stored(hass_storage)

    for payload, key in (
        ({"delta": -1, "source": "Shop"}, "origin_needs_addition"),
        ({"delta": -1, "price_cents": 0}, "origin_needs_addition"),
        ({"delta": -1, "at": "2026-01-01T00:00:00+00:00"}, "origin_needs_addition"),
        (
            {"delta": 1, "source_type": "gift", "price_cents": 100},
            "price_needs_purchase",
        ),
        ({"delta": 1, "source_type": "x"}, "unknown_value"),
        ({"delta": 1, "price_cents": "5"}, "invalid_integer"),
        ({"delta": 1, "source": 5}, "text_required"),
        ({"delta": 1, "origin_note": "a\nb"}, "control_characters"),
        ({"delta": 1, "at": "2999-01-01T00:00:00+00:00"}, "at_in_future"),
        ({"delta": 1, "at": "1800-01-01T00:00:00+00:00"}, "at_too_old"),
        ({"delta": 1, "at": "tomorrow"}, "at_invalid"),
        ({"delta": 1, "reason": "drunk"}, "reason_needs_withdrawal"),
    ):
        error = await panel.error_response(
            "invalid_input", "adjust", wine_id=wine_id, **payload
        )
        assert error["translation_key"] == key, payload

    assert stored(hass_storage) == before


async def test_create_with_an_origin(entry, connect) -> None:
    """The new wine's bottles record the origin; the result names the entry."""
    panel = await connect()

    created = await panel.ok(
        "create",
        wine={"name": "Gift", "quantity": 2},
        origin={"source_type": "gift", "source": "Anna", "note": "birthday"},
    )
    plain = await panel.ok("create", wine={"name": "Plain", "quantity": 1})

    entries = {e["id"]: e for e in (await panel.ok("acquisitions"))["entries"]}
    assert entries[created["acquisition_id"]]["source"] == "Anna"
    assert entries[created["acquisition_id"]]["source_type"] == "gift"
    assert entries[plain["acquisition_id"]]["source_type"] == "bought"
    assert entries[plain["acquisition_id"]]["source"] is None
    error = await panel.error_response(
        "invalid_input",
        "create",
        wine={"name": "Bad", "quantity": 1},
        origin={"source_type": "gift", "price_cents": 5},
    )
    assert error["translation_key"] == "price_needs_purchase"
    await panel.error(
        "invalid_input", "create", wine={"name": "Bad", "quantity": 1}, origin=[]
    )
    assert len((await panel.ok("list"))["wines"]) == 2


async def test_import_with_origins_and_its_undo(entry, connect) -> None:
    """Every item records its entry; undo removes them all."""
    panel = await connect()
    known = await panel.add(name="Known", quantity=2)
    before = (await panel.ok("acquisitions"))["entries"]

    result = await panel.ok(
        "import",
        items=[
            {
                "wine": {"name": "New", "quantity": 6},
                "origin": {"source": "Shop", "price_cents": 990},
            },
            {"wine_id": known, "add": 1, "origin": {"source_type": "gift"}},
        ],
    )

    entries = (await panel.ok("acquisitions"))["entries"]
    assert len(entries) == 3
    assert sorted((e["count"], e["source_type"]) for e in entries)[:2] == [
        (1, "gift"),
        (2, "bought"),
    ]
    new_id = result["wine_ids"][0]
    assert (await panel.wine(new_id))["value_cents"] == 990

    await panel.ok("undo", revision=result["revision"])

    assert (await panel.ok("acquisitions"))["entries"] == before
    assert len((await panel.ok("list"))["wines"]) == 1


async def test_acquisition_commands(entry, connect, hass_storage) -> None:
    """add, update, delete, list and sources, with their errors."""
    panel = await connect()
    wine_id = await panel.add(name="Cellar", quantity=4)
    first = (await panel.ok("acquisitions"))["entries"][0]["id"]

    revision = await panel.revision()
    added = await panel.ok(
        "acquisition_add",
        revision=revision,
        wine_id=wine_id,
        count=2,
        source_type="gift",
        source="Anna",
        note="birthday",
        at="2025-06-01T12:00:00+02:00",
    )
    assert set(added) == {"revision", "acquisition_id"}
    assert (await panel.wine(wine_id))["quantity"] == 4
    listed = await panel.ok("acquisitions")
    assert listed["revision"] == added["revision"]
    afterwards = next(
        e for e in listed["entries"] if e["id"] == added["acquisition_id"]
    )
    assert (afterwards["stock_neutral"], afterwards["at"]) == (
        True,
        "2025-06-01T10:00:00+00:00",
    )
    assert listed["entries"][-1]["id"] == added["acquisition_id"]  # oldest last

    sources = await panel.ok("acquisition_sources")
    assert sources == {"bought": [], "gift": ["Anna"], "other": []}

    updated = await panel.ok(
        "acquisition_update",
        revision=added["revision"],
        entry_id=added["acquisition_id"],
        source_type="other",
        source="inherited",
        at="2025-07-01T12:00:00+02:00",
    )
    changed = next(
        e
        for e in (await panel.ok("acquisitions", wine_id=wine_id))["entries"]
        if e["id"] == added["acquisition_id"]
    )
    assert (changed["source_type"], changed["source"], changed["count"]) == (
        "other",
        "inherited",
        2,
    )
    assert (changed["note"], changed["at"]) == (None, "2025-07-01T10:00:00+00:00")
    assert (await panel.ok("acquisition_sources"))["other"] == ["inherited"]

    deleted = await panel.ok(
        "acquisition_delete",
        revision=updated["revision"],
        entry_id=added["acquisition_id"],
    )
    assert (await panel.wine(wine_id))["quantity"] == 4
    assert [e["id"] for e in (await panel.ok("acquisitions"))["entries"]] == [first]
    assert deleted["revision"] == await panel.revision()
    assert stored(hass_storage)["acquisitions"][0]["id"] == first


async def test_acquisition_command_errors(entry, connect, hass_storage) -> None:
    """Conflict, unknown ids and bad values; nothing is stored."""
    panel = await connect()
    wine_id = await panel.add(quantity=2)
    revision = await panel.revision()
    before = stored(hass_storage)

    await panel.error(
        "conflict",
        "acquisition_add",
        revision=revision - 1,
        wine_id=wine_id,
        count=1,
        source_type="gift",
    )
    for payload, code, key in (
        (
            {"wine_id": wine_id, "count": 3, "source_type": "gift"},
            "invalid_input",
            "acquisition_above_stock",
        ),
        (
            {"wine_id": wine_id, "count": 1, "source_type": "gift", "price_cents": 1},
            "invalid_input",
            "price_needs_purchase",
        ),
        (
            {"wine_id": wine_id, "count": 1},
            "invalid_input",
            "unknown_value",
        ),
        (
            {"wine_id": "nope", "count": 1, "source_type": "gift"},
            "not_found",
            "wine_not_found",
        ),
        (
            {"wine_id": wine_id, "count": 0, "source_type": "gift"},
            "invalid_input",
            "invalid_integer",
        ),
    ):
        error = await panel.error_response(
            code, "acquisition_add", revision=revision, **payload
        )
        assert error["translation_key"] == key, payload
    assert (
        await panel.error_response(
            "invalid_input",
            "acquisition_add",
            revision=revision,
            wine_id=wine_id,
            count=3,
            source_type="gift",
        )
    )["translation_placeholders"] == {"quantity": 2}

    for command, extra in (
        ("acquisition_update", {"source_type": "gift"}),
        ("acquisition_delete", {}),
    ):
        error = await panel.error_response(
            "not_found", command, revision=revision, entry_id=str(uuid.uuid4()), **extra
        )
        assert error["translation_key"] == "acquisition_not_found"
    await panel.error("not_found", "acquisitions", wine_id="nope")
    assert stored(hass_storage) == before


async def test_update_and_delete_check_the_revision(
    entry, connect, hass_storage
) -> None:
    """A stale revision is a conflict for both commands and changes nothing."""
    panel = await connect()
    await panel.add(quantity=2)
    entry_id = (await panel.ok("acquisitions"))["entries"][0]["id"]
    revision = await panel.revision()
    before = stored(hass_storage)

    await panel.error(
        "conflict",
        "acquisition_update",
        revision=revision - 1,
        entry_id=entry_id,
        source_type="gift",
    )
    await panel.error(
        "conflict", "acquisition_delete", revision=revision + 1, entry_id=entry_id
    )

    assert stored(hass_storage) == before
    assert await panel.revision() == revision


async def test_the_user_is_recorded_for_every_way_in(
    entry, connect, hass_admin_user
) -> None:
    """create, import and acquisition_add book the entry for the caller."""
    panel = await connect()
    created = await panel.ok("create", wine={"name": "Made", "quantity": 2})
    imported = await panel.ok(
        "import", items=[{"wine": {"name": "Imported", "quantity": 1}}]
    )
    known = created["wine_id"]
    await panel.ok(
        "acquisition_add",
        revision=imported["revision"],
        wine_id=known,
        count=1,
        source_type="gift",
    )

    entries = (await panel.ok("acquisitions"))["entries"]

    assert len(entries) == 3
    assert {e["user_id"] for e in entries} == {hass_admin_user.id}


async def test_permissions(hass: HomeAssistant, entry, connect) -> None:
    """Reading needs a signed-in user; the write commands follow booking rights."""
    admin = await connect()
    wine_id = await admin.add(quantity=2)
    entry_id = (await admin.ok("acquisitions"))["entries"][0]["id"]
    reader = await connect(await token_for(hass, GROUP_ID_READ_ONLY))
    user = await connect(await token_for(hass, GROUP_ID_USER))
    revision = await admin.revision()

    assert (await reader.ok("acquisitions"))["entries"][0]["id"] == entry_id
    assert (await reader.ok("acquisition_sources")) == {
        "bought": [],
        "gift": [],
        "other": [],
    }
    for command, payload in (
        (
            "acquisition_add",
            {"wine_id": wine_id, "count": 1, "source_type": "gift"},
        ),
        ("acquisition_update", {"entry_id": entry_id, "source_type": "gift"}),
        ("acquisition_delete", {"entry_id": entry_id}),
    ):
        await reader.error("forbidden", command, revision=revision, **payload)
    await reader.error("forbidden", "adjust", wine_id=wine_id, delta=1, source="x")
    await reader.error("forbidden", "create", wine={"name": "x", "quantity": 1})

    await user.ok(
        "acquisition_add",
        revision=revision,
        wine_id=wine_id,
        count=1,
        source_type="gift",
    )


async def test_restore_through_the_server(entry, connect) -> None:
    """An export brings the log back; an older one empties it."""
    panel = await connect()
    wine_id = await panel.add(quantity=2)
    await panel.ok("adjust", wine_id=wine_id, delta=1, source="Shop", price_cents=500)
    exported = await panel.ok("export")
    log = (await panel.ok("acquisitions"))["entries"]
    assert json.loads(exported["json"])["format_version"] == 7

    await panel.ok("adjust", wine_id=wine_id, delta=1)
    await panel.ok(
        "restore",
        revision=await panel.revision(),
        json=exported["json"],
        confirmed=True,
    )
    assert (await panel.ok("acquisitions"))["entries"] == log

    document = downgrade(json.loads(exported["json"]), 5)
    await panel.ok(
        "restore",
        revision=await panel.revision(),
        json=json.dumps(document),
        confirmed=True,
    )
    assert (await panel.ok("acquisitions"))["entries"] == []
    assert (await panel.wine(wine_id))["quantity"] == 3


async def test_delete_archives_a_new_wine_and_the_history_stays(entry, connect) -> None:
    """A wine whose bottles were an acquisition is archived on delete."""
    panel = await connect()
    wine_id = await panel.add(quantity=1)
    await panel.ok(
        "set_quantity", revision=await panel.revision(), wine_id=wine_id, quantity=0
    )

    result = await panel.ok("delete", revision=await panel.revision(), wine_id=wine_id)

    assert result["archived"] is True
    kept = (await panel.ok("acquisitions", wine_id=wine_id))["entries"]
    assert len(kept) == 1
    history = await panel.ok("history", direction="in")
    assert history["entries"][0]["wine"]["archived"] is True


# --- Repair issue ----------------------------------------------------------


def full_log(count: int) -> dict[str, Any]:
    """Return stored data with a wine and ``count`` acquisition entries of it."""
    stock = Inventory()
    wine_id = add(stock, quantity=10)
    stock.acquisitions.clear()
    entries = [
        acquisition_of(
            wine_id=wine_id,
            at=(
                datetime(2020, 1, 1, tzinfo=UTC) + timedelta(minutes=number)
            ).isoformat(),
        )
        for number in range(count)
    ]
    return {**stock.as_dict(), "acquisitions": entries}


def issue(hass: HomeAssistant) -> ir.IssueEntry | None:
    """Return the repair issue of a nearly full acquisition log."""
    return ir.async_get(hass).async_get_issue(DOMAIN, "acquisition_log_nearly_full")


async def start(hass: HomeAssistant, hass_storage, count: int) -> MockConfigEntry:
    """Set up the integration with a stored acquisition log of this size."""
    hass_storage["wine_inventory.data"] = {
        "version": 1,
        "minor_version": 6,
        "key": "wine_inventory.data",
        "data": full_log(count),
    }
    config_entry = MockConfigEntry(domain=DOMAIN, data={})
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    return config_entry


async def test_repair_issue_while_the_log_is_nearly_full(
    hass: HomeAssistant, hass_storage
) -> None:
    """Raised at start from 9,000 entries, removed when entries go (B.8.10)."""
    config_entry = await start(hass, hass_storage, ACQUISITION_WARN)
    inventory = config_entry.runtime_data

    raised = issue(hass)
    assert raised is not None
    assert raised.severity is ir.IssueSeverity.WARNING
    assert raised.is_fixable is False
    assert raised.translation_placeholders == {
        "count": str(ACQUISITION_WARN),
        "maximum": str(MAX_ACQUISITIONS),
    }
    assert (
        ir.async_get(hass).async_get_issue(DOMAIN, "consumption_log_nearly_full")
        is None
    )

    entries = inventory.acquisitions()["entries"]
    await inventory.async_acquisition_delete(0, entries[0]["id"], user_id="u")
    assert issue(hass) is None

    await inventory.async_adjust(1, wine_id=entries[0]["wine_id"])
    assert issue(hass) is not None
    assert len(inventory.acquisitions()["entries"]) == ACQUISITION_WARN


async def test_repair_issue_is_created_after_an_addition(
    hass: HomeAssistant, hass_storage
) -> None:
    """Crossing the line with a booking raises it; a short restore removes it."""
    config_entry = await start(hass, hass_storage, ACQUISITION_WARN - 1)
    assert issue(hass) is None
    inventory = config_entry.runtime_data
    wine_id = inventory.view()["wines"][0]["id"]

    await inventory.async_adjust(1, wine_id=wine_id)

    assert issue(hass) is not None
    short = export_json(Inventory.from_dict(full_log(5)))
    await inventory.async_restore(inventory.view()["revision"], short, confirmed=True)
    assert issue(hass) is None


async def test_the_cap_through_the_server(hass: HomeAssistant, hass_storage) -> None:
    """At 10,000 entries an addition still works and drops the oldest."""
    config_entry = await start(hass, hass_storage, MAX_ACQUISITIONS)
    inventory = config_entry.runtime_data
    oldest = inventory.acquisitions()["entries"][-1]["id"]
    wine_id = inventory.view()["wines"][0]["id"]

    await inventory.async_adjust(1, wine_id=wine_id)

    entries = inventory.acquisitions()["entries"]
    assert len(entries) == MAX_ACQUISITIONS
    assert oldest not in {e["id"] for e in entries}
    assert issue(hass) is not None


async def test_the_issue_goes_with_the_integration(
    hass: HomeAssistant, hass_storage
) -> None:
    """Removing the integration removes the repair issue."""
    config_entry = await start(hass, hass_storage, ACQUISITION_WARN)
    assert issue(hass) is not None

    await hass.config_entries.async_remove(config_entry.entry_id)
    await hass.async_block_till_done()

    assert issue(hass) is None


# --- Action wine_inventory.adjust ------------------------------------------


async def test_action_with_an_origin(hass: HomeAssistant, entry) -> None:
    """The action takes source_type, source, price in euros and origin_note."""
    inventory = entry.runtime_data
    wine_id = (await inventory.async_create({"name": "Act", "quantity": 1}))["wine_id"]

    await act(
        hass,
        wine_id=wine_id,
        delta=2,
        source_type="bought",
        source="Weinhandel",
        price=11.9,
        origin_note="case",
    )
    await act(hass, wine_id=wine_id, delta=1, price="7", source_type="bought")
    await act(hass, wine_id=wine_id, delta=1, source_type="gift", source="Anna")
    await act(hass, wine_id=wine_id, delta=1)

    entries = inventory.acquisitions()["entries"][::-1]
    assert [(e["count"], e["source_type"]) for e in entries] == [
        (1, "bought"),
        (2, "bought"),
        (1, "bought"),
        (1, "gift"),
        (1, "bought"),
    ]
    by_price = {e["price_cents"] for e in entries}
    assert by_price == {None, 1190, 700}
    first = next(e for e in entries if e["price_cents"] == 1190)
    assert (first["source"], first["note"], first["user_id"]) == (
        "Weinhandel",
        "case",
        None,
    )
    assert inventory.view()["wines"][0]["value_cents"] == 1190


async def test_action_records_the_user(hass: HomeAssistant, entry) -> None:
    """The user of the call context books the entry."""
    inventory = entry.runtime_data
    wine_id = (await inventory.async_create({"name": "Act", "quantity": 1}))["wine_id"]
    user = await hass.auth.async_create_user("Booker", group_ids=[GROUP_ID_USER])

    await act(hass, Context(user_id=user.id), wine_id=wine_id, delta=1)

    assert inventory.acquisitions()["entries"][0]["user_id"] == user.id


@pytest.mark.parametrize(
    "data",
    [
        {"price": -1},
        {"price": 100001},
        {"price": 1.234},
        {"price": "abc"},
        {"price": True},
        {"price": float("nan")},
        {"price": float("inf")},
        {"price": "sNaN"},
        {"price": "-sNaN"},
        {"price": "NaN"},
        {"price": "Infinity"},
        {"price": "1e999999999"},
        {"price": "1e-999999999"},
        {"source_type": "stolen"},
    ],
)
async def test_action_schema_for_the_origin(
    hass: HomeAssistant, entry, data: dict[str, Any]
) -> None:
    """Prices from 0 to 100,000 euros with two decimals; known types only."""
    with pytest.raises(vol.Invalid):
        await act(hass, wine_id="x", delta=1, **data)


async def test_action_price_limits(hass: HomeAssistant, entry) -> None:
    """The edges of the price are accepted."""
    inventory = entry.runtime_data
    wine_id = (await inventory.async_create({"name": "Act", "quantity": 1}))["wine_id"]

    await act(hass, wine_id=wine_id, delta=1, price=0)
    await act(hass, wine_id=wine_id, delta=1, price=100000)

    assert {e["price_cents"] for e in inventory.acquisitions()["entries"]} >= {
        0,
        10_000_000,
    }


@pytest.mark.parametrize(
    ("data", "key"),
    [
        ({"delta": -1, "source": "Shop"}, "origin_needs_addition"),
        ({"delta": -1, "price": 5}, "origin_needs_addition"),
        ({"delta": 1, "source_type": "gift", "price": 5}, "price_needs_purchase"),
        ({"delta": 1, "reason": "drunk"}, "reason_needs_withdrawal"),
    ],
)
async def test_action_origin_rejections(
    hass: HomeAssistant, entry, data: dict[str, Any], key: str
) -> None:
    """A wrong combination is a validation error that changes nothing."""
    inventory = entry.runtime_data
    wine_id = (await inventory.async_create({"name": "Act", "quantity": 2}))["wine_id"]
    before = inventory.view()["revision"]

    with pytest.raises(ServiceValidationError) as caught:
        await act(hass, wine_id=wine_id, **data)

    assert caught.value.translation_key == key
    assert inventory.view()["revision"] == before

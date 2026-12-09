"""Domain logic, tested without Home Assistant (B.10: T-xx)."""

import json
import uuid
from typing import Any

import pytest

from custom_components.wine_inventory.backup import export_json, parse_export
from custom_components.wine_inventory.drinking import drinking_status
from custom_components.wine_inventory.errors import InventoryError
from custom_components.wine_inventory.identity import normalize_text
from custom_components.wine_inventory.inventory import Inventory
from custom_components.wine_inventory.model import MAX_WINES, STORED_FIELDS
from custom_components.wine_inventory.undo import UndoBook, UndoEntry

NOW = "2026-12-01T10:00:00+00:00"
LATER = "2026-12-02T10:00:00+00:00"
YEAR = 2026


def add(stock: Inventory, confirm_duplicate: bool = False, **payload: Any) -> str:
    """Create a wine with a name and one bottle unless told otherwise."""
    wine_id = str(uuid.uuid4())
    stock.create(
        {"name": "Test Red", "quantity": 1, **payload},
        wine_id=wine_id,
        now=NOW,
        confirm_duplicate=confirm_duplicate,
    )
    return wine_id


def rejected(code: str, function, *args, **kwargs) -> InventoryError:
    """Expect a rejection with this error code."""
    with pytest.raises(InventoryError) as caught:
        function(*args, **kwargs)
    assert caught.value.code == code
    return caught.value


def test_create_with_name_and_quantity_only() -> None:
    """T-01: a valid record with 0.75 l, everything else unknown."""
    stock = Inventory()
    wine_id = add(stock, name="  Test Red  ", quantity=3)

    assert stock.wines[wine_id] == {
        "id": wine_id,
        "name": "Test Red",
        "producer": None,
        "vintage": None,
        "vintage_kind": "unknown",
        "wine_type": "unknown",
        "bottle_size_ml": 750,
        "quantity": 3,
        "value_cents": None,
        "drink_from": None,
        "drink_until": None,
        "maturity_source": "unknown",
        "region": None,
        "grape": None,
        "note": None,
        "location": None,
        "tags": [],
        "reserved": 0,
        "reserved_note": None,
        "added_at": NOW,
        "updated_at": NOW,
        "counted_at": None,
    }
    assert tuple(stock.wines[wine_id]) == STORED_FIELDS


def test_create_derives_vintage_kind_and_maturity_source() -> None:
    """Defaults of B.8.1 depend on the vintage and the window."""
    stock = Inventory()
    wine = stock.wines[add(stock, vintage=2020, drink_from=2025, drink_until=2030)]

    assert wine["vintage_kind"] == "known"
    assert wine["maturity_source"] == "manual"


def test_empty_optional_text_becomes_null_and_note_keeps_lines() -> None:
    """Blank text is stored as null; a note may span lines."""
    stock = Inventory()
    wine = stock.wines[
        add(stock, producer="  ", region="", grape=" Merlot ", note="a\r\nb")
    ]

    assert wine["producer"] is None
    assert wine["region"] is None
    assert wine["grape"] == "Merlot"
    assert wine["note"] == "a\nb"


@pytest.mark.parametrize(
    "payload",
    [
        {"name": ""},
        {"name": "   "},
        {"name": None},
        {"name": 7},
        {"name": "x" * 161},
        {"name": "a\tb"},
        {"name": "a\x00b"},
        {"name": "a\ud800b"},
        {"producer": "x" * 161},
        {"region": "a\nb"},
        {"grape": "x" * 161},
        {"note": "x" * 501},
        {"note": "a\x07b"},
        {"location": "x" * 61},
        {"location": "a\nb"},
        {"location": 5},
        {"vintage": 1899},
        {"vintage": 2201},
        {"vintage": 2020.0},
        {"vintage": "2020"},
        {"vintage": True},
        {"vintage": 2020, "vintage_kind": "unknown"},
        {"vintage_kind": "known"},
        {"vintage_kind": "other"},
        {"wine_type": "green"},
        {"wine_type": ["red"]},
        {"bottle_size_ml": 49},
        {"bottle_size_ml": 30_001},
        {"value_cents": -1},
        {"value_cents": 10_000_001},
        {"value_cents": 9.5},
        {"drink_from": 2025},
        {"drink_until": 2025},
        {"drink_from": 2030, "drink_until": 2025},
        {"drink_from": 1899, "drink_until": 2025},
        {"drink_from": 2025, "drink_until": 2201},
        {"drink_from": 2025, "drink_until": 2030, "maturity_source": "unknown"},
        {"maturity_source": "manual"},
        {"id": str(uuid.uuid4())},
        {"added_at": NOW},
        {"surprise": 1},
    ],
)
def test_invalid_fields_are_rejected(payload: dict[str, Any]) -> None:
    """The limits of B.3 are enforced and nothing is stored."""
    stock = Inventory()

    rejected("invalid_input", add, stock, **payload)

    assert not stock.wines


def test_limits_are_inclusive() -> None:
    """The boundary values themselves are valid."""
    stock = Inventory()
    add(
        stock,
        name="x" * 160,
        producer="y" * 160,
        region="z" * 160,
        grape="g" * 160,
        note="n" * 500,
        vintage=1900,
        bottle_size_ml=50,
        quantity=1000,
        value_cents=10_000_000,
        drink_from=1900,
        drink_until=2200,
    )
    add(stock, vintage=2200, bottle_size_ml=30_000, value_cents=0)

    assert len(stock.wines) == 2


@pytest.mark.parametrize("quantity", [0, -1, 1.5, 1.0, "3", None, True, 1001])
def test_invalid_quantity_on_create(quantity: Any) -> None:
    """T-05: a new wine needs 1 to 1000 whole bottles."""
    stock = Inventory()

    rejected("invalid_input", add, stock, quantity=quantity)

    assert not stock.wines


def test_create_requires_name_and_quantity() -> None:
    """Both mandatory keys must be present, and the payload an object."""
    stock = Inventory()
    for payload in ({"name": "a"}, {"quantity": 1}, None, [], "a"):
        rejected(
            "invalid_input", stock.create, payload, wine_id=str(uuid.uuid4()), now=NOW
        )
    assert not stock.wines


@pytest.mark.parametrize("quantity", [-1, 2.5, "3", None, False, 1001])
def test_invalid_counted_quantity(quantity: Any) -> None:
    """T-05: a correction must be 0 to 1000 whole bottles."""
    stock = Inventory()
    wine_id = add(stock, quantity=4)

    rejected("invalid_input", stock.set_quantity, wine_id, quantity, now=LATER)

    assert stock.wines[wine_id]["quantity"] == 4
    assert stock.wines[wine_id]["updated_at"] == NOW


@pytest.mark.parametrize("delta", [0, 1001, -1001, 0.5, -1.0, "-1", None, True])
def test_invalid_delta(delta: Any) -> None:
    """T-05: a booking is a whole number from -1000 to 1000 except 0."""
    stock = Inventory()
    wine_id = add(stock, quantity=4)

    rejected("invalid_input", stock.adjust, wine_id, delta, now=LATER)

    assert stock.wines[wine_id]["quantity"] == 4


def test_plus_and_minus_move_one_bottle() -> None:
    """T-02: exactly one bottle each; nothing below zero or above 1000."""
    stock = Inventory()
    wine_id = add(stock, quantity=1)

    assert stock.adjust(wine_id, 1, now=LATER) == (1, 2)
    assert stock.adjust(wine_id, -1, now=LATER) == (2, 1)
    assert stock.adjust(wine_id, -1, now=LATER) == (1, 0)
    rejected("invalid_input", stock.adjust, wine_id, -1, now=LATER)
    assert stock.wines[wine_id]["quantity"] == 0
    assert stock.wines[wine_id]["updated_at"] == LATER

    stock.set_quantity(wine_id, 1000, now=LATER)
    rejected("invalid_input", stock.adjust, wine_id, 1, now=LATER)
    assert stock.wines[wine_id]["quantity"] == 1000


def test_empty_wine_stays_in_the_catalogue() -> None:
    """T-07: the last bottle leaves the record, which can be restocked."""
    stock = Inventory()
    wine_id = add(stock)

    stock.adjust(wine_id, -1, now=LATER)
    listed = stock.view(YEAR)
    assert [wine["id"] for wine in listed["wines"]] == [wine_id]
    assert listed["summary"]["active_wines"] == 0
    assert stock.find_by_name("test red") == wine_id

    stock.adjust(wine_id, 2, now=LATER)
    assert stock.wines[wine_id]["quantity"] == 2


def test_vintage_size_and_producer_make_separate_variants() -> None:
    """T-08: another vintage, bottle size or producer is another wine."""
    stock = Inventory()
    add(stock, vintage=2019)
    add(stock, vintage=2020)
    add(stock, vintage=2020, bottle_size_ml=1500)
    add(stock)
    add(stock, producer="Nord")
    add(stock, producer="Süd")

    assert len(stock.wines) == 6


def test_duplicate_needs_confirmation() -> None:
    """T-09: an exact duplicate changes nothing unless confirmed."""
    stock = Inventory()
    add(stock, name="Château Test", producer="Weingut  Nord", vintage=2020)
    # Decomposed accent, other case and spacing: still the same wine.
    same = {
        "name": "  CHÂTEAU TEST ",
        "producer": "weingut nord",
        "vintage": 2020,
    }
    before = stock.as_dict()

    rejected("duplicate", add, stock, **same)
    assert stock.as_dict() == before

    add(stock, confirm_duplicate=True, **same)
    assert len(stock.wines) == 2


def test_normalization() -> None:
    """NFC, case folding and collapsed whitespace."""
    assert normalize_text(" Straße \t Nr ") == normalize_text("STRASSE NR")
    assert normalize_text("Rosé") == normalize_text("rosé")
    assert normalize_text(None) == ""


def test_save_checks_duplicates_only_on_identity_changes() -> None:
    """B.5.2: a confirmed duplicate stays editable."""
    stock = Inventory()
    first = add(stock, vintage=2019)
    second = add(stock, vintage=2020)

    rejected(
        "duplicate",
        stock.save,
        second,
        {"vintage": 2019},
        now=LATER,
    )
    assert stock.wines[second]["vintage"] == 2020

    stock.save(second, {"vintage": 2019}, now=LATER, confirm_duplicate=True)
    stock.save(second, {"note": "kept"}, now=LATER)
    stock.save(first, {"name": "TEST  RED"}, now=LATER)
    assert stock.wines[second]["note"] == "kept"


def test_save_changes_master_data_only() -> None:
    """B.5.1: saving never changes the quantity, ID or creation time."""
    stock = Inventory()
    wine_id = add(stock, quantity=5)

    stock.save(wine_id, {"name": " New ", "value_cents": 1250}, now=LATER)

    wine = stock.wines[wine_id]
    assert (wine["name"], wine["value_cents"], wine["quantity"]) == ("New", 1250, 5)
    assert (wine["added_at"], wine["updated_at"]) == (NOW, LATER)
    for changes in (
        {"quantity": 1},
        {"id": str(uuid.uuid4())},
        {"updated_at": NOW},
        {"vintage": 2020},  # without the matching vintage_kind
        None,
    ):
        rejected("invalid_input", stock.save, wine_id, changes, now=NOW)
    assert stock.wines[wine_id] == wine


def test_delete_only_when_empty() -> None:
    """T-10: a wine with bottles cannot be deleted."""
    stock = Inventory()
    wine_id = add(stock, quantity=2)

    rejected("invalid_input", stock.delete, wine_id)
    assert wine_id in stock.wines

    stock.set_quantity(wine_id, 0, now=LATER)
    stock.delete(wine_id)
    assert not stock.wines
    rejected("not_found", stock.delete, wine_id)


@pytest.mark.parametrize(
    ("start", "end", "expected"),
    [
        (2028, 2035, "too_early"),
        (2024, 2030, "ready"),
        (2024, 2027, "due_soon"),
        (2020, 2025, "past_window"),
        (None, None, "unknown"),
        (2027, 2030, "too_early"),
        (2026, 2026, "due_soon"),
        (2027, 2027, "too_early"),
        (2026, 2028, "ready"),
    ],
)
def test_status_table(start: int | None, end: int | None, expected: str) -> None:
    """T-11: the status table for the local year 2026."""
    assert drinking_status(start, end, YEAR) == expected


def test_new_year_changes_status_not_revision() -> None:
    """T-12: the status is computed on every read."""
    stock = Inventory(revision=7)
    add(stock, drink_from=2027, drink_until=2030)

    before, after = stock.view(2026), stock.view(2027)

    assert before["wines"][0]["status"] == "too_early"
    assert after["wines"][0]["status"] == "ready"
    assert before["revision"] == after["revision"] == 7
    assert "status" not in next(iter(stock.wines.values()))


def test_priority_order() -> None:
    """B.5.3: by status, then earliest end, then name."""
    stock = Inventory()
    for name, window in (
        ("unknown", None),
        ("early", (2030, 2035)),
        ("ready", (2020, 2032)),
        ("soon b", (2020, 2027)),
        ("Soon A", (2020, 2027)),
        ("soon first", (2020, 2026)),
        ("past", (2000, 2010)),
    ):
        extra = (
            {}
            if window is None
            else dict(zip(("drink_from", "drink_until"), window, strict=True))
        )
        add(stock, name=name, **extra)

    assert [wine["name"] for wine in stock.view(YEAR)["wines"]] == [
        "past",
        "soon first",
        "Soon A",
        "soon b",
        "ready",
        "early",
        "unknown",
    ]


def test_summary_counts_bottles_and_known_values() -> None:
    """T-13: partial value plus the number of bottles without one."""
    stock = Inventory()
    add(
        stock, name="a", quantity=3, value_cents=1999, drink_from=2020, drink_until=2025
    )
    add(stock, name="b", quantity=2, value_cents=0)
    add(stock, name="c", quantity=5, drink_from=2020, drink_until=2027)
    empty = add(stock, name="d", value_cents=500, drink_from=2020, drink_until=2025)
    stock.adjust(empty, -1, now=LATER)

    assert stock.summary(YEAR) == {
        "bottles": 10,
        "priority_bottles": 8,
        "reserved_bottles": 0,
        "value_cents": 5997,
        "unvalued_bottles": 5,
        "active_wines": 3,
    }


def test_summary_of_unknown_values_and_empty_stock() -> None:
    """T-13: unknown is not the same as zero."""
    stock = Inventory()
    assert stock.summary(YEAR) == {
        "bottles": 0,
        "priority_bottles": 0,
        "reserved_bottles": 0,
        "value_cents": 0,
        "unvalued_bottles": 0,
        "active_wines": 0,
    }
    wine_id = add(stock, quantity=4)

    assert stock.summary(YEAR)["unvalued_bottles"] == 4
    assert stock.summary(YEAR)["value_cents"] == 0
    assert stock.wines[wine_id]["value_cents"] is None


def test_revision_check() -> None:
    """T-06: an outdated revision is a conflict, nonsense is invalid."""
    stock = Inventory(revision=3)
    stock.check_revision(3)
    rejected("conflict", stock.check_revision, 2)
    rejected("conflict", stock.check_revision, 4)
    for value in (None, "3", 3.0, -1, True):
        rejected("invalid_input", stock.check_revision, value)


def test_undo_book() -> None:
    """T-14: only the own last booking, only while nothing has changed."""
    book = UndoBook()
    rejected("undo_unavailable", book.lookup, "anna", 5, 5)

    entry = UndoEntry(wine_id="wine", previous_quantity=6, revision=5)
    book.record("anna", entry)
    assert book.lookup("anna", 5, 5) is entry
    rejected("undo_unavailable", book.lookup, "ben", 5, 5)
    rejected("undo_unavailable", book.lookup, "anna", 5, 6)  # changed since
    rejected("undo_unavailable", book.lookup, "anna", 4, 5)  # stale request
    rejected("undo_unavailable", book.lookup, "anna", 6, 6)  # newer than entry
    rejected("invalid_input", book.lookup, "anna", "5", 5)

    book.discard("anna")
    rejected("undo_unavailable", book.lookup, "anna", 5, 5)
    book.record("anna", entry)
    book.clear()
    rejected("undo_unavailable", book.lookup, "anna", 5, 5)


def test_find_by_name() -> None:
    """B.8.1: a name must match exactly one variant."""
    stock = Inventory()
    old = add(stock, name="Cuvée One", vintage=2019)
    add(stock, name="Cuvée One", vintage=2020)
    plain = add(stock, name="Single")
    nv = add(stock, name="Cuvée One", vintage_kind="non_vintage")

    assert stock.find_by_name(" cuvée  ONE ", 2019) == old
    assert stock.find_by_name("cuvée one", None) == nv
    assert stock.find_by_name("single") == plain
    rejected("invalid_input", stock.find_by_name, "cuvée one")
    rejected("not_found", stock.find_by_name, "cuvée one", 2001)
    rejected("not_found", stock.find_by_name, "Cuvée")
    rejected("invalid_input", stock.find_by_name, "  ")


def sample_stock() -> Inventory:
    """A stock with a full record, a sparse one and an empty one."""
    stock = Inventory(revision=9)
    add(
        stock,
        name="Full",
        producer="Producer",
        vintage=2018,
        wine_type="red",
        value_cents=2590,
        drink_from=2024,
        drink_until=2030,
        maturity_source="source_text",
        region="Region",
        grape="Grape",
        note="Line one\nLine two „quoted“",
        location="Cellar, shelf 2",
    )
    add(stock, name="Sparse", vintage_kind="non_vintage")
    empty = add(stock, name="Empty")
    stock.adjust(empty, -1, now=LATER)
    return stock


def test_export_round_trip() -> None:
    """T-15: the export restores the same stock, empty wines included."""
    stock = sample_stock()

    text = export_json(stock)
    document = json.loads(text)

    assert document["format_version"] == 8
    assert set(document) == {
        "format_version",
        "wines",
        "consumption",
        "archive",
        "acquisitions",
        "opened",
    }
    assert all(tuple(wine) == STORED_FIELDS for wine in document["wines"])
    assert len(document["consumption"]) == 1
    wines, consumption, archive, acquisitions, opened = parse_export(text)
    assert (wines, consumption, archive, acquisitions, opened) == (
        stock.wines,
        stock.consumption,
        stock.archive,
        stock.acquisitions,
        stock.opened,
    )
    assert (
        export_json(
            Inventory(wines=wines, consumption=consumption, acquisitions=acquisitions)
        )
        == text
    )


def test_stored_object_round_trip() -> None:
    """What is written can be read again."""
    stock = sample_stock()

    assert Inventory.from_dict(stock.as_dict()) == stock


def _document(mutate) -> str:
    document = json.loads(export_json(sample_stock()))
    mutate(document)
    return json.dumps(document)


def _set(key: str, value: Any):
    return lambda document: document["wines"][0].__setitem__(key, value)


@pytest.mark.parametrize(
    "mutate",
    [
        lambda d: d.__setitem__("format_version", 9),
        lambda d: d.__setitem__("format_version", 0),
        lambda d: d.__setitem__("format_version", "3"),
        lambda d: d.__setitem__("format_version", "1"),
        lambda d: d.__setitem__("format_version", True),
        lambda d: d.pop("format_version"),
        lambda d: d.__setitem__("revision", 1),
        lambda d: d.__setitem__("wines", {}),
        lambda d: d["wines"].append("wine"),
        lambda d: d["wines"].append(dict(d["wines"][0])),  # duplicate ID
        lambda d: d["wines"][0].pop("note"),
        lambda d: d["wines"][0].pop("location"),
        _set("location", "x" * 61),
        _set("location", "Cellar\nFridge"),
        _set("status", "ready"),
        _set("id", "1"),
        _set("id", str(uuid.uuid1())),
        _set("id", str(uuid.uuid4()).upper()),
        _set("name", ""),
        _set("name", "x" * 161),
        _set("quantity", 1001),
        _set("quantity", -1),
        _set("quantity", 1.5),
        _set("value_cents", 10_000_001),
        _set("bottle_size_ml", None),
        _set("wine_type", None),
        _set("vintage", None),
        _set("drink_from", 2031),
        _set("maturity_source", "unknown"),
        _set("added_at", None),
        _set("added_at", "yesterday"),
        _set("added_at", "2026-12-01T10:00:00"),
        _set("updated_at", "2026-12-01T10:00:00+01:00"),
        _set("counted_at", "yesterday"),
        _set("counted_at", "2026-12-01T10:00:00"),
        _set("counted_at", "2026-12-01T10:00:00+01:00"),
        _set("counted_at", 5),
        lambda d: d["wines"][0].pop("counted_at"),
    ],
)
def test_invalid_backups_are_rejected(mutate) -> None:
    """T-16: wrong format, duplicate IDs and limits reject the whole file."""
    rejected("invalid_input", parse_export, _document(mutate))


@pytest.mark.parametrize(
    "text",
    [
        None,
        123,
        "",
        "not json",
        "[]",
        "null",
        '{"format_version": 7, "wines": [NaN]}',
        "[" * 100_000,
        '{"format_version": 7, "wines": ' + "9" * 5000 + "}",
    ],
)
def test_unreadable_backups_are_rejected(text: Any) -> None:
    """T-16: anything that is not a JSON document in format 7."""
    rejected("invalid_input", parse_export, text)


def test_a_thousand_variants_is_the_limit() -> None:
    """T-27: the 1001st variant is refused, on create and on restore."""
    stock = Inventory()
    for number in range(MAX_WINES):
        add(stock, name=f"Wine {number}")

    rejected("invalid_input", add, stock, name="One too many")
    assert len(stock.wines) == MAX_WINES
    assert len(parse_export(export_json(stock))[0]) == MAX_WINES

    document = json.loads(export_json(stock))
    document["wines"].append({**document["wines"][0], "id": str(uuid.uuid4())})
    rejected("invalid_input", parse_export, json.dumps(document))


@pytest.mark.parametrize(
    "data",
    [
        None,
        [],
        {},
        {"revision": 1},
        {"wines": [], "consumption": []},
        {"revision": 1, "wines": []},
        {"revision": "1", "wines": [], "consumption": []},
        {"revision": -1, "wines": [], "consumption": []},
        {"revision": 1, "wines": [{}], "consumption": []},
        {"revision": 1, "wines": [], "consumption": {}},
        {"revision": 1, "wines": [], "consumption": [], "extra": 1},
    ],
)
def test_invalid_stored_objects_are_rejected(data: Any) -> None:
    """T-19: a damaged stored object is not silently accepted."""
    rejected("invalid_input", Inventory.from_dict, data)


def test_copy_is_independent() -> None:
    """Changes on a copy leave the original untouched."""
    stock = sample_stock()
    draft = stock.copy()
    wine_id = next(iter(draft.wines))

    draft.adjust(wine_id, 5, now=LATER)

    assert stock.wines[wine_id]["quantity"] == 1
    assert draft.wines[wine_id]["quantity"] == 6


# --- Storage place (B.8.5) ---------------------------------------------------


def test_location_is_one_short_line() -> None:
    """Trimmed, empty becomes null, at most 60 characters on one line."""
    stock = Inventory()
    placed = add(stock, name="Placed", location="  Cellar  ")
    blank = add(stock, name="Blank", location="   ")
    longest = add(stock, name="Longest", location="x" * 60)

    assert stock.wines[placed]["location"] == "Cellar"
    assert stock.wines[blank]["location"] is None
    assert stock.wines[longest]["location"] == "x" * 60

    stock.save(placed, {"location": "Fridge"}, now=LATER)
    assert stock.wines[placed]["location"] == "Fridge"
    stock.save(placed, {"location": ""}, now=LATER)
    assert stock.wines[placed]["location"] is None
    error = rejected(
        "invalid_input", stock.save, placed, {"location": "x" * 61}, now=LATER
    )
    assert (error.key, error.placeholders) == (
        "text_too_long",
        {"field": "location", "max": 60},
    )
    error = rejected(
        "invalid_input", stock.save, placed, {"location": "a\nb"}, now=LATER
    )
    assert error.key == "control_characters"
    assert stock.wines[placed]["location"] is None


def test_location_is_not_part_of_the_duplicate_key() -> None:
    """E-09: the same wine in a second place is a confirmed separate variant."""
    stock = Inventory()
    cellar = add(stock, name="Twin", vintage=2020, location="Cellar")

    rejected("duplicate", add, stock, name="twin", vintage=2020, location="Fridge")
    fridge = add(
        stock, confirm_duplicate=True, name="Twin", vintage=2020, location="Fridge"
    )
    assert stock.find_duplicate(stock.wines[fridge], fridge) == cellar

    # Moving a wine to another place does not change its identity.
    stock.save(fridge, {"location": "Cellar"}, now=LATER)
    assert stock.wines[fridge]["location"] == "Cellar"


def test_find_by_name_with_location() -> None:
    """The place narrows the name like the vintage; empty means no place."""
    stock = Inventory()
    cellar = add(stock, name="Twin", vintage=2020, location="Keller Süd")
    fridge = add(
        stock, confirm_duplicate=True, name="Twin", vintage=2020, location="Fridge"
    )
    loose = add(stock, confirm_duplicate=True, name="Twin", vintage=2020)

    assert stock.find_by_name("twin", location=" keller  SÜD ") == cellar
    assert stock.find_by_name("twin", 2020, location="fridge") == fridge
    assert stock.find_by_name("twin", location="") == loose
    assert stock.find_by_name("twin", location="  ") == loose
    error = rejected("invalid_input", stock.find_by_name, "twin", 2020)
    assert error.key == "name_ambiguous"
    assert "storage place" in error.message
    rejected("not_found", stock.find_by_name, "twin", location="Garage")
    rejected("not_found", stock.find_by_name, "twin", 2019, location="Fridge")
    rejected("invalid_input", stock.find_by_name, "twin", location=5)


@pytest.mark.parametrize("version", [1, 2, 3, 4, 5, 6])
def test_restore_refuses_a_format_before_the_baseline(version: int) -> None:
    """B.8.12: formats 1 to 6 can no longer be restored; the key names the version."""
    document = json.loads(export_json(sample_stock()))
    document["format_version"] = version

    error = rejected("invalid_input", parse_export, json.dumps(document))

    assert error.key == "backup_too_old"
    assert error.placeholders == {"version": version}
    assert f"format {version}" in error.message
    assert "0.12.5" in error.message


def test_a_document_of_the_first_format_is_too_old_not_unknown() -> None:
    """The shape of a format 1 file (wines only) is checked first, then its age."""
    wines = json.loads(export_json(sample_stock()))["wines"]

    error = rejected(
        "invalid_input",
        parse_export,
        json.dumps({"format_version": 1, "wines": wines}),
    )

    assert error.key == "backup_too_old"
    assert error.placeholders == {"version": 1}
    # Unknown top-level keys are still the format error, whatever the version.
    error = rejected(
        "invalid_input",
        parse_export,
        json.dumps({"format_version": 1, "wines": [], "revision": 1}),
    )
    assert error.key == "backup_unknown_format"


def test_format_7_is_restored_with_every_section() -> None:
    """The baseline needs no step and keeps every section."""
    stock = sample_stock()
    document = json.loads(export_json(stock))
    assert document["format_version"] == 8

    assert parse_export(json.dumps(document)) == (
        stock.wines,
        stock.consumption,
        stock.archive,
        stock.acquisitions,
        stock.opened,
    )
    for section in ("consumption", "archive", "acquisitions", "opened"):
        broken = {key: value for key, value in document.items() if key != section}
        error = rejected("invalid_input", parse_export, json.dumps(broken))
        assert error.key == "backup_unknown_format", section


# --- Format characters (F-134) ------------------------------------------------


@pytest.mark.parametrize("char", ["​", "‮", "⁦", "‎", "﻿", "­"])
def test_new_text_refuses_format_characters(char: str) -> None:
    """Invisible format characters are refused like control characters."""
    stock = Inventory()
    for field, payload in (
        ("name", {"name": f"Bar{char}olo", "quantity": 1}),
        ("note", {"name": "x", "quantity": 1, "note": f"two{char}"}),
        ("location", {"name": "x", "quantity": 1, "location": f"{char}cellar"}),
    ):
        error = rejected(
            "invalid_input", stock.create, payload, wine_id=str(uuid.uuid4()), now=NOW
        )
        assert (error.key, error.placeholders["field"]) == ("control_characters", field)


def test_joiners_stay_possible_in_new_text() -> None:
    """The zero width joiner belongs to emoji, the non-joiner to some scripts."""
    stock = Inventory()
    wine_id = add(stock, name="Family 👨‍👩 می‌خواه")

    assert "‍" in stock.get(wine_id)["name"]


def test_stored_text_with_format_characters_still_loads() -> None:
    """A file or export written earlier stays readable and round-trips."""
    stock = Inventory()
    wine_id = add(stock, name="Plain")
    data = stock.as_dict()
    data["wines"][0]["name"] = "Bar​olo‮"
    data["wines"][0]["note"] = "x﻿"
    data["acquisitions"][0]["source"] = "Shop​"

    loaded = Inventory.from_dict(data)

    assert loaded.get(wine_id)["name"] == "Bar​olo‮"
    assert loaded.acquisitions[0]["source"] == "Shop​"
    assert Inventory.from_dict(loaded.as_dict()) == loaded
    # Control characters stay refused in stored data.
    data["wines"][0]["name"] = "Bar\x00olo"
    rejected("invalid_input", Inventory.from_dict, data)


def test_a_legacy_format_character_does_not_block_saving_other_fields() -> None:
    """F-134: a stored text fails on the next save of that field only."""
    stock = Inventory()
    wine_id = add(stock, name="Bar-olo")
    stock.wines[wine_id]["name"] = "Bar­olo"  # stored before F-134

    stock.save(wine_id, {"note": "Good"}, now=LATER)
    assert stock.wines[wine_id]["note"] == "Good"
    assert stock.wines[wine_id]["name"] == "Bar­olo"

    # The same value sent again is not a change.
    stock.save(wine_id, {"name": "Bar­olo", "note": "Better"}, now=LATER)
    assert stock.wines[wine_id]["note"] == "Better"

    # Changing the name itself is checked strictly.
    error = rejected(
        "invalid_input", stock.save, wine_id, {"name": "Bar​olo"}, now=LATER
    )
    assert (error.key, error.placeholders["field"]) == ("control_characters", "name")
    # A new field with a format character fails as well.
    error = rejected("invalid_input", stock.save, wine_id, {"note": "x​"}, now=LATER)
    assert error.placeholders["field"] == "note"
    assert stock.wines[wine_id]["note"] == "Better"


def test_an_import_addition_with_fields_keeps_a_legacy_name() -> None:
    """The import with ``fields`` saves like a change (F-134)."""
    stock = Inventory()
    wine_id = add(stock, name="Bar-olo")
    stock.wines[wine_id]["name"] = "Bar­olo"

    stock.save(wine_id, {"location": "Cellar"}, now=LATER)

    assert stock.wines[wine_id]["location"] == "Cellar"


# A right-to-left mark in stored text (I-3): invisible, accepted when loading.
RLM = "‏"


def stock_with_rlm() -> tuple[Inventory, str]:
    """Load a stock whose texts hold a format character, as from storage."""
    stock = Inventory()
    wine_id = add(stock, name="Wine", quantity=2)
    stock.save(wine_id, {"reserved": 1, "reserved_note": "Anna"}, now=NOW)
    stock.open_bottle(wine_id, now=NOW, note="Open")
    data = stock.as_dict()
    data["wines"][0]["reserved_note"] = f"Anna{RLM}"
    data["wines"][0]["tags"] = [f"Tag{RLM}", "Other"]
    data["consumption"][0]["note"] = f"Gone{RLM}"
    data["acquisitions"][0]["source"] = f"Shop{RLM}"
    data["acquisitions"][0]["note"] = f"Bought{RLM}"
    data["opened"][0]["note"] = f"Open{RLM}"
    return Inventory.from_dict(data), wine_id


def test_a_stored_format_character_does_not_block_saving_the_name() -> None:
    """F-134: the unchanged reservation note follows the loading rules."""
    stock, wine_id = stock_with_rlm()

    stock.save(wine_id, {"name": "Renamed"}, now=LATER)

    assert stock.get(wine_id)["reserved_note"] == f"Anna{RLM}"
    # A changed note is checked as new input.
    rejected(
        "invalid_input", stock.save, wine_id, {"reserved_note": f"Ben{RLM}"}, now=LATER
    )


def test_a_stored_format_character_does_not_block_restoring_a_reservation() -> None:
    """F-134: undo puts back stored data."""
    stock, wine_id = stock_with_rlm()

    stock.restore_reservation(wine_id, (1, f"Anna{RLM}"))

    assert stock.reservation(wine_id) == (1, f"Anna{RLM}")


def test_a_stored_format_character_does_not_block_editing_a_withdrawal() -> None:
    stock, _ = stock_with_rlm()
    entry = stock.consumption[0]

    stock.update_consumption(entry["id"], "gifted", f"Gone{RLM}", rating=3)

    assert (entry["reason"], entry["note"]) == ("gifted", f"Gone{RLM}")
    rejected(
        "invalid_input", stock.update_consumption, entry["id"], "gifted", f"New{RLM}"
    )


def test_a_stored_format_character_does_not_block_editing_an_acquisition() -> None:
    stock, _ = stock_with_rlm()
    entry = stock.acquisitions[0]

    stock.update_acquisition(
        entry["id"], "gift", f"Shop{RLM}", None, f"Bought{RLM}", now=LATER
    )

    assert (entry["source_type"], entry["source"]) == ("gift", f"Shop{RLM}")
    assert entry["note"] == f"Bought{RLM}"
    rejected(
        "invalid_input",
        stock.update_acquisition,
        entry["id"],
        "gift",
        f"Other{RLM}",
        None,
        None,
        now=LATER,
    )


def test_a_stored_format_character_does_not_block_editing_an_opened_bottle() -> None:
    stock, _ = stock_with_rlm()
    record = stock.opened[0]

    stock.update_opened(record["id"], "gas", f"Open{RLM}", now=LATER)

    assert (record["preservation"], record["note"]) == ("gas", f"Open{RLM}")
    rejected(
        "invalid_input",
        stock.update_opened,
        record["id"],
        "gas",
        f"New{RLM}",
        now=LATER,
    )


def test_renaming_a_tag_keeps_the_stored_tags_of_the_wine() -> None:
    """F-134: only the new tag is checked as new input."""
    stock, wine_id = stock_with_rlm()

    assert stock.rename_tag("Other", "Renamed", now=LATER) == 1

    assert stock.get(wine_id)["tags"] == ["Renamed", f"Tag{RLM}"]
    rejected("invalid_input", stock.rename_tag, "Other", f"New{RLM}", now=LATER)

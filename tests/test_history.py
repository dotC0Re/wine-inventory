"""The consumption history: archive, entry time, history view (B.8.8, E-14)."""

import json
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

import pytest
from homeassistant.auth.const import GROUP_ID_READ_ONLY
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import issue_registry as ir
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.wine_inventory.backup import export_json, parse_export
from custom_components.wine_inventory.const import DOMAIN
from custom_components.wine_inventory.inventory import Inventory
from custom_components.wine_inventory.model import CONSUMPTION_WARN, MAX_CONSUMPTION

from .test_consumption import entry_of
from .test_inventory import LATER, NOW, YEAR, add, downgrade, rejected
from .test_websocket_api import stored, token_for

BERLIN = ZoneInfo("Europe/Berlin")
CLOCK = "2027-01-15T12:00:00+00:00"


def book(stock: Inventory, wine_id: str, at: str, **kwargs: Any) -> str:
    """Withdraw one bottle at a given time and return the entry ID."""
    entry_id = str(uuid.uuid4())
    stock.adjust(wine_id, -1, now=at, entry_id=entry_id, **kwargs)
    return entry_id


def archived_stock() -> tuple[Inventory, str, str]:
    """Return a stock with one catalog wine and one archived wine, both used."""
    stock = Inventory()
    kept = add(stock, name="Kept", quantity=3)
    gone = add(stock, name="Gone", quantity=2, value_cents=1000)
    book(stock, gone, NOW)
    book(stock, kept, LATER)
    stock.adjust(gone, -1, now=LATER)
    stock.set_quantity(gone, 0, now=LATER)
    # A stock from before the acquisition log: only withdrawals keep the wine.
    stock.acquisitions.clear()
    assert stock.delete(gone) is True
    return stock, kept, gone


# --- Archive in the domain ---------------------------------------------------------


def test_delete_archives_a_wine_with_entries() -> None:
    """The wine moves to the archive with its entries and leaves the catalog."""
    stock, kept, gone = archived_stock()

    assert list(stock.wines) == [kept]
    assert list(stock.archive) == [gone]
    assert stock.archive[gone]["quantity"] == 0
    assert len([e for e in stock.consumption if e["wine_id"] == gone]) == 2
    assert Inventory.from_dict(stock.as_dict()) == stock
    assert Inventory.from_dict(stock.copy().as_dict()) == stock


def test_delete_without_entries_removes_the_wine() -> None:
    """Nothing to keep: the wine is simply gone."""
    stock = Inventory()
    wine_id = add(stock, quantity=1)
    stock.acquisitions.clear()
    stock.set_quantity(wine_id, 0, now=LATER)

    assert stock.delete(wine_id) is False
    assert stock.wines == {} and stock.archive == {}


def test_delete_still_needs_an_empty_wine() -> None:
    """A wine with bottles is refused, with or without the history; the log stays."""
    stock = Inventory()
    wine_id = add(stock, quantity=2)
    book(stock, wine_id, LATER)

    rejected("invalid_input", stock.delete, wine_id)
    rejected("invalid_input", stock.delete, wine_id, with_history=True)
    assert wine_id in stock.wines
    assert len(stock.consumption) == 1


def test_archived_wines_are_not_part_of_the_catalog() -> None:
    """List, summary, duplicate check and search by name never see them."""
    stock, kept, gone = archived_stock()
    twin = {"name": "Gone", "producer": None, "vintage": None, "bottle_size_ml": 750}

    assert [w["id"] for w in stock.wines_with_status(YEAR)] == [kept]
    assert stock.summary(YEAR)["bottles"] == 2
    assert stock.view(YEAR)["wines"][0]["id"] == kept
    assert stock.find_duplicate(twin) is None
    rejected("not_found", stock.find_by_name, "Gone")
    rejected("not_found", stock.get, gone)
    rejected("not_found", stock.adjust, gone, 1, now=LATER)
    rejected("not_found", stock.set_quantity, gone, 1, now=LATER)
    rejected("not_found", stock.save, gone, {"name": "New"}, now=LATER)
    # The same variant can be created again, as a separate wine.
    again = add(stock, name="Gone")
    assert again != gone and gone in stock.archive


def test_the_value_is_copied_at_the_withdrawal() -> None:
    """Later changes of the wine's value do not change the entry (B.8.8)."""
    stock = Inventory()
    wine_id = add(stock, quantity=3, value_cents=1250)
    first = book(stock, wine_id, NOW)
    stock.save(wine_id, {"value_cents": 2000}, now=NOW)
    second = book(stock, wine_id, LATER)
    stock.save(wine_id, {"value_cents": None}, now=NOW)
    third = book(stock, wine_id, LATER)

    values = {e["id"]: e["value_cents"] for e in stock.consumption}
    assert values == {first: 1250, second: 2000, third: None}


def test_the_last_entry_removes_an_archived_wine() -> None:
    """Deleting entries one by one ends with the archived wine gone."""
    stock, kept, gone = archived_stock()
    ids = [e["id"] for e in stock.consumption if e["wine_id"] == gone]

    stock.delete_consumption(ids[0])
    assert gone in stock.archive
    stock.delete_consumption(ids[1])

    assert gone not in stock.archive
    assert [e["wine_id"] for e in stock.consumption] == [kept]
    assert Inventory.from_dict(stock.as_dict()) == stock


def test_the_cap_drops_the_oldest_entry_and_its_archived_wine() -> None:
    """A withdrawal never fails; an archived wine without entries goes (B.8.8)."""
    stock = Inventory()
    old = add(stock, name="Old", quantity=1)
    stock.acquisitions.clear()
    book(stock, old, "2020-01-01T10:00:00+00:00")
    stock.set_quantity(old, 0, now=NOW)
    stock.delete(old)
    live = add(stock, name="Live", quantity=1000)
    stock.consumption.extend(
        entry_of(wine_id=live, at=NOW) for _ in range(MAX_CONSUMPTION - 1)
    )
    assert len(stock.consumption) == MAX_CONSUMPTION and old in stock.archive

    stock.adjust(live, -1, now=LATER)

    assert len(stock.consumption) == MAX_CONSUMPTION
    assert old not in stock.archive
    assert stock.consumption[0]["wine_id"] == live
    assert stock.consumption[-1]["at"] == LATER
    assert Inventory.from_dict(stock.as_dict()) == stock


def test_the_cap_keeps_an_archived_wine_with_other_entries() -> None:
    """Only a wine that lost its last entry goes."""
    stock = Inventory()
    old = add(stock, name="Old", quantity=2)
    book(stock, old, "2020-01-01T10:00:00+00:00")
    book(stock, old, "2021-01-01T10:00:00+00:00")
    stock.set_quantity(old, 0, now=NOW)
    stock.delete(old)
    live = add(stock, name="Live", quantity=1000)
    stock.consumption.extend(
        entry_of(wine_id=live, at=NOW) for _ in range(MAX_CONSUMPTION - 2)
    )

    stock.adjust(live, -1, now=LATER)

    assert old in stock.archive
    assert len([e for e in stock.consumption if e["wine_id"] == old]) == 1


def test_the_log_stays_ordered_by_time() -> None:
    """A booking with an earlier clock still lands in its place, stably."""
    stock = Inventory()
    wine_id = add(stock, quantity=10)
    late = book(stock, wine_id, LATER)
    early = book(stock, wine_id, NOW)
    same = book(stock, wine_id, LATER)

    assert [e["id"] for e in stock.consumption] == [early, late, same]


def test_a_stored_log_in_the_wrong_order_is_sorted() -> None:
    """Loading repairs the order instead of refusing the file."""
    stock = Inventory()
    wine_id = add(stock, quantity=3)
    book(stock, wine_id, LATER)
    book(stock, wine_id, NOW)
    data = stock.as_dict()
    data["consumption"].reverse()
    assert [e["at"] for e in data["consumption"]] == [LATER, NOW]

    assert [e["at"] for e in Inventory.from_dict(data).consumption] == [NOW, LATER]


# --- Time of an entry --------------------------------------------------------------


def test_update_consumption_moves_the_entry() -> None:
    """A new time is stored in UTC and the entry takes its place in the order."""
    stock = Inventory()
    wine_id = add(stock, quantity=5)
    first = book(stock, wine_id, "2026-01-01T10:00:00+00:00")
    second = book(stock, wine_id, "2026-02-01T10:00:00+00:00")
    third = book(stock, wine_id, "2026-03-01T10:00:00+00:00")

    stock.update_consumption(
        third, "gifted", "x", at="2026-01-15T12:00:00+01:00", now=CLOCK
    )

    assert [e["id"] for e in stock.consumption] == [first, third, second]
    moved = stock.consumption[1]
    assert moved["at"] == "2026-01-15T11:00:00+00:00"
    assert (moved["reason"], moved["note"]) == ("gifted", "x")
    assert Inventory.from_dict(stock.as_dict()) == stock


def test_update_consumption_without_at_keeps_the_time() -> None:
    """Unlike the note, a missing time is not cleared (F-38)."""
    stock = Inventory()
    wine_id = add(stock, quantity=2)
    entry_id = book(stock, wine_id, NOW)

    stock.update_consumption(entry_id, "other", None, now=CLOCK)
    stock.update_consumption(entry_id, "drunk", None, at=None, now=CLOCK)

    assert stock.consumption[0]["at"] == NOW


@pytest.mark.parametrize(
    ("at", "key"),
    [
        ("2027-01-15T12:00:01+00:00", "at_in_future"),
        ("2027-01-15T14:00:01+02:00", "at_in_future"),
        ("1899-12-31T23:59:59+00:00", "at_too_old"),
        ("0001-01-01T00:00:00+05:00", "at_too_old"),
        ("2026-01-01T10:00:00", "at_invalid"),
        ("2026-01-01", "at_invalid"),
        ("yesterday", "at_invalid"),
        ("", "at_invalid"),
        (1767225600, "at_invalid"),
        (True, "at_invalid"),
    ],
)
def test_update_consumption_rejects_a_bad_time(at: Any, key: str) -> None:
    """Future, before 1900, no offset or no ISO 8601: nothing changes."""
    stock = Inventory()
    wine_id = add(stock, quantity=2)
    entry_id = book(stock, wine_id, NOW)
    before = stock.copy()

    error = rejected(
        "invalid_input",
        stock.update_consumption,
        entry_id,
        "gifted",
        None,
        at=at,
        now=CLOCK,
    )

    assert error.key == key
    assert error.placeholders["field"] == "at"
    assert stock == before


def test_update_consumption_accepts_the_edges() -> None:
    """Exactly now and exactly 1900 are allowed."""
    stock = Inventory()
    wine_id = add(stock, quantity=2)
    entry_id = book(stock, wine_id, NOW)

    stock.update_consumption(entry_id, "drunk", None, at=CLOCK, now=CLOCK)
    assert stock.consumption[0]["at"] == CLOCK
    stock.update_consumption(
        entry_id, "drunk", None, at="1900-01-01T00:00:00+00:00", now=CLOCK
    )
    assert stock.consumption[0]["at"] == "1900-01-01T00:00:00+00:00"


# --- History view ------------------------------------------------------------------


def history_stock() -> tuple[Inventory, dict[str, str]]:
    """Return a stock with a log over three local years and an archived wine."""
    stock = Inventory()
    ids: dict[str, str] = {}
    red = add(stock, name="Château Rouge", producer="Domaine Été", quantity=20)
    white = add(stock, name="Blanc", quantity=20, value_cents=2000)
    stock.save(red, {"value_cents": 1500}, now=NOW)
    old = add(stock, name="Old Port", quantity=3)
    plan = [
        ("a", red, "2025-06-01T10:00:00+00:00", {"reason": "drunk"}),
        ("b", white, "2026-01-01T10:00:00+00:00", {"reason": "gifted", "note": "Anna"}),
        ("c", old, "2026-03-01T10:00:00+00:00", {"reason": "other"}),
        ("d", red, "2026-12-31T23:30:00+00:00", {"reason": "drunk"}),
        ("e", white, "2027-01-02T10:00:00+00:00", {"reason": "drunk"}),
    ]
    for name, wine_id, at, extra in plan:
        ids[name] = book(stock, wine_id, at, **extra)
    stock.set_quantity(old, 0, now=NOW)
    stock.delete(old)
    ids.update(red=red, white=white, old=old)
    return stock, ids


def names(result: dict[str, Any]) -> list[str]:
    """Return the entry IDs of a history answer."""
    return [e["id"] for e in result["entries"]]


def test_history_lists_newest_first_with_the_wine() -> None:
    """Entries carry a wine block; archived wines are marked."""
    stock, ids = history_stock()

    result = stock.history(BERLIN)

    assert names(result) == [ids[k] for k in "edcba"]
    newest = result["entries"][0]
    assert newest["wine"] == {
        "name": "Blanc",
        "producer": None,
        "vintage": None,
        "vintage_kind": "unknown",
        "wine_type": "unknown",
        "bottle_size_ml": 750,
        "location": None,
        "archived": False,
    }
    assert result["entries"][2]["wine"]["archived"] is True
    assert result["entries"][2]["wine"]["name"] == "Old Port"
    assert result["next"] is None
    assert "wine" not in stock.consumption[0]


def test_history_years_use_the_local_year() -> None:
    """Dec 31 23:30 UTC is January 1 in Berlin."""
    stock, ids = history_stock()

    utc = stock.history(UTC)
    berlin = stock.history(BERLIN)

    assert utc["years"] == [2027, 2026, 2025]
    assert berlin["years"] == [2027, 2026, 2025]
    assert names(stock.history(UTC, year=2026)) == [ids[k] for k in "dcb"]
    assert names(stock.history(BERLIN, year=2026)) == [ids[k] for k in "cb"]
    assert names(stock.history(BERLIN, year=2027)) == [ids[k] for k in "ed"]
    assert names(stock.history(BERLIN, year=2024)) == []


def test_history_years_ignore_the_filters() -> None:
    """The choice of years stays complete while the list is filtered."""
    stock, ids = history_stock()

    result = stock.history(BERLIN, wine_id=ids["red"], reason="drunk")

    assert names(result) == [ids["d"], ids["a"]]
    assert result["years"] == [2027, 2026, 2025]


def test_history_filters_by_reason_and_wine() -> None:
    """Reason and wine combine; an archived wine can be chosen."""
    stock, ids = history_stock()

    assert names(stock.history(UTC, reason="gifted")) == [ids["b"]]
    assert names(stock.history(UTC, wine_id=ids["old"])) == [ids["c"]]
    assert names(stock.history(UTC, wine_id=ids["white"], reason="drunk")) == [ids["e"]]
    rejected("not_found", stock.history, UTC, wine_id=str(uuid.uuid4()))
    rejected("invalid_input", stock.history, UTC, wine_id=5)
    error = rejected("invalid_input", stock.history, UTC, reason="spilled")
    assert error.key == "unknown_value"


def test_history_query_matches_name_producer_and_note() -> None:
    """Every word must occur; accents and case do not matter."""
    stock, ids = history_stock()

    assert names(stock.history(UTC, query="chateau")) == [ids["d"], ids["a"]]
    assert names(stock.history(UTC, query="  ETE domaine ")) == [ids["d"], ids["a"]]
    assert names(stock.history(UTC, query="anna")) == [ids["b"]]
    assert names(stock.history(UTC, query="old port")) == [ids["c"]]
    assert names(stock.history(UTC, query="rouge anna")) == []
    assert len(names(stock.history(UTC, query="   "))) == 5
    assert len(names(stock.history(UTC, query=None))) == 5
    rejected("invalid_input", stock.history, UTC, query="x" * 161)
    rejected("invalid_input", stock.history, UTC, query=5)
    assert stock.history(UTC, query="x" * 160)["entries"] == []


def test_history_pages_with_before() -> None:
    """``next`` is the last returned ID; ``before`` continues after it."""
    stock, ids = history_stock()
    order = [ids[k] for k in "edcba"]

    first = stock.history(UTC, limit=2)
    assert names(first) == order[:2]
    assert first["next"] == order[1]
    second = stock.history(UTC, limit=2, before=first["next"])
    assert names(second) == order[2:4]
    assert second["next"] == order[3]
    third = stock.history(UTC, limit=2, before=second["next"])
    assert names(third) == order[4:]
    assert third["next"] is None
    assert stock.history(UTC, limit=5)["next"] is None
    assert stock.history(UTC, limit=4)["next"] == order[3]


def test_history_before_works_with_filters() -> None:
    """The page starts with the next older entry that matches."""
    stock, ids = history_stock()

    result = stock.history(UTC, reason="drunk", before=ids["d"])

    assert names(result) == [ids["a"]]
    # The entry named by ``before`` need not match the filters itself.
    assert names(stock.history(UTC, reason="gifted", before=ids["e"])) == [ids["b"]]
    error = rejected("not_found", stock.history, UTC, before=str(uuid.uuid4()))
    assert error.key == "consumption_not_found"
    rejected("invalid_input", stock.history, UTC, before=7)


@pytest.mark.parametrize("limit", [0, 501, -1, "5", True, 1.5])
def test_history_limit_is_checked(limit: Any) -> None:
    """The limit is a whole number from 1 to 500."""
    stock, _ = history_stock()

    rejected("invalid_input", stock.history, UTC, limit=limit)
    assert len(stock.history(UTC, limit=500)["entries"]) == 5
    assert len(stock.history(UTC, limit=1)["entries"]) == 1


@pytest.mark.parametrize("year", [1899, 2201, "2026", True, 2026.0])
def test_history_year_is_checked(year: Any) -> None:
    """The year is a whole number."""
    stock, _ = history_stock()

    rejected("invalid_input", stock.history, UTC, year=year)


def test_history_totals_cover_the_whole_filtered_set() -> None:
    """Bottles, value and unvalued bottles, by reason, ignoring the paging."""
    stock, ids = history_stock()
    stock.consumption[0]["count"] = 3
    stock.consumption[0]["value_cents"] = None

    everything = stock.history(UTC, limit=1)["totals"]

    assert everything == {
        "bottles": 7,
        "value_cents": 2000 + 1500 + 2000,
        "unvalued": 3 + 1,
        "by_reason": {
            "drunk": {"bottles": 5, "value_cents": 1500 + 2000},
            "gifted": {"bottles": 1, "value_cents": 2000},
            "other": {"bottles": 1, "value_cents": 0},
        },
    }
    paged = stock.history(UTC, limit=1, before=ids["a"])
    assert paged["entries"] == [] and paged["totals"] == everything
    year = stock.history(UTC, year=2026)["totals"]
    assert (year["bottles"], year["unvalued"]) == (3, 1)


def test_history_of_an_empty_log() -> None:
    """Nothing to show is a valid answer."""
    assert Inventory().history(UTC) == {
        "entries": [],
        "next": None,
        "totals": {
            "bottles": 0,
            "value_cents": 0,
            "unvalued": 0,
            "by_reason": {
                "drunk": {"bottles": 0, "value_cents": 0},
                "gifted": {"bottles": 0, "value_cents": 0},
                "other": {"bottles": 0, "value_cents": 0},
            },
        },
        "years": [],
        "months": [],
        "users": {},
    }


def test_consumption_of_an_archived_wine() -> None:
    """The read by wine accepts archived IDs and still knows only real ones."""
    stock, kept, gone = archived_stock()

    assert [e["wine_id"] for e in stock.consumption_entries(gone)] == [gone, gone]
    rejected("not_found", stock.consumption_entries, str(uuid.uuid4()))


# --- Stored data, export and restore -----------------------------------------------


def test_stored_archive_is_validated() -> None:
    """An invalid archive makes the stored object unreadable."""
    stock, kept, gone = archived_stock()
    good = stock.as_dict()
    archived = good["archive"][0]

    def changed(**changes: Any) -> dict[str, Any]:
        return {**good, **changes}

    bad = {
        "archive_list_required": changed(archive={}),
        "archive_wine_not_empty": changed(archive=[{**archived, "quantity": 1}]),
        "archive_wine_unused": changed(
            archive=[archived, {**archived, "id": str(uuid.uuid4())}]
        ),
        "duplicate_wine_id": changed(archive=[{**archived, "id": kept}]),
        "consumption_wine_unknown": changed(
            consumption=[*good["consumption"], entry_of()]
        ),
        "invalid_wine_id": changed(archive=[{**archived, "id": "1"}]),
        "consumption_fields_missing": changed(
            consumption=[
                {k: v for k, v in good["consumption"][0].items() if k != "value_cents"}
            ]
        ),
        "stored_state_incomplete": {k: v for k, v in good.items() if k != "archive"},
    }
    for key, data in bad.items():
        error = rejected("invalid_input", Inventory.from_dict, data)
        assert error.key == key, key
    unused = rejected("invalid_input", Inventory.from_dict, bad["archive_wine_unused"])
    assert unused.placeholders == {"position": 2}
    assert Inventory.from_dict(good) == stock


def test_entry_value_is_validated() -> None:
    """The value of an entry follows the rules of a wine's value."""
    stock, _, _ = archived_stock()
    data = stock.as_dict()
    for bad in (-1, 10_000_001, "5", 1.5, True):
        data["consumption"][0]["value_cents"] = bad
        rejected("invalid_input", Inventory.from_dict, data)
    data["consumption"][0]["value_cents"] = 10_000_000
    assert Inventory.from_dict(data).consumption[0]["value_cents"] == 10_000_000


def test_export_round_trip_and_older_formats() -> None:
    """The export carries log, archive, values and ratings; formats 1 and 2 none."""
    stock, kept, gone = archived_stock()
    stock.consumption[0]["rating"] = 5
    stock.consumption[0]["reason"] = "gifted"
    stock.consumption[0]["note"] = "for Anna"

    document = json.loads(export_json(stock))

    assert document["format_version"] == 7
    assert list(document) == [
        "format_version",
        "wines",
        "consumption",
        "archive",
        "acquisitions",
        "opened",
    ]
    assert [w["id"] for w in document["archive"]] == [gone]
    assert all("value_cents" in e for e in document["consumption"])
    assert [e["rating"] for e in document["consumption"]] == [5, None, None]
    assert parse_export(json.dumps(document)) == (
        stock.wines,
        stock.consumption,
        stock.archive,
        stock.acquisitions,
        stock.opened,
    )
    format_2 = downgrade(json.loads(export_json(stock)), 2)
    assert parse_export(json.dumps(format_2)) == (stock.wines, [], {}, [], [])
    format_1 = downgrade(json.loads(export_json(stock)), 1)
    assert parse_export(json.dumps(format_1))[1:3] == ([], {})


def test_restore_of_format_3_fills_the_values() -> None:
    """Entries get the wine's current value, like the migration, and no rating."""
    stock, kept, gone = archived_stock()
    stock.wines[kept]["value_cents"] = 900
    stock.wines.update({gone: {**stock.archive.pop(gone), "quantity": 0}})
    document = downgrade(json.loads(export_json(stock)), 3)

    wines, consumption, archive, *_ = parse_export(json.dumps(document))

    assert archive == {}
    assert {e["wine_id"]: e["value_cents"] for e in consumption} == {
        kept: 900,
        gone: 1000,
    }
    assert [e["at"] for e in consumption] == [NOW, LATER, LATER]
    assert [e["rating"] for e in consumption] == [None, None, None]


def _document() -> dict[str, Any]:
    stock, _, _ = archived_stock()
    return json.loads(export_json(stock))


@pytest.mark.parametrize(
    ("mutate", "key"),
    [
        (lambda d: d.pop("archive"), "backup_unknown_format"),
        (lambda d: d.__setitem__("archive", {}), "archive_list_required"),
        (
            lambda d: d["archive"][0].__setitem__("quantity", 2),
            "archive_wine_not_empty",
        ),
        (lambda d: d["archive"].append(dict(d["archive"][0])), "duplicate_wine_id"),
        (
            lambda d: d["archive"][0].__setitem__("id", d["wines"][0]["id"]),
            "duplicate_wine_id",
        ),
        (lambda d: d["consumption"].clear(), "archive_wine_unused"),
        (
            lambda d: d["consumption"][0].__setitem__("wine_id", str(uuid.uuid4())),
            "consumption_wine_unknown",
        ),
        (
            lambda d: d["consumption"][0].pop("value_cents"),
            "consumption_fields_missing",
        ),
        (
            lambda d: d["consumption"][0].pop("rating"),
            "consumption_fields_missing",
        ),
        (
            lambda d: d["consumption"][0].__setitem__("value_cents", -5),
            "invalid_integer",
        ),
        (lambda d: d["consumption"][0].__setitem__("rating", 6), "invalid_integer"),
        (lambda d: d["consumption"][0].__setitem__("reason", "x"), "unknown_value"),
        (
            lambda d: d["consumption"].append(dict(d["consumption"][0])),
            "duplicate_consumption_id",
        ),
        (lambda d: d.__setitem__("consumption", {}), "consumption_list_required"),
        (lambda d: d.pop("consumption"), "backup_unknown_format"),
        (lambda d: d.__setitem__("format_version", 1), "backup_unknown_format"),
        (lambda d: d.__setitem__("format_version", 2), "backup_unknown_format"),
        (lambda d: d.__setitem__("format_version", 3), "backup_unknown_format"),
        (lambda d: d.__setitem__("format_version", 8), "backup_unsupported_version"),
    ],
)
def test_restore_rejects_a_bad_archive(mutate: Any, key: str) -> None:
    """Archive, log and format must agree; the whole file is refused."""
    document = _document()
    mutate(document)

    error = rejected("invalid_input", parse_export, json.dumps(document))

    assert error.key == key


def test_restore_of_older_formats_has_no_archive() -> None:
    """Formats 1 and 2 give an empty log and archive."""
    document = {"format_version": 2, "wines": []}

    assert parse_export(json.dumps(document)) == ({}, [], {}, [], [])
    document["archive"] = []
    rejected("invalid_input", parse_export, json.dumps(document))


# --- WebSocket and repair issue ----------------------------------------------------


async def test_delete_archives_and_with_history_removes(entry, connect) -> None:
    """The result tells which; a wine without entries is never archived."""
    panel = await connect()
    plain = await panel.add(name="Plain", quantity=1)
    used = await panel.add(name="Used", quantity=1)
    purged = await panel.add(name="Purged", quantity=1)
    await panel.ok("adjust", wine_id=used, delta=-1)
    await panel.ok("adjust", wine_id=purged, delta=-1)
    await panel.ok(
        "set_quantity", revision=await panel.revision(), wine_id=plain, quantity=0
    )
    # The bottles of a new wine are an acquisition; take its entry away.
    for item in (await panel.ok("acquisitions", wine_id=plain))["entries"]:
        await panel.ok(
            "acquisition_delete",
            revision=await panel.revision(),
            entry_id=item["id"],
        )

    result = await panel.ok(
        "delete", revision=await panel.revision(), wine_id=plain, with_history=False
    )
    assert result["archived"] is False
    result = await panel.ok("delete", revision=result["revision"], wine_id=used)
    assert result["archived"] is True
    result = await panel.ok(
        "delete", revision=result["revision"], wine_id=purged, with_history=True
    )
    assert result["archived"] is False

    assert (await panel.ok("list"))["wines"] == []
    log = (await panel.ok("consumption"))["entries"]
    assert [e["wine_id"] for e in log] == [used]
    assert [
        e["wine_id"] for e in (await panel.ok("consumption", wine_id=used))["entries"]
    ] == [used]
    await panel.error("not_found", "consumption", wine_id=purged)
    await panel.error("not_found", "adjust", wine_id=used, delta=1)


async def test_delete_with_history_must_be_a_flag(entry, connect, hass_storage) -> None:
    """Anything but a boolean is refused and nothing changes."""
    panel = await connect()
    wine_id = await panel.add(quantity=1)
    await panel.ok("adjust", wine_id=wine_id, delta=-1)
    before = stored(hass_storage)

    for bad in ("true", 1, None):
        error = await panel.error_response(
            "invalid_input",
            "delete",
            revision=await panel.revision(),
            wine_id=wine_id,
            with_history=bad,
        )
        assert error["translation_key"] == "flag_required"

    assert stored(hass_storage) == before


async def test_archived_wine_stays_out_of_the_catalog_everywhere(
    entry, connect, hass: HomeAssistant, hass_storage
) -> None:
    """List, summary, sensors, find by name and the stored file."""
    panel = await connect()
    wine_id = await panel.add(name="Archived", quantity=2)
    await panel.add(name="Stays", quantity=4)
    await panel.ok("adjust", wine_id=wine_id, delta=-2)
    await panel.ok("delete", revision=await panel.revision(), wine_id=wine_id)

    listed = await panel.ok("list")
    assert [w["name"] for w in listed["wines"]] == ["Stays"]
    assert listed["summary"]["bottles"] == 4
    assert hass.states.get("sensor.wine_inventory_bottles").state == "4"
    assert [w["id"] for w in stored(hass_storage)["archive"]] == [wine_id]
    await panel.error(
        "not_found",
        "save",
        revision=await panel.revision(),
        wine_id=wine_id,
        fields={"note": "x"},
    )
    await panel.error(
        "not_found",
        "set_quantity",
        revision=await panel.revision(),
        wine_id=wine_id,
        quantity=1,
    )
    await hass.services.async_call(
        DOMAIN, "adjust", {"name": "Stays", "delta": -1}, blocking=True
    )
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(
            DOMAIN, "adjust", {"name": "Archived", "delta": 1}, blocking=True
        )
    # Creating the same variant again is no duplicate.
    again = await panel.ok("create", wine={"name": "Archived", "quantity": 1})
    assert again["wine_id"] != wine_id


async def test_history_command(entry, connect, hass: HomeAssistant) -> None:
    """Reading needs a signed-in user only; answers follow the contract."""
    panel = await connect()
    wine_id = await panel.add(name="Chateau Test", producer="Domaine", quantity=5)
    first = await panel.ok("adjust", wine_id=wine_id, delta=-1)
    second = await panel.ok(
        "adjust", wine_id=wine_id, delta=-2, reason="gifted", note="Anna"
    )
    local_year = dt_util.now().year

    result = await panel.ok("history")
    assert result["revision"] == second["revision"]
    assert [e["id"] for e in result["entries"]] == [
        second["consumption_id"],
        first["consumption_id"],
    ]
    assert result["entries"][0]["wine"]["name"] == "Chateau Test"
    assert result["next"] is None
    assert result["totals"]["bottles"] == 3
    assert result["totals"]["by_reason"]["gifted"]["bottles"] == 2
    assert result["years"] == [local_year]

    only = await panel.ok("history", reason="gifted", query="anna", limit=1)
    assert [e["id"] for e in only["entries"]] == [second["consumption_id"]]
    page = await panel.ok("history", limit=1)
    assert page["next"] == second["consumption_id"]
    older = await panel.ok("history", limit=1, before=page["next"])
    assert [e["id"] for e in older["entries"]] == [first["consumption_id"]]
    await panel.error("not_found", "history", before=str(uuid.uuid4()))
    await panel.error("invalid_input", "history", limit=0)
    await panel.error("invalid_input", "history", year="2026")

    reader = await connect(await token_for(hass, GROUP_ID_READ_ONLY))
    assert len((await reader.ok("history"))["entries"]) == 2


async def test_consumption_update_changes_the_time(
    entry, connect, hass_storage
) -> None:
    """A new time re-sorts the log, keeps the undo and rejects bad values."""
    panel = await connect()
    wine_id = await panel.add(quantity=5)
    old = await panel.ok("adjust", wine_id=wine_id, delta=-1)
    last = await panel.ok("adjust", wine_id=wine_id, delta=-1)
    revision = last["revision"]
    when = (datetime.now(UTC) - timedelta(days=400)).replace(microsecond=0)

    for at, key in (
        ((datetime.now(UTC) + timedelta(hours=1)).isoformat(), "at_in_future"),
        ("2026-01-01T10:00:00", "at_invalid"),
    ):
        error = await panel.error_response(
            "invalid_input",
            "consumption_update",
            revision=revision,
            entry_id=last["consumption_id"],
            reason="drunk",
            note=None,
            at=at,
        )
        assert error["translation_key"] == key
    assert (await panel.revision()) == revision

    moved = await panel.ok(
        "consumption_update",
        revision=revision,
        entry_id=last["consumption_id"],
        reason="gifted",
        note=None,
        at=when.astimezone(ZoneInfo("Asia/Tokyo")).isoformat(),
    )

    log = stored(hass_storage)["consumption"]
    assert [e["id"] for e in log] == [last["consumption_id"], old["consumption_id"]]
    assert log[0]["at"] == when.isoformat()
    # The own last withdrawal was edited, so its undo moved along.
    undone = await panel.ok("undo", revision=moved["revision"])
    assert undone["quantity"] == 4
    assert [e["id"] for e in stored(hass_storage)["consumption"]] == [
        old["consumption_id"]
    ]


async def test_export_and_restore_round_trip(entry, connect, hass_storage) -> None:
    """The export restores log and archive; an older export without them empties."""
    panel = await connect()
    kept = await panel.add(name="Kept", quantity=4)
    gone = await panel.add(name="Archived", quantity=1)
    await panel.ok("adjust", wine_id=kept, delta=-1, reason="gifted", note="Anna")
    booked = await panel.ok("adjust", wine_id=gone, delta=-1)
    # Without its acquisition, the withdrawal alone keeps the archived wine.
    for item in (await panel.ok("acquisitions", wine_id=gone))["entries"]:
        await panel.ok(
            "acquisition_delete", revision=await panel.revision(), entry_id=item["id"]
        )
    await panel.ok("delete", revision=await panel.revision(), wine_id=gone)
    exported = await panel.ok("export")
    document = json.loads(exported["json"])
    assert document["format_version"] == 7
    assert [w["id"] for w in document["archive"]] == [gone]
    log = (await panel.ok("history"))["entries"]
    assert [e["wine"]["archived"] for e in log] == [True, False]

    # The last entry of an archived wine takes the wine with it.
    await panel.ok(
        "consumption_delete",
        revision=await panel.revision(),
        entry_id=booked["consumption_id"],
    )
    assert stored(hass_storage)["archive"] == []
    await panel.error("not_found", "consumption", wine_id=gone)
    await panel.ok("adjust", wine_id=kept, delta=-2)

    await panel.ok(
        "restore",
        revision=await panel.revision(),
        json=exported["json"],
        confirmed=True,
    )
    assert (await panel.ok("history"))["entries"] == log

    downgrade(document, 2)
    await panel.ok(
        "restore",
        revision=await panel.revision(),
        json=json.dumps(document),
        confirmed=True,
    )
    assert (await panel.ok("consumption"))["entries"] == []
    assert stored(hass_storage)["archive"] == []


def full_log(count: int) -> dict[str, Any]:
    """Return stored data with a wine and ``count`` entries of it."""
    stock = Inventory()
    wine_id = add(stock, quantity=1000)
    entries = [
        entry_of(
            wine_id=wine_id,
            at=(
                datetime(2020, 1, 1, tzinfo=UTC) + timedelta(minutes=number)
            ).isoformat(),
        )
        for number in range(count)
    ]
    return {**stock.as_dict(), "consumption": entries}


def issue(hass: HomeAssistant) -> ir.IssueEntry | None:
    """Return the repair issue of a nearly full log."""
    return ir.async_get(hass).async_get_issue(DOMAIN, "consumption_log_nearly_full")


async def test_repair_issue_while_the_log_is_nearly_full(
    hass: HomeAssistant, hass_storage
) -> None:
    """Raised at start from 18,000 entries, follows every change (B.8.8)."""
    hass_storage["wine_inventory.data"] = {
        "version": 1,
        "minor_version": 7,
        "key": "wine_inventory.data",
        "data": {**full_log(CONSUMPTION_WARN), "archive": []},
    }
    config_entry = MockConfigEntry(domain=DOMAIN, data={})
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    inventory = config_entry.runtime_data

    raised = issue(hass)
    assert raised is not None
    assert raised.severity is ir.IssueSeverity.WARNING
    assert raised.is_fixable is False
    assert raised.translation_placeholders == {
        "count": str(CONSUMPTION_WARN),
        "maximum": str(MAX_CONSUMPTION),
    }

    entries = inventory.consumption()["entries"]
    await inventory.async_consumption_delete(0, entries[0]["id"], user_id="u")
    assert issue(hass) is None

    # Crossing the line with a withdrawal raises it again.
    await inventory.async_adjust(-1, wine_id=entries[0]["wine_id"])
    assert issue(hass) is not None
    assert len(inventory.consumption()["entries"]) == CONSUMPTION_WARN

    # A restore with a short log removes it.
    short = export_json(Inventory.from_dict({**full_log(5), "archive": []}))
    await inventory.async_restore(inventory.view()["revision"], short, confirmed=True)
    assert issue(hass) is None


def test_entry_position_counts_from_the_oldest_and_refuses_unknown_ids() -> None:
    """M-5: the public lookup the history pages with."""
    stock, ids = history_stock()
    first, last = stock.consumption[0]["id"], stock.consumption[-1]["id"]

    assert stock.entry_position(False, first) == 0
    assert stock.entry_position(False, last) == len(stock.consumption) - 1
    assert stock.entry_position(True, stock.acquisitions[0]["id"]) == 0
    for inbound in (False, True):
        error = rejected("not_found", stock.entry_position, inbound, "nope")
        assert error.key
    rejected("not_found", stock.entry_position, True, last)


def test_an_archive_over_its_limit_says_so_in_a_backup_and_in_storage() -> None:
    """N-2: the limit is what both logs can reference, with its own message."""
    from custom_components.wine_inventory.model import MAX_ACQUISITIONS, MAX_ARCHIVE

    assert MAX_ARCHIVE == MAX_CONSUMPTION + MAX_ACQUISITIONS
    document = _document()
    document["archive"] = [{}] * (MAX_ARCHIVE + 1)

    error = rejected("invalid_input", parse_export, json.dumps(document))

    assert error.key == "archive_too_large"
    assert error.placeholders == {"maximum": MAX_ARCHIVE}
    document.pop("format_version")
    error = rejected("invalid_input", Inventory.from_dict, {**document, "revision": 1})
    assert error.key == "archive_too_large"


def test_every_archived_wine_needs_an_entry_so_the_logs_bound_the_archive() -> None:
    """Why deleting needs no cap: a write cannot exceed the archive limit."""
    stock = Inventory()
    wine_id = add(stock, quantity=1)
    stock.adjust(wine_id, -1, now=NOW, entry_id=str(uuid.uuid4()))
    assert stock.delete(wine_id) is True
    used = {entry["wine_id"] for entry in (*stock.consumption, *stock.acquisitions)}
    assert set(stock.archive) <= used
    # An archived wine whose last entry is gone leaves the archive with it.
    stock.consumption.clear()
    stock.acquisitions.clear()
    stock.remove_consumption("none")
    assert stock.archive == {}

"""The history of additions, its CSV export and the statistics (B.8.10)."""

import uuid
from datetime import UTC, date, datetime
from typing import Any

import pytest
from homeassistant.auth.const import GROUP_ID_READ_ONLY
from homeassistant.core import HomeAssistant

from custom_components.wine_inventory.inventory import Inventory

from .test_history import BERLIN, book
from .test_history_h3 import rows
from .test_inventory import NOW, add, rejected
from .test_websocket_api import token_for

CLOCK = datetime(2027, 6, 1, 12, tzinfo=UTC)
TODAY = date(2027, 6, 1)
NAMES = {"anna": "Anna", "ben": "Ben"}


def record(stock: Inventory, wine_id: str, count: int, at: str, **kwargs: Any) -> str:
    """Record an acquisition at a time and return its ID."""
    return stock.add_acquisition(
        wine_id,
        count,
        at=at,
        now=CLOCK.isoformat(),
        entry_id=str(uuid.uuid4()),
        **kwargs,
    )


def additions_stock() -> tuple[Inventory, str, str, dict[str, str]]:
    """Return a stock with five acquisitions over four local months (Berlin)."""
    stock = Inventory()
    riesling = add(stock, name="Riesling", producer="Weingut A", quantity=100)
    merlot = add(stock, name="Merlot", producer="Château B", quantity=100)
    stock.acquisitions.clear()
    ids = {
        # 00:30 on 1 January in Berlin, so a local month later than in UTC.
        "new_year": record(
            stock,
            riesling,
            6,
            "2026-12-31T23:30:00+00:00",
            source_type="bought",
            source="Shop One",
            price_cents=1190,
            booked_by="anna",
        ),
        "unpriced": record(
            stock,
            riesling,
            2,
            "2026-12-15T10:00:00+00:00",
            source_type="bought",
            source="Shop Two",
        ),
        "gift": record(
            stock,
            merlot,
            1,
            "2027-02-10T10:00:00+00:00",
            source_type="gift",
            source="Anna",
            note="birthday",
            booked_by="ben",
        ),
        "other": record(
            stock,
            merlot,
            3,
            "2027-02-11T10:00:00+00:00",
            source_type="other",
            source="inherited",
        ),
        "march": record(
            stock,
            merlot,
            4,
            "2027-03-05T10:00:00+00:00",
            source_type="bought",
            source="shop one",
            price_cents=900,
            booked_by="ben",
        ),
    }
    return stock, riesling, merlot, ids


def inbound(stock: Inventory, **kwargs: Any) -> dict[str, Any]:
    """Return the history of additions in Berlin."""
    return stock.history(BERLIN, direction="in", names=NAMES, **kwargs)


# --- history with direction in ------------------------------


def test_totals_months_and_years() -> None:
    """Bottles per type, the price sum, unpriced bottles, local months and years."""
    stock, *_ = additions_stock()

    page = inbound(stock)

    assert page["totals"] == {
        "bottles": 16,
        "price_cents": 6 * 1190 + 4 * 900,
        "unpriced": 2,
        "by_type": {"bought": 12, "gift": 1, "other": 3},
    }
    assert page["months"] == [
        {
            "month": "2027-03",
            "bottles": 4,
            "by_type": {"bought": 4, "gift": 0, "other": 0},
        },
        {
            "month": "2027-02",
            "bottles": 4,
            "by_type": {"bought": 0, "gift": 1, "other": 3},
        },
        {
            "month": "2027-01",
            "bottles": 6,
            "by_type": {"bought": 6, "gift": 0, "other": 0},
        },
        {
            "month": "2026-12",
            "bottles": 2,
            "by_type": {"bought": 2, "gift": 0, "other": 0},
        },
    ]
    assert page["years"] == [2027, 2026]
    assert page["next"] is None
    assert page["users"] == {"anna": "Anna", "ben": "Ben"}


def test_entries_are_newest_first_with_the_wine() -> None:
    """The entry fields plus the wine block of B.8.8."""
    stock, riesling, merlot, ids = additions_stock()

    page = inbound(stock)

    assert [e["id"] for e in page["entries"]] == [
        ids["march"],
        ids["other"],
        ids["gift"],
        ids["new_year"],
        ids["unpriced"],
    ]
    first = page["entries"][0]
    assert {"source_type", "source", "price_cents", "stock_neutral", "user_id"} <= set(
        first
    )
    assert first["wine"] == {
        "name": "Merlot",
        "producer": "Château B",
        "vintage": None,
        "vintage_kind": "unknown",
        "wine_type": "unknown",
        "bottle_size_ml": 750,
        "location": None,
        "archived": False,
    }
    assert first["stock_neutral"] is True


def test_the_withdrawal_history_is_unchanged() -> None:
    """Without a direction, or with ``out``, the consumption log answers."""
    stock, riesling, _, _ = additions_stock()
    book(stock, riesling, "2027-01-02T10:00:00+00:00")

    plain = stock.history(BERLIN)
    out = stock.history(BERLIN, direction="out")

    assert plain == out
    assert plain["totals"]["bottles"] == 1
    assert set(plain["totals"]["by_reason"]) == {"drunk", "gifted", "other"}
    assert "by_type" not in plain["totals"]


def test_period_wine_user_and_search_filters() -> None:
    """All the filters of the withdrawals work on the acquisitions."""
    stock, riesling, merlot, ids = additions_stock()

    assert inbound(stock, year=2027)["totals"]["bottles"] == 14
    assert inbound(stock, year=2026)["totals"]["bottles"] == 2
    assert (
        inbound(stock, start="2027-01-01", end="2027-02-28")["totals"]["bottles"] == 10
    )
    assert inbound(stock, start="2027-03-01")["totals"]["bottles"] == 4
    assert inbound(stock, wine_id=riesling)["totals"]["bottles"] == 8
    assert inbound(stock, user_id="ben")["totals"]["bottles"] == 5
    # The empty text asks for the entries without a user.
    unknown = inbound(stock, user_id="")
    assert [e["id"] for e in unknown["entries"]] == [ids["other"], ids["unpriced"]]

    def found(**kwargs: Any) -> list[str]:
        return [e["id"] for e in inbound(stock, **kwargs)["entries"]]

    # The search also matches the source, accents and case ignored.
    assert found(query="SHOP one") == [ids["march"], ids["new_year"]]
    assert found(query="inherited") == [ids["other"]]
    assert found(query="birthday") == [ids["gift"]]
    assert found(query="château") == [ids["march"], ids["other"], ids["gift"]]
    assert found(query="anna") == [ids["gift"]]
    assert found(query="shop nothing") == []
    assert found(query="  ") == found()
    rejected("not_found", stock.history, BERLIN, direction="in", wine_id="nope")
    rejected("invalid_input", stock.history, BERLIN, direction="in", year="x")


def test_the_type_filter_leaves_by_type_alone() -> None:
    """Totals follow the filter; ``by_type`` keeps showing every type."""
    stock, *_ = additions_stock()

    page = inbound(stock, source_type="bought")

    assert page["totals"]["bottles"] == 12
    assert page["totals"]["unpriced"] == 2
    assert page["totals"]["by_type"] == {"bought": 12, "gift": 1, "other": 3}
    assert sum(m["bottles"] for m in page["months"]) == 12
    assert inbound(stock, source_type="gift")["totals"]["price_cents"] == 0
    assert inbound(stock, source_type="other")["totals"]["unpriced"] == 0
    assert inbound(stock, source_type="gift", year=2026)["entries"] == []


def test_unpriced_counts_only_bought_bottles() -> None:
    """A gift without a price is not missing a price."""
    stock, *_ = additions_stock()

    page = inbound(stock, source_type="gift")

    assert page["totals"]["unpriced"] == 0
    assert inbound(stock, year=2026)["totals"]["unpriced"] == 2


def test_paging_with_before_and_limit() -> None:
    """Newest first; ``before`` names an acquisition; ``next`` continues."""
    stock, _, _, ids = additions_stock()

    first = inbound(stock, limit=2)
    assert [e["id"] for e in first["entries"]] == [ids["march"], ids["other"]]
    assert first["next"] == ids["other"]
    assert first["totals"]["bottles"] == 16

    second = inbound(stock, limit=2, before=first["next"])
    assert [e["id"] for e in second["entries"]] == [ids["gift"], ids["new_year"]]
    third = inbound(stock, limit=2, before=second["next"])
    assert [e["id"] for e in third["entries"]] == [ids["unpriced"]]
    assert third["next"] is None
    # A filtered page may start after an entry that does not match.
    rest = inbound(stock, before=ids["gift"], source_type="bought")
    assert [e["id"] for e in rest["entries"]] == [ids["new_year"], ids["unpriced"]]

    error = rejected("not_found", stock.history, BERLIN, direction="in", before="x")
    assert error.key == "acquisition_not_found"
    consumed = book(stock, next(iter(stock.wines)), NOW)
    error = rejected(
        "not_found", stock.history, BERLIN, direction="in", before=consumed
    )
    assert error.key == "acquisition_not_found"
    rejected("invalid_input", stock.history, BERLIN, direction="in", limit=501)
    # Withdrawals still reject an acquisition ID.
    error = rejected("not_found", stock.history, BERLIN, before=ids["march"])
    assert error.key == "consumption_not_found"


def test_filters_of_the_other_direction_are_refused() -> None:
    """``reason`` belongs to withdrawals, ``source_type`` to additions."""
    stock, *_ = additions_stock()

    error = rejected(
        "invalid_input", stock.history, BERLIN, direction="in", reason="drunk"
    )
    assert error.key == "filter_wrong_direction"
    assert error.placeholders == {"field": "reason"}
    error = rejected("invalid_input", stock.history, BERLIN, source_type="gift")
    assert (error.key, error.placeholders) == (
        "filter_wrong_direction",
        {"field": "source_type"},
    )
    error = rejected(
        "invalid_input", stock.history, BERLIN, source_type=None, direction="x"
    )
    assert (error.key, error.placeholders) == ("unknown_value", {"field": "direction"})
    for bad in (5, "IN", ""):
        rejected("invalid_input", stock.history, BERLIN, direction=bad)
    error = rejected(
        "invalid_input", stock.history, BERLIN, direction="in", source_type="x"
    )
    assert error.key == "unknown_value"


def test_an_archived_wine_stays_in_the_additions() -> None:
    """The entry names its wine and marks it as archived."""
    stock, riesling, merlot, ids = additions_stock()
    stock.adjust(merlot, -100, now=NOW)
    stock.delete(merlot)

    page = inbound(stock, wine_id=merlot)

    assert {e["wine"]["archived"] for e in page["entries"]} == {True}
    assert len(page["entries"]) == 3
    assert inbound(stock)["totals"]["bottles"] == 16


# --- CSV -------------------------------------------------------------------------


def test_csv_of_the_additions_in_english() -> None:
    """The columns of B.8.10 with the formats of F-60."""
    stock, riesling, merlot, ids = additions_stock()
    stock.acquisitions[0]["note"] = "=SUM(A1)"

    result = stock.history_csv(BERLIN, "en", TODAY, direction="in", names=NAMES)

    assert result["filename"] == "wine-additions-2027-06-01.csv"
    table = rows(result["csv"], ",")
    assert table[0] == [
        "Date",
        "Wine",
        "Producer",
        "Vintage",
        "Wine type",
        "Bottle size (ml)",
        "Count",
        "Type",
        "Source",
        "Price per bottle",
        "Note",
        "Person",
        "Recorded afterwards",
        "No longer in the catalog",
    ]
    assert len(table) == 6
    assert table[1] == [
        "2027-03-05",
        "Merlot",
        "Château B",
        "",
        "Unknown",
        "750",
        "4",
        "Bought",
        "shop one",
        "9.00",
        "",
        "Ben",
        "yes",
        "no",
    ]
    assert table[2][7:9] == ["Other", "inherited"]
    assert table[3][7:12] == ["Gift", "Anna", "", "birthday", "Ben"]
    # The oldest entry is last; its note is guarded against formulas.
    assert table[5][0] == "2026-12-15"
    assert table[5][10] == "'=SUM(A1)"
    assert table[4][0] == "2027-01-01"
    assert result["csv"].startswith("﻿")
    assert "\r\n" in result["csv"]


def test_csv_of_the_additions_in_german_with_filters() -> None:
    """Semicolons, decimal comma, German names, and the filters of the history."""
    stock, riesling, merlot, ids = additions_stock()
    stock.adjust(merlot, -100, now=NOW)
    stock.delete(merlot)

    result = stock.history_csv(
        BERLIN,
        "de",
        TODAY,
        direction="in",
        source_type="bought",
        year=2027,
        names=NAMES,
    )

    table = rows(result["csv"], ";")
    assert table[0][7:9] == ["Art", "Quelle"]
    assert table[0][12:] == ["Nachgetragen", "Nicht mehr im Katalog"]
    assert len(table) == 3
    assert table[1][7:14] == ["Gekauft", "shop one", "9,00", "", "Ben", "ja", "ja"]
    assert table[2][7:14] == ["Gekauft", "Shop One", "11,90", "", "Anna", "ja", "nein"]
    german = stock.history_csv(BERLIN, "de", TODAY, direction="in", query="inherited")
    assert rows(german["csv"], ";")[1][7] == "Anderweitig"


def test_csv_follows_the_filters_and_rejects_the_wrong_ones() -> None:
    """The CSV takes the filters of the history."""
    stock, riesling, *_ = additions_stock()

    table = rows(
        stock.history_csv(BERLIN, "en", TODAY, direction="in", wine_id=riesling)["csv"],
        ",",
    )
    assert len(table) == 3
    error = rejected(
        "invalid_input",
        stock.history_csv,
        BERLIN,
        "en",
        TODAY,
        direction="in",
        reason="drunk",
    )
    assert error.key == "filter_wrong_direction"
    rejected(
        "invalid_input", stock.history_csv, BERLIN, "en", TODAY, source_type="gift"
    )
    withdrawals = stock.history_csv(BERLIN, "en", TODAY)
    assert withdrawals["filename"] == "wine-history-2027-06-01.csv"
    assert rows(withdrawals["csv"], ",")[0][7] == "Reason"


# --- Statistics ----------------------------------------------------------------------


def stats(stock: Inventory, **kwargs: Any) -> dict[str, Any]:
    """Return the statistics in Berlin on the test date."""
    return stock.history_stats(BERLIN, CLOCK, names=NAMES, **kwargs)["additions"]


def test_additions_of_the_statistics() -> None:
    """Totals, the top shops, the givers and the average price."""
    stock, *_ = additions_stock()

    result = stats(stock)

    assert set(result) == {"totals", "top_shops", "givers", "average_price_cents"}
    assert result["totals"] == inbound(stock)["totals"]
    # "Shop One" and "shop one" are one shop, in the spelling used most.
    assert result["top_shops"] == [
        {"name": "Shop One", "bottles": 10},
        {"name": "Shop Two", "bottles": 2},
    ]
    assert result["givers"] == [{"name": "Anna", "bottles": 1}]
    assert result["average_price_cents"] == (6 * 1190 + 4 * 900 + 5) // 10


@pytest.mark.parametrize(
    ("prices", "average"),
    [
        ([100, 101], 101),  # 100.5 rounds half up
        ([100, 100, 101], 100),  # 100.33 rounds down
        ([100, 101, 101], 101),  # 100.67 rounds up, a floor would give 100
        ([0, 1], 1),  # 0.5
        ([0, 0], 0),
    ],
)
def test_the_average_price_is_rounded_to_the_nearest_cent(
    prices: list[int], average: int
) -> None:
    """F-106: whole cents, half up."""
    stock = Inventory()
    wine_id = add(stock, quantity=100)
    stock.acquisitions.clear()
    for price in prices:
        record(
            stock,
            wine_id,
            1,
            "2027-05-01T10:00:00+00:00",
            source_type="bought",
            price_cents=price,
        )

    assert stats(stock)["average_price_cents"] == average


def test_additions_follow_the_period_only() -> None:
    """A year or days narrow it; the other statistics are untouched."""
    stock, riesling, *_ = additions_stock()
    full = stock.history_stats(BERLIN, CLOCK, names=NAMES)

    january = stats(stock, start="2027-01-01", end="2027-01-31")
    assert january["totals"]["bottles"] == 6
    assert january["top_shops"] == [{"name": "Shop One", "bottles": 6}]
    assert january["givers"] == []
    assert january["average_price_cents"] == 1190

    assert stats(stock, year=2026)["average_price_cents"] is None
    assert stats(stock, year=2026)["top_shops"] == [{"name": "Shop Two", "bottles": 2}]
    empty = stats(stock, start="2030-01-01")
    assert empty == {
        "totals": {
            "bottles": 0,
            "price_cents": 0,
            "unpriced": 0,
            "by_type": {"bought": 0, "gift": 0, "other": 0},
        },
        "top_shops": [],
        "givers": [],
        "average_price_cents": None,
    }
    assert full["runway"] == stock.history_stats(BERLIN, CLOCK, year=2027)["runway"]
    assert stats(Inventory())["average_price_cents"] is None


def test_the_top_lists_are_sorted_and_cut_at_five() -> None:
    """Bottles first, then the name; entries without a source do not count."""
    stock = Inventory()
    wine_id = add(stock, quantity=500)
    stock.acquisitions.clear()
    for number, name in enumerate(["b", "a", "c", "d", "e", "f", "g"], start=1):
        record(
            stock,
            wine_id,
            number % 3 + 1,
            f"2027-01-{number:02d}T10:00:00+00:00",
            source_type="bought",
            source=name,
        )
    record(stock, wine_id, 50, "2027-02-01T10:00:00+00:00", source_type="bought")
    record(stock, wine_id, 9, "2027-02-02T10:00:00+00:00", source_type="gift")

    result = stats(stock)

    assert [item["name"] for item in result["top_shops"]] == ["a", "e", "b", "d", "g"]
    assert result["givers"] == []
    assert result["totals"]["bottles"] == sum(e["count"] for e in stock.acquisitions)


# --- Server --------------------------------------------------------------------------


async def test_history_commands_with_a_direction(
    hass: HomeAssistant, entry, connect
) -> None:
    """history, history_csv and history_stats through the WebSocket API."""
    panel = await connect()
    wine_id = await panel.add(name="Server", quantity=3)
    await panel.ok(
        "adjust",
        wine_id=wine_id,
        delta=2,
        source_type="bought",
        source="Weinhandel",
        price_cents=1000,
    )
    await panel.ok("adjust", wine_id=wine_id, delta=-1)

    added = await panel.ok("history", direction="in")
    assert added["totals"]["bottles"] == 5
    assert added["totals"]["price_cents"] == 2000
    assert added["totals"]["unpriced"] == 3
    assert added["totals"]["by_type"] == {"bought": 5, "gift": 0, "other": 0}
    assert [e["count"] for e in added["entries"]] == [2, 3]
    assert len(added["users"]) == 1
    assert added["entries"][0]["wine"]["name"] == "Server"
    withdrawn = await panel.ok("history")
    assert withdrawn["totals"]["bottles"] == 1
    assert (await panel.ok("history", direction="out"))["entries"] == withdrawn[
        "entries"
    ]

    filtered = await panel.ok("history", direction="in", source_type="gift")
    assert filtered["entries"] == []
    assert filtered["totals"]["by_type"]["bought"] == 5

    error = await panel.error_response(
        "invalid_input", "history", direction="in", reason="drunk"
    )
    assert error["translation_key"] == "filter_wrong_direction"
    error = await panel.error_response("invalid_input", "history", direction="up")
    assert error["translation_key"] == "unknown_value"
    error = await panel.error_response(
        "not_found", "history", direction="in", before="nope"
    )
    assert error["translation_key"] == "acquisition_not_found"

    csv = await panel.ok("history_csv", direction="in", language="de")
    assert csv["filename"].startswith("wine-additions-")
    assert rows(csv["csv"], ";")[1][7:10] == ["Gekauft", "Weinhandel", "10,00"]
    other = await panel.ok("history_csv", direction="in", source_type="gift")
    assert len(rows(other["csv"], ",")) == 1
    await panel.error("invalid_input", "history_csv", direction="in", reason="drunk")

    result = await panel.ok("history_stats")
    assert result["additions"]["totals"]["bottles"] == 5
    assert result["additions"]["top_shops"] == [{"name": "Weinhandel", "bottles": 2}]
    assert result["additions"]["average_price_cents"] == 1000
    assert result["runway"]["bottles"] == 4

    reader = await connect(await token_for(hass, GROUP_ID_READ_ONLY))
    assert (await reader.ok("history", direction="in"))["totals"]["bottles"] == 5
    assert (await reader.ok("history_csv", direction="in"))["filename"]
    assert (await reader.ok("history_stats"))["additions"]


@pytest.mark.parametrize("direction", ["in", "out"])
async def test_history_of_a_period_by_direction(entry, connect, direction: str) -> None:
    """The period and the person filters are shared by both directions."""
    panel = await connect()
    wine_id = await panel.add(quantity=3)
    await panel.ok("adjust", wine_id=wine_id, delta=-1)

    nothing = await panel.ok("history", direction=direction, start="2999-01-01")
    everything = await panel.ok("history", direction=direction, start="2000-01-01")

    assert nothing["entries"] == []
    assert len(everything["entries"]) == 1
    error = await panel.error_response(
        "invalid_input", "history", direction=direction, year=2027, start="2027-01-01"
    )
    assert error["translation_key"] == "period_conflict"

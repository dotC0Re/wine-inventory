"""The period of history, CSV export and statistics (B.8.9 revision)."""

from datetime import UTC, datetime
from typing import Any

import pytest
from homeassistant.auth.const import GROUP_ID_READ_ONLY
from homeassistant.core import HomeAssistant

from custom_components.wine_inventory.inventory import Inventory

from .test_history import BERLIN, book
from .test_history_h3 import TODAY, rows
from .test_inventory import add, rejected
from .test_websocket_api import token_for

CLOCK = datetime(2027, 6, 1, 12, tzinfo=UTC)
# Local time in Berlin: 1 January 00:30, 1 March 00:30 and 31 March 23:30.
TIMES = {
    "old": "2026-12-31T22:30:00+00:00",
    "new_year": "2026-12-31T23:30:00+00:00",
    "march_first": "2027-02-28T23:30:00+00:00",
    "march_last": "2027-03-31T21:30:00+00:00",
}


def log() -> tuple[Inventory, dict[str, str]]:
    """Return one entry at each of the times; the last one is a gift."""
    stock = Inventory()
    wine_id = add(
        stock, quantity=10, value_cents=100, drink_from=2020, drink_until=2030
    )
    ids = {}
    for name, at in TIMES.items():
        reason = "gifted" if name == "march_last" else "drunk"
        ids[name] = book(stock, wine_id, at, reason=reason)
    return stock, ids


def found(stock: Inventory, ids: dict[str, str], **period: Any) -> list[str]:
    """Return the names of the entries of a period, oldest first."""
    names = {entry_id: name for name, entry_id in ids.items()}
    entries = stock.history(BERLIN, **period)["entries"]
    return [names[entry["id"]] for entry in reversed(entries)]


@pytest.mark.parametrize(
    ("period", "expected"),
    [
        ({}, ["old", "new_year", "march_first", "march_last"]),
        ({"start": None, "end": None}, list(TIMES)),
        # 23:30 UTC on 31 December is 1 January in Berlin.
        ({"start": "2027-01-01"}, ["new_year", "march_first", "march_last"]),
        ({"end": "2026-12-31"}, ["old"]),
        ({"start": "2027-01-01", "end": "2027-01-01"}, ["new_year"]),
        ({"start": "2027-03-01", "end": "2027-03-31"}, ["march_first", "march_last"]),
        ({"end": "2027-02-28"}, ["old", "new_year"]),
        ({"start": "2027-04-01"}, []),
        ({"start": "0001-01-01", "end": "9999-12-31"}, list(TIMES)),
        ({"year": 2027}, ["new_year", "march_first", "march_last"]),
    ],
)
def test_the_days_are_local_and_inclusive(
    period: dict[str, Any], expected: list[str]
) -> None:
    """Both ends belong to the period; either may be open."""
    stock, ids = log()

    assert found(stock, ids, **period) == expected


def test_the_zone_decides_the_day() -> None:
    """In UTC the entry of 23:30 still belongs to the old year."""
    stock, _ = log()

    result = stock.history(UTC, start="2027-01-01", end="2027-02-28")

    assert result["totals"]["bottles"] == 1
    assert [month["month"] for month in result["months"]] == ["2027-02"]


def test_totals_months_and_pages_follow_the_period() -> None:
    """Everything but ``years`` is that of the period."""
    stock, ids = log()
    period = {"start": "2027-01-01", "end": "2027-03-31"}

    result = stock.history(BERLIN, limit=1, reason="drunk", **period)
    older = stock.history(
        BERLIN, limit=1, reason="drunk", before=result["next"], **period
    )

    assert result["totals"]["bottles"] == 2
    assert result["totals"]["by_reason"]["gifted"]["bottles"] == 1
    assert [month["month"] for month in result["months"]] == ["2027-03", "2027-01"]
    assert result["years"] == [2027, 2026]
    assert [entry["id"] for entry in older["entries"]] == [ids["new_year"]]
    assert older["next"] is None


def test_csv_takes_the_period() -> None:
    """The file holds the entries of the period."""
    stock, _ = log()

    result = stock.history_csv(
        BERLIN, "en", TODAY, start="2027-01-01", end="2027-03-01"
    )

    assert [row[0] for row in rows(result["csv"], ",")[1:]] == [
        "2027-03-01",
        "2027-01-01",
    ]


def test_statistics_of_a_period() -> None:
    """The days come back as sent, with the months of the period."""
    stock, _ = log()
    period = {"start": "2027-01-01", "end": "2027-03-31"}

    result = stock.history_stats(BERLIN, CLOCK, **period)

    assert "year" not in result
    assert (result["start"], result["end"]) == ("2027-01-01", "2027-03-31")
    assert result["totals"] == stock.history(BERLIN, **period)["totals"]
    assert result["months"] == stock.history(BERLIN, **period)["months"]
    assert result["months"] == [
        {
            "month": "2027-03",
            "bottles": 2,
            "by_reason": {"drunk": 1, "gifted": 1, "other": 0},
        },
        {
            "month": "2027-01",
            "bottles": 1,
            "by_reason": {"drunk": 1, "gifted": 0, "other": 0},
        },
    ]
    assert result["by_type"] == [{"wine_type": "unknown", "bottles": 2}]

    open_end = stock.history_stats(BERLIN, CLOCK, start="2027-03-01")
    assert (open_end["start"], open_end["end"]) == ("2027-03-01", None)
    assert open_end["totals"]["bottles"] == 2
    open_start = stock.history_stats(BERLIN, CLOCK, end="2026-12-31")
    assert (open_start["start"], open_start["end"]) == (None, "2026-12-31")
    assert open_start["totals"]["bottles"] == 1
    # The runway does not depend on the period.
    assert open_start["runway"] == result["runway"]
    assert result["runway"]["consumed_365"] == 4


def test_statistics_of_an_empty_period() -> None:
    """No entries: no months."""
    stock, _ = log()

    result = stock.history_stats(BERLIN, CLOCK, start="2028-01-01")

    assert result["months"] == []
    assert result["totals"]["bottles"] == 0


def calls(stock: Inventory) -> list[Any]:
    """Return the three readers of a period."""
    return [
        lambda **period: stock.history(BERLIN, **period),
        lambda **period: stock.history_csv(BERLIN, "en", TODAY, **period),
        lambda **period: stock.history_stats(BERLIN, CLOCK, **period),
    ]


@pytest.mark.parametrize(
    "period",
    [
        {"year": 2027, "start": "2027-01-01"},
        {"year": 2027, "end": "2027-01-01"},
        {"year": 2027, "start": "2027-01-01", "end": "2027-12-31"},
        {"year": "x", "start": "bad"},
        {"year": 2027, "start": ""},
    ],
)
def test_a_year_and_days_conflict(period: dict[str, Any]) -> None:
    """The conflict is reported before the values are looked at."""
    stock, _ = log()

    for call in calls(stock):
        error = rejected("invalid_input", call, **period)
        assert error.key == "period_conflict"
        assert error.placeholders is None


@pytest.mark.parametrize("name", ["start", "end"])
@pytest.mark.parametrize(
    "day",
    [
        "",
        "2027-1-1",
        "20270101",
        "2027-W01-1",
        "2027-02-29",
        "2027-13-01",
        "0000-01-01",
        "2027-01-01T00:00:00",
        " 2027-01-01",
        "2027-01-01\n",
        "01.01.2027",
        "２０２７-01-01",
        2027,
        ["2027-01-01"],
    ],
)
def test_a_malformed_day_is_refused(name: str, day: Any) -> None:
    """Only a real calendar day written as YYYY-MM-DD."""
    stock, _ = log()

    for call in calls(stock):
        error = rejected("invalid_input", call, **{name: day})
        assert error.key == "period_invalid"
        assert error.placeholders == {"field": name}


def test_the_end_must_not_be_before_the_start() -> None:
    """The error names the end; of two bad days the start."""
    stock, _ = log()

    for call in calls(stock):
        error = rejected("invalid_input", call, start="2027-01-02", end="2027-01-01")
        assert (error.key, error.placeholders) == ("period_invalid", {"field": "end"})
        error = rejected("invalid_input", call, start="x", end="y")
        assert error.placeholders == {"field": "start"}


async def test_the_period_over_the_websocket(
    hass: HomeAssistant, entry, connect, freezer
) -> None:
    """All three commands, in Home Assistant's time zone, also read-only."""
    await hass.config.async_set_time_zone("Europe/Berlin")
    panel = await connect()
    reader = await connect(await token_for(hass, GROUP_ID_READ_ONLY))
    wine_id = await panel.add(quantity=3)
    freezer.move_to("2026-12-31T23:30:00+00:00")
    await panel.ok("adjust", wine_id=wine_id, delta=-1)
    day = {"start": "2027-01-01", "end": "2027-01-01"}
    before = {"end": "2026-12-31"}

    assert len((await reader.ok("history", **day))["entries"]) == 1
    assert (await reader.ok("history", **before))["entries"] == []
    assert len(rows((await reader.ok("history_csv", **day))["csv"], ",")) == 2
    assert len(rows((await reader.ok("history_csv", **before))["csv"], ",")) == 1
    stats = await reader.ok("history_stats", **day)
    assert (stats["start"], stats["end"]) == ("2027-01-01", "2027-01-01")
    assert [month["month"] for month in stats["months"]] == ["2027-01"]
    assert (await reader.ok("history_stats", **before))["months"] == []

    for command in ("history", "history_csv", "history_stats"):
        error = await panel.error_response(
            "invalid_input", command, year=2027, start="2027-01-01"
        )
        assert error["translation_key"] == "period_conflict"
        error = await panel.error_response("invalid_input", command, end="soon")
        assert error["translation_key"] == "period_invalid"
        assert error["translation_placeholders"] == {"field": "end"}

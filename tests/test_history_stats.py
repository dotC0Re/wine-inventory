"""Who took a bottle, and the statistics of the history (B.8.9, E-15)."""

import uuid
from datetime import UTC, datetime
from typing import Any

import pytest
from homeassistant.auth.const import GROUP_ID_READ_ONLY, GROUP_ID_USER
from homeassistant.core import Context, HomeAssistant
from pytest_homeassistant_custom_component.common import (
    CLIENT_ID,
    MockConfigEntry,
    MockUser,
)

from custom_components.wine_inventory.inventory import Inventory

from .test_action_and_sensors import act
from .test_history import BERLIN, book
from .test_history_h3 import TODAY, rows
from .test_inventory import NOW, add, rejected
from .test_websocket_api import stored

CLOCK = datetime(2027, 6, 1, 12, tzinfo=UTC)
NAMES = {"anna": "Anna", "ben": "Ben", "gone": None}


async def person(hass: HomeAssistant, name: str, group_id: str) -> tuple[str, str]:
    """Create a named user and return the ID and an access token."""
    group = await hass.auth.async_get_group(group_id)
    user = MockUser(name=name, groups=[group]).add_to_hass(hass)
    refresh_token = await hass.auth.async_create_refresh_token(user, CLIENT_ID)
    return user.id, hass.auth.async_create_access_token(refresh_token)


def stats(stock: Inventory, **kwargs: Any) -> dict[str, Any]:
    """Return the statistics in Berlin on the test date."""
    return stock.history_stats(BERLIN, CLOCK, names=NAMES, **kwargs)


# --- Who took it -----------------------------------------------------------------


def test_only_a_withdrawal_keeps_the_user() -> None:
    """The user is part of the entry and survives every change of it."""
    stock = Inventory()
    wine_id = add(stock, quantity=5)
    entry_id = book(stock, wine_id, NOW, booked_by="anna")
    book(stock, wine_id, NOW)
    stock.adjust(wine_id, 1, now=NOW, booked_by="anna")

    stock.update_consumption(entry_id, "gifted", "x", rating=3)

    assert [entry["user_id"] for entry in stock.consumption] == ["anna", None]
    assert Inventory.from_dict(stock.as_dict()) == stock


def users_stock() -> tuple[Inventory, dict[str, str]]:
    """Return a log of three people and one booking without a user."""
    stock = Inventory()
    wine_id = add(stock, name="=Red", quantity=20)
    ids = {
        who: book(stock, wine_id, f"2027-05-0{day}T10:00:00+00:00", booked_by=who)
        for day, who in enumerate(("anna", "ben", "gone"), 1)
    }
    ids["unknown"] = book(stock, wine_id, "2027-05-04T10:00:00+00:00")
    return stock, ids


def test_history_names_the_users_of_the_returned_entries() -> None:
    """A removed user has no name; unknown entries are not listed."""
    stock, ids = users_stock()

    everything = stock.history(BERLIN, names=NAMES)
    page = stock.history(BERLIN, limit=2, names=NAMES)

    assert everything["users"] == {"anna": "Anna", "ben": "Ben", "gone": None}
    assert [e["user_id"] for e in everything["entries"]] == [
        None,
        "gone",
        "ben",
        "anna",
    ]
    assert page["users"] == {"gone": None}
    assert stock.history(BERLIN)["users"]["anna"] is None


def test_history_filters_by_user() -> None:
    """An ID, or the empty text for bookings without a user."""
    stock, ids = users_stock()

    def found(user_id: Any) -> list[str]:
        result = stock.history(BERLIN, user_id=user_id, names=NAMES)
        return [entry["id"] for entry in result["entries"]]

    assert found("anna") == [ids["anna"]]
    assert found("") == [ids["unknown"]]
    assert found("nobody") == []
    assert len(found(None)) == 4
    only = stock.history(BERLIN, user_id="ben", names=NAMES)
    assert only["totals"]["bottles"] == 1
    assert only["totals"]["by_reason"]["drunk"]["bottles"] == 1
    assert only["months"][0]["bottles"] == 1
    assert only["years"] == [2027]
    for bad, key in ((7, "text_required"), ("x" * 65, "text_too_long")):
        error = rejected("invalid_input", stock.history, BERLIN, user_id=bad)
        assert error.key == key


@pytest.mark.parametrize(("language", "delimiter"), [("en", ","), ("de", ";")])
def test_csv_has_the_person_after_the_reason(language: str, delimiter: str) -> None:
    """The name; empty for unknown and removed users; guarded like any text."""
    stock, _ = users_stock()
    names = {**NAMES, "ben": "=Ben"}

    result = stock.history_csv(BERLIN, language, TODAY, names=names)
    table = rows(result["csv"], delimiter)

    assert table[0][8] == "Person"
    assert table[0][7] == ("Reason" if language == "en" else "Grund")
    assert [row[8] for row in table[1:]] == ["", "", "'=Ben", "Anna"]
    only = stock.history_csv(BERLIN, language, TODAY, user_id="anna", names=names)
    assert [row[8] for row in rows(only["csv"], delimiter)[1:]] == ["Anna"]


async def test_user_of_websocket_and_action(
    hass: HomeAssistant, entry: MockConfigEntry, connect, hass_storage
) -> None:
    """The connection's user, the context's user, or nobody."""
    anna, anna_token = await person(hass, "Anna", GROUP_ID_USER)
    ben, _ = await person(hass, "Ben", GROUP_ID_USER)
    panel = await connect(anna_token)
    wine_id = await panel.add(name="Red", quantity=9)

    await panel.ok("adjust", wine_id=wine_id, delta=-1)
    await act(hass, context=Context(user_id=ben), wine_id=wine_id, delta=-1)
    await act(hass, wine_id=wine_id, delta=-1)

    log = stored(hass_storage)["consumption"]
    assert [e["user_id"] for e in log] == [anna, ben, None]

    result = await panel.ok("history")
    assert [e["user_id"] for e in result["entries"]] == [None, ben, anna]
    assert result["users"] == {anna: "Anna", ben: "Ben"}
    unknown = (await panel.ok("history", user_id=""))["entries"]
    assert [e["user_id"] for e in unknown] == [None]
    mine = await panel.ok("history", user_id=anna)
    assert mine["users"] == {anna: "Anna"}
    csv = await panel.ok("history_csv", user_id=ben)
    assert [row[8] for row in rows(csv["csv"], ",")[1:]] == ["Ben"]

    # Changing an entry never changes who took the bottle.
    other = await connect()
    await other.ok(
        "consumption_update",
        revision=await other.revision(),
        entry_id=log[0]["id"],
        reason="gifted",
        note=None,
    )
    assert stored(hass_storage)["consumption"][0]["user_id"] == anna
    response = await other.send(
        "consumption_update",
        revision=await other.revision(),
        entry_id=log[0]["id"],
        reason="gifted",
        note=None,
        user_id=ben,
    )
    assert not response["success"]

    # A removed user keeps the ID and loses the name.
    await hass.auth.async_remove_user(await hass.auth.async_get_user(ben))
    result = await panel.ok("history")
    assert result["users"] == {anna: "Anna", ben: None}


# --- Statistics ------------------------------------------------------------------


def cellar() -> tuple[Inventory, dict[str, str]]:
    """Return a log over two years with several wines, reasons and ratings."""
    stock = Inventory()
    wines = {
        "mosel": add(
            stock,
            name="Riesling",
            producer="Weingut A",
            wine_type="white",
            region="Mosel",
            grape="Riesling",
            value_cents=1000,
            quantity=10,
        ),
        "blend": add(
            stock,
            name="Cuvée",
            producer="Château B",
            wine_type="red",
            region="Bordeaux",
            grape="Merlot, Cabernet Franc , , merlot",
            value_cents=2500,
            quantity=10,
        ),
        "plain": add(stock, name="House", wine_type="red", quantity=10),
    }

    def take(name: str, at: str, count: int, **kwargs: Any) -> str:
        entry_id = str(uuid.uuid4())
        rating = kwargs.pop("rating", None)
        reason = kwargs.get("reason", "drunk")
        stock.adjust(wines[name], -count, now=at, entry_id=entry_id, **kwargs)
        if rating is not None:
            stock.update_consumption(entry_id, reason, None, rating=rating)
        return entry_id

    # 23:30 UTC on New Year's Eve is already 2027 in Berlin.
    take("mosel", "2026-12-31T23:30:00+00:00", 2, rating=5, booked_by="anna")
    take("blend", "2027-02-01T18:00:00+00:00", 3, rating=4, booked_by="ben")
    take("plain", "2027-03-01T18:00:00+00:00", 1, booked_by="anna")
    take("blend", "2027-04-01T18:00:00+00:00", 1, rating=5, reason="gifted")
    take("mosel", "2026-05-01T18:00:00+00:00", 1, rating=1, booked_by="gone")
    return stock, wines


def test_statistics_of_a_year() -> None:
    """The lists count drunk bottles of the local year; grapes are split."""
    stock, wines = cellar()

    result = stats(stock, year=2027)

    assert set(result) == {
        "start",
        "end",
        "totals",
        "months",
        "by_type",
        "top_regions",
        "top_grapes",
        "top_producers",
        "best_rated",
        "average_value_cents",
        "by_user",
        "users",
        "runway",
        "additions",
    }
    assert (result["start"], result["end"]) == (None, None)
    assert result["months"] == stock.history(BERLIN, year=2027)["months"]
    assert result["totals"] == stock.history(BERLIN, year=2027)["totals"]
    assert result["totals"]["bottles"] == 7
    assert result["by_type"] == [
        {"wine_type": "red", "bottles": 4},
        {"wine_type": "white", "bottles": 2},
    ]
    assert result["top_regions"] == [
        {"name": "Bordeaux", "bottles": 3},
        {"name": "Mosel", "bottles": 2},
    ]
    assert result["top_grapes"] == [
        {"name": "Cabernet Franc", "bottles": 3},
        {"name": "merlot", "bottles": 3},
        {"name": "Riesling", "bottles": 2},
    ]
    assert result["top_producers"] == [
        {"name": "Château B", "bottles": 3},
        {"name": "Weingut A", "bottles": 2},
    ]
    # The higher average first.
    assert [
        (item["wine_id"], item["average"], item["ratings"])
        for item in result["best_rated"]
    ] == [(wines["mosel"], 5.0, 1), (wines["blend"], 4.5, 2)]
    assert result["best_rated"][0]["wine"] == {
        "name": "Riesling",
        "producer": "Weingut A",
        "vintage": None,
        "vintage_kind": "unknown",
        "wine_type": "white",
        "bottle_size_ml": 750,
        "location": None,
        "archived": False,
    }
    # (2 * 1000 + 3 * 2500) / 5; the house wine has no value.
    assert result["average_value_cents"] == 1900
    assert result["by_user"] == [
        {"user_id": "anna", "bottles": 3},
        {"user_id": "ben", "bottles": 3},
        {"user_id": None, "bottles": 1},
    ]
    assert result["users"] == {"anna": "Anna", "ben": "Ben"}


def test_statistics_follow_the_local_year() -> None:
    """The New Year's Eve entry belongs to 2027 in Berlin and 2026 in UTC."""
    stock, _ = cellar()

    assert stats(stock, year=2026)["totals"]["bottles"] == 1
    assert stats(stock, year=2027)["totals"]["bottles"] == 7
    in_utc = stock.history_stats(UTC, CLOCK, year=2026)
    assert in_utc["totals"]["bottles"] == 3
    assert (stats(stock)["start"], stats(stock)["end"]) == (None, None)
    assert stats(stock)["totals"]["bottles"] == 8
    assert stats(stock)["users"] == {"anna": "Anna", "ben": "Ben", "gone": None}
    assert [item["average"] for item in stats(stock)["best_rated"]] == [4.5, 3.0]


def test_statistics_of_nothing() -> None:
    """An empty stock and a year without entries give empty lists."""
    stock, _ = cellar()
    empty = {
        "bottles": 0,
        "value_cents": 0,
        "unvalued": 0,
        "by_reason": {
            reason: {"bottles": 0, "value_cents": 0}
            for reason in ("drunk", "gifted", "other")
        },
    }
    for result in (stats(stock, year=1999), stats(Inventory())):
        assert result["totals"] == empty
        for key in (
            "by_type",
            "top_regions",
            "top_grapes",
            "top_producers",
            "best_rated",
            "by_user",
        ):
            assert result[key] == [], key
        assert result["users"] == {}
        assert result["average_value_cents"] is None
    assert stats(Inventory())["runway"] == {
        "bottles": 0,
        "consumed_365": 0,
        "years": None,
    }


@pytest.mark.parametrize("year", ["2027", 1899, 2201, True, 2027.0])
def test_statistics_reject_a_bad_year(year: Any) -> None:
    """The year is checked like the one of the history."""
    error = rejected("invalid_input", Inventory().history_stats, UTC, CLOCK, year=year)

    assert error.placeholders["field"] == "year"


def test_statistics_lists_are_short_and_ties_alphabetical() -> None:
    """Five lines at most; equal counts are ordered by name, accents ignored."""
    stock = Inventory()
    for name in ("Zeta", "Ätna", "beta", "Gamma", "Delta", "Epsilon"):
        wine_id = add(
            stock,
            name=name,
            producer=name,
            region=name,
            grape=name,
            quantity=2,
        )
        entry_id = book(stock, wine_id, NOW)
        stock.update_consumption(entry_id, "drunk", None, rating=3)
    twice = add(stock, name="Twice", region="mosel", producer="P", quantity=3)
    book(stock, twice, NOW)
    book(stock, twice, NOW)

    result = stats(stock)

    expected = ["Ätna", "beta", "Delta", "Epsilon", "Gamma"]
    assert [row["name"] for row in result["top_regions"]] == ["mosel", *expected[:4]]
    assert [row["name"] for row in result["top_grapes"]] == expected
    assert [item["wine"]["name"] for item in result["best_rated"]] == expected


def test_spellings_of_a_name_share_a_line() -> None:
    """Case and spaces do not split a region; the most used spelling shows."""
    stock = Inventory()
    one = add(stock, name="a", region="mosel", quantity=1)
    two = add(stock, name="b", region="Mosel", quantity=3)
    book(stock, one, NOW)
    for _ in range(3):
        book(stock, two, NOW)

    assert stats(stock)["top_regions"] == [{"name": "Mosel", "bottles": 4}]


@pytest.mark.parametrize(
    ("ratings", "average"), [((5, 5, 4), 4.7), ((4, 4, 4, 5), 4.3)]
)
def test_the_average_has_one_decimal(ratings: tuple[int, ...], average: float) -> None:
    """Every rated entry counts once; half a tenth is rounded up."""
    stock = Inventory()
    wine_id = add(stock, quantity=20)
    for rating in ratings:
        entry_id = str(uuid.uuid4())
        stock.adjust(wine_id, -2, now=NOW, entry_id=entry_id)
        stock.update_consumption(entry_id, "drunk", None, rating=rating)

    best = stats(stock)["best_rated"][0]

    assert (best["average"], best["ratings"]) == (average, len(ratings))


def test_best_rated_prefers_more_ratings_at_the_same_average() -> None:
    """Same average: the wine rated more often comes first."""
    stock = Inventory()
    once = add(stock, name="A once", quantity=1)
    often = add(stock, name="Z often", quantity=2)
    for wine_id in (once, often, often):
        entry_id = book(stock, wine_id, NOW)
        stock.update_consumption(entry_id, "other", None, rating=4)

    assert [item["wine_id"] for item in stats(stock)["best_rated"]] == [often, once]


def test_statistics_include_archived_wines() -> None:
    """A wine removed from the catalog still counts."""
    stock = Inventory()
    wine_id = add(stock, name="Gone", wine_type="rose", quantity=1)
    entry_id = book(stock, wine_id, NOW)
    stock.update_consumption(entry_id, "drunk", None, rating=4)
    stock.delete(wine_id)

    result = stats(stock)

    assert result["by_type"] == [{"wine_type": "rose", "bottles": 1}]
    assert result["best_rated"][0]["wine"]["archived"] is True


def test_runway() -> None:
    """Stock now divided by the bottles of the last 365 days, all reasons."""
    stock = Inventory()
    wine_id = add(stock, quantity=30)
    # Exactly 365 days before is no longer part of the last 365 days.
    book(stock, wine_id, "2026-06-01T12:00:00+00:00")
    assert stats(stock)["runway"] == {
        "bottles": 29,
        "consumed_365": 0,
        "years": None,
    }
    stock.adjust(wine_id, -3, now="2026-06-01T12:00:01+00:00")
    stock.adjust(wine_id, -4, now="2027-05-01T12:00:00+00:00", reason="gifted")

    expected = {"bottles": 22, "consumed_365": 7, "years": 3.1}
    assert stats(stock)["runway"] == expected
    # The runway does not depend on the chosen year.
    assert stats(stock, year=1999)["runway"] == expected


async def test_history_stats_command(
    hass: HomeAssistant, entry: MockConfigEntry, connect
) -> None:
    """Read-only users may read; the answer carries revision and names."""
    anna, anna_token = await person(hass, "Anna", GROUP_ID_USER)
    _, reader_token = await person(hass, "Reader", GROUP_ID_READ_ONLY)
    panel = await connect(anna_token)
    wine_id = await panel.add(name="Red", wine_type="red", value_cents=500, quantity=4)
    booked = await panel.ok("adjust", wine_id=wine_id, delta=-1)
    reader = await connect(reader_token)

    result = await reader.ok("history_stats")

    assert result["revision"] == booked["revision"]
    assert (result["start"], result["end"]) == (None, None)
    assert [month["bottles"] for month in result["months"]] == [1]
    assert result["by_user"] == [{"user_id": anna, "bottles": 1}]
    assert result["users"] == {anna: "Anna"}
    assert result["average_value_cents"] == 500
    assert result["runway"] == {"bottles": 3, "consumed_365": 1, "years": 3.0}
    assert (await reader.ok("history_stats", year=1999))["totals"]["bottles"] == 0
    await reader.error("invalid_input", "history_stats", year="2027")
    response = await reader.send("history_stats", reason="drunk")
    assert not response["success"]


async def test_history_stats_use_home_assistants_time_zone(
    hass: HomeAssistant, entry: MockConfigEntry, connect, freezer
) -> None:
    """The year of a booking is the local one."""
    await hass.config.async_set_time_zone("Europe/Berlin")
    panel = await connect()
    wine_id = await panel.add(quantity=2)
    freezer.move_to("2026-12-31T23:30:00+00:00")
    await panel.ok("adjust", wine_id=wine_id, delta=-1)

    assert (await panel.ok("history_stats", year=2027))["totals"]["bottles"] == 1
    assert (await panel.ok("history_stats", year=2026))["totals"]["bottles"] == 0


async def test_history_stats_need_the_integration(hass, connect, entry) -> None:
    """Unloaded: not found, like every other command."""
    panel = await connect()
    assert await hass.config_entries.async_unload(entry.entry_id)

    await panel.error("not_found", "history_stats")

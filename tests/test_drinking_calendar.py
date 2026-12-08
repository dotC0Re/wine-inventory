"""Drinking overview, calendar events, sensors and calendar (B.8.11)."""

from datetime import date
from typing import Any

import pytest
from homeassistant.components.calendar import DATA_COMPONENT, CalendarEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from custom_components.wine_inventory.const import DOMAIN
from custom_components.wine_inventory.inventory import (
    MAX_YEAR,
    PRIORITY_STATUSES,
    drinking_events,
    drinking_overview,
)
from custom_components.wine_inventory.sensor import WineInventoryDrinkingSensor

from .conftest import set_up_first_entry
from .test_action_and_sensors import add

CALENDAR = "calendar.wine_inventory_drinking_windows"


def wine(n: int = 1, **fields: Any) -> dict[str, Any]:
    """Return a wine as stored."""
    base: dict[str, Any] = {
        "id": f"w{n}",
        "name": f"Wine {n}",
        "producer": "Producer",
        "vintage": 2015,
        "quantity": 2,
        "reserved": 0,
        "reserved_note": None,
        "drink_from": 2020,
        "drink_until": 2030,
        "value_cents": 1234,
        "note": "secret note",
        "location": "cellar A",
    }
    return {**base, **fields}


def events(wines: list[dict[str, Any]], language: str = "en") -> dict[str, Any]:
    return {e["uid"]: e for e in drinking_events(wines, language)}


# --- drinking_overview ---------------------------------------------------------


def test_overview_matches_priority_and_excludes_reserved() -> None:
    wines = [
        wine(1, drink_from=2020, drink_until=2027, quantity=3, reserved=1),
        wine(2, drink_from=2020, drink_until=2025, quantity=4),
        wine(3, drink_from=2020, drink_until=2040, quantity=5),
        wine(4, drink_from=2020, drink_until=2027, quantity=2, reserved=2),
        wine(5, drink_from=2020, drink_until=2027, quantity=0),
        wine(6, drink_from=None, drink_until=None),
    ]
    overview = drinking_overview(wines, 2026)
    assert overview["due_soon"]["bottles"] == 2
    assert overview["due_soon"]["wines"] == 1
    assert overview["past_window"]["bottles"] == 4
    assert overview["ready"] == {"bottles": 5, "wines": 1}
    assert [w["wine_id"] for w in overview["due_soon"]["most_urgent"]] == ["w1"]
    priority = sum(overview[k]["bottles"] for k in PRIORITY_STATUSES)
    assert priority == 6


def test_most_urgent_cap_order_and_fields() -> None:
    wines = [
        wine(n, drink_from=2000, drink_until=2000 + n, name=f"{'x' * 70} {n}")
        for n in range(1, 9)
    ]
    entries = drinking_overview(wines, 2026)["past_window"]["most_urgent"]
    assert [e["wine_id"] for e in entries] == [f"w{n}" for n in range(1, 6)]
    assert set(entries[0]) == {
        "name",
        "producer",
        "vintage",
        "bottles",
        "drink_until",
        "wine_id",
    }
    assert len(entries[0]["name"]) <= 60
    assert "most_urgent" not in drinking_overview(wines, 2026)["ready"]


# --- drinking_events -----------------------------------------------------------


@pytest.mark.parametrize(
    ("start", "end", "expected"),
    [
        (2027, 2027, {"due_soon-2027": 1, "past_window-2028": 1}),
        (2027, 2028, {"due_soon-2027": 1, "past_window-2029": 1}),
        (2027, 2029, {"ready-2027": 1, "due_soon-2028": 1, "past_window-2030": 1}),
        (2020, 2029, {"ready-2020": 1, "due_soon-2028": 1, "past_window-2030": 1}),
    ],
)
def test_window_lengths(start: int, end: int, expected: dict[str, int]) -> None:
    got = events([wine(drink_from=start, drink_until=end)])
    assert set(got) == set(expected)
    for item in got.values():
        assert item["year"] == int(item["uid"].split("-")[1])
        assert item["kind"] == item["uid"].split("-")[0]


def test_ten_year_window() -> None:
    got = drinking_events([wine(drink_from=2020, drink_until=2030)])
    assert [(e["kind"], e["year"]) for e in got] == [
        ("ready", 2020),
        ("due_soon", 2029),
        ("past_window", 2031),
    ]


def test_same_day_collapse_and_order() -> None:
    wines = [
        wine(1, drink_from=2020, drink_until=2029),  # due_soon 2028, past 2030
        wine(2, drink_from=2020, drink_until=2027),  # due_soon 2026
        wine(3, drink_from=2020, drink_until=2029, quantity=1),
        wine(4, drink_from=2029, drink_until=2035),  # ready 2029
        wine(5, drink_from=2026, drink_until=2029),  # ready 2026
        wine(6, drink_from=2019, drink_until=2025),  # past_window 2026
    ]
    got = drinking_events(wines)
    assert [e["uid"] for e in got if e["year"] == 2026] == [
        "past_window-2026",
        "due_soon-2026",
        "ready-2026",
    ]
    twenty_eight = next(e for e in got if e["uid"] == "due_soon-2028")
    assert twenty_eight["summary"] == "Drink soon: 3 wines (5 bottles)"
    assert [e["year"] for e in got] == sorted(e["year"] for e in got)


def test_range_limits_and_stock_rules() -> None:
    got = drinking_events(
        [
            wine(1, drink_from=MAX_YEAR - 5, drink_until=MAX_YEAR),
            wine(2, drink_from=1900, drink_until=1901),
            wine(3, quantity=0),
            wine(4, quantity=2, reserved=2),
            wine(5, drink_from=None, drink_until=None),
        ]
    )
    assert all(1900 <= e["year"] <= MAX_YEAR for e in got)
    assert {e["uid"] for e in got} == {
        f"ready-{MAX_YEAR - 5}",
        f"due_soon-{MAX_YEAR - 1}",
        "due_soon-1900",
        "past_window-1902",
    }


def test_uid_stable_and_texts_en() -> None:
    wines = [
        wine(1, name="Brunello\nRosso", vintage=2016, quantity=3, drink_until=2030),
        wine(2, name="Plain", producer="", vintage=None, quantity=1, drink_until=2030),
    ]
    first = events(wines)
    assert events(wines) == first
    ready = first["ready-2020"]
    assert ready["summary"] == "Ready to drink: 2 wines (4 bottles)"
    assert ready["description"].split("\n") == [
        "Brunello Rosso 2016 – Producer (3×) until 2030",
        "Plain (1×) until 2030",
    ]
    single = events([wine(quantity=1)])["ready-2020"]
    assert single["summary"] == "Ready to drink: 1 wine (1 bottle)"
    assert events(wines)["past_window-2031"]["summary"].startswith("Window over: ")
    assert "secret" not in str(first) and "cellar" not in str(first)
    assert "1234" not in str(first)


def test_texts_de() -> None:
    wines = [wine(1, quantity=3), wine(2, quantity=1)]
    got = events(wines, "de")
    assert got["ready-2020"]["summary"] == "Trinkreif: 2 Weine (4 Flaschen)"
    assert got["ready-2020"]["description"].startswith(
        "Wine 1 2015 – Producer (3×) bis 2030"
    )
    assert got["due_soon-2029"]["summary"].startswith("Bald trinken: ")
    assert got["past_window-2031"]["summary"].startswith("Fenster überschritten: ")
    single = events([wine(quantity=1)], "de-AT")["ready-2020"]
    assert single["summary"] == "Trinkreif: 1 Wein (1 Flasche)"


def test_description_cap() -> None:
    wines = [wine(n, name=f"W{n:02d}") for n in range(1, 24)]
    lines = events(wines)["ready-2020"]["description"].split("\n")
    assert len(lines) == 21
    assert lines[-1] == "… and 3 more wines"
    de = events(wines, "de")["ready-2020"]["description"].split("\n")
    assert de[-1] == "… und 3 weitere Weine"
    one_more = events([wine(n) for n in range(1, 22)])["ready-2020"]
    assert one_more["description"].split("\n")[-1] == "… and 1 more wine"


# --- entities ------------------------------------------------------------------


async def test_sensors(hass: HomeAssistant, freezer) -> None:
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to("2026-06-01T10:00:00+00:00")
    entry = await set_up_first_entry(hass)
    await add(entry, name="A", quantity=4, drink_from=2020, drink_until=2027)
    reserved = await add(entry, name="B", quantity=2, drink_from=2020, drink_until=2025)
    await entry.runtime_data.async_save(
        entry.runtime_data.view()["revision"],
        reserved,
        {"reserved": 1, "reserved_note": "x"},
    )
    await add(entry, name="C", quantity=3, drink_from=2020, drink_until=2040)
    await hass.async_block_till_done()

    due = hass.states.get("sensor.wine_inventory_due_soon")
    past = hass.states.get("sensor.wine_inventory_past_window")
    ready = hass.states.get("sensor.wine_inventory_ready")
    assert (ready.state, due.state, past.state) == ("3", "4", "1")
    assert ready.attributes["wines"] == 1
    assert "most_urgent" not in ready.attributes
    assert due.attributes["most_urgent"][0]["name"] == "A"
    assert past.attributes["most_urgent"][0]["bottles"] == 1
    assert past.attributes["state_class"] == "measurement"
    assert "unit_of_measurement" not in past.attributes
    priority = hass.states.get("sensor.wine_inventory_priority")
    assert int(priority.state) == int(due.state) + int(past.state)

    registry = er.async_get(hass)
    assert (
        registry.async_get("sensor.wine_inventory_due_soon").unique_id
        == "wine_inventory_due_soon"
    )
    assert "most_urgent" in WineInventoryDrinkingSensor._unrecorded_attributes


async def test_calendar_entity(hass: HomeAssistant, freezer) -> None:
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to("2026-06-01T10:00:00+00:00")
    entry = await set_up_first_entry(hass)
    state = hass.states.get(CALENDAR)
    assert state is not None
    assert state.state == "off"
    assert "message" not in state.attributes

    registry = er.async_get(hass)
    assert registry.async_get(CALENDAR).unique_id == "wine_inventory_drinking_windows"
    entity = hass.data[DATA_COMPONENT].get_entity(CALENDAR)
    assert isinstance(entity, CalendarEntity)
    assert entity.event is None
    assert not entity.supported_features

    wine_id = await add(entry, quantity=3, drink_from=2024, drink_until=2029)
    await hass.async_block_till_done()
    assert entity.event.uid == "due_soon-2028"
    assert entity.event.start == date(2028, 1, 1)
    assert entity.event.end == date(2028, 1, 2)
    assert entity.event.location is None

    await entry.runtime_data.async_adjust(-3, wine_id=wine_id)
    await hass.async_block_till_done()
    assert entity.event is None

    result = await hass.services.async_call(
        "calendar",
        "get_events",
        {
            "entity_id": CALENDAR,
            "start_date_time": "2020-01-01T00:00:00+01:00",
            "end_date_time": "2040-01-01T00:00:00+01:00",
        },
        blocking=True,
        return_response=True,
    )
    assert result[CALENDAR]["events"] == []

    await entry.runtime_data.async_adjust(3, wine_id=wine_id)
    await hass.async_block_till_done()
    result = await hass.services.async_call(
        "calendar",
        "get_events",
        {
            "entity_id": CALENDAR,
            "start_date_time": "2028-01-01T00:00:00+01:00",
            "end_date_time": "2030-01-01T00:00:00+01:00",
        },
        blocking=True,
        return_response=True,
    )
    listed = result[CALENDAR]["events"]
    assert [e["summary"] for e in listed] == ["Drink soon: 1 wine (3 bottles)"]
    assert listed[0]["start"] == "2028-01-01"

    # The calendar trigger asks for short windows around the start of a day.
    for start, end in (
        ("2027-12-31T23:50:00+01:00", "2028-01-01T00:05:00+01:00"),
        ("2028-01-01T17:55:00+01:00", "2028-01-01T18:10:00+01:00"),
    ):
        result = await hass.services.async_call(
            "calendar",
            "get_events",
            {"entity_id": CALENDAR, "start_date_time": start, "end_date_time": end},
            blocking=True,
            return_response=True,
        )
        assert [e["summary"] for e in result[CALENDAR]["events"]] == [
            "Drink soon: 1 wine (3 bottles)"
        ]
    result = await hass.services.async_call(
        "calendar",
        "get_events",
        {
            "entity_id": CALENDAR,
            "start_date_time": "2027-12-31T12:00:00+01:00",
            "end_date_time": "2027-12-31T23:59:00+01:00",
        },
        blocking=True,
        return_response=True,
    )
    assert result[CALENDAR]["events"] == []


async def test_calendar_state_follows_new_day(hass: HomeAssistant, freezer) -> None:
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to("2026-12-31T22:00:00+00:00")  # 23:00 local, 2026
    entry = await set_up_first_entry(hass)
    await add(entry, quantity=1, drink_from=2027, drink_until=2030)
    await hass.async_block_till_done()
    assert hass.states.get(CALENDAR).state == "off"
    freezer.move_to("2026-12-31T23:00:02+00:00")  # 00:00:02 on 1 January local
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    state = hass.states.get(CALENDAR)
    assert state.state == "on"
    assert state.attributes["message"] == "Ready to drink: 1 wine (1 bottle)"


async def test_unload(hass: HomeAssistant) -> None:
    entry = await set_up_first_entry(hass)
    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    assert hass.states.get(CALENDAR).state == "unavailable"
    assert DOMAIN in hass.config.components

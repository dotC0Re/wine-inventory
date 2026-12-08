"""The blueprint drinking_reminder.yaml (B.12, V-04)."""

from datetime import timedelta
from pathlib import Path
from typing import Any

import pytest
from homeassistant.components.automation.config import AUTOMATION_BLUEPRINT_SCHEMA
from homeassistant.components.blueprint.models import Blueprint
from homeassistant.core import HomeAssistant
from homeassistant.helpers.template import Template
from homeassistant.util import dt as dt_util
from homeassistant.util.yaml import load_yaml

PATH = (
    Path(__file__).parent.parent
    / "blueprints"
    / "automation"
    / "wine_inventory"
    / "drinking_reminder.yaml"
)

CELLAR = {
    "as_of_year": 2026,
    "bottles": 3,
    "wines": [
        {
            "name": "Alt",
            "vintage": 2012,
            "quantity": 2,
            "reserved": 0,
            "status": "past_window",
        },
        {
            "name": "Bald",
            "vintage": None,
            "quantity": 1,
            "reserved": 0,
            "status": "due_soon",
            "drink_until": 2027,
        },
    ],
}


def load() -> dict[str, Any]:
    return load_yaml(PATH)


def test_valid_blueprint() -> None:
    blueprint = Blueprint(
        load(), expected_domain="automation", schema=AUTOMATION_BLUEPRINT_SCHEMA
    )
    assert set(blueprint.inputs) == {"notify_device", "day", "time", "language"}


def test_english_is_the_default_language() -> None:
    """English comes first and is preselected; German stays an option."""
    language = load()["blueprint"]["input"]["language"]
    options = language["selector"]["select"]["options"]
    assert language["default"] == "en"
    assert [option["value"] for option in options] == ["en", "de"]


def test_asks_only_for_priority_wines() -> None:
    query = load()["actions"][0]
    assert query["action"] == "wine_inventory.list"
    assert set(query["data"]["status"]) == {"past_window", "due_soon"}


@pytest.mark.parametrize(
    ("language", "title", "message"),
    [
        (
            "de",
            "Weinkeller: 3 Flaschen jetzt trinken",
            "Alt 2012 (2×): Trinkfenster überschritten; Bald (1×): bis 2027",
        ),
        (
            "en",
            "Wine cellar: 3 bottles to drink now",
            "Alt 2012 (2×): past the window; Bald (1×): until 2027",
        ),
    ],
)
async def test_notification_text(
    hass: HomeAssistant, language: str, title: str, message: str
) -> None:
    variables = reminder_variables(hass, language, CELLAR)
    notify = load()["actions"][3]

    def render(text: str) -> str:
        return " ".join(Template(text, hass).async_render(variables).split())

    assert render(notify["title"]) == title
    assert render(notify["message"]) == message


def reminder_variables(
    hass: HomeAssistant, language: str, cellar: dict[str, Any]
) -> dict[str, Any]:
    """Run the blueprint's variables step the way a script would."""
    step = load()["actions"][1]["variables"]
    variables: dict[str, Any] = {"language": language, "cellar": cellar}
    for key, text in step.items():
        variables[key] = Template(text, hass).async_render(variables)
    return variables


async def test_reserved_bottles_do_not_count(hass: HomeAssistant) -> None:
    """Reserved bottles are no priority: wine, title count and list agree."""
    cellar = {
        "wines": [
            {"name": "Alt", "vintage": 2012, "quantity": 5, "reserved": 5},
            {
                "name": "Halb",
                "vintage": 2015,
                "quantity": 4,
                "reserved": 1,
                "status": "past_window",
            },
            {
                "name": "Frei",
                "vintage": None,
                "quantity": 2,
                "reserved": 0,
                "status": "due_soon",
                "drink_until": 2027,
            },
        ]
    }
    variables = reminder_variables(hass, "en", cellar)
    assert [wine["name"] for wine in variables["wines"]] == ["Halb", "Frei"]
    assert int(variables["bottles"]) == 5
    actions = load()["actions"]
    notify = actions[3]
    title = Template(notify["title"], hass).async_render(variables)
    assert " ".join(title.split()) == "Wine cellar: 5 bottles to drink now"
    message = Template(notify["message"], hass).async_render(variables)
    assert " ".join(message.split()) == (
        "Halb 2015 (3×): past the window; Frei (2×): until 2027"
    )
    assert Template(actions[2]["value_template"], hass).async_render(variables) is True


async def test_only_reserved_wines_send_nothing(hass: HomeAssistant) -> None:
    cellar = {"wines": [{"name": "Alt", "quantity": 6, "reserved": 6}]}
    variables = reminder_variables(hass, "en", cellar)
    condition = load()["actions"][2]["value_template"]
    assert Template(condition, hass).async_render(variables) is False


CALENDAR_PATH = PATH.with_name("drinking_window_calendar.yaml")


def test_calendar_blueprint_is_valid() -> None:
    blueprint = Blueprint(
        load_yaml(CALENDAR_PATH),
        expected_domain="automation",
        schema=AUTOMATION_BLUEPRINT_SCHEMA,
    )
    assert set(blueprint.inputs) == {"notify_device", "calendar", "kinds", "offset"}


def test_calendar_blueprint_trigger_and_mode() -> None:
    data = load_yaml(CALENDAR_PATH)
    trigger = data["triggers"][0]
    assert trigger["trigger"] == "calendar"
    assert trigger["event"] == "start"
    assert trigger["offset"].name == "offset"
    assert data["mode"] == "queued"
    inputs = data["blueprint"]["input"]
    assert inputs["calendar"]["default"] == "calendar.wine_inventory_drinking_windows"
    assert inputs["offset"]["default"] == "+18:00:00"
    assert inputs["kinds"]["default"] == ["due_soon", "past_window"]
    assert "wine_inventory.list" not in CALENDAR_PATH.read_text(encoding="utf-8")


def test_calendar_blueprint_source_url() -> None:
    url = load_yaml(CALENDAR_PATH)["blueprint"]["source_url"]
    assert url == (
        "https://github.com/dotC0Re/wine-inventory/blob/main/blueprints/"
        "automation/wine_inventory/drinking_window_calendar.yaml"
    )


@pytest.mark.parametrize(
    ("uid", "expected"),
    [
        ("due_soon-2027", True),
        ("past_window-2027", True),
        ("ready-2027", False),
        ("", False),
    ],
)
async def test_calendar_blueprint_kind_filter(
    hass: HomeAssistant, uid: str, expected: bool
) -> None:
    condition = load_yaml(CALENDAR_PATH)["conditions"][0]["value_template"]
    variables = {
        "kinds": ["due_soon", "past_window"],
        "trigger": {"calendar_event": {"uid": uid}},
    }
    assert Template(condition, hass).async_render(variables) is expected


OPEN_PATH = PATH.with_name("open_bottle_reminder.yaml")

OPEN_BOTTLES = [
    {"wine": "Tawny Port 10 Jahre", "days": 31, "state": "past"},
    {"wine": "Riesling", "days": 5, "state": "last_day"},
    {"wine": "Frisch", "days": 1, "state": "fresh"},
]


def test_open_blueprint_is_valid() -> None:
    blueprint = Blueprint(
        load_yaml(OPEN_PATH),
        expected_domain="automation",
        schema=AUTOMATION_BLUEPRINT_SCHEMA,
    )
    assert set(blueprint.inputs) == {
        "notify_device",
        "time",
        "notify_last_day",
        "language",
    }


def test_open_blueprint_trigger_and_defaults() -> None:
    data = load_yaml(OPEN_PATH)
    assert data["triggers"][0]["trigger"] == "time"
    assert data["triggers"][0]["at"].name == "time"
    inputs = data["blueprint"]["input"]
    assert inputs["time"]["default"] == "18:00:00"
    assert inputs["notify_last_day"]["default"] is False
    assert inputs["language"]["default"] == "en"
    options = inputs["language"]["selector"]["select"]["options"]
    assert [option["value"] for option in options] == ["en", "de"]
    condition = data["conditions"][0]["value_template"]
    assert "sensor.wine_inventory_open_overdue" in condition
    assert "sensor.wine_inventory_open_bottles" in condition
    assert "0.11.0" in data["blueprint"]["description"]


def test_open_blueprint_source_url() -> None:
    url = load_yaml(OPEN_PATH)["blueprint"]["source_url"]
    assert url == (
        "https://github.com/dotC0Re/wine-inventory/blob/main/blueprints/"
        "automation/wine_inventory/open_bottle_reminder.yaml"
    )


@pytest.mark.parametrize(
    ("overdue", "last_day", "bottles", "expected"),
    [
        ("1", False, OPEN_BOTTLES, True),
        ("0", False, OPEN_BOTTLES, False),
        ("0", True, OPEN_BOTTLES, True),
        ("0", True, OPEN_BOTTLES[2:], False),
        ("0", True, [], False),
    ],
)
async def test_open_blueprint_condition(
    hass: HomeAssistant,
    overdue: str,
    last_day: bool,
    bottles: list[dict[str, Any]],
    expected: bool,
) -> None:
    hass.states.async_set("sensor.wine_inventory_open_overdue", overdue)
    hass.states.async_set(
        "sensor.wine_inventory_open_bottles", str(len(bottles)), {"bottles": bottles}
    )
    condition = load_yaml(OPEN_PATH)["conditions"][0]["value_template"]
    rendered = Template(condition, hass).async_render({"notify_last_day": last_day})
    assert rendered is expected


@pytest.mark.parametrize(
    ("language", "last_day", "message"),
    [
        (
            "en",
            False,
            "Bottle open for 31 days: Tawny Port 10 Jahre – past its usual time",
        ),
        (
            "de",
            False,
            "Flasche seit 31 Tagen offen: Tawny Port 10 Jahre – über die übliche Zeit",
        ),
        (
            "en",
            True,
            "Bottle open for 31 days: Tawny Port 10 Jahre – past its usual time; "
            "Bottle open for 5 days: Riesling – drink today",
        ),
        (
            "de",
            True,
            "Flasche seit 31 Tagen offen: Tawny Port 10 Jahre – über die übliche Zeit; "
            "Flasche seit 5 Tagen offen: Riesling – heute austrinken",
        ),
    ],
)
async def test_open_blueprint_message(
    hass: HomeAssistant, language: str, last_day: bool, message: str
) -> None:
    hass.states.async_set(
        "sensor.wine_inventory_open_bottles", "3", {"bottles": OPEN_BOTTLES}
    )
    notify = load_yaml(OPEN_PATH)["actions"][0]
    variables = {"language": language, "notify_last_day": last_day}
    rendered = Template(notify["message"], hass).async_render(variables)
    assert " ".join(rendered.split()) == message


CLIMATE_PATH = PATH.with_name("climate_alert.yaml")
PROBLEM = "binary_sensor.wine_inventory_climate_problem"


def climate_notify() -> dict[str, Any]:
    actions = load_yaml(CLIMATE_PATH)["actions"]
    return actions[0]["choose"][0]["sequence"][0]


def test_climate_blueprint_is_valid() -> None:
    blueprint = Blueprint(
        load_yaml(CLIMATE_PATH),
        expected_domain="automation",
        schema=AUTOMATION_BLUEPRINT_SCHEMA,
    )
    assert set(blueprint.inputs) == {
        "problem_entity",
        "notify_device",
        "notify_recovery",
        "repeat_hours",
        "language",
    }


def test_climate_blueprint_defaults_and_triggers() -> None:
    data = load_yaml(CLIMATE_PATH)
    inputs = data["blueprint"]["input"]
    assert inputs["problem_entity"]["default"] == PROBLEM
    assert inputs["problem_entity"]["selector"]["entity"]["filter"] == [
        {"domain": "binary_sensor"}
    ]
    assert inputs["notify_recovery"]["default"] is True
    assert inputs["repeat_hours"]["default"] == 0
    assert inputs["language"]["default"] == "en"
    options = inputs["language"]["selector"]["select"]["options"]
    assert [option["value"] for option in options] == ["en", "de"]
    assert "0.12.0" in data["blueprint"]["description"]
    assert data["mode"] == "queued"
    problem, recovery, repeat = data["triggers"]
    assert (repeat["trigger"], repeat["minutes"], repeat["id"]) == (
        "time_pattern",
        "/10",
        "repeat",
    )
    assert (problem["from"], problem["to"], problem["id"]) == ("off", "on", "problem")
    assert (recovery["from"], recovery["to"], recovery["id"]) == (
        "on",
        "off",
        "recovery",
    )


def test_climate_blueprint_source_url() -> None:
    url = load_yaml(CLIMATE_PATH)["blueprint"]["source_url"]
    assert url == (
        "https://github.com/dotC0Re/wine-inventory/blob/main/blueprints/"
        "automation/wine_inventory/climate_alert.yaml"
    )


def test_climate_blueprint_logic_structure() -> None:
    # Unavailable and unknown never match from off / to on or from on / to off.
    # The conditions gate the whole run (so last_triggered only moves when a
    # notification is sent); no script runs for a long time (M-11).
    data = load_yaml(CLIMATE_PATH)
    problem, recovery, repeat = data["conditions"][0]["conditions"]
    assert problem == {"condition": "trigger", "id": "problem"}
    assert recovery["conditions"][0]["id"] == "recovery"
    assert recovery["conditions"][1]["value_template"] == "{{ notify_recovery }}"
    # Switching the warning off is no recovery.
    assert "'warning'" in recovery["conditions"][2]["value_template"]
    assert repeat["conditions"][0]["id"] == "repeat"
    assert repeat["conditions"][1]["state"] == "on"
    assert "repeat_hours" in repeat["conditions"][2]["value_template"]
    assert "last_triggered" in repeat["conditions"][3]["value_template"]
    text = CLIMATE_PATH.read_text(encoding="utf-8")
    assert "delay:" not in text
    assert "repeat:\n" not in text.split("actions:")[1]
    alert, recovery_branch = data["actions"][0]["choose"]
    assert alert["conditions"][0]["id"] == ["problem", "repeat"]
    assert recovery_branch["conditions"][0]["id"] == "recovery"


def repeat_condition() -> str:
    conditions = load_yaml(CLIMATE_PATH)["conditions"][0]["conditions"][2]
    return conditions["conditions"][3]["value_template"]


@pytest.mark.parametrize(
    ("last", "expected"),
    [
        (timedelta(hours=2), True),
        (timedelta(hours=1, seconds=-30), True),
        (timedelta(minutes=50), False),
        (timedelta(minutes=1), False),
        (None, True),
    ],
)
async def test_climate_blueprint_repeat_interval(
    hass: HomeAssistant, last: timedelta | None, expected: bool
) -> None:
    """The repeat counts from the automation's last run, not from a loop."""
    attributes = {"last_triggered": dt_util.utcnow() - last if last else None}
    hass.states.async_set("automation.climate", "on", attributes)
    variables = {"this": hass.states.get("automation.climate"), "repeat_hours": 1}
    rendered = Template(repeat_condition(), hass).async_render(variables)
    assert rendered is expected


@pytest.mark.parametrize(
    ("language", "reason", "message"),
    [
        ("en", "temperature_high", "Too warm (18.2 °C, 61 %) since 14:20"),
        ("de", "temperature_high", "Zu warm (18.2 °C, 61 %) seit 14:20"),
        ("en", "temperature_low", "Too cold (18.2 °C, 61 %) since 14:20"),
        ("de", "temperature_low", "Zu kalt (18.2 °C, 61 %) seit 14:20"),
        ("en", "humidity_high", "Too humid (18.2 °C, 61 %) since 14:20"),
        ("de", "humidity_high", "Zu feucht (18.2 °C, 61 %) seit 14:20"),
        ("en", "humidity_low", "Too dry (18.2 °C, 61 %) since 14:20"),
        ("de", "humidity_low", "Zu trocken (18.2 °C, 61 %) seit 14:20"),
        ("en", "no_data", "No data since 14:20"),
        ("de", "no_data", "Keine Daten seit 14:20"),
    ],
)
async def test_climate_blueprint_message(
    hass: HomeAssistant, language: str, reason: str, message: str
) -> None:
    await hass.config.async_set_time_zone("UTC")
    hass.states.async_set(
        PROBLEM,
        "on",
        {
            "reason": reason,
            "temperature": 18.2,
            "humidity": 61,
            "since": "2026-12-08T14:20:00+00:00",
        },
    )
    variables = {"language": language, "problem_entity": PROBLEM}
    rendered = Template(climate_notify()["message"], hass).async_render(variables)
    assert " ".join(rendered.split()) == message


async def test_climate_blueprint_message_without_humidity(hass: HomeAssistant) -> None:
    hass.states.async_set(
        PROBLEM, "on", {"reason": "temperature_high", "temperature": 17.0}
    )
    variables = {"language": "en", "problem_entity": PROBLEM}
    rendered = Template(climate_notify()["message"], hass).async_render(variables)
    assert " ".join(rendered.split()) == "Too warm (17.0 °C)"

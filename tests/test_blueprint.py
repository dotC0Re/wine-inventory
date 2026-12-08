"""The blueprints (B.12, V-04).

The templates are rendered with Home Assistant's own engine. Each table of
cases is compared as one list, so a failure shows every wrong case at once.
"""

from datetime import timedelta
from pathlib import Path
from typing import Any

import pytest
from homeassistant.components.automation.config import AUTOMATION_BLUEPRINT_SCHEMA
from homeassistant.components.blueprint.models import Blueprint
from homeassistant.core import HomeAssistant, State
from homeassistant.helpers.template import Template
from homeassistant.util import dt as dt_util
from homeassistant.util.yaml import load_yaml

FOLDER = Path(__file__).parent.parent / "blueprints" / "automation" / "wine_inventory"
PATH = FOLDER / "drinking_reminder.yaml"
CALENDAR_PATH = FOLDER / "drinking_window_calendar.yaml"
OPEN_PATH = FOLDER / "open_bottle_reminder.yaml"
CLIMATE_PATH = FOLDER / "climate_alert.yaml"
SOURCE = "https://github.com/dotC0Re/wine-inventory/blob/main/blueprints/automation/"
PROBLEM = "binary_sensor.wine_inventory_climate_problem"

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


def flat(text: str) -> str:
    """Join the lines of a rendered text, as a notification shows it."""
    return " ".join(text.split())


@pytest.mark.parametrize(
    ("path", "inputs"),
    [
        (PATH, {"notify_device", "day", "time", "language"}),
        (CALENDAR_PATH, {"notify_device", "calendar", "kinds", "offset"}),
        (OPEN_PATH, {"notify_device", "time", "notify_last_day", "language"}),
        (
            CLIMATE_PATH,
            {
                "problem_entity",
                "notify_device",
                "notify_recovery",
                "repeat_hours",
                "language",
            },
        ),
    ],
    ids=lambda value: value.stem if isinstance(value, Path) else None,
)
def test_valid_blueprint(path: Path, inputs: set[str]) -> None:
    """Valid for automations, with its inputs and its own URL in the repository."""
    data = load_yaml(path)
    blueprint = Blueprint(
        data, expected_domain="automation", schema=AUTOMATION_BLUEPRINT_SCHEMA
    )
    assert set(blueprint.inputs) == inputs
    assert data["blueprint"]["source_url"] == f"{SOURCE}wine_inventory/{path.name}"


# --- Drinking reminder ----------------------------------------------------------------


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


def reminder_variables(
    hass: HomeAssistant, language: str, cellar: dict[str, Any]
) -> dict[str, Any]:
    """Run the blueprint's variables step the way a script would."""
    step = load()["actions"][1]["variables"]
    variables: dict[str, Any] = {"language": language, "cellar": cellar}
    for key, text in step.items():
        variables[key] = Template(text, hass).async_render(variables)
    return variables


async def test_notification_text(hass: HomeAssistant) -> None:
    notify = load()["actions"][3]

    def rendered(language: str) -> tuple[str, str]:
        variables = reminder_variables(hass, language, CELLAR)
        return tuple(
            flat(Template(notify[key], hass).async_render(variables))
            for key in ("title", "message")
        )

    assert [rendered("de"), rendered("en")] == [
        (
            "Weinkeller: 3 Flaschen jetzt trinken",
            "Alt 2012 (2×): Trinkfenster überschritten; Bald (1×): bis 2027",
        ),
        (
            "Wine cellar: 3 bottles to drink now",
            "Alt 2012 (2×): past the window; Bald (1×): until 2027",
        ),
    ]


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
    assert flat(title) == "Wine cellar: 5 bottles to drink now"
    message = Template(notify["message"], hass).async_render(variables)
    assert flat(message) == "Halb 2015 (3×): past the window; Frei (2×): until 2027"
    condition = Template(actions[2]["value_template"], hass)
    assert condition.async_render(variables) is True

    # Only reserved wines send nothing.
    cellar = {"wines": [{"name": "Alt", "quantity": 6, "reserved": 6}]}
    assert condition.async_render(reminder_variables(hass, "en", cellar)) is False


# --- Drinking window calendar ---------------------------------------------------------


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


async def test_calendar_blueprint_kind_filter(hass: HomeAssistant) -> None:
    condition = Template(
        load_yaml(CALENDAR_PATH)["conditions"][0]["value_template"], hass
    )
    uids = ["due_soon-2027", "past_window-2027", "ready-2027", ""]

    assert [
        condition.async_render(
            {
                "kinds": ["due_soon", "past_window"],
                "trigger": {"calendar_event": {"uid": uid}},
            }
        )
        for uid in uids
    ] == [True, True, False, False]


# --- Open bottle reminder -------------------------------------------------------------

OPEN_BOTTLES = [
    {"wine": "Tawny Port 10 Jahre", "days": 31, "state": "past"},
    {"wine": "Riesling", "days": 5, "state": "last_day"},
    {"wine": "Frisch", "days": 1, "state": "fresh"},
]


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


async def test_open_blueprint_condition(hass: HomeAssistant) -> None:
    condition = Template(load_yaml(OPEN_PATH)["conditions"][0]["value_template"], hass)

    def sends(overdue: str, last_day: bool, bottles: list[dict[str, Any]]) -> bool:
        hass.states.async_set("sensor.wine_inventory_open_overdue", overdue)
        hass.states.async_set(
            "sensor.wine_inventory_open_bottles",
            str(len(bottles)),
            {"bottles": bottles},
        )
        return condition.async_render({"notify_last_day": last_day})

    assert [
        sends("1", False, OPEN_BOTTLES),
        sends("0", False, OPEN_BOTTLES),
        sends("0", True, OPEN_BOTTLES),
        sends("0", True, OPEN_BOTTLES[2:]),
        sends("0", True, []),
    ] == [True, False, True, False, False]


async def test_open_blueprint_message(hass: HomeAssistant) -> None:
    hass.states.async_set(
        "sensor.wine_inventory_open_bottles", "3", {"bottles": OPEN_BOTTLES}
    )
    message = Template(load_yaml(OPEN_PATH)["actions"][0]["message"], hass)
    cases = [("en", False), ("de", False), ("en", True), ("de", True)]

    assert [
        flat(message.async_render({"language": language, "notify_last_day": last}))
        for language, last in cases
    ] == [
        "Bottle open for 31 days: Tawny Port 10 Jahre – past its usual time",
        "Flasche seit 31 Tagen offen: Tawny Port 10 Jahre – über die übliche Zeit",
        "Bottle open for 31 days: Tawny Port 10 Jahre – past its usual time; "
        "Bottle open for 5 days: Riesling – drink today",
        "Flasche seit 31 Tagen offen: Tawny Port 10 Jahre – über die übliche Zeit; "
        "Flasche seit 5 Tagen offen: Riesling – heute austrinken",
    ]


# --- Climate alert --------------------------------------------------------------------


def climate_notify() -> dict[str, Any]:
    actions = load_yaml(CLIMATE_PATH)["actions"]
    return actions[0]["choose"][0]["sequence"][0]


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
    # No "from": a start from unavailable, unknown or no state counts too (M-6).
    assert "from" not in problem
    assert (problem["to"], problem["id"]) == ("on", "problem")
    assert (recovery["from"], recovery["to"], recovery["id"]) == (
        "on",
        "off",
        "recovery",
    )


def test_climate_blueprint_logic_structure() -> None:
    # Unavailable and unknown never match from off / to on or from on / to off.
    # The conditions gate the whole run (so last_triggered only moves when a
    # notification is sent); no script runs for a long time (M-11).
    data = load_yaml(CLIMATE_PATH)
    problem, recovery, repeat = data["conditions"][0]["conditions"]
    assert problem["conditions"][0] == {"condition": "trigger", "id": "problem"}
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


async def test_climate_blueprint_repeat_interval(hass: HomeAssistant) -> None:
    """The repeat counts from the automation's last run, not from a loop."""
    conditions = load_yaml(CLIMATE_PATH)["conditions"][0]["conditions"][2]
    condition = Template(conditions["conditions"][3]["value_template"], hass)

    def repeats(last: timedelta | None) -> bool:
        attributes = {"last_triggered": dt_util.utcnow() - last if last else None}
        hass.states.async_set("automation.climate", "on", attributes)
        variables = {"this": hass.states.get("automation.climate"), "repeat_hours": 1}
        return condition.async_render(variables)

    assert [
        repeats(timedelta(hours=2)),
        repeats(timedelta(hours=1, seconds=-30)),
        repeats(timedelta(minutes=50)),
        repeats(timedelta(minutes=1)),
        repeats(None),
    ] == [True, True, False, False, True]


async def test_climate_blueprint_problem_after_start(hass: HomeAssistant) -> None:
    """A problem is announced from off, or from a start if not yet announced."""
    problem = load_yaml(CLIMATE_PATH)["conditions"][0]["conditions"][0]
    condition = Template(problem["conditions"][1]["value_template"], hass)
    now = dt_util.utcnow()
    since = (now - timedelta(hours=3)).isoformat()

    def announces(before: str | None, last: timedelta | None) -> bool:
        hass.states.async_set(
            "automation.climate",
            "on",
            {"last_triggered": now - last if last else None},
        )
        to_state = State(PROBLEM, "on", {"since": since})
        from_state = State(PROBLEM, before) if before else None
        return condition.async_render(
            {
                "this": hass.states.get("automation.climate"),
                "trigger": {"from_state": from_state, "to_state": to_state},
            }
        )

    assert [
        announces("off", timedelta(hours=1)),  # an ordinary start of a problem
        announces("unavailable", None),  # first state at startup, never notified
        announces("unavailable", timedelta(hours=5)),  # began after the last one
        announces(None, timedelta(hours=5)),
        announces("unavailable", timedelta(hours=1)),  # restored, already notified
        announces("unknown", timedelta(hours=1)),
    ] == [True, True, True, True, False, False]


async def test_climate_blueprint_message(hass: HomeAssistant) -> None:
    await hass.config.async_set_time_zone("UTC")
    message = Template(climate_notify()["message"], hass)
    variables = {"problem_entity": PROBLEM}

    def rendered(language: str, attributes: dict[str, Any]) -> str:
        hass.states.async_set(PROBLEM, "on", attributes)
        return flat(message.async_render({**variables, "language": language}))

    reasons = [
        "temperature_high",
        "temperature_low",
        "humidity_high",
        "humidity_low",
        "no_data",
    ]
    reading = {
        "temperature": 18.2,
        "humidity": 61,
        "since": "2026-12-08T14:20:00+00:00",
    }
    assert [
        rendered(language, {**reading, "reason": reason})
        for reason in reasons
        for language in ("en", "de")
    ] == [
        "Too warm (18.2 °C, 61 %) since 14:20",
        "Zu warm (18.2 °C, 61 %) seit 14:20",
        "Too cold (18.2 °C, 61 %) since 14:20",
        "Zu kalt (18.2 °C, 61 %) seit 14:20",
        "Too humid (18.2 °C, 61 %) since 14:20",
        "Zu feucht (18.2 °C, 61 %) seit 14:20",
        "Too dry (18.2 °C, 61 %) since 14:20",
        "Zu trocken (18.2 °C, 61 %) seit 14:20",
        "No data since 14:20",
        "Keine Daten seit 14:20",
    ]
    # Without a humidity sensor and without a start.
    assert rendered("en", {"reason": "temperature_high", "temperature": 17.0}) == (
        "Too warm (17.0 °C)"
    )


async def test_climate_blueprint_message_uses_the_start_of_the_reason(
    hass: HomeAssistant,
) -> None:
    """The time belongs to the current reason, not to the first problem (M-5)."""
    await hass.config.async_set_time_zone("UTC")
    message = Template(climate_notify()["message"], hass)
    base = {
        "reason": "humidity_low",
        "since": "2026-12-08T10:00:00+00:00",
        "temperature": 18.2,
        "humidity": 40,
    }
    active = [
        {"reason": "temperature_high", "since": "2026-12-08T10:00:00+00:00"},
        {"reason": "humidity_low", "since": "2026-12-08T14:00:00+00:00"},
    ]

    def rendered(attributes: dict[str, Any]) -> str:
        hass.states.async_set(PROBLEM, "on", {**base, **attributes})
        return flat(message.async_render({"problem_entity": PROBLEM, "language": "en"}))

    texts = [
        rendered({"active": active}),
        rendered({}),  # an older state without "active"
        rendered({"active": active[:1]}),  # no item for the reason
    ]
    assert texts == [
        "Too dry (18.2 °C, 40 %) since 14:00",
        "Too dry (18.2 °C, 40 %) since 10:00",
        "Too dry (18.2 °C, 40 %) since 10:00",
    ]

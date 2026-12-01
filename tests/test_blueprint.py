"""The blueprint drinking_reminder.yaml (B.12, V-04)."""

from pathlib import Path
from typing import Any

import pytest
from homeassistant.components.automation.config import AUTOMATION_BLUEPRINT_SCHEMA
from homeassistant.components.blueprint.models import Blueprint
from homeassistant.core import HomeAssistant
from homeassistant.helpers.template import Template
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
        {"name": "Alt", "vintage": 2012, "quantity": 2, "status": "past_window"},
        {
            "name": "Bald",
            "vintage": None,
            "quantity": 1,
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
    notify = load()["actions"][2]
    variables = {"language": language, "cellar": CELLAR}

    def render(text: str) -> str:
        return " ".join(Template(text, hass).async_render(variables).split())

    assert render(notify["title"]) == title
    assert render(notify["message"]) == message

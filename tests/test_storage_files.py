"""The real Store on real files, without the mocked storage of the other tests.

This guards two things the mock cannot show: how Home Assistant treats a
corrupt file, and that a failed write is noticed although
``Store.async_save`` only logs it.
"""

import json
from pathlib import Path
from typing import Any
from unittest.mock import patch

import pytest
from homeassistant.config_entries import SOURCE_USER, ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.helpers import issue_registry as ir
from homeassistant.util.file import WriteError
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.wine_inventory.const import CONF_CREATE_EMPTY, DOMAIN
from custom_components.wine_inventory.inventory import InventoryError

ATOMIC_WRITE = "homeassistant.helpers.storage.write_utf8_file_atomic"


@pytest.fixture
def hass_storage() -> dict[str, Any]:
    """Replace the plugin's storage mock: nothing is patched here."""
    return {}


@pytest.fixture
def hass_config_dir(tmp_path: Path) -> str:
    """Keep the .storage directory of each test to itself."""
    config_dir = tmp_path / "config"
    config_dir.mkdir()
    return str(config_dir)


@pytest.fixture
def data_file(hass_config_dir: str) -> Path:
    """Return the path of the stored stock."""
    return Path(hass_config_dir) / ".storage" / "wine_inventory.data"


async def set_up(hass: HomeAssistant, data: dict[str, Any]) -> MockConfigEntry:
    """Add an entry and try to set it up."""
    entry = MockConfigEntry(domain=DOMAIN, data=data)
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


def on_disk(data_file: Path) -> dict[str, Any]:
    """Read the stored stock from the file."""
    return json.loads(data_file.read_text(encoding="utf-8"))["data"]


async def test_changes_are_on_disk_at_once(
    hass: HomeAssistant, data_file: Path
) -> None:
    """T-17: every change is written immediately and survives a reload."""
    entry = await set_up(hass, {CONF_CREATE_EMPTY: True})
    assert on_disk(data_file) == {"revision": 0, "wines": [], "consumption": []}

    created = await entry.runtime_data.async_create({"name": "Disk", "quantity": 3})
    await entry.runtime_data.async_adjust(-1, wine_id=created["wine_id"])

    assert on_disk(data_file)["wines"][0]["quantity"] == 2
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert entry.runtime_data.view()["wines"][0]["quantity"] == 2


@pytest.mark.parametrize(
    "failure", [WriteError("disk full"), OSError("read-only file system")]
)
async def test_failed_write_is_reported(
    hass: HomeAssistant, data_file: Path, failure: Exception
) -> None:
    """T-18: a write that fails is no success and leaves the old state."""
    entry = await set_up(hass, {CONF_CREATE_EMPTY: True})
    inventory = entry.runtime_data
    await inventory.async_create({"name": "Disk", "quantity": 3})
    before = data_file.read_bytes()

    with (
        patch(ATOMIC_WRITE, side_effect=failure),
        pytest.raises(InventoryError) as caught,
    ):
        await inventory.async_create({"name": "Lost", "quantity": 1})

    assert caught.value.code == "storage_error"
    assert data_file.read_bytes() == before
    assert inventory.view()["revision"] == 1
    assert [wine["name"] for wine in inventory.view()["wines"]] == ["Disk"]
    await inventory.async_create({"name": "Later", "quantity": 1})
    assert on_disk(data_file)["revision"] == 2


async def test_failed_first_write_stops_the_setup(
    hass: HomeAssistant, data_file: Path
) -> None:
    """If the empty stock cannot be written, the setup fails."""
    with patch(ATOMIC_WRITE, side_effect=WriteError("disk full")):
        entry = await set_up(hass, {CONF_CREATE_EMPTY: True})

    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert entry.data == {CONF_CREATE_EMPTY: True}
    assert not data_file.exists()


@pytest.mark.parametrize(
    "content", ["{ not json", "[1, 2]", '{"unexpected": true}', ""]
)
async def test_corrupt_file(hass: HomeAssistant, data_file: Path, content: str) -> None:
    """T-19: a corrupt file raises a repair issue and is never replaced."""
    data_file.parent.mkdir(parents=True, exist_ok=True)
    data_file.write_text(content, encoding="utf-8")

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert ir.async_get(hass).async_get_issue(DOMAIN, "data_unavailable")
    # Home Assistant may rename a broken file, but the content is kept.
    kept = list(data_file.parent.glob("wine_inventory.data*"))
    assert [path.read_text(encoding="utf-8") for path in kept] == [content]

    # A second attempt must not turn the situation into an empty stock.
    await hass.config_entries.async_reload(entry.entry_id)
    assert entry.state is ConfigEntryState.SETUP_ERROR


async def test_flow_leaves_a_corrupt_file_alone(
    hass: HomeAssistant, data_file: Path
) -> None:
    """The config flow sees the file without loading and renaming it."""
    data_file.parent.mkdir(parents=True, exist_ok=True)
    data_file.write_text("{ not json", encoding="utf-8")

    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )

    assert result["step_id"] == "takeover"
    assert data_file.read_text(encoding="utf-8") == "{ not json"


async def test_flow_without_a_file(hass: HomeAssistant) -> None:
    """With no file at all this is a first setup."""
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )

    assert result["step_id"] == "user"


# --- Storage place (B.8.5) ---------------------------------------------------

OLD_WINE = {
    "id": "6f1d2c3b-4a5e-4f60-8a7b-9c0d1e2f3a4b",
    "name": "Old Red",
    "producer": None,
    "vintage": 2018,
    "vintage_kind": "known",
    "wine_type": "red",
    "bottle_size_ml": 750,
    "quantity": 4,
    "value_cents": None,
    "drink_from": None,
    "drink_until": None,
    "maturity_source": "unknown",
    "region": None,
    "grape": None,
    "note": "Kept",
    "added_at": "2026-12-01T10:00:00+00:00",
    "updated_at": "2026-12-01T10:00:00+00:00",
}


def write_file(data_file: Path, version: int, minor_version: int, data: Any) -> str:
    """Write a Store file as an older or newer release would."""
    text = json.dumps(
        {
            "version": version,
            "minor_version": minor_version,
            "key": "wine_inventory.data",
            "data": data,
        }
    )
    data_file.parent.mkdir(parents=True, exist_ok=True)
    data_file.write_text(text, encoding="utf-8")
    return text


async def test_minor_version_1_is_migrated(
    hass: HomeAssistant, data_file: Path
) -> None:
    """Every wine gets no place; nothing else changes, the revision included."""
    write_file(data_file, 1, 1, {"revision": 7, "wines": [OLD_WINE]})

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.LOADED
    content = json.loads(data_file.read_text(encoding="utf-8"))
    assert (content["version"], content["minor_version"]) == (1, 3)
    assert content["data"] == {
        "revision": 7,
        "wines": [{**OLD_WINE, "location": None}],
        "consumption": [],
    }
    view = entry.runtime_data.view()
    assert view["revision"] == 7
    assert view["wines"][0]["location"] is None
    assert view["wines"][0]["note"] == "Kept"


@pytest.mark.parametrize(
    ("version", "minor_version", "data"),
    [
        (2, 1, {"revision": 1, "wines": []}),
        (1, 4, {"revision": 1, "wines": [], "consumption": []}),
        (1, 1, {"revision": 1, "wines": [{**OLD_WINE, "quantity": -1}]}),
    ],
    ids=["newer major", "newer minor", "invalid wine"],
)
async def test_unusable_versions_are_left_alone(
    hass: HomeAssistant, data_file: Path, version: int, minor_version: int, data: Any
) -> None:
    """A newer or broken file stops the setup and is not rewritten."""
    text = write_file(data_file, version, minor_version, data)

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert ir.async_get(hass).async_get_issue(DOMAIN, "data_unavailable")
    assert data_file.read_text(encoding="utf-8") == text


# --- Consumption log (B.8.7) ---------------------------------------------------------

ENTRY = {
    "id": "0b6b1f6e-2f5c-4e0e-9a43-3f1c7d2a9b10",
    "wine_id": OLD_WINE["id"],
    "at": "2026-12-05T20:00:00+00:00",
    "count": 1,
    "reason": "gifted",
    "note": "for Anna",
}


async def test_minor_version_2_is_migrated_to_3(
    hass: HomeAssistant, data_file: Path
) -> None:
    """From 1.2 only the empty log is added."""
    wine = {**OLD_WINE, "location": "Cellar"}
    write_file(data_file, 1, 2, {"revision": 3, "wines": [wine]})

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.LOADED
    content = json.loads(data_file.read_text(encoding="utf-8"))
    assert (content["version"], content["minor_version"]) == (1, 3)
    assert content["data"] == {"revision": 3, "wines": [wine], "consumption": []}
    assert entry.runtime_data.view()["wines"][0]["location"] == "Cellar"
    assert entry.runtime_data.consumption() == {"revision": 3, "entries": []}


async def test_current_version_keeps_the_log(
    hass: HomeAssistant, data_file: Path
) -> None:
    """A 1.3 file is read as it is and the log survives a reload."""
    wine = {**OLD_WINE, "location": None}
    write_file(
        data_file, 1, 3, {"revision": 2, "wines": [wine], "consumption": [ENTRY]}
    )

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.LOADED
    assert entry.runtime_data.consumption()["entries"] == [ENTRY]
    await entry.runtime_data.async_adjust(-1, wine_id=wine["id"])
    assert len(on_disk(data_file)["consumption"]) == 2
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert len(entry.runtime_data.consumption()["entries"]) == 2


@pytest.mark.parametrize(
    "consumption",
    [
        [{**ENTRY, "wine_id": "0b6b1f6e-2f5c-4e0e-9a43-3f1c7d2a9b11"}],
        [{**ENTRY, "reason": "spilled"}],
        [ENTRY, ENTRY],
    ],
    ids=["unknown wine", "invalid entry", "duplicate id"],
)
async def test_broken_log_is_left_alone(
    hass: HomeAssistant, data_file: Path, consumption: Any
) -> None:
    """A 1.3 file with a bad log stops the setup and is not rewritten."""
    wine = {**OLD_WINE, "location": None}
    text = write_file(
        data_file, 1, 3, {"revision": 2, "wines": [wine], "consumption": consumption}
    )

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert data_file.read_text(encoding="utf-8") == text

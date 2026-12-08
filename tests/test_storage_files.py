"""The real Store on real files, without the mocked storage of the other tests.

This guards two things the mock cannot show: how Home Assistant treats a
corrupt file, and that a failed write is noticed although
``Store.async_save`` only logs it.
"""

import json
import threading
from pathlib import Path
from typing import Any
from unittest.mock import patch

import pytest
from homeassistant.config_entries import SOURCE_USER, ConfigEntryState
from homeassistant.core import CoreState, HomeAssistant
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
    assert on_disk(data_file) == {
        "revision": 0,
        "wines": [],
        "consumption": [],
        "archive": [],
        "acquisitions": [],
        "opened": [],
    }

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
    assert (content["version"], content["minor_version"]) == (1, 7)
    assert content["data"] == {
        "revision": 7,
        "wines": [{**OLD_WINE, "location": None, **UNRESERVED, **UNTAGGED}],
        "consumption": [],
        "archive": [],
        "acquisitions": [],
        "opened": [],
    }
    view = entry.runtime_data.view()
    assert view["revision"] == 7
    assert view["wines"][0]["location"] is None
    assert view["wines"][0]["note"] == "Kept"


@pytest.mark.parametrize(
    ("version", "minor_version", "data"),
    [
        (2, 1, {"revision": 1, "wines": []}),
        (
            1,
            8,
            {
                "revision": 1,
                "wines": [],
                "consumption": [],
                "archive": [],
                "acquisitions": [],
                "opened": [],
            },
        ),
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
    "value_cents": 1250,
    "reason": "gifted",
    "note": "for Anna",
    "rating": 4,
}
CURRENT_ENTRY = {**ENTRY, "user_id": "abc123"}
# What 1.5 adds to every wine and archived wine.
UNRESERVED = {"reserved": 0, "reserved_note": None}
# What 1.7 adds to every wine and archived wine.
UNTAGGED = {"tags": []}
# What a 1.3 file has: no value and no rating yet.
FORMAT_3_FIELDS = ("id", "wine_id", "at", "count", "reason", "note")


async def test_minor_version_2_is_migrated(
    hass: HomeAssistant, data_file: Path
) -> None:
    """From 1.2 the empty log and the empty archive are added."""
    wine = {**OLD_WINE, "location": "Cellar"}
    write_file(data_file, 1, 2, {"revision": 3, "wines": [wine]})

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.LOADED
    content = json.loads(data_file.read_text(encoding="utf-8"))
    assert (content["version"], content["minor_version"]) == (1, 7)
    assert content["data"] == {
        "revision": 3,
        "wines": [{**wine, **UNRESERVED, **UNTAGGED}],
        "consumption": [],
        "archive": [],
        "acquisitions": [],
        "opened": [],
    }
    assert entry.runtime_data.view()["wines"][0]["location"] == "Cellar"
    assert entry.runtime_data.consumption() == {"revision": 3, "entries": []}


async def test_minor_version_3_is_migrated(
    hass: HomeAssistant, data_file: Path
) -> None:
    """From 1.3 the archive is added and every entry gets its wine's value."""
    wine = {**OLD_WINE, "location": None, "value_cents": 1999}
    other = {
        **wine,
        "id": "6f1d2c3b-4a5e-4f60-8a7b-9c0d1e2f3a4c",
        "name": "No Value",
        "value_cents": None,
    }
    old_entry = {k: v for k, v in ENTRY.items() if k in FORMAT_3_FIELDS}
    second = {**old_entry, "id": "0b6b1f6e-2f5c-4e0e-9a43-3f1c7d2a9b11"}
    third = {**old_entry, "id": "0b6b1f6e-2f5c-4e0e-9a43-3f1c7d2a9b12"}
    write_file(
        data_file,
        1,
        3,
        {
            "revision": 5,
            "wines": [wine, other],
            "consumption": [old_entry, {**second, "wine_id": other["id"]}, third],
        },
    )

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.LOADED
    content = json.loads(data_file.read_text(encoding="utf-8"))
    assert (content["version"], content["minor_version"]) == (1, 7)
    assert content["data"]["archive"] == []
    assert content["data"]["acquisitions"] == []
    assert content["data"]["opened"] == []
    assert content["data"]["revision"] == 5
    assert content["data"]["wines"] == [
        {**wine, **UNRESERVED, **UNTAGGED},
        {**other, **UNRESERVED, **UNTAGGED},
    ]
    assert [e["value_cents"] for e in content["data"]["consumption"]] == [
        1999,
        None,
        1999,
    ]
    assert [e["note"] for e in content["data"]["consumption"]] == ["for Anna"] * 3
    assert [e["rating"] for e in content["data"]["consumption"]] == [None] * 3
    assert [e["user_id"] for e in content["data"]["consumption"]] == [None] * 3
    assert entry.runtime_data.view()["revision"] == 5


# What 1.4 has: no reservation and no user yet.
FORMAT_4_WINE = {**OLD_WINE, "location": None, "value_cents": 1250}
ARCHIVED_WINE = {
    **FORMAT_4_WINE,
    "id": "6f1d2c3b-4a5e-4f60-8a7b-9c0d1e2f3a4c",
    "name": "Archived",
    "quantity": 0,
}
ARCHIVED_ENTRY = {
    **ENTRY,
    "id": "0b6b1f6e-2f5c-4e0e-9a43-3f1c7d2a9b11",
    "wine_id": ARCHIVED_WINE["id"],
}


async def test_minor_version_4_is_migrated_to_5(
    hass: HomeAssistant, data_file: Path
) -> None:
    """Wines and archive get no reservation, entries no user; nothing else."""
    write_file(
        data_file,
        1,
        4,
        {
            "revision": 9,
            "wines": [FORMAT_4_WINE],
            "consumption": [ENTRY, ARCHIVED_ENTRY],
            "archive": [ARCHIVED_WINE],
        },
    )

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.LOADED
    content = json.loads(data_file.read_text(encoding="utf-8"))
    assert (content["version"], content["minor_version"]) == (1, 7)
    assert content["data"] == {
        "revision": 9,
        "wines": [{**FORMAT_4_WINE, **UNRESERVED, **UNTAGGED}],
        "consumption": [
            {**ENTRY, "user_id": None},
            {**ARCHIVED_ENTRY, "user_id": None},
        ],
        "archive": [{**ARCHIVED_WINE, **UNRESERVED, **UNTAGGED}],
        "acquisitions": [],
        "opened": [],
    }
    assert entry.runtime_data.view()["summary"]["reserved_bottles"] == 0
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert len(entry.runtime_data.consumption()["entries"]) == 2


async def test_minor_version_5_is_migrated_to_6(
    hass: HomeAssistant, data_file: Path
) -> None:
    """The acquisition log is added empty; nothing else changes (B.8.10)."""
    wine = {**FORMAT_4_WINE, **UNRESERVED}
    archived = {**ARCHIVED_WINE, **UNRESERVED}
    entries = [
        {**ENTRY, "user_id": "abc123"},
        {**ARCHIVED_ENTRY, "user_id": None},
    ]
    document = {
        "revision": 11,
        "wines": [wine],
        "consumption": entries,
        "archive": [archived],
    }
    write_file(data_file, 1, 5, document)

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.LOADED
    content = json.loads(data_file.read_text(encoding="utf-8"))
    assert (content["version"], content["minor_version"]) == (1, 7)
    assert content["data"] == {
        **document,
        "wines": [{**wine, **UNTAGGED}],
        "archive": [{**archived, **UNTAGGED}],
        "acquisitions": [],
        "opened": [],
    }
    assert entry.runtime_data.acquisitions() == {"revision": 11, "entries": []}
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert len(entry.runtime_data.consumption()["entries"]) == 2


async def test_broken_minor_version_5_file_is_left_alone(
    hass: HomeAssistant, data_file: Path
) -> None:
    """A 1.5 file that is not valid is not migrated."""
    wine = {**FORMAT_4_WINE, **UNRESERVED, "quantity": -1}
    text = write_file(
        data_file,
        1,
        5,
        {"revision": 2, "wines": [wine], "consumption": [], "archive": []},
    )

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert data_file.read_text(encoding="utf-8") == text


@pytest.mark.parametrize(
    "changes",
    [
        {"wines": [{**FORMAT_4_WINE, "quantity": -1}]},
        {"consumption": [{**ENTRY, "rating": 6}]},
        {"archive": {}},
    ],
    ids=["invalid wine", "invalid entry", "invalid archive"],
)
async def test_broken_minor_version_4_file_is_left_alone(
    hass: HomeAssistant, data_file: Path, changes: dict[str, Any]
) -> None:
    """The result of the migration is checked before anything is written."""
    data = {
        "revision": 2,
        "wines": [FORMAT_4_WINE],
        "consumption": [ENTRY],
        "archive": [],
    }
    text = write_file(data_file, 1, 4, {**data, **changes})

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert data_file.read_text(encoding="utf-8") == text


async def test_more_reserved_than_stored_is_left_alone(
    hass: HomeAssistant, data_file: Path
) -> None:
    """A 1.5 file with an impossible reservation is not repaired silently."""
    wine = {**FORMAT_4_WINE, "reserved": 5, "reserved_note": None}
    text = write_file(
        data_file,
        1,
        5,
        {"revision": 2, "wines": [wine], "consumption": [], "archive": []},
    )

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert ir.async_get(hass).async_get_issue(DOMAIN, "data_unavailable")
    assert data_file.read_text(encoding="utf-8") == text


async def test_broken_minor_version_3_file_is_left_alone(
    hass: HomeAssistant, data_file: Path
) -> None:
    """A 1.3 file with an unknown wine in the log is not migrated."""
    wine = {**OLD_WINE, "location": None}
    text = write_file(
        data_file,
        1,
        3,
        {
            "revision": 2,
            "wines": [wine],
            "consumption": [
                {
                    **{k: v for k, v in ENTRY.items() if k in FORMAT_3_FIELDS},
                    "wine_id": "0b6b1f6e-2f5c-4e0e-9a43-3f1c7d2a9b99",
                }
            ],
        },
    )

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert data_file.read_text(encoding="utf-8") == text


async def test_archive_is_written_and_survives_a_reload(
    hass: HomeAssistant, data_file: Path
) -> None:
    """An archived wine reaches the file and comes back after a reload."""
    entry = await set_up(hass, {CONF_CREATE_EMPTY: True})
    inventory = entry.runtime_data
    created = await inventory.async_create({"name": "Disk", "quantity": 1})
    await inventory.async_adjust(-1, wine_id=created["wine_id"])
    revision = inventory.view()["revision"]
    result = await inventory.async_delete(revision, created["wine_id"])

    assert result["archived"] is True
    assert [w["id"] for w in on_disk(data_file)["archive"]] == [created["wine_id"]]
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert entry.runtime_data.view()["wines"] == []
    history = await entry.runtime_data.async_history()
    assert [e["wine"]["archived"] for e in history["entries"]] == [True]


@pytest.mark.parametrize(
    "archive",
    [
        {},
        [{**OLD_WINE, "location": None, "quantity": 1}],
        [{**OLD_WINE, "location": None, "id": "6f1d2c3b-4a5e-4f60-8a7b-9c0d1e2f3a00"}],
    ],
    ids=["not a list", "not empty", "no entry"],
)
async def test_broken_archive_is_left_alone(
    hass: HomeAssistant, data_file: Path, archive: Any
) -> None:
    """A 1.4 file with a bad archive stops the setup and is not rewritten."""
    text = write_file(
        data_file,
        1,
        4,
        {"revision": 2, "wines": [], "consumption": [], "archive": archive},
    )

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert ir.async_get(hass).async_get_issue(DOMAIN, "data_unavailable")
    assert data_file.read_text(encoding="utf-8") == text


async def test_current_version_keeps_the_log(
    hass: HomeAssistant, data_file: Path
) -> None:
    """A 1.5 file is read as it is and the log survives a reload."""
    wine = {**OLD_WINE, "location": None, **UNRESERVED}
    write_file(
        data_file,
        1,
        5,
        {"revision": 2, "wines": [wine], "consumption": [CURRENT_ENTRY], "archive": []},
    )

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.LOADED
    assert entry.runtime_data.consumption()["entries"] == [CURRENT_ENTRY]
    await entry.runtime_data.async_adjust(-1, wine_id=wine["id"])
    assert len(on_disk(data_file)["consumption"]) == 2
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert len(entry.runtime_data.consumption()["entries"]) == 2


@pytest.mark.parametrize(
    "consumption",
    [
        [{**CURRENT_ENTRY, "wine_id": "0b6b1f6e-2f5c-4e0e-9a43-3f1c7d2a9b11"}],
        [{**CURRENT_ENTRY, "reason": "spilled"}],
        [CURRENT_ENTRY, CURRENT_ENTRY],
        [{**CURRENT_ENTRY, "rating": 6}],
        [{k: v for k, v in CURRENT_ENTRY.items() if k != "rating"}],
        [ENTRY],
        [{**CURRENT_ENTRY, "user_id": "x" * 65}],
    ],
    ids=[
        "unknown wine",
        "invalid entry",
        "duplicate id",
        "invalid rating",
        "missing rating",
        "missing user",
        "user too long",
    ],
)
async def test_broken_log_is_left_alone(
    hass: HomeAssistant, data_file: Path, consumption: Any
) -> None:
    """A 1.5 file with a bad log stops the setup and is not rewritten."""
    wine = {**OLD_WINE, "location": None, **UNRESERVED}
    text = write_file(
        data_file,
        1,
        5,
        {"revision": 2, "wines": [wine], "consumption": consumption, "archive": []},
    )

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert data_file.read_text(encoding="utf-8") == text


async def test_loading_and_restoring_check_the_data_off_the_event_loop(
    hass: HomeAssistant, data_file: Path
) -> None:
    """F-132: the full check of a load and of a restore runs in an executor."""
    from custom_components.wine_inventory import backup, inventory

    threads: list[int] = []
    original = inventory.validate_log

    def recording(*args: Any, **kwargs: Any) -> Any:
        threads.append(threading.get_ident())
        return original(*args, **kwargs)

    first = await set_up(hass, {CONF_CREATE_EMPTY: True})
    text = first.runtime_data.export()["json"]
    await hass.config_entries.async_unload(first.entry_id)
    with (
        patch.object(inventory, "validate_log", recording),
        patch.object(backup, "validate_log", recording),
    ):
        entry = await set_up(hass, {})
        assert entry.state is ConfigEntryState.LOADED
        loaded = list(threads)
        threads.clear()
        await entry.runtime_data.async_restore(0, text, confirmed=True)

    loop_thread = threading.get_ident()
    assert loaded and threads
    assert loop_thread not in loaded
    assert loop_thread not in threads


async def test_a_change_while_stopping_is_written_before_it_is_reported(
    hass: HomeAssistant, data_file: Path
) -> None:
    """F-133: Store only queues a save while stopping; it is written at once."""
    entry = await set_up(hass, {CONF_CREATE_EMPTY: True})
    inventory = entry.runtime_data
    hass.set_state(CoreState.stopping)

    await inventory.async_create({"name": "Last", "quantity": 2})

    assert [wine["name"] for wine in on_disk(data_file)["wines"]] == ["Last"]

    before = data_file.read_bytes()
    with (
        patch(ATOMIC_WRITE, side_effect=WriteError("disk full")),
        pytest.raises(InventoryError) as caught,
    ):
        await inventory.async_create({"name": "Lost", "quantity": 1})

    assert caught.value.code == "storage_error"
    assert data_file.read_bytes() == before
    hass.set_state(CoreState.running)


async def test_minor_version_6_is_migrated_to_7(
    hass: HomeAssistant, data_file: Path
) -> None:
    """Every wine and archived wine gets no tags, and there are no open bottles."""
    wine = {**FORMAT_4_WINE, **UNRESERVED}
    archived = {**ARCHIVED_WINE, **UNRESERVED}
    document = {
        "revision": 12,
        "wines": [wine],
        "consumption": [
            {**ENTRY, "user_id": "abc123"},
            {**ARCHIVED_ENTRY, "user_id": None},
        ],
        "archive": [archived],
        "acquisitions": [],
    }
    write_file(data_file, 1, 6, document)

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.LOADED
    content = json.loads(data_file.read_text(encoding="utf-8"))
    assert (content["version"], content["minor_version"]) == (1, 7)
    assert content["data"] == {
        **document,
        "wines": [{**wine, **UNTAGGED}],
        "archive": [{**archived, **UNTAGGED}],
        "opened": [],
    }
    view = entry.runtime_data.view()
    assert view["revision"] == 12
    assert view["wines"][0]["tags"] == []
    assert view["wines"][0]["open_bottles"] == []
    assert (view["summary"]["open_bottles"], view["summary"]["open_overdue"]) == (0, 0)


async def test_broken_minor_version_6_file_is_left_alone(
    hass: HomeAssistant, data_file: Path
) -> None:
    """An invalid wine stops the migration and the file stays as it is."""
    broken = {**FORMAT_4_WINE, **UNRESERVED, "quantity": -1}
    text = write_file(
        data_file,
        1,
        6,
        {
            "revision": 1,
            "wines": [broken],
            "consumption": [],
            "archive": [],
            "acquisitions": [],
        },
    )

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert data_file.read_text(encoding="utf-8") == text

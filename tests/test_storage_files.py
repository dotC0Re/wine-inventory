"""The real Store on real files, without the mocked storage of the other tests.

This guards two things the mock cannot show: how Home Assistant treats a
corrupt file, and that a failed write is noticed although
``Store.async_save`` only logs it.
"""

import json
import threading
import uuid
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
from custom_components.wine_inventory.errors import InventoryError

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
    """T-17: every change is written immediately and survives a reload.

    An archived wine reaches the file and comes back as well.
    """
    entry = await set_up(hass, {CONF_CREATE_EMPTY: True})
    assert on_disk(data_file) == {
        "revision": 0,
        "wines": [],
        "consumption": [],
        "archive": [],
        "acquisitions": [],
        "opened": [],
    }
    inventory = entry.runtime_data

    created = await inventory.async_create({"name": "Disk", "quantity": 3})
    await inventory.async_adjust(-1, wine_id=created["wine_id"])
    assert on_disk(data_file)["wines"][0]["quantity"] == 2

    gone = (await inventory.async_create({"name": "Gone", "quantity": 1}))["wine_id"]
    await inventory.async_adjust(-1, wine_id=gone)
    result = await inventory.async_delete(inventory.view()["revision"], gone)
    assert result["archived"] is True
    assert [w["id"] for w in on_disk(data_file)["archive"]] == [gone]

    assert await hass.config_entries.async_reload(entry.entry_id)
    assert [w["quantity"] for w in entry.runtime_data.view()["wines"]] == [2]
    history = await entry.runtime_data.async_history()
    assert [e["wine"]["archived"] for e in history["entries"]] == [True, False]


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


# --- Files of other versions (B.8.12) ----------------------------------------

# A wine without the fields that came after format 1: only a file below the
# baseline can have this shape, so it must never be read.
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


# --- Storage minor versions 7 (the baseline) and 8 (B.8.12, B.8.14) ----------------

# What a file of the baseline stores for the wine above.
UNRESERVED = {"reserved": 0, "reserved_note": None}
UNTAGGED = {"tags": []}
BASELINE_WINE = {**OLD_WINE, "location": None, **UNRESERVED, **UNTAGGED}
BASELINE = {
    "revision": 7,
    "wines": [BASELINE_WINE],
    "consumption": [],
    "archive": [],
    "acquisitions": [],
    "opened": [],
}


# What a file of the current version stores for the same wine: counted_at is new.
COUNTED_WINE = {**BASELINE_WINE, "counted_at": "2026-12-02T10:00:00+00:00"}
CURRENT = {**BASELINE, "wines": [{**BASELINE_WINE, "counted_at": None}]}


async def test_minor_version_7_is_upgraded_to_8(
    hass: HomeAssistant, data_file: Path
) -> None:
    """The step 7 to 8 adds counted_at (null) to every wine, wines and archive."""
    archived = {**BASELINE_WINE, "id": str(uuid.uuid4()), "quantity": 0}
    entry_log = {
        "id": str(uuid.uuid4()),
        "wine_id": archived["id"],
        "at": "2026-12-01T10:00:00+00:00",
        "count": 1,
        "value_cents": None,
        "reason": "drunk",
        "note": None,
        "rating": None,
        "user_id": None,
    }
    write_file(
        data_file,
        1,
        7,
        {**BASELINE, "archive": [archived], "consumption": [entry_log]},
    )

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.LOADED
    view = entry.runtime_data.view()
    assert view["revision"] == 7
    assert view["wines"][0]["note"] == "Kept"
    assert view["wines"][0]["counted_at"] is None
    stored = json.loads(data_file.read_text(encoding="utf-8"))
    assert stored["minor_version"] == 8
    assert stored["data"]["wines"][0]["counted_at"] is None
    assert [wine["counted_at"] for wine in stored["data"]["archive"]] == [None]


async def test_minor_version_8_is_loaded_and_not_rewritten(
    hass: HomeAssistant, data_file: Path
) -> None:
    """The current version needs no step: the file is read as it is."""
    text = write_file(data_file, 1, 8, {**BASELINE, "wines": [COUNTED_WINE]})

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.LOADED
    assert data_file.read_text(encoding="utf-8") == text
    view = entry.runtime_data.view()
    assert view["wines"][0]["counted_at"] == "2026-12-02T10:00:00+00:00"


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


# --- Unusable files ----------------------------------------------------------------


@pytest.mark.parametrize(
    ("version", "minor_version", "data"),
    [
        (2, 1, {"revision": 1, "wines": []}),
        (1, 9, CURRENT),
        # Older than the baseline: the steps were dropped, the file is not guessed.
        (1, 6, {"revision": 1, "wines": [], "consumption": [], "archive": []}),
        (1, 1, {"revision": 1, "wines": [OLD_WINE]}),
        (1, 0, BASELINE),
        (1, 7, {**BASELINE, "wines": [{**BASELINE_WINE, "quantity": -1}]}),
        # Format 7 has no counted_at: a file that has it is not guessed (F-74).
        (1, 7, {**BASELINE, "wines": [COUNTED_WINE]}),
        # Format 8 has it in every wine, also in the archive.
        (1, 8, BASELINE),
        (1, 8, {**CURRENT, "wines": [{**BASELINE_WINE, "counted_at": "yesterday"}]}),
    ],
    ids=[
        "newer major",
        "newer minor",
        "minor 6 before the baseline",
        "minor 1 before the baseline",
        "minor 0",
        "minor 7 invalid wine",
        "minor 7 with counted_at",
        "minor 8 without counted_at",
        "minor 8 invalid counted_at",
    ],
)
async def test_unusable_file_is_left_alone(
    hass: HomeAssistant, data_file: Path, version: int, minor_version: int, data: Any
) -> None:
    """A newer, older or invalid file stops the setup and is not rewritten.

    The migration checks the version and the data before Home Assistant writes
    its result, so the file stays as it was found and the repair issue
    ``data_unavailable`` is raised, never an empty stock. The single rules of a
    valid stock are covered by the domain tests of ``Inventory.from_dict``.
    """
    text = write_file(data_file, version, minor_version, data)

    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert ir.async_get(hass).async_get_issue(DOMAIN, "data_unavailable")
    assert data_file.read_text(encoding="utf-8") == text


async def test_an_older_minor_version_is_named_in_the_error(
    hass: HomeAssistant, data_file: Path
) -> None:
    """The log says which version was found and where to restore it."""
    from custom_components.wine_inventory.storage import (
        STORAGE_MINOR_VERSION,
        InventoryStorage,
        StorageUnreadableError,
    )

    write_file(data_file, 1, 6, {"revision": 1, "wines": []})

    with pytest.raises(StorageUnreadableError) as caught:
        await InventoryStorage(hass).async_load()

    assert "1.6" in str(caught.value)
    assert "0.12.5" in str(caught.value)
    assert STORAGE_MINOR_VERSION == 8

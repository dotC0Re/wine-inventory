"""The contract of B.8.1 over a real WebSocket (B.10: T-xx)."""

import asyncio
import json
import uuid
from typing import Any
from unittest.mock import patch

import pytest
from homeassistant.auth.const import GROUP_ID_READ_ONLY, GROUP_ID_USER
from homeassistant.core import HomeAssistant
from homeassistant.util.file import WriteError
from pytest_homeassistant_custom_component.common import (
    CLIENT_ID,
    MockConfigEntry,
    MockUser,
)

from custom_components.wine_inventory.storage import InventoryStorage

WRITE = "homeassistant.helpers.storage.Store._async_write_data"


def stored(hass_storage: dict[str, Any], key: str = "data") -> dict[str, Any]:
    """Return what the Store holds for a key."""
    return hass_storage[f"wine_inventory.{key}"]["data"]


async def token_for(hass: HomeAssistant, group_id: str) -> str:
    """Create a user in a group and return an access token."""
    group = await hass.auth.async_get_group(group_id)
    user = MockUser(name=f"user of {group_id}", groups=[group]).add_to_hass(hass)
    refresh_token = await hass.auth.async_create_refresh_token(user, CLIENT_ID)
    return hass.auth.async_create_access_token(refresh_token)


def slow_saves():
    """Make saving take a while, so that unprotected changes would overlap."""
    original = InventoryStorage.async_save

    async def slow(self, stock):
        await asyncio.sleep(0.02)
        await original(self, stock)

    return patch.object(InventoryStorage, "async_save", slow)


async def test_first_setup_creates_an_empty_stock(
    entry: MockConfigEntry, connect, hass_storage
) -> None:
    """The empty stock exists on disk and the first-setup marker is gone."""
    panel = await connect()

    assert stored(hass_storage) == {
        "revision": 0,
        "wines": [],
        "consumption": [],
        "archive": [],
        "acquisitions": [],
        "opened": [],
    }
    assert hass_storage["wine_inventory.data"]["version"] == 1
    assert entry.data == {}
    listed = await panel.ok("list")
    assert (listed["revision"], listed["wines"]) == (0, [])


async def test_create_and_list(
    hass: HomeAssistant, entry, connect, freezer, hass_storage
) -> None:
    """T-01: name and quantity are enough; the result follows B.8.1."""
    await hass.config.async_set_time_zone("Europe/Berlin")
    # Sign in first: the access token is only valid around the real time.
    panel = await connect()
    freezer.move_to("2027-06-01T12:00:00+00:00")

    result = await panel.ok("create", wine={"name": "Test Red", "quantity": 2})

    assert set(result) == {"revision", "wine_id", "acquisition_id"}
    assert result["revision"] == 1
    assert uuid.UUID(result["wine_id"]).version == 4
    listed = await panel.ok("list")
    assert set(listed) == {"revision", "as_of_year", "wines", "summary"}
    assert listed["as_of_year"] == 2027
    assert listed["wines"] == [
        {
            "id": result["wine_id"],
            "name": "Test Red",
            "producer": None,
            "vintage": None,
            "vintage_kind": "unknown",
            "wine_type": "unknown",
            "bottle_size_ml": 750,
            "quantity": 2,
            "value_cents": None,
            "drink_from": None,
            "drink_until": None,
            "maturity_source": "unknown",
            "region": None,
            "grape": None,
            "note": None,
            "location": None,
            "tags": [],
            "reserved": 0,
            "reserved_note": None,
            "added_at": "2027-06-01T12:00:00+00:00",
            "updated_at": "2027-06-01T12:00:00+00:00",
            "status": "unknown",
            "open_bottles": [],
        }
    ]
    assert listed["summary"] == {
        "bottles": 2,
        "priority_bottles": 0,
        "reserved_bottles": 0,
        "value_cents": 0,
        "unvalued_bottles": 2,
        "active_wines": 1,
        "open_bottles": 0,
        "open_overdue": 0,
    }
    # The status is computed, never stored.
    assert "status" not in stored(hass_storage)["wines"][0]


async def test_plus_and_minus(entry, connect) -> None:
    """T-02: one bottle per booking; minus is refused at zero."""
    panel = await connect()
    wine_id = await panel.add()

    added = await panel.ok("adjust", wine_id=wine_id, delta=1)
    assert uuid.UUID(added.pop("acquisition_id")).version == 4
    assert added == {
        "revision": 2,
        "wine_id": wine_id,
        "quantity": 2,
        "undo": True,
    }
    await panel.ok("adjust", wine_id=wine_id, delta=-1)
    await panel.ok("adjust", wine_id=wine_id, delta=-1)
    error = await panel.error_response(
        "invalid_input", "adjust", wine_id=wine_id, delta=-1
    )

    assert error["message"] == "Not enough bottles: the stock is 0."
    assert error["translation_key"] == "quantity_below_zero"
    assert error["translation_domain"] == "wine_inventory"
    assert error["translation_placeholders"] == {"quantity": 0}
    assert (await panel.wine(wine_id))["quantity"] == 0
    assert await panel.revision() == 4


@pytest.mark.parametrize(
    ("start", "successes", "left"),
    [(6, 2, 4), (1, 1, 0)],
    ids=["T-03", "T-04"],
)
async def test_simultaneous_removals(
    entry, connect, hass_storage, start: int, successes: int, left: int
) -> None:
    """T-03, T-04: bookings run one after the other, without a revision check."""
    first, second = await connect(), await connect()
    wine_id = await first.add(quantity=start)

    with slow_saves():
        responses = await asyncio.gather(
            first.send("adjust", wine_id=wine_id, delta=-1),
            second.send("adjust", wine_id=wine_id, delta=-1),
        )

    assert sum(response["success"] for response in responses) == successes
    assert all(
        response["error"]["code"] == "invalid_input"
        for response in responses
        if not response["success"]
    )
    assert (await first.wine(wine_id))["quantity"] == left
    assert stored(hass_storage)["wines"][0]["quantity"] == left
    assert await first.revision() == 1 + successes


@pytest.mark.parametrize("value", [-1, 1.5, "2", None, True, 1001])
async def test_invalid_quantities(entry, connect, value: Any) -> None:
    """T-05: every way in refuses bad quantities and changes nothing."""
    panel = await connect()
    wine_id = await panel.add(quantity=3)

    await panel.error(
        "invalid_input", "create", wine={"name": "Other", "quantity": value}
    )
    await panel.error(
        "invalid_input", "set_quantity", revision=1, wine_id=wine_id, quantity=value
    )
    if value != -1:  # -1 is a valid booking
        await panel.error("invalid_input", "adjust", wine_id=wine_id, delta=value)

    listed = await panel.ok("list")
    assert listed["revision"] == 1
    assert [wine["quantity"] for wine in listed["wines"]] == [3]


@pytest.mark.parametrize(
    ("command", "payload"),
    [
        ("create", {}),
        ("create", {"wine": "Red"}),
        ("create", {"wine": {"name": "a", "quantity": 1}, "confirm_duplicate": 1}),
        ("save", {"revision": 1, "wine_id": "x"}),
        ("save", {"wine_id": "x", "fields": {}}),
        ("adjust", {"delta": 1}),
        ("adjust", {"wine_id": 5, "delta": 1}),
        ("set_quantity", {"wine_id": "x", "quantity": 1}),
        ("delete", {"revision": "1", "wine_id": "x"}),
        ("undo", {}),
        ("restore", {"revision": 1, "json": "{}"}),
        ("restore", {"revision": 1, "json": "{}", "confirmed": "yes"}),
        ("restore", {"revision": 1, "confirmed": True}),
    ],
)
async def test_missing_or_mistyped_payload(
    entry, connect, command: str, payload: dict[str, Any]
) -> None:
    """Bad payloads are answered with the contract's error code."""
    panel = await connect()
    wine_id = await panel.add()
    if payload.get("wine_id") == "x":
        payload = {**payload, "wine_id": wine_id}

    message = await panel.error("invalid_input", command, **payload)

    assert message
    assert await panel.revision() == 1


@pytest.mark.parametrize(
    ("command", "payload", "code", "key", "placeholders"),
    [
        (
            "create",
            {"wine": {"name": "a", "quantity": 1, "bottle_size_ml": 5}},
            "invalid_input",
            "invalid_integer",
            {"field": "bottle_size_ml", "min": 50, "max": 30000},
        ),
        (
            "create",
            {"wine": {"quantity": 1}},
            "invalid_input",
            "field_required",
            {"field": "name"},
        ),
        (
            "create",
            {"wine": {"name": "a" * 161, "quantity": 1}},
            "invalid_input",
            "text_too_long",
            {"field": "name", "max": 160},
        ),
        (
            "create",
            {"wine": {"name": "a", "quantity": 1}, "confirm_duplicate": 1},
            "invalid_input",
            "flag_required",
            {"field": "confirm_duplicate"},
        ),
        (
            "save",
            {"revision": 0, "wine_id": "{id}", "fields": {}},
            "conflict",
            "conflict",
            None,
        ),
        ("undo", {"revision": 1}, "undo_unavailable", "undo_unavailable", None),
        (
            "delete",
            {"revision": 1, "wine_id": "{id}"},
            "invalid_input",
            "delete_needs_empty",
            None,
        ),
        (
            "adjust",
            {"wine_id": "nope", "delta": 1},
            "not_found",
            "wine_not_found",
            None,
        ),
        (
            "restore",
            {"revision": 1, "json": "{}", "confirmed": True},
            "invalid_input",
            "backup_unknown_format",
            None,
        ),
    ],
)
async def test_errors_carry_a_translation(
    entry,
    connect,
    command: str,
    payload: dict[str, Any],
    code: str,
    key: str,
    placeholders: dict[str, Any] | None,
) -> None:
    """Every error names a translation, so the panel can localize it."""
    panel = await connect()
    wine_id = await panel.add()
    payload = {
        name: wine_id if value == "{id}" else value for name, value in payload.items()
    }

    error = await panel.error_response(code, command, **payload)

    assert error["message"].isascii()
    assert error["translation_key"] == key
    assert error["translation_domain"] == "wine_inventory"
    assert error.get("translation_placeholders") == placeholders


async def test_unknown_wine(entry, connect) -> None:
    """A wine that does not exist is not found."""
    panel = await connect()
    missing = str(uuid.uuid4())

    for command, payload in (
        ("adjust", {"delta": 1}),
        ("save", {"revision": 0, "fields": {}}),
        ("set_quantity", {"revision": 0, "quantity": 1}),
        ("delete", {"revision": 0}),
    ):
        await panel.error("not_found", command, wine_id=missing, **payload)


async def test_save_and_stale_revision(entry, connect) -> None:
    """T-06: an outdated editor gets a conflict; confirming again works."""
    editor, other = await connect(), await connect()
    wine_id = await editor.add(quantity=3)
    seen = await editor.revision()
    await other.ok("adjust", wine_id=wine_id, delta=-1)
    changes = {"note": "my input", "value_cents": 1500}

    for command, payload in (
        ("save", {"fields": changes}),
        ("set_quantity", {"quantity": 9}),
        ("delete", {}),
    ):
        await editor.error(
            "conflict", command, revision=seen, wine_id=wine_id, **payload
        )
    await editor.error("conflict", "restore", revision=seen, json="{}", confirmed=True)
    assert (await editor.wine(wine_id))["note"] is None

    current = await editor.revision()
    result = await editor.ok("save", revision=current, wine_id=wine_id, fields=changes)

    assert result == {"revision": current + 1}
    wine = await editor.wine(wine_id)
    assert (wine["note"], wine["value_cents"], wine["quantity"]) == (
        "my input",
        1500,
        2,
    )


async def test_save_never_changes_the_quantity(entry, connect) -> None:
    """B.5.1: quantity is not a field of save."""
    panel = await connect()
    wine_id = await panel.add(quantity=3)

    await panel.error(
        "invalid_input", "save", revision=1, wine_id=wine_id, fields={"quantity": 5}
    )

    assert (await panel.wine(wine_id))["quantity"] == 3


async def test_set_quantity(entry, connect) -> None:
    """The counted quantity replaces the old one."""
    panel = await connect()
    wine_id = await panel.add(quantity=3)

    assert await panel.ok("set_quantity", revision=1, wine_id=wine_id, quantity=11) == {
        "revision": 2,
        "wine_id": wine_id,
        "quantity": 11,
        "undo": True,
    }


async def test_empty_wine_is_kept_and_restocked(entry, connect) -> None:
    """T-07: the same wine after the last bottle and a new delivery."""
    panel = await connect()
    wine_id = await panel.add()

    await panel.ok("adjust", wine_id=wine_id, delta=-1)
    assert (await panel.wine(wine_id))["quantity"] == 0
    await panel.ok("adjust", wine_id=wine_id, delta=6)

    assert (await panel.wine(wine_id))["quantity"] == 6


async def test_variants_and_duplicates(entry, connect) -> None:
    """T-08, T-09: other vintages are new wines; duplicates need consent."""
    panel = await connect()
    first = await panel.add(vintage=2019)
    second = await panel.add(vintage=2020)
    await panel.add(vintage=2020, bottle_size_ml=1500)
    same = {"name": "test  red", "vintage": 2019, "quantity": 2}

    await panel.error("duplicate", "create", wine=same)
    await panel.error(
        "duplicate", "save", revision=3, wine_id=second, fields={"vintage": 2019}
    )
    assert await panel.revision() == 3

    await panel.ok("save", revision=3, wine_id=first, fields={"note": "x"})
    await panel.ok("create", wine=same, confirm_duplicate=True)
    await panel.ok(
        "save",
        revision=5,
        wine_id=second,
        fields={"vintage": 2019},
        confirm_duplicate=True,
    )
    assert len((await panel.ok("list"))["wines"]) == 4


async def test_delete(entry, connect) -> None:
    """T-10: only a wine without bottles can be deleted."""
    panel = await connect()
    wine_id = await panel.add(quantity=1)

    await panel.error("invalid_input", "delete", revision=1, wine_id=wine_id)
    await panel.ok("adjust", wine_id=wine_id, delta=-1)

    assert await panel.ok("delete", revision=2, wine_id=wine_id) == {
        "revision": 3,
        "archived": True,
    }
    assert (await panel.ok("list"))["wines"] == []


async def test_undo_own_booking(entry, connect) -> None:
    """T-14: the own last booking can be taken back, once."""
    panel = await connect()
    wine_id = await panel.add(quantity=6)
    booked = await panel.ok("adjust", wine_id=wine_id, delta=-2)

    result = await panel.ok("undo", revision=booked["revision"])

    assert result == {"revision": 3, "wine_id": wine_id, "quantity": 6}
    await panel.error("undo_unavailable", "undo", revision=3)
    await panel.error("undo_unavailable", "undo", revision=booked["revision"])

    corrected = await panel.ok("set_quantity", revision=3, wine_id=wine_id, quantity=0)
    assert (await panel.ok("undo", revision=corrected["revision"]))["quantity"] == 6


async def test_undo_only_the_last_booking(entry, connect) -> None:
    """B.8.1: only one booking per user is remembered."""
    panel = await connect()
    wine_id = await panel.add(quantity=6)
    first = await panel.ok("adjust", wine_id=wine_id, delta=-1)
    await panel.ok("adjust", wine_id=wine_id, delta=-1)

    await panel.error("undo_unavailable", "undo", revision=first["revision"])


async def test_undo_after_a_change_by_someone_else(
    hass: HomeAssistant, entry, connect
) -> None:
    """T-14: nothing may have changed, and nobody can undo for others."""
    anna = await connect()
    ben = await connect(await token_for(hass, GROUP_ID_USER))
    wine_id = await anna.add(quantity=6)
    booked = await anna.ok("adjust", wine_id=wine_id, delta=-1)

    await ben.error("undo_unavailable", "undo", revision=booked["revision"])
    other = await ben.ok("adjust", wine_id=wine_id, delta=-1)
    await anna.error("undo_unavailable", "undo", revision=booked["revision"])
    await anna.error("undo_unavailable", "undo", revision=other["revision"])

    assert (await ben.ok("undo", revision=other["revision"]))["quantity"] == 5


async def test_create_cannot_be_undone(entry, connect) -> None:
    """B.5.5: only quantity bookings can be undone."""
    panel = await connect()
    await panel.add()

    await panel.error("undo_unavailable", "undo", revision=1)


async def test_undo_and_stock_after_a_restart(
    hass: HomeAssistant, entry, connect
) -> None:
    """T-14, T-17: a restart keeps the stock and forgets the undo."""
    panel = await connect()
    wine_id = await panel.add(quantity=6)
    booked = await panel.ok("adjust", wine_id=wine_id, delta=-1)

    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()

    assert await panel.revision() == booked["revision"]
    assert (await panel.wine(wine_id))["quantity"] == 5
    await panel.error("undo_unavailable", "undo", revision=booked["revision"])


async def test_export_and_restore(entry, connect, freezer, hass_storage) -> None:
    """T-15: a round trip is identical; the replaced stock is kept."""
    panel = await connect()
    freezer.move_to("2027-03-05T12:00:00+00:00")
    await panel.add(
        name="Full",
        producer="Producer",
        vintage=2018,
        value_cents=990,
        drink_from=2024,
        drink_until=2030,
        note="two\nlines",
    )
    empty = await panel.add(name="Empty")
    await panel.ok("adjust", wine_id=empty, delta=-1)
    before = await panel.ok("list")

    exported = await panel.ok("export")

    assert set(exported) == {"json", "filename"}
    assert exported["filename"] == "wine-inventory-2027-03-05.json"
    assert json.loads(exported["json"])["format_version"] == 7

    await panel.add(name="Added later")
    booked = await panel.ok("adjust", wine_id=empty, delta=3)
    replaced = stored(hass_storage)

    result = await panel.ok(
        "restore",
        revision=booked["revision"],
        json=exported["json"],
        confirmed=True,
    )

    assert result == {"revision": booked["revision"] + 1}
    after = await panel.ok("list")
    assert after["wines"] == before["wines"]
    assert after["summary"] == before["summary"]
    assert stored(hass_storage, "pre_restore") == replaced
    assert stored(hass_storage)["revision"] == result["revision"]
    # Restore discards every undo entry.
    await panel.error("undo_unavailable", "undo", revision=booked["revision"])
    await panel.error("undo_unavailable", "undo", revision=result["revision"])


@pytest.mark.parametrize("kind", ["format", "duplicate_id", "limit", "syntax"])
async def test_invalid_restore_changes_nothing(
    entry, connect, hass_storage, kind: str
) -> None:
    """T-16: the whole document is checked before anything is written."""
    panel = await connect()
    await panel.add()
    await panel.add(name="Second")
    document = json.loads((await panel.ok("export"))["json"])
    if kind == "format":
        document["format_version"] = 8
    elif kind == "duplicate_id":
        document["wines"][1]["id"] = document["wines"][0]["id"]
    elif kind == "limit":
        document["wines"][1]["quantity"] = 1001
    text = "{" if kind == "syntax" else json.dumps(document)
    before = stored(hass_storage)

    await panel.error("invalid_input", "restore", revision=2, json=text, confirmed=True)

    assert stored(hass_storage) == before
    assert "wine_inventory.pre_restore" not in hass_storage
    assert await panel.revision() == 2


async def test_save_failure(hass: HomeAssistant, entry, connect, hass_storage) -> None:
    """T-18: the error is reported and the stored state stays in force."""
    panel, watcher = await connect(), await connect()
    wine_id = await panel.add(quantity=6)
    booked = await panel.ok("adjust", wine_id=wine_id, delta=-1)
    await watcher.ok("subscribe")
    before = stored(hass_storage)

    with patch(WRITE, side_effect=WriteError("disk full")):
        for command, payload in (
            ("adjust", {"delta": -1}),
            ("set_quantity", {"revision": 2, "quantity": 1}),
            ("save", {"revision": 2, "fields": {"note": "lost"}}),
            ("undo", {"revision": 2}),
        ):
            if command != "undo":
                payload["wine_id"] = wine_id
            await panel.error("storage_error", command, **payload)
        await panel.error(
            "storage_error", "create", wine={"name": "Lost", "quantity": 1}
        )

    assert stored(hass_storage) == before
    listed = await panel.ok("list")
    assert listed["revision"] == 2
    assert [(w["quantity"], w["note"]) for w in listed["wines"]] == [(5, None)]
    assert hass.states.get("sensor.wine_inventory_bottles").state == "5"

    # The failed undo is still available, and nobody was notified of a change.
    assert (await panel.ok("undo", revision=booked["revision"]))["quantity"] == 6
    assert (await watcher.websocket.receive_json())["event"] == {"revision": 3}


async def test_restore_needs_the_safety_copy(entry, connect, hass_storage) -> None:
    """Without the copy of the old stock nothing is restored."""
    panel = await connect()
    await panel.add()
    text = '{"format_version": 1, "wines": []}'
    before = stored(hass_storage)

    with patch(WRITE, side_effect=WriteError("disk full")):
        await panel.error(
            "storage_error", "restore", revision=1, json=text, confirmed=True
        )

    assert stored(hass_storage) == before
    assert len((await panel.ok("list"))["wines"]) == 1


async def test_subscribe(hass: HomeAssistant, entry, connect) -> None:
    """The result is null, then one event per change, also after a reload."""
    panel, watcher = await connect(), await connect()

    assert await watcher.ok("subscribe") is None
    wine_id = await panel.add()
    await panel.ok("adjust", wine_id=wine_id, delta=1)
    first = await watcher.websocket.receive_json()
    second = await watcher.websocket.receive_json()

    assert first["type"] == "event"
    assert (first["event"], second["event"]) == ({"revision": 1}, {"revision": 2})

    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    await panel.ok("adjust", wine_id=wine_id, delta=1)
    assert (await watcher.websocket.receive_json())["event"] == {"revision": 3}


async def test_read_only_user(
    hass: HomeAssistant,
    entry,
    connect,
    hass_read_only_access_token,
    hass_storage,
) -> None:
    """T-21: read-only users may look and export, nothing else."""
    admin = await connect()
    wine_id = await admin.add(quantity=3)
    reader = await connect(hass_read_only_access_token)
    before = stored(hass_storage)

    assert (await reader.ok("list"))["revision"] == 1
    exported = await reader.ok("export")
    for command, payload in (
        ("create", {"wine": {"name": "No", "quantity": 1}}),
        ("save", {"revision": 1, "wine_id": wine_id, "fields": {"note": "no"}}),
        ("adjust", {"wine_id": wine_id, "delta": -1}),
        ("set_quantity", {"revision": 1, "wine_id": wine_id, "quantity": 0}),
        ("delete", {"revision": 1, "wine_id": wine_id}),
        ("undo", {"revision": 1}),
        ("restore", {"revision": 1, "json": exported["json"], "confirmed": True}),
    ):
        await reader.error("forbidden", command, **payload)

    assert stored(hass_storage) == before
    assert await reader.ok("subscribe") is None


async def test_normal_user_may_book_but_not_restore(
    hass: HomeAssistant, entry, connect
) -> None:
    """T-21: restore is for administrators."""
    panel = await connect(await token_for(hass, GROUP_ID_USER))
    wine_id = await panel.add(quantity=3)
    await panel.ok("adjust", wine_id=wine_id, delta=-1)
    await panel.ok("save", revision=2, wine_id=wine_id, fields={"note": "ok"})
    exported = await panel.ok("export")

    await panel.error(
        "forbidden", "restore", revision=3, json=exported["json"], confirmed=True
    )
    assert await panel.revision() == 3


async def test_read_only_group_id(hass: HomeAssistant, entry, connect) -> None:
    """The real read-only group of Home Assistant is recognised."""
    panel = await connect(await token_for(hass, GROUP_ID_READ_ONLY))

    await panel.error("forbidden", "create", wine={"name": "No", "quantity": 1})


async def test_commands_while_not_loaded(hass: HomeAssistant, entry, connect) -> None:
    """After unloading, every command says so."""
    panel = await connect()
    assert await hass.config_entries.async_unload(entry.entry_id)

    await panel.error("not_found", "list")
    await panel.error("not_found", "subscribe")
    await panel.error("not_found", "create", wine={"name": "a", "quantity": 1})


async def test_cancelled_change_stays_consistent(
    hass: HomeAssistant, entry, hass_storage
) -> None:
    """A cancelled caller cannot split saving from keeping the new state."""
    inventory = entry.runtime_data

    with slow_saves():
        task = hass.async_create_task(
            inventory.async_create({"name": "Kept", "quantity": 1})
        )
        await asyncio.sleep(0.005)
        task.cancel()
        with pytest.raises(asyncio.CancelledError):
            await task
        await hass.async_block_till_done()

    assert inventory.view()["revision"] == 1
    assert stored(hass_storage)["revision"] == 1


async def test_a_thousand_variants(
    hass: HomeAssistant, connect, hass_storage, capsys
) -> None:
    """T-27: the limit holds; list and booking times are measured."""
    wines = [
        {
            "id": str(uuid.uuid4()),
            "name": f"Example Wine Number {number}",
            "producer": "Example Producer",
            "vintage": 2000 + number % 25,
            "vintage_kind": "known",
            "wine_type": "red",
            "bottle_size_ml": 750,
            "quantity": 2,
            "value_cents": 1290,
            "drink_from": 2020 + number % 10,
            "drink_until": 2030 + number % 10,
            "maturity_source": "manual",
            "region": "Example Region",
            "grape": "Example Grape",
            "note": None,
            "added_at": "2026-12-01T10:00:00+00:00",
            "updated_at": "2026-12-01T10:00:00+00:00",
        }
        for number in range(1000)
    ]
    hass_storage["wine_inventory.data"] = {
        "version": 1,
        "minor_version": 1,
        "key": "wine_inventory.data",
        "data": {"revision": 1, "wines": wines},
    }
    config_entry = MockConfigEntry(domain="wine_inventory", data={})
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    panel = await connect()

    loop = asyncio.get_running_loop()
    started = loop.time()
    listed = await panel.ok("list")
    list_ms = (loop.time() - started) * 1000
    started = loop.time()
    await panel.ok("adjust", wine_id=wines[500]["id"], delta=-1)
    adjust_ms = (loop.time() - started) * 1000
    await panel.error("invalid_input", "create", wine={"name": "x", "quantity": 1})
    exported = await panel.ok("export")
    restored = await panel.ok(
        "restore", revision=2, json=exported["json"], confirmed=True
    )

    assert listed["summary"]["bottles"] == 2000
    assert restored == {"revision": 3}
    # Targets of B.9 are 500 ms and 300 ms; the bounds allow for slow runners.
    assert list_ms < 2000
    assert adjust_ms < 1500
    with capsys.disabled():
        print(
            f"\nT-27: list {list_ms:.0f} ms, adjust {adjust_ms:.0f} ms, "
            f"export {len(exported['json'].encode()) / 1024:.0f} KiB"
        )


async def test_failures_outside_the_lock_reach_the_diagnostics(
    hass: HomeAssistant, entry, connect, hass_read_only_access_token
) -> None:
    """M-10: codes of every failed command, once, never the message."""
    inventory = entry.runtime_data
    admin = await connect()
    reader = await connect(hass_read_only_access_token)

    await reader.error("forbidden", "create", wine={"name": "No", "quantity": 1})
    await admin.error("invalid_input", "consumption", wine_id=42)
    assert list(inventory.error_codes) == ["forbidden", "invalid_input"]
    assert inventory.error_total == 2

    # A failure inside the change lock is counted once, not twice.
    await admin.error("not_found", "adjust", wine_id=str(uuid.uuid4()), delta=1)
    assert list(inventory.error_codes)[-1] == "not_found"
    assert inventory.error_total == 3


async def test_an_unexpected_error_reaches_the_diagnostics(
    hass: HomeAssistant, entry, connect
) -> None:
    """N-1: a failure that is no InventoryError is counted by its type."""
    inventory = entry.runtime_data
    admin = await connect()

    with patch.object(type(inventory), "view", side_effect=RuntimeError("secret")):
        message = await admin.error("unknown_error", "list")

    assert "secret" not in message
    assert list(inventory.error_codes) == ["RuntimeError"]
    assert inventory.error_total == 1

"""The consumption log (B.8.7, E-13)."""

import uuid
from typing import Any

import pytest
import voluptuous as vol
from homeassistant.auth.const import GROUP_ID_READ_ONLY, GROUP_ID_USER
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError

from custom_components.wine_inventory.inventory import Inventory
from custom_components.wine_inventory.model import CONSUMPTION_FIELDS, MAX_CONSUMPTION
from custom_components.wine_inventory.services import ADJUST_SCHEMA
from custom_components.wine_inventory.undo import UndoBook, UndoEntry
from custom_components.wine_inventory.validation import validate_consumption_entry

from .test_action_and_sensors import act
from .test_action_and_sensors import add as add_wine
from .test_inventory import LATER, NOW, add, rejected
from .test_websocket_api import stored, token_for

# --- Domain logic ------------------------------------------------------------------


def entry_of(**changes: Any) -> dict[str, Any]:
    """Return a valid stored entry, with changes applied."""
    entry = {
        "id": str(uuid.uuid4()),
        "wine_id": str(uuid.uuid4()),
        "at": NOW,
        "count": 1,
        "value_cents": None,
        "reason": "drunk",
        "note": None,
        "rating": None,
        "user_id": None,
    }
    return {**entry, **changes}


def test_valid_entry() -> None:
    """The note is trimmed, empty becomes null, the key order is fixed."""
    entry = entry_of(note="  for Anna ")
    checked = validate_consumption_entry(entry)

    assert tuple(checked) == CONSUMPTION_FIELDS
    assert checked["note"] == "for Anna"
    assert validate_consumption_entry(entry_of(note="  "))["note"] is None
    assert validate_consumption_entry(entry_of(note="x" * 500))["note"] == "x" * 500
    assert validate_consumption_entry(entry_of(count=1000))["count"] == 1000


@pytest.mark.parametrize(
    "entry",
    [
        entry_of(id="1"),
        entry_of(id=str(uuid.uuid1())),
        entry_of(wine_id=None),
        entry_of(at="yesterday"),
        entry_of(at="2026-12-01T10:00:00"),
        entry_of(count=0),
        entry_of(count=1001),
        entry_of(count="1"),
        entry_of(count=True),
        entry_of(count=1.0),
        entry_of(reason="spilled"),
        entry_of(reason=None),
        entry_of(note=5),
        entry_of(note="x" * 501),
        entry_of(note="two\nlines"),
        entry_of(note="tab\there"),
        {key: value for key, value in entry_of().items() if key != "note"},
        {**entry_of(), "extra": 1},
        "entry",
        None,
    ],
)
def test_invalid_entries(entry: Any) -> None:
    """Every field is checked, the key set is exact."""
    rejected("invalid_input", validate_consumption_entry, entry)


def test_adjust_logs_a_withdrawal() -> None:
    """A negative booking records one entry with the default reason."""
    stock = Inventory()
    wine_id = add(stock, quantity=5)
    other = add(stock, name="Other", quantity=5)
    entry_id = str(uuid.uuid4())

    stock.adjust(wine_id, -2, now=LATER, entry_id=entry_id)
    stock.adjust(other, -1, now=LATER, reason="gifted", note=" for Anna ")

    assert stock.consumption[0] == {
        "id": entry_id,
        "wine_id": wine_id,
        "at": LATER,
        "count": 2,
        "value_cents": None,
        "reason": "drunk",
        "note": None,
        "rating": None,
        "user_id": None,
    }
    second = stock.consumption[1]
    assert (second["wine_id"], second["count"]) == (other, 1)
    assert (second["reason"], second["note"]) == ("gifted", "for Anna")
    assert uuid.UUID(second["id"]).version == 4
    assert validate_consumption_entry(second) == second


def test_adjust_with_a_positive_delta_logs_nothing() -> None:
    """Additions are no consumption; a reason or note needs a withdrawal."""
    stock = Inventory()
    wine_id = add(stock, quantity=5)

    stock.adjust(wine_id, 2, now=LATER)
    assert stock.consumption == []

    for extra in ({"reason": "drunk"}, {"note": "x"}, {"note": ""}):
        error = rejected("invalid_input", stock.adjust, wine_id, 2, now=LATER, **extra)
        assert error.key == "reason_needs_withdrawal"
    assert stock.wines[wine_id]["quantity"] == 7


@pytest.mark.parametrize(
    ("extra", "key", "field"),
    [
        ({"reason": "spilled"}, "unknown_value", "reason"),
        ({"reason": 5}, "unknown_value", "reason"),
        ({"note": "x" * 501}, "text_too_long", "note"),
        ({"note": "a\nb"}, "control_characters", "note"),
        ({"note": 5}, "text_required", "note"),
    ],
)
def test_invalid_reason_or_note_changes_nothing(extra, key, field) -> None:
    """A bad reason or note rejects the whole booking."""
    stock = Inventory()
    wine_id = add(stock, quantity=5)

    error = rejected("invalid_input", stock.adjust, wine_id, -1, now=LATER, **extra)

    assert error.key == key
    assert error.placeholders["field"] == field
    assert stock.wines[wine_id]["quantity"] == 5
    assert stock.consumption == []


def test_failed_withdrawals_log_nothing() -> None:
    """Below zero and unknown wines leave the log alone."""
    stock = Inventory()
    wine_id = add(stock, quantity=1)

    rejected("invalid_input", stock.adjust, wine_id, -2, now=LATER)
    rejected("not_found", stock.adjust, str(uuid.uuid4()), -1, now=LATER)
    assert stock.consumption == []


def test_set_quantity_and_import_never_log() -> None:
    """A count correction and an import are not consumption."""
    stock = Inventory()
    wine_id = add(stock, quantity=5)

    stock.set_quantity(wine_id, 1, now=LATER)
    stock.import_items(
        [{"wine_id": wine_id, "add": 2}, {"wine": {"name": "New", "quantity": 1}}],
        now=LATER,
        new_id=lambda: str(uuid.uuid4()),
    )

    assert stock.consumption == []


def test_a_log_beyond_the_cap_is_unreadable() -> None:
    """Storage and export hold at most 20,000 entries."""
    stock = Inventory()
    wine_id = add(stock)
    data = stock.as_dict()
    data["consumption"] = [
        entry_of(wine_id=wine_id) for _ in range(MAX_CONSUMPTION + 1)
    ]

    error = rejected("invalid_input", Inventory.from_dict, data)
    assert error.key == "too_many_consumption"


def test_deleting_a_wine_with_history_removes_its_entries() -> None:
    """Only the entries of the deleted wine go; a wine at zero keeps its log."""
    stock = Inventory()
    gone = add(stock, name="Gone")
    kept = add(stock, name="Kept")
    stock.adjust(gone, -1, now=LATER)
    stock.adjust(kept, -1, now=LATER)

    assert [e["wine_id"] for e in stock.consumption] == [gone, kept]
    assert stock.delete(gone, with_history=True) is False

    assert [e["wine_id"] for e in stock.consumption] == [kept]
    assert gone not in stock.wines
    assert stock.archive == {}
    assert Inventory.from_dict(stock.as_dict()) == stock


def test_entries_newest_first_and_per_wine() -> None:
    """The read returns copies, newest first, of all wines or one."""
    stock = Inventory()
    one = add(stock, name="One", quantity=5)
    two = add(stock, name="Two", quantity=5)
    stock.adjust(one, -1, now=NOW)
    stock.adjust(two, -2, now=NOW)
    stock.adjust(one, -3, now=LATER)

    assert [e["count"] for e in stock.consumption_entries()] == [3, 2, 1]
    assert [e["count"] for e in stock.consumption_entries(one)] == [3, 1]
    assert stock.consumption_entries(two)[0]["wine_id"] == two
    rejected("not_found", stock.consumption_entries, str(uuid.uuid4()))
    rejected("invalid_input", stock.consumption_entries, 5)
    stock.consumption_entries()[0]["count"] = 99
    assert stock.consumption[-1]["count"] == 3


def test_update_and_delete_entries() -> None:
    """Reason and note change; the stock does not."""
    stock = Inventory()
    wine_id = add(stock, quantity=5)
    stock.adjust(wine_id, -2, now=LATER)
    entry_id = stock.consumption[0]["id"]

    stock.update_consumption(entry_id, "other", " broken ")
    assert stock.consumption[0]["reason"] == "other"
    assert stock.consumption[0]["note"] == "broken"
    stock.update_consumption(entry_id, "gifted", None)
    assert stock.consumption[0]["note"] is None
    assert stock.wines[wine_id]["quantity"] == 3

    error = rejected("invalid_input", stock.update_consumption, entry_id, "x", None)
    assert error.key == "unknown_value"
    assert stock.consumption[0]["reason"] == "gifted"
    rejected("not_found", stock.update_consumption, str(uuid.uuid4()), "drunk", None)
    rejected("invalid_input", stock.update_consumption, 5, "drunk", None)

    stock.delete_consumption(entry_id)
    assert stock.consumption == []
    assert stock.wines[wine_id]["quantity"] == 3
    error = rejected("not_found", stock.delete_consumption, entry_id)
    assert error.key == "consumption_not_found"


def test_copy_does_not_share_entries() -> None:
    """A draft that is thrown away leaves the log as it was."""
    stock = Inventory()
    wine_id = add(stock, quantity=5)
    stock.adjust(wine_id, -1, now=LATER)
    draft = stock.copy()

    draft.adjust(wine_id, -1, now=LATER)
    draft.update_consumption(draft.consumption[0]["id"], "other", "x")

    assert len(stock.consumption) == 1
    assert stock.consumption[0]["reason"] == "drunk"


def test_stored_object_checks_references() -> None:
    """Entries must be valid, unique and name a wine of the same object."""
    stock = Inventory()
    wine_id = add(stock, quantity=3)
    stock.adjust(wine_id, -1, now=LATER)
    data = stock.as_dict()
    assert Inventory.from_dict(data) == stock
    first = data["consumption"][0]
    no_id = {key: value for key, value in first.items() if key != "id"}

    for bad, key in (
        ([first, dict(first)], "duplicate_consumption_id"),
        ([{**first, "wine_id": str(uuid.uuid4())}], "consumption_wine_unknown"),
        ([{**first, "count": 0}], "invalid_integer"),
        ([no_id], "consumption_fields_missing"),
        ([{**first, "extra": 1}], "unknown_fields"),
        (["entry"], "object_required"),
        ({}, "consumption_list_required"),
    ):
        error = rejected(
            "invalid_input", Inventory.from_dict, {**data, "consumption": bad}
        )
        assert error.key == key
    for missing in ("consumption", "wines"):
        rejected(
            "invalid_input",
            Inventory.from_dict,
            {k: v for k, v in data.items() if k != missing},
        )


def test_undo_entry_carries_the_consumption_id() -> None:
    """Carrying forward moves only the matching, current undo."""
    book = UndoBook()
    entry_id = str(uuid.uuid4())
    book.record(
        "ann",
        UndoEntry(
            wine_id="w", previous_quantity=3, revision=5, consumption_id=entry_id
        ),
    )
    book.record("ben", UndoEntry(wine_id="w", previous_quantity=3, revision=5))

    book.carry_forward("ben", entry_id, 5, 6)
    book.carry_forward("ann", "other", 5, 6)
    book.carry_forward("ann", entry_id, 4, 6)
    assert book.lookup("ann", 5, 5).consumption_id == entry_id
    book.carry_forward("ann", entry_id, 5, 6)
    assert book.lookup("ann", 6, 6).revision == 6
    book.end_for_entry("ann", "other")
    book.lookup("ann", 6, 6)
    book.end_for_entry("ann", entry_id)
    rejected("undo_unavailable", book.lookup, "ann", 6, 6)
    book.lookup("ben", 5, 5)


# --- WebSocket ---------------------------------------------------------------------


async def test_adjust_logs_and_answers_with_the_entry(entry, connect) -> None:
    """A withdrawal adds consumption_id; an addition does not."""
    panel = await connect()
    wine_id = await panel.add(quantity=6)

    added = await panel.ok("adjust", wine_id=wine_id, delta=1)
    assert "consumption_id" not in added
    removed = await panel.ok("adjust", wine_id=wine_id, delta=-1)
    gifted = await panel.ok(
        "adjust", wine_id=wine_id, delta=-2, reason="gifted", note=" for Anna "
    )

    log = await panel.ok("consumption")
    assert log["revision"] == gifted["revision"]
    assert [e["id"] for e in log["entries"]] == [
        gifted["consumption_id"],
        removed["consumption_id"],
    ]
    newest, oldest = log["entries"]
    assert set(newest) == set(CONSUMPTION_FIELDS)
    assert (newest["count"], newest["reason"], newest["note"]) == (
        2,
        "gifted",
        "for Anna",
    )
    assert (oldest["count"], oldest["reason"], oldest["note"]) == (1, "drunk", None)
    assert newest["wine_id"] == wine_id


async def test_adjust_rejections(entry, connect, hass_storage) -> None:
    """Reason or note with an addition, and bad values, change nothing."""
    panel = await connect()
    wine_id = await panel.add(quantity=6)
    before = stored(hass_storage)

    error = await panel.error_response(
        "invalid_input", "adjust", wine_id=wine_id, delta=1, reason="drunk"
    )
    assert error["translation_key"] == "reason_needs_withdrawal"
    error = await panel.error_response(
        "invalid_input", "adjust", wine_id=wine_id, delta=-1, note="x" * 501
    )
    assert error["translation_placeholders"] == {"field": "note", "max": 500}

    assert stored(hass_storage) == before


async def test_undo_removes_only_the_entry_of_a_withdrawal(
    entry, connect, hass_storage
) -> None:
    """Undo of a withdrawal takes its entry back; undo of a correction keeps the log."""
    panel = await connect()
    wine_id = await panel.add(quantity=3)
    first = await panel.ok("adjust", wine_id=wine_id, delta=-1)
    booked = await panel.ok("adjust", wine_id=wine_id, delta=-1)
    assert len(stored(hass_storage)["consumption"]) == 2

    undone = await panel.ok("undo", revision=booked["revision"])

    assert undone["quantity"] == 2
    entries = (await panel.ok("consumption"))["entries"]
    assert [e["id"] for e in entries] == [first["consumption_id"]]
    assert len(stored(hass_storage)["consumption"]) == 1

    corrected = await panel.ok(
        "set_quantity", revision=await panel.revision(), wine_id=wine_id, quantity=1
    )
    await panel.ok("undo", revision=corrected["revision"])
    assert [e["id"] for e in stored(hass_storage)["consumption"]] == [
        first["consumption_id"]
    ]


async def test_update_keeps_the_own_undo(entry, connect) -> None:
    """Changing the reason of the own last withdrawal keeps its undo alive."""
    panel = await connect()
    wine_id = await panel.add(quantity=3)
    booked = await panel.ok("adjust", wine_id=wine_id, delta=-1)

    updated = await panel.ok(
        "consumption_update",
        revision=booked["revision"],
        entry_id=booked["consumption_id"],
        reason="gifted",
        note=" for Anna ",
    )

    assert updated == {"revision": booked["revision"] + 1}
    entry_now = (await panel.ok("consumption"))["entries"][0]
    assert (entry_now["reason"], entry_now["note"]) == ("gifted", "for Anna")
    await panel.error("undo_unavailable", "undo", revision=booked["revision"])
    undone = await panel.ok("undo", revision=updated["revision"])
    assert undone["quantity"] == 3
    assert (await panel.ok("consumption"))["entries"] == []


async def test_update_of_another_entry_or_by_another_user_ends_the_undo(
    hass: HomeAssistant, entry, connect
) -> None:
    """The undo moves along only for the user's own last withdrawal."""
    panel = await connect()
    wine_id = await panel.add(quantity=5)
    first = await panel.ok("adjust", wine_id=wine_id, delta=-1)
    second = await panel.ok("adjust", wine_id=wine_id, delta=-1)

    older = await panel.ok(
        "consumption_update",
        revision=second["revision"],
        entry_id=first["consumption_id"],
        reason="other",
        note=None,
    )
    await panel.error("undo_unavailable", "undo", revision=second["revision"])
    await panel.error("undo_unavailable", "undo", revision=older["revision"])

    third = await panel.ok("adjust", wine_id=wine_id, delta=-1)
    ben = await connect(await token_for(hass, GROUP_ID_USER))
    by_ben = await ben.ok(
        "consumption_update",
        revision=third["revision"],
        entry_id=third["consumption_id"],
        reason="other",
        note=None,
    )
    await panel.error("undo_unavailable", "undo", revision=by_ben["revision"])
    await ben.error("undo_unavailable", "undo", revision=by_ben["revision"])


async def test_delete_ends_the_undo_and_keeps_the_stock(entry, connect) -> None:
    """Deleting the entry of the own withdrawal ends its undo."""
    panel = await connect()
    wine_id = await panel.add(quantity=3)
    booked = await panel.ok("adjust", wine_id=wine_id, delta=-1)

    deleted = await panel.ok(
        "consumption_delete",
        revision=booked["revision"],
        entry_id=booked["consumption_id"],
    )

    assert deleted == {"revision": booked["revision"] + 1}
    assert (await panel.ok("consumption"))["entries"] == []
    assert (await panel.wine(wine_id))["quantity"] == 2
    await panel.error("undo_unavailable", "undo", revision=booked["revision"])
    await panel.error("undo_unavailable", "undo", revision=deleted["revision"])


async def test_update_and_delete_errors(entry, connect, hass_storage) -> None:
    """Conflict, unknown entry and bad values change nothing."""
    panel = await connect()
    wine_id = await panel.add(quantity=3)
    booked = await panel.ok("adjust", wine_id=wine_id, delta=-1)
    entry_id, revision = booked["consumption_id"], booked["revision"]
    before = stored(hass_storage)

    await panel.error(
        "conflict",
        "consumption_update",
        revision=revision - 1,
        entry_id=entry_id,
        reason="other",
        note=None,
    )
    await panel.error("conflict", "consumption_delete", revision=0, entry_id=entry_id)
    error = await panel.error_response(
        "not_found",
        "consumption_update",
        revision=revision,
        entry_id=str(uuid.uuid4()),
        reason="other",
        note=None,
    )
    assert error["translation_key"] == "consumption_not_found"
    await panel.error(
        "not_found",
        "consumption_delete",
        revision=revision,
        entry_id=str(uuid.uuid4()),
    )
    await panel.error(
        "invalid_input",
        "consumption_update",
        revision=revision,
        entry_id=entry_id,
        reason="spilled",
        note=None,
    )
    await panel.error(
        "invalid_input",
        "consumption_update",
        revision=revision,
        entry_id=entry_id,
        reason="drunk",
        note="x" * 501,
    )
    await panel.error(
        "invalid_input", "consumption_delete", revision=revision, entry_id=5
    )

    assert stored(hass_storage) == before


async def test_permissions(hass: HomeAssistant, entry, connect) -> None:
    """Reading needs a signed-in user, writing follows the booking permission."""
    admin = await connect()
    wine_id = await admin.add(quantity=3)
    booked = await admin.ok("adjust", wine_id=wine_id, delta=-1)
    reader = await connect(await token_for(hass, GROUP_ID_READ_ONLY))
    user = await connect(await token_for(hass, GROUP_ID_USER))

    assert len((await reader.ok("consumption"))["entries"]) == 1
    assert len((await user.ok("consumption", wine_id=wine_id))["entries"]) == 1
    await reader.error("forbidden", "adjust", wine_id=wine_id, delta=-1)
    await reader.error(
        "forbidden",
        "consumption_update",
        revision=booked["revision"],
        entry_id=booked["consumption_id"],
        reason="other",
        note=None,
    )
    await reader.error(
        "forbidden",
        "consumption_delete",
        revision=booked["revision"],
        entry_id=booked["consumption_id"],
    )
    await user.ok(
        "consumption_update",
        revision=booked["revision"],
        entry_id=booked["consumption_id"],
        reason="other",
        note=None,
    )


# --- Action wine_inventory.adjust ----------------------------------------------------


async def test_action_logs_with_reason_and_note(hass: HomeAssistant, entry) -> None:
    """The action records the entry; the default reason is drunk."""
    wine_id = await add_wine(entry, quantity=5)

    await act(hass, wine_id=wine_id, delta=-1)
    await act(hass, wine_id=wine_id, delta=-2, reason="gifted", note="for Anna")

    second, first = entry.runtime_data.consumption(wine_id)["entries"]
    assert (first["count"], first["reason"], first["note"]) == (1, "drunk", None)
    assert (second["count"], second["reason"], second["note"]) == (
        2,
        "gifted",
        "for Anna",
    )

    # A reason or note needs a withdrawal.
    with pytest.raises(ServiceValidationError) as caught:
        await act(hass, wine_id=wine_id, delta=1, reason="drunk")
    assert caught.value.translation_key == "reason_needs_withdrawal"
    assert entry.runtime_data.view()["wines"][0]["quantity"] == 2


@pytest.mark.parametrize(
    "data",
    [{"reason": "spilled"}, {"reason": None}, {"note": None}, {"reason": 1}],
)
def test_action_schema_for_reason_and_note(data: dict[str, Any]) -> None:
    """The reason is one of three values, the note is text."""
    with pytest.raises(vol.Invalid):
        ADJUST_SCHEMA({"wine_id": "x", "delta": -1, **data})

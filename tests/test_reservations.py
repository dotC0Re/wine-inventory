"""Reserved bottles with a note (B.8.9, E-15)."""

import json
import uuid
from typing import Any

import pytest
from homeassistant.core import HomeAssistant, SupportsResponse

from custom_components.wine_inventory import advice
from custom_components.wine_inventory.inventory import (
    Inventory,
    export_json,
    parse_export,
)

from .test_action_and_sensors import PRIORITY, act
from .test_advice import sent_wines
from .test_ai import LOCAL, FakeAITask, configure
from .test_inventory import LATER, NOW, YEAR, add, downgrade, rejected
from .test_list_action import call_list
from .test_websocket_api import stored


def reservation(stock: Inventory, wine_id: str) -> tuple[int, int, str | None]:
    """Return stock, reserved bottles and note of a wine."""
    wine = stock.wines[wine_id]
    return wine["quantity"], wine["reserved"], wine["reserved_note"]


def reserved_wine(
    quantity: int = 5, reserved: int = 3, **fields: Any
) -> tuple[Inventory, str]:
    """Return a stock with one wine that has bottles reserved for Christmas."""
    stock = Inventory()
    wine_id = add(stock, quantity=quantity, **fields)
    stock.save(
        wine_id, {"reserved": reserved, "reserved_note": "for Christmas"}, now=NOW
    )
    return stock, wine_id


# --- Rules in the domain ---------------------------------------------------------


def test_a_new_wine_has_no_reservation() -> None:
    """create and import start at 0; they do not take the fields."""
    stock = Inventory()
    wine_id = add(stock, quantity=2)

    assert reservation(stock, wine_id) == (2, 0, None)
    for field, value in (("reserved", 0), ("reserved_note", "x")):
        error = rejected("invalid_input", add, stock, name="New", **{field: value})
        assert error.key == "unknown_fields"


def test_save_sets_reservation_and_note() -> None:
    """The note is trimmed; without a reserved bottle it is dropped."""
    stock = Inventory()
    wine_id = add(stock, quantity=4)

    stock.save(wine_id, {"reserved": 4, "reserved_note": "  for Anna "}, now=LATER)
    assert reservation(stock, wine_id) == (4, 4, "for Anna")
    # A change of other fields keeps both.
    stock.save(wine_id, {"region": "Mosel"}, now=LATER)
    assert reservation(stock, wine_id) == (4, 4, "for Anna")
    stock.save(wine_id, {"reserved_note": " "}, now=LATER)
    assert reservation(stock, wine_id) == (4, 4, None)
    stock.save(wine_id, {"reserved": 0, "reserved_note": "still"}, now=LATER)
    assert reservation(stock, wine_id) == (4, 0, None)
    stock.save(wine_id, {"reserved_note": "nothing to note"}, now=LATER)
    assert reservation(stock, wine_id) == (4, 0, None)


@pytest.mark.parametrize(
    ("changes", "key", "placeholders"),
    [
        ({"reserved": 3}, "reserved_above_quantity", {"quantity": 2}),
        ({"reserved": -1}, "invalid_integer", None),
        ({"reserved": None}, "invalid_integer", None),
        ({"reserved": True}, "invalid_integer", None),
        ({"reserved": "1"}, "invalid_integer", None),
        ({"reserved": 1, "reserved_note": "x" * 161}, "text_too_long", None),
        ({"reserved": 1, "reserved_note": "a\nb"}, "control_characters", None),
        ({"reserved": 1, "reserved_note": 7}, "text_required", None),
    ],
)
def test_save_rejects_a_bad_reservation(
    changes: dict[str, Any], key: str, placeholders: dict[str, Any] | None
) -> None:
    """Nothing changes when a value is refused."""
    stock = Inventory()
    wine_id = add(stock, quantity=2)
    before = dict(stock.wines[wine_id])

    error = rejected(
        "invalid_input", stock.save, wine_id, {**changes, "name": "New"}, now=LATER
    )

    assert error.key == key
    if placeholders:
        assert error.placeholders == placeholders
    assert stock.wines[wine_id] == before


def test_a_note_may_have_160_characters() -> None:
    """The limit of the contract."""
    stock, wine_id = reserved_wine()

    stock.save(wine_id, {"reserved_note": "ä" * 160}, now=LATER)

    assert stock.wines[wine_id]["reserved_note"] == "ä" * 160


def test_withdrawals_take_the_open_bottles_first() -> None:
    """The reservation only shrinks once the stock falls below it."""
    stock, wine_id = reserved_wine()

    stock.adjust(wine_id, -2, now=LATER)
    assert reservation(stock, wine_id) == (3, 3, "for Christmas")
    stock.adjust(wine_id, -1, now=LATER)
    assert reservation(stock, wine_id) == (2, 2, "for Christmas")
    stock.adjust(wine_id, 4, now=LATER)
    assert reservation(stock, wine_id) == (6, 2, "for Christmas")
    stock.adjust(wine_id, -6, now=LATER)
    assert reservation(stock, wine_id) == (0, 0, None)
    assert Inventory.from_dict(stock.as_dict()) == stock


def test_a_counted_quantity_lowers_the_reservation() -> None:
    """The actual-count correction clamps like a withdrawal."""
    stock, wine_id = reserved_wine()

    stock.set_quantity(wine_id, 1, now=LATER)
    assert reservation(stock, wine_id) == (1, 1, "for Christmas")
    stock.set_quantity(wine_id, 0, now=LATER)
    assert reservation(stock, wine_id) == (0, 0, None)


def test_import_keeps_and_import_undo_restores_the_reservation() -> None:
    """An import adds bottles only; its fields cannot reserve."""
    stock, wine_id = reserved_wine()

    _, previous = stock.import_items(
        [{"wine_id": wine_id, "add": 6, "fields": {"region": "Mosel"}}],
        now=LATER,
        new_id=lambda: str(uuid.uuid4()),
    )
    assert reservation(stock, wine_id) == (11, 3, "for Christmas")
    stock.revert(previous, now=LATER)
    assert reservation(stock, wine_id) == (5, 3, "for Christmas")

    error = rejected(
        "invalid_input",
        stock.import_items,
        [{"wine_id": wine_id, "add": 1, "fields": {"reserved": 1}}],
        now=LATER,
        new_id=lambda: str(uuid.uuid4()),
    )
    assert error.key == "unknown_fields"


def test_an_archived_wine_has_no_reservation() -> None:
    """Only an empty wine is archived, and an empty wine has nothing reserved."""
    stock, wine_id = reserved_wine()
    stock.adjust(wine_id, -5, now=LATER)

    assert stock.delete(wine_id) is True

    assert stock.archive[wine_id]["reserved"] == 0
    assert stock.archive[wine_id]["reserved_note"] is None


def test_priority_counts_open_bottles_only() -> None:
    """Bottles and value still count every bottle."""
    stock, due = reserved_wine(value_cents=100, drink_from=2020, drink_until=2025)
    full = add(stock, name="Full", quantity=2, drink_from=2020, drink_until=2027)
    stock.save(full, {"reserved": 2}, now=NOW)
    later = add(stock, name="Later", quantity=4)
    stock.save(later, {"reserved": 1}, now=NOW)

    assert stock.summary(YEAR) == {
        "bottles": 11,
        "priority_bottles": 2,
        "reserved_bottles": 6,
        "value_cents": 500,
        "unvalued_bottles": 6,
        "active_wines": 3,
    }
    assert due in stock.wines


# --- Stored and restored data ----------------------------------------------------


def test_stored_and_restored_data_are_checked() -> None:
    """More reserved than in stock refuses the whole document."""
    stock, wine_id = reserved_wine()
    document = json.loads(export_json(stock))
    assert document["wines"][0]["reserved"] == 3
    assert parse_export(json.dumps(document))[0] == stock.wines

    document["wines"][0]["reserved"] = 6
    error = rejected("invalid_input", parse_export, json.dumps(document))
    assert error.key == "reserved_above_quantity"
    assert error.placeholders == {"quantity": 5, "position": 1, "log": "wine"}
    data = stock.as_dict()
    data["wines"][0]["reserved"] = 6
    rejected("invalid_input", Inventory.from_dict, data)

    # A note without a reserved bottle is dropped.
    document["wines"][0]["reserved"] = 0
    assert parse_export(json.dumps(document))[0][wine_id]["reserved_note"] is None
    for missing in ("reserved", "reserved_note"):
        broken = json.loads(export_json(stock))
        del broken["wines"][0][missing]
        error = rejected("invalid_input", parse_export, json.dumps(broken))
        assert error.key == "fields_missing"


def test_an_archived_wine_with_a_reservation_is_refused() -> None:
    """An archived wine has no bottles, so nothing can be reserved."""
    stock, wine_id = reserved_wine()
    stock.adjust(wine_id, -5, now=LATER)
    stock.delete(wine_id)
    document = json.loads(export_json(stock))
    document["archive"][0]["reserved"] = 1

    error = rejected("invalid_input", parse_export, json.dumps(document))

    assert error.key == "reserved_above_quantity"


@pytest.mark.parametrize("version", [1, 2, 3, 4, 5, 6])
def test_restore_of_every_format(version: int) -> None:
    """Older exports get no reservation and no user; 5 and 6 keep both."""
    stock, wine_id = reserved_wine(value_cents=700, location="Cellar")
    stock.adjust(wine_id, -1, now=LATER, booked_by="anna")
    document = downgrade(json.loads(export_json(stock)), version)

    wines, consumption, archive, acquisitions, _ = parse_export(json.dumps(document))

    assert archive == {}
    assert (len(acquisitions) == 1) == (version >= 6)
    assert wines[wine_id]["quantity"] == 4
    assert (wines[wine_id]["reserved"], wines[wine_id]["reserved_note"]) == (
        (3, "for Christmas") if version >= 5 else (0, None)
    )
    assert wines[wine_id]["location"] == (None if version == 1 else "Cellar")
    assert [entry["user_id"] for entry in consumption] == (
        [] if version < 3 else ["anna" if version >= 5 else None]
    )


@pytest.mark.parametrize("version", [3, 4])
def test_older_formats_know_no_new_fields(version: int) -> None:
    """A reservation or a user in an older export is an unknown field."""
    stock, wine_id = reserved_wine()
    stock.adjust(wine_id, -1, now=LATER)
    for target, field in (("wines", "reserved"), ("consumption", "user_id")):
        document = downgrade(json.loads(export_json(stock)), version)
        document[target][0][field] = None

        error = rejected("invalid_input", parse_export, json.dumps(document))

        assert error.key == "unknown_fields", field


# --- Server ----------------------------------------------------------------------


async def test_save_over_the_websocket(
    hass: HomeAssistant, entry, connect, hass_storage
) -> None:
    """Saved, listed, returned by the action and translated when refused."""
    panel = await connect()
    wine_id = await panel.add(name="Red", quantity=2)

    await panel.ok(
        "save",
        revision=await panel.revision(),
        wine_id=wine_id,
        fields={"reserved": 1, "reserved_note": "for Anna"},
    )
    wine = await panel.wine(wine_id)
    assert (wine["reserved"], wine["reserved_note"]) == (1, "for Anna")
    assert (await panel.ok("list"))["summary"]["reserved_bottles"] == 1
    listed = (await call_list(hass))["wines"][0]
    assert (listed["reserved"], listed["reserved_note"]) == (1, "for Anna")
    assert stored(hass_storage)["wines"][0]["reserved"] == 1

    error = await panel.error_response(
        "invalid_input",
        "save",
        revision=await panel.revision(),
        wine_id=wine_id,
        fields={"reserved": 3},
    )
    assert error["translation_key"] == "reserved_above_quantity"
    assert error["translation_placeholders"] == {"quantity": 2}
    await panel.error(
        "invalid_input",
        "create",
        wine={"name": "New", "quantity": 1, "reserved": 1},
    )


async def test_every_booking_lowers_and_undo_restores(entry, connect) -> None:
    """Withdrawal and correction clamp; their undo brings the reservation back."""
    panel = await connect()
    wine_id = await panel.add(quantity=3)
    await panel.ok(
        "save",
        revision=await panel.revision(),
        wine_id=wine_id,
        fields={"reserved": 2, "reserved_note": "party"},
    )

    async def now() -> tuple[int, int, str | None]:
        wine = await panel.wine(wine_id)
        return wine["quantity"], wine["reserved"], wine["reserved_note"]

    booked = await panel.ok("adjust", wine_id=wine_id, delta=-3)
    assert await now() == (0, 0, None)
    await panel.ok("undo", revision=booked["revision"])
    assert await now() == (3, 2, "party")

    counted = await panel.ok(
        "set_quantity", revision=await panel.revision(), wine_id=wine_id, quantity=1
    )
    assert await now() == (1, 1, "party")
    await panel.ok("undo", revision=counted["revision"])
    assert await now() == (3, 2, "party")

    added = await panel.ok("adjust", wine_id=wine_id, delta=2)
    await panel.ok("undo", revision=added["revision"])
    assert await now() == (3, 2, "party")

    imported = await panel.ok("import", items=[{"wine_id": wine_id, "add": 4}])
    await panel.ok("undo", revision=imported["revision"])
    assert await now() == (3, 2, "party")


async def test_the_action_lowers_the_reservation(
    hass: HomeAssistant, entry, connect
) -> None:
    """A withdrawal never needs the reservation to be lifted first."""
    panel = await connect()
    wine_id = await panel.add(name="Red", quantity=2)
    await panel.ok("save", revision=1, wine_id=wine_id, fields={"reserved": 2})

    await act(hass, wine_id=wine_id, delta=-1)

    wine = await panel.wine(wine_id)
    assert (wine["quantity"], wine["reserved"]) == (1, 1)


async def test_priority_sensor_ignores_reserved_bottles(
    hass: HomeAssistant, entry, connect
) -> None:
    """The sensor follows summary.priority_bottles."""
    panel = await connect()
    wine_id = await panel.add(quantity=3, drink_from=2000, drink_until=2001)
    await hass.async_block_till_done()
    assert hass.states.get(PRIORITY).state == "3"

    await panel.ok("save", revision=1, wine_id=wine_id, fields={"reserved": 2})
    await hass.async_block_till_done()

    assert hass.states.get(PRIORITY).state == "1"
    assert hass.states.get("sensor.wine_inventory_bottles").state == "3"


def test_pairing_offers_open_bottles_only() -> None:
    """A fully reserved or empty wine gets no reference."""
    wines = [
        {"id": "full", "quantity": 2, "reserved": 2},
        {"id": "part", "quantity": 2, "reserved": 1},
        {"id": "empty", "quantity": 0, "reserved": 0},
        {"id": "open", "quantity": 1, "reserved": 0},
    ]

    refs = advice.pair_wines(wines)

    assert [wine["id"] for wine in refs.values()] == ["part", "open"]


async def test_pair_never_sees_a_fully_reserved_wine(
    hass: HomeAssistant, entry, connect
) -> None:
    """With everything reserved there is nothing to choose from."""
    fake = FakeAITask()
    hass.services.async_register(
        "ai_task",
        "generate_data",
        fake.handle,
        supports_response=SupportsResponse.ONLY,
    )
    hass.states.async_set(LOCAL, "unknown", {"supported_features": 1})
    configure(hass, entry, ai_entity=LOCAL)
    panel = await connect()
    kept = await panel.add(name="Kept back", quantity=1)
    await panel.ok("save", revision=1, wine_id=kept, fields={"reserved": 1})

    error = await panel.error_response(
        "invalid_input", "pair", dish="Fish", ai_entity="primary"
    )
    assert error["translation_key"] == "no_stock"
    assert fake.calls == []

    await panel.add(name="Open", quantity=1)
    fake.answer = {"suggestions": []}
    await panel.ok("pair", dish="Fish", ai_entity="primary")

    assert [wine["name"] for wine in sent_wines(fake.calls[0])] == ["Open"]
    assert "reserved" not in fake.calls[0]["instructions"]

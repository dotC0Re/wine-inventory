"""Tags of a wine (B.8.12, stages D1 and T1)."""

import json
import uuid
from typing import Any

import pytest
from homeassistant.core import HomeAssistant

from custom_components.wine_inventory.const import DOMAIN
from custom_components.wine_inventory.inventory import (
    IMPORT_FIELDS,
    STORED_FIELDS,
    Inventory,
    export_json,
    parse_export,
)

from .test_action_and_sensors import add as add_wine
from .test_inventory import LATER, NOW, add, downgrade, rejected

# --- Rules in the domain ---------------------------------------------------------


def tags_of(stock: Inventory, wine_id: str) -> list[str]:
    return stock.wines[wine_id]["tags"]


def test_tags_are_normalized_deduplicated_and_sorted() -> None:
    """Trimmed, inner whitespace collapsed, case kept, first spelling wins."""
    stock = Inventory()

    wine_id = add(
        stock, tags=["  for  guests ", "BBQ", "Bbq", "für Gäste", "ZEBRA", "apple"]
    )

    assert tags_of(stock, wine_id) == [
        "apple",
        "BBQ",
        "for guests",
        "für Gäste",
        "ZEBRA",
    ]
    assert STORED_FIELDS.index("tags") == STORED_FIELDS.index("location") + 1


def test_a_wine_without_tags_has_an_empty_list() -> None:
    stock = Inventory()
    assert tags_of(stock, add(stock)) == []
    assert tags_of(stock, add(stock, name="Other", tags=None)) == []


@pytest.mark.parametrize(
    ("tags", "key", "placeholders"),
    [
        ("BBQ", "tags_list_required", {"field": "tags"}),
        ({"a": 1}, "tags_list_required", {"field": "tags"}),
        ([1], "text_required", {"field": "tags"}),
        ([""], "field_required", {"field": "tags"}),
        (["  "], "field_required", {"field": "tags"}),
        (["a,b"], "tag_comma", {"field": "tags"}),
        (["x" * 25], "text_too_long", {"field": "tags", "max": 24}),
        (["line\nbreak"], "control_characters", {"field": "tags"}),
        (["zero​width"], "control_characters", {"field": "tags"}),
        ([str(n) for n in range(9)], "too_many_tags", {"field": "tags", "maximum": 8}),
    ],
)
def test_bad_tags_are_refused(tags: Any, key: str, placeholders: dict) -> None:
    stock = Inventory()
    error = rejected("invalid_input", add, stock, tags=tags)
    assert error.key == key
    assert error.placeholders == placeholders


def test_length_counts_after_collapsing_and_equal_tags_count_once() -> None:
    stock = Inventory()
    wine_id = add(stock, tags=["x" + " " * 30 + "y" * 22])
    assert len(tags_of(stock, wine_id)[0]) == 24
    # Nine spellings of eight tags are fine: two of them are one.
    names = [str(n) for n in range(8)] + ["0"]
    assert len(tags_of(stock, add(stock, name="Many", tags=names))) == 8


def test_tags_are_not_part_of_the_duplicate_key() -> None:
    stock = Inventory()
    add(stock, tags=["one"])
    error = rejected("duplicate", add, stock, tags=["two"])
    assert error.key == "duplicate"


def test_save_replaces_the_list_and_a_missing_key_keeps_it() -> None:
    stock = Inventory()
    wine_id = add(stock, tags=["keep", "Me"])

    stock.save(wine_id, {"note": "x"}, now=LATER)
    assert tags_of(stock, wine_id) == ["keep", "Me"]

    stock.save(wine_id, {"tags": ["new"]}, now=LATER)
    assert tags_of(stock, wine_id) == ["new"]
    stock.save(wine_id, {"tags": []}, now=LATER)
    assert tags_of(stock, wine_id) == []
    rejected("invalid_input", stock.save, wine_id, {"tags": None}, now=LATER)


def test_an_import_never_carries_tags() -> None:
    """F-74: ``tags`` in an import is an unknown field."""
    assert "tags" not in IMPORT_FIELDS
    stock = Inventory()
    wine_id = add(stock)
    for item in (
        {"wine": {"name": "New", "quantity": 1, "tags": ["x"]}},
        {"wine_id": wine_id, "add": 1, "fields": {"tags": ["x"]}},
    ):
        error = rejected(
            "invalid_input",
            stock.import_items,
            [item],
            now=NOW,
            new_id=lambda: str(uuid.uuid4()),
        )
        assert error.key == "unknown_fields"
        assert error.placeholders["item"] == 1
    assert tags_of(stock, wine_id) == []


def test_rename_merges_and_covers_the_archive() -> None:
    stock = Inventory()
    one = add(stock, name="One", tags=["Old", "keep"])
    two = add(stock, name="Two", tags=["old", "New"])
    three = add(stock, name="Three", tags=["other"], quantity=1)
    stock.adjust(three, -1, now=LATER)
    stock.delete(three)
    assert three in stock.archive
    stock.archive[three]["tags"] = ["OLD"]

    changed = stock.rename_tag("OLD", "  New  ", now=LATER)

    assert changed == 3
    assert tags_of(stock, one) == ["keep", "New"]
    # The wine that had the target already keeps one tag, in its own spelling.
    assert tags_of(stock, two) == ["New"]
    assert stock.archive[three]["tags"] == ["New"]
    assert stock.wines[one]["updated_at"] == LATER


def test_rename_changes_only_the_spelling() -> None:
    stock = Inventory()
    wine_id = add(stock, tags=["bbq"])
    assert stock.rename_tag("bbq", "BBQ", now=LATER) == 1
    assert tags_of(stock, wine_id) == ["BBQ"]
    assert stock.rename_tag("BBQ", "BBQ", now=LATER) == 0


def test_delete_tag_and_missing_tags() -> None:
    stock = Inventory()
    one = add(stock, name="One", tags=["a", "b"])
    two = add(stock, name="Two", tags=["B"])

    assert stock.delete_tag("b", now=LATER) == 2

    assert tags_of(stock, one) == ["a"]
    assert tags_of(stock, two) == []
    for call in (
        lambda: stock.delete_tag("b", now=LATER),
        lambda: stock.rename_tag("b", "c", now=LATER),
    ):
        error = rejected("not_found", call)
        assert error.key == "tag_not_found"
    rejected("invalid_input", stock.rename_tag, "a", "x,y", now=LATER)
    rejected("invalid_input", stock.delete_tag, "", now=LATER)


# --- Storage and export ----------------------------------------------------------


def test_tags_survive_storage_and_export() -> None:
    stock = Inventory()
    wine_id = add(stock, tags=["b", "A"])

    restored = Inventory.from_dict(stock.as_dict())
    assert tags_of(restored, wine_id) == ["A", "b"]

    document = json.loads(export_json(stock))
    assert document["format_version"] == 7
    assert document["wines"][0]["tags"] == ["A", "b"]
    wines = parse_export(json.dumps(document))[0]
    assert wines[wine_id]["tags"] == ["A", "b"]


@pytest.mark.parametrize("version", [1, 2, 3, 4, 5, 6])
def test_older_formats_get_empty_tags_and_refuse_the_key(version: int) -> None:
    stock = Inventory()
    add(stock, tags=["x"])
    document = downgrade(json.loads(export_json(stock)), version)

    wines, *_, opened = parse_export(json.dumps(document))

    assert [wine["tags"] for wine in wines.values()] == [[]]
    assert opened == []
    document["wines"][0]["tags"] = ["x"]
    error = rejected("invalid_input", parse_export, json.dumps(document))
    assert error.key == "unknown_fields"
    assert error.placeholders["position"] == 1


def test_tags_of_an_archived_wine_need_to_be_valid() -> None:
    stock = Inventory()
    wine_id = add(stock, quantity=1)
    stock.adjust(wine_id, -1, now=LATER)
    stock.delete(wine_id)
    document = json.loads(export_json(stock))
    document["archive"][0]["tags"] = ["a,b"]

    error = rejected("invalid_input", parse_export, json.dumps(document))

    assert error.key == "tag_comma"
    assert error.placeholders["log"] == "archive"
    del document["archive"][0]["tags"]
    error = rejected("invalid_input", parse_export, json.dumps(document))
    assert error.key == "fields_missing"


# --- Commands and the action -----------------------------------------------------


async def test_create_save_and_list_carry_tags(entry, connect) -> None:
    panel = await connect()
    wine_id = await panel.add(tags=["Gift", "bbq"])

    wine = await panel.wine(wine_id)
    assert wine["tags"] == ["bbq", "Gift"]
    assert wine["open_bottles"] == []

    revision = await panel.revision()
    await panel.ok("save", revision=revision, wine_id=wine_id, fields={"note": "n"})
    assert (await panel.wine(wine_id))["tags"] == ["bbq", "Gift"]
    revision = await panel.revision()
    await panel.ok(
        "save", revision=revision, wine_id=wine_id, fields={"tags": ["only"]}
    )
    assert (await panel.wine(wine_id))["tags"] == ["only"]

    await panel.error(
        "invalid_input", "create", wine={"name": "x", "quantity": 1, "tags": "a"}
    )
    await panel.error(
        "invalid_input",
        "import",
        items=[{"wine": {"name": "x", "quantity": 1, "tags": ["a"]}}],
    )


async def test_tag_commands(entry, connect, hass_storage) -> None:
    panel = await connect()
    one = await panel.add(name="One", tags=["Old", "keep"])
    two = await panel.add(name="Two", tags=["old", "New"])
    revision = await panel.revision()

    await panel.error(
        "conflict", "tag_rename", revision=revision - 1, **{"from": "Old"}, to="x"
    )
    renamed = await panel.ok(
        "tag_rename", revision=revision, **{"from": "OLD"}, to="New"
    )
    assert renamed == {"revision": revision + 1, "changed": 2}
    assert (await panel.wine(one))["tags"] == ["keep", "New"]
    assert (await panel.wine(two))["tags"] == ["New"]

    error = await panel.error_response(
        "not_found", "tag_rename", revision=revision + 1, **{"from": "Old"}, to="x"
    )
    assert error["translation_key"] == "tag_not_found"
    await panel.error(
        "invalid_input",
        "tag_rename",
        revision=revision + 1,
        **{"from": "New"},
        to="a,b",
    )

    deleted = await panel.ok("tag_delete", revision=revision + 1, tag="new")
    assert deleted == {"revision": revision + 2, "changed": 2}
    assert (await panel.wine(one))["tags"] == ["keep"]
    error = await panel.error_response(
        "not_found", "tag_delete", revision=revision + 2, tag="new"
    )
    assert error["translation_key"] == "tag_not_found"
    await panel.error("conflict", "tag_delete", revision=0, tag="keep")


async def test_tag_commands_need_the_booking_permission(
    hass: HomeAssistant, entry, connect
) -> None:
    from homeassistant.auth.const import GROUP_ID_READ_ONLY

    from .test_websocket_api import token_for

    panel = await connect(await token_for(hass, GROUP_ID_READ_ONLY))
    await panel.error("forbidden", "tag_rename", revision=0, **{"from": "a"}, to="b")
    await panel.error("forbidden", "tag_delete", revision=0, tag="a")
    await panel.ok("list")


async def test_restore_through_the_server_reads_format_6_and_7(entry, connect) -> None:
    panel = await connect()
    wine_id = await panel.add(tags=["x"])
    document = json.loads((await panel.ok("export"))["json"])
    assert document["format_version"] == 7

    format_6 = downgrade(json.loads(json.dumps(document)), 6)
    await panel.ok(
        "restore",
        revision=await panel.revision(),
        json=json.dumps(format_6),
        confirmed=True,
    )
    assert (await panel.wine(wine_id))["tags"] == []

    await panel.ok(
        "restore",
        revision=await panel.revision(),
        json=json.dumps(document),
        confirmed=True,
    )
    assert (await panel.wine(wine_id))["tags"] == ["x"]

    format_6["wines"][0]["tags"] = ["x"]
    await panel.error(
        "invalid_input",
        "restore",
        revision=await panel.revision(),
        json=json.dumps(format_6),
        confirmed=True,
    )


async def test_list_action_filters_by_tags(hass: HomeAssistant, entry) -> None:
    await add_wine(entry, name="A", tags=["BBQ", "Für Gäste"])
    await add_wine(entry, name="B", tags=["bbq"])
    await add_wine(entry, name="C")

    async def call(**data: Any) -> dict[str, Any]:
        return await hass.services.async_call(
            DOMAIN, "list", data, blocking=True, return_response=True
        )

    everything = await call()
    assert {w["name"]: w["tags"] for w in everything["wines"]} == {
        "A": ["BBQ", "Für Gäste"],
        "B": ["bbq"],
        "C": [],
    }
    assert all(w["open_bottles"] == [] for w in everything["wines"])
    one = await call(tags=["bbQ"])
    assert sorted(w["name"] for w in one["wines"]) == ["A", "B"]
    both = await call(tags=["BBQ", "für  gäste"])
    assert [w["name"] for w in both["wines"]] == ["A"]
    assert (await call(tags="BBQ"))["bottles"] == 2
    assert (await call(tags=["none"]))["wines"] == []
    assert (await call(open=True))["wines"] == []

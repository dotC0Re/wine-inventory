"""The upgrade chain and its baseline (B.8.12).

Storage minor versions and export formats are one ladder. Format 7 is the
baseline: nothing below it is read. These tests pin the refusals and the
mechanism, so that a step added later (8 to 9) has a place to go.
"""

import copy
import json
from typing import Any

import pytest

from custom_components.wine_inventory import upgrade as chain
from custom_components.wine_inventory.backup import export_json, parse_export
from custom_components.wine_inventory.errors import InventoryError
from custom_components.wine_inventory.inventory import Inventory
from custom_components.wine_inventory.model import (
    EXPORT_FORMAT_VERSION,
    OLDEST_FORMAT_VERSION,
)
from custom_components.wine_inventory.storage import STORAGE_MINOR_VERSION
from custom_components.wine_inventory.upgrade import upgrade

from .test_inventory import add, rejected, sample_stock


def current_document() -> dict[str, Any]:
    return json.loads(export_json(sample_stock()))


def test_storage_and_export_are_one_ladder() -> None:
    assert STORAGE_MINOR_VERSION == EXPORT_FORMAT_VERSION
    assert chain.OLDEST_VERSION == OLDEST_FORMAT_VERSION == 7
    # One step for each version above the baseline.
    assert len(chain._STEPS) == EXPORT_FORMAT_VERSION - OLDEST_FORMAT_VERSION


def test_a_current_document_is_not_changed() -> None:
    document = current_document()
    before = copy.deepcopy(document)

    assert upgrade(document, EXPORT_FORMAT_VERSION) == before
    assert document == before


@pytest.mark.parametrize("version", [-1, 0, 1, 2, 3, 4, 5, 6])
def test_a_version_below_the_baseline_is_refused(version: int) -> None:
    with pytest.raises(InventoryError) as caught:
        upgrade(current_document(), version)

    assert caught.value.code == "invalid_input"
    assert caught.value.key == "backup_too_old"
    assert caught.value.placeholders == {"version": version}


def test_a_missing_section_is_an_unknown_format() -> None:
    for section in chain.BASELINE_SECTIONS:
        document = current_document()
        del document[section]
        with pytest.raises(InventoryError) as caught:
            upgrade(document, 7)
        assert caught.value.key == "backup_unknown_format", section


def test_the_order_of_the_checks_of_a_restore() -> None:
    """Text, JSON, shape, then the version (unsupported or too old), then content."""
    document = current_document()

    def key_of(change: Any) -> str:
        candidate = copy.deepcopy(document)
        change(candidate)
        return rejected("invalid_input", parse_export, json.dumps(candidate)).key

    # The version is checked before the content of the wines.
    assert (
        key_of(
            lambda d: (
                d.__setitem__("format_version", 6),
                d["wines"][0].__setitem__("quantity", -1),
            )
        )
        == "backup_too_old"
    )
    # Too new and no number stay "unsupported", not "too old".
    assert (
        key_of(lambda d: d.__setitem__("format_version", 9))
        == "backup_unsupported_version"
    )
    assert (
        key_of(lambda d: d.__setitem__("format_version", 0))
        == "backup_unsupported_version"
    )
    assert (
        key_of(lambda d: d.__setitem__("format_version", 6.0))
        == "backup_unsupported_version"
    )
    # The shape of the top level comes before the version.
    assert (
        key_of(
            lambda d: (
                d.__setitem__("format_version", 6),
                d.__setitem__("revision", 1),
            )
        )
        == "backup_unknown_format"
    )


def test_a_step_runs_from_the_version_of_the_document(monkeypatch) -> None:
    """The mechanism for version 8 and later: steps are applied in order."""
    calls: list[int] = []

    def to_8(document: dict[str, Any]) -> dict[str, Any]:
        calls.append(8)
        return {**document, "step": 8}

    def to_9(document: dict[str, Any]) -> dict[str, Any]:
        calls.append(9)
        return {**document, "step": 9}

    monkeypatch.setattr(chain, "_STEPS", (to_8, to_9))

    document = current_document()

    assert upgrade(document, 7)["step"] == 9
    assert calls == [8, 9]
    calls.clear()
    assert upgrade(document, 8)["step"] == 9
    assert calls == [9]
    calls.clear()
    assert "step" not in document
    assert upgrade(document, 9) == document
    assert calls == []


def test_the_restore_of_the_current_format_round_trips_a_filled_stock() -> None:
    stock = sample_stock()
    add(stock, name="Tagged", tags=["a"], quantity=1)

    text = export_json(stock)

    assert json.loads(text)["format_version"] == EXPORT_FORMAT_VERSION
    assert parse_export(text) == (
        stock.wines,
        stock.consumption,
        stock.archive,
        stock.acquisitions,
        stock.opened,
    )


# --- The step 7 to 8: counted_at (B.8.14) -------------------------------------------

COUNTED = "2026-12-02T10:00:00+00:00"


def stock_with_archive() -> Inventory:
    """A stock with an archived wine, so that both lists hold wines."""
    stock = sample_stock()
    gone = add(stock, name="Gone", quantity=1)
    stock.adjust(gone, -1, now=COUNTED)
    stock.delete(gone)
    assert stock.archive
    return stock


def format_7_text(stock: Inventory) -> dict[str, Any]:
    """The export of ``stock`` taken back to format 7: no wine has counted_at."""
    document = json.loads(export_json(stock))
    document["format_version"] = 7
    for wine in [*document["wines"], *document["archive"]]:
        del wine["counted_at"]
    return document


def test_the_step_to_8_adds_counted_at_to_wines_and_archive() -> None:
    stock = stock_with_archive()

    wines, _, archive, _, _ = parse_export(json.dumps(format_7_text(stock)))

    assert (wines, archive) == (stock.wines, stock.archive)
    assert {wine["counted_at"] for wine in [*wines.values(), *archive.values()]} == {
        None
    }


def test_the_step_adds_nothing_else_and_leaves_its_input_alone() -> None:
    assert len(chain._STEPS) == 1
    document = format_7_text(stock_with_archive())
    before = copy.deepcopy(document)

    upgraded = upgrade(document, 7)

    assert document == before
    for key in ("consumption", "acquisitions", "opened"):
        assert upgraded[key] == document[key]
    assert [
        {name: value for name, value in wine.items() if name != "counted_at"}
        for wine in upgraded["wines"]
    ] == document["wines"]


@pytest.mark.parametrize("section", ["wines", "archive"])
def test_a_format_7_document_with_counted_at_is_refused(section: str) -> None:
    document = format_7_text(stock_with_archive())
    document[section][0]["counted_at"] = COUNTED

    error = rejected("invalid_input", parse_export, json.dumps(document))

    assert error.key == "unknown_fields"
    assert error.placeholders["subject"] == "wine"
    assert error.placeholders["position"] == 1


def test_a_format_8_document_needs_counted_at_in_every_wine() -> None:
    document = current_document()
    del document["wines"][0]["counted_at"]

    error = rejected("invalid_input", parse_export, json.dumps(document))

    assert error.key == "fields_missing"


def test_a_format_8_document_round_trips_counted_at() -> None:
    stock = stock_with_archive()
    wine_id = next(iter(stock.wines))
    quantity = stock.wines[wine_id]["quantity"]
    stock.count(wine_id, quantity, quantity, now=COUNTED)

    text = export_json(stock)
    parsed = parse_export(text)

    assert json.loads(text)["format_version"] == 8
    assert parsed[0][wine_id]["counted_at"] == COUNTED
    assert parsed == (
        stock.wines,
        stock.consumption,
        stock.archive,
        stock.acquisitions,
        stock.opened,
    )
    assert export_json(Inventory.from_dict(stock.as_dict())) == text

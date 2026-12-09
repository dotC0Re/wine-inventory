"""The upgrade chain and its baseline (B.8.12).

Storage minor versions and export formats are one ladder. Format 7 is the
baseline: nothing below it is read. These tests pin the refusals and the
mechanism, so that a step added later (7 to 8) has a place to go.
"""

import copy
import json
from typing import Any

import pytest

from custom_components.wine_inventory import upgrade as chain
from custom_components.wine_inventory.backup import export_json, parse_export
from custom_components.wine_inventory.errors import InventoryError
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
        key_of(lambda d: d.__setitem__("format_version", 8))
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


def test_the_restore_of_the_baseline_round_trips_a_filled_stock() -> None:
    stock = sample_stock()
    add(stock, name="Tagged", tags=["a"], quantity=1)

    text = export_json(stock)

    assert json.loads(text)["format_version"] == OLDEST_FORMAT_VERSION
    assert parse_export(text) == (
        stock.wines,
        stock.consumption,
        stock.archive,
        stock.acquisitions,
        stock.opened,
    )

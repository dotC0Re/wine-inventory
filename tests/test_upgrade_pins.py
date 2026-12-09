"""Pins what a document of every older version becomes, and what it is refused for.

Storage minor versions and export formats are one ladder (one step per
version). A corpus of valid and broken documents of every version runs through
``parse_export`` and through the storage migration; the outcome of each is
compared with ``tests/fixtures/upgrade_pins.json``, which was recorded before
the two paths shared one upgrade chain. An error is pinned with its code, key,
placeholders and English message, so a change in the order of the checks shows.

To record again (only for a deliberate change of the contract), run pytest with
``WINE_PINS_WRITE=1``.
"""

import copy
import json
import os
from collections.abc import Callable
from pathlib import Path
from types import SimpleNamespace
from typing import Any

import pytest

from custom_components.wine_inventory.backup import parse_export
from custom_components.wine_inventory.errors import InventoryError
from custom_components.wine_inventory.storage import (
    STORAGE_MINOR_VERSION,
    StorageUnreadableError,
    _CheckedStore,
)

PINS = Path(__file__).parent / "fixtures" / "upgrade_pins.json"
WINE_A = "0b6b1f6e-2f5c-4e0e-9a43-3f1c7d2a9b10"
WINE_B = "6f1d2c3b-4a5e-4f60-8a7b-9c0d1e2f3a4c"
ARCHIVED = "1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f"
ENTRY_A = "2a000000-0000-4000-8000-000000000001"
ENTRY_B = "2a000000-0000-4000-8000-000000000002"
ENTRY_C = "2a000000-0000-4000-8000-000000000003"
NOW = "2026-12-01T10:00:00+00:00"
LATER = "2026-12-02T10:00:00+00:00"


def wine(wine_id: str, name: str, quantity: int, **over: Any) -> dict[str, Any]:
    """A wine as the current format stores it."""
    return {
        "id": wine_id,
        "name": name,
        "producer": "Producer",
        "vintage": 2018,
        "vintage_kind": "known",
        "wine_type": "red",
        "bottle_size_ml": 750,
        "quantity": quantity,
        "value_cents": 1250,
        "drink_from": 2024,
        "drink_until": 2030,
        "maturity_source": "manual",
        "region": "Region",
        "grape": "Grape",
        "note": None,
        "location": "Cellar",
        "tags": ["a"],
        "reserved": 1,
        "reserved_note": "for Anna",
        "added_at": NOW,
        "updated_at": NOW,
    } | over


def entry(entry_id: str, wine_id: str, **over: Any) -> dict[str, Any]:
    """A consumption entry as the current format stores it."""
    return {
        "id": entry_id,
        "wine_id": wine_id,
        "at": NOW,
        "count": 1,
        "value_cents": 1250,
        "reason": "gifted",
        "note": "for Anna",
        "rating": 4,
        "user_id": "abc123",
    } | over


def current_document() -> dict[str, Any]:
    """A document of format 7 with every section filled."""
    return {
        "format_version": 7,
        "wines": [wine(WINE_A, "A", 4), wine(WINE_B, "B", 2, value_cents=None)],
        "consumption": [
            entry(ENTRY_A, WINE_A),
            entry(ENTRY_B, ARCHIVED, at=LATER, value_cents=None, rating=None),
        ],
        "archive": [wine(ARCHIVED, "Gone", 0, reserved=0, reserved_note=None)],
        "acquisitions": [
            {
                "id": ENTRY_C,
                "wine_id": WINE_A,
                "at": NOW,
                "count": 6,
                "source_type": "bought",
                "source": "Shop",
                "price_cents": 900,
                "note": None,
                "stock_neutral": False,
                "user_id": None,
            }
        ],
        "opened": [
            {
                "id": "3b000000-0000-4000-8000-000000000001",
                "wine_id": WINE_A,
                "opened_at": LATER,
                "preservation": "gas",
                "note": None,
                "user_id": None,
            }
        ],
    }


def build(version: int) -> dict[str, Any]:
    """The same stock as a document of an older format, without what it lacked."""
    document = current_document()
    document["format_version"] = version
    if version < 4:
        # No archive yet: the log refers to the wines that exist.
        document["consumption"][1]["wine_id"] = WINE_B
    wines = [*document["wines"], *document["archive"]]
    if version < 7:
        del document["opened"]
        for item in wines:
            del item["tags"]
    if version < 6:
        del document["acquisitions"]
    if version < 5:
        for item in wines:
            del item["reserved"], item["reserved_note"]
        for item in document["consumption"]:
            del item["user_id"]
    if version < 4:
        del document["archive"]
        for item in document["consumption"]:
            del item["value_cents"], item["rating"]
    if version < 3:
        del document["consumption"]
    if version < 2:
        for item in document["wines"]:
            del item["location"]
    return document


def added_after(version: int) -> dict[str, list[str]]:
    """The keys that a format did not have yet, by kind of item."""
    return {
        "wine": [
            *(["location"] if version < 2 else []),
            *(["reserved", "reserved_note"] if version < 5 else []),
            *(["tags"] if version < 7 else []),
        ],
        "entry": ["user_id"] if version < 5 else [],
    }


def mutated(version: int, change: Callable[[dict[str, Any]], None]) -> dict[str, Any]:
    document = build(version)
    change(document)
    return document


def export_cases() -> dict[str, Any]:
    """Name to text (or document) for ``parse_export``."""
    cases: dict[str, Any] = {}
    for version in range(1, 8):
        base = f"v{version}"
        document = build(version)
        wines_before_log = version >= 3
        cases[f"{base} valid"] = document
        cases[f"{base} no wines"] = mutated(
            version, lambda d: d.__setitem__("wines", [])
        )
        cases[f"{base} wines not a list"] = mutated(
            version, lambda d: d.__setitem__("wines", {})
        )
        cases[f"{base} too many wines then bad key"] = mutated(
            version,
            lambda d: d.__setitem__("wines", [{"tags": []}] + [{}] * 1000),
        )
        cases[f"{base} wine not an object"] = mutated(
            version, lambda d: d["wines"].__setitem__(0, "text")
        )
        cases[f"{base} unknown wine key"] = mutated(
            version, lambda d: d["wines"][0].__setitem__("foo", 1)
        )
        cases[f"{base} missing wine key"] = mutated(
            version, lambda d: d["wines"][1].pop("name")
        )
        cases[f"{base} invalid wine value"] = mutated(
            version, lambda d: d["wines"][0].__setitem__("quantity", -1)
        )
        cases[f"{base} duplicate wine id"] = mutated(
            version, lambda d: d["wines"][1].__setitem__("id", WINE_A)
        )
        for key in added_after(version)["wine"]:
            cases[f"{base} wine with {key}"] = mutated(
                version, lambda d, key=key: d["wines"][1].__setitem__(key, None)
            )
            cases[f"{base} invalid wine before wine with {key}"] = mutated(
                version,
                lambda d, key=key: (
                    d["wines"][0].__setitem__("quantity", -1),
                    d["wines"][1].__setitem__(key, None),
                ),
            )
            if wines_before_log:
                cases[f"{base} wine with {key} and a bad log"] = mutated(
                    version,
                    lambda d, key=key: (
                        d["wines"][0].__setitem__(key, None),
                        d["consumption"].__setitem__(0, "text"),
                    ),
                )
        if version >= 3:
            log = f"{base} consumption"
            cases[f"{log} not a list"] = mutated(
                version, lambda d: d.__setitem__("consumption", {})
            )
            cases[f"{log} entry not an object"] = mutated(
                version, lambda d: d["consumption"].__setitem__(0, 5)
            )
            cases[f"{log} unknown key"] = mutated(
                version, lambda d: d["consumption"][0].__setitem__("foo", 1)
            )
            cases[f"{log} missing note"] = mutated(
                version, lambda d: d["consumption"][1].pop("note")
            )
            cases[f"{log} unknown wine"] = mutated(
                version, lambda d: d["consumption"][0].__setitem__("wine_id", ENTRY_A)
            )
            cases[f"{log} wine not an id"] = mutated(
                version, lambda d: d["consumption"][0].__setitem__("wine_id", 7)
            )
            cases[f"{log} duplicate id"] = mutated(
                version, lambda d: d["consumption"][1].__setitem__("id", ENTRY_A)
            )
            cases[f"{log} invalid count"] = mutated(
                version, lambda d: d["consumption"][1].__setitem__("count", 0)
            )
            cases[f"{log} without value and rating"] = mutated(
                version,
                lambda d: [
                    item.pop(name, None)
                    for item in d["consumption"]
                    for name in ("value_cents", "rating")
                ],
            )
            cases[f"{log} with value and rating"] = mutated(
                version,
                lambda d: [
                    item.update(value_cents=77, rating=2) for item in d["consumption"]
                ],
            )
            cases[f"{log} only a rating"] = mutated(
                version,
                lambda d: [item.pop("value_cents", None) for item in d["consumption"]],
            )
            cases[f"{log} too many"] = mutated(
                version,
                lambda d: d.__setitem__("consumption", [{"user_id": 1}] * 20_001),
            )
            for key in added_after(version)["entry"]:
                cases[f"{log} entry with {key}"] = mutated(
                    version,
                    lambda d, key=key: d["consumption"][1].__setitem__(key, None),
                )
                cases[f"{log} bad entry before entry with {key}"] = mutated(
                    version,
                    lambda d, key=key: (
                        d["consumption"][0].__setitem__("count", 0),
                        d["consumption"][1].__setitem__(key, None),
                    ),
                )
                cases[f"{log} entry with {key} and a bad wine"] = mutated(
                    version,
                    lambda d, key=key: (
                        d["wines"][0].__setitem__("quantity", -1),
                        d["consumption"][1].__setitem__(key, None),
                    ),
                )
                cases[f"{log} entry with {key} and an unknown wine"] = mutated(
                    version,
                    lambda d, key=key: (
                        d["consumption"][0].__setitem__("wine_id", ENTRY_A),
                        d["consumption"][1].__setitem__(key, None),
                    ),
                )
        if version >= 4:
            arc = f"{base} archive"
            cases[f"{arc} not a list"] = mutated(
                version, lambda d: d.__setitem__("archive", None)
            )
            cases[f"{arc} not empty"] = mutated(
                version, lambda d: d["archive"][0].__setitem__("quantity", 1)
            )
            cases[f"{arc} unused"] = mutated(
                version, lambda d: d["consumption"].__delitem__(1)
            )
            cases[f"{arc} id of a wine"] = mutated(
                version, lambda d: d["archive"][0].__setitem__("id", WINE_A)
            )
            cases[f"{arc} unknown key"] = mutated(
                version, lambda d: d["archive"][0].__setitem__("foo", 1)
            )
            for key in added_after(version)["wine"]:
                cases[f"{arc} wine with {key}"] = mutated(
                    version, lambda d, key=key: d["archive"][0].__setitem__(key, None)
                )
                cases[f"{arc} wine with {key} and a bad entry"] = mutated(
                    version,
                    lambda d, key=key: (
                        d["archive"][0].__setitem__(key, None),
                        d["consumption"][0].__setitem__("count", 0),
                    ),
                )
        if version >= 6:
            acq = f"{base} acquisitions"
            cases[f"{acq} not a list"] = mutated(
                version, lambda d: d.__setitem__("acquisitions", 3)
            )
            cases[f"{acq} unknown wine"] = mutated(
                version, lambda d: d["acquisitions"][0].__setitem__("wine_id", ENTRY_A)
            )
            cases[f"{acq} bad entry"] = mutated(
                version, lambda d: d["acquisitions"][0].__setitem__("count", 0)
            )
        if version >= 7:
            cases[f"{base} opened not a list"] = mutated(
                version, lambda d: d.__setitem__("opened", "x")
            )
            cases[f"{base} opened unknown wine"] = mutated(
                version, lambda d: d["opened"][0].__setitem__("wine_id", ENTRY_A)
            )
        # Which sections a format has, and which it must not have.
        for section in ("consumption", "archive", "acquisitions", "opened"):
            cases[f"{base} section {section} toggled"] = mutated(
                version,
                lambda d, section=section: (
                    d.pop(section) if section in d else d.__setitem__(section, [])
                ),
            )
        cases[f"{base} unknown top-level key"] = mutated(
            version, lambda d: d.__setitem__("revision", 1)
        )
        cases[f"{base} without wines"] = mutated(version, lambda d: d.pop("wines"))
    cases["version 0"] = mutated(1, lambda d: d.__setitem__("format_version", 0))
    cases["version 8"] = mutated(7, lambda d: d.__setitem__("format_version", 8))
    cases["version true"] = mutated(1, lambda d: d.__setitem__("format_version", True))
    cases["version text"] = mutated(7, lambda d: d.__setitem__("format_version", "7"))
    cases["not json"] = "{"
    cases["not text"] = None
    cases["not an object"] = "[]"
    cases["constant"] = '{"format_version": 1, "wines": [NaN]}'
    return cases


def storage_cases() -> dict[str, tuple[int, Any]]:
    """Name to (stored minor version to data), as the file holds it."""
    cases: dict[str, tuple[int, Any]] = {}
    for minor in range(1, 7):
        base = f"minor {minor}"

        def stored(minor: int = minor, **changes: Any) -> dict[str, Any]:
            document = build(minor)
            del document["format_version"]
            document["revision"] = 3
            return {**document, **changes}

        cases[f"{base} valid"] = (minor, stored())
        cases[f"{base} no wines"] = (minor, stored(wines=[]))
        cases[f"{base} not an object"] = (minor, [stored()])
        cases[f"{base} invalid wine"] = (
            minor,
            mutated_stored(stored(), lambda d: d["wines"][0].update(quantity=-1)),
        )
        cases[f"{base} invalid wine value"] = (
            minor,
            mutated_stored(stored(), lambda d: d["wines"][1].update(name="")),
        )
        cases[f"{base} without wines"] = (
            minor,
            {k: v for k, v in stored().items() if k != "wines"},
        )
        cases[f"{base} without revision"] = (
            minor,
            {k: v for k, v in stored().items() if k != "revision"},
        )
        cases[f"{base} invalid revision"] = (minor, stored(revision=0))
        cases[f"{base} wines not a list"] = (minor, stored(wines={}))
        cases[f"{base} wine not an object"] = (
            minor,
            mutated_stored(stored(), lambda d: d["wines"].__setitem__(0, 3)),
        )
        cases[f"{base} unknown key"] = (minor, stored(foo=1))
        if minor >= 3:
            cases[f"{base} entry of an unknown wine"] = (
                minor,
                mutated_stored(
                    stored(),
                    lambda d: d["consumption"][0].__setitem__("wine_id", ENTRY_A),
                ),
            )
            cases[f"{base} invalid entry"] = (
                minor,
                mutated_stored(
                    stored(),
                    lambda d: d["consumption"][0].__setitem__("rating", 6),
                ),
            )
            cases[f"{base} consumption not a list"] = (minor, stored(consumption={}))
            cases[f"{base} entry not an object"] = (
                minor,
                mutated_stored(stored(), lambda d: d["consumption"].append(None)),
            )
        if minor >= 4:
            cases[f"{base} archive not a list"] = (minor, stored(archive={}))
            cases[f"{base} archive wine in use"] = (
                minor,
                mutated_stored(
                    stored(), lambda d: d["archive"][0].__setitem__("quantity", 2)
                ),
            )
        if minor >= 5:
            cases[f"{base} reserved more than stored"] = (
                minor,
                mutated_stored(
                    stored(), lambda d: d["wines"][0].__setitem__("reserved", 9)
                ),
            )
    # Entries that name a wine by an ID with a stored value: the value is kept.
    cases["minor 3 value kept"] = (
        3,
        mutated_stored(
            {**{k: v for k, v in build(3).items() if k != "format_version"}},
            lambda d: d["consumption"][0].update(value_cents=5, rating=3),
        )
        | {"revision": 3},
    )
    cases["minor 3 wine value filled"] = (
        3,
        {
            "revision": 3,
            "wines": [
                {
                    k: v
                    for k, v in wine(WINE_A, "A", 1, value_cents=999).items()
                    if k not in LATER_KEYS[1:]
                }
            ],
            "consumption": [
                {
                    "id": ENTRY_A,
                    "wine_id": WINE_A,
                    "at": NOW,
                    "count": 1,
                    "reason": "drunk",
                    "note": None,
                }
            ],
        },
    )
    cases["minor 1 no location"] = (
        1,
        {
            "revision": 4,
            "wines": [
                {k: v for k, v in wine(WINE_A, "A", 1).items() if k not in LATER_KEYS}
            ],
        },
    )
    return cases


LATER_KEYS = ("location", "tags", "reserved", "reserved_note")


def mutated_stored(
    document: dict[str, Any], change: Callable[[dict[str, Any]], None]
) -> dict[str, Any]:
    document = copy.deepcopy(document)
    change(document)
    return document


def describe(error: InventoryError) -> dict[str, Any]:
    return {
        "error": error.code,
        "key": error.key,
        "message": error.message,
        "placeholders": error.placeholders,
    }


def export_outcome(case: Any) -> Any:
    text = json.dumps(case) if isinstance(case, dict) else case
    try:
        result = parse_export(text)
    except InventoryError as err:
        return describe(err)
    return {"ok": result}


async def migrate_outcome(minor: int, data: Any) -> Any:
    async def run(function: Callable[..., Any], *args: Any) -> Any:
        return function(*args)

    stub = SimpleNamespace(hass=SimpleNamespace(async_add_executor_job=run))
    try:
        result = await _CheckedStore._async_migrate_func(  # type: ignore[arg-type]
            stub, 1, minor, copy.deepcopy(data)
        )
    except InventoryError as err:
        return {"refused": describe(err)["key"]}
    except StorageUnreadableError:
        return {"refused": "unsupported"}
    return {"ok": result}


async def all_outcomes() -> dict[str, Any]:
    outcomes: dict[str, Any] = {}
    for name, case in export_cases().items():
        outcomes[f"export {name}"] = export_outcome(case)
    for name, (minor, data) in storage_cases().items():
        outcomes[f"storage {name}"] = await migrate_outcome(minor, data)
    outcomes["storage newer minor"] = await migrate_outcome(
        STORAGE_MINOR_VERSION + 1, {"revision": 1, "wines": []}
    )
    return outcomes


async def test_every_version_is_upgraded_and_refused_as_recorded() -> None:
    outcomes = json.loads(json.dumps(await all_outcomes()))
    if os.environ.get("WINE_PINS_WRITE"):
        PINS.write_text(
            json.dumps(outcomes, indent=1, ensure_ascii=False, sort_keys=True) + "\n",
            encoding="utf-8",
            newline="\n",
        )
    pinned = json.loads(PINS.read_text(encoding="utf-8"))
    assert outcomes.keys() == pinned.keys()
    changed = {
        name: outcome for name, outcome in outcomes.items() if outcome != pinned[name]
    }
    assert changed == {}


def test_the_corpus_covers_valid_documents_of_every_version() -> None:
    cases = export_cases()
    for version in range(1, 8):
        result = export_outcome(cases[f"v{version} valid"])
        assert "ok" in result, (version, result)
    pins = json.loads(PINS.read_text(encoding="utf-8"))
    for minor in range(1, 7):
        assert "ok" in pins[f"storage minor {minor} valid"], minor


@pytest.mark.parametrize("name", ["export v1 valid", "storage minor 1 valid"])
def test_a_valid_old_document_comes_out_in_the_current_shape(name: str) -> None:
    result = json.loads(PINS.read_text(encoding="utf-8"))[name]["ok"]
    wines = result[0] if name.startswith("export") else result["wines"]
    first = wines[0] if isinstance(wines, list) else next(iter(wines.values()))
    assert first["tags"] == []
    assert first["location"] is None
    assert (first["reserved"], first["reserved_note"]) == (0, None)


# --- The chain itself --------------------------------------------------------------


def test_storage_and_export_are_one_ladder() -> None:
    from custom_components.wine_inventory import upgrade as chain
    from custom_components.wine_inventory.model import EXPORT_FORMAT_VERSION

    assert STORAGE_MINOR_VERSION == EXPORT_FORMAT_VERSION
    # One step for each version above the first.
    assert len(chain._STEPS) == EXPORT_FORMAT_VERSION - 1


@pytest.mark.parametrize("version", range(0, 8))
def test_every_version_comes_out_in_the_current_shape(version: int) -> None:
    from custom_components.wine_inventory.model import (
        CONSUMPTION_FIELDS,
        STORED_FIELDS,
    )
    from custom_components.wine_inventory.upgrade import upgrade

    document = build(max(version, 1))
    upgraded = upgrade(document, version)

    assert set(upgraded) == set(current_document())
    for item in [*upgraded["wines"], *upgraded["archive"]]:
        assert set(item) == set(STORED_FIELDS)
    for item in upgraded["consumption"]:
        assert set(item) == set(CONSUMPTION_FIELDS)
    # A document is not changed in place.
    assert document == build(max(version, 1))


def test_a_current_document_is_not_changed() -> None:
    from custom_components.wine_inventory.upgrade import upgrade

    assert upgrade(current_document(), 7) == current_document()

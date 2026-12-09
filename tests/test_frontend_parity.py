"""Limits, enums and the keeping table of the panel match the server.

The panel mirrors some rules for immediate feedback; the server stays the
authority. This reads the ``export const`` values from ``frontend/src`` and
compares them with the server, so that a change on one side fails here.
"""

from __future__ import annotations

import ast
import json
import re
from pathlib import Path
from typing import Any

import pytest

from custom_components.wine_inventory import model as server
from custom_components.wine_inventory.model import OPEN_KEEPING_DAYS

SRC = Path(__file__).parent.parent / "frontend" / "src"

_ARITHMETIC = re.compile(r"^[\d_\s*()]+$")


def js_constants(name: str) -> dict[str, Any]:
    """The literal ``export const`` values of one module (numbers, string lists)."""
    text = (SRC / name).read_text(encoding="utf-8")
    values: dict[str, Any] = {}
    for match in re.finditer(
        r"^export const (\w+) = (.*?);$", text, re.MULTILINE | re.DOTALL
    ):
        source = match.group(2).strip()
        if source.startswith("new Set("):
            source = source.removeprefix("new Set(").removesuffix(")")
        try:
            if _ARITHMETIC.match(source):
                values[match.group(1)] = eval(source, {"__builtins__": {}})  # noqa: S307
            else:
                values[match.group(1)] = ast.literal_eval(source)
        except ValueError, SyntaxError:
            continue  # not a literal (a function, a regex, a reference)
    return values


# (module, constant in the panel) -> constant on the server.
#
# Not compared on purpose: backup.js `MAX_RESTORE_BYTES` (3 MiB, the plain JSON
# payload that fits a WebSocket message) and the server's `MAX_RESTORE_BYTES`
# (64 MiB, the inflated text). They share a name but mean different things.
# Likewise `STATUSES` in climate.js are climate states, not drinking statuses.
LIMITS = {
    ("tags.js", "MAX_TAGS"): "MAX_TAGS",
    ("tags.js", "MAX_TAG_CHARS"): "MAX_TAG",
    ("wine-form.js", "MAX_LOCATION_CHARS"): "MAX_LOCATION",
    ("format.js", "MAX_VALUE_CENTS"): "MAX_VALUE_CENTS",
    ("consumption.js", "MAX_NOTE_LENGTH"): "MAX_CONSUMPTION_NOTE",
    ("acquisition.js", "MAX_SOURCE_LENGTH"): "MAX_SOURCE",
    ("acquisition.js", "MAX_SUGGESTIONS"): "MAX_SOURCES_LISTED",
    ("importing.js", "MAX_IMPORT_ITEMS"): "MAX_IMPORT_ITEMS",
    ("history.js", "MAX_HISTORY_LIMIT"): "MAX_HISTORY_LIMIT",
    ("opened.js", "MAX_OPENED"): "MAX_OPENED",
    ("opened.js", "MAX_OPENED_NOTE"): "MAX_OPENED_NOTE",
    ("reservation.js", "MAX_RESERVED_NOTE"): "MAX_TEXT",
}

ENUMS = {
    ("logic.js", "WINE_TYPES"): "WINE_TYPES",
    ("consumption.js", "REASONS"): "CONSUMPTION_REASONS",
    ("consumption.js", "ORIGIN_TYPES"): "ACQUISITION_TYPES",
    ("opened.js", "PRESERVATIONS"): "PRESERVATIONS",
    ("logic.js", "PRIORITY_STATUSES"): "PRIORITY_STATUSES",
}


@pytest.mark.parametrize(("source", "name"), LIMITS)
def test_limit_matches_server(source: str, name: str) -> None:
    constants = js_constants(source)
    assert name in constants, f"{source} no longer exports {name}"
    assert constants[name] == getattr(server, LIMITS[(source, name)])


def test_restore_formats_run_from_the_oldest_to_the_current_format() -> None:
    # The panel tells a file of a format the server reads from one it does not.
    formats = js_constants("backup.js")["RESTORE_FORMATS"]
    assert formats == list(
        range(server.OLDEST_FORMAT_VERSION, server.EXPORT_FORMAT_VERSION + 1)
    )


def test_acquisition_note_has_the_consumption_note_limit() -> None:
    # The panel uses one note length for both logs.
    assert server.MAX_ACQUISITION_NOTE == server.MAX_CONSUMPTION_NOTE


@pytest.mark.parametrize(("source", "name"), ENUMS)
def test_enum_matches_server(source: str, name: str) -> None:
    constants = js_constants(source)
    assert name in constants, f"{source} no longer exports {name}"
    expected = getattr(server, ENUMS[(source, name)])
    assert set(constants[name]) == set(expected)


def test_keeping_table_matches_server() -> None:
    text = (SRC / "opened.js").read_text(encoding="utf-8")
    table = re.search(r"const KEEPING_DAYS = (\{.*?\n\});", text, re.DOTALL)
    common = re.search(r"const COMMON_KEEPING = (\{.*?\});", text, re.DOTALL)
    assert table
    assert common

    def parse(source: str) -> dict[str, Any]:
        quoted = re.sub(r"(\w+):", r'"\1":', source)
        quoted = re.sub(r",(\s*[}\]])", r"\1", quoted)
        return json.loads(quoted)

    special = parse(table.group(1))
    rest = parse(common.group(1))
    for wine_type, ways in OPEN_KEEPING_DAYS.items():
        frontend = special.get(wine_type, rest)
        for way, (low, high) in ways.items():
            assert frontend[way] == [low, high], (wine_type, way)
    assert set(special) <= set(OPEN_KEEPING_DAYS)

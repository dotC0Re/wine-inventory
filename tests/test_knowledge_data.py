"""Validate the repository data of the wine knowledge (B.8.6, parts 2 and 3).

Self-contained: reads the JSON files directly, no server code involved.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

import pytest

KNOWLEDGE = (
    Path(__file__).resolve().parent.parent
    / "custom_components"
    / "wine_inventory"
    / "knowledge"
)
WINE_TYPES = {
    "red",
    "white",
    "rose",
    "sparkling",
    "dessert",
    "fortified",
    "orange",
    "other",
    "unknown",
}
KEBAB = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
KEYWORD = re.compile(r"^[a-z0-9]+$")
QID = re.compile(r"^Q[0-9]+$")
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def load(name: str) -> dict:
    raw = (KNOWLEDGE / name).read_bytes()
    assert not raw.startswith(b"\xef\xbb\xbf"), "no BOM"
    assert b"\r" not in raw, "LF only"
    return json.loads(raw.decode("utf-8"))


def test_styles_schema() -> None:
    data = load("styles.json")
    assert data["version"] == 1
    styles = data["styles"]
    assert 60 <= len(styles) <= 100
    ids = [style["id"] for style in styles]
    assert len(ids) == len(set(ids))
    for style in styles:
        assert set(style) == {
            "id",
            "names",
            "keywords",
            "wine_type",
            "grape",
            "region",
            "drink_from",
            "drink_until",
        }
        assert KEBAB.match(style["id"])
        assert set(style["names"]) == {"en", "de"}
        assert all(isinstance(n, str) and n for n in style["names"].values())
        assert style["keywords"]
        for words in style["keywords"]:
            assert words
            assert all(KEYWORD.match(word) for word in words), words
        assert style["wine_type"] is None or style["wine_type"] in WINE_TYPES
        for key in ("grape", "region"):
            assert style[key] is None or (isinstance(style[key], str) and style[key])
        low, high = style["drink_from"], style["drink_until"]
        assert isinstance(low, int)
        assert isinstance(high, int)
        assert 0 <= low <= high <= 100


def test_styles_have_no_bare_generic_keywords() -> None:
    too_generic = {"rosso", "rosato", "rouge", "blanc", "red", "white", "wine", "vino"}
    for style in load("styles.json")["styles"]:
        for words in style["keywords"]:
            assert not (len(words) == 1 and words[0] in too_generic), style["id"]


def check_names(name: str, kinds: set[str]) -> list[dict]:
    data = load(name)
    assert data["version"] == 1
    assert data["source"] == "Wikidata, CC0"
    assert DATE.match(data["retrieved"])
    items = data["items"]
    ids = [item["id"] for item in items]
    assert len(ids) == len(set(ids))
    for item in items:
        assert QID.match(item["id"])
        assert item["kind"] in kinds
        for key in ("en", "de"):
            assert isinstance(item[key], str) and item[key].strip()
            assert not re.match(r"^[PQ]\d+$", item[key])
        assert isinstance(item["aliases"], list)
        assert all(isinstance(a, str) and a for a in item["aliases"])
        assert item["en"] not in item["aliases"]
    return items


def test_grapes() -> None:
    items = check_names("grapes.json", {"grape"})
    assert 100 <= len(items) <= 400
    names = {item["en"].casefold() for item in items}
    assert "riesling" in names


def test_regions() -> None:
    items = check_names("regions.json", {"country", "region"})
    countries = [item for item in items if item["kind"] == "country"]
    assert countries
    assert len(items) - len(countries) <= 2000
    assert {"germany", "france"} <= {item["en"].casefold() for item in countries}


def test_wineries() -> None:
    items = check_names("wineries.json", {"winery"})
    assert 100 <= len(items) <= 20000
    for item in items:
        for key in ("country", "region"):
            assert key in item
            assert item[key] is None or (isinstance(item[key], str) and item[key])


def test_file_sizes() -> None:
    small = sum((KNOWLEDGE / n).stat().st_size for n in ("grapes.json", "regions.json"))
    assert small <= 400 * 1024
    assert (KNOWLEDGE / "wineries.json").stat().st_size <= 3 * 1024 * 1024


@pytest.mark.parametrize(
    "name", ["styles.json", "grapes.json", "regions.json", "wineries.json"]
)
def test_files_are_utf8_without_bom(name: str) -> None:
    load(name)

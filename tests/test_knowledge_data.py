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


# --- Ambiguity and names (F-140, F-143, F-150, F-151) ---------------------------

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "fetch_wikidata_names.py"
MIN_ALIAS = 4


def _script():
    import importlib.util

    spec = importlib.util.spec_from_file_location("fetch_wikidata_names", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@pytest.mark.parametrize(
    ("name", "kinds"),
    [
        ("grapes.json", {"grape"}),
        ("regions.json", {"country", "region"}),
        ("wineries.json", {"winery"}),
    ],
)
def test_names_and_aliases_are_unambiguous(name: str, kinds: set[str]) -> None:
    """No text names two items, and no alias is a short code like "CA"."""
    fold = _script().fold
    owners: dict[str, set[str]] = {}
    for item in check_names(name, kinds):
        for text in (item["en"], item["de"], *item["aliases"]):
            owners.setdefault(fold(text), set()).add(item["id"])
        for alias in item["aliases"]:
            assert len(fold(alias)) >= MIN_ALIAS, (item["id"], alias)
    ambiguous = {key: ids for key, ids in owners.items() if len(ids) > 1}
    assert not ambiguous


def test_known_cases_of_the_review() -> None:
    """Canada, South Africa and Croatia lose their codes; Alicante is no alias."""
    regions = {i["en"]: i for i in load("regions.json")["items"]}
    for country, code in (("Canada", "CA"), ("South Africa", "SA"), ("Croatia", "RH")):
        assert code not in regions[country]["aliases"]
    grapes = load("grapes.json")["items"]
    assert not any("Alicante" in item["aliases"] for item in grapes)
    names = {item["en"] for item in load("regions.json")["items"]}
    assert "Bordeaux" in names and "Bordeaux wine region" not in names
    assert {
        key: item[key]
        for item in load("regions.json")["items"]
        if item["id"] == "Q185439"
        for key in ("en", "de")
    } == {"en": "Pfalz", "de": "Pfalz"}


def test_wineries_are_producers() -> None:
    """No generic word and no street address is a winery."""
    script = _script()
    for item in load("wineries.json")["items"]:
        assert script.is_producer(item), item["en"]
    names = {item["en"] for item in load("wineries.json")["items"]}
    assert not names & {"Weingut", "Kellerei", "Pfarrgasse 3"}


def test_cleaning_rules() -> None:
    """The generator rules, on small data."""
    script = _script()
    items = [
        {"id": "Q1", "kind": "region", "en": "Bordeaux wine region", "de": "Bordeaux",
         "aliases": ["Bordelais", "BX"]},
        {"id": "Q2", "kind": "country", "en": "Canada", "de": "Kanada",
         "aliases": ["CA", "Dominion"]},
        {"id": "Q3", "kind": "region", "en": "Alsace", "de": "Elsass",
         "aliases": ["Alicante", "Grand Est"]},
        {"id": "Q4", "kind": "region", "en": "Rioja", "de": "Rioja",
         "aliases": ["Alicante", "Grand Est"]},
        {"id": "Q5", "kind": "region", "en": "Alsace", "de": "Alsace", "aliases": []},
        {"id": "Q6", "kind": "region", "en": "Landscape of Wine", "de": "X",
         "aliases": []},
    ]  # fmt: skip

    cleaned = {i["id"]: i for i in script.clean_items(items, "region")}

    assert set(cleaned) == {"Q1", "Q2", "Q3", "Q4"}
    assert cleaned["Q1"]["en"] == "Bordeaux"
    assert cleaned["Q1"]["aliases"] == ["Bordeaux wine region", "Bordelais"]
    assert cleaned["Q2"]["aliases"] == ["Dominion"]
    assert cleaned["Q3"]["aliases"] == cleaned["Q4"]["aliases"] == []
    producers = [
        {"id": "Q7", "kind": "winery", "en": n, "de": n, "aliases": []}
        for n in ("Weingut", "Pfarrgasse 3", "Weingut Mayer", "Corner 103")
    ]
    kept = [i["en"] for i in script.clean_items(producers, "winery")]
    assert kept == ["Weingut Mayer", "Corner 103"]

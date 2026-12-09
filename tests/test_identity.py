"""The wine resolver shared by the actions and the AI capture (B.5.2, B.8.3)."""

from __future__ import annotations

from typing import Any

from custom_components.wine_inventory.identity import resolve_wines, similar_words
from custom_components.wine_inventory.model import ANY_LOCATION


def _wine(name: str, producer: str = "", **fields: Any) -> dict[str, Any]:
    return {
        "name": name,
        "producer": producer,
        "vintage": 2019,
        "bottle_size_ml": 750,
        "location": "",
        **fields,
    }


WINES = {
    "a": _wine("Barolo", "Weingut Rinaldi"),
    "b": _wine("Barolo Riserva", "Rinaldi", vintage=2016, location="Cellar"),
    "c": _wine("Barolo", "Conterno", vintage=2020),
    "d": _wine("Château Léoville", "Domaine Léoville", location="Cellar"),
}


def test_text_exact_ignores_case_and_keeps_order() -> None:
    assert resolve_wines(WINES, "  BAROLO ") == [("a", "exact"), ("c", "exact")]
    assert resolve_wines(WINES, "Barolo", vintage=2020) == [("c", "exact")]
    assert resolve_wines(WINES, "Barolo", location="cellar") == []
    assert resolve_wines(WINES, "Barolo", location="") == [
        ("a", "exact"),
        ("c", "exact"),
    ]


def test_text_exact_does_not_match_a_part_of_the_name() -> None:
    assert resolve_wines(WINES, "Barol") == []
    assert resolve_wines(WINES, "Riserva") == []


def test_partial_name_lists_several_candidates_best_first() -> None:
    assert resolve_wines(WINES, "Riserva Barolo", partial=True) == [("b", "partial")]
    assert resolve_wines(WINES, "Barolo", partial=True) == [
        ("a", "exact"),
        ("c", "exact"),
        ("b", "partial"),
    ]
    assert resolve_wines(WINES, "Rinaldi", partial=True) == [
        ("a", "partial"),
        ("b", "partial"),
    ]
    assert resolve_wines(WINES, "Weingut", partial=True) == []
    assert resolve_wines(WINES, "", partial=True) == []


def test_similar_ignores_accents_order_and_generic_producer_words() -> None:
    assert similar_words({"name": "Léoville", "producer": "Domaine Château"}) == (
        "chateau",
        "leoville",
    )
    assert resolve_wines(WINES, _wine("Rinaldi Barolo", "Rinaldi")) == [
        ("a", "similar")
    ]
    assert resolve_wines(WINES, _wine("Chateau Leoville", "Léoville")) == [
        ("d", "similar")
    ]


def test_exact_candidate_comes_before_similar_ones() -> None:
    wines = {"x": _wine("Barolo Rinaldi", "Weingut"), "y": _wine("Barolo", "Rinaldi")}
    assert resolve_wines(wines, _wine("barolo", "RINALDI")) == [
        ("y", "exact"),
        ("x", "similar"),
    ]


def test_similar_needs_the_same_size_and_vintage() -> None:
    wines = {"a": _wine("Barolo", "Weingut Rinaldi")}
    assert resolve_wines(wines, _wine("Barolo Rinaldi", "")) == [("a", "similar")]
    assert resolve_wines(wines, _wine("Rinaldi Barolo", vintage=2018)) == []
    assert resolve_wines(wines, _wine("Rinaldi Barolo", bottle_size_ml=1500)) == []
    unread = _wine("Rinaldi Barolo", vintage=None, vintage_kind="unknown")
    assert resolve_wines(wines, unread) == [("a", "similar")]


def test_a_candidate_without_words_has_no_similar_hit() -> None:
    wines = {"a": _wine("Weingut", "Domaine")}
    assert resolve_wines(wines, _wine("Estate", "Winery")) == []


def test_any_location_is_the_default() -> None:
    assert resolve_wines(WINES, "Barolo", location=ANY_LOCATION) == resolve_wines(
        WINES, "Barolo"
    )

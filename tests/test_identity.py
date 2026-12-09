"""The wine resolver shared by the actions and the AI capture (B.5.2, B.8.3)."""

from __future__ import annotations

from typing import Any

from custom_components.wine_inventory.identity import (
    rank_candidates,
    resolve_wines,
    similar_words,
)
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


def _stocked(
    name: str,
    producer: str = "",
    *,
    quantity: int = 1,
    vintage: int | None = 2019,
    vintage_kind: str | None = None,
    **fields: Any,
) -> dict[str, Any]:
    kind = vintage_kind or ("known" if vintage is not None else "non_vintage")
    return _wine(
        name,
        producer,
        vintage=vintage,
        vintage_kind=kind,
        quantity=quantity,
        **fields,
    )


def _ids(result: list[dict[str, Any]]) -> list[tuple[str, str, bool]]:
    return [(c["wine_id"], c["kind"], c["same_vintage"]) for c in result]


def test_candidates_have_every_kind_best_first() -> None:
    wines = {
        "partial": _stocked("Barolo Riserva Rinaldi Extra", vintage=2012),
        "similar": _stocked("Barolo", "Rinaldi", vintage=2015),
        "exact": _stocked("Barolo Rinaldi"),
        "other": _stocked("Chianti", "Rinaldi"),
    }
    assert _ids(rank_candidates(wines, _stocked("Barolo Rinaldi"))) == [
        ("exact", "exact", True),
        ("similar", "similar", False),
        ("partial", "partial", False),
    ]


def test_candidates_find_other_vintages_and_sizes_as_similar() -> None:
    wines = {
        "magnum": _stocked("Barolo", "Rinaldi", bottle_size_ml=1500),
        "old": _stocked("Barolo", "Rinaldi", vintage=2010),
        "nv": _stocked("Barolo", "Rinaldi", vintage=None),
    }
    assert _ids(rank_candidates(wines, _stocked("Barolo", "Rinaldi"))) == [
        ("magnum", "similar", True),
        ("old", "similar", False),
        ("nv", "similar", False),
    ]


def test_candidates_use_the_best_kind_once_per_wine() -> None:
    wines = {"a": _stocked("Barolo", "Rinaldi")}
    assert _ids(rank_candidates(wines, _stocked("Barolo", "Rinaldi"))) == [
        ("a", "exact", True)
    ]
    wines = {"a": _stocked("Barolo", "Rinaldi", vintage=2010)}
    assert _ids(rank_candidates(wines, _stocked("Barolo"))) == [("a", "partial", False)]
    assert _ids(rank_candidates(wines, _stocked("Barolo", "Rinaldi"))) == [
        ("a", "similar", False)
    ]


def test_candidates_order_within_a_kind() -> None:
    wines = {
        "a-empty-other": _stocked("Barolo", "R", vintage=2010, quantity=0),
        "b-stock-other": _stocked("Barolo", "R", vintage=2011),
        "c-empty-same": _stocked("Barolo", "R", bottle_size_ml=375, quantity=0),
        "d-stock-same": _stocked("Barolo", "R", bottle_size_ml=1500),
        "e-stock-other": _stocked("Barolo", "R", vintage=2012),
    }
    assert [c["wine_id"] for c in rank_candidates(wines, _stocked("Barolo", "R"))] == [
        "d-stock-same",
        "c-empty-same",
        "b-stock-other",
        "e-stock-other",
        "a-empty-other",
    ]


def test_candidates_stop_at_five() -> None:
    wines = {f"w{n}": _stocked("Barolo", "R", vintage=2000 + n) for n in range(8)}
    assert len(rank_candidates(wines, _stocked("Barolo", "R"))) == 5
    assert len(rank_candidates(wines, _stocked("Barolo", "R"), limit=2)) == 2


def test_candidates_non_vintage_and_unknown_vintage() -> None:
    wines = {
        "nv": _stocked("Brut", "House", vintage=None),
        "v": _stocked("Brut", "House", vintage=2018),
    }
    nv = _stocked("Brut", "House", vintage=None)
    assert _ids(rank_candidates(wines, nv)) == [
        ("nv", "exact", True),
        ("v", "similar", False),
    ]
    # Unknown on one side is never the same vintage, also against a non-vintage wine.
    unread = _stocked("Brut", "House", vintage=None, vintage_kind="unknown")
    assert [c["same_vintage"] for c in rank_candidates(wines, unread)] == [False, False]
    known = _stocked("Brut", "House", vintage=2018)
    assert _ids(rank_candidates(wines, known)) == [
        ("v", "exact", True),
        ("nv", "similar", False),
    ]


def test_candidates_need_words() -> None:
    wines = {"a": _stocked("Weingut", "Domaine")}
    assert rank_candidates(wines, _stocked("Estate", "Winery")) == []
    assert rank_candidates({}, _stocked("Barolo")) == []


def test_any_location_is_the_default() -> None:
    assert resolve_wines(WINES, "Barolo", location=ANY_LOCATION) == resolve_wines(
        WINES, "Barolo"
    )

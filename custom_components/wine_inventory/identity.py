"""Which wine is meant: names, identity keys and one resolver (B.5.2, B.8.3).

Pure domain code, like ``frontend/src/identity.js``. The exact rule of the
actions and the tolerant match of the AI capture both run through
``resolve_wines``.
"""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Mapping
from typing import Any, Final

from .model import ANY_LOCATION, ANY_VINTAGE


def normalize_text(value: str | None) -> str:
    """Normalize a name or producer for comparison (B.5.2).

    NFC and ``casefold`` (so that ß equals ss), whitespace collapsed. Accents
    are kept: "Rosé" and "Rose" are different wines here. The panel does the
    same in ``frontend/src/identity.js``; change both together.
    """
    folded = unicodedata.normalize("NFC", value or "").casefold()
    return " ".join(unicodedata.normalize("NFC", folded).split())


def fold_search(value: str | None) -> str:
    """Normalize for searching: also ignores accents, like the panel's search."""
    stripped = "".join(
        char
        for char in unicodedata.normalize("NFD", value or "")
        if not unicodedata.category(char).startswith("M")
    )
    return normalize_text(stripped)


def duplicate_key(wine: Mapping[str, Any]) -> tuple[str, str, int | None, int]:
    """Return what makes two entries the same wine variant (B.5.2).

    The vintage and bottle size are compared exactly. The storage place is
    deliberately not part of the key (B.8.5, E-09): an invoice or label names
    no place. The same wine in a second place is made through the duplicate
    dialog as a separate variant (``confirm_duplicate``).
    """
    return (
        normalize_text(wine["name"]),
        normalize_text(wine["producer"]),
        wine["vintage"],
        wine["bottle_size_ml"],
    )


# Words that only say what kind of business a producer is; one label prints
# them, the next leaves them out (B.8.3).
GENERIC_PRODUCER_WORDS: Final = frozenset(
    {
        "azienda",
        "agricola",
        "bodega",
        "bodegas",
        "cantina",
        "cantine",
        "domaine",
        "estate",
        "tenuta",
        "weinbau",
        "weingut",
        "weinhaus",
        "weinkellerei",
        "winery",
        "winzergenossenschaft",
        "winzerhof",
    }
)


def similar_words(wine: Mapping[str, Any]) -> tuple[str, ...]:
    """Return the words of name and producer for the tolerant match (B.8.3).

    Case, accents, punctuation, the order of the words and repeated words are
    ignored (an AI may repeat the producer in the name), and so are words that
    only name a kind of business, such as "Weingut".
    """
    text = fold_search(f"{wine.get('name') or ''} {wine.get('producer') or ''}")
    words = set(re.sub(r"[\W_]+", " ", text).split()) - GENERIC_PRODUCER_WORDS
    return tuple(sorted(words))


MATCH_KINDS: Final = ("exact", "similar", "partial")


def resolve_wines(
    wines: Mapping[str, Mapping[str, Any]],
    query: str | Mapping[str, Any],
    *,
    vintage: Any = ANY_VINTAGE,
    location: Any = ANY_LOCATION,
    partial: bool = False,
) -> list[tuple[str, str]]:
    """Return ``(wine_id, kind)`` for the wines a query may mean, best first.

    A text query is a name. ``exact``: the same normalized name (B.5.2). With
    ``partial=True``, a wine whose name and producer contain all words of the
    query is a ``partial`` hit; ``similar`` is not used for a text.

    A mapping is a recognized wine (``name``, ``producer``, ``vintage``,
    ``bottle_size_ml``, optional ``vintage_kind``). ``exact``: the same
    duplicate key. ``similar``: the same bottle size and the same words in name
    and producer (``similar_words``); the vintage must match unless none was
    read (``vintage_kind`` is ``unknown``).

    ``vintage`` and ``location`` narrow a text query down; ``location`` is
    compared like a name and an empty text means no storage place. Within one
    kind the order of ``wines`` is kept.
    """
    place = None if location is ANY_LOCATION else normalize_text(location)
    hits: list[tuple[int, str]] = []
    for wine_id, wine in wines.items():
        if place is not None and normalize_text(wine["location"]) != place:
            continue
        if isinstance(query, str):
            kind = _text_kind(wine, query, vintage, partial)
        else:
            kind = _wine_kind(wine, query)
        if kind is not None:
            hits.append((MATCH_KINDS.index(kind), wine_id))
    hits.sort(key=lambda hit: hit[0])
    return [(wine_id, MATCH_KINDS[rank]) for rank, wine_id in hits]


def _text_kind(
    wine: Mapping[str, Any], query: str, vintage: Any, partial: bool
) -> str | None:
    if vintage is not ANY_VINTAGE and wine["vintage"] != vintage:
        return None
    if normalize_text(wine["name"]) == normalize_text(query):
        return "exact"
    words = set(similar_words({"name": query})) if partial else set()
    return "partial" if words and words <= set(similar_words(wine)) else None


def _wine_kind(wine: Mapping[str, Any], candidate: Mapping[str, Any]) -> str | None:
    if duplicate_key(wine) == duplicate_key(candidate):
        return "exact"
    if wine["bottle_size_ml"] != candidate["bottle_size_ml"]:
        return None
    if candidate.get("vintage_kind") != "unknown" and (
        wine["vintage"] != candidate["vintage"]
    ):
        return None
    words = similar_words(candidate)
    return "similar" if words and similar_words(wine) == words else None


MAX_CANDIDATES: Final = 5


def rank_candidates(
    wines: Mapping[str, Mapping[str, Any]],
    recognized: Mapping[str, Any],
    *,
    limit: int = MAX_CANDIDATES,
) -> list[dict[str, Any]]:
    """Return the wines a photographed bottle may be, best first (B.8.14).

    ``wines`` is the catalog (never the archive). Each result is
    ``{wine_id, kind, same_vintage}``; a wine appears once, with its best kind:
    ``exact`` (the duplicate key), ``similar`` (the same words in name and
    producer, any vintage and bottle size) or ``partial`` (all words of the
    recognized name in name and producer). Within a kind, a wine of the same
    vintage comes first, then one in stock, then the catalog order.
    """
    words = similar_words(recognized)
    name_words = set(similar_words({"name": recognized.get("name")}))
    ranked: list[tuple[int, bool, bool, int, str]] = []
    for position, (wine_id, wine) in enumerate(wines.items()):
        if duplicate_key(wine) == duplicate_key(recognized):
            kind = "exact"
        elif words and similar_words(wine) == words:
            kind = "similar"
        elif name_words and name_words <= set(similar_words(wine)):
            kind = "partial"
        else:
            continue
        ranked.append(
            (
                MATCH_KINDS.index(kind),
                not _same_vintage(wine, recognized),
                not wine.get("quantity", 0) > 0,
                position,
                wine_id,
            )
        )
    ranked.sort()
    return [
        {
            "wine_id": wine_id,
            "kind": MATCH_KINDS[rank],
            "same_vintage": not other_vintage,
        }
        for rank, other_vintage, _empty, _position, wine_id in ranked[:limit]
    ]


def _same_vintage(wine: Mapping[str, Any], recognized: Mapping[str, Any]) -> bool:
    """Both vintages known and equal, or both non-vintage; unknown is never."""
    kind = wine.get("vintage_kind")
    if kind != recognized.get("vintage_kind"):
        return False
    if kind == "known":
        return wine["vintage"] == recognized["vintage"]
    return kind == "non_vintage"

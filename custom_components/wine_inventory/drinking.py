"""Rules on names, drinking windows and opened bottles (B.5, B.8.11, B.8.12)."""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Iterable, Mapping
from datetime import date, datetime, tzinfo
from typing import Any, Final

from .model import (
    MAX_YEAR,
    MIN_YEAR,
    OPEN_KEEPING_DAYS,
    PRIORITY_STATUSES,
    STATUSES,
    Wine,
)


def normalize_text(value: str | None) -> str:
    """Normalize a name or producer for comparison (B.5.2)."""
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
    """Return what makes two entries the same wine variant."""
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


def drinking_status(drink_from: int | None, drink_until: int | None, year: int) -> str:
    """Return the drinking status for a year; the first matching row wins."""
    if drink_from is None or drink_until is None:
        return "unknown"
    if year < drink_from:
        return "too_early"
    if year > drink_until:
        return "past_window"
    if drink_until <= year + 1:
        return "due_soon"
    return "ready"


def priority_sort_key(wine: Mapping[str, Any]) -> tuple[int, int, str]:
    """Sort by status, then earliest end of the window, then name.

    Expects a wine that already carries its computed ``status``.
    """
    end = wine["drink_until"]
    return (
        STATUSES.index(wine["status"]),
        MAX_YEAR + 1 if end is None else end,
        normalize_text(wine["name"]),
    )


def summarize(wines: list[Wine]) -> dict[str, int]:
    """Count bottles and add up the known values; wines need a ``status``.

    Reserved bottles have no priority (B.8.9).
    """
    summary = {
        "bottles": 0,
        "priority_bottles": 0,
        "reserved_bottles": 0,
        "value_cents": 0,
        "unvalued_bottles": 0,
        "active_wines": 0,
    }
    for wine in wines:
        quantity = wine["quantity"]
        summary["bottles"] += quantity
        if quantity > 0:
            summary["active_wines"] += 1
        summary["reserved_bottles"] += wine["reserved"]
        if wine["status"] in PRIORITY_STATUSES:
            summary["priority_bottles"] += quantity - wine["reserved"]
        if wine["value_cents"] is None:
            summary["unvalued_bottles"] += quantity
        else:
            summary["value_cents"] += quantity * wine["value_cents"]
    return summary


OVERVIEW_URGENT_MAX: Final = 5


OVERVIEW_TEXT_MAX: Final = 60


EVENT_LINES_MAX: Final = 20


# Most urgent first when two kinds fall on the same day.
EVENT_KINDS: Final = ("past_window", "due_soon", "ready")


_KIND_NAMES: Final = {
    "en": {
        "ready": "Ready to drink",
        "due_soon": "Drink soon",
        "past_window": "Window over",
    },
    "de": {
        "ready": "Trinkreif",
        "due_soon": "Bald trinken",
        "past_window": "Fenster überschritten",
    },
}


def _one_line(value: Any, limit: int = OVERVIEW_TEXT_MAX) -> str:
    """Flatten a text to one line and cut it."""
    text = " ".join(str(value or "").split())
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def _unreserved(wine: Mapping[str, Any]) -> int:
    return wine["quantity"] - wine["reserved"]


def drinking_overview(wines: Iterable[Mapping[str, Any]], year: int) -> dict[str, Any]:
    """Count unreserved bottles and wines per drinking status (B.8.11).

    Only ``ready``, ``due_soon`` and ``past_window`` are listed; the last two
    carry the five most urgent wines. Wines without an unreserved bottle do
    not count.
    """
    overview: dict[str, Any] = {
        kind: {"bottles": 0, "wines": 0} for kind in ("ready", *PRIORITY_STATUSES)
    }
    members: dict[str, list[dict[str, Any]]] = {kind: [] for kind in overview}
    for wine in wines:
        bottles = _unreserved(wine)
        status = drinking_status(wine["drink_from"], wine["drink_until"], year)
        if bottles < 1 or status not in overview:
            continue
        overview[status]["bottles"] += bottles
        overview[status]["wines"] += 1
        members[status].append({**wine, "status": status, "_bottles": bottles})
    for kind in PRIORITY_STATUSES:
        members[kind].sort(key=priority_sort_key)
        overview[kind]["most_urgent"] = [
            {
                "name": _one_line(wine["name"]),
                "producer": _one_line(wine["producer"]) or None,
                "vintage": wine["vintage"],
                "bottles": wine["_bottles"],
                "drink_until": wine["drink_until"],
                "wine_id": wine["id"],
            }
            for wine in members[kind][:OVERVIEW_URGENT_MAX]
        ]
    return overview


def _count_text(count: int, one: str, many: str) -> str:
    return f"{count} {one if count == 1 else many}"


def drinking_events(
    wines: Iterable[Mapping[str, Any]], language: str = "en"
) -> list[dict[str, Any]]:
    """Return the status changes of the drinking windows as grouped events.

    One entry per kind and year with ``uid``, ``kind``, ``year``, ``summary``
    and ``description``, sorted by year, then ``past_window``, ``due_soon``,
    ``ready``. The day is 1 January of the year (B.8.11).
    """
    german = language.startswith("de")
    names = _KIND_NAMES["de" if german else "en"]
    groups: dict[tuple[str, int], list[dict[str, Any]]] = {}
    for wine in wines:
        start, end = wine["drink_from"], wine["drink_until"]
        if start is None or end is None or _unreserved(wine) < 1:
            continue
        for year in {start, end - 1, end + 1}:
            if not MIN_YEAR <= year <= MAX_YEAR:
                continue
            status = drinking_status(start, end, year)
            before = drinking_status(start, end, year - 1)
            if status in EVENT_KINDS and status != before:
                groups.setdefault((status, year), []).append({**wine, "status": status})
    events = []
    for (kind, year), members in sorted(
        groups.items(), key=lambda item: (item[0][1], EVENT_KINDS.index(item[0][0]))
    ):
        members.sort(key=priority_sort_key)
        bottles = sum(_unreserved(wine) for wine in members)
        if german:
            counts = (
                f"{_count_text(len(members), 'Wein', 'Weine')} "
                f"({_count_text(bottles, 'Flasche', 'Flaschen')})"
            )
        else:
            counts = (
                f"{_count_text(len(members), 'wine', 'wines')} "
                f"({_count_text(bottles, 'bottle', 'bottles')})"
            )
        lines = []
        for wine in members[:EVENT_LINES_MAX]:
            label = " ".join(
                part
                for part in (
                    _one_line(wine["name"]),
                    str(wine["vintage"]) if wine["vintage"] is not None else "",
                )
                if part
            )
            producer = _one_line(wine["producer"])
            if producer:
                label = f"{label} – {producer}" if label else producer
            line = f"{label} ({_unreserved(wine)}×)".strip()
            if kind == "ready":
                line += f" {'bis' if german else 'until'} {wine['drink_until']}"
            lines.append(line)
        if len(members) > EVENT_LINES_MAX:
            rest = len(members) - EVENT_LINES_MAX
            lines.append(
                f"… und {_count_text(rest, 'weiterer Wein', 'weitere Weine')}"
                if german
                else f"… and {_count_text(rest, 'more wine', 'more wines')}"
            )
        events.append(
            {
                "uid": f"{kind}-{year}",
                "kind": kind,
                "year": year,
                "summary": f"{names[kind]}: {counts}",
                "description": "\n".join(lines),
            }
        )
    return events


OPEN_LISTED_MAX: Final = 10


def keeping_days(wine_type: str, preservation: str) -> tuple[int | None, int]:
    """Return the usual keeping time of an opened bottle in days.

    The lower end is ``None`` where the table says "up to" (B.8.12).
    """
    return OPEN_KEEPING_DAYS[wine_type][preservation]


def open_days(opened_at: str, today: date, tz: tzinfo) -> int:
    """Count the whole local calendar days since a bottle was opened (F-155)."""
    opened = datetime.fromisoformat(opened_at).astimezone(tz).date()
    return max(0, (today - opened).days)


_OPEN_URGENCY: Final = {"past": 0, "last_day": 1, "fresh": 2}


def open_state(wine_type: str, preservation: str, days: int) -> str:
    """Return ``fresh``, ``last_day`` or ``past`` for a record open for ``days``."""
    longest = keeping_days(wine_type, preservation)[1]
    if days < longest:
        return "fresh"
    return "last_day" if days == longest else "past"

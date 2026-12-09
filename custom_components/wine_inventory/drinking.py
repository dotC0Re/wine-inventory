"""Rules on drinking windows and opened bottles (B.5.3, B.8.11, B.8.12).

Pure functions on plain wine mappings: no Home Assistant, no storage, no clock.
The caller passes the year (or the day and time zone) so that the "HA local
year" of B.5.3 is decided in one place and the rules stay testable. How the
results are shown is the business of the entities and the panel, not of this
module.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from datetime import date, datetime, tzinfo
from typing import Any, Final

from .identity import normalize_text
from .model import (
    MAX_YEAR,
    MIN_YEAR,
    OPEN_KEEPING_DAYS,
    PRIORITY_STATUSES,
    STATUSES,
    Wine,
)


def drinking_status(drink_from: int | None, drink_until: int | None, year: int) -> str:
    """Return the drinking status for a year; the first matching row wins.

    The order of the tests is the table of B.5.3. ``due_soon`` is tested after
    ``past_window``, so a window that ends this year or next is still drinkable.
    """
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

    Expects a wine that already carries its computed ``status``. A wine without
    a window ends after every real year, so it sorts last within its status.
    """
    end = wine["drink_until"]
    return (
        STATUSES.index(wine["status"]),
        MAX_YEAR + 1 if end is None else end,
        normalize_text(wine["name"]),
    )


def summarize(wines: list[Wine]) -> dict[str, int]:
    """Count bottles and add up the known values; wines need a ``status``.

    Reserved bottles have no priority (B.8.9): they stay in ``bottles`` but are
    taken out of ``priority_bottles``, because they are promised to an occasion.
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

    The result feeds the sensors, whose attributes go into the recorder's
    ``_unrecorded_attributes``; so it holds only name, producer, vintage,
    bottles, window end and ID, never a value or a note (B.8.11, privacy).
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

    The status can only change in three years of a window: ``drink_from``
    (to ``ready`` or, for a short window, ``due_soon``), ``drink_until - 1``
    (``due_soon``) and ``drink_until + 1`` (``past_window``). Comparing each
    with the year before drops a kind that never happens, for example no
    ``ready`` event for a window of one or two years. Only unreserved bottles
    count, and only name, producer, vintage and counts are put into the text.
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
    """Count the whole local calendar days since a bottle was opened (F-155).

    The stored time is UTC; it is converted to ``tz`` (the HA time zone) before
    the date is taken, so a bottle opened at 23:30 local time counts as opened
    that day, not the next. Never negative.
    """
    opened = datetime.fromisoformat(opened_at).astimezone(tz).date()
    return max(0, (today - opened).days)


_OPEN_URGENCY: Final = {"past": 0, "last_day": 1, "fresh": 2}


def open_state(wine_type: str, preservation: str, days: int) -> str:
    """Return ``fresh``, ``last_day`` or ``past`` for a record open for ``days``.

    Only the upper end of the keeping time counts: ``last_day`` is the day on
    which the longest usual keeping time is reached, ``past`` is after it.
    """
    longest = keeping_days(wine_type, preservation)[1]
    if days < longest:
        return "fresh"
    return "last_day" if days == longest else "past"

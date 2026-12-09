"""What shall we open? The rules of the suggestion (B.8.14, V-27).

Pure functions on plain mappings: no Home Assistant, no storage, no clock and
no AI. The caller passes the year, the local day and the time zone, so that
"days" are counted in Home Assistant's time zone as for the open bottles
(F-155). The wording of the reasons is the business of the panel; here they
are codes with numbers.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from datetime import date, tzinfo
from typing import Any, Final

from .drinking import (
    drinking_status,
    keeping_days,
    open_days,
    open_state,
    priority_sort_key,
)
from .errors import _field_invalid, _invalid
from .identity import normalize_text
from .model import (
    ANY_LOCATION,
    MAX_LOCATION,
    MAX_TAGS,
    SUGGEST_DEFAULT_COUNT,
    SUGGEST_MANY_BOTTLES,
    SUGGEST_MAX_COUNT,
    SUGGEST_MAX_EXCLUDE,
    SUGGEST_RECENT_DAYS,
    SUGGEST_RECENT_GRAPE_DAYS,
    WINE_TYPES,
)
from .validation import _choice, _int_in_range, _parsed_at, _text, validate_tag

# Only these can be suggested; ``too_early`` never (B.8.14).
SUGGESTED_STATUSES: Final = frozenset({"past_window", "due_soon", "ready", "unknown"})
# An open bottle is shown while it keeps; one past its time is a matter for the
# open-bottle list, not for this sheet.
SHOWN_OPEN_STATES: Final = frozenset({"fresh", "last_day"})
# The extra fields of the action (B.8.14).
DETAIL_FIELDS: Final = (
    "name",
    "producer",
    "vintage",
    "vintage_kind",
    "wine_type",
    "location",
)


@dataclass(frozen=True)
class SuggestRequest:
    """A checked request; ``location`` is ``ANY_LOCATION`` or a comparison key."""

    count: int
    wine_type: str | None
    tags: frozenset[str]
    location: Any
    exclude: frozenset[str]


def parse_request(
    count: Any = None,
    wine_type: Any = None,
    tags: Any = None,
    location: Any = ANY_LOCATION,
    exclude: Any = None,
) -> SuggestRequest:
    """Check the fields of ``suggest`` and return them ready for the rules.

    ``None`` means "not given" for every field except ``location``, where it
    asks for the wines without a place, as an empty text does (B.8.5). Errors
    are ``invalid_input`` with the keys of the same fields elsewhere.
    """
    checked_count = (
        SUGGEST_DEFAULT_COUNT
        if count is None
        else _int_in_range(count, 1, SUGGEST_MAX_COUNT, "count")
    )
    checked_type = (
        None if wine_type is None else _choice(wine_type, WINE_TYPES, "wine_type")
    )
    wanted_tags: set[str] = set()
    if tags is not None:
        if not isinstance(tags, list | tuple):
            raise _field_invalid("tags_list_required", "list required.", "tags")
        wanted_tags = {normalize_text(validate_tag(tag)) for tag in tags}
        if len(wanted_tags) > MAX_TAGS:
            raise _field_invalid(
                "too_many_tags",
                f"at most {MAX_TAGS} tags are possible.",
                "tags",
                maximum=MAX_TAGS,
            )
    place: Any = ANY_LOCATION
    if location is not ANY_LOCATION:
        place = normalize_text(_text(location, "location", MAX_LOCATION))
    excluded: set[str] = set()
    if exclude is not None:
        if not isinstance(exclude, list | tuple):
            raise _field_invalid("tags_list_required", "list required.", "wine_id")
        if len(exclude) > SUGGEST_MAX_EXCLUDE:
            # No key of its own: the panel has a text for this one (B.8.14).
            raise _invalid(
                "too_many_wines",
                f"At most {SUGGEST_MAX_EXCLUDE} wines can be excluded.",
                maximum=SUGGEST_MAX_EXCLUDE,
            )
        for wine_id in exclude:
            if not isinstance(wine_id, str):
                raise _field_invalid("text_required", "text required.", "wine_id")
            excluded.add(wine_id)
    return SuggestRequest(
        checked_count, checked_type, frozenset(wanted_tags), place, frozenset(excluded)
    )


def _grape_key(wine: Mapping[str, Any]) -> tuple[str, str] | None:
    """Return wine type and grape as one comparison key, or None without grape."""
    grape = normalize_text(wine["grape"])
    return (wine["wine_type"], grape) if grape else None


def _variety_keys(wine: Mapping[str, Any]) -> set[tuple[str, ...]]:
    """Return the kinds a wine stands for in the variety rule.

    Wine type and grape (when known), and always the wine itself by name and
    producer, so the same wine in two places or sizes counts once.
    """
    keys: set[tuple[str, ...]] = {
        ("wine", normalize_text(wine["name"]), normalize_text(wine["producer"]))
    }
    if (grape := _grape_key(wine)) is not None:
        keys.add(grape)
    return keys


def _reasons(wine: Mapping[str, Any], status: str, free: int, days: int | None):
    """Return the reason codes of one suggestion, the main one first (B.8.14)."""
    if status in ("past_window", "due_soon"):
        reasons: list[dict[str, Any]] = [
            {"code": status, "drink_until": wine["drink_until"]}
        ]
    elif status == "ready":
        reasons = [{"code": "ready", "drink_from": wine["drink_from"]}]
    else:
        reasons = [{"code": "no_window"}]
    if days is None:
        reasons.append({"code": "never_drunk"})
    else:
        reasons.append({"code": "last_drunk", "days": days})
    if free >= SUGGEST_MANY_BOTTLES:
        reasons.append({"code": "bottles", "count": free})
    return reasons


def _open_records(
    wines: Mapping[str, Mapping[str, Any]],
    opened: Iterable[Mapping[str, Any]],
    today: date,
    tz: tzinfo,
    details: bool,
) -> list[dict[str, Any]]:
    """Return the open bottles that still keep, the longest open first."""
    result = []
    for record in sorted(opened, key=_parsed_at):
        wine = wines.get(record["wine_id"])
        if wine is None:
            continue
        days = open_days(record["opened_at"], today, tz)
        if (
            open_state(wine["wine_type"], record["preservation"], days)
            not in SHOWN_OPEN_STATES
        ):
            continue
        low, high = keeping_days(wine["wine_type"], record["preservation"])
        item = {
            "wine_id": record["wine_id"],
            "id": record["id"],
            "opened_at": record["opened_at"],
            "preservation": record["preservation"],
            "note": record["note"],
            "keeps_min_days": low,
            "keeps_max_days": high,
        }
        if details:
            item["name"] = wine["name"]
        result.append(item)
    return result


def suggest(
    wines: Mapping[str, Mapping[str, Any]],
    archive: Mapping[str, Mapping[str, Any]],
    consumption: Iterable[Mapping[str, Any]],
    opened: Iterable[Mapping[str, Any]],
    *,
    year: int,
    today: date,
    tz: tzinfo,
    request: SuggestRequest,
    details: bool = False,
) -> dict[str, Any]:
    """Return ``{as_of_year, open, suggestions}`` (B.8.14).

    ``wines`` and ``archive`` map IDs to wines; the log of the consumption
    includes entries of archived wines, which give the grape of a recent
    bottle. With ``details`` each suggestion also carries name, producer,
    vintage, vintage kind, wine type and place, and each open bottle its
    wine's name (the action).
    """
    opened = list(opened)
    open_ids = {record["wine_id"] for record in opened}

    # Last "drunk" withdrawal per wine, and the kinds drunk in the last week.
    last_drunk: dict[str, Mapping[str, Any]] = {}
    recent_grapes: set[tuple[str, str]] = set()
    for entry in consumption:
        if entry["reason"] != "drunk":
            continue
        wine_id = entry["wine_id"]
        if wine_id not in last_drunk or _parsed_at(entry) > _parsed_at(
            last_drunk[wine_id]
        ):
            last_drunk[wine_id] = entry
        if open_days(entry["at"], today, tz) <= SUGGEST_RECENT_GRAPE_DAYS:
            wine = wines.get(wine_id) or archive.get(wine_id)
            if wine is not None and (key := _grape_key(wine)):
                recent_grapes.add(key)
    days_since = {
        wine_id: open_days(entry["at"], today, tz)
        for wine_id, entry in last_drunk.items()
    }

    ranked: list[tuple[tuple[Any, ...], dict[str, Any], str, int]] = []
    for wine in wines.values():
        free = wine["quantity"] - wine["reserved"]
        status = drinking_status(wine["drink_from"], wine["drink_until"], year)
        if (
            free < 1
            or status not in SUGGESTED_STATUSES
            or wine["id"] in open_ids
            or wine["id"] in request.exclude
            or (
                request.wine_type is not None and wine["wine_type"] != request.wine_type
            )
            or (
                request.location is not ANY_LOCATION
                and normalize_text(wine["location"]) != request.location
            )
            or not request.tags <= {normalize_text(tag) for tag in wine["tags"]}
        ):
            continue
        days = days_since.get(wine["id"])
        grape = _grape_key(wine)
        recent = (days is not None and days <= SUGGEST_RECENT_DAYS) or (
            grape is not None and grape in recent_grapes
        )
        base = priority_sort_key({**wine, "status": status})
        key = (base[0], recent, base[1], -free, base[2], wine["id"])
        ranked.append((key, dict(wine), status, free))
    ranked.sort(key=lambda item: item[0])

    # Variety: a kind that is already chosen is skipped while others are left;
    # what was skipped fills up afterwards, in its order.
    chosen: list[tuple[dict[str, Any], str, int]] = []
    skipped: list[tuple[dict[str, Any], str, int]] = []
    kinds: set[tuple[str, ...]] = set()
    for _, wine, status, free in ranked:
        if len(chosen) >= request.count:
            break
        keys = _variety_keys(wine)
        if keys & kinds:
            skipped.append((wine, status, free))
            continue
        kinds |= keys
        chosen.append((wine, status, free))
    chosen.extend(skipped[: request.count - len(chosen)])

    suggestions = []
    for wine, status, free in chosen:
        item = {
            "wine_id": wine["id"],
            "status": status,
            "drink_from": wine["drink_from"],
            "drink_until": wine["drink_until"],
            "free_bottles": free,
            "last_drunk_at": (
                last_drunk[wine["id"]]["at"] if wine["id"] in last_drunk else None
            ),
            "reasons": _reasons(wine, status, free, days_since.get(wine["id"])),
        }
        if details:
            item.update({field: wine[field] for field in DETAIL_FIELDS})
        suggestions.append(item)
    return {
        "as_of_year": year,
        "open": _open_records(wines, opened, today, tz, details),
        "suggestions": suggestions,
    }

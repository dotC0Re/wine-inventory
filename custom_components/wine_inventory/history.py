"""The read side of the logs: history, statistics and CSV (B.8.8 to B.8.10).

Everything here only reads an ``Inventory``; appending to the logs and the
limits on their size belong to ``inventory.py``. Dates are always local days
in the time zone ``tz`` that the caller passes (the HA zone): an entry made at
23:30 UTC belongs to the next day in Berlin, and the year, month and period
filters must agree with that, so ``tz`` is applied before any date is taken.
"""

from __future__ import annotations

import csv
import io
from collections.abc import Iterable, Mapping
from datetime import date, datetime, timedelta, tzinfo
from typing import TYPE_CHECKING, Any, Final

from .errors import _LABELS, InventoryError, _invalid
from .identity import fold_search, normalize_text
from .model import (
    ACQUISITION_TYPES,
    CONSUMPTION_REASONS,
    DEFAULT_HISTORY_LIMIT,
    HISTORY_DIRECTIONS,
    HISTORY_WINE_FIELDS,
    MAX_HISTORY_LIMIT,
    MAX_TEXT,
    RUNWAY_DAYS,
    STATS_TOP,
    AcquisitionEntry,
    ConsumptionEntry,
)
from .validation import (
    _acquisition_type,
    _choice,
    _consumption_reason,
    _int_in_range,
    _parsed_at,
    _period,
    _text,
    _user_id,
)

if TYPE_CHECKING:
    from .inventory import Inventory


def _totals(
    any_reason: Iterable[ConsumptionEntry], matches: Iterable[ConsumptionEntry]
) -> dict[str, Any]:
    """Add up bottles and values; ``by_reason`` over ``any_reason`` (B.8.8)."""
    totals: dict[str, Any] = {
        "bottles": 0,
        "value_cents": 0,
        "unvalued": 0,
        "by_reason": {
            name: {"bottles": 0, "value_cents": 0} for name in CONSUMPTION_REASONS
        },
    }
    # The chips show every reason, so the reason filter does not apply here.
    for entry in any_reason:
        part = totals["by_reason"][entry["reason"]]
        part["bottles"] += entry["count"]
        if entry["value_cents"] is not None:
            part["value_cents"] += entry["count"] * entry["value_cents"]
    for entry in matches:
        count, value = entry["count"], entry["value_cents"]
        totals["bottles"] += count
        if value is None:
            totals["unvalued"] += count
        else:
            totals["value_cents"] += count * value
    return totals


def _direction(value: Any) -> str:
    """Check the direction of a history: withdrawals (default) or additions."""
    return "out" if value is None else _choice(value, HISTORY_DIRECTIONS, "direction")


def _wrong_direction(name: str) -> InventoryError:
    return _invalid(
        "filter_wrong_direction",
        f"{_LABELS[name]}: this filter does not exist for this direction.",
        field=name,
    )


def _acquisition_totals(
    any_type: Iterable[AcquisitionEntry], matches: Iterable[AcquisitionEntry]
) -> dict[str, Any]:
    """Add up bottles and prices; ``by_type`` over ``any_type`` (B.8.10)."""
    totals: dict[str, Any] = {
        "bottles": 0,
        "price_cents": 0,
        "unpriced": 0,
        "by_type": dict.fromkeys(ACQUISITION_TYPES, 0),
    }
    # The chips show every type, so the type filter does not apply here.
    for entry in any_type:
        totals["by_type"][entry["source_type"]] += entry["count"]
    for entry in matches:
        count, price = entry["count"], entry["price_cents"]
        totals["bottles"] += count
        if price is not None:
            totals["price_cents"] += count * price
        elif entry["source_type"] == "bought":
            totals["unpriced"] += count
    return totals


def _acquisition_months(
    tz: tzinfo, entries: Iterable[AcquisitionEntry]
) -> list[dict[str, Any]]:
    """Count the bottles of entries, newest first, by local month and type."""
    months: dict[str, dict[str, Any]] = {}
    for entry in entries:
        local = _parsed_at(entry).astimezone(tz)
        month = months.setdefault(
            f"{local.year:04d}-{local.month:02d}",
            {"bottles": 0, "by_type": dict.fromkeys(ACQUISITION_TYPES, 0)},
        )
        month["bottles"] += entry["count"]
        month["by_type"][entry["source_type"]] += entry["count"]
    return [{"month": key, **value} for key, value in months.items()]


def _months(tz: tzinfo, entries: Iterable[ConsumptionEntry]) -> list[dict[str, Any]]:
    """Count the bottles of entries, newest first, by local month and reason."""
    months: dict[str, dict[str, Any]] = {}
    for entry in entries:
        local = _parsed_at(entry).astimezone(tz)
        month = months.setdefault(
            f"{local.year:04d}-{local.month:02d}",
            {"bottles": 0, "by_reason": dict.fromkeys(CONSUMPTION_REASONS, 0)},
        )
        month["bottles"] += entry["count"]
        month["by_reason"][entry["reason"]] += entry["count"]
    return [{"month": key, **value} for key, value in months.items()]


def _users(
    entries: Iterable[ConsumptionEntry], names: Mapping[str, str | None] | None
) -> dict[str, str | None]:
    """Name every user of these entries; a removed user has no name (B.8.9)."""
    names = names or {}
    return {
        entry["user_id"]: names.get(entry["user_id"])
        for entry in entries
        if entry["user_id"] is not None
    }


def _count_name(
    counts: dict[str, dict[str, int]], name: str | None, bottles: int
) -> None:
    """Count bottles of a name; spellings that compare equal share a line."""
    if name:
        spellings = counts.setdefault(normalize_text(name), {})
        spellings[name] = spellings.get(name, 0) + bottles


def _top_names(counts: Mapping[str, Mapping[str, int]]) -> list[dict[str, Any]]:
    """Return the names with the most bottles, in their most used spelling."""
    rows = [
        {
            "name": min(spellings, key=lambda name: (-spellings[name], name)),
            "bottles": sum(spellings.values()),
        }
        for spellings in counts.values()
    ]
    rows.sort(key=lambda row: (-row["bottles"], fold_search(row["name"]), row["name"]))
    return rows[:STATS_TOP]


def _rounded_div(total: int, count: int) -> int:
    """Divide whole numbers and round half up (F-106).

    Integer arithmetic, not ``round()``: Python rounds half to even, and a float
    would make 2.5 cents land on different sides depending on the sum.
    """
    return (total + count // 2) // count


CSV_TEXTS: Final = {
    "en": {
        "delimiter": ",",
        "decimal": ".",
        "yes": "yes",
        "no": "no",
        "headers": (
            "Date",
            "Wine",
            "Producer",
            "Vintage",
            "Wine type",
            "Bottle size (ml)",
            "Count",
            "Reason",
            "Person",
            "Value per bottle",
            "Note",
            "Rating",
            "No longer in the catalog",
        ),
        "additions_headers": (
            "Date",
            "Wine",
            "Producer",
            "Vintage",
            "Wine type",
            "Bottle size (ml)",
            "Count",
            "Type",
            "Source",
            "Price per bottle",
            "Note",
            "Person",
            "Recorded afterwards",
            "No longer in the catalog",
        ),
        "source_types": {"bought": "Bought", "gift": "Gift", "other": "Other"},
        "reasons": {"drunk": "Drunk", "gifted": "Gifted", "other": "Other"},
        "types": {
            "unknown": "Unknown",
            "red": "Red",
            "white": "White",
            "rose": "Rosé",
            "sparkling": "Sparkling",
            "dessert": "Dessert",
            "fortified": "Fortified",
            "orange": "Orange",
            "other": "Other",
        },
    },
    "de": {
        "delimiter": ";",
        "decimal": ",",
        "yes": "ja",
        "no": "nein",
        "headers": (
            "Datum",
            "Wein",
            "Erzeuger",
            "Jahrgang",
            "Weinart",
            "Flaschengröße (ml)",
            "Anzahl",
            "Grund",
            "Person",
            "Wert pro Flasche",
            "Notiz",
            "Bewertung",
            "Nicht mehr im Katalog",
        ),
        "additions_headers": (
            "Datum",
            "Wein",
            "Erzeuger",
            "Jahrgang",
            "Weinart",
            "Flaschengröße (ml)",
            "Anzahl",
            "Art",
            "Quelle",
            "Preis pro Flasche",
            "Notiz",
            "Person",
            "Nachgetragen",
            "Nicht mehr im Katalog",
        ),
        "source_types": {
            "bought": "Gekauft",
            "gift": "Geschenkt",
            "other": "Anderweitig",
        },
        "reasons": {
            "drunk": "Getrunken",
            "gifted": "Verschenkt",
            "other": "Anderweitig",
        },
        "types": {
            "unknown": "Unbekannt",
            "red": "Rot",
            "white": "Weiß",
            "rose": "Rosé",
            "sparkling": "Schaumwein",
            "dessert": "Süßwein",
            "fortified": "Likörwein",
            "orange": "Orange",
            "other": "Sonstige",
        },
    },
}


def _csv_text(cell: str | None) -> str:
    """Guard a text cell against formulas in a spreadsheet (B.8.8, H3).

    A cell that a spreadsheet would read as a formula gets a leading quote. The
    cells hold user-typed text (names, notes, shops), so this is the defence
    against CSV injection. Tab and carriage return are included because some
    programs skip them before looking for ``=``.
    """
    if not cell:
        return ""
    return f"'{cell}" if cell[0] in "=+-@\t\r" else cell


def _filtered(
    inventory: Inventory,
    tz: tzinfo,
    *,
    direction: Any = None,
    year: Any = None,
    start: Any = None,
    end: Any = None,
    reason: Any = None,
    source_type: Any = None,
    wine_id: Any = None,
    query: Any = None,
    user_id: Any = None,
) -> tuple[list[tuple[int, dict[str, Any]]], list[dict[str, Any]], set[int]]:
    """Filter a log, newest first (B.8.8, B.8.10).

    ``direction`` picks the consumption log (``out``, the default) or the
    acquisition log (``in``). Return the matches with their position in
    the log, the entries that match all filters but the reason or the
    source type (for the totals by reason or type) and every local year
    with entries.

    The checks run in a fixed order, so that a request with several faults
    always reports the same error: direction and its wrong-direction filters,
    then the period, then the kind, the wine and the user. The log is walked
    from the end, so ``matches`` is newest first and the position in the log
    doubles as the cursor of the paging in ``history_view``. The years are
    collected over the whole log, before any filter, so the year chips never
    shrink when a filter is set.
    """
    inbound = _direction(direction) == "in"
    log = inventory.acquisitions if inbound else inventory.consumption
    if inbound and reason is not None:
        raise _wrong_direction("reason")
    if not inbound and source_type is not None:
        raise _wrong_direction("source_type")
    year, first, last = _period(year, start, end)
    kind = None
    if inbound and source_type is not None:
        kind = _acquisition_type(source_type)
    elif reason is not None:
        kind = _consumption_reason(reason)
    kind_key = "source_type" if inbound else "reason"
    if wine_id is not None:
        inventory.lookup(wine_id)
    words = fold_search(_text(query, "query", MAX_TEXT)).split()
    # An empty text asks for the entries without a user (B.8.9).
    any_user = user_id is None
    wanted_user = _user_id(user_id)
    searched: dict[str, str] = {}

    def haystack(entry: dict[str, Any]) -> str:
        wine_key = entry["wine_id"]
        if wine_key not in searched:
            wine = inventory.lookup(wine_key)
            searched[wine_key] = fold_search(f"{wine['name']} {wine['producer'] or ''}")
        text = f"{searched[wine_key]} {fold_search(entry['note'])}"
        return f"{text} {fold_search(entry['source'])}" if inbound else text

    years: set[int] = set()
    matches: list[tuple[int, dict[str, Any]]] = []
    any_kind: list[dict[str, Any]] = []
    for index in range(len(log) - 1, -1, -1):
        entry = log[index]
        day = _parsed_at(entry).astimezone(tz).date()
        years.add(day.year)
        if (
            (year is None or day.year == year)
            and first <= day <= last
            and (wine_id is None or entry["wine_id"] == wine_id)
            and (any_user or entry["user_id"] == wanted_user)
            and (not words or all(word in haystack(entry) for word in words))
        ):
            any_kind.append(entry)
            if kind is None or entry[kind_key] == kind:
                matches.append((index, entry))
    return matches, any_kind, years


def history_view(
    inventory: Inventory,
    tz: tzinfo,
    *,
    direction: Any = None,
    year: Any = None,
    start: Any = None,
    end: Any = None,
    reason: Any = None,
    source_type: Any = None,
    wine_id: Any = None,
    query: Any = None,
    user_id: Any = None,
    before: Any = None,
    limit: Any = None,
    names: Mapping[str, str | None] | None = None,
) -> dict[str, Any]:
    """Return the history view of a log, newest first (B.8.8, B.8.10).

    ``direction`` is ``out`` for the withdrawals (the default) or ``in`` for
    the acquisitions. ``tz`` decides which local year and month an entry
    belongs to, ``names`` are the known users by ID (B.8.9).

    ``before`` is the ID of the last entry of the previous page; ``next`` in
    the result is the ID to pass for the following one, or None at the end.
    The totals and months cover all matches, not only the page.
    """
    inbound = _direction(direction) == "in"
    matches, any_kind, years = _filtered(
        inventory,
        tz,
        direction=direction,
        year=year,
        start=start,
        end=end,
        reason=reason,
        source_type=source_type,
        wine_id=wine_id,
        query=query,
        user_id=user_id,
    )
    before_index = None
    if before is not None:
        before_index = inventory.entry_position(inbound, before)
    limit = (
        DEFAULT_HISTORY_LIMIT
        if limit is None
        else _int_in_range(limit, 1, MAX_HISTORY_LIMIT, "limit")
    )

    found = [entry for _, entry in matches]
    if inbound:
        totals = _acquisition_totals(any_kind, found)
        months = _acquisition_months(tz, found)
    else:
        totals = _totals(any_kind, found)
        months = _months(tz, found)

    if before_index is not None:
        matches = [(i, e) for i, e in matches if i < before_index]
    page = matches[:limit]
    return {
        "entries": [
            {**entry, "wine": _wine_block(inventory, entry["wine_id"])}
            for _, entry in page
        ],
        "next": page[-1][1]["id"] if page and len(matches) > limit else None,
        "totals": totals,
        "years": sorted(years, reverse=True),
        "months": months,
        "users": _users((entry for _, entry in page), names),
    }


def history_stats(
    inventory: Inventory,
    tz: tzinfo,
    now: datetime,
    *,
    year: Any = None,
    start: Any = None,
    end: Any = None,
    names: Mapping[str, str | None] | None = None,
) -> dict[str, Any]:
    """Return the statistics of a period, or of everything (B.8.9).

    The period is a local year or the days ``start`` to ``end``. The runway
    looks at the stock and the last 365 days before ``now``, whatever the
    period. ``additions`` sums up the acquisitions of the period (B.8.10).

    The top lists count only *drunk* bottles; ``by_user`` and the ratings take
    every reason (B.8.9). The runway counts all reasons and all of the log, as
    it is a pace of leaving the stock, and divides by the consumed bottles, so
    ``years`` is None when nothing left in that time.
    """
    matches, _, _ = _filtered(inventory, tz, year=year, start=start, end=end)
    entries = [entry for _, entry in matches]
    by_type: dict[str, int] = {}
    regions: dict[str, dict[str, int]] = {}
    grapes: dict[str, dict[str, int]] = {}
    producers: dict[str, dict[str, int]] = {}
    ratings: dict[str, list[int]] = {}
    people: dict[str | None, int] = {}
    valued = value_cents = 0
    for entry in entries:
        count = entry["count"]
        people[entry["user_id"]] = people.get(entry["user_id"], 0) + count
        if entry["rating"] is not None:
            ratings.setdefault(entry["wine_id"], []).append(entry["rating"])
        if entry["reason"] != "drunk":
            continue
        wine = inventory.lookup(entry["wine_id"])
        wine_type = wine["wine_type"]
        by_type[wine_type] = by_type.get(wine_type, 0) + count
        _count_name(regions, wine["region"], count)
        _count_name(producers, wine["producer"], count)
        # A grape named twice in one wine counts once.
        parts = (part.strip() for part in (wine["grape"] or "").split(","))
        for grape in {normalize_text(part): part for part in parts}.values():
            _count_name(grapes, grape, count)
        if entry["value_cents"] is not None:
            valued += count
            value_cents += count * entry["value_cents"]

    best = []
    for wine_id, values in ratings.items():
        wine = _wine_block(inventory, wine_id)
        average = _rounded_div(sum(values) * 10, len(values)) / 10
        best.append(
            {
                "wine": wine,
                "wine_id": wine_id,
                "average": average,
                "ratings": len(values),
            }
        )
    best.sort(
        key=lambda item: (
            -item["average"],
            -item["ratings"],
            fold_search(item["wine"]["name"]),
            item["wine"]["vintage"] or 0,
            item["wine_id"],
        )
    )

    users = _users(entries, names)

    def person_order(item: tuple[str | None, int]) -> tuple[Any, ...]:
        user_id, bottles = item
        name = fold_search(users.get(user_id))
        return (-bottles, user_id is None, not name, name, user_id or "")

    stock = sum(wine["quantity"] for wine in inventory.wines.values())
    since = now - timedelta(days=RUNWAY_DAYS)
    consumed = sum(
        entry["count"] for entry in inventory.consumption if _parsed_at(entry) > since
    )
    return {
        "start": start,
        "end": end,
        "totals": _totals(entries, entries),
        "months": _months(tz, entries),
        "by_type": [
            {"wine_type": wine_type, "bottles": bottles}
            for wine_type, bottles in sorted(
                by_type.items(), key=lambda item: (-item[1], item[0])
            )
        ],
        "top_regions": _top_names(regions),
        "top_grapes": _top_names(grapes),
        "top_producers": _top_names(producers),
        "best_rated": best[:STATS_TOP],
        "average_value_cents": (_rounded_div(value_cents, valued) if valued else None),
        "by_user": [
            {"user_id": user_id, "bottles": bottles}
            for user_id, bottles in sorted(people.items(), key=person_order)
        ],
        "users": users,
        "runway": {
            "bottles": stock,
            "consumed_365": consumed,
            "years": (_rounded_div(stock * 10, consumed) / 10 if consumed else None),
        },
        "additions": _additions(inventory, tz, year=year, start=start, end=end),
    }


def _additions(
    inventory: Inventory, tz: tzinfo, *, year: Any, start: Any, end: Any
) -> dict[str, Any]:
    """Sum up the acquisitions of a period (B.8.10)."""
    matches, _, _ = _filtered(
        inventory, tz, direction="in", year=year, start=start, end=end
    )
    added = [entry for _, entry in matches]
    shops: dict[str, dict[str, int]] = {}
    givers: dict[str, dict[str, int]] = {}
    priced = paid = 0
    for entry in added:
        count = entry["count"]
        if entry["source_type"] == "bought":
            _count_name(shops, entry["source"], count)
            if entry["price_cents"] is not None:
                priced += count
                paid += count * entry["price_cents"]
        elif entry["source_type"] == "gift":
            _count_name(givers, entry["source"], count)
    return {
        "totals": _acquisition_totals(added, added),
        "top_shops": _top_names(shops),
        "givers": _top_names(givers),
        "average_price_cents": _rounded_div(paid, priced) if priced else None,
    }


def history_csv(
    inventory: Inventory,
    tz: tzinfo,
    language: str,
    today: date,
    *,
    direction: Any = None,
    year: Any = None,
    start: Any = None,
    end: Any = None,
    reason: Any = None,
    source_type: Any = None,
    wine_id: Any = None,
    query: Any = None,
    user_id: Any = None,
    names: Mapping[str, str | None] | None = None,
) -> dict[str, str]:
    """Return the filtered history as a CSV file, newest first (B.8.8, B.8.10).

    The delimiter and the decimal separator follow the language, because the
    German Excel opens a comma file as one column. The BOM at the start makes
    Excel read the file as UTF-8. Every text cell goes through ``_csv_text``.
    """
    inbound = _direction(direction) == "in"
    matches, _, _ = _filtered(
        inventory,
        tz,
        direction=direction,
        year=year,
        start=start,
        end=end,
        reason=reason,
        source_type=source_type,
        wine_id=wine_id,
        query=query,
        user_id=user_id,
    )
    names = names or {}
    texts = CSV_TEXTS[language]
    buffer = io.StringIO(newline="")
    writer = csv.writer(
        buffer,
        delimiter=texts["delimiter"],
        lineterminator="\r\n",
        quoting=csv.QUOTE_MINIMAL,
    )
    writer.writerow(texts["additions_headers" if inbound else "headers"])

    def money(cents: int | None) -> str:
        if cents is None:
            return ""
        return f"{cents // 100}{texts['decimal']}{cents % 100:02d}"

    for _, entry in matches:
        wine = inventory.lookup(entry["wine_id"])
        if wine["vintage_kind"] == "known":
            vintage = str(wine["vintage"])
        else:
            vintage = "NV" if wine["vintage_kind"] == "non_vintage" else ""
        archived = (
            texts["yes"] if entry["wine_id"] in inventory.archive else texts["no"]
        )
        common = (
            _parsed_at(entry).astimezone(tz).date().isoformat(),
            wine["name"],
            wine["producer"],
            vintage,
            texts["types"][wine["wine_type"]],
            str(wine["bottle_size_ml"]),
            str(entry["count"]),
        )
        if inbound:
            row: tuple[str | None, ...] = (
                *common,
                texts["source_types"][entry["source_type"]],
                entry["source"],
                money(entry["price_cents"]),
                entry["note"],
                names.get(entry["user_id"]),
                texts["yes"] if entry["stock_neutral"] else texts["no"],
                archived,
            )
        else:
            row = (
                *common,
                texts["reasons"][entry["reason"]],
                names.get(entry["user_id"]),
                money(entry["value_cents"]),
                entry["note"],
                "" if entry["rating"] is None else str(entry["rating"]),
                archived,
            )
        writer.writerow([_csv_text(cell) for cell in row])
    prefix = "wine-additions" if inbound else "wine-history"
    return {
        "filename": f"{prefix}-{today.isoformat()}.csv",
        "csv": "\ufeff" + buffer.getvalue(),
    }


def _wine_block(inventory: Inventory, wine_id: str) -> dict[str, Any]:
    """Return what the history shows of a wine, archived or not."""
    wine = inventory.lookup(wine_id)
    return {
        **{name: wine[name] for name in HISTORY_WINE_FIELDS},
        "archived": wine_id in inventory.archive,
    }

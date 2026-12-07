"""Domain logic of the wine stock, free of Home Assistant imports.

Everything here follows docs/specification.md B.3, B.5 and B.8.1. Error
messages are English. Every error also carries a stable translation key and
placeholders, so that the panel and Home Assistant can show it in the
language of the user.
"""

from __future__ import annotations

import base64
import csv
import io
import json
import re
import unicodedata
import uuid
import zlib
from collections.abc import Callable, Collection, Iterable, Mapping
from dataclasses import dataclass, field, replace
from datetime import UTC, date, datetime, timedelta, tzinfo
from typing import Any, Final

MAX_WINES: Final = 1000
MAX_QUANTITY: Final = 1000
MAX_VALUE_CENTS: Final = 10_000_000
MIN_YEAR: Final = 1900
MAX_YEAR: Final = 2200
MIN_BOTTLE_ML: Final = 50
MAX_BOTTLE_ML: Final = 30_000
DEFAULT_BOTTLE_ML: Final = 750
MAX_TEXT: Final = 160
MAX_NOTE: Final = 500
MAX_LOCATION: Final = 60
MAX_IMPORT_ITEMS: Final = 100
# The log keeps at most 20,000 entries (B.8.8); from 18,000 on a repair issue warns.
MAX_CONSUMPTION: Final = 20_000
CONSUMPTION_WARN: Final = 18_000
MAX_CONSUMPTION_NOTE: Final = 500
MAX_USER_ID: Final = 64
MIN_AT_YEAR: Final = 1900
MAX_HISTORY_LIMIT: Final = 500
DEFAULT_HISTORY_LIMIT: Final = 100
# Length of the top lists of the statistics and the days of the runway (B.8.9).
STATS_TOP: Final = 5
RUNWAY_DAYS: Final = 365

# Export writes format 5 (reservations and who took a bottle); restore also
# reads 1 to 4 (B.8.5, B.8.7, B.8.8, B.8.9).
EXPORT_FORMAT_VERSION: Final = 5
# A restore may be sent gzip-compressed; the text is at most 64 MiB (B.8.8, H3).
MAX_RESTORE_BYTES: Final = 64 * 2**20
RESTORE_CHUNK: Final = 1 * 2**20

VINTAGE_KINDS: Final = ("known", "non_vintage", "unknown")
WINE_TYPES: Final = (
    "red",
    "white",
    "rose",
    "sparkling",
    "dessert",
    "fortified",
    "orange",
    "other",
    "unknown",
)
MATURITY_SOURCES: Final = ("unknown", "manual", "source_text", "ai_estimate")
# How bottles left the stock (B.8.7); the first one is the default.
CONSUMPTION_REASONS: Final = ("drunk", "gifted", "other")

# Drinking status, listed in priority order (B.5.3).
STATUSES: Final = ("past_window", "due_soon", "ready", "too_early", "unknown")
PRIORITY_STATUSES: Final = frozenset({"past_window", "due_soon"})

EDITABLE_FIELDS: Final = (
    "name",
    "producer",
    "vintage",
    "vintage_kind",
    "wine_type",
    "bottle_size_ml",
    "value_cents",
    "drink_from",
    "drink_until",
    "maturity_source",
    "region",
    "grape",
    "note",
    "location",
)
# Set by ``save`` only: a new wine starts without a reservation (B.8.9).
RESERVATION_FIELDS: Final = ("reserved", "reserved_note")
SAVE_FIELDS: Final = (*EDITABLE_FIELDS, *RESERVATION_FIELDS)
# Order of the fields in storage and export.
STORED_FIELDS: Final = (
    "id",
    "name",
    "producer",
    "vintage",
    "vintage_kind",
    "wine_type",
    "bottle_size_ml",
    "quantity",
    "value_cents",
    "drink_from",
    "drink_until",
    "maturity_source",
    "region",
    "grape",
    "note",
    "location",
    "reserved",
    "reserved_note",
    "added_at",
    "updated_at",
)
# Wine fields of export formats 2 to 4, written before reservations existed, and
# of format 1, written before the storage place existed.
FORMAT_4_FIELDS: Final = tuple(
    name for name in STORED_FIELDS if name not in RESERVATION_FIELDS
)
FORMAT_1_FIELDS: Final = tuple(name for name in FORMAT_4_FIELDS if name != "location")

# Fields of a consumption entry in storage and export (B.8.7).
CONSUMPTION_FIELDS: Final = (
    "id",
    "wine_id",
    "at",
    "count",
    "value_cents",
    "reason",
    "note",
    "rating",
    "user_id",
)
# Entry fields of export formats 3 and 4, written before the user was kept.
FORMAT_4_ENTRY_FIELDS: Final = tuple(
    name for name in CONSUMPTION_FIELDS if name != "user_id"
)
# What the history shows of a wine next to each entry (B.8.8).
HISTORY_WINE_FIELDS: Final = (
    "name",
    "producer",
    "vintage",
    "vintage_kind",
    "wine_type",
    "bottle_size_ml",
    "location",
)

# English names of the fields for error messages. The translation placeholders
# carry the field key, so that every client can localize the name itself.
_LABELS: Final = {
    "name": "Name",
    "producer": "Producer",
    "vintage": "Vintage",
    "vintage_kind": "Vintage kind",
    "wine_type": "Wine type",
    "bottle_size_ml": "Bottle size",
    "quantity": "Quantity",
    "add": "Addition",
    "value_cents": "Value",
    "drink_from": "Drinking window start",
    "drink_until": "Drinking window end",
    "maturity_source": "Drinking window source",
    "region": "Region",
    "grape": "Grape",
    "note": "Note",
    "location": "Storage place",
    "reserved": "Reserved",
    "reserved_note": "Reservation note",
    "user_id": "User ID",
    "added_at": "Added at",
    "updated_at": "Updated at",
    "revision": "Revision",
    "wine_id": "Wine ID",
    "entry_id": "Entry ID",
    "at": "Booked at",
    "count": "Count",
    "reason": "Reason",
    "rating": "Rating",
    "year": "Year",
    "start": "Start",
    "end": "End",
    "query": "Search text",
    "before": "Entry ID",
    "limit": "Limit",
}

ANY_VINTAGE: Final = object()
ANY_LOCATION: Final = object()

Wine = dict[str, Any]
ConsumptionEntry = dict[str, Any]
# Marks an optional value that was not sent, as opposed to ``None`` (clear).
KEEP: Final = object()


class InventoryError(Exception):
    """A rejected request.

    ``code`` is one of the error codes of B.8. ``key`` and ``placeholders``
    name a translation for callers that report errors in the user's language;
    ``message`` is the English text.
    """

    def __init__(
        self,
        code: str,
        message: str,
        *,
        key: str,
        placeholders: dict[str, Any] | None = None,
    ) -> None:
        """Remember code, English message and translation key."""
        super().__init__(message)
        self.code = code
        self.message = message
        self.key = key
        self.placeholders = placeholders


def _invalid(key: str, message: str, **placeholders: Any) -> InventoryError:
    return InventoryError(
        "invalid_input", message, key=key, placeholders=placeholders or None
    )


def _field_invalid(
    key: str, message: str, name: str, **placeholders: Any
) -> InventoryError:
    """Reject a value of the field ``name``; ``message`` follows its label."""
    return _invalid(key, f"{_LABELS[name]}: {message}", field=name, **placeholders)


# --- Single values -----------------------------------------------------------


def _is_int(value: Any) -> bool:
    """Accept real integers only: no booleans, floats or numeric text."""
    return isinstance(value, int) and not isinstance(value, bool)


def _int_in_range(value: Any, low: int, high: int, name: str) -> int:
    if not _is_int(value) or not low <= value <= high:
        raise _field_invalid(
            "invalid_integer",
            f"whole number from {low} to {high} required.",
            name,
            min=low,
            max=high,
        )
    return value


def _optional_int(value: Any, low: int, high: int, name: str) -> int | None:
    return None if value is None else _int_in_range(value, low, high, name)


def _text(value: Any, name: str, limit: int, *, multiline: bool = False) -> str | None:
    """Trim optional text; empty becomes None."""
    if value is None:
        return None
    if not isinstance(value, str):
        raise _field_invalid("text_required", "text required.", name)
    if multiline:
        value = value.replace("\r\n", "\n")
    value = value.strip()
    allowed = "\n\t" if multiline else ""
    # Cs (lone surrogates) cannot be written to disk.
    if any(
        unicodedata.category(char) in ("Cc", "Cs") and char not in allowed
        for char in value
    ):
        raise _field_invalid(
            "control_characters", "control characters are not allowed.", name
        )
    if len(value) > limit:
        raise _field_invalid(
            "text_too_long", f"at most {limit} characters.", name, max=limit
        )
    return value or None


def _consumption_reason(value: Any) -> str:
    return _choice(value, CONSUMPTION_REASONS, "reason")


def _rating(value: Any) -> int | None:
    """Check the rating of a consumption entry: 1 to 5 or None (B.8.8, H3)."""
    return _optional_int(value, 1, 5, "rating")


def _consumption_note(value: Any) -> str | None:
    """Trim the note of a consumption entry; empty becomes None (B.8.7)."""
    return _text(value, "note", MAX_CONSUMPTION_NOTE)


def _user_id(value: Any) -> str | None:
    """Check who booked: a user ID, or None if unknown (B.8.9)."""
    return _text(value, "user_id", MAX_USER_ID)


def _reservation(reserved: Any, note: Any, quantity: int) -> Wine:
    """Check the reserved bottles of a wine with ``quantity`` bottles (B.8.9).

    A note needs at least one reserved bottle and is dropped without.
    """
    reserved = _int_in_range(reserved, 0, MAX_QUANTITY, "reserved")
    note = _text(note, "reserved_note", MAX_TEXT)
    if reserved > quantity:
        raise _invalid(
            "reserved_above_quantity",
            f"Reserved: no more bottles than in stock ({quantity}).",
            quantity=quantity,
        )
    return {"reserved": reserved, "reserved_note": note if reserved else None}


def _set_stock(wine: Wine, quantity: int, now: str) -> None:
    """Set the bottles of a wine; the reservation never exceeds them (B.8.9)."""
    reserved = min(wine["reserved"], quantity)
    wine.update(
        quantity=quantity,
        reserved=reserved,
        reserved_note=wine["reserved_note"] if reserved else None,
        updated_at=now,
    )


def _name(value: Any) -> str:
    text = _text(value, "name", MAX_TEXT)
    if text is None:
        raise _field_invalid("field_required", "required.", "name")
    return text


def _choice(value: Any, choices: tuple[str, ...], name: str) -> str:
    if not isinstance(value, str) or value not in choices:
        raise _field_invalid("unknown_value", "unknown value.", name)
    return value


_FIELD_VALIDATORS: Final[dict[str, Callable[[Any], Any]]] = {
    "name": _name,
    "producer": lambda v: _text(v, "producer", MAX_TEXT),
    "vintage": lambda v: _optional_int(v, MIN_YEAR, MAX_YEAR, "vintage"),
    "vintage_kind": lambda v: _choice(v, VINTAGE_KINDS, "vintage_kind"),
    "wine_type": lambda v: _choice(v, WINE_TYPES, "wine_type"),
    "bottle_size_ml": lambda v: _int_in_range(
        v, MIN_BOTTLE_ML, MAX_BOTTLE_ML, "bottle_size_ml"
    ),
    "value_cents": lambda v: _optional_int(v, 0, MAX_VALUE_CENTS, "value_cents"),
    "drink_from": lambda v: _optional_int(v, MIN_YEAR, MAX_YEAR, "drink_from"),
    "drink_until": lambda v: _optional_int(v, MIN_YEAR, MAX_YEAR, "drink_until"),
    "maturity_source": lambda v: _choice(v, MATURITY_SOURCES, "maturity_source"),
    "region": lambda v: _text(v, "region", MAX_TEXT),
    "grape": lambda v: _text(v, "grape", MAX_TEXT),
    "note": lambda v: _text(v, "note", MAX_NOTE, multiline=True),
    "location": lambda v: _text(v, "location", MAX_LOCATION),
}


def validate_field(name: str, value: Any) -> Any:
    """Check one editable field on its own (B.3)."""
    return _FIELD_VALIDATORS[name](value)


def validate_quantity(value: Any, *, minimum: int = 0) -> int:
    """Check an absolute bottle count."""
    return _int_in_range(value, minimum, MAX_QUANTITY, "quantity")


def validate_delta(value: Any) -> int:
    """Check the change of a relative booking."""
    if not _is_int(value) or value == 0 or abs(value) > MAX_QUANTITY:
        raise _invalid(
            "invalid_delta",
            f"Booking: whole number from -{MAX_QUANTITY} to {MAX_QUANTITY}, "
            "not 0, required.",
            maximum=MAX_QUANTITY,
        )
    return value


def validate_revision(value: Any) -> int:
    """Check a revision sent by a client."""
    if not _is_int(value) or value < 0:
        raise _field_invalid(
            "invalid_revision", "whole number from 0 required.", "revision"
        )
    return value


def validate_fields(record: Mapping[str, Any]) -> Wine:
    """Validate and normalize a complete set of editable fields."""
    result = {name: _FIELD_VALIDATORS[name](record[name]) for name in EDITABLE_FIELDS}

    if (result["vintage"] is not None) != (result["vintage_kind"] == "known"):
        raise _invalid(
            "vintage_mismatch",
            'Vintage: give it exactly when the vintage kind is "known".',
        )

    start, end = result["drink_from"], result["drink_until"]
    if (start is None) != (end is None):
        raise _invalid(
            "window_incomplete",
            "Drinking window: give start and end together or not at all.",
        )
    if start is not None and start > end:
        raise _invalid("window_order", "Drinking window: the start is after the end.")
    if (start is None) != (result["maturity_source"] == "unknown"):
        raise _invalid(
            "window_source_mismatch",
            'Drinking window source: "unknown" exactly when no drinking '
            "window is given.",
        )
    return result


_SUBJECTS: Final = {
    "wine": "Wine",
    "change": "Change",
    "stored_state": "Stored state",
    "consumption": "Consumption entry",
}


def require_known_keys(data: Any, allowed: tuple[str, ...], subject: str) -> None:
    """Require an object with allowed keys only; ``subject`` is a _SUBJECTS key."""
    label = _SUBJECTS[subject]
    if not isinstance(data, Mapping):
        raise _invalid("object_required", f"{label}: object required.", subject=subject)
    if set(data) - set(allowed):
        raise _invalid(
            "unknown_fields", f"{label}: unknown or disallowed fields.", subject=subject
        )


def new_wine_fields(payload: Any) -> tuple[Wine, int]:
    """Apply the defaults of B.8.1 to a new wine and validate it."""
    require_known_keys(payload, (*EDITABLE_FIELDS, "quantity"), "wine")
    for required in ("name", "quantity"):
        if required not in payload:
            raise _field_invalid("field_required", "required.", required)
    quantity = validate_quantity(payload["quantity"], minimum=1)

    record: Wine = {name: payload.get(name) for name in EDITABLE_FIELDS}
    if record["bottle_size_ml"] is None:
        record["bottle_size_ml"] = DEFAULT_BOTTLE_ML
    if record["wine_type"] is None:
        record["wine_type"] = "unknown"
    if record["vintage_kind"] is None:
        record["vintage_kind"] = "known" if record["vintage"] is not None else "unknown"
    if record["maturity_source"] is None:
        has_window = (
            record["drink_from"] is not None or record["drink_until"] is not None
        )
        record["maturity_source"] = "manual" if has_window else "unknown"
    return validate_fields(record), quantity


def _timestamp(value: Any, name: str) -> str:
    if isinstance(value, str):
        try:
            parsed = datetime.fromisoformat(value)
        except ValueError:
            pass
        else:
            if parsed.utcoffset() == timedelta(0):
                return value
    raise _field_invalid(
        "invalid_timestamp", "UTC timestamp (ISO 8601) required.", name
    )


def _wine_id(value: Any) -> str:
    if isinstance(value, str):
        try:
            parsed = uuid.UUID(value)
        except ValueError:
            pass
        else:
            if parsed.version == 4 and str(parsed) == value:
                return value
    raise _invalid("invalid_wine_id", "ID: UUID version 4 required.")


def validate_stored_wine(data: Any) -> Wine:
    """Validate a complete wine as found in storage or in an export."""
    require_known_keys(data, STORED_FIELDS, "wine")
    if set(STORED_FIELDS) - set(data):
        raise _invalid("fields_missing", "Wine: fields are missing.")
    checked = validate_fields(data)
    checked["id"] = _wine_id(data["id"])
    checked["quantity"] = validate_quantity(data["quantity"])
    checked.update(
        _reservation(data["reserved"], data["reserved_note"], checked["quantity"])
    )
    checked["added_at"] = _timestamp(data["added_at"], "added_at")
    checked["updated_at"] = _timestamp(data["updated_at"], "updated_at")
    return {name: checked[name] for name in STORED_FIELDS}


def validate_consumption_entry(data: Any) -> ConsumptionEntry:
    """Validate a complete consumption entry as found in storage or an export."""
    require_known_keys(data, CONSUMPTION_FIELDS, "consumption")
    if set(CONSUMPTION_FIELDS) - set(data):
        raise _invalid(
            "consumption_fields_missing", "Consumption entry: fields are missing."
        )
    return {
        "id": _wine_id(data["id"]),
        "wine_id": _wine_id(data["wine_id"]),
        "at": _timestamp(data["at"], "at"),
        "count": _int_in_range(data["count"], 1, MAX_QUANTITY, "count"),
        "value_cents": validate_field("value_cents", data["value_cents"]),
        "reason": _consumption_reason(data["reason"]),
        "note": _consumption_note(data["note"]),
        "rating": _rating(data["rating"]),
        "user_id": _user_id(data["user_id"]),
    }


def _parsed_at(entry: Mapping[str, Any]) -> datetime:
    return datetime.fromisoformat(entry["at"])


def _sorted_by_time(entries: list[ConsumptionEntry]) -> list[ConsumptionEntry]:
    """Order a log by ``at``, oldest first; equal times keep their order."""
    return sorted(entries, key=_parsed_at)


def fill_entry_values(entries: Any, wine_values: Mapping[str, Any]) -> Any:
    """Add the fields that predate format 4 to entries (B.8.8).

    ``value_cents`` is the current value of the entry's wine, ``rating`` is
    ``None``. Anything that is not a list of objects is returned unchanged, to
    be rejected by the validation.
    """
    if not isinstance(entries, list):
        return entries
    return [
        {
            **entry,
            "value_cents": (
                entry["value_cents"]
                if "value_cents" in entry
                else wine_values.get(entry.get("wine_id"))
            ),
            "rating": entry.get("rating"),
        }
        if isinstance(entry, dict) and isinstance(entry.get("wine_id"), str)
        else entry
        for entry in entries
    ]


def _validate_consumption_list(
    items: Any, wine_ids: Collection[str], version: int
) -> list[ConsumptionEntry]:
    """Validate stored entries; every one must name a wine of the same document.

    The result is ordered by ``at``; a stored log in another order is repaired
    rather than rejected (B.8.8).
    """
    if not isinstance(items, list):
        raise _invalid("consumption_list_required", "Consumption log: list required.")
    if len(items) > MAX_CONSUMPTION:
        raise _invalid(
            "too_many_consumption",
            f"At most {MAX_CONSUMPTION} consumption entries are possible.",
            maximum=MAX_CONSUMPTION,
        )
    entries: list[ConsumptionEntry] = []
    seen: set[str] = set()
    for position, item in enumerate(items, start=1):
        try:
            if version < 5:
                require_known_keys(item, FORMAT_4_ENTRY_FIELDS, "consumption")
                item = {**item, "user_id": None}
            entry = validate_consumption_entry(item)
        except InventoryError as err:
            raise _invalid(
                err.key,
                f"Consumption entry {position}: {err.message}",
                **{**(err.placeholders or {}), "position": position},
            ) from err
        if entry["id"] in seen:
            raise _invalid(
                "duplicate_consumption_id",
                f"Consumption entry {position}: the ID occurs more than once.",
                position=position,
            )
        if entry["wine_id"] not in wine_ids:
            raise _invalid(
                "consumption_wine_unknown",
                f"Consumption entry {position}: the wine does not exist.",
                position=position,
            )
        seen.add(entry["id"])
        entries.append(entry)
    return _sorted_by_time(entries)


def _validate_archive(
    items: Any, wine_ids: Collection[str], version: int
) -> dict[str, Wine]:
    """Validate the archive: empty wines whose IDs differ from the wines'."""
    if not isinstance(items, list):
        raise _invalid("archive_list_required", "Archive: list required.")
    archive = _validate_wine_list(
        items,
        version=version,
        label="Archived wine",
        taken=wine_ids,
        limit=MAX_CONSUMPTION,
    )
    for position, wine in enumerate(archive.values(), start=1):
        if wine["quantity"] != 0:
            raise _invalid(
                "archive_wine_not_empty",
                f"Archived wine {position}: the quantity must be 0.",
                position=position,
            )
    return archive


def _check_archive_used(
    archive: Mapping[str, Wine], entries: list[ConsumptionEntry]
) -> None:
    """Require at least one entry for every archived wine."""
    used = {entry["wine_id"] for entry in entries}
    for position, wine_id in enumerate(archive, start=1):
        if wine_id not in used:
            raise _invalid(
                "archive_wine_unused",
                f"Archived wine {position}: it has no consumption entry.",
                position=position,
            )


def validate_log(
    wines: Mapping[str, Wine],
    consumption: Any,
    archive: Any,
    *,
    version: int = EXPORT_FORMAT_VERSION,
) -> tuple[list[ConsumptionEntry], dict[str, Wine]]:
    """Validate log and archive against the wines of the same document.

    ``version`` is the export format the document has; the stored state has the
    current one.
    """
    archived = _validate_archive(archive, wines, version)
    entries = _validate_consumption_list(consumption, {*wines, *archived}, version)
    _check_archive_used(archived, entries)
    return entries, archived


def _too_many_wines() -> InventoryError:
    return _invalid(
        "too_many_wines",
        f"At most {MAX_WINES} wine variants are possible.",
        maximum=MAX_WINES,
    )


def _older_wine(item: Any, version: int) -> Wine:
    """Give a wine of export format 1 to 4 the fields added since."""
    require_known_keys(
        item, FORMAT_1_FIELDS if version == 1 else FORMAT_4_FIELDS, "wine"
    )
    added: Wine = {"reserved": 0, "reserved_note": None}
    if version == 1:
        added["location"] = None
    return {**item, **added}


def _validate_wine_list(
    items: Any,
    *,
    version: int = EXPORT_FORMAT_VERSION,
    label: str = "Wine",
    taken: Collection[str] = (),
    limit: int = MAX_WINES,
) -> dict[str, Wine]:
    """Validate stored wines of the export format ``version``.

    ``taken`` holds IDs that must not occur again (the wines, for the archive).
    """
    if not isinstance(items, list):
        raise _invalid("list_required", "Wine list: list required.")
    if len(items) > limit:
        raise _too_many_wines()
    wines: dict[str, Wine] = {}
    for position, item in enumerate(items, start=1):
        try:
            if version < 5:
                item = _older_wine(item, version)
            wine = validate_stored_wine(item)
        except InventoryError as err:
            raise _invalid(
                err.key,
                f"{label} {position}: {err.message}",
                **{**(err.placeholders or {}), "position": position},
            ) from err
        if wine["id"] in wines or wine["id"] in taken:
            raise _invalid(
                "duplicate_wine_id",
                f"{label} {position}: the ID occurs more than once.",
                position=position,
            )
        wines[wine["id"]] = wine
    return wines


def _day(value: Any, name: str) -> date | None:
    """Read a local day ``YYYY-MM-DD`` of a period; None leaves that end open."""
    if value is None:
        return None
    # ``fromisoformat`` alone would also take "20270101" and week dates.
    if isinstance(value, str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        try:
            return date.fromisoformat(value)
        except ValueError:
            pass
    raise _period_invalid(name)


def _period_invalid(name: str) -> InventoryError:
    return _field_invalid(
        "period_invalid",
        "a day as YYYY-MM-DD is required; the end must not be before the start.",
        name,
    )


def _period(year: Any, start: Any, end: Any) -> tuple[int | None, date, date]:
    """Check the period of the history: a year, or days (B.8.9 revision).

    Return the year, if one was asked for, and the first and last day.
    """
    if year is not None and (start is not None or end is not None):
        raise _invalid(
            "period_conflict", "Give either a year or a start and an end day."
        )
    if year is not None:
        year = _int_in_range(year, MIN_AT_YEAR, MAX_YEAR, "year")
    first, last = _day(start, "start"), _day(end, "end")
    if first is not None and last is not None and last < first:
        raise _period_invalid("end")
    return year, first or date.min, last or date.max


# --- Rules -------------------------------------------------------------------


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


def _validated_at(value: Any, now: str | None) -> str:
    """Check a new time of an entry; return it as a UTC timestamp (B.8.8)."""
    if not isinstance(value, str):
        raise _field_invalid("at_invalid", "ISO 8601 time with offset required.", "at")
    try:
        parsed = datetime.fromisoformat(value)
    except ValueError:
        parsed = None
    if parsed is None or parsed.utcoffset() is None:
        raise _field_invalid("at_invalid", "ISO 8601 time with offset required.", "at")
    try:
        utc = parsed.astimezone(UTC)
    except OverflowError:
        utc = datetime.min.replace(tzinfo=UTC)
    if utc.year < MIN_AT_YEAR:
        raise _field_invalid(
            "at_too_old", f"not before {MIN_AT_YEAR}.", "at", year=MIN_AT_YEAR
        )
    if now is not None and utc > datetime.fromisoformat(now):
        raise _field_invalid("at_in_future", "not in the future.", "at")
    return utc.isoformat()


def duplicate_key(wine: Mapping[str, Any]) -> tuple[str, str, int | None, int]:
    """Return what makes two entries the same wine variant."""
    return (
        normalize_text(wine["name"]),
        normalize_text(wine["producer"]),
        wine["vintage"],
        wine["bottle_size_ml"],
    )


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


# --- Stock -------------------------------------------------------------------


@dataclass
class Inventory:
    """The whole stock: a revision and the wines by ID.

    The methods change the object in place and leave the revision to the
    caller, which works on a copy and keeps it only once it has been saved.
    A method that raises has changed nothing.
    """

    revision: int = 0
    wines: dict[str, Wine] = field(default_factory=dict)
    # The consumption log, ordered by ``at``, oldest entry first (B.8.7, B.8.8).
    consumption: list[ConsumptionEntry] = field(default_factory=list)
    # Wines removed from the catalog that still have entries (B.8.8).
    archive: dict[str, Wine] = field(default_factory=dict)

    def copy(self) -> Inventory:
        """Return an independent copy to apply a change to."""
        return Inventory(
            self.revision,
            {key: dict(wine) for key, wine in self.wines.items()},
            [dict(entry) for entry in self.consumption],
            {key: dict(wine) for key, wine in self.archive.items()},
        )

    def as_dict(self) -> dict[str, Any]:
        """Return the object to store."""
        return {
            "revision": self.revision,
            "wines": [dict(wine) for wine in self.wines.values()],
            "consumption": [dict(entry) for entry in self.consumption],
            "archive": [dict(wine) for wine in self.archive.values()],
        }

    @classmethod
    def from_dict(cls, data: Any) -> Inventory:
        """Read a stored object, rejecting anything that is not fully valid."""
        keys = ("revision", "wines", "consumption", "archive")
        require_known_keys(data, keys, "stored_state")
        if set(data) != set(keys):
            raise _invalid(
                "stored_state_incomplete", "Stored state: information is missing."
            )
        wines = _validate_wine_list(data["wines"])
        entries, archive = validate_log(wines, data["consumption"], data["archive"])
        return cls(validate_revision(data["revision"]), wines, entries, archive)

    def check_revision(self, revision: Any) -> None:
        """Reject a change that is based on outdated data."""
        if validate_revision(revision) != self.revision:
            raise InventoryError(
                "conflict",
                "The inventory has changed in the meantime. "
                "Please check and confirm again.",
                key="conflict",
            )

    def get(self, wine_id: Any) -> Wine:
        """Return a wine by ID."""
        if not isinstance(wine_id, str):
            raise _field_invalid("text_required", "text required.", "wine_id")
        if (wine := self.wines.get(wine_id)) is None:
            raise InventoryError(
                "not_found", "The wine was not found.", key="wine_not_found"
            )
        return wine

    def lookup(self, wine_id: Any) -> Wine:
        """Return a wine of the catalog or an archived one (B.8.8)."""
        if isinstance(wine_id, str) and (wine := self.archive.get(wine_id)):
            return wine
        return self.get(wine_id)

    def find_duplicate(
        self, candidate: Mapping[str, Any], own_id: str | None = None
    ) -> str | None:
        """Return the ID of a wine with the same duplicate key (B.5.2)."""
        key = duplicate_key(candidate)
        return next(
            (
                wine_id
                for wine_id, wine in self.wines.items()
                if wine_id != own_id and duplicate_key(wine) == key
            ),
            None,
        )

    def _check_duplicate(self, candidate: Wine, own_id: str | None) -> None:
        if self.find_duplicate(candidate, own_id) is not None:
            raise InventoryError(
                "duplicate", "This wine variant already exists.", key="duplicate"
            )

    def create(
        self,
        payload: Any,
        *,
        wine_id: str,
        now: str,
        confirm_duplicate: bool = False,
    ) -> Wine:
        """Add a new wine variant."""
        fields, quantity = new_wine_fields(payload)
        if len(self.wines) >= MAX_WINES:
            raise _too_many_wines()
        if not confirm_duplicate:
            self._check_duplicate(fields, None)
        record = {
            **fields,
            "id": wine_id,
            "quantity": quantity,
            "reserved": 0,
            "reserved_note": None,
            "added_at": now,
            "updated_at": now,
        }
        wine = {name: record[name] for name in STORED_FIELDS}
        self.wines[wine_id] = wine
        return wine

    def save(
        self,
        wine_id: Any,
        changes: Any,
        *,
        now: str,
        confirm_duplicate: bool = False,
    ) -> Wine:
        """Change master data and the reservation; the quantity is never touched."""
        wine = self.get(wine_id)
        require_known_keys(changes, SAVE_FIELDS, "change")
        fields = validate_fields({**wine, **changes})
        merged = {**wine, **changes}
        reservation = _reservation(
            merged["reserved"], merged["reserved_note"], wine["quantity"]
        )
        identity_changed = duplicate_key(fields) != duplicate_key(wine)
        if identity_changed and not confirm_duplicate:
            self._check_duplicate(fields, wine_id)
        wine.update(fields, **reservation, updated_at=now)
        return wine

    def adjust(
        self,
        wine_id: Any,
        delta: Any,
        *,
        now: str,
        reason: Any = None,
        note: Any = None,
        entry_id: str | None = None,
        booked_by: str | None = None,
    ) -> tuple[int, int]:
        """Add or remove bottles; return the old and the new quantity.

        A withdrawal records a consumption entry (B.8.7) with the reason
        (default *drunk*) and the optional note, under ``entry_id`` if given,
        and ``booked_by`` as the user who took the bottles (B.8.9).
        """
        delta = validate_delta(delta)
        if delta > 0 and (reason is not None or note is not None):
            raise _invalid(
                "reason_needs_withdrawal",
                "A reason or a note is only possible when removing bottles.",
            )
        if delta < 0:
            reason = "drunk" if reason is None else _consumption_reason(reason)
            note = _consumption_note(note)
            booked_by = _user_id(booked_by)
        wine = self.get(wine_id)
        previous = wine["quantity"]
        quantity = previous + delta
        if quantity < 0:
            raise _invalid(
                "quantity_below_zero",
                f"Not enough bottles: the stock is {previous}.",
                quantity=previous,
            )
        if quantity > MAX_QUANTITY:
            raise _invalid(
                "quantity_above_maximum",
                f"At most {MAX_QUANTITY} bottles per wine are possible.",
                maximum=MAX_QUANTITY,
            )
        _set_stock(wine, quantity, now)
        if delta < 0:
            self.consumption.append(
                {
                    "id": entry_id or str(uuid.uuid4()),
                    "wine_id": wine["id"],
                    "at": now,
                    "count": -delta,
                    "value_cents": wine["value_cents"],
                    "reason": reason,
                    "note": note,
                    "rating": None,
                    "user_id": booked_by,
                }
            )
            if len(self.consumption) > 1 and _parsed_at(
                self.consumption[-2]
            ) > _parsed_at(self.consumption[-1]):
                self.consumption = _sorted_by_time(self.consumption)
            self._trim_log()
        return previous, quantity

    def _trim_log(self) -> None:
        """Drop the oldest entries beyond the limit, and archived wines they leave."""
        if len(self.consumption) > MAX_CONSUMPTION:
            del self.consumption[:-MAX_CONSUMPTION]
            self._drop_unused_archive()

    def _drop_unused_archive(self) -> None:
        """Remove archived wines that have no entry left (B.8.8)."""
        if self.archive:
            used = {entry["wine_id"] for entry in self.consumption}
            self.archive = {
                wine_id: wine
                for wine_id, wine in self.archive.items()
                if wine_id in used
            }

    def set_quantity(self, wine_id: Any, quantity: Any, *, now: str) -> tuple[int, int]:
        """Set the quantity to a counted value; return old and new."""
        quantity = validate_quantity(quantity)
        wine = self.get(wine_id)
        previous = wine["quantity"]
        _set_stock(wine, quantity, now)
        return previous, quantity

    def reservation(self, wine_id: Any) -> tuple[int, str | None]:
        """Return the reserved bottles and the note of a wine."""
        wine = self.get(wine_id)
        return wine["reserved"], wine["reserved_note"]

    def restore_reservation(
        self, wine_id: Any, reservation: tuple[int, str | None]
    ) -> None:
        """Bring back a reservation that a booking lowered, for its undo."""
        wine = self.get(wine_id)
        reserved, note = reservation
        wine.update(_reservation(reserved, note, wine["quantity"]))

    def delete(self, wine_id: Any, *, with_history: bool = False) -> bool:
        """Remove a wine that has no bottles left; return whether it was archived.

        A wine with entries moves to the archive and keeps them, unless
        ``with_history`` removes the entries too (B.8.8).
        """
        if self.get(wine_id)["quantity"] > 0:
            raise _invalid(
                "delete_needs_empty", "A wine can only be deleted at quantity 0."
            )
        wine = self.wines.pop(wine_id)
        has_entries = any(e["wine_id"] == wine_id for e in self.consumption)
        if has_entries and with_history:
            self.consumption = [e for e in self.consumption if e["wine_id"] != wine_id]
        elif has_entries:
            self.archive[wine_id] = wine
            return True
        return False

    def consumption_entries(self, wine_id: Any = None) -> list[ConsumptionEntry]:
        """Return the log, newest first; of one wine if ``wine_id`` is given.

        The wine may be archived (B.8.8).
        """
        if wine_id is not None:
            self.lookup(wine_id)
        return [
            dict(entry)
            for entry in reversed(self.consumption)
            if wine_id is None or entry["wine_id"] == wine_id
        ]

    def _consumption_entry(self, entry_id: Any) -> ConsumptionEntry:
        if not isinstance(entry_id, str):
            raise _field_invalid("text_required", "text required.", "entry_id")
        for entry in self.consumption:
            if entry["id"] == entry_id:
                return entry
        raise InventoryError(
            "not_found",
            "The consumption entry was not found.",
            key="consumption_not_found",
        )

    def update_consumption(
        self,
        entry_id: Any,
        reason: Any,
        note: Any,
        *,
        at: Any = None,
        rating: Any = KEEP,
        now: str | None = None,
    ) -> None:
        """Change reason, note, time and rating of an entry (B.8.8).

        Without ``at`` the time stays; with the default ``rating`` the rating
        stays and ``None`` clears it. The stock stays as it is.
        """
        entry = self._consumption_entry(entry_id)
        reason = _consumption_reason(reason)
        note = _consumption_note(note)
        new_at = None if at is None else _validated_at(at, now)
        new_rating = entry["rating"] if rating is KEEP else _rating(rating)
        entry.update(reason=reason, note=note, rating=new_rating)
        if new_at is not None and new_at != entry["at"]:
            entry["at"] = new_at
            self.consumption = _sorted_by_time(self.consumption)

    def delete_consumption(self, entry_id: Any) -> None:
        """Remove an entry without changing the stock."""
        self.remove_consumption(self._consumption_entry(entry_id)["id"])

    def remove_consumption(self, entry_id: str) -> None:
        """Remove an entry if it exists, for example on undo.

        An archived wine that has no entry left goes with it (B.8.8).
        """
        self.consumption = [e for e in self.consumption if e["id"] != entry_id]
        self._drop_unused_archive()

    def _filtered(
        self,
        tz: tzinfo,
        *,
        year: Any = None,
        start: Any = None,
        end: Any = None,
        reason: Any = None,
        wine_id: Any = None,
        query: Any = None,
        user_id: Any = None,
    ) -> tuple[list[tuple[int, ConsumptionEntry]], list[ConsumptionEntry], set[int]]:
        """Filter the log, newest first (B.8.8).

        Return the matches with their position in the log, the entries that
        match all filters but the reason (for ``totals.by_reason``) and every
        local year with entries.
        """
        year, first, last = _period(year, start, end)
        if reason is not None:
            reason = _consumption_reason(reason)
        if wine_id is not None:
            self.lookup(wine_id)
        words = fold_search(_text(query, "query", MAX_TEXT)).split()
        # An empty text asks for the entries without a user (B.8.9).
        any_user = user_id is None
        wanted_user = _user_id(user_id)
        searched: dict[str, str] = {}

        def haystack(entry: ConsumptionEntry) -> str:
            wine_key = entry["wine_id"]
            if wine_key not in searched:
                wine = self.lookup(wine_key)
                searched[wine_key] = fold_search(
                    f"{wine['name']} {wine['producer'] or ''}"
                )
            return f"{searched[wine_key]} {fold_search(entry['note'])}"

        years: set[int] = set()
        matches: list[tuple[int, ConsumptionEntry]] = []
        any_reason: list[ConsumptionEntry] = []
        for index in range(len(self.consumption) - 1, -1, -1):
            entry = self.consumption[index]
            day = _parsed_at(entry).astimezone(tz).date()
            years.add(day.year)
            if (
                (year is None or day.year == year)
                and first <= day <= last
                and (wine_id is None or entry["wine_id"] == wine_id)
                and (any_user or entry["user_id"] == wanted_user)
                and (not words or all(word in haystack(entry) for word in words))
            ):
                any_reason.append(entry)
                if reason is None or entry["reason"] == reason:
                    matches.append((index, entry))
        return matches, any_reason, years

    def history(
        self,
        tz: tzinfo,
        *,
        year: Any = None,
        start: Any = None,
        end: Any = None,
        reason: Any = None,
        wine_id: Any = None,
        query: Any = None,
        user_id: Any = None,
        before: Any = None,
        limit: Any = None,
        names: Mapping[str, str | None] | None = None,
    ) -> dict[str, Any]:
        """Return the history view of the log, newest first (B.8.8).

        ``tz`` decides which local year and month an entry belongs to,
        ``names`` are the known users by ID (B.8.9).
        """
        matches, any_reason, years = self._filtered(
            tz,
            year=year,
            start=start,
            end=end,
            reason=reason,
            wine_id=wine_id,
            query=query,
            user_id=user_id,
        )
        before_index = None
        if before is not None:
            before_entry = self._consumption_entry(before)
            before_index = next(
                i for i, e in enumerate(self.consumption) if e is before_entry
            )
        limit = (
            DEFAULT_HISTORY_LIMIT
            if limit is None
            else _int_in_range(limit, 1, MAX_HISTORY_LIMIT, "limit")
        )

        totals = _totals(any_reason, (entry for _, entry in matches))
        months = _months(tz, (entry for _, entry in matches))

        if before_index is not None:
            matches = [(i, e) for i, e in matches if i < before_index]
        page = matches[:limit]
        return {
            "entries": [
                {**entry, "wine": self._wine_block(entry["wine_id"])}
                for _, entry in page
            ],
            "next": page[-1][1]["id"] if page and len(matches) > limit else None,
            "totals": totals,
            "years": sorted(years, reverse=True),
            "months": months,
            "users": _users((entry for _, entry in page), names),
        }

    def history_stats(
        self,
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
        period.
        """
        matches, _, _ = self._filtered(tz, year=year, start=start, end=end)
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
            wine = self.lookup(entry["wine_id"])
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
            wine = self._wine_block(wine_id)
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

        stock = sum(wine["quantity"] for wine in self.wines.values())
        since = now - timedelta(days=RUNWAY_DAYS)
        consumed = sum(
            entry["count"] for entry in self.consumption if _parsed_at(entry) > since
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
            "average_value_cents": (
                _rounded_div(value_cents, valued) if valued else None
            ),
            "by_user": [
                {"user_id": user_id, "bottles": bottles}
                for user_id, bottles in sorted(people.items(), key=person_order)
            ],
            "users": users,
            "runway": {
                "bottles": stock,
                "consumed_365": consumed,
                "years": (
                    _rounded_div(stock * 10, consumed) / 10 if consumed else None
                ),
            },
        }

    def history_csv(
        self,
        tz: tzinfo,
        language: str,
        today: date,
        *,
        year: Any = None,
        start: Any = None,
        end: Any = None,
        reason: Any = None,
        wine_id: Any = None,
        query: Any = None,
        user_id: Any = None,
        names: Mapping[str, str | None] | None = None,
    ) -> dict[str, str]:
        """Return the filtered history as a CSV file, newest first (B.8.8, H3)."""
        matches, _, _ = self._filtered(
            tz,
            year=year,
            start=start,
            end=end,
            reason=reason,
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
        writer.writerow(texts["headers"])
        for _, entry in matches:
            wine = self.lookup(entry["wine_id"])
            if wine["vintage_kind"] == "known":
                vintage = str(wine["vintage"])
            else:
                vintage = "NV" if wine["vintage_kind"] == "non_vintage" else ""
            value = entry["value_cents"]
            cost = (
                ""
                if value is None
                else f"{value // 100}{texts['decimal']}{value % 100:02d}"
            )
            archived = entry["wine_id"] in self.archive
            writer.writerow(
                [
                    _csv_text(cell)
                    for cell in (
                        _parsed_at(entry).astimezone(tz).date().isoformat(),
                        wine["name"],
                        wine["producer"],
                        vintage,
                        texts["types"][wine["wine_type"]],
                        str(wine["bottle_size_ml"]),
                        str(entry["count"]),
                        texts["reasons"][entry["reason"]],
                        names.get(entry["user_id"]),
                        cost,
                        entry["note"],
                        "" if entry["rating"] is None else str(entry["rating"]),
                        texts["yes"] if archived else texts["no"],
                    )
                ]
            )
        return {
            "filename": f"wine-history-{today.isoformat()}.csv",
            "csv": "\ufeff" + buffer.getvalue(),
        }

    def _wine_block(self, wine_id: str) -> dict[str, Any]:
        """Return what the history shows of a wine, archived or not."""
        wine = self.lookup(wine_id)
        return {
            **{name: wine[name] for name in HISTORY_WINE_FIELDS},
            "archived": wine_id in self.archive,
        }

    def import_items(
        self, items: Any, *, now: str, new_id: Callable[[], str]
    ) -> tuple[list[str], dict[str, Wine | None]]:
        """Apply a bulk import (B.8.3), all or nothing.

        Returns the affected wine IDs in the order of ``items`` and the state
        of every touched wine before the import, ``None`` for created ones.
        A failing item is reported with its number, counted from 1.
        """
        if not isinstance(items, list) or not 1 <= len(items) <= MAX_IMPORT_ITEMS:
            raise _invalid(
                "import_items",
                f"Import: 1 to {MAX_IMPORT_ITEMS} items required.",
                maximum=MAX_IMPORT_ITEMS,
            )
        wine_ids: list[str] = []
        previous: dict[str, Wine | None] = {}
        for number, item in enumerate(items, start=1):
            try:
                wine_id = self._import_item(item, now=now, new_id=new_id, seen=previous)
            except InventoryError as err:
                raise InventoryError(
                    err.code,
                    f"Item {number}: {err.message}",
                    key=err.key,
                    placeholders={**(err.placeholders or {}), "item": number},
                ) from err
            wine_ids.append(wine_id)
        return wine_ids, previous

    def _import_item(
        self,
        item: Any,
        *,
        now: str,
        new_id: Callable[[], str],
        seen: dict[str, Wine | None],
    ) -> str:
        """Apply one import item; remember the state before the first touch."""
        if isinstance(item, Mapping) and set(item) == {"wine"}:
            wine_id = new_id()
            self.create(item["wine"], wine_id=wine_id, now=now)
            seen[wine_id] = None
            return wine_id
        if not (
            isinstance(item, Mapping)
            and {"wine_id", "add"} <= set(item) <= {"wine_id", "add", "fields"}
        ):
            raise _invalid(
                "import_item_invalid",
                "send either wine_id and add (with optional fields), or wine.",
            )
        add = _int_in_range(item["add"], 1, MAX_QUANTITY, "add")
        wine = self.get(item["wine_id"])
        wine_id = wine["id"]
        if wine_id not in seen:
            seen[wine_id] = dict(wine)
        if item.get("fields") is not None:
            # An import never touches the reservation (B.8.9).
            require_known_keys(item["fields"], EDITABLE_FIELDS, "change")
            self.save(wine_id, item["fields"], now=now)
        self.adjust(wine_id, add, now=now)
        return wine_id

    def revert(self, previous: Mapping[str, Wine | None], *, now: str) -> None:
        """Put wines back to an earlier state; ``None`` removes a wine."""
        for wine_id, wine in previous.items():
            if wine is None:
                self.wines.pop(wine_id, None)
            else:
                self.wines[wine_id] = {**wine, "updated_at": now}

    def find_by_name(
        self, name: Any, vintage: Any = ANY_VINTAGE, location: Any = ANY_LOCATION
    ) -> str:
        """Return the ID of the only variant with this name (vintage, place).

        ``location`` is compared like a name (B.5.2); an empty text matches
        the wines without a storage place (B.8.5).
        """
        if not isinstance(name, str) or not (wanted := normalize_text(name)):
            raise _invalid("invalid_target", "Name: text required.")
        if location is not ANY_LOCATION and not (
            location is None or isinstance(location, str)
        ):
            raise _field_invalid("text_required", "text required.", "location")
        place = None if location is ANY_LOCATION else normalize_text(location)
        matches = [
            wine_id
            for wine_id, wine in self.wines.items()
            if normalize_text(wine["name"]) == wanted
            and (vintage is ANY_VINTAGE or wine["vintage"] == vintage)
            and (place is None or normalize_text(wine["location"]) == place)
        ]
        if not matches:
            raise InventoryError(
                "not_found",
                "No wine found with this name, vintage and storage place.",
                key="name_not_found",
                placeholders={"name": name},
            )
        if len(matches) > 1:
            raise _invalid(
                "name_ambiguous",
                f"{len(matches)} variants match. Use the wine ID or give the "
                "vintage or the storage place.",
                name=name,
                count=len(matches),
            )
        return matches[0]

    def wines_with_status(self, year: int) -> list[Wine]:
        """Return all wines with their status, in priority order."""
        wines = [
            {
                **wine,
                "status": drinking_status(
                    wine["drink_from"], wine["drink_until"], year
                ),
            }
            for wine in self.wines.values()
        ]
        wines.sort(key=priority_sort_key)
        return wines

    def view(self, year: int) -> dict[str, Any]:
        """Return the result of the ``list`` command."""
        wines = self.wines_with_status(year)
        return {
            "revision": self.revision,
            "as_of_year": year,
            "wines": wines,
            "summary": summarize(wines),
        }

    def summary(self, year: int) -> dict[str, int]:
        """Return the totals for a year."""
        return summarize(self.wines_with_status(year))


# --- Totals and statistics (B.8.8, B.8.9) --------------------------------------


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
    """Divide whole numbers and round half up."""
    return (total + count // 2) // count


# --- CSV export of the history (B.8.8, H3) -------------------------------------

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
    """Guard a text cell against formulas in a spreadsheet (B.8.8, H3)."""
    if not cell:
        return ""
    return f"'{cell}" if cell[0] in "=+-@" else cell


# --- Export and restore ------------------------------------------------------


def export_json(inventory: Inventory) -> str:
    """Return the stock in export format 5 (B.8.9)."""
    return json.dumps(
        {
            "format_version": EXPORT_FORMAT_VERSION,
            "wines": list(inventory.wines.values()),
            "consumption": inventory.consumption,
            "archive": list(inventory.archive.values()),
        },
        ensure_ascii=False,
        indent=2,
    )


def unpack_export(payload: Any) -> str:
    """Return the export text of a ``json_gzip`` payload (B.8.8, H3).

    The payload is base64 of gzip-compressed UTF-8 text. The text is inflated
    in bounded chunks and refused beyond ``MAX_RESTORE_BYTES``, so that a small
    payload cannot fill the memory.
    """
    bad = _invalid("restore_bad_encoding", "Backup: not valid gzip in base64.")
    if not isinstance(payload, str):
        raise bad
    try:
        compressed = base64.b64decode(payload, validate=True)
        inflater = zlib.decompressobj(wbits=zlib.MAX_WBITS | 16)
        parts: list[bytes] = []
        size = 0
        pending = compressed
        while not inflater.eof:
            chunk = inflater.decompress(pending, RESTORE_CHUNK)
            pending = inflater.unconsumed_tail
            size += len(chunk)
            if size > MAX_RESTORE_BYTES:
                raise _invalid(
                    "restore_too_large",
                    "Backup: more than 64 MiB after decompressing.",
                    maximum=MAX_RESTORE_BYTES // 2**20,
                )
            parts.append(chunk)
            if not chunk and not pending:
                break
        if not inflater.eof or inflater.unused_data:
            raise bad
        return b"".join(parts).decode("utf-8")
    except (ValueError, zlib.error, UnicodeError) as err:
        # binascii.Error is a ValueError, and so is the UnicodeError.
        raise bad from err


def _reject_constant(value: str) -> None:
    raise ValueError(f"{value} is not valid JSON")


def parse_export(
    text: Any,
) -> tuple[dict[str, Wine], list[ConsumptionEntry], dict[str, Wine]]:
    """Validate a whole export document; return wines, log and archive.

    Formats 1 and 2 have no log and no archive, format 3 no archive and no
    entry values: the log and the archive come back empty, or the values are
    filled from the wines like in the migration (B.8.8). Formats before 5 have
    no reservations and no users (B.8.9).
    """
    if not isinstance(text, str):
        raise _invalid("backup_not_text", "Backup: JSON text required.")
    try:
        document = json.loads(text, parse_constant=_reject_constant)
    except (ValueError, RecursionError) as err:
        raise _invalid("backup_not_json", "Backup: not valid JSON.") from err
    if not isinstance(document, dict) or not (
        {"format_version", "wines"}
        <= set(document)
        <= {"format_version", "wines", "consumption", "archive"}
    ):
        raise _invalid("backup_unknown_format", "Backup: unknown format.")
    version = document["format_version"]
    if not _is_int(version) or not 1 <= version <= EXPORT_FORMAT_VERSION:
        raise _invalid(
            "backup_unsupported_version",
            "Backup: this format version is not supported.",
        )
    if ("consumption" in document) != (version >= 3) or (
        ("archive" in document) != (version >= 4)
    ):
        raise _invalid("backup_unknown_format", "Backup: unknown format.")
    wines = _validate_wine_list(document["wines"], version=version)
    if version < 3:
        return wines, [], {}
    log = document["consumption"]
    if version == 3:
        log = fill_entry_values(log, {i: w["value_cents"] for i, w in wines.items()})
    entries, archive = validate_log(
        wines, log, document.get("archive", []), version=version
    )
    return wines, entries, archive


# --- Undo --------------------------------------------------------------------


@dataclass(frozen=True)
class UndoEntry:
    """The last quantity booking of one user."""

    wine_id: str
    previous_quantity: int
    revision: int
    # The consumption entry of a withdrawal, removed again by the undo (B.8.7).
    consumption_id: str | None = None
    # Reserved bottles and note before the booking, brought back with it (B.8.9).
    reservation: tuple[int, str | None] | None = None


@dataclass(frozen=True)
class ImportUndoEntry:
    """A bulk import as the last quantity booking of one user (B.8.3).

    ``previous`` holds every touched wine as it was before the import, and
    ``None`` for the wines the import created.
    """

    previous: Mapping[str, Wine | None]
    revision: int


class UndoBook:
    """Remember each user's last quantity booking, in memory only (B.5.5)."""

    def __init__(self) -> None:
        """Start without any entries."""
        self._entries: dict[str, UndoEntry | ImportUndoEntry] = {}

    def record(self, user_id: str, entry: UndoEntry | ImportUndoEntry) -> None:
        """Replace the user's entry with a newer booking."""
        self._entries[user_id] = entry

    def lookup(
        self, user_id: str, sent_revision: Any, current_revision: int
    ) -> UndoEntry | ImportUndoEntry:
        """Return the entry if nothing has changed since that booking."""
        sent_revision = validate_revision(sent_revision)
        entry = self._entries.get(user_id)
        if entry is None or not entry.revision == sent_revision == current_revision:
            raise InventoryError(
                "undo_unavailable",
                "Undo is no longer possible.",
                key="undo_unavailable",
            )
        return entry

    def carry_forward(
        self, user_id: str, consumption_id: str, current: int, new: int
    ) -> None:
        """Move the user's undo to a new revision after its entry was edited.

        Only a withdrawal that is still the last change qualifies (B.8.7).
        """
        entry = self._entries.get(user_id)
        if (
            isinstance(entry, UndoEntry)
            and entry.consumption_id == consumption_id
            and entry.revision == current
        ):
            self._entries[user_id] = replace(entry, revision=new)

    def end_for_entry(self, user_id: str, consumption_id: str) -> None:
        """Forget the user's undo of a withdrawal whose entry was deleted."""
        entry = self._entries.get(user_id)
        if isinstance(entry, UndoEntry) and entry.consumption_id == consumption_id:
            del self._entries[user_id]

    def discard(self, user_id: str) -> None:
        """Forget the user's entry, for example after it has been undone."""
        self._entries.pop(user_id, None)

    def clear(self) -> None:
        """Forget all entries."""
        self._entries.clear()

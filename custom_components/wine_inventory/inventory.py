"""Domain logic of the wine stock, free of Home Assistant imports.

Everything here follows docs/specification.md B.3, B.5 and B.8.1. Error
messages are English. Every error also carries a stable translation key and
placeholders, so that the panel and Home Assistant can show it in the
language of the user.
"""

from __future__ import annotations

import base64
import contextvars
import csv
import functools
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
# Tags of a wine (B.8.12): at most 8, each 1 to 24 characters.
MAX_TAGS: Final = 8
MAX_TAG: Final = 24
# Open bottles are a short-lived list, not a log (B.8.12).
MAX_OPENED: Final = 50
MAX_OPENED_NOTE: Final = 160
MAX_IMPORT_ITEMS: Final = 100
# The log keeps at most 20,000 entries (B.8.8); from 18,000 on a repair issue warns.
MAX_CONSUMPTION: Final = 20_000
CONSUMPTION_WARN: Final = 18_000
MAX_CONSUMPTION_NOTE: Final = 500
MAX_USER_ID: Final = 64
# The acquisition log keeps at most 10,000 entries (B.8.10); from 9,000 on a
# repair issue warns.
MAX_ACQUISITIONS: Final = 10_000
ACQUISITION_WARN: Final = 9_000
MAX_SOURCE: Final = 100
MAX_ACQUISITION_NOTE: Final = 500
MAX_SOURCES_LISTED: Final = 20
MIN_AT_YEAR: Final = 1900
MAX_HISTORY_LIMIT: Final = 500
DEFAULT_HISTORY_LIMIT: Final = 100
# Length of the top lists of the statistics and the days of the runway (B.8.9).
STATS_TOP: Final = 5
RUNWAY_DAYS: Final = 365

# Export writes format 7 (tags and opened bottles); restore also reads 1 to 6
# (B.8.5, B.8.7, B.8.8, B.8.9, B.8.10, B.8.12).
EXPORT_FORMAT_VERSION: Final = 7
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
# Where bottles came from (B.8.10); the first one is the default.
ACQUISITION_TYPES: Final = ("bought", "gift", "other")
# The two directions of the history: withdrawals and acquisitions (B.8.10).
HISTORY_DIRECTIONS: Final = ("out", "in")
# How an opened bottle is kept (B.8.12): resealed and chilled, or with gas.
PRESERVATIONS: Final = ("standard", "gas")
# The state of an opened bottle for its keeping time (B.8.12).
OPEN_STATES: Final = ("fresh", "last_day", "past")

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
    "tags",
)
# What an import may carry: never the tags (B.8.12, F-74).
IMPORT_FIELDS: Final = tuple(name for name in EDITABLE_FIELDS if name != "tags")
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
    "tags",
    "reserved",
    "reserved_note",
    "added_at",
    "updated_at",
)
# Wine fields of export formats 5 and 6, written before the tags existed, of
# formats 2 to 4, written before reservations existed, and of format 1, written
# before the storage place existed.
FORMAT_6_FIELDS: Final = tuple(name for name in STORED_FIELDS if name != "tags")
FORMAT_4_FIELDS: Final = tuple(
    name for name in FORMAT_6_FIELDS if name not in RESERVATION_FIELDS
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
# Fields of an acquisition entry in storage and export (B.8.10).
ACQUISITION_FIELDS: Final = (
    "id",
    "wine_id",
    "at",
    "count",
    "source_type",
    "source",
    "price_cents",
    "note",
    "stock_neutral",
    "user_id",
)
# Fields of an opened-bottle record in storage and export (B.8.12).
OPENED_FIELDS: Final = (
    "id",
    "wine_id",
    "opened_at",
    "preservation",
    "note",
    "user_id",
)
# What an origin object may carry (B.8.10); ``note`` is ``origin_note`` in
# ``adjust``.
ORIGIN_FIELDS: Final = ("source_type", "source", "price_cents", "note", "at")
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
    "tags": "Tags",
    "opened_at": "Opened at",
    "preservation": "Preservation",
    "withdraw": "Take out of stock",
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
    "source_type": "Origin type",
    "source": "Source",
    "price_cents": "Price",
    "stock_neutral": "Recorded afterwards",
    "direction": "Direction",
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
AcquisitionEntry = dict[str, Any]
OpenedRecord = dict[str, Any]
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


# Zero width (non-)joiner: part of emoji sequences and of some scripts.
JOINERS: Final = "‌‍"
_LOADING: Final[contextvars.ContextVar[bool]] = contextvars.ContextVar(
    "wine_inventory_loading", default=False
)


def _loading[**P, R](check: Callable[P, R]) -> Callable[P, R]:
    """Run a check of stored or restored data, which keeps format characters."""

    @functools.wraps(check)
    def checked(*args: P.args, **kwargs: P.kwargs) -> R:
        token = _LOADING.set(True)
        try:
            return check(*args, **kwargs)
        finally:
            _LOADING.reset(token)

    return checked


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
    # Cs (lone surrogates) cannot be written to disk. Cf (format characters such
    # as U+200B and the bidi controls) are invisible and can disguise a text;
    # they are refused in new input, but accepted in stored data (F-134).
    refused = ("Cc", "Cs") if _LOADING.get() else ("Cc", "Cs", "Cf")
    if any(
        unicodedata.category(char) in refused
        and char not in allowed
        and char not in JOINERS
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


def _acquisition_type(value: Any) -> str:
    return _choice(value, ACQUISITION_TYPES, "source_type")


def _source(value: Any) -> str | None:
    """Trim the shop, giver or way of an acquisition; empty becomes None."""
    return _text(value, "source", MAX_SOURCE)


def validate_source(value: Any) -> str | None:
    """Check a shop, giver or way of an acquisition on its own (B.8.10)."""
    return _source(value)


def _acquisition_note(value: Any) -> str | None:
    """Trim the note of an acquisition entry; empty becomes None (B.8.10)."""
    return _text(value, "note", MAX_ACQUISITION_NOTE)


def _price(value: Any, source_type: str) -> int | None:
    """Check the price per bottle; only bottles that were bought have one."""
    price = _optional_int(value, 0, MAX_VALUE_CENTS, "price_cents")
    if price is not None and source_type != "bought":
        raise _invalid(
            "price_needs_purchase", "A price is only possible for bought bottles."
        )
    return price


def _boolean(value: Any, name: str) -> bool:
    if not isinstance(value, bool):
        raise _field_invalid("flag_required", "true or false required.", name)
    return value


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


def validate_tag(value: Any) -> str:
    """Check one tag and return it trimmed, with inner whitespace collapsed (B.8.12).

    One line of 1 to 24 characters without control or format characters and
    without a comma; the case is kept.
    """
    if not isinstance(value, str):
        raise _field_invalid("text_required", "text required.", "tags")
    # The limit is checked after the whitespace is collapsed.
    text = " ".join((_text(value, "tags", 10_000) or "").split())
    if not text:
        raise _field_invalid("field_required", "required.", "tags")
    if "," in text:
        raise _field_invalid("tag_comma", "commas are not allowed.", "tags")
    if len(text) > MAX_TAG:
        raise _field_invalid(
            "text_too_long", f"at most {MAX_TAG} characters.", "tags", max=MAX_TAG
        )
    return text


def _tags(value: Any) -> list[str]:
    """Check the tags of a wine: normalized, without repeats, sorted (B.8.12).

    Two tags that compare equal (B.5.2) are one; the first spelling wins. The
    result is sorted by the comparison key, so that the export is stable.
    """
    if not isinstance(value, list):
        raise _field_invalid("tags_list_required", "list required.", "tags")
    unique: dict[str, str] = {}
    for item in value:
        tag = validate_tag(item)
        unique.setdefault(normalize_text(tag), tag)
    if len(unique) > MAX_TAGS:
        raise _field_invalid(
            "too_many_tags",
            f"at most {MAX_TAGS} tags are possible.",
            "tags",
            maximum=MAX_TAGS,
        )
    return [unique[key] for key in sorted(unique)]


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
    "tags": _tags,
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


def validate_fields(
    record: Mapping[str, Any], stored: Mapping[str, Any] | None = None
) -> Wine:
    """Validate and normalize a complete set of editable fields.

    A field equal to the one in ``stored`` is not being changed: it follows the
    loading rules, so a text from before F-134 does not block saving others.
    """
    result = {}
    for name in EDITABLE_FIELDS:
        if stored is not None and record[name] == stored[name]:
            result[name] = _loading(_FIELD_VALIDATORS[name])(record[name])
        else:
            result[name] = _FIELD_VALIDATORS[name](record[name])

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
    "acquisition": "Acquisition entry",
    "origin": "Origin",
    "opened": "Opened bottle",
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
    if record["tags"] is None:
        record["tags"] = []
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


@_loading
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


@_loading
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


@_loading
def validate_acquisition_entry(data: Any) -> AcquisitionEntry:
    """Validate a complete acquisition entry as found in storage or an export."""
    require_known_keys(data, ACQUISITION_FIELDS, "acquisition")
    if set(ACQUISITION_FIELDS) - set(data):
        raise _invalid(
            "acquisition_fields_missing", "Acquisition entry: fields are missing."
        )
    source_type = _acquisition_type(data["source_type"])
    return {
        "id": _wine_id(data["id"]),
        "wine_id": _wine_id(data["wine_id"]),
        "at": _timestamp(data["at"], "at"),
        "count": _int_in_range(data["count"], 1, MAX_QUANTITY, "count"),
        "source_type": source_type,
        "source": _source(data["source"]),
        "price_cents": _price(data["price_cents"], source_type),
        "note": _acquisition_note(data["note"]),
        "stock_neutral": _boolean(data["stock_neutral"], "stock_neutral"),
        "user_id": _user_id(data["user_id"]),
    }


def _opened_note(value: Any) -> str | None:
    """Trim the note of an opened bottle; empty becomes None (B.8.12)."""
    return _text(value, "note", MAX_OPENED_NOTE)


def _preservation(value: Any) -> str:
    return _choice(value, PRESERVATIONS, "preservation")


@_loading
def validate_opened_record(data: Any) -> OpenedRecord:
    """Validate a complete opened-bottle record as found in storage or an export."""
    require_known_keys(data, OPENED_FIELDS, "opened")
    if set(OPENED_FIELDS) - set(data):
        raise _invalid("opened_fields_missing", "Opened bottle: fields are missing.")
    opened_at = _timestamp(data["opened_at"], "opened_at")
    if datetime.fromisoformat(opened_at).year < MIN_AT_YEAR:
        raise _field_invalid(
            "at_too_old", f"not before {MIN_AT_YEAR}.", "opened_at", year=MIN_AT_YEAR
        )
    return {
        "id": _wine_id(data["id"]),
        "wine_id": _wine_id(data["wine_id"]),
        "opened_at": opened_at,
        "preservation": _preservation(data["preservation"]),
        "note": _opened_note(data["note"]),
        "user_id": _user_id(data["user_id"]),
    }


def _parsed_at(entry: Mapping[str, Any]) -> datetime:
    """Return the time of a log entry or of an opened-bottle record."""
    return datetime.fromisoformat(entry["at"] if "at" in entry else entry["opened_at"])


def _sorted_by_time(entries: list[Any]) -> list[Any]:
    """Order a log by ``at``, oldest first; equal times keep their order."""
    return sorted(entries, key=_parsed_at)


def _insert_by_time(log: list[Any], entry: Any) -> list[Any]:
    """Append an entry to a log; a time before the last one finds its place."""
    log.append(entry)
    if len(log) > 1 and _parsed_at(log[-2]) > _parsed_at(log[-1]):
        return _sorted_by_time(log)
    return log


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
                **{
                    **(err.placeholders or {}),
                    "position": position,
                    "log": "consumption",
                },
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


def _validate_acquisition_list(
    items: Any, wine_ids: Collection[str]
) -> list[AcquisitionEntry]:
    """Validate stored acquisition entries, ordered by ``at`` like the other log."""
    if not isinstance(items, list):
        raise _invalid("acquisition_list_required", "Acquisition log: list required.")
    if len(items) > MAX_ACQUISITIONS:
        raise _invalid(
            "too_many_acquisitions",
            f"At most {MAX_ACQUISITIONS} acquisition entries are possible.",
            maximum=MAX_ACQUISITIONS,
        )
    entries: list[AcquisitionEntry] = []
    seen: set[str] = set()
    for position, item in enumerate(items, start=1):
        try:
            entry = validate_acquisition_entry(item)
        except InventoryError as err:
            raise _invalid(
                err.key,
                f"Acquisition entry {position}: {err.message}",
                **{
                    **(err.placeholders or {}),
                    "position": position,
                    "log": "acquisition",
                },
            ) from err
        if entry["id"] in seen:
            raise _invalid(
                "duplicate_acquisition_id",
                f"Acquisition entry {position}: the ID occurs more than once.",
                position=position,
            )
        if entry["wine_id"] not in wine_ids:
            raise _invalid(
                "acquisition_wine_unknown",
                f"Acquisition entry {position}: the wine does not exist.",
                position=position,
            )
        seen.add(entry["id"])
        entries.append(entry)
    return _sorted_by_time(entries)


def _validate_opened_list(items: Any, wine_ids: Collection[str]) -> list[OpenedRecord]:
    """Validate stored opened-bottle records, ordered by ``opened_at`` (B.8.12).

    Every record must name a wine of the catalog of the same document.
    """
    if not isinstance(items, list):
        raise _invalid("opened_list_required", "Opened bottles: list required.")
    if len(items) > MAX_OPENED:
        raise _invalid(
            "too_many_opened",
            f"At most {MAX_OPENED} opened bottles are possible.",
            maximum=MAX_OPENED,
        )
    records: list[OpenedRecord] = []
    seen: set[str] = set()
    for position, item in enumerate(items, start=1):
        try:
            record = validate_opened_record(item)
        except InventoryError as err:
            raise _invalid(
                err.key,
                f"Opened bottle {position}: {err.message}",
                **{
                    **(err.placeholders or {}),
                    "position": position,
                    "log": "opened",
                },
            ) from err
        if record["id"] in seen:
            raise _invalid(
                "duplicate_opened_id",
                f"Opened bottle {position}: the ID occurs more than once.",
                position=position,
                log="opened",
            )
        if record["wine_id"] not in wine_ids:
            raise _invalid(
                "opened_wine_unknown",
                f"Opened bottle {position}: the wine does not exist.",
                position=position,
                log="opened",
            )
        seen.add(record["id"])
        records.append(record)
    return _sorted_by_time(records)


def _check_archive_used(
    archive: Mapping[str, Wine],
    entries: list[ConsumptionEntry],
    acquisitions: list[AcquisitionEntry],
) -> None:
    """Require at least one entry in one of the logs for every archived wine."""
    used = {entry["wine_id"] for entry in (*entries, *acquisitions)}
    for position, wine_id in enumerate(archive, start=1):
        if wine_id not in used:
            raise _invalid(
                "archive_wine_unused",
                f"Archived wine {position}: it has no entry in either log.",
                position=position,
            )


def validate_log(
    wines: Mapping[str, Wine],
    consumption: Any,
    archive: Any,
    acquisitions: Any = (),
    opened: Any = (),
    *,
    version: int = EXPORT_FORMAT_VERSION,
) -> tuple[
    list[ConsumptionEntry],
    dict[str, Wine],
    list[AcquisitionEntry],
    list[OpenedRecord],
]:
    """Validate both logs, the archive and the opened bottles of one document.

    ``version`` is the export format the document has; the stored state has the
    current one. Formats before 6 have no acquisition log and formats before 7
    no opened bottles, so both are the empty list there.
    """
    archived = _validate_archive(archive, wines, version)
    wine_ids = {*wines, *archived}
    entries = _validate_consumption_list(consumption, wine_ids, version)
    received = (
        _validate_acquisition_list(acquisitions, wine_ids) if version >= 6 else []
    )
    _check_archive_used(archived, entries, received)
    records = _validate_opened_list(opened, wines) if version >= 7 else []
    return entries, archived, received, records


def _too_many_wines() -> InventoryError:
    return _invalid(
        "too_many_wines",
        f"At most {MAX_WINES} wine variants are possible.",
        maximum=MAX_WINES,
    )


def _older_wine(item: Any, version: int) -> Wine:
    """Give a wine of export format 1 to 6 the fields added since."""
    allowed = (
        FORMAT_1_FIELDS
        if version == 1
        else FORMAT_4_FIELDS
        if version < 5
        else FORMAT_6_FIELDS
    )
    require_known_keys(item, allowed, "wine")
    added: Wine = {"tags": []}
    if version < 5:
        added.update(reserved=0, reserved_note=None)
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
            if version < 7:
                item = _older_wine(item, version)
            wine = validate_stored_wine(item)
        except InventoryError as err:
            raise _invalid(
                err.key,
                f"{label} {position}: {err.message}",
                **{
                    **(err.placeholders or {}),
                    "position": position,
                    "log": "archive" if label != "Wine" else "wine",
                },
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


def _validated_at(value: Any, now: str | None, name: str = "at") -> str:
    """Check a new time of an entry; return it as a UTC timestamp (B.8.8)."""
    if not isinstance(value, str):
        raise _field_invalid("at_invalid", "ISO 8601 time with offset required.", name)
    try:
        parsed = datetime.fromisoformat(value)
    except ValueError:
        parsed = None
    if parsed is None or parsed.utcoffset() is None:
        raise _field_invalid("at_invalid", "ISO 8601 time with offset required.", name)
    try:
        utc = parsed.astimezone(UTC)
    except OverflowError:
        utc = datetime.min.replace(tzinfo=UTC)
    if utc.year < MIN_AT_YEAR:
        raise _field_invalid(
            "at_too_old", f"not before {MIN_AT_YEAR}.", name, year=MIN_AT_YEAR
        )
    if now is not None and utc > datetime.fromisoformat(now):
        raise _field_invalid("at_in_future", "not in the future.", name)
    return utc.isoformat()


def _origin_values(
    source_type: Any,
    source: Any,
    price_cents: Any,
    note: Any,
    at: Any,
    now: str,
    *,
    default_type: bool = True,
) -> dict[str, Any]:
    """Check the origin of an addition and return it normalized (B.8.10).

    A missing type is *bought* when ``default_type`` is set; a missing ``at``
    is ``now``.
    """
    if source_type is None and default_type:
        source_type = ACQUISITION_TYPES[0]
    source_type = _acquisition_type(source_type)
    return {
        "source_type": source_type,
        "source": _source(source),
        "price_cents": _price(price_cents, source_type),
        "note": _acquisition_note(note),
        "at": now if at is None else _validated_at(at, now),
    }


def _origin(origin: Any, now: str) -> dict[str, Any]:
    """Check an ``origin`` object; without one the default applies (B.8.10)."""
    if origin is None:
        origin = {}
    require_known_keys(origin, ORIGIN_FIELDS, "origin")
    return _origin_values(
        *(origin.get(name) for name in ORIGIN_FIELDS[:4]), origin.get("at"), now
    )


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


# --- Drinking windows as sensors and calendar (B.8.11) -----------------------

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


# --- Stock -------------------------------------------------------------------


# --- Opened bottles: keeping time and state (B.8.12) -------------------------

# How long an opened bottle usually keeps, in whole days (B.8.12): the lower and
# the upper end per wine type and way of keeping it. ``None`` as the lower end
# means "up to". Rules of thumb, never a promise.
OPEN_KEEPING_DAYS: Final[dict[str, dict[str, tuple[int | None, int]]]] = {
    "sparkling": {"standard": (1, 3), "gas": (None, 28)},
    "white": {"standard": (3, 5), "gas": (None, 28)},
    "rose": {"standard": (3, 5), "gas": (None, 28)},
    "red": {"standard": (3, 5), "gas": (None, 28)},
    "orange": {"standard": (3, 5), "gas": (None, 28)},
    "other": {"standard": (3, 5), "gas": (None, 28)},
    "unknown": {"standard": (3, 5), "gas": (None, 28)},
    "dessert": {"standard": (5, 7), "gas": (None, 28)},
    "fortified": {"standard": (7, 28), "gas": (None, 28)},
}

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


def _tag_not_found() -> InventoryError:
    return InventoryError("not_found", "No wine has this tag.", key="tag_not_found")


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
    # Wines removed from the catalog that still have entries in a log (B.8.8).
    archive: dict[str, Wine] = field(default_factory=dict)
    # The acquisition log, ordered by ``at``, oldest entry first (B.8.10).
    acquisitions: list[AcquisitionEntry] = field(default_factory=list)
    # The opened bottles, ordered by ``opened_at``, oldest first (B.8.12).
    opened: list[OpenedRecord] = field(default_factory=list)

    def copy(self) -> Inventory:
        """Return an independent copy to apply a change to."""
        return Inventory(
            self.revision,
            {key: dict(wine) for key, wine in self.wines.items()},
            [dict(entry) for entry in self.consumption],
            {key: dict(wine) for key, wine in self.archive.items()},
            [dict(entry) for entry in self.acquisitions],
            [dict(record) for record in self.opened],
        )

    def as_dict(self) -> dict[str, Any]:
        """Return the object to store."""
        return {
            "revision": self.revision,
            "wines": [dict(wine) for wine in self.wines.values()],
            "consumption": [dict(entry) for entry in self.consumption],
            "archive": [dict(wine) for wine in self.archive.values()],
            "acquisitions": [dict(entry) for entry in self.acquisitions],
            "opened": [dict(record) for record in self.opened],
        }

    @classmethod
    def from_dict(cls, data: Any) -> Inventory:
        """Read a stored object, rejecting anything that is not fully valid."""
        keys = (
            "revision",
            "wines",
            "consumption",
            "archive",
            "acquisitions",
            "opened",
        )
        require_known_keys(data, keys, "stored_state")
        if set(data) != set(keys):
            raise _invalid(
                "stored_state_incomplete", "Stored state: information is missing."
            )
        wines = _validate_wine_list(data["wines"])
        entries, archive, received, records = validate_log(
            wines,
            data["consumption"],
            data["archive"],
            data["acquisitions"],
            data["opened"],
        )
        return cls(
            validate_revision(data["revision"]),
            wines,
            entries,
            archive,
            received,
            records,
        )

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
        origin: Any = None,
        acquisition_id: str | None = None,
        booked_by: str | None = None,
    ) -> Wine:
        """Add a new wine variant.

        Its bottles are an acquisition (B.8.10): an entry with the optional
        ``origin`` (default *bought*), under ``acquisition_id`` if given and
        with the user ``booked_by``.
        """
        fields, quantity = new_wine_fields(payload)
        checked_origin = _origin(origin, now)
        booked_by = _user_id(booked_by)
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
        self._record_acquisition(
            wine,
            quantity,
            checked_origin,
            now=now,
            entry_id=acquisition_id,
            booked_by=booked_by,
        )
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
        fields = validate_fields({**wine, **changes}, wine)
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
        origin: Mapping[str, Any] | None = None,
    ) -> tuple[int, int]:
        """Add or remove bottles; return the old and the new quantity.

        A withdrawal records a consumption entry (B.8.7) with the reason
        (default *drunk*) and the optional note, under ``entry_id`` if given,
        and ``booked_by`` as the user who took the bottles (B.8.9). An addition
        records an acquisition entry (B.8.10) with the fields of ``origin``
        (``source_type``, ``source``, ``price_cents``, ``note``, ``at``); a
        missing one takes its default.
        """
        delta = validate_delta(delta)
        if delta > 0 and (reason is not None or note is not None):
            raise _invalid(
                "reason_needs_withdrawal",
                "A reason or a note is only possible when removing bottles.",
            )
        if delta < 0 and origin:
            raise _invalid(
                "origin_needs_addition",
                "An origin is only possible when adding bottles.",
            )
        booked_by = _user_id(booked_by)
        if delta < 0:
            reason = "drunk" if reason is None else _consumption_reason(reason)
            note = _consumption_note(note)
        else:
            origin = _origin(origin, now)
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
            self.consumption = _insert_by_time(
                self.consumption,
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
                },
            )
            self._trim_log()
        else:
            self._record_acquisition(
                wine,
                delta,
                origin,
                now=now,
                entry_id=entry_id,
                booked_by=booked_by,
            )
        return previous, quantity

    def _trim_log(self) -> None:
        """Drop the oldest entries beyond the limit, and archived wines they leave."""
        if len(self.consumption) > MAX_CONSUMPTION:
            del self.consumption[:-MAX_CONSUMPTION]
            self._drop_unused_archive()

    def _record_acquisition(
        self,
        wine: Wine,
        count: int,
        origin: Mapping[str, Any],
        *,
        now: str,
        entry_id: str | None,
        booked_by: str | None,
        stock_neutral: bool = False,
    ) -> AcquisitionEntry:
        """Write an acquisition entry for a wine of the catalog (B.8.10).

        A price on a bought entry becomes the wine's reference value when the
        wine has none (the reference value rule), unless the cap drops the
        entry at once.
        """
        entry = {
            "id": entry_id or str(uuid.uuid4()),
            "wine_id": wine["id"],
            "at": origin["at"],
            "count": count,
            "source_type": origin["source_type"],
            "source": origin["source"],
            "price_cents": origin["price_cents"],
            "note": origin["note"],
            "stock_neutral": stock_neutral,
            "user_id": booked_by,
        }
        self.acquisitions = _insert_by_time(self.acquisitions, entry)
        if len(self.acquisitions) > MAX_ACQUISITIONS:
            del self.acquisitions[:-MAX_ACQUISITIONS]
            self._drop_unused_archive()
            if not any(kept is entry for kept in self.acquisitions):
                # Dropped at once, an entry too old for the cap sets nothing.
                return entry
        self._take_reference_value(wine["id"], origin["price_cents"], now)
        return entry

    def _take_reference_value(
        self, wine_id: str, price_cents: int | None, now: str
    ) -> None:
        """Let the price of a bought entry become a missing reference value."""
        wine = self.wines.get(wine_id)
        if price_cents is not None and wine is not None and wine["value_cents"] is None:
            wine.update(value_cents=price_cents, updated_at=now)

    def _drop_unused_archive(self) -> None:
        """Remove archived wines that have no entry left in either log (B.8.8)."""
        if self.archive:
            used = {
                entry["wine_id"] for entry in (*self.consumption, *self.acquisitions)
            }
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

    def restore_value(self, wine_id: Any, value_cents: int | None) -> None:
        """Bring back the reference value a booking changed, for its undo."""
        self.get(wine_id)["value_cents"] = value_cents

    def delete(self, wine_id: Any, *, with_history: bool = False) -> bool:
        """Remove a wine that has no bottles left; return whether it was archived.

        A wine with entries in either log moves to the archive and keeps them,
        unless ``with_history`` removes the entries of both logs (B.8.8, B.8.10).
        """
        if self.get(wine_id)["quantity"] > 0:
            raise _invalid(
                "delete_needs_empty", "A wine can only be deleted at quantity 0."
            )
        wine = self.wines.pop(wine_id)
        # Open bottles are a state, not history: they go with the wine (B.8.12).
        self.opened = [r for r in self.opened if r["wine_id"] != wine_id]
        has_entries = any(
            e["wine_id"] == wine_id for e in (*self.consumption, *self.acquisitions)
        )
        if has_entries and with_history:
            self.consumption = [e for e in self.consumption if e["wine_id"] != wine_id]
            self.acquisitions = [
                e for e in self.acquisitions if e["wine_id"] != wine_id
            ]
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

    def consumed_in_year(self, year: int, tz: tzinfo) -> dict[str, int]:
        """Return the bottles taken in a local year by reason (B.8.8)."""
        totals = {"drunk": 0, "gifted": 0, "other": 0}
        for entry in self.consumption:
            if _parsed_at(entry).astimezone(tz).year == year:
                totals[entry["reason"]] += entry["count"]
        return totals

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

    def acquisition_entries(self, wine_id: Any = None) -> list[AcquisitionEntry]:
        """Return the acquisition log, newest first; of one wine if given.

        The wine may be archived (B.8.10).
        """
        if wine_id is not None:
            self.lookup(wine_id)
        return [
            dict(entry)
            for entry in reversed(self.acquisitions)
            if wine_id is None or entry["wine_id"] == wine_id
        ]

    def _acquisition_entry(self, entry_id: Any) -> AcquisitionEntry:
        if not isinstance(entry_id, str):
            raise _field_invalid("text_required", "text required.", "entry_id")
        for entry in self.acquisitions:
            if entry["id"] == entry_id:
                return entry
        raise InventoryError(
            "not_found",
            "The acquisition entry was not found.",
            key="acquisition_not_found",
        )

    def add_acquisition(
        self,
        wine_id: Any,
        count: Any,
        *,
        source_type: Any,
        source: Any = None,
        price_cents: Any = None,
        note: Any = None,
        at: Any = None,
        now: str,
        entry_id: str | None = None,
        booked_by: str | None = None,
    ) -> str:
        """Record the origin of bottles that are already in stock (B.8.10).

        The stock does not change; ``count`` is at most the stock. Return the
        ID of the entry.
        """
        count = _int_in_range(count, 1, MAX_QUANTITY, "count")
        origin = _origin_values(
            source_type, source, price_cents, note, at, now, default_type=False
        )
        booked_by = _user_id(booked_by)
        wine = self.get(wine_id)
        if count > wine["quantity"]:
            raise _invalid(
                "acquisition_above_stock",
                f"Count: no more bottles than in stock ({wine['quantity']}).",
                quantity=wine["quantity"],
            )
        entry = self._record_acquisition(
            wine,
            count,
            origin,
            now=now,
            entry_id=entry_id,
            booked_by=booked_by,
            stock_neutral=True,
        )
        return entry["id"]

    def update_acquisition(
        self,
        entry_id: Any,
        source_type: Any,
        source: Any,
        price_cents: Any,
        note: Any,
        *,
        at: Any = None,
        now: str,
    ) -> None:
        """Change type, source, price, note and time of an entry (B.8.10).

        ``count`` and ``stock_neutral`` stay. Without ``at`` the time stays; a
        missing ``source``, price or note clears it. A price that is new or
        different becomes a missing reference value of the wine.
        """
        entry = self._acquisition_entry(entry_id)
        origin = _origin_values(
            source_type, source, price_cents, note, at, now, default_type=False
        )
        new_at = entry["at"] if at is None else origin["at"]
        price_changed = origin["price_cents"] != entry["price_cents"]
        entry.update(
            source_type=origin["source_type"],
            source=origin["source"],
            price_cents=origin["price_cents"],
            note=origin["note"],
        )
        if new_at != entry["at"]:
            entry["at"] = new_at
            self.acquisitions = _sorted_by_time(self.acquisitions)
        if price_changed:
            self._take_reference_value(entry["wine_id"], origin["price_cents"], now)

    def delete_acquisition(self, entry_id: Any) -> None:
        """Remove an entry without changing the stock."""
        self.remove_acquisition(self._acquisition_entry(entry_id)["id"])

    def remove_acquisition(self, entry_id: str) -> None:
        """Remove an entry if it exists, for example on undo.

        An archived wine that has no entry left in either log goes with it.
        """
        self.acquisitions = [e for e in self.acquisitions if e["id"] != entry_id]
        self._drop_unused_archive()

    def acquisition_sources(self) -> dict[str, list[str]]:
        """Return the distinct sources per type, most recent first (B.8.10).

        Sources that compare equal (B.5.2) count once, in the spelling of the
        newest entry; at most 20 per type.
        """
        sources: dict[str, list[str]] = {name: [] for name in ACQUISITION_TYPES}
        seen: dict[str, set[str]] = {name: set() for name in ACQUISITION_TYPES}
        for entry in reversed(self.acquisitions):
            name, kind = entry["source"], entry["source_type"]
            if name is None or len(sources[kind]) >= MAX_SOURCES_LISTED:
                continue
            if (key := normalize_text(name)) not in seen[kind]:
                seen[kind].add(key)
                sources[kind].append(name)
        return sources

    # --- Tags (B.8.12) ---

    def _tag_holders(self) -> Iterable[Wine]:
        """Return every wine that can carry tags: the catalog and the archive."""
        return (*self.wines.values(), *self.archive.values())

    def _holders_of(self, tag: Any) -> tuple[str, list[Wine]]:
        """Return the comparison key of a tag and the wines that have it."""
        wanted = normalize_text(validate_tag(tag))
        holders = [
            wine
            for wine in self._tag_holders()
            if any(normalize_text(t) == wanted for t in wine["tags"])
        ]
        if not holders:
            raise _tag_not_found()
        return wanted, holders

    def rename_tag(self, old: Any, new: Any, *, now: str) -> int:
        """Rename a tag on every wine; return the number of wines changed.

        A wine that already has the new tag keeps one (they merge). A tag that
        nobody has is ``tag_not_found``.
        """
        target = validate_tag(new)
        wanted, holders = self._holders_of(old)
        changed = 0
        for wine in holders:
            kept = [t for t in wine["tags"] if normalize_text(t) != wanted]
            if normalize_text(target) not in {normalize_text(t) for t in kept}:
                kept.append(target)
            tags = _tags(kept)
            if tags != wine["tags"]:
                wine.update(tags=tags, updated_at=now)
                changed += 1
        return changed

    def delete_tag(self, tag: Any, *, now: str) -> int:
        """Remove a tag from every wine; return the number of wines changed."""
        wanted, holders = self._holders_of(tag)
        for wine in holders:
            wine.update(
                tags=[t for t in wine["tags"] if normalize_text(t) != wanted],
                updated_at=now,
            )
        return len(holders)

    # --- Opened bottles (B.8.12) ---

    def _opened_record(self, entry_id: Any) -> OpenedRecord:
        if not isinstance(entry_id, str):
            raise _field_invalid("text_required", "text required.", "entry_id")
        for record in self.opened:
            if record["id"] == entry_id:
                return record
        raise InventoryError(
            "not_found", "The opened bottle was not found.", key="opened_not_found"
        )

    def open_bottle(
        self,
        wine_id: Any,
        *,
        now: str,
        withdraw: bool = True,
        preservation: Any = None,
        note: Any = None,
        opened_at: Any = None,
        opened_id: str | None = None,
        entry_id: str | None = None,
        booked_by: str | None = None,
    ) -> tuple[int, int]:
        """Record an opened bottle; return the old and the new quantity.

        With ``withdraw`` one bottle leaves the stock like a withdrawal of -1
        with the reason *drunk*, under ``entry_id`` (B.8.12). Without it only the
        record is written and the stock stays.
        """
        withdraw = _boolean(withdraw, "withdraw")
        preservation = (
            PRESERVATIONS[0] if preservation is None else _preservation(preservation)
        )
        note = _opened_note(note)
        at = now if opened_at is None else _validated_at(opened_at, now, "opened_at")
        booked_by = _user_id(booked_by)
        wine = self.get(wine_id)
        if len(self.opened) >= MAX_OPENED:
            raise _invalid(
                "too_many_opened",
                f"At most {MAX_OPENED} opened bottles are possible.",
                maximum=MAX_OPENED,
            )
        if withdraw:
            previous, quantity = self.adjust(
                wine["id"], -1, now=now, entry_id=entry_id, booked_by=booked_by
            )
        else:
            previous = quantity = wine["quantity"]
        self.opened = _insert_by_time(
            self.opened,
            {
                "id": opened_id or str(uuid.uuid4()),
                "wine_id": wine["id"],
                "opened_at": at,
                "preservation": preservation,
                "note": note,
                "user_id": booked_by,
            },
        )
        return previous, quantity

    def update_opened(
        self,
        entry_id: Any,
        preservation: Any,
        note: Any,
        *,
        opened_at: Any = None,
        now: str,
    ) -> None:
        """Change the way of keeping, the note and the time of a record.

        Without ``opened_at`` the time stays; a missing note clears it.
        """
        record = self._opened_record(entry_id)
        preservation = _preservation(preservation)
        note = _opened_note(note)
        at = (
            record["opened_at"]
            if opened_at is None
            else _validated_at(opened_at, now, "opened_at")
        )
        record.update(preservation=preservation, note=note)
        if at != record["opened_at"]:
            record["opened_at"] = at
            self.opened = _sorted_by_time(self.opened)

    def finish_opened(self, entry_id: Any) -> None:
        """End a record without changing the stock."""
        self.remove_opened(self._opened_record(entry_id)["id"])

    def remove_opened(self, entry_id: str) -> None:
        """Remove a record if it exists, for example on undo."""
        self.opened = [r for r in self.opened if r["id"] != entry_id]

    def oldest_opened(self, wine_id: Any) -> str:
        """Return the ID of the oldest record of a wine (the *finish* action)."""
        wine = self.get(wine_id)
        for record in self.opened:
            if record["wine_id"] == wine["id"]:
                return record["id"]
        raise InventoryError(
            "not_found", "This wine has no opened bottle.", key="no_open_bottle"
        )

    def open_overview(self, today: date, tz: tzinfo) -> dict[str, Any]:
        """Count the records and those past their time, for the sensors (B.8.12).

        ``bottles`` lists at most 10 records, the most urgent first: state
        ``past``, ``last_day``, ``fresh``; within a state the longest open.
        """
        listed = []
        for record in self.opened:
            days = open_days(record["opened_at"], today, tz)
            wine = self.wines[record["wine_id"]]
            listed.append(
                {
                    "wine": _one_line(wine["name"]),
                    "days": days,
                    "state": open_state(
                        wine["wine_type"], record["preservation"], days
                    ),
                }
            )
        listed.sort(key=lambda item: (_OPEN_URGENCY[item["state"]], -item["days"]))
        return {
            "count": len(listed),
            "overdue": sum(1 for item in listed if item["state"] == "past"),
            "bottles": listed[:OPEN_LISTED_MAX],
        }

    def _opened_view(self, wine: Wine) -> list[dict[str, Any]]:
        """Return the records of a wine as ``list`` shows them, oldest first."""
        result = []
        for record in self.opened:
            if record["wine_id"] != wine["id"]:
                continue
            low, high = keeping_days(wine["wine_type"], record["preservation"])
            result.append(
                {
                    "id": record["id"],
                    "opened_at": record["opened_at"],
                    "preservation": record["preservation"],
                    "note": record["note"],
                    "keeps_min_days": low,
                    "keeps_max_days": high,
                }
            )
        return result

    def _filtered(
        self,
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
        """
        inbound = _direction(direction) == "in"
        log = self.acquisitions if inbound else self.consumption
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
            self.lookup(wine_id)
        words = fold_search(_text(query, "query", MAX_TEXT)).split()
        # An empty text asks for the entries without a user (B.8.9).
        any_user = user_id is None
        wanted_user = _user_id(user_id)
        searched: dict[str, str] = {}

        def haystack(entry: dict[str, Any]) -> str:
            wine_key = entry["wine_id"]
            if wine_key not in searched:
                wine = self.lookup(wine_key)
                searched[wine_key] = fold_search(
                    f"{wine['name']} {wine['producer'] or ''}"
                )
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

    def history(
        self,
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
        """
        inbound = _direction(direction) == "in"
        log = self.acquisitions if inbound else self.consumption
        matches, any_kind, years = self._filtered(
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
            before_entry = (
                self._acquisition_entry(before)
                if inbound
                else self._consumption_entry(before)
            )
            before_index = next(i for i, e in enumerate(log) if e is before_entry)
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
        period. ``additions`` sums up the acquisitions of the period (B.8.10).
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
            "additions": self._additions(tz, year=year, start=start, end=end),
        }

    def _additions(
        self, tz: tzinfo, *, year: Any, start: Any, end: Any
    ) -> dict[str, Any]:
        """Sum up the acquisitions of a period (B.8.10)."""
        matches, _, _ = self._filtered(
            tz, direction="in", year=year, start=start, end=end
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
        self,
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
        """Return the filtered history as a CSV file, newest first (B.8.8, B.8.10)."""
        inbound = _direction(direction) == "in"
        matches, _, _ = self._filtered(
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
            wine = self.lookup(entry["wine_id"])
            if wine["vintage_kind"] == "known":
                vintage = str(wine["vintage"])
            else:
                vintage = "NV" if wine["vintage_kind"] == "non_vintage" else ""
            archived = texts["yes"] if entry["wine_id"] in self.archive else texts["no"]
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

    def _wine_block(self, wine_id: str) -> dict[str, Any]:
        """Return what the history shows of a wine, archived or not."""
        wine = self.lookup(wine_id)
        return {
            **{name: wine[name] for name in HISTORY_WINE_FIELDS},
            "archived": wine_id in self.archive,
        }

    def import_items(
        self,
        items: Any,
        *,
        now: str,
        new_id: Callable[[], str],
        booked_by: str | None = None,
        acquisition_ids: list[str] | None = None,
    ) -> tuple[list[str], dict[str, Wine | None]]:
        """Apply a bulk import (B.8.3), all or nothing.

        Returns the affected wine IDs in the order of ``items`` and the state
        of every touched wine before the import, ``None`` for created ones.
        A failing item is reported with its number, counted from 1. Every item
        writes an acquisition entry for ``booked_by`` (B.8.10); its ID is
        appended to ``acquisition_ids``.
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
                entry_id = str(uuid.uuid4())
                wine_id = self._import_item(
                    item,
                    now=now,
                    new_id=new_id,
                    seen=previous,
                    booked_by=booked_by,
                    entry_id=entry_id,
                )
                if acquisition_ids is not None:
                    acquisition_ids.append(entry_id)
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
        booked_by: str | None,
        entry_id: str,
    ) -> str:
        """Apply one import item; remember the state before the first touch.

        The item may carry an ``origin`` for its acquisition entry (B.8.10).
        """
        if (
            isinstance(item, Mapping)
            and "wine" in item
            and set(item) <= {"wine", "origin"}
        ):
            wine_id = new_id()
            # An import never carries tags (B.8.12, F-74).
            require_known_keys(item["wine"], (*IMPORT_FIELDS, "quantity"), "wine")
            self.create(
                item["wine"],
                wine_id=wine_id,
                now=now,
                origin=item.get("origin"),
                acquisition_id=entry_id,
                booked_by=booked_by,
            )
            seen[wine_id] = None
            return wine_id
        if not (
            isinstance(item, Mapping)
            and {"wine_id", "add"}
            <= set(item)
            <= {"wine_id", "add", "fields", "origin"}
        ):
            raise _invalid(
                "import_item_invalid",
                "send either wine_id and add (with optional fields and origin), "
                "or wine (with optional origin).",
            )
        add = _int_in_range(item["add"], 1, MAX_QUANTITY, "add")
        wine = self.get(item["wine_id"])
        wine_id = wine["id"]
        if wine_id not in seen:
            seen[wine_id] = dict(wine)
        if item.get("fields") is not None:
            # An import never touches the reservation (B.8.9).
            require_known_keys(item["fields"], IMPORT_FIELDS, "change")
            self.save(wine_id, item["fields"], now=now)
        self.adjust(
            wine_id,
            add,
            now=now,
            entry_id=entry_id,
            booked_by=booked_by,
            origin=item.get("origin"),
        )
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

    def view(
        self, year: int, today: date | None = None, tz: tzinfo = UTC
    ) -> dict[str, Any]:
        """Return the result of the ``list`` command.

        Every wine carries its opened bottles (B.8.12); ``today`` is the local
        day in the time zone ``tz`` (the default is today in UTC).
        """
        wines = self.wines_with_status(year)
        today = today or datetime.now(tz).date()
        for wine in wines:
            wine["open_bottles"] = self._opened_view(wine)
        overview = self.open_overview(today, tz)
        return {
            "revision": self.revision,
            "as_of_year": year,
            "wines": wines,
            "summary": {
                **summarize(wines),
                "open_bottles": overview["count"],
                "open_overdue": overview["overdue"],
            },
        }

    def summary(self, year: int) -> dict[str, int]:
        """Return the totals for a year."""
        return summarize(self.wines_with_status(year))

    def diagnostic_counts(self) -> dict[str, int]:
        """Return numbers only, for the diagnostics download (B.8.13).

        Nothing here carries a name, text, place, value, ID or time.
        """
        wines = list(self.wines.values())
        return {
            "wines": len(wines),
            "wines_with_stock": sum(1 for wine in wines if wine["quantity"] > 0),
            "bottles": sum(wine["quantity"] for wine in wines),
            "archived_wines": len(self.archive),
            "consumption_entries": len(self.consumption),
            "acquisition_entries": len(self.acquisitions),
            "opened_bottles": len(self.opened),
            "reserved_wines": sum(1 for wine in wines if wine["reserved"] > 0),
            "wines_with_location": sum(1 for wine in wines if wine["location"]),
            "distinct_locations": len(
                {wine["location"] for wine in wines if wine["location"]}
            ),
            "wines_with_value": sum(
                1 for wine in wines if wine["value_cents"] is not None
            ),
            "wines_with_drinking_window": sum(
                1 for wine in wines if wine["drink_from"] or wine["drink_until"]
            ),
            "wines_with_tags": sum(1 for wine in wines if wine["tags"]),
        }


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
    """Divide whole numbers and round half up."""
    return (total + count // 2) // count


# --- CSV export of the history (B.8.8, H3, B.8.10) -------------------------------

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
    """Guard a text cell against formulas in a spreadsheet (B.8.8, H3)."""
    if not cell:
        return ""
    return f"'{cell}" if cell[0] in "=+-@" else cell


# --- Export and restore ------------------------------------------------------


def export_json(inventory: Inventory) -> str:
    """Return the stock in export format 7 (B.8.12)."""
    return json.dumps(
        {
            "format_version": EXPORT_FORMAT_VERSION,
            "wines": list(inventory.wines.values()),
            "consumption": inventory.consumption,
            "archive": list(inventory.archive.values()),
            "acquisitions": inventory.acquisitions,
            "opened": inventory.opened,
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
) -> tuple[
    dict[str, Wine],
    list[ConsumptionEntry],
    dict[str, Wine],
    list[AcquisitionEntry],
    list[OpenedRecord],
]:
    """Validate a whole export document.

    Return wines, log, archive, acquisitions and opened bottles.

    Formats 1 and 2 have no log and no archive, format 3 no archive and no
    entry values: the log and the archive come back empty, or the values are
    filled from the wines like in the migration (B.8.8). Formats before 5 have
    no reservations and no users (B.8.9), formats before 6 no acquisition log
    (B.8.10), formats before 7 no tags and no opened bottles (B.8.12): the
    tags come back empty, the opened bottles as an empty list.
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
        <= {
            "format_version",
            "wines",
            "consumption",
            "archive",
            "acquisitions",
            "opened",
        }
    ):
        raise _invalid("backup_unknown_format", "Backup: unknown format.")
    version = document["format_version"]
    if not _is_int(version) or not 1 <= version <= EXPORT_FORMAT_VERSION:
        raise _invalid(
            "backup_unsupported_version",
            "Backup: this format version is not supported.",
        )
    if (
        ("consumption" in document) != (version >= 3)
        or ("archive" in document) != (version >= 4)
        or ("acquisitions" in document) != (version >= 6)
        or ("opened" in document) != (version >= 7)
    ):
        raise _invalid("backup_unknown_format", "Backup: unknown format.")
    wines = _validate_wine_list(document["wines"], version=version)
    if version < 3:
        return wines, [], {}, [], []
    log = document["consumption"]
    if version == 3:
        log = fill_entry_values(log, {i: w["value_cents"] for i, w in wines.items()})
    entries, archive, acquisitions, opened = validate_log(
        wines,
        log,
        document.get("archive", []),
        document.get("acquisitions", []),
        document.get("opened", []),
        version=version,
    )
    return wines, entries, archive, acquisitions, opened


# --- Undo --------------------------------------------------------------------


@dataclass(frozen=True, kw_only=True)
class UndoEntry:
    """The last quantity booking of one user."""

    wine_id: str
    previous_quantity: int
    revision: int
    # The consumption entry of a withdrawal, removed again by the undo (B.8.7).
    consumption_id: str | None = None
    # Reserved bottles and note before the booking, brought back with it (B.8.9).
    reservation: tuple[int, str | None] | None = None
    # The acquisition entry of an addition, removed again by the undo (B.8.10).
    acquisition_id: str | None = None
    # The reference value before an addition, brought back with its undo: the
    # entry's price may have become the value (B.8.10).
    value_cents: int | None = None
    # The opened-bottle record of an opening, removed again by the undo (B.8.12).
    opened_id: str | None = None


@dataclass(frozen=True)
class ImportUndoEntry:
    """A bulk import as the last quantity booking of one user (B.8.3).

    ``previous`` holds every touched wine as it was before the import, and
    ``None`` for the wines the import created.
    """

    previous: Mapping[str, Wine | None]
    revision: int
    # The acquisition entries the import wrote, removed again by the undo.
    acquisition_ids: tuple[str, ...] = ()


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

    @staticmethod
    def _writes(entry: UndoEntry | ImportUndoEntry, entry_id: str) -> bool:
        """Tell whether the booking wrote this log entry."""
        if isinstance(entry, ImportUndoEntry):
            return entry_id in entry.acquisition_ids
        return entry_id in (
            entry.consumption_id,
            entry.acquisition_id,
            entry.opened_id,
        )

    def carry_forward(
        self, user_id: str, entry_id: str, current: int, new: int
    ) -> None:
        """Move the user's undo to a new revision after its entry was edited.

        Only a booking that is still the last change qualifies (B.8.7, B.8.10).
        """
        entry = self._entries.get(user_id)
        if (
            entry is not None
            and entry.revision == current
            and self._writes(entry, entry_id)
        ):
            self._entries[user_id] = replace(entry, revision=new)

    def end_for_entry(self, user_id: str, entry_id: str) -> None:
        """Forget the user's undo of a booking whose log entry was deleted."""
        entry = self._entries.get(user_id)
        if entry is not None and self._writes(entry, entry_id):
            del self._entries[user_id]

    def discard(self, user_id: str) -> None:
        """Forget the user's entry, for example after it has been undone."""
        self._entries.pop(user_id, None)

    def clear(self) -> None:
        """Forget all entries."""
        self._entries.clear()


def apply_undo(
    draft: Inventory, entry: UndoEntry | ImportUndoEntry, *, now: str
) -> dict[str, Any]:
    """Take back a booking on a draft and return the result fields (B.5.5).

    The caller has checked that the entry is still the last change, commits the
    draft and adds the new revision.
    """
    if isinstance(entry, ImportUndoEntry):
        draft.revert(entry.previous, now=now)
        for acquisition_id in entry.acquisition_ids:
            draft.remove_acquisition(acquisition_id)
        return {"wine_id": None, "quantity": None, "imported": True}
    _, quantity = draft.set_quantity(entry.wine_id, entry.previous_quantity, now=now)
    if entry.consumption_id is not None:
        draft.remove_consumption(entry.consumption_id)
    if entry.opened_id is not None:
        draft.remove_opened(entry.opened_id)
    if entry.acquisition_id is not None:
        draft.remove_acquisition(entry.acquisition_id)
        draft.restore_value(entry.wine_id, entry.value_cents)
    if entry.reservation is not None:
        draft.restore_reservation(entry.wine_id, entry.reservation)
    return {"wine_id": entry.wine_id, "quantity": quantity}

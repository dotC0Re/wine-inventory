"""Validation of single values, stored records and the logs (B.8).

Two sets of rules live here. New input (the panel, the actions, a changed
field) is checked strictly. Data that is loaded from storage or restored from
an export is checked by the loading rules, which are more tolerant where an
earlier release accepted more (F-134), so no stored file becomes unreadable.
Every function here raises ``InventoryError`` with a translation key; it
neither reads nor changes the inventory (that is ``inventory.py``) and it does
not migrate old formats (that is ``upgrade.py``).
"""

from __future__ import annotations

import contextvars
import functools
import re
import unicodedata
import uuid
from collections.abc import Callable, Collection, Mapping
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from typing import Any, Final

from .errors import _SUBJECTS, InventoryError, _field_invalid, _invalid
from .identity import normalize_text
from .model import (
    ACQUISITION_FIELDS,
    ACQUISITION_TYPES,
    CONSUMPTION_FIELDS,
    CONSUMPTION_REASONS,
    DEFAULT_BOTTLE_ML,
    EDITABLE_FIELDS,
    MATURITY_SOURCES,
    MAX_ACQUISITION_NOTE,
    MAX_ACQUISITIONS,
    MAX_ARCHIVE,
    MAX_BOTTLE_ML,
    MAX_CONSUMPTION,
    MAX_CONSUMPTION_NOTE,
    MAX_LOCATION,
    MAX_NOTE,
    MAX_OPENED,
    MAX_OPENED_NOTE,
    MAX_QUANTITY,
    MAX_SOURCE,
    MAX_TAG,
    MAX_TAGS,
    MAX_TEXT,
    MAX_USER_ID,
    MAX_VALUE_CENTS,
    MAX_WINES,
    MAX_YEAR,
    MIN_AT_YEAR,
    MIN_BOTTLE_ML,
    MIN_YEAR,
    OPENED_FIELDS,
    ORIGIN_FIELDS,
    PRESERVATIONS,
    STORED_FIELDS,
    VINTAGE_KINDS,
    WINE_TYPES,
    AcquisitionEntry,
    ConsumptionEntry,
    OpenedRecord,
    Wine,
)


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


# True while a check runs under the loading rules. A context variable (not a
# parameter) so that every nested ``_text`` call sees it without each validator
# having to pass a flag along; ``_loading`` sets and resets it.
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


def check_unchanged[T](check: Callable[[Any], T], value: Any, stored: Any) -> T:
    """Check ``value``; one equal to the ``stored`` one follows the loading rules.

    A stored text from before F-134 does not block changing something else.
    The comparison is on the raw value: once the value differs at all, it is
    new input and gets the strict check.
    """
    return _loading(check)(value) if value == stored else check(value)


def _text(value: Any, name: str, limit: int, *, multiline: bool = False) -> str | None:
    """Trim optional text; empty becomes None.

    Order matters for the error key: the type, then the character check, then
    the length. The length counts the trimmed text, so padding never counts.
    """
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


def _reservation(
    reserved: Any, note: Any, quantity: int, stored_note: Any = None
) -> Wine:
    """Check the reserved bottles of a wine with ``quantity`` bottles (B.8.9).

    A note needs at least one reserved bottle and is dropped without. A note
    equal to ``stored_note`` follows the loading rules (F-134).
    """
    reserved = _int_in_range(reserved, 0, MAX_QUANTITY, "reserved")
    note = check_unchanged(
        lambda v: _text(v, "reserved_note", MAX_TEXT), note, stored_note
    )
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
    # ``_text`` only guards the characters here (a huge limit); the real limit
    # is checked below, after the whitespace is collapsed, so that "a   b"
    # counts as three characters, not five.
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

    The field checks run first, so a bad single value is reported by its own
    key. Only then come the rules that tie fields together; they are checked in
    a fixed order (vintage, window pair, window order, window source) because
    the first one that fails decides the error code the client sees.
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
    """Apply the defaults of B.8.1 to a new wine and validate it.

    Returns the checked fields and the quantity (at least 1). The defaults are
    filled before validation so that the cross-field rules see the final values.
    """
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
    """Check a stored timestamp: ISO 8601 with a zero UTC offset, kept as is.

    Stored times are returned unchanged (not normalized), so a round trip
    through an export is the identity.
    """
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
    """Validate a complete wine as found in storage or in an export.

    Runs under the loading rules (F-134). Unknown and missing fields are both
    errors: a stored record has exactly ``STORED_FIELDS``.
    """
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
    checked["counted_at"] = (
        None
        if data["counted_at"] is None
        # No label of its own: the panel names every label (F-163); it is a
        # server time like ``updated_at``.
        else _timestamp(data["counted_at"], "updated_at")
    )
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
    """Order a log by ``at``, oldest first; equal times keep their order.

    ``sorted`` is stable, and the times are compared as parsed datetimes, not
    as text, because stored timestamps may differ in their spelling.
    """
    return sorted(entries, key=_parsed_at)


def _insert_by_time(log: list[Any], entry: Any) -> list[Any]:
    """Append an entry to a log; a time before the last one finds its place.

    Returns the log to keep: the same list when the entry went to the end, a
    new sorted list otherwise. Callers must use the result.
    """
    log.append(entry)
    if len(log) > 1 and _parsed_at(log[-2]) > _parsed_at(log[-1]):
        return _sorted_by_time(log)
    return log


def _validate_consumption_list(
    items: Any, wine_ids: Collection[str]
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


def _validate_archive(items: Any, wine_ids: Collection[str]) -> dict[str, Wine]:
    """Validate the archive: empty wines whose IDs differ from the wines'."""
    if not isinstance(items, list):
        raise _invalid("archive_list_required", "Archive: list required.")
    if len(items) > MAX_ARCHIVE:
        raise _invalid(
            "archive_too_large",
            f"At most {MAX_ARCHIVE} archived wines are possible.",
            maximum=MAX_ARCHIVE,
        )
    archive = _validate_wine_list(items, label="Archived wine", taken=wine_ids)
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
    acquisitions: Any,
    opened: Any,
) -> tuple[
    list[ConsumptionEntry],
    dict[str, Wine],
    list[AcquisitionEntry],
    list[OpenedRecord],
]:
    """Validate both logs, the archive and the opened bottles of one document.

    The document has the current shape; older ones go through ``upgrade`` first.
    The archive is checked first because the logs may refer to archived wines
    (an archived wine has no stock but keeps its history, E-14). Opened bottles
    may only refer to the live catalog: an archived wine has no bottle to open.
    """
    archived = _validate_archive(archive, wines)
    wine_ids = {*wines, *archived}
    entries = _validate_consumption_list(consumption, wine_ids)
    received = _validate_acquisition_list(acquisitions, wine_ids)
    _check_archive_used(archived, entries, received)
    records = _validate_opened_list(opened, wines)
    return entries, archived, received, records


def _too_many_wines() -> InventoryError:
    return _invalid(
        "too_many_wines",
        f"At most {MAX_WINES} wine variants are possible.",
        maximum=MAX_WINES,
    )


def _validate_wine_list(
    items: Any,
    *,
    label: str = "Wine",
    taken: Collection[str] = (),
) -> dict[str, Wine]:
    """Validate stored wines of the current shape.

    ``taken`` holds IDs that must not occur again (the wines, for the archive).
    """
    if not isinstance(items, list):
        raise _invalid("list_required", "Wine list: list required.")
    if len(items) > MAX_WINES:
        raise _too_many_wines()
    wines: dict[str, Wine] = {}
    for position, item in enumerate(items, start=1):
        try:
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
    """Read a local day ``YYYY-MM-DD`` of a period; None leaves that end open.

    The day is a calendar date in the HA time zone, not a UTC instant; the
    caller turns it into bounds with the zone (B.8.8).
    """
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
    An open end becomes ``date.min`` or ``date.max``. Giving both a year and
    days is a conflict, not a silent choice.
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


def _validated_at(value: Any, now: str | None, name: str = "at") -> str:
    """Check a new time of an entry; return it as a UTC timestamp (B.8.8).

    A time without an offset is refused: it would be read in the server's zone
    and could land on another day. ``now`` is the upper bound; pass None to
    allow the future.
    """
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
        # Year 1 with a positive offset leaves the range; report it as too old.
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
    stored: Mapping[str, Any] | None = None,
) -> dict[str, Any]:
    """Check the origin of an addition and return it normalized (B.8.10).

    A missing type is *bought* when ``default_type`` is set; a missing ``at``
    is ``now``. A source or note equal to the one in ``stored`` follows the
    loading rules (F-134).
    """
    stored = stored or {}
    if source_type is None and default_type:
        source_type = ACQUISITION_TYPES[0]
    source_type = _acquisition_type(source_type)
    return {
        "source_type": source_type,
        "source": check_unchanged(_source, source, stored.get("source", ...)),
        "price_cents": _price(price_cents, source_type),
        "note": check_unchanged(_acquisition_note, note, stored.get("note", ...)),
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


def euros_to_cents(value: Any) -> int:
    """Read a price in euros, 0 to 100,000 with at most two decimals, as cents.

    Raises ``ValueError`` with the reason. The action turns it into a schema error.
    ``Decimal`` is used, not ``float``, so that 19.99 is exactly 1999 cents.
    """
    if isinstance(value, bool) or not isinstance(value, int | float | str):
        raise ValueError("expected a price in euros")
    try:
        euros = Decimal(str(value).strip())
        # Signalling NaN and huge exponents raise here, not at the parse.
        cents = euros * 100
        # A tiny value underflows to zero and would pass as a free bottle.
        if (
            not cents.is_finite()
            or cents != cents.to_integral_value()
            or (cents == 0 and euros != 0)
        ):
            raise ValueError("at most two decimals")
    except ArithmeticError as err:
        raise ValueError("expected a price in euros") from err
    if not 0 <= cents <= MAX_VALUE_CENTS:
        raise ValueError("price from 0 to 100000 euros")
    return int(cents)

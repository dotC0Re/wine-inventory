"""Domain logic of the wine stock, free of Home Assistant imports.

Everything here follows docs/spezifikation.md B.3, B.5 and B.8.1. Error
messages are German because the specification requires them to be.
"""

from __future__ import annotations

import json
import unicodedata
import uuid
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from datetime import datetime, timedelta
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

EXPORT_FORMAT_VERSION: Final = 1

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
)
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
    "added_at",
    "updated_at",
)

_LABELS: Final = {
    "name": "Name",
    "producer": "Erzeuger",
    "vintage": "Jahrgang",
    "vintage_kind": "Jahrgangsangabe",
    "wine_type": "Weinart",
    "bottle_size_ml": "Flaschengröße",
    "quantity": "Menge",
    "value_cents": "Richtwert",
    "drink_from": "Trinkfenster-Beginn",
    "drink_until": "Trinkfenster-Ende",
    "maturity_source": "Herkunft des Trinkfensters",
    "region": "Region",
    "grape": "Rebsorte",
    "note": "Notiz",
    "added_at": "Anlagezeitpunkt",
    "updated_at": "Änderungszeitpunkt",
    "revision": "Revision",
}

ANY_VINTAGE: Final = object()

Wine = dict[str, Any]


class InventoryError(Exception):
    """A rejected request.

    ``code`` is one of the error codes of B.8. ``key`` and ``placeholders``
    name a translation for callers that report errors in the user's language.
    """

    def __init__(
        self,
        code: str,
        message: str,
        *,
        key: str | None = None,
        placeholders: dict[str, str] | None = None,
    ) -> None:
        """Remember code, German message and optional translation key."""
        super().__init__(message)
        self.code = code
        self.message = message
        self.key = key or code
        self.placeholders = placeholders


def _invalid(message: str, **kwargs: Any) -> InventoryError:
    return InventoryError("invalid_input", message, **kwargs)


# --- Single values -----------------------------------------------------------


def _is_int(value: Any) -> bool:
    """Accept real integers only: no booleans, floats or numeric text."""
    return isinstance(value, int) and not isinstance(value, bool)


def _int_in_range(value: Any, low: int, high: int, name: str) -> int:
    if not _is_int(value) or not low <= value <= high:
        raise _invalid(
            f"{_LABELS[name]}: ganze Zahl von {low} bis {high} erforderlich."
        )
    return value


def _optional_int(value: Any, low: int, high: int, name: str) -> int | None:
    return None if value is None else _int_in_range(value, low, high, name)


def _text(value: Any, name: str, limit: int, *, multiline: bool = False) -> str | None:
    """Trim optional text; empty becomes None."""
    if value is None:
        return None
    if not isinstance(value, str):
        raise _invalid(f"{_LABELS[name]}: Text erforderlich.")
    if multiline:
        value = value.replace("\r\n", "\n")
    value = value.strip()
    allowed = "\n\t" if multiline else ""
    # Cs (lone surrogates) cannot be written to disk.
    if any(
        unicodedata.category(char) in ("Cc", "Cs") and char not in allowed
        for char in value
    ):
        raise _invalid(f"{_LABELS[name]}: Steuerzeichen sind nicht erlaubt.")
    if len(value) > limit:
        raise _invalid(f"{_LABELS[name]}: höchstens {limit} Zeichen.")
    return value or None


def _name(value: Any) -> str:
    text = _text(value, "name", MAX_TEXT)
    if text is None:
        raise _invalid("Name: Pflichtfeld.")
    return text


def _choice(value: Any, choices: tuple[str, ...], name: str) -> str:
    if not isinstance(value, str) or value not in choices:
        raise _invalid(f"{_LABELS[name]}: unbekannter Wert.")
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
}


def validate_quantity(value: Any, *, minimum: int = 0) -> int:
    """Check an absolute bottle count."""
    return _int_in_range(value, minimum, MAX_QUANTITY, "quantity")


def validate_delta(value: Any) -> int:
    """Check the change of a relative booking."""
    if not _is_int(value) or value == 0 or abs(value) > MAX_QUANTITY:
        raise _invalid(
            f"Buchung: ganze Zahl von -{MAX_QUANTITY} bis {MAX_QUANTITY}, "
            "ungleich 0, erforderlich.",
            key="invalid_delta",
        )
    return value


def validate_revision(value: Any) -> int:
    """Check a revision sent by a client."""
    if not _is_int(value) or value < 0:
        raise _invalid("Revision: ganze Zahl ab 0 erforderlich.")
    return value


def validate_fields(record: Mapping[str, Any]) -> Wine:
    """Validate and normalize a complete set of editable fields."""
    result = {name: _FIELD_VALIDATORS[name](record[name]) for name in EDITABLE_FIELDS}

    if (result["vintage"] is not None) != (result["vintage_kind"] == "known"):
        raise _invalid(
            "Jahrgang: genau dann angeben, wenn die Jahrgangsangabe „bekannt“ ist."
        )

    start, end = result["drink_from"], result["drink_until"]
    if (start is None) != (end is None):
        raise _invalid("Trinkfenster: Beginn und Ende nur gemeinsam angeben.")
    if start is not None and start > end:
        raise _invalid("Trinkfenster: Der Beginn liegt nach dem Ende.")
    if (start is None) != (result["maturity_source"] == "unknown"):
        raise _invalid(
            "Herkunft des Trinkfensters: „unbekannt“ genau dann, "
            "wenn kein Trinkfenster angegeben ist."
        )
    return result


def _require_known_keys(data: Any, allowed: tuple[str, ...], what: str) -> None:
    if not isinstance(data, Mapping):
        raise _invalid(f"{what}: Objekt erforderlich.")
    if set(data) - set(allowed):
        raise _invalid(f"{what}: unbekannte oder nicht erlaubte Felder.")


def new_wine_fields(payload: Any) -> tuple[Wine, int]:
    """Apply the defaults of B.8.1 to a new wine and validate it."""
    _require_known_keys(payload, (*EDITABLE_FIELDS, "quantity"), "Wein")
    if "name" not in payload:
        raise _invalid("Name: Pflichtfeld.")
    if "quantity" not in payload:
        raise _invalid("Menge: Pflichtfeld.")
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
    raise _invalid(f"{_LABELS[name]}: Zeitstempel in UTC (ISO 8601) erforderlich.")


def _wine_id(value: Any) -> str:
    if isinstance(value, str):
        try:
            parsed = uuid.UUID(value)
        except ValueError:
            pass
        else:
            if parsed.version == 4 and str(parsed) == value:
                return value
    raise _invalid("ID: UUID Version 4 erforderlich.")


def validate_stored_wine(data: Any) -> Wine:
    """Validate a complete wine as found in storage or in an export."""
    _require_known_keys(data, STORED_FIELDS, "Wein")
    if set(STORED_FIELDS) - set(data):
        raise _invalid("Wein: Es fehlen Felder.")
    checked = validate_fields(data)
    checked["id"] = _wine_id(data["id"])
    checked["quantity"] = validate_quantity(data["quantity"])
    checked["added_at"] = _timestamp(data["added_at"], "added_at")
    checked["updated_at"] = _timestamp(data["updated_at"], "updated_at")
    return {name: checked[name] for name in STORED_FIELDS}


def _validate_wine_list(items: Any) -> dict[str, Wine]:
    if not isinstance(items, list):
        raise _invalid("Weinliste: Liste erforderlich.")
    if len(items) > MAX_WINES:
        raise _invalid(f"Höchstens {MAX_WINES} Weinvarianten sind möglich.")
    wines: dict[str, Wine] = {}
    for position, item in enumerate(items, start=1):
        try:
            wine = validate_stored_wine(item)
        except InventoryError as err:
            raise _invalid(f"Wein {position}: {err.message}") from err
        if wine["id"] in wines:
            raise _invalid(f"Wein {position}: Die ID kommt mehrfach vor.")
        wines[wine["id"]] = wine
    return wines


# --- Rules -------------------------------------------------------------------


def normalize_text(value: str | None) -> str:
    """Normalize a name or producer for comparison (B.5.2)."""
    folded = unicodedata.normalize("NFC", value or "").casefold()
    return " ".join(unicodedata.normalize("NFC", folded).split())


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
    """Count bottles and add up the known values; wines need a ``status``."""
    summary = {
        "bottles": 0,
        "priority_bottles": 0,
        "value_cents": 0,
        "unvalued_bottles": 0,
        "active_wines": 0,
    }
    for wine in wines:
        quantity = wine["quantity"]
        summary["bottles"] += quantity
        if quantity > 0:
            summary["active_wines"] += 1
        if wine["status"] in PRIORITY_STATUSES:
            summary["priority_bottles"] += quantity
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

    def copy(self) -> Inventory:
        """Return an independent copy to apply a change to."""
        return Inventory(
            self.revision, {key: dict(wine) for key, wine in self.wines.items()}
        )

    def as_dict(self) -> dict[str, Any]:
        """Return the object to store."""
        return {
            "revision": self.revision,
            "wines": [dict(wine) for wine in self.wines.values()],
        }

    @classmethod
    def from_dict(cls, data: Any) -> Inventory:
        """Read a stored object, rejecting anything that is not fully valid."""
        _require_known_keys(data, ("revision", "wines"), "Speicherstand")
        if set(data) != {"revision", "wines"}:
            raise _invalid("Speicherstand: Es fehlen Angaben.")
        return cls(
            validate_revision(data["revision"]), _validate_wine_list(data["wines"])
        )

    def check_revision(self, revision: Any) -> None:
        """Reject a change that is based on outdated data."""
        if validate_revision(revision) != self.revision:
            raise InventoryError(
                "conflict",
                "Der Bestand wurde inzwischen geändert. "
                "Bitte prüfen und erneut bestätigen.",
            )

    def get(self, wine_id: Any) -> Wine:
        """Return a wine by ID."""
        if not isinstance(wine_id, str):
            raise _invalid("Wein-ID: Text erforderlich.")
        if (wine := self.wines.get(wine_id)) is None:
            raise InventoryError(
                "not_found", "Der Wein wurde nicht gefunden.", key="wine_not_found"
            )
        return wine

    def _check_duplicate(self, candidate: Wine, own_id: str | None) -> None:
        key = duplicate_key(candidate)
        if any(
            wine_id != own_id and duplicate_key(wine) == key
            for wine_id, wine in self.wines.items()
        ):
            raise InventoryError(
                "duplicate", "Diese Weinvariante ist bereits vorhanden."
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
            raise _invalid(f"Höchstens {MAX_WINES} Weinvarianten sind möglich.")
        if not confirm_duplicate:
            self._check_duplicate(fields, None)
        record = {
            **fields,
            "id": wine_id,
            "quantity": quantity,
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
        """Change master data; the quantity is never touched."""
        wine = self.get(wine_id)
        _require_known_keys(changes, EDITABLE_FIELDS, "Änderung")
        fields = validate_fields({**wine, **changes})
        identity_changed = duplicate_key(fields) != duplicate_key(wine)
        if identity_changed and not confirm_duplicate:
            self._check_duplicate(fields, wine_id)
        wine.update(fields, updated_at=now)
        return wine

    def adjust(self, wine_id: Any, delta: Any, *, now: str) -> tuple[int, int]:
        """Add or remove bottles; return the old and the new quantity."""
        delta = validate_delta(delta)
        wine = self.get(wine_id)
        previous = wine["quantity"]
        quantity = previous + delta
        if quantity < 0:
            raise _invalid(
                f"Nicht genug Flaschen: Der Bestand ist {previous}.",
                key="quantity_below_zero",
                placeholders={"quantity": str(previous)},
            )
        if quantity > MAX_QUANTITY:
            raise _invalid(
                f"Höchstens {MAX_QUANTITY} Flaschen je Wein sind möglich.",
                key="quantity_above_maximum",
                placeholders={"maximum": str(MAX_QUANTITY)},
            )
        wine.update(quantity=quantity, updated_at=now)
        return previous, quantity

    def set_quantity(self, wine_id: Any, quantity: Any, *, now: str) -> tuple[int, int]:
        """Set the quantity to a counted value; return old and new."""
        quantity = validate_quantity(quantity)
        wine = self.get(wine_id)
        previous = wine["quantity"]
        wine.update(quantity=quantity, updated_at=now)
        return previous, quantity

    def delete(self, wine_id: Any) -> None:
        """Remove a wine that has no bottles left."""
        if self.get(wine_id)["quantity"] > 0:
            raise _invalid("Löschen ist nur bei Menge 0 möglich.")
        del self.wines[wine_id]

    def find_by_name(self, name: Any, vintage: Any = ANY_VINTAGE) -> str:
        """Return the ID of the only variant with this name (and vintage)."""
        if not isinstance(name, str) or not (wanted := normalize_text(name)):
            raise _invalid("Name: Text erforderlich.", key="invalid_target")
        matches = [
            wine_id
            for wine_id, wine in self.wines.items()
            if normalize_text(wine["name"]) == wanted
            and (vintage is ANY_VINTAGE or wine["vintage"] == vintage)
        ]
        if not matches:
            raise InventoryError(
                "not_found",
                "Kein Wein mit diesem Namen und Jahrgang gefunden.",
                key="name_not_found",
                placeholders={"name": name},
            )
        if len(matches) > 1:
            raise _invalid(
                f"{len(matches)} Varianten passen. Bitte die Wein-ID verwenden "
                "oder den Jahrgang angeben.",
                key="name_ambiguous",
                placeholders={"name": name, "count": str(len(matches))},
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


# --- Export and restore ------------------------------------------------------


def export_json(inventory: Inventory) -> str:
    """Return the stock in export format 1."""
    return json.dumps(
        {
            "format_version": EXPORT_FORMAT_VERSION,
            "wines": list(inventory.wines.values()),
        },
        ensure_ascii=False,
        indent=2,
    )


def _reject_constant(value: str) -> None:
    raise ValueError(f"{value} is not valid JSON")


def parse_export(text: Any) -> dict[str, Wine]:
    """Validate a whole export document and return its wines by ID."""
    if not isinstance(text, str):
        raise _invalid("Sicherung: JSON-Text erforderlich.")
    try:
        document = json.loads(text, parse_constant=_reject_constant)
    except (ValueError, RecursionError) as err:
        raise _invalid("Sicherung: kein gültiges JSON.") from err
    if not isinstance(document, dict) or set(document) != {"format_version", "wines"}:
        raise _invalid("Sicherung: unbekanntes Format.")
    version = document["format_version"]
    if not _is_int(version) or version != EXPORT_FORMAT_VERSION:
        raise _invalid("Sicherung: Diese Formatversion wird nicht unterstützt.")
    return _validate_wine_list(document["wines"])


# --- Undo --------------------------------------------------------------------


@dataclass(frozen=True)
class UndoEntry:
    """The last quantity booking of one user."""

    wine_id: str
    previous_quantity: int
    revision: int


class UndoBook:
    """Remember each user's last quantity booking, in memory only (B.5.5)."""

    def __init__(self) -> None:
        """Start without any entries."""
        self._entries: dict[str, UndoEntry] = {}

    def record(self, user_id: str, entry: UndoEntry) -> None:
        """Replace the user's entry with a newer booking."""
        self._entries[user_id] = entry

    def lookup(
        self, user_id: str, sent_revision: Any, current_revision: int
    ) -> UndoEntry:
        """Return the entry if nothing has changed since that booking."""
        sent_revision = validate_revision(sent_revision)
        entry = self._entries.get(user_id)
        if entry is None or not entry.revision == sent_revision == current_revision:
            raise InventoryError(
                "undo_unavailable", "Rückgängig ist nicht mehr möglich."
            )
        return entry

    def discard(self, user_id: str) -> None:
        """Forget the user's entry, for example after it has been undone."""
        self._entries.pop(user_id, None)

    def clear(self) -> None:
        """Forget all entries."""
        self._entries.clear()

"""Domain logic of the wine stock, free of Home Assistant imports.

Everything here follows docs/specification.md B.3, B.5 and B.8.1. Error
messages are English. Every error also carries a stable translation key and
placeholders, so that the panel and Home Assistant can show it in the
language of the user.
"""

from __future__ import annotations

import unicodedata
import uuid
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, tzinfo
from typing import Any, Final

from .errors import _LABELS, _SUBJECTS, InventoryError, _field_invalid, _invalid
from .model import (
    ACQUISITION_FIELDS,
    ACQUISITION_TYPES,
    ACQUISITION_WARN,
    ANY_LOCATION,
    ANY_VINTAGE,
    CONSUMPTION_FIELDS,
    CONSUMPTION_REASONS,
    CONSUMPTION_WARN,
    DEFAULT_BOTTLE_ML,
    DEFAULT_HISTORY_LIMIT,
    EDITABLE_FIELDS,
    EXPORT_FORMAT_VERSION,
    FORMAT_1_FIELDS,
    FORMAT_4_ENTRY_FIELDS,
    FORMAT_4_FIELDS,
    FORMAT_6_FIELDS,
    HISTORY_DIRECTIONS,
    HISTORY_WINE_FIELDS,
    IMPORT_FIELDS,
    KEEP,
    MATURITY_SOURCES,
    MAX_ACQUISITION_NOTE,
    MAX_ACQUISITIONS,
    MAX_BOTTLE_ML,
    MAX_CONSUMPTION,
    MAX_CONSUMPTION_NOTE,
    MAX_HISTORY_LIMIT,
    MAX_IMPORT_ITEMS,
    MAX_LOCATION,
    MAX_NOTE,
    MAX_OPENED,
    MAX_OPENED_NOTE,
    MAX_QUANTITY,
    MAX_RESTORE_BYTES,
    MAX_SOURCE,
    MAX_SOURCES_LISTED,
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
    OPEN_KEEPING_DAYS,
    OPEN_STATES,
    OPENED_FIELDS,
    ORIGIN_FIELDS,
    PRESERVATIONS,
    PRIORITY_STATUSES,
    RESERVATION_FIELDS,
    RESTORE_CHUNK,
    RUNWAY_DAYS,
    SAVE_FIELDS,
    STATS_TOP,
    STATUSES,
    STORED_FIELDS,
    VINTAGE_KINDS,
    WINE_TYPES,
    AcquisitionEntry,
    ConsumptionEntry,
    OpenedRecord,
    Wine,
)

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

    def history(self, tz: tzinfo, **filters: Any) -> dict[str, Any]:
        """Return the history view of a log, newest first (B.8.8, B.8.10)."""
        return history_view(self, tz, **filters)

    def history_stats(self, tz: tzinfo, now: datetime, **period: Any) -> dict[str, Any]:
        """Return the statistics of a period, or of everything (B.8.9)."""
        return history_stats(self, tz, now, **period)

    def history_csv(
        self, tz: tzinfo, language: str, today: date, **filters: Any
    ) -> dict[str, str]:
        """Return the filtered history as a CSV file (B.8.8, B.8.10)."""
        return history_csv(self, tz, language, today, **filters)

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


from .backup import _reject_constant, export_json, parse_export, unpack_export
from .history import (
    CSV_TEXTS,
    _acquisition_months,
    _acquisition_totals,
    _count_name,
    _csv_text,
    _direction,
    _months,
    _rounded_div,
    _top_names,
    _totals,
    _users,
    _wrong_direction,
    history_csv,
    history_stats,
    history_view,
)
from .undo import ImportUndoEntry, UndoBook, UndoEntry, apply_undo
from .validation import (
    _FIELD_VALIDATORS,
    _LOADING,
    JOINERS,
    _acquisition_note,
    _acquisition_type,
    _boolean,
    _check_archive_used,
    _choice,
    _consumption_note,
    _consumption_reason,
    _day,
    _insert_by_time,
    _int_in_range,
    _is_int,
    _loading,
    _name,
    _older_wine,
    _opened_note,
    _optional_int,
    _origin,
    _origin_values,
    _parsed_at,
    _period,
    _period_invalid,
    _preservation,
    _price,
    _rating,
    _reservation,
    _set_stock,
    _sorted_by_time,
    _source,
    _tags,
    _text,
    _timestamp,
    _too_many_wines,
    _user_id,
    _validate_acquisition_list,
    _validate_archive,
    _validate_consumption_list,
    _validate_opened_list,
    _validate_wine_list,
    _validated_at,
    _wine_id,
    fill_entry_values,
    new_wine_fields,
    require_known_keys,
    validate_acquisition_entry,
    validate_consumption_entry,
    validate_delta,
    validate_field,
    validate_fields,
    validate_log,
    validate_opened_record,
    validate_quantity,
    validate_revision,
    validate_source,
    validate_stored_wine,
    validate_tag,
)

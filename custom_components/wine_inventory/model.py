"""Limits, enums, field lists and type aliases of the stock (B.3, B.8).

Only data lives here, no logic and no imports from the package, so that every
module may import it. Some limits, enums and the keeping table are mirrored in
the frontend; ``tests/test_frontend_parity.py`` fails when the two drift apart,
so change both together. Changing a stored field list also needs a step in ``upgrade``.
"""

from __future__ import annotations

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
# Every archived wine has an entry in one of the two logs (B.8.8), so the
# archive is bounded by what the logs can hold, and a write cannot exceed it.
MAX_ARCHIVE: Final = MAX_CONSUMPTION + MAX_ACQUISITIONS
MAX_SOURCE: Final = 100
MAX_ACQUISITION_NOTE: Final = 500
MAX_SOURCES_LISTED: Final = 20
MIN_AT_YEAR: Final = 1900
MAX_HISTORY_LIMIT: Final = 500
DEFAULT_HISTORY_LIMIT: Final = 100
# Length of the top lists of the statistics and the days of the runway (B.8.9).
STATS_TOP: Final = 5
RUNWAY_DAYS: Final = 365

# Storage minor version and export format are one ladder (B.8.12). Export writes
# the newest format, restore and the storage migration read every format from
# the oldest one on. Format 7 is the baseline: older documents are refused, the
# data of a production stock was already at 7. Until 1.0.0 every schema change
# adds a step to ``upgrade`` and raises the newest version. From 1.0.0 on the
# schema is stable and the steps are kept for good.
OLDEST_FORMAT_VERSION: Final = 7
EXPORT_FORMAT_VERSION: Final = 8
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

# What shall we open? (B.8.14): the count of suggestions, the excluded wines and
# the days in which a drunk bottle counts as recent.
SUGGEST_DEFAULT_COUNT: Final = 3
SUGGEST_MAX_COUNT: Final = 5
SUGGEST_MAX_EXCLUDE: Final = 50
SUGGEST_RECENT_DAYS: Final = 30
SUGGEST_RECENT_GRAPE_DAYS: Final = 7
# Reserve this many free bottles before "bottles" is named as a reason.
SUGGEST_MANY_BOTTLES: Final = 3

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
    "counted_at",
)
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

# "Not given" for the narrowing of a lookup by name (B.8.5). ``None`` cannot
# serve: a wine without vintage or without place is something one can look
# for. Compare with ``is``.
ANY_VINTAGE: Final = object()
ANY_LOCATION: Final = object()

Wine = dict[str, Any]
ConsumptionEntry = dict[str, Any]
AcquisitionEntry = dict[str, Any]
OpenedRecord = dict[str, Any]
# Marks an optional value that was not sent, as opposed to ``None`` (clear).
# Compare with ``is``; it never reaches storage or the wire.
KEEP: Final = object()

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

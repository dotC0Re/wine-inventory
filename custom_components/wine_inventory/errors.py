"""The error of a rejected request and the texts that name its subject.

Every refusal of the domain is an ``InventoryError``. Its ``code`` is the
coarse category of the contract (B.8) that clients branch on; its ``key``
and placeholders select the translated text. The two are independent: many
keys share one code. This module imports nothing from the package, so every
other module can use it without a cycle.
"""

from __future__ import annotations

from typing import Any, Final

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
    "counted_at": "Counted at",
    "expected": "Expected quantity",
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
    """Build an ``invalid_input`` error; ``key`` also names its translation."""
    return InventoryError(
        "invalid_input", message, key=key, placeholders=placeholders or None
    )


def _field_invalid(
    key: str, message: str, name: str, **placeholders: Any
) -> InventoryError:
    """Reject a value of the field ``name``; ``message`` follows its label."""
    return _invalid(key, f"{_LABELS[name]}: {message}", field=name, **placeholders)


# What an object is called in the message of ``object_required`` and
# ``unknown_fields``; the placeholder carries the key, not the text.
_SUBJECTS: Final = {
    "wine": "Wine",
    "change": "Change",
    "stored_state": "Stored state",
    "consumption": "Consumption entry",
    "acquisition": "Acquisition entry",
    "origin": "Origin",
    "opened": "Opened bottle",
}

"""The undo of the last quantity booking per user (B.5.5)."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass, replace
from typing import TYPE_CHECKING, Any

from .errors import InventoryError
from .model import KEEP, Wine
from .validation import validate_revision

if TYPE_CHECKING:
    from .inventory import Inventory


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
    # The time of the last count before a count, brought back with its undo
    # (B.8.14). ``None`` is a value (never counted), so ``KEEP`` means "no count".
    counted_at: Any = KEEP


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
    """Remember each user's last quantity booking, in memory only (B.5.5).

    One entry per user, so a second booking replaces the first. Nothing is
    stored: a restart, a restore and a reload of the config entry end every
    undo. The book decides *whether* an undo is allowed; ``apply_undo`` does
    the work on a draft, and the caller commits it under the inventory lock.
    """

    def __init__(self) -> None:
        """Start without any entries."""
        self._entries: dict[str, UndoEntry | ImportUndoEntry] = {}

    def record(self, user_id: str, entry: UndoEntry | ImportUndoEntry) -> None:
        """Replace the user's entry with a newer booking."""
        self._entries[user_id] = entry

    def lookup(
        self, user_id: str, sent_revision: Any, current_revision: int
    ) -> UndoEntry | ImportUndoEntry:
        """Return the entry if nothing has changed since that booking.

        Three revisions must be equal: the entry's, the one the client sent and
        the current one. Any other change in between (by anyone) makes an undo
        unsafe, because it would overwrite that change. Raises
        ``undo_unavailable`` for a missing entry and for any mismatch alike,
        so the client cannot tell the two apart; ``invalid_revision`` for a
        malformed revision.
        """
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
        Editing the note or time of a log entry changes the revision but not the
        stock, so the undo of the booking that wrote it stays valid.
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

    The stock goes back first, then the log entries the booking wrote are
    removed and the value and reservation it changed are restored, so that the
    draft ends in the state from before the booking. The removals ignore an
    entry that is already gone. ``end_for_entry`` still forgets the undo when
    its entry was deleted or finished on purpose, so the stock is not rolled
    back for a booking whose record the user has since ended.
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
    if entry.counted_at is not KEEP:
        draft.restore_counted(entry.wine_id, entry.counted_at)
    return {"wine_id": entry.wine_id, "quantity": quantity}

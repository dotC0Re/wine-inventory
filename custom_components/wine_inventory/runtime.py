"""The loaded stock and the one path that changes it.

``WineInventory`` is the facade between Home Assistant and the domain: reading
is direct; every change runs alone under one lock (check, apply to a copy, raise
the revision, save, keep the copy, notify).

This module owns the concurrency rules (B.4): the lock, the revision, the
shielded save, the undo book and the repair issues. It holds no domain rule;
those live in ``inventory`` and ``validation``. It does not know the WebSocket
or the action layer either: ``websocket_api`` and ``services`` call into it.
"""

from __future__ import annotations

import asyncio
import contextlib
import logging
import time
import uuid
from collections import deque
from collections.abc import Awaitable, Callable
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.util import dt as dt_util

from .backup import export_json, parse_export, unpack_export
from .const import (
    DOMAIN,
    ISSUE_ACQUISITION_LOG_NEARLY_FULL,
    ISSUE_LOG_NEARLY_FULL,
    SIGNAL_CHANGED,
)
from .drinking import drinking_events, drinking_overview
from .errors import InventoryError
from .identity import rank_candidates
from .inventory import Inventory
from .knowledge import Knowledge
from .model import (
    ACQUISITION_WARN,
    ANY_LOCATION,
    ANY_VINTAGE,
    CONSUMPTION_WARN,
    KEEP,
    MAX_ACQUISITIONS,
    MAX_CONSUMPTION,
)
from .storage import InventoryStorage, StorageUnreadableError
from .undo import ImportUndoEntry, UndoBook, UndoEntry, apply_undo

_LOGGER = logging.getLogger(__name__)

type WineInventoryConfigEntry = ConfigEntry[WineInventory]


def _now() -> str:
    return dt_util.utcnow().isoformat()


def _local_year() -> int:
    return dt_util.now().year


class WineInventory:
    """The loaded stock.

    Reading is direct. Every change runs alone under one lock: check, apply to
    a copy, raise the revision, save, keep the copy, notify.
    """

    def __init__(
        self,
        hass: HomeAssistant,
        storage: InventoryStorage,
        stock: Inventory,
        knowledge: Knowledge | None = None,
    ) -> None:
        """Take over a stock that has been loaded or created."""
        self.knowledge = knowledge or Knowledge()
        self._hass = hass
        self._storage = storage
        self._stock = stock
        # The aggregates of the sensors, valid for one stock, revision, local
        # day and time zone (N-4).
        self._aggregates: dict[str, Any] = {}
        self._aggregates_for: tuple[Any, ...] | None = None
        # Serializes every change (B.4). Reads never take it: they see either
        # the old or the new ``_stock``, never a half-applied change.
        self._lock = asyncio.Lock()
        # Held in memory only; a restart or a reload of the entry drops it (B.5.5).
        self._undo = UndoBook()
        self._closed = False
        # For the diagnostics download (B.8.13): error codes, never messages.
        self.error_codes: deque[str] = deque(maxlen=10)
        self.error_total = 0
        self.save_ms: deque[float] = deque(maxlen=20)
        self.setup_ms: dict[str, float] = {}
        self.sync_log_issue()

    @property
    def hass(self) -> HomeAssistant:
        """Return Home Assistant, for the AI capture (B.8.3)."""
        return self._hass

    # Reading

    def match_wine(self, wine: dict[str, Any]) -> tuple[str, str] | tuple[None, None]:
        """Return the existing wine a recognized wine most likely is, and how."""
        return self._stock.match_wine(wine)

    def candidates(self, wine: dict[str, Any]) -> list[dict[str, Any]]:
        """Return the catalog wines a photographed wine may be (B.8.14)."""
        return rank_candidates(self._stock.wines, wine)

    def view(self) -> dict[str, Any]:
        """Return the result of the ``list`` command."""
        return self._stock.view(
            _local_year(), dt_util.now().date(), dt_util.get_default_time_zone()
        )

    def suggest(self, *, details: bool = False, **fields: Any) -> dict[str, Any]:
        """Return the wines to open now (B.8.14); nothing is stored."""
        return self._stock.suggest(
            _local_year(),
            dt_util.now().date(),
            dt_util.get_default_time_zone(),
            details=details,
            **fields,
        )

    def _aggregate[T](self, name: str, compute: Callable[[], T]) -> T:
        """Return a whole-log aggregate, computed once per stock and day (N-4).

        Every sensor of one state write shares the result. It is dropped when
        the stock is replaced (every change, a restore, a reload), when the
        revision changes, and at the turn of the local day or time zone. The
        result is shared: callers must not change it.
        """
        now = dt_util.now()
        key = (self._stock, self._stock.revision, now.date(), now.tzinfo)
        if (
            self._aggregates_for is None
            or self._aggregates_for[0] is not self._stock
            or self._aggregates_for[1:] != key[1:]
        ):
            self._aggregates = {}
            self._aggregates_for = key
        if name not in self._aggregates:
            self._aggregates[name] = compute()
        return self._aggregates[name]

    def summary(self) -> dict[str, int]:
        """Return the totals for the current local year."""
        return self._aggregate("summary", lambda: self._stock.summary(_local_year()))

    def drinking_overview(self) -> dict[str, Any]:
        """Return the counts per drinking status for the sensors (B.8.11)."""
        return self._aggregate(
            "drinking",
            lambda: drinking_overview(self._stock.wines.values(), _local_year()),
        )

    def drinking_events(self) -> list[dict[str, Any]]:
        """Return the status changes of the drinking windows (B.8.11)."""
        return drinking_events(self._stock.wines.values(), self._hass.config.language)

    def open_overview(self) -> dict[str, Any]:
        """Return the opened bottles and those past their time for the sensors."""
        return self._aggregate(
            "open",
            lambda: self._stock.open_overview(
                dt_util.now().date(), dt_util.get_default_time_zone()
            ),
        )

    def export(self) -> dict[str, str]:
        """Return the stock in export format 7 and a file name for it."""
        return {
            "json": export_json(self._stock),
            "filename": f"wine-inventory-{dt_util.now().date().isoformat()}.json",
        }

    # Changing

    async def _async_run_locked[T](self, change: Callable[[], Awaitable[T]]) -> T:
        """Run one change at a time and always to its end.

        A caller that is cancelled, for example by a stopped script, must not
        interrupt the step between saving and keeping the saved state.

        The change runs as its own task and the caller only awaits it through
        ``asyncio.shield``. Cancelling the caller then leaves the task running,
        so the lock is released only after the commit has finished: without
        this, a cancel between ``async_save`` and ``self._stock = draft`` would
        leave the disk ahead of the memory.
        """

        async def locked() -> T:
            async with self._lock:
                # ``async_close`` takes the lock too, so once it has run, a
                # change that was waiting behind it ends up here.
                if self._closed:
                    raise InventoryError(
                        "not_found",
                        "Wine Inventory is not loaded.",
                        key="not_loaded",
                    )
                try:
                    return await change()
                except Exception as err:
                    self.record_error(err)
                    raise

        return await asyncio.shield(self._hass.async_create_task(locked()))

    async def _async_change(
        self,
        revision: Any,
        apply: Callable[[Inventory], dict[str, Any] | None],
        *,
        after: Callable[[int, int], None] | None = None,
    ) -> dict[str, Any]:
        """Run one revision-checked change: check, copy, apply, save, keep.

        ``apply`` changes the copy and returns the fields to add to the answer.
        ``after`` runs under the lock once the change is kept, with the revision
        before and after it.

        The revision check comes first, inside the lock: it compares with the
        stock as it is when this change gets its turn, not as it was when the
        request arrived (B.4). A failure in ``apply`` leaves ``self._stock``
        untouched, because only the copy was changed.
        """

        async def change() -> dict[str, Any]:
            self._stock.check_revision(revision)
            current = self._stock.revision
            draft = self._stock.copy()
            extra = apply(draft) or {}
            new_revision = await self._async_commit(draft)
            if after is not None:
                after(current, new_revision)
            return {"revision": new_revision, **extra}

        return await self._async_run_locked(change)

    def record_error(self, err: Exception) -> None:
        """Remember the code of a failed command, never its message.

        An error is counted once, however many places see it: the exception
        object carries a mark.
        """
        if getattr(err, "wine_inventory_recorded", False):
            return
        with contextlib.suppress(AttributeError):
            err.wine_inventory_recorded = True  # type: ignore[attr-defined]
        self.error_total += 1
        code = err.code if isinstance(err, InventoryError) else type(err).__name__
        self.error_codes.append(code)

    def diagnostics(self) -> dict[str, Any]:
        """Return counts, error codes and timings, nothing else (B.8.13)."""
        return {
            "counts": self._stock.diagnostic_counts(),
            "revision": self._stock.revision,
            "error_codes": list(self.error_codes),
            "error_total": self.error_total,
            "save_ms": list(self.save_ms),
            "setup_ms": dict(self.setup_ms),
        }

    async def _async_commit(self, draft: Inventory) -> int:
        """Save a changed copy and make it the current stock.

        Must be called with the lock held. The draft becomes ``self._stock``
        only after the write succeeded, so memory never runs ahead of the disk.
        Raises the ``storage_error`` of the storage layer if the write failed.
        """
        draft.revision += 1
        started = time.perf_counter()
        try:
            await self._storage.async_save(draft)
        except InventoryError:
            # The write may or may not have reached the disk: take over what
            # is stored, so that memory and disk agree again (B.4).
            await self._async_reload()
            raise
        self.save_ms.append((time.perf_counter() - started) * 1000)
        self._stock = draft
        self.sync_log_issue()
        self._notify()
        return draft.revision

    @callback
    def sync_log_issue(self) -> None:
        """Warn while the consumption or the acquisition log is nearly full."""
        for issue, size, warn, maximum in (
            (
                ISSUE_LOG_NEARLY_FULL,
                len(self._stock.consumption),
                CONSUMPTION_WARN,
                MAX_CONSUMPTION,
            ),
            (
                ISSUE_ACQUISITION_LOG_NEARLY_FULL,
                len(self._stock.acquisitions),
                ACQUISITION_WARN,
                MAX_ACQUISITIONS,
            ),
        ):
            if size >= warn:
                ir.async_create_issue(
                    self._hass,
                    DOMAIN,
                    issue,
                    is_fixable=False,
                    severity=ir.IssueSeverity.WARNING,
                    translation_key=issue,
                    translation_placeholders={
                        "count": str(size),
                        "maximum": str(maximum),
                    },
                )
            else:
                ir.async_delete_issue(self._hass, DOMAIN, issue)

    async def _async_reload(self) -> None:
        """Return to what is stored after a failed write.

        Never raises: if the stored state cannot be read, the last state in
        memory stays, so that the integration keeps answering.
        """
        try:
            stored = await self._storage.async_load()
        except StorageUnreadableError as err:
            _LOGGER.error("Cannot reload the stock, keeping the last state: %s", err)
            return
        if stored is None:
            _LOGGER.error("Stored stock is gone, keeping the last state")
        elif stored != self._stock:
            # The write did land after all (or the stock differs otherwise):
            # clients must learn the revision that is really stored.
            self._stock = stored
            self.sync_log_issue()
            self._notify()

    @callback
    def _notify(self) -> None:
        async_dispatcher_send(self._hass, SIGNAL_CHANGED, self._stock.revision)

    async def async_create(
        self,
        wine: Any,
        *,
        confirm_duplicate: bool = False,
        origin: Any = None,
        booked_by: str | None = None,
    ) -> dict[str, Any]:
        """Add a new wine variant; its bottles are an acquisition (B.8.10).

        Needs no revision: a new wine cannot overwrite anything. It cannot be
        undone (B.5.5).
        """

        async def change() -> dict[str, Any]:
            draft = self._stock.copy()
            wine_id = str(uuid.uuid4())
            acquisition_id = str(uuid.uuid4())
            draft.create(
                wine,
                wine_id=wine_id,
                now=_now(),
                confirm_duplicate=confirm_duplicate,
                origin=origin,
                acquisition_id=acquisition_id,
                booked_by=booked_by,
            )
            return {
                "revision": await self._async_commit(draft),
                "wine_id": wine_id,
                "acquisition_id": acquisition_id,
            }

        return await self._async_run_locked(change)

    async def async_save(
        self,
        revision: Any,
        wine_id: Any,
        fields: Any,
        *,
        confirm_duplicate: bool = False,
    ) -> dict[str, Any]:
        """Change master data."""

        def apply(draft: Inventory) -> None:
            draft.save(wine_id, fields, now=_now(), confirm_duplicate=confirm_duplicate)

        return await self._async_change(revision, apply)

    async def async_adjust(
        self,
        delta: Any,
        *,
        wine_id: Any = None,
        name: str | None = None,
        vintage: Any = ANY_VINTAGE,
        location: Any = ANY_LOCATION,
        reason: Any = None,
        note: Any = None,
        user_id: str | None = None,
        booked_by: str | None = None,
        source_type: Any = None,
        source: Any = None,
        price_cents: Any = None,
        origin_note: Any = None,
        at: Any = None,
    ) -> dict[str, Any]:
        """Add or remove bottles; no revision check (B.4).

        The wine is given by ID or by name, optionally narrowed by vintage and
        storage place (B.8.5). A booking with a ``user_id`` can be
        undone by that user. A withdrawal is logged with ``reason`` and
        ``note`` (B.8.7) and the user ``booked_by`` (B.8.9) and answers with the
        ID of its entry. An addition is logged with the origin given by
        ``source_type``, ``source``, ``price_cents``, ``origin_note`` and ``at``
        (B.8.10); a field that is ``None`` was not given.

        ``user_id`` and ``booked_by`` differ on purpose: ``user_id`` decides
        whether an undo entry is kept, ``booked_by`` is only the name written
        into the log. The actions pass ``booked_by`` alone, so they leave no
        undo (F-04).
        """
        given = {
            "source_type": source_type,
            "source": source,
            "price_cents": price_cents,
            "note": origin_note,
            "at": at,
        }
        origin = {name: value for name, value in given.items() if value is not None}

        async def change() -> dict[str, Any]:
            # The name is resolved inside the lock, against the current stock.
            target = (
                wine_id
                if name is None
                else self._stock.find_by_name(name, vintage=vintage, location=location)
            )
            draft = self._stock.copy()
            entry_id = str(uuid.uuid4())
            previous, quantity = draft.adjust(
                target,
                delta,
                now=_now(),
                reason=reason,
                note=note,
                entry_id=entry_id,
                booked_by=booked_by,
                origin=origin,
            )
            added = quantity > previous
            return await self._async_commit_booking(
                draft,
                target,
                previous,
                quantity,
                user_id,
                consumption_id=None if added else entry_id,
                acquisition_id=entry_id if added else None,
            )

        return await self._async_run_locked(change)

    async def async_set_quantity(
        self, revision: Any, wine_id: Any, quantity: Any, *, user_id: str
    ) -> dict[str, Any]:
        """Set the quantity to a counted value."""

        async def change() -> dict[str, Any]:
            self._stock.check_revision(revision)
            draft = self._stock.copy()
            previous, new = draft.set_quantity(wine_id, quantity, now=_now())
            return await self._async_commit_booking(
                draft, wine_id, previous, new, user_id
            )

        return await self._async_run_locked(change)

    async def async_count(
        self, wine_id: Any, quantity: Any, expected: Any, *, user_id: str
    ) -> dict[str, Any]:
        """Record a stocktake of one wine; no revision check (B.8.14).

        The stock must still be ``expected`` (``count_changed``), so a booking
        of another wine does not stop the count. The undo brings back quantity,
        reservation and the earlier ``counted_at`` (B.5.5).
        """

        async def change() -> dict[str, Any]:
            draft = self._stock.copy()
            now = _now()
            previous, counted_at = draft.count(wine_id, quantity, expected, now=now)
            result = await self._async_commit_booking(
                draft,
                wine_id,
                previous,
                draft.wines[wine_id]["quantity"],
                user_id,
                counted_at=counted_at,
            )
            return {**result, "counted_at": now}

        return await self._async_run_locked(change)

    async def async_tag_rename(
        self, revision: Any, old: Any, new: Any
    ) -> dict[str, Any]:
        """Rename a tag on every wine of the catalog and the archive (B.8.12)."""

        def apply(draft: Inventory) -> dict[str, Any]:
            return {"changed": draft.rename_tag(old, new, now=_now())}

        return await self._async_change(revision, apply)

    async def async_tag_delete(self, revision: Any, tag: Any) -> dict[str, Any]:
        """Remove a tag from every wine of the catalog and the archive (B.8.12)."""

        def apply(draft: Inventory) -> dict[str, Any]:
            return {"changed": draft.delete_tag(tag, now=_now())}

        return await self._async_change(revision, apply)

    async def async_open(
        self,
        *,
        wine_id: Any = None,
        name: str | None = None,
        vintage: Any = ANY_VINTAGE,
        location: Any = ANY_LOCATION,
        withdraw: Any = True,
        preservation: Any = None,
        note: Any = None,
        opened_at: Any = None,
        user_id: str | None = None,
        booked_by: str | None = None,
    ) -> dict[str, Any]:
        """Open a bottle: record it and, by default, take it out of the stock.

        Relative, no revision check (B.8.12). The withdrawal is the one of
        ``adjust`` with -1 (reservation, consumption entry, user). Only a
        booking with a ``user_id`` can be undone (F-04); ``booked_by`` is the
        user recorded in the entry.
        """

        async def change() -> dict[str, Any]:
            target = (
                wine_id
                if name is None
                else self._stock.find_by_name(name, vintage=vintage, location=location)
            )
            draft = self._stock.copy()
            opened_id = str(uuid.uuid4())
            entry_id = str(uuid.uuid4())
            previous, quantity = draft.open_bottle(
                target,
                now=_now(),
                withdraw=withdraw,
                preservation=preservation,
                note=note,
                opened_at=opened_at,
                opened_id=opened_id,
                entry_id=entry_id,
                booked_by=booked_by,
            )
            withdrawn = quantity < previous
            result = await self._async_commit_booking(
                draft,
                target,
                previous,
                quantity,
                user_id,
                consumption_id=entry_id if withdrawn else None,
                opened_id=opened_id,
            )
            return {
                "revision": result["revision"],
                "opened_id": opened_id,
                "consumption_id": entry_id if withdrawn else None,
                "previous": previous,
                "quantity": quantity,
                "undo": user_id is not None,
            }

        return await self._async_run_locked(change)

    async def async_opened_update(
        self,
        revision: Any,
        entry_id: Any,
        preservation: Any,
        note: Any,
        *,
        user_id: str,
        opened_at: Any = None,
    ) -> dict[str, Any]:
        """Change an opened bottle; the user's undo stays possible (B.8.12)."""

        def apply(draft: Inventory) -> None:
            draft.update_opened(
                entry_id, preservation, note, opened_at=opened_at, now=_now()
            )

        def after(current: int, new_revision: int) -> None:
            self._undo.carry_forward(user_id, entry_id, current, new_revision)

        return await self._async_change(revision, apply, after=after)

    async def async_opened_finish(
        self, revision: Any, entry_id: Any, *, user_id: str | None
    ) -> dict[str, Any]:
        """End an opened bottle; the stock stays and the undo of it ends."""

        def apply(draft: Inventory) -> None:
            draft.finish_opened(entry_id)

        def after(current: int, new_revision: int) -> None:
            if user_id is not None:
                self._undo.end_for_entry(user_id, entry_id)

        return await self._async_change(revision, apply, after=after)

    async def async_finish_oldest(
        self,
        *,
        wine_id: Any = None,
        name: str | None = None,
        vintage: Any = ANY_VINTAGE,
        location: Any = ANY_LOCATION,
        user_id: str | None = None,
    ) -> dict[str, Any]:
        """End the oldest opened bottle of a wine (the action ``finish``)."""

        async def change() -> dict[str, Any]:
            target = (
                wine_id
                if name is None
                else self._stock.find_by_name(name, vintage=vintage, location=location)
            )
            entry_id = self._stock.oldest_opened(target)
            draft = self._stock.copy()
            draft.finish_opened(entry_id)
            new_revision = await self._async_commit(draft)
            if user_id is not None:
                self._undo.end_for_entry(user_id, entry_id)
            return {"revision": new_revision}

        return await self._async_run_locked(change)

    async def _async_commit_booking(
        self,
        draft: Inventory,
        wine_id: str,
        previous: int,
        quantity: int,
        user_id: str | None,
        *,
        consumption_id: str | None = None,
        acquisition_id: str | None = None,
        opened_id: str | None = None,
        counted_at: Any = KEEP,
    ) -> dict[str, Any]:
        """Commit a quantity change and remember how to take it back (B.5.5).

        The undo entry names the log entries the booking wrote, so that the
        undo removes exactly those, and it keeps the reservation and the
        reference value the booking may have changed. It is recorded only
        for a ``user_id``, and only after the commit, so a failed save leaves
        no entry behind. Must be called with the lock held.
        """
        # Taken before the commit: ``self._stock`` is still the old state.
        reservation = self._stock.reservation(wine_id)
        value_cents = self._stock.get(wine_id)["value_cents"]
        revision = await self._async_commit(draft)
        if user_id is not None:
            self._undo.record(
                user_id,
                UndoEntry(
                    wine_id=wine_id,
                    previous_quantity=previous,
                    revision=revision,
                    consumption_id=consumption_id,
                    reservation=reservation,
                    acquisition_id=acquisition_id,
                    value_cents=value_cents,
                    opened_id=opened_id,
                    counted_at=counted_at,
                ),
            )
        result = {
            "revision": revision,
            "wine_id": wine_id,
            "quantity": quantity,
            "undo": user_id is not None,
        }
        if consumption_id is not None:
            result["consumption_id"] = consumption_id
        if acquisition_id is not None:
            result["acquisition_id"] = acquisition_id
        return result

    async def async_delete(
        self, revision: Any, wine_id: Any, *, with_history: bool = False
    ) -> dict[str, Any]:
        """Delete a wine without bottles; archive it if it has a history (B.8.8)."""

        def apply(draft: Inventory) -> dict[str, Any]:
            return {"archived": draft.delete(wine_id, with_history=with_history)}

        return await self._async_change(revision, apply)

    def consumption(self, wine_id: Any = None) -> dict[str, Any]:
        """Return the consumption log, newest first (B.8.7)."""
        return {
            "revision": self._stock.revision,
            "entries": self._stock.consumption_entries(wine_id),
        }

    def acquisitions(self, wine_id: Any = None) -> dict[str, Any]:
        """Return the acquisition log, newest first (B.8.10)."""
        return {
            "revision": self._stock.revision,
            "entries": self._stock.acquisition_entries(wine_id),
        }

    def acquisition_sources(self) -> dict[str, list[str]]:
        """Return the distinct sources per type, most recent first (B.8.10)."""
        return self._stock.acquisition_sources()

    async def _async_user_names(self) -> dict[str, str | None]:
        """Return the names of Home Assistant's users by ID (B.8.9)."""
        return {user.id: user.name for user in await self._hass.auth.async_get_users()}

    async def async_history(self, **filters: Any) -> dict[str, Any]:
        """Return the history view of the log (B.8.8)."""
        names = await self._async_user_names()
        result = self._stock.history(
            dt_util.get_default_time_zone(), names=names, **filters
        )
        return {"revision": self._stock.revision, **result}

    async def async_history_csv(self, language: str, **filters: Any) -> dict[str, str]:
        """Return the filtered history as a CSV file (B.8.8, H3)."""
        names = await self._async_user_names()
        tz = dt_util.get_default_time_zone()
        today = dt_util.now(tz).date()
        return self._stock.history_csv(tz, language, today, names=names, **filters)

    async def async_history_stats(self, **period: Any) -> dict[str, Any]:
        """Return the statistics of a period or of everything (B.8.9)."""
        names = await self._async_user_names()
        result = self._stock.history_stats(
            dt_util.get_default_time_zone(), dt_util.utcnow(), names=names, **period
        )
        return {"revision": self._stock.revision, **result}

    async def async_consumption_update(
        self,
        revision: Any,
        entry_id: Any,
        reason: Any,
        note: Any,
        *,
        user_id: str,
        at: Any = None,
        rating: Any = KEEP,
    ) -> dict[str, Any]:
        """Change reason, note and optionally time and rating of an entry.

        The user's undo stays possible: it moves to the new revision, but only
        if this entry is the one that booking wrote (B.8.7).
        """

        def apply(draft: Inventory) -> None:
            draft.update_consumption(
                entry_id, reason, note, at=at, rating=rating, now=_now()
            )

        def after(current: int, new_revision: int) -> None:
            self._undo.carry_forward(user_id, entry_id, current, new_revision)

        return await self._async_change(revision, apply, after=after)

    async def async_consumption_delete(
        self, revision: Any, entry_id: Any, *, user_id: str
    ) -> dict[str, Any]:
        """Delete an entry without changing the stock; this ends its undo."""

        def apply(draft: Inventory) -> None:
            draft.delete_consumption(entry_id)

        def after(current: int, new_revision: int) -> None:
            self._undo.end_for_entry(user_id, entry_id)

        return await self._async_change(revision, apply, after=after)

    async def async_acquisition_add(
        self,
        revision: Any,
        wine_id: Any,
        count: Any,
        *,
        source_type: Any,
        source: Any = None,
        price_cents: Any = None,
        note: Any = None,
        at: Any = None,
        user_id: str,
    ) -> dict[str, Any]:
        """Record the origin of bottles already in stock (B.8.10)."""

        def apply(draft: Inventory) -> dict[str, Any]:
            entry_id = draft.add_acquisition(
                wine_id,
                count,
                source_type=source_type,
                source=source,
                price_cents=price_cents,
                note=note,
                at=at,
                now=_now(),
                entry_id=str(uuid.uuid4()),
                booked_by=user_id,
            )
            return {"acquisition_id": entry_id}

        return await self._async_change(revision, apply)

    async def async_acquisition_update(
        self,
        revision: Any,
        entry_id: Any,
        source_type: Any,
        source: Any,
        price_cents: Any,
        note: Any,
        *,
        user_id: str,
        at: Any = None,
    ) -> dict[str, Any]:
        """Change an acquisition entry; the user's undo stays possible."""

        def apply(draft: Inventory) -> None:
            draft.update_acquisition(
                entry_id, source_type, source, price_cents, note, at=at, now=_now()
            )

        def after(current: int, new_revision: int) -> None:
            self._undo.carry_forward(user_id, entry_id, current, new_revision)

        return await self._async_change(revision, apply, after=after)

    async def async_acquisition_delete(
        self, revision: Any, entry_id: Any, *, user_id: str
    ) -> dict[str, Any]:
        """Delete an acquisition entry without changing the stock."""

        def apply(draft: Inventory) -> None:
            draft.delete_acquisition(entry_id)

        def after(current: int, new_revision: int) -> None:
            self._undo.end_for_entry(user_id, entry_id)

        return await self._async_change(revision, apply, after=after)

    async def async_import(self, items: Any, *, user_id: str) -> dict[str, Any]:
        """Add to existing wines and create new ones in one change (B.8.3).

        All or nothing: an item that fails aborts before anything is saved.
        Needs no revision, as it only adds. One undo entry covers the whole
        import (B.5.5).
        """

        async def change() -> dict[str, Any]:
            draft = self._stock.copy()
            acquisition_ids: list[str] = []
            wine_ids, previous = draft.import_items(
                items,
                now=_now(),
                new_id=lambda: str(uuid.uuid4()),
                booked_by=user_id,
                acquisition_ids=acquisition_ids,
            )
            new_revision = await self._async_commit(draft)
            self._undo.record(
                user_id,
                ImportUndoEntry(previous, new_revision, tuple(acquisition_ids)),
            )
            return {
                "revision": new_revision,
                "wine_ids": wine_ids,
                "acquisition_ids": acquisition_ids,
                "undo": True,
            }

        return await self._async_run_locked(change)

    async def async_undo(self, revision: Any, *, user_id: str) -> dict[str, Any]:
        """Take back the user's last booking (B.5.5).

        Raises ``undo_unavailable`` unless the entry, the revision the client
        sent and the current revision are all equal, that is, nothing at all
        has changed since the booking, by anyone.
        """

        async def change() -> dict[str, Any]:
            entry = self._undo.lookup(user_id, revision, self._stock.revision)
            draft = self._stock.copy()
            applied = apply_undo(draft, entry, now=_now())
            new_revision = await self._async_commit(draft)
            self._undo.discard(user_id)
            return {"revision": new_revision, **applied}

        return await self._async_run_locked(change)

    async def async_restore(
        self,
        revision: Any,
        text: Any,
        *,
        confirmed: Any,
        json_gzip: Any = None,
    ) -> dict[str, Any]:
        """Replace the whole stock with an export.

        The export comes as ``text`` or, for large ones, as ``json_gzip``:
        base64 of the gzip-compressed text (B.8.8, H3). Exactly one is needed.

        Raises ``invalid_input`` (``restore_unconfirmed``,
        ``restore_payload_required``) before anything is touched, and
        ``conflict`` on an outdated revision. The stock it replaces is saved
        first under its own storage key. It cannot be undone and drops every
        undo entry (B.5.5).
        """
        if confirmed is not True:
            raise InventoryError(
                "invalid_input",
                "The restore must be confirmed.",
                key="restore_unconfirmed",
            )
        if (text is None) == (json_gzip is None):
            raise InventoryError(
                "invalid_input",
                "Send either json or json_gzip.",
                key="restore_payload_required",
            )
        if json_gzip is not None:
            text = await self.hass.async_add_executor_job(unpack_export, json_gzip)

        async def change() -> dict[str, Any]:
            self._stock.check_revision(revision)
            # Parsing a full export takes long: not on the event loop. The lock
            # is held, so nothing changes meanwhile (F-132).
            (
                wines,
                consumption,
                archive,
                acquisitions,
                opened,
            ) = await self.hass.async_add_executor_job(parse_export, text)
            await self._storage.async_save_pre_restore(self._stock)
            # The export's own revision is ignored: the numbering continues
            # from the current stock, so clients see a change, never a step back.
            new_revision = await self._async_commit(
                Inventory(
                    self._stock.revision,
                    wines,
                    consumption,
                    archive,
                    acquisitions,
                    opened,
                )
            )
            self._undo.clear()
            return {"revision": new_revision}

        return await self._async_run_locked(change)

    async def async_close(self) -> None:
        """Finish the running change and refuse all later ones.

        Taking the lock waits for the change in progress; the flag makes every
        change queued behind it fail with ``not_loaded``.
        """
        async with self._lock:
            self._closed = True

    def consumed_this_year(self) -> dict[str, int]:
        """Return the bottles taken in the current local year by reason (B.8.8)."""
        return self._aggregate(
            "consumed",
            lambda: self._stock.consumed_in_year(
                _local_year(), dt_util.get_default_time_zone()
            ),
        )


@callback
def async_get_inventory(hass: HomeAssistant) -> WineInventory | None:
    """Return the loaded stock, if the integration is set up."""
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    return entries[0].runtime_data if entries else None

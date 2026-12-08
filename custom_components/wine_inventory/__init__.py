"""Wine Inventory: household wine stock for Home Assistant.

The behaviour is specified in docs/specification.md. This module sets the
integration up and owns the only path that changes the stock.
"""

from __future__ import annotations

import asyncio
import contextlib
import hashlib
import logging
import time
import uuid
from collections import deque
from collections.abc import Awaitable, Callable
from decimal import Decimal
from pathlib import Path
from typing import Any, Final

import voluptuous as vol
from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import (
    Context,
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    SupportsResponse,
    callback,
)
from homeassistant.exceptions import (
    ConfigEntryError,
    HomeAssistantError,
    ServiceValidationError,
    Unauthorized,
)
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.typing import ConfigType
from homeassistant.util import dt as dt_util

from . import websocket_api
from .climate import climate_configured
from .const import (
    CARD_COMPONENT,
    CARD_STATIC_URL,
    CLIMATE_PROBLEM_UNIQUE_ID,
    CLIMATE_WARNING_UNIQUE_ID,
    CONF_CREATE_EMPTY,
    DOMAIN,
    ISSUE_ACQUISITION_LOG_NEARLY_FULL,
    ISSUE_CLIMATE_ENTITY_MISSING,
    ISSUE_DATA_UNAVAILABLE,
    ISSUE_LOG_NEARLY_FULL,
    PANEL_COMPONENT,
    PANEL_ICON,
    PANEL_TITLE_DE,
    PANEL_TITLE_EN,
    PANEL_URL_PATH,
    SERVICE_ADJUST,
    SERVICE_FINISH,
    SERVICE_LIST,
    SERVICE_OPEN,
    SIGNAL_CHANGED,
    SIGNAL_CLIMATE_OPTIONS,
    STATIC_URL,
)
from .inventory import (
    ACQUISITION_TYPES,
    ACQUISITION_WARN,
    ANY_LOCATION,
    ANY_VINTAGE,
    CONSUMPTION_REASONS,
    CONSUMPTION_WARN,
    KEEP,
    MAX_ACQUISITIONS,
    MAX_CONSUMPTION,
    MAX_VALUE_CENTS,
    PRESERVATIONS,
    STATUSES,
    WINE_TYPES,
    ImportUndoEntry,
    Inventory,
    InventoryError,
    UndoBook,
    UndoEntry,
    drinking_events,
    drinking_overview,
    export_json,
    normalize_text,
    parse_export,
    unpack_export,
)
from .knowledge import KNOWLEDGE_DIR, LOCAL_DB_RELATIVE, Knowledge, load_knowledge
from .storage import InventoryStorage, StorageUnreadableError

_LOGGER = logging.getLogger(__name__)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
PLATFORMS: Final = [
    Platform.SENSOR,
    Platform.CALENDAR,
    Platform.BINARY_SENSOR,
    Platform.SWITCH,
]
BUNDLE_PATH: Path = Path(__file__).parent / "frontend" / f"{PANEL_COMPONENT}.js"
CARD_BUNDLE_PATH: Path = Path(__file__).parent / "frontend" / f"{CARD_COMPONENT}.js"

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
        self._lock = asyncio.Lock()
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

    def match_wine_id(self, wine: dict[str, Any]) -> str | None:
        """Return the existing wine with the same duplicate key, if any."""
        return self._stock.find_duplicate(wine)

    def view(self) -> dict[str, Any]:
        """Return the result of the ``list`` command."""
        return self._stock.view(
            _local_year(), dt_util.now().date(), dt_util.get_default_time_zone()
        )

    def summary(self) -> dict[str, int]:
        """Return the totals for the current local year."""
        return self._stock.summary(_local_year())

    def drinking_overview(self) -> dict[str, Any]:
        """Return the counts per drinking status for the sensors (B.8.11)."""
        return drinking_overview(self._stock.wines.values(), _local_year())

    def drinking_events(self) -> list[dict[str, Any]]:
        """Return the status changes of the drinking windows (B.8.11)."""
        return drinking_events(self._stock.wines.values(), self._hass.config.language)

    def open_overview(self) -> dict[str, Any]:
        """Return the opened bottles and those past their time for the sensors."""
        return self._stock.open_overview(
            dt_util.now().date(), dt_util.get_default_time_zone()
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
        """

        async def locked() -> T:
            async with self._lock:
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
        """Save a changed copy and make it the current stock."""
        draft.revision += 1
        started = time.perf_counter()
        try:
            await self._storage.async_save(draft)
        except InventoryError:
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
        """Return to what is stored after a failed write."""
        try:
            stored = await self._storage.async_load()
        except StorageUnreadableError as err:
            _LOGGER.error("Cannot reload the stock, keeping the last state: %s", err)
            return
        if stored is None:
            _LOGGER.error("Stored stock is gone, keeping the last state")
        elif stored != self._stock:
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
        """Add a new wine variant; its bottles are an acquisition (B.8.10)."""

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

        async def change() -> dict[str, Any]:
            self._stock.check_revision(revision)
            draft = self._stock.copy()
            draft.save(wine_id, fields, now=_now(), confirm_duplicate=confirm_duplicate)
            return {"revision": await self._async_commit(draft)}

        return await self._async_run_locked(change)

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

    async def async_tag_rename(
        self, revision: Any, old: Any, new: Any
    ) -> dict[str, Any]:
        """Rename a tag on every wine of the catalog and the archive (B.8.12)."""

        async def change() -> dict[str, Any]:
            self._stock.check_revision(revision)
            draft = self._stock.copy()
            changed = draft.rename_tag(old, new, now=_now())
            return {"revision": await self._async_commit(draft), "changed": changed}

        return await self._async_run_locked(change)

    async def async_tag_delete(self, revision: Any, tag: Any) -> dict[str, Any]:
        """Remove a tag from every wine of the catalog and the archive (B.8.12)."""

        async def change() -> dict[str, Any]:
            self._stock.check_revision(revision)
            draft = self._stock.copy()
            changed = draft.delete_tag(tag, now=_now())
            return {"revision": await self._async_commit(draft), "changed": changed}

        return await self._async_run_locked(change)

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
    ) -> dict[str, Any]:
        """Open a bottle: record it and, by default, take it out of the stock.

        Relative, no revision check (B.8.12). The withdrawal is the one of
        ``adjust`` with -1 (reservation, consumption entry, user, undo).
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
                booked_by=user_id,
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

        async def change() -> dict[str, Any]:
            self._stock.check_revision(revision)
            current = self._stock.revision
            draft = self._stock.copy()
            draft.update_opened(
                entry_id, preservation, note, opened_at=opened_at, now=_now()
            )
            new_revision = await self._async_commit(draft)
            self._undo.carry_forward(user_id, entry_id, current, new_revision)
            return {"revision": new_revision}

        return await self._async_run_locked(change)

    async def async_opened_finish(
        self, revision: Any, entry_id: Any, *, user_id: str | None
    ) -> dict[str, Any]:
        """End an opened bottle; the stock stays and the undo of it ends."""

        async def change() -> dict[str, Any]:
            self._stock.check_revision(revision)
            draft = self._stock.copy()
            draft.finish_opened(entry_id)
            new_revision = await self._async_commit(draft)
            if user_id is not None:
                self._undo.end_for_entry(user_id, entry_id)
            return {"revision": new_revision}

        return await self._async_run_locked(change)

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
    ) -> dict[str, Any]:
        # Taken before the commit: ``self._stock`` is still the old state.
        reservation = self._stock.reservation(wine_id)
        value_cents = self._stock.get(wine_id)["value_cents"]
        revision = await self._async_commit(draft)
        if user_id is not None:
            self._undo.record(
                user_id,
                UndoEntry(
                    wine_id,
                    previous,
                    revision,
                    consumption_id,
                    reservation,
                    acquisition_id,
                    value_cents,
                    opened_id,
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

        async def change() -> dict[str, Any]:
            self._stock.check_revision(revision)
            draft = self._stock.copy()
            archived = draft.delete(wine_id, with_history=with_history)
            return {"revision": await self._async_commit(draft), "archived": archived}

        return await self._async_run_locked(change)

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

        The user's undo stays possible.
        """

        async def change() -> dict[str, Any]:
            self._stock.check_revision(revision)
            current = self._stock.revision
            draft = self._stock.copy()
            draft.update_consumption(
                entry_id, reason, note, at=at, rating=rating, now=_now()
            )
            new_revision = await self._async_commit(draft)
            self._undo.carry_forward(user_id, entry_id, current, new_revision)
            return {"revision": new_revision}

        return await self._async_run_locked(change)

    async def async_consumption_delete(
        self, revision: Any, entry_id: Any, *, user_id: str
    ) -> dict[str, Any]:
        """Delete an entry without changing the stock; this ends its undo."""

        async def change() -> dict[str, Any]:
            self._stock.check_revision(revision)
            draft = self._stock.copy()
            draft.delete_consumption(entry_id)
            new_revision = await self._async_commit(draft)
            self._undo.end_for_entry(user_id, entry_id)
            return {"revision": new_revision}

        return await self._async_run_locked(change)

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

        async def change() -> dict[str, Any]:
            self._stock.check_revision(revision)
            draft = self._stock.copy()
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
            return {
                "revision": await self._async_commit(draft),
                "acquisition_id": entry_id,
            }

        return await self._async_run_locked(change)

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

        async def change() -> dict[str, Any]:
            self._stock.check_revision(revision)
            current = self._stock.revision
            draft = self._stock.copy()
            draft.update_acquisition(
                entry_id, source_type, source, price_cents, note, at=at, now=_now()
            )
            new_revision = await self._async_commit(draft)
            self._undo.carry_forward(user_id, entry_id, current, new_revision)
            return {"revision": new_revision}

        return await self._async_run_locked(change)

    async def async_acquisition_delete(
        self, revision: Any, entry_id: Any, *, user_id: str
    ) -> dict[str, Any]:
        """Delete an acquisition entry without changing the stock."""

        async def change() -> dict[str, Any]:
            self._stock.check_revision(revision)
            draft = self._stock.copy()
            draft.delete_acquisition(entry_id)
            new_revision = await self._async_commit(draft)
            self._undo.end_for_entry(user_id, entry_id)
            return {"revision": new_revision}

        return await self._async_run_locked(change)

    async def async_import(self, items: Any, *, user_id: str) -> dict[str, Any]:
        """Add to existing wines and create new ones in one change (B.8.3)."""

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
            return {"revision": new_revision, "wine_ids": wine_ids, "undo": True}

        return await self._async_run_locked(change)

    async def async_undo(self, revision: Any, *, user_id: str) -> dict[str, Any]:
        """Take back the user's last booking (B.5.5)."""

        async def change() -> dict[str, Any]:
            entry = self._undo.lookup(user_id, revision, self._stock.revision)
            draft = self._stock.copy()
            if isinstance(entry, ImportUndoEntry):
                draft.revert(entry.previous, now=_now())
                for acquisition_id in entry.acquisition_ids:
                    draft.remove_acquisition(acquisition_id)
                new_revision = await self._async_commit(draft)
                self._undo.discard(user_id)
                return {
                    "revision": new_revision,
                    "wine_id": None,
                    "quantity": None,
                    "imported": True,
                }
            _, quantity = draft.set_quantity(
                entry.wine_id, entry.previous_quantity, now=_now()
            )
            if entry.consumption_id is not None:
                draft.remove_consumption(entry.consumption_id)
            if entry.opened_id is not None:
                draft.remove_opened(entry.opened_id)
            if entry.acquisition_id is not None:
                draft.remove_acquisition(entry.acquisition_id)
                draft.restore_value(entry.wine_id, entry.value_cents)
            if entry.reservation is not None:
                draft.restore_reservation(entry.wine_id, entry.reservation)
            new_revision = await self._async_commit(draft)
            self._undo.discard(user_id)
            return {
                "revision": new_revision,
                "wine_id": entry.wine_id,
                "quantity": quantity,
            }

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
        """Finish the running change and refuse all later ones."""
        async with self._lock:
            self._closed = True

    def consumed_this_year(self) -> dict[str, int]:
        """Return the bottles taken in the current local year by reason (B.8.8)."""
        zone = dt_util.get_default_time_zone()
        year = _local_year()
        totals = {"drunk": 0, "gifted": 0, "other": 0}
        for entry in self._stock.consumption:
            if dt_util.parse_datetime(entry["at"]).astimezone(zone).year == year:
                totals[entry["reason"]] += entry["count"]
        return totals


@callback
def async_get_inventory(hass: HomeAssistant) -> WineInventory | None:
    """Return the loaded stock, if the integration is set up."""
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    return entries[0].runtime_data if entries else None


# --- Action wine_inventory.adjust ---------------------------------------------


def _whole_number(value: Any) -> int:
    """Accept whole numbers; number selectors may send them as floats."""
    if isinstance(value, float) and value.is_integer():
        return int(value)
    if isinstance(value, int) and not isinstance(value, bool):
        return value
    raise vol.Invalid("expected a whole number")


def _euros_to_cents(value: Any) -> int:
    """Read a price in euros, 0 to 100,000 with at most two decimals, as cents."""
    if isinstance(value, bool) or not isinstance(value, int | float | str):
        raise vol.Invalid("expected a price in euros")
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
            raise vol.Invalid("at most two decimals")
    except ArithmeticError as err:
        raise vol.Invalid("expected a price in euros") from err
    if not 0 <= cents <= MAX_VALUE_CENTS:
        raise vol.Invalid("price from 0 to 100000 euros")
    return int(cents)


def _narrowing_needs_name(data: dict[str, Any]) -> dict[str, Any]:
    for key in ("vintage", "location"):
        if key in data and "name" not in data:
            raise vol.Invalid(f"{key} can only be used together with name")
    return data


ADJUST_SCHEMA: Final = vol.All(
    vol.Schema(
        {
            vol.Required("delta"): _whole_number,
            vol.Optional("wine_id"): cv.string,
            vol.Optional("name"): cv.string,
            vol.Optional("vintage"): vol.Any(None, _whole_number),
            vol.Optional("location"): cv.string,
            vol.Optional("reason"): vol.In(CONSUMPTION_REASONS),
            vol.Optional("note"): cv.string,
            vol.Optional("source_type"): vol.In(ACQUISITION_TYPES),
            vol.Optional("source"): cv.string,
            vol.Optional("price"): _euros_to_cents,
            vol.Optional("origin_note"): cv.string,
        }
    ),
    cv.has_at_least_one_key("wine_id", "name"),
    cv.has_at_most_one_key("wine_id", "name"),
    _narrowing_needs_name,
)


OPEN_SCHEMA: Final = vol.All(
    vol.Schema(
        {
            vol.Optional("wine_id"): cv.string,
            vol.Optional("name"): cv.string,
            vol.Optional("vintage"): vol.Any(None, _whole_number),
            vol.Optional("location"): cv.string,
            vol.Optional("withdraw", default=True): cv.boolean,
            vol.Optional("preservation"): vol.In(PRESERVATIONS),
            vol.Optional("note"): cv.string,
        }
    ),
    cv.has_at_least_one_key("wine_id", "name"),
    cv.has_at_most_one_key("wine_id", "name"),
    _narrowing_needs_name,
)

FINISH_SCHEMA: Final = vol.All(
    vol.Schema(
        {
            vol.Optional("wine_id"): cv.string,
            vol.Optional("name"): cv.string,
            vol.Optional("vintage"): vol.Any(None, _whole_number),
            vol.Optional("location"): cv.string,
        }
    ),
    cv.has_at_least_one_key("wine_id", "name"),
    cv.has_at_most_one_key("wine_id", "name"),
    _narrowing_needs_name,
)


async def _async_check_caller(hass: HomeAssistant, context: Context) -> None:
    """Refuse read-only users; automations have no user and may book."""
    if context.user_id is None:
        return
    user = await hass.auth.async_get_user(context.user_id)
    if user is None or not websocket_api.can_write(user):
        raise Unauthorized(context=context)


async def _async_handle_adjust(call: ServiceCall) -> None:
    await _async_check_caller(call.hass, call.context)
    if (inventory := async_get_inventory(call.hass)) is None:
        raise ServiceValidationError(
            translation_domain=DOMAIN, translation_key="not_loaded"
        )
    try:
        await inventory.async_adjust(
            call.data["delta"],
            wine_id=call.data.get("wine_id"),
            name=call.data.get("name"),
            vintage=call.data.get("vintage", ANY_VINTAGE),
            location=call.data.get("location", ANY_LOCATION),
            reason=call.data.get("reason"),
            note=call.data.get("note"),
            booked_by=call.context.user_id,
            source_type=call.data.get("source_type"),
            source=call.data.get("source"),
            price_cents=call.data.get("price"),
            origin_note=call.data.get("origin_note"),
        )
    except InventoryError as err:
        raise _service_error(err) from err


def _service_error(err: InventoryError) -> HomeAssistantError:
    """Turn a rejected request into the error of an action."""
    error = (
        HomeAssistantError if err.code == "storage_error" else ServiceValidationError
    )
    return error(
        translation_domain=DOMAIN,
        translation_key=err.key,
        translation_placeholders=err.placeholders,
    )


async def _async_handle_open(call: ServiceCall) -> None:
    await _async_check_caller(call.hass, call.context)
    if (inventory := async_get_inventory(call.hass)) is None:
        raise ServiceValidationError(
            translation_domain=DOMAIN, translation_key="not_loaded"
        )
    try:
        await inventory.async_open(
            wine_id=call.data.get("wine_id"),
            name=call.data.get("name"),
            vintage=call.data.get("vintage", ANY_VINTAGE),
            location=call.data.get("location", ANY_LOCATION),
            withdraw=call.data["withdraw"],
            preservation=call.data.get("preservation"),
            note=call.data.get("note"),
            user_id=call.context.user_id,
        )
    except InventoryError as err:
        raise _service_error(err) from err


async def _async_handle_finish(call: ServiceCall) -> None:
    await _async_check_caller(call.hass, call.context)
    if (inventory := async_get_inventory(call.hass)) is None:
        raise ServiceValidationError(
            translation_domain=DOMAIN, translation_key="not_loaded"
        )
    try:
        await inventory.async_finish_oldest(
            wine_id=call.data.get("wine_id"),
            name=call.data.get("name"),
            vintage=call.data.get("vintage", ANY_VINTAGE),
            location=call.data.get("location", ANY_LOCATION),
            user_id=call.context.user_id,
        )
    except InventoryError as err:
        raise _service_error(err) from err


# --- Action wine_inventory.list (B.12, V-03) ------------------------------------

LIST_SCHEMA: Final = vol.Schema(
    {
        vol.Optional("status"): vol.All(cv.ensure_list, [vol.In(STATUSES)]),
        vol.Optional("wine_type"): vol.All(cv.ensure_list, [vol.In(WINE_TYPES)]),
        vol.Optional("in_stock", default=True): cv.boolean,
        # Compared like a name (B.5.2); empty lists the wines without a place.
        vol.Optional("location"): cv.string,
        # All of them must match, compared like names (B.8.12).
        vol.Optional("tags"): vol.All(cv.ensure_list, [cv.string]),
        # Only wines with an opened bottle.
        vol.Optional("open"): cv.boolean,
    }
)


async def _async_handle_list(call: ServiceCall) -> ServiceResponse:
    """Return wines in priority order; reading is open to every user."""
    if (inventory := async_get_inventory(call.hass)) is None:
        raise ServiceValidationError(
            translation_domain=DOMAIN, translation_key="not_loaded"
        )
    view = inventory.view()
    statuses = set(call.data.get("status") or STATUSES)
    types = set(call.data.get("wine_type") or WINE_TYPES)
    place = normalize_text(call.data["location"]) if "location" in call.data else None
    wanted_tags = {normalize_text(tag) for tag in call.data.get("tags", [])}
    only_open = call.data.get("open", False)
    wines = [
        wine
        for wine in view["wines"]
        if wine["status"] in statuses
        and wine["wine_type"] in types
        and (wine["quantity"] > 0 or not call.data["in_stock"])
        and (place is None or normalize_text(wine["location"]) == place)
        and wanted_tags <= {normalize_text(tag) for tag in wine["tags"]}
        and (not only_open or wine["open_bottles"])
    ]
    return {
        "as_of_year": view["as_of_year"],
        "bottles": sum(wine["quantity"] for wine in wines),
        "wines": wines,
    }


# --- Setup ---------------------------------------------------------------------


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register what exists once per Home Assistant run."""
    websocket_api.async_register_commands(hass)
    hass.services.async_register(
        DOMAIN, SERVICE_ADJUST, _async_handle_adjust, schema=ADJUST_SCHEMA
    )
    hass.services.async_register(
        DOMAIN, SERVICE_OPEN, _async_handle_open, schema=OPEN_SCHEMA
    )
    hass.services.async_register(
        DOMAIN, SERVICE_FINISH, _async_handle_finish, schema=FINISH_SCHEMA
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_LIST,
        _async_handle_list,
        schema=LIST_SCHEMA,
        supports_response=SupportsResponse.ONLY,
    )
    # The URL changes with the content, so browsers may cache the file.
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(STATIC_URL, str(BUNDLE_PATH), True),
            StaticPathConfig(CARD_STATIC_URL, str(CARD_BUNDLE_PATH), True),
        ]
    )
    return True


def _data_unavailable(hass: HomeAssistant) -> ConfigEntryError:
    """Raise a repair issue and return the error that stops the setup."""
    ir.async_create_issue(
        hass,
        DOMAIN,
        ISSUE_DATA_UNAVAILABLE,
        is_fixable=False,
        severity=ir.IssueSeverity.ERROR,
        translation_key=ISSUE_DATA_UNAVAILABLE,
    )
    return ConfigEntryError(
        translation_domain=DOMAIN, translation_key=ISSUE_DATA_UNAVAILABLE
    )


async def _async_load_or_create(
    hass: HomeAssistant, entry: ConfigEntry, storage: InventoryStorage
) -> Inventory:
    """Load the stock; create an empty one on the very first setup only."""
    try:
        stock = await storage.async_load()
    except StorageUnreadableError as err:
        _LOGGER.error("The stored stock cannot be read: %s", err)
        raise _data_unavailable(hass) from err

    if stock is None:
        if not entry.data.get(CONF_CREATE_EMPTY):
            raise _data_unavailable(hass)
        stock = Inventory()
        try:
            await storage.async_save(stock)
        except InventoryError as err:
            raise ConfigEntryError(
                translation_domain=DOMAIN, translation_key="storage_error"
            ) from err

    if CONF_CREATE_EMPTY in entry.data:
        hass.config_entries.async_update_entry(
            entry,
            data={k: v for k, v in entry.data.items() if k != CONF_CREATE_EMPTY},
        )
    return stock


def _bundle_hash(path: Path) -> str | None:
    try:
        return hashlib.sha256(path.read_bytes()).hexdigest()[:16]
    except FileNotFoundError:
        return None


async def _async_register_panel(hass: HomeAssistant) -> None:
    digest = await hass.async_add_executor_job(_bundle_hash, BUNDLE_PATH)
    if digest is None:
        _LOGGER.error("Panel not registered, bundle is missing: %s", BUNDLE_PATH)
        return
    german = hass.config.language.lower().startswith("de")
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL_PATH,
        webcomponent_name=PANEL_COMPONENT,
        sidebar_title=PANEL_TITLE_DE if german else PANEL_TITLE_EN,
        sidebar_icon=PANEL_ICON,
        module_url=f"{STATIC_URL}?v={digest}",
        require_admin=False,
    )


async def _async_register_card(
    hass: HomeAssistant, entry: WineInventoryConfigEntry
) -> None:
    """Load the dashboard card on every frontend page while set up (B.8.4)."""
    digest = await hass.async_add_executor_job(_bundle_hash, CARD_BUNDLE_PATH)
    if digest is None:
        _LOGGER.error("Card not registered, bundle is missing: %s", CARD_BUNDLE_PATH)
        return
    url = f"{CARD_STATIC_URL}?v={digest}"
    frontend.add_extra_js_url(hass, url)
    entry.async_on_unload(lambda: frontend.remove_extra_js_url(hass, url))


def _remove_climate_entities(hass: HomeAssistant) -> None:
    """Drop the climate entities and the issue while the climate is off (B.8.13)."""
    registry = er.async_get(hass)
    for platform, unique_id in (
        ("binary_sensor", CLIMATE_PROBLEM_UNIQUE_ID),
        ("switch", CLIMATE_WARNING_UNIQUE_ID),
    ):
        if entity_id := registry.async_get_entity_id(platform, DOMAIN, unique_id):
            registry.async_remove(entity_id)
    ir.async_delete_issue(hass, DOMAIN, ISSUE_CLIMATE_ENTITY_MISSING)


def _watch_climate_options(
    hass: HomeAssistant, entry: WineInventoryConfigEntry
) -> None:
    """Reload only when the climate is switched on or off; apply the rest live."""
    configured = climate_configured(entry.options)

    async def options_updated(
        hass: HomeAssistant, entry: WineInventoryConfigEntry
    ) -> None:
        if climate_configured(entry.options) != configured:
            await hass.config_entries.async_reload(entry.entry_id)
        else:
            async_dispatcher_send(hass, SIGNAL_CLIMATE_OPTIONS)

    entry.async_on_unload(entry.add_update_listener(options_updated))


async def async_setup_entry(
    hass: HomeAssistant, entry: WineInventoryConfigEntry
) -> bool:
    """Set up Wine Inventory from a config entry."""
    storage = InventoryStorage(hass)
    started = time.perf_counter()
    stock = await _async_load_or_create(hass, entry, storage)
    loaded = time.perf_counter()
    ir.async_delete_issue(hass, DOMAIN, ISSUE_DATA_UNAVAILABLE)
    knowledge = await hass.async_add_executor_job(
        load_knowledge,
        KNOWLEDGE_DIR,
        Path(hass.config.path(*LOCAL_DB_RELATIVE)),
    )
    entry.runtime_data = WineInventory(hass, storage, stock, knowledge)
    entry.runtime_data.setup_ms = {
        "storage_load": (loaded - started) * 1000,
        "knowledge_load": (time.perf_counter() - loaded) * 1000,
    }
    if not climate_configured(entry.options):
        _remove_climate_entities(hass)
    _watch_climate_options(hass, entry)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    await _async_register_panel(hass)
    await _async_register_card(hass, entry)
    return True


async def async_unload_entry(
    hass: HomeAssistant, entry: WineInventoryConfigEntry
) -> bool:
    """Unload a config entry."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    frontend.async_remove_panel(hass, PANEL_URL_PATH, warn_if_unknown=False)
    await entry.runtime_data.async_close()
    return True


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Keep the data (B.4); only drop the repair issues."""
    ir.async_delete_issue(hass, DOMAIN, ISSUE_DATA_UNAVAILABLE)
    ir.async_delete_issue(hass, DOMAIN, ISSUE_LOG_NEARLY_FULL)
    ir.async_delete_issue(hass, DOMAIN, ISSUE_ACQUISITION_LOG_NEARLY_FULL)
    ir.async_delete_issue(hass, DOMAIN, ISSUE_CLIMATE_ENTITY_MISSING)

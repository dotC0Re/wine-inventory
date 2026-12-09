"""Persistence in Home Assistant's .storage directory (B.4).

The data is part of every Home Assistant backup. It is written atomically and
immediately, and it survives the removal of the integration.
"""

from __future__ import annotations

import os
from typing import Any, Final

from homeassistant.core import CoreState, HomeAssistant
from homeassistant.helpers.storage import Store

from .errors import InventoryError
from .inventory import Inventory
from .validation import fill_entry_values

STORAGE_KEY: Final = "wine_inventory.data"
STORAGE_KEY_PRE_RESTORE: Final = "wine_inventory.pre_restore"
STORAGE_VERSION: Final = 1
# 2 adds the storage place to every wine (B.8.5), 3 the consumption log (B.8.7),
# 4 the archive and the value and rating of every entry (B.8.8), 5 the
# reservation of every wine and the user of every entry (B.8.9), 6 the
# acquisition log (B.8.10), 7 the tags of every wine and the opened bottles
# (B.8.12).
STORAGE_MINOR_VERSION: Final = 7


class StorageUnreadableError(Exception):
    """Stored data exists but cannot be used."""


def _with_fields(items: Any, fields: dict[str, Any]) -> Any:
    """Add new fields to stored objects; anything else is left to validation."""
    if not isinstance(items, list):
        return items
    return [{**item, **fields} if isinstance(item, dict) else item for item in items]


def _write_failed() -> InventoryError:
    return InventoryError(
        "storage_error",
        "Saving failed. The stored state was reloaded.",
        key="storage_error",
    )


class _CheckedStore(Store[dict[str, Any]]):
    """A Store that reports a failed write.

    ``Store.async_save`` only logs write errors, so the caller would show
    success for a change that is lost. The tests write real files to make sure
    this hook keeps working with newer Home Assistant versions.
    """

    def __init__(self, hass: HomeAssistant, key: str) -> None:
        super().__init__(
            hass,
            STORAGE_VERSION,
            key,
            atomic_writes=True,
            minor_version=STORAGE_MINOR_VERSION,
        )
        self._failure: Exception | None = None

    async def _async_migrate_func(
        self, old_major_version: int, old_minor_version: int, old_data: Any
    ) -> Any:
        """Bring older data of major version 1 up to date.

        Home Assistant refuses a newer major version before calling this. A
        newer minor version is refused here as well, so that the file is not
        rewritten under an older version number. Home Assistant writes the
        result at once, so it is checked first: unusable data is left alone.
        """
        if old_major_version != STORAGE_VERSION or (
            old_minor_version > STORAGE_MINOR_VERSION
        ):
            raise StorageUnreadableError(
                f"Unsupported storage version {old_major_version}.{old_minor_version}"
            )
        if old_minor_version < 2 and isinstance(old_data, dict):
            old_data = {
                **old_data,
                "wines": _with_fields(old_data.get("wines"), {"location": None}),
            }
        if old_minor_version < 3 and isinstance(old_data, dict):
            old_data = {**old_data, "consumption": []}
        if old_minor_version < 4 and isinstance(old_data, dict):
            wines = old_data.get("wines")
            values = (
                {
                    wine.get("id"): wine.get("value_cents")
                    for wine in wines
                    if isinstance(wine, dict) and isinstance(wine.get("id"), str)
                }
                if isinstance(wines, list)
                else {}
            )
            old_data = {
                **old_data,
                "consumption": fill_entry_values(old_data.get("consumption"), values),
                "archive": [],
            }
        if old_minor_version < 5 and isinstance(old_data, dict):
            unreserved = {"reserved": 0, "reserved_note": None}
            old_data = {
                **old_data,
                "wines": _with_fields(old_data.get("wines"), unreserved),
                "archive": _with_fields(old_data.get("archive"), unreserved),
                "consumption": _with_fields(
                    old_data.get("consumption"), {"user_id": None}
                ),
            }
        if old_minor_version < 6 and isinstance(old_data, dict):
            old_data = {**old_data, "acquisitions": []}
        if old_minor_version < 7 and isinstance(old_data, dict):
            old_data = {
                **old_data,
                "wines": _with_fields(old_data.get("wines"), {"tags": []}),
                "archive": _with_fields(old_data.get("archive"), {"tags": []}),
                "opened": [],
            }
        await self.hass.async_add_executor_job(Inventory.from_dict, old_data)
        return old_data

    async def _async_write_data(self, data: dict[str, Any]) -> None:
        try:
            await super()._async_write_data(data)
        except Exception as err:
            self._failure = err
            raise

    async def async_save_checked(self, data: dict[str, Any]) -> None:
        """Save now and raise if the data did not reach the disk."""
        self._failure = None
        try:
            await self.async_save(data)
            if self.hass.state is CoreState.stopping:
                # While Home Assistant stops, ``async_save`` only queues the
                # data for the final write, after the change was reported as
                # saved. Write it now, where a failure is seen (F-133).
                await self._async_handle_write_data()
        except Exception as err:
            raise _write_failed() from err
        if self._failure is not None:
            raise _write_failed() from self._failure


class InventoryStorage:
    """Load and save the stock and the copy taken before a restore."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Prepare both storage keys."""
        self._hass = hass
        self._data = _CheckedStore(hass, STORAGE_KEY)
        self._pre_restore = _CheckedStore(hass, STORAGE_KEY_PRE_RESTORE)

    async def async_has_data(self) -> bool:
        """Tell whether there is anything to take over, readable or not."""
        # Check the file first: loading a corrupt file would rename it.
        if await self._hass.async_add_executor_job(os.path.exists, self._data.path):
            return True
        try:
            return await self._data.async_load() is not None
        except Exception:
            return True

    async def async_load(self) -> Inventory | None:
        """Return the stored stock, or None if there is none."""
        try:
            data = await self._data.async_load()
            if data is None:
                return None
            # Checking a full log takes long: not on the event loop (F-132).
            return await self._hass.async_add_executor_job(Inventory.from_dict, data)
        except Exception as err:
            # Broken file, foreign structure or newer version: all unusable.
            raise StorageUnreadableError(str(err)) from err

    async def async_save(self, stock: Inventory) -> None:
        """Write the stock."""
        await self._data.async_save_checked(stock.as_dict())

    async def async_save_pre_restore(self, stock: Inventory) -> None:
        """Keep the stock that a restore is about to replace."""
        await self._pre_restore.async_save_checked(stock.as_dict())

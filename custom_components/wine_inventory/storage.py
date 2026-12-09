"""Persistence in Home Assistant's .storage directory (B.4).

The data is part of every Home Assistant backup. It is written atomically and
immediately, and it survives the removal of the integration.

Version policy (B.8.12): the Store major version is 1 and never changes. The
minor version is the export format, so storage and export share one ladder of
steps (``upgrade``). Version 7 is the baseline: a file below it is refused, not
guessed, and so is a file of a newer minor version. Both end in the repair
issue ``data_unavailable`` and never in an empty stock; the file stays as it
was. Until 1.0.0 a schema change adds a step; from 1.0.0 on the steps are kept.
"""

from __future__ import annotations

import os
from typing import Any, Final

from homeassistant.core import CoreState, HomeAssistant
from homeassistant.helpers.storage import Store

from .errors import InventoryError
from .inventory import Inventory
from .model import EXPORT_FORMAT_VERSION, OLDEST_FORMAT_VERSION
from .upgrade import upgrade

STORAGE_KEY: Final = "wine_inventory.data"
STORAGE_KEY_PRE_RESTORE: Final = "wine_inventory.pre_restore"
STORAGE_VERSION: Final = 1
# The minor version is the export format: one ladder of steps, see ``upgrade``.
# Version 7 is the baseline, older files are refused (B.8.12, ``model.py``).
STORAGE_MINOR_VERSION: Final = EXPORT_FORMAT_VERSION


class StorageUnreadableError(Exception):
    """Stored data exists but cannot be used.

    Raised for a corrupt file, a foreign structure and a version outside the
    ladder. The setup turns it into a repair issue (B.4), so an unreadable
    store is never replaced by an empty one. The message goes to the log and
    names the version that was found.
    """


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
        """Bring data of major version 1 up to the current minor version.

        Home Assistant refuses a newer major version before calling this. A
        minor version outside the ladder is refused here as well: a newer one
        so that the file is not rewritten under an older version number, an
        older one because its steps were dropped (baseline 7, B.8.12). The
        error leads to the repair issue and never to an empty stock, and the
        file stays as it is. Home Assistant writes the result at once, so it is
        checked first: unusable data is left alone.
        """
        if old_major_version != STORAGE_VERSION or not (
            OLDEST_FORMAT_VERSION <= old_minor_version <= STORAGE_MINOR_VERSION
        ):
            raise StorageUnreadableError(
                f"Unsupported storage version {old_major_version}.{old_minor_version}"
                + (
                    f": versions before {OLDEST_FORMAT_VERSION} can no longer be "
                    "read, restore it with release 0.12.5"
                    if old_minor_version < OLDEST_FORMAT_VERSION
                    else ""
                )
            )
        if isinstance(old_data, dict):
            old_data = upgrade(old_data, old_minor_version)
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

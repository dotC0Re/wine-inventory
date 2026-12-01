"""Persistence in Home Assistant's .storage directory (B.4).

The data is part of every Home Assistant backup. It is written atomically and
immediately, and it survives the removal of the integration.
"""

from __future__ import annotations

import os
from typing import Any, Final

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .inventory import Inventory, InventoryError

STORAGE_KEY: Final = "wine_inventory.data"
STORAGE_KEY_PRE_RESTORE: Final = "wine_inventory.pre_restore"
STORAGE_VERSION: Final = 1


class StorageUnreadableError(Exception):
    """Stored data exists but cannot be used."""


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
        super().__init__(hass, STORAGE_VERSION, key, atomic_writes=True)
        self._failure: Exception | None = None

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
            return None if data is None else Inventory.from_dict(data)
        except Exception as err:
            # Broken file, foreign structure or newer version: all unusable.
            raise StorageUnreadableError(str(err)) from err

    async def async_save(self, stock: Inventory) -> None:
        """Write the stock."""
        await self._data.async_save_checked(stock.as_dict())

    async def async_save_pre_restore(self, stock: Inventory) -> None:
        """Keep the stock that a restore is about to replace."""
        await self._pre_restore.async_save_checked(stock.as_dict())

"""Export and restore of the whole stock (B.8.8, B.8.12)."""

from __future__ import annotations

import base64
import json
import zlib
from typing import TYPE_CHECKING, Any

from .errors import _invalid
from .model import (
    EXPORT_FORMAT_VERSION,
    MAX_RESTORE_BYTES,
    RESTORE_CHUNK,
    AcquisitionEntry,
    ConsumptionEntry,
    OpenedRecord,
    Wine,
)
from .validation import _is_int, _validate_wine_list, fill_entry_values, validate_log

if TYPE_CHECKING:
    from .inventory import Inventory


def export_json(inventory: Inventory) -> str:
    """Return the stock in export format 7 (B.8.12)."""
    return json.dumps(
        {
            "format_version": EXPORT_FORMAT_VERSION,
            "wines": list(inventory.wines.values()),
            "consumption": inventory.consumption,
            "archive": list(inventory.archive.values()),
            "acquisitions": inventory.acquisitions,
            "opened": inventory.opened,
        },
        ensure_ascii=False,
        indent=2,
    )


def unpack_export(payload: Any) -> str:
    """Return the export text of a ``json_gzip`` payload (B.8.8, H3).

    The payload is base64 of gzip-compressed UTF-8 text. The text is inflated
    in bounded chunks and refused beyond ``MAX_RESTORE_BYTES``, so that a small
    payload cannot fill the memory.
    """
    bad = _invalid("restore_bad_encoding", "Backup: not valid gzip in base64.")
    if not isinstance(payload, str):
        raise bad
    try:
        compressed = base64.b64decode(payload, validate=True)
        inflater = zlib.decompressobj(wbits=zlib.MAX_WBITS | 16)
        parts: list[bytes] = []
        size = 0
        pending = compressed
        while not inflater.eof:
            chunk = inflater.decompress(pending, RESTORE_CHUNK)
            pending = inflater.unconsumed_tail
            size += len(chunk)
            if size > MAX_RESTORE_BYTES:
                raise _invalid(
                    "restore_too_large",
                    "Backup: more than 64 MiB after decompressing.",
                    maximum=MAX_RESTORE_BYTES // 2**20,
                )
            parts.append(chunk)
            if not chunk and not pending:
                break
        if not inflater.eof or inflater.unused_data:
            raise bad
        return b"".join(parts).decode("utf-8")
    except (ValueError, zlib.error, UnicodeError) as err:
        # binascii.Error is a ValueError, and so is the UnicodeError.
        raise bad from err


def _reject_constant(value: str) -> None:
    raise ValueError(f"{value} is not valid JSON")


def parse_export(
    text: Any,
) -> tuple[
    dict[str, Wine],
    list[ConsumptionEntry],
    dict[str, Wine],
    list[AcquisitionEntry],
    list[OpenedRecord],
]:
    """Validate a whole export document.

    Return wines, log, archive, acquisitions and opened bottles.

    Formats 1 and 2 have no log and no archive, format 3 no archive and no
    entry values: the log and the archive come back empty, or the values are
    filled from the wines like in the migration (B.8.8). Formats before 5 have
    no reservations and no users (B.8.9), formats before 6 no acquisition log
    (B.8.10), formats before 7 no tags and no opened bottles (B.8.12): the
    tags come back empty, the opened bottles as an empty list.
    """
    if not isinstance(text, str):
        raise _invalid("backup_not_text", "Backup: JSON text required.")
    try:
        document = json.loads(text, parse_constant=_reject_constant)
    except (ValueError, RecursionError) as err:
        raise _invalid("backup_not_json", "Backup: not valid JSON.") from err
    if not isinstance(document, dict) or not (
        {"format_version", "wines"}
        <= set(document)
        <= {
            "format_version",
            "wines",
            "consumption",
            "archive",
            "acquisitions",
            "opened",
        }
    ):
        raise _invalid("backup_unknown_format", "Backup: unknown format.")
    version = document["format_version"]
    if not _is_int(version) or not 1 <= version <= EXPORT_FORMAT_VERSION:
        raise _invalid(
            "backup_unsupported_version",
            "Backup: this format version is not supported.",
        )
    if (
        ("consumption" in document) != (version >= 3)
        or ("archive" in document) != (version >= 4)
        or ("acquisitions" in document) != (version >= 6)
        or ("opened" in document) != (version >= 7)
    ):
        raise _invalid("backup_unknown_format", "Backup: unknown format.")
    wines = _validate_wine_list(document["wines"], version=version)
    if version < 3:
        return wines, [], {}, [], []
    log = document["consumption"]
    if version == 3:
        log = fill_entry_values(log, {i: w["value_cents"] for i, w in wines.items()})
    entries, archive, acquisitions, opened = validate_log(
        wines,
        log,
        document.get("archive", []),
        document.get("acquisitions", []),
        document.get("opened", []),
        version=version,
    )
    return wines, entries, archive, acquisitions, opened

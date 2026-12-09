"""One upgrade chain from an older version of a document to the current one.

The storage minor version and the export format are one ladder (B.8.12). Format
7 is the baseline: a document of an older version is refused (see
``OLDEST_FORMAT_VERSION`` in ``model.py``), because the stock in production was
already at 7 when the older steps were dropped.

The chain stays as a mechanism. To add version 8:

1. Write ``_to_8(document) -> Document``. It adds what version 8 adds and
   nothing else, and returns a new document.
2. Append it to ``_STEPS``.
3. Raise ``EXPORT_FORMAT_VERSION`` in ``model.py``; the storage minor version
   follows. If version 8 adds a top-level section, add it to ``SECTION_SINCE``.
4. Pin the step with a test of a version 7 document.

Until 1.0.0 every schema change adds a step. From 1.0.0 on the schema is stable
and the steps are kept permanently.

``upgrade`` runs the steps from the version of a document up to the current
one. It never fails on the content of an item; only the sections of the
document are checked at once. After the chain the document is validated once,
with the current rules. A helper like ``_wines`` that adds a field to items may
mark an item that already has the field with ``_REFUSED``, so that this
validation reports an unknown field at the place where it reaches the item.
"""

from __future__ import annotations

from collections.abc import Callable, Mapping
from typing import Any, Final

from .errors import _invalid
from .model import OLDEST_FORMAT_VERSION

# The version that is the baseline of the chain (B.8.12).
OLDEST_VERSION: Final = OLDEST_FORMAT_VERSION
# The sections every document of the baseline has.
BASELINE_SECTIONS: Final = ("consumption", "archive", "acquisitions", "opened")
# The first version that has a section added after the baseline.
SECTION_SINCE: Final[dict[str, int]] = {}
# A key of no version: it makes the validation name the item's fields unknown.
_REFUSED: Final = "not_in_this_version"

Document = dict[str, Any]


def _with_fields(items: Any, fields: Mapping[str, Any]) -> Any:
    """Add fields to every object of a list; mark one that already has them.

    Anything that is not a list of objects is returned unchanged, to be rejected
    by the validation.
    """
    if not isinstance(items, list):
        return items
    return [
        (
            {**item, _REFUSED: True}
            if fields.keys() & item.keys()
            else {**item, **fields}
        )
        if isinstance(item, dict)
        else item
        for item in items
    ]


def _wines(document: Document, fields: Mapping[str, Any]) -> Document:
    """Add fields to the wines and the archive (the archive holds wines too)."""
    return {
        **document,
        "wines": _with_fields(document.get("wines"), fields),
        "archive": _with_fields(document.get("archive"), fields),
    }


def _to_8(document: Document) -> Document:
    """Version 8 (0.16.0): the wine field ``counted_at``, ``null`` until counted."""
    return _wines(document, {"counted_at": None})


# The step to version 8, 9 and so on up to the current version.
_STEPS: Final[tuple[Callable[[Document], Document], ...]] = (_to_8,)


def upgrade(document: Document, version: int) -> Document:
    """Return a document of ``version`` in the current shape.

    A version below the baseline is ``backup_too_old``. A section that its
    version did not have, or that it lacks although it had it, is
    ``backup_unknown_format``. Other keys of the document are kept.
    """
    if version < OLDEST_VERSION:
        raise _invalid(
            "backup_too_old",
            f"Backup: format {version} comes from a version before 0.11.0 and "
            "can no longer be restored. Restore it with release 0.12.5 and "
            "export again.",
            version=version,
        )
    for section in BASELINE_SECTIONS:
        if section not in document:
            raise _invalid("backup_unknown_format", "Backup: unknown format.")
    for section, since in SECTION_SINCE.items():
        if (section in document) != (version >= since):
            raise _invalid("backup_unknown_format", "Backup: unknown format.")
    for step in _STEPS[version - OLDEST_VERSION :]:
        document = step(document)
    return document

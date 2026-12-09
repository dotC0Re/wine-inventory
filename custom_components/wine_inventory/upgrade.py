"""One upgrade chain from an older version of a document to the current one.

The storage minor version and the export format are one ladder (B.8.5 to
B.8.12): version 2 adds the storage place, 3 the consumption log, 4 the archive
and the value and rating of every entry, 5 the reservation of every wine and the
user of every entry, 6 the acquisition log, 7 the tags of every wine and the
opened bottles. A step adds what its version added and nothing else.

``upgrade`` runs the steps from the version of a document up to the current
one. It never fails on the content of an item: a wine or an entry that has a
key its version did not have is marked so that the validation of the current
shape reports it as an unknown field, at the place where that validation
reaches the item. Only the sections of the document are checked at once. After
the chain the document is validated once, with the current rules.
"""

from __future__ import annotations

from collections.abc import Callable, Mapping
from typing import Any, Final

from .errors import _invalid

# The first version that has each section of the document.
SECTION_SINCE: Final = {"consumption": 3, "archive": 4, "acquisitions": 6, "opened": 7}
# A key of no version: it makes the validation name the item's fields unknown.
_REFUSED: Final = "not_in_this_version"
_UNRESERVED: Final = {"reserved": 0, "reserved_note": None}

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
    """Add fields to the wines and, where the document has one, the archive."""
    changed = {"wines": _with_fields(document.get("wines"), fields)}
    if "archive" in document:
        changed["archive"] = _with_fields(document["archive"], fields)
    return {**document, **changed}


def fill_entry_values(entries: Any, wine_values: Mapping[str, Any]) -> Any:
    """Add the fields that predate version 4 to entries (B.8.8).

    ``value_cents`` is the current value of the entry's wine unless the entry
    has one, ``rating`` is ``None`` unless the entry has one.
    """
    if not isinstance(entries, list):
        return entries
    return [
        {
            **entry,
            "value_cents": (
                entry["value_cents"]
                if "value_cents" in entry
                else wine_values.get(entry.get("wine_id"))
            ),
            "rating": entry.get("rating"),
        }
        if isinstance(entry, dict) and isinstance(entry.get("wine_id"), str)
        else entry
        for entry in entries
    ]


def _to_2(document: Document) -> Document:
    return _wines(document, {"location": None})


def _to_3(document: Document) -> Document:
    return {**document, "consumption": []}


def _to_4(document: Document) -> Document:
    wines = document.get("wines")
    values = (
        {
            wine.get("id"): wine.get("value_cents")
            for wine in wines
            if isinstance(wine, dict) and isinstance(wine.get("id"), str)
        }
        if isinstance(wines, list)
        else {}
    )
    return {
        **document,
        "consumption": fill_entry_values(document.get("consumption"), values),
        "archive": [],
    }


def _to_5(document: Document) -> Document:
    return {
        **_wines(document, _UNRESERVED),
        "consumption": _with_fields(document.get("consumption"), {"user_id": None}),
    }


def _to_6(document: Document) -> Document:
    return {**document, "acquisitions": []}


def _to_7(document: Document) -> Document:
    return {**_wines(document, {"tags": []}), "opened": []}


# The step to version 2, 3 and so on up to the current version.
_STEPS: Final[tuple[Callable[[Document], Document], ...]] = (
    _to_2,
    _to_3,
    _to_4,
    _to_5,
    _to_6,
    _to_7,
)


def upgrade(document: Document, version: int) -> Document:
    """Return a document of ``version`` in the current shape.

    A section that its version did not have, or that it lacks although it had
    it, is ``backup_unknown_format``. Other keys of the document are kept.
    """
    for section, since in SECTION_SINCE.items():
        if (section in document) != (version >= since):
            raise _invalid("backup_unknown_format", "Backup: unknown format.")
    for step in _STEPS[max(version, 1) - 1 :]:
        document = step(document)
    return document

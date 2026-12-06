"""Build the private wine database for *Complete with AI* (spec B.8.6, part 4).

The result is one SQLite file that the integration reads at
``<config>/wine_inventory/knowledge.sqlite``. It is built on your own computer
from datasets that you download yourself; it is for private use and never
belongs in the repository. Standard library only.

Supported inputs (each optional, give at least one):

- ``--xwines``: ``XWines_Full_100K_wines.csv`` (or the slim/test file) from
  the X-Wines project (github.com/rogerioxavier/X-Wines, CC0 per its
  repository): wines with winery, region, grapes and food pairing.
- ``--pdo``: ``PDO_wine_data_IT_FR.csv`` (Candiago et al., Data in Brief 2024,
  figshare 25393261): appellations of Italy and France with permitted grapes.
- ``--winemag``: ``winemag-data-130k-v2.csv`` (Kaggle "Wine Reviews",
  CC BY-NC-SA 4.0): wines with winery, variety, province and, where the review
  says so, a drinking window. Files without the ``title`` and ``winery``
  columns (for example the Hugging Face mirror) are skipped: without them the
  windows cannot be tied to a wine and vintage.

Example::

    python scripts/knowledge/build_local_db.py \\
        --xwines XWines_Full_100K_wines.csv --pdo PDO_wine_data_IT_FR.csv \\
        --out knowledge.sqlite

Then copy ``knowledge.sqlite`` to ``<config>/wine_inventory/`` and restart
Home Assistant.
"""

from __future__ import annotations

import argparse
import ast
import csv
import datetime
import importlib
import re
import sqlite3
import sys
import types
from collections.abc import Iterator
from pathlib import Path
from typing import Any

PACKAGE_DIR = (
    Path(__file__).resolve().parents[2] / "custom_components" / "wine_inventory"
)


def _knowledge_module() -> types.ModuleType:
    """Import ``knowledge.py`` without Home Assistant.

    The package's ``__init__`` needs Home Assistant; registering an empty
    package first lets ``knowledge`` and ``inventory`` load on their own.
    """
    name = "_wine_inventory_build"
    if name not in sys.modules:
        package = types.ModuleType(name)
        package.__path__ = [str(PACKAGE_DIR)]
        sys.modules[name] = package
    return importlib.import_module(f"{name}.knowledge")


knowledge = _knowledge_module()
fold_text = knowledge.fold_text
LOCAL_DB_SCHEMA = knowledge.LOCAL_DB_SCHEMA

csv.field_size_limit(10_000_000)

XWINES_TYPES = {
    "red": "red",
    "white": "white",
    "rosé": "rose",
    "rose": "rose",
    "sparkling": "sparkling",
    "dessert": "dessert",
    "dessert/port": "fortified",
}
COUNTRIES = {"IT": "Italy", "FR": "France"}
COLOURS = {"white": "white", "red": "red", "rosé": "rose", "rose": "rose"}
# OIV colour suffixes after a variety name: B, N, G, Rs, Rg.
OIV_COLOUR = re.compile(r"\s+(B|N|G|Rs|Rg)\.?$")
YEAR = r"((?:19|20)\d\d)"
VINTAGE_IN_TITLE = re.compile(rf"\b{YEAR}\b")
WINDOW_RANGE = re.compile(
    rf"\b(?:drink|best|enjoy)\b[^.]*?\b{YEAR}\s*[-–—]\s*{YEAR}", re.I
)
WINDOW_FROM = re.compile(rf"\b(?:drink|best|enjoy) (?:from|after)\b[^.\d]*{YEAR}", re.I)
WINDOW_HOLD = re.compile(rf"\b(?:hold|cellar) (?:until|till)\b[^.\d]*{YEAR}", re.I)
WINDOW_UNTIL = re.compile(rf"\b(?:through|until|till|by)\b[^.\d]*{YEAR}", re.I)


def _text(value: Any) -> str | None:
    text = " ".join(str(value or "").split())
    return text or None


def _literal_list(value: str) -> list[str]:
    """Parse a Python-style list such as ``['Merlot', 'Syrah']`` safely."""
    try:
        parsed = ast.literal_eval(value)
    except ValueError, SyntaxError:
        return []
    if not isinstance(parsed, list):
        return []
    return [str(item).strip() for item in parsed if str(item).strip()]


def _rows(path: Path, delimiter: str = ",") -> Iterator[dict[str, str]]:
    with path.open(encoding="utf-8-sig", newline="") as handle:
        yield from csv.DictReader(handle, delimiter=delimiter)


def read_xwines(path: Path) -> Iterator[dict[str, Any]]:
    """One record per wine; X-Wines lists vintages but no windows."""
    for row in _rows(path):
        name = _text(row.get("WineName"))
        if not name:
            continue
        yield {
            "producer": _text(row.get("WineryName")),
            "name": name,
            "vintage": None,
            "country": _text(row.get("Country")),
            "region": _text(row.get("RegionName")),
            "appellation": None,
            "grape": ", ".join(_literal_list(row.get("Grapes", ""))) or None,
            "wine_type": XWINES_TYPES.get((row.get("Type") or "").strip().lower()),
            "drink_from": None,
            "drink_until": None,
            "pairing": ", ".join(_literal_list(row.get("Harmonize", ""))) or None,
        }


def _varieties(value: str | None) -> list[str]:
    return [
        OIV_COLOUR.sub("", part.strip()).strip()
        for part in (value or "").split(";")
        if part.strip()
    ]


def read_pdo(path: Path) -> list[dict[str, Any]]:
    """One appellation per PDO, with the main varieties of all its wines."""
    appellations: dict[str, dict[str, Any]] = {}
    for row in _rows(path, delimiter=";"):
        name = _text(row.get("PDOnam"))
        if not name:
            continue
        entry = appellations.setdefault(
            row.get("PDOid") or name,
            {
                "name": name,
                "country": COUNTRIES.get((row.get("Country") or "").strip()),
                "grapes": {},
                "wine_types": {},
            },
        )
        for variety in _varieties(row.get("Main_var")):
            entry["grapes"][variety] = None
        category = (row.get("Category") or "").lower()
        if "sparkling" in category:
            entry["wine_types"]["sparkling"] = None
        elif "liqueur" in category:
            entry["wine_types"]["fortified"] = None
        colour = COLOURS.get((row.get("Color") or "").strip().lower())
        if colour and "sparkling" not in category:
            entry["wine_types"][colour] = None
    return [
        {
            "name": entry["name"],
            "country": entry["country"],
            "grapes": ", ".join(entry["grapes"]) or None,
            "wine_types": ", ".join(entry["wine_types"]) or None,
        }
        for entry in appellations.values()
    ]


def review_window(
    description: str, vintage: int | None
) -> tuple[int | None, int | None]:
    """Read a drinking window from a review text; both years or none."""
    if vintage is None:
        return None, None
    start = end = None
    if match := WINDOW_RANGE.search(description):
        start, end = int(match.group(1)), int(match.group(2))
    else:
        if match := WINDOW_FROM.search(description) or WINDOW_HOLD.search(description):
            start = int(match.group(1))
        if match := WINDOW_UNTIL.search(description):
            end = int(match.group(1))
        if (
            end is not None
            and start is None
            and re.search(r"\bdrink now\b", description, re.I)
        ):
            # "Drink now through 2022": the review is from the year before or so.
            start = vintage
        if start is not None and end is None:
            return None, None
    if start is None or end is None or not vintage <= start <= end <= vintage + 100:
        return None, None
    return start, end


def read_winemag(path: Path) -> Iterator[dict[str, Any]]:
    """Wine Enthusiast reviews in the original Kaggle layout."""
    rows = _rows(path)
    first = next(rows, None)
    if first is None or "title" not in first or "winery" not in first:
        print(
            f"Skipped {path.name}: it has no title and winery columns.", file=sys.stderr
        )
        return
    for row in [first, *rows]:
        title = _text(row.get("title"))
        if not title:
            continue
        match = VINTAGE_IN_TITLE.search(title)
        vintage = int(match.group(1)) if match else None
        start, end = review_window(row.get("description") or "", vintage)
        region = ", ".join(
            part
            for part in (_text(row.get("province")), _text(row.get("region_1")))
            if part
        )
        yield {
            "producer": _text(row.get("winery")),
            "name": title,
            "vintage": vintage,
            "country": _text(row.get("country")),
            "region": region or None,
            "appellation": _text(row.get("region_1")),
            "grape": _text(row.get("variety")),
            "wine_type": None,
            "drink_from": start,
            "drink_until": end,
            "pairing": None,
        }


WINE_COLUMNS = (
    "source",
    "producer",
    "name",
    "vintage",
    "country",
    "region",
    "appellation",
    "grape",
    "wine_type",
    "drink_from",
    "drink_until",
    "pairing",
)


def build(
    out: Path,
    *,
    xwines: Path | None = None,
    pdo: Path | None = None,
    winemag: Path | None = None,
    retrieved: str | None = None,
) -> dict[str, int]:
    """Write a fresh database to ``out`` and return the row counts."""
    retrieved = retrieved or datetime.date.today().isoformat()
    temporary = out.with_name(out.name + ".tmp")
    temporary.unlink(missing_ok=True)
    counts = {"wines": 0, "appellations": 0}
    conn = sqlite3.connect(temporary)
    try:
        conn.executescript(LOCAL_DB_SCHEMA)
        wine_sources = (
            ("x-wines", xwines, read_xwines),
            ("winemag", winemag, read_winemag),
        )
        for source, path, reader in wine_sources:
            if path is None:
                continue
            added = 0
            for record in reader(path):
                cursor = conn.execute(
                    f"INSERT INTO wines ({', '.join(WINE_COLUMNS)}) "  # noqa: S608
                    f"VALUES ({', '.join('?' for _ in WINE_COLUMNS)})",
                    (source, *(record[column] for column in WINE_COLUMNS[1:])),
                )
                conn.execute(
                    "INSERT INTO wines_fts (rowid, producer, name) VALUES (?, ?, ?)",
                    (
                        cursor.lastrowid,
                        fold_text(record["producer"]),
                        fold_text(record["name"]),
                    ),
                )
                added += 1
            if added:
                conn.execute(
                    "INSERT INTO sources (source, file_name, retrieved) "
                    "VALUES (?, ?, ?)",
                    (source, path.name, retrieved),
                )
            counts["wines"] += added
        if pdo is not None:
            conn.execute(
                "INSERT INTO sources (source, file_name, retrieved) VALUES (?, ?, ?)",
                ("pdo-it-fr", pdo.name, retrieved),
            )
            for entry in read_pdo(pdo):
                conn.execute(
                    "INSERT INTO appellations (name, country, grapes, wine_types) "
                    "VALUES (?, ?, ?, ?)",
                    (
                        entry["name"],
                        entry["country"],
                        entry["grapes"],
                        entry["wine_types"],
                    ),
                )
                counts["appellations"] += 1
        conn.commit()
        conn.execute("VACUUM")
    finally:
        conn.close()
    temporary.replace(out)
    return counts


def main(argv: list[str] | None = None) -> int:
    """Command line entry point."""
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--xwines", type=Path, help="X-Wines wines CSV")
    parser.add_argument("--pdo", type=Path, help="PDO_wine_data_IT_FR.csv")
    parser.add_argument(
        "--winemag", type=Path, help="winemag-data-130k-v2.csv (Kaggle)"
    )
    parser.add_argument("--out", type=Path, default=Path("knowledge.sqlite"))
    parser.add_argument("--retrieved", help="download date (default: today)")
    args = parser.parse_args(argv)
    if not (args.xwines or args.pdo or args.winemag):
        parser.error("give at least one of --xwines, --pdo, --winemag")
    counts = build(
        args.out,
        xwines=args.xwines,
        pdo=args.pdo,
        winemag=args.winemag,
        retrieved=args.retrieved,
    )
    print(f"{args.out}: {counts['wines']} wines, {counts['appellations']} appellations")
    return 0


if __name__ == "__main__":
    sys.exit(main())

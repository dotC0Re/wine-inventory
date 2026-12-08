"""Turn an own panel export into eval cases for the "Complete with AI" runner.

Usage::

    python scripts/eval/cases_from_export.py EXPORT.json [--out PATH]

The default output is ``.dev/eval/own-cases.json`` (``.dev/`` is gitignored).
Each wine with a name becomes a case in the format of ``docs/eval``
(case file version 2: every region part is a group of accepted alternatives).
The reference is derived from the stock itself: wine type, grape, region and a
drinking window. A window is used only when it was entered by hand or taken
from a source text; windows the AI estimated are never references (circular).

Privacy rule: the output holds personal wine stock. It must never be committed
or published, so the script refuses an output path inside the repository
unless it is below ``.dev/``.

Run the eval in the development instance whose stock does NOT contain these
wines. Otherwise the "own entries" context of the enrich call leaks the answer
and the result says nothing about the AI.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_OUT = REPO_ROOT / ".dev" / "eval" / "own-cases.json"
NOTE = (
    "Private eval cases from an own export. Check every reference by hand "
    "before use; grape and region may come from earlier AI suggestions. "
    "Never commit this file."
)


def _fold(text: str) -> str:
    """Lower-case, strip accents and collapse whitespace."""
    decomposed = unicodedata.normalize("NFKD", text)
    stripped = "".join(c for c in decomposed if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", stripped).strip().lower()


def _parts(text: Any, separators: str) -> list[str]:
    if not isinstance(text, str):
        return []
    folded = (_fold(p) for p in re.split(f"[{separators}]", text))
    return [p for p in folded if p]


def _year(value: Any) -> int | None:
    return value if isinstance(value, int) and not isinstance(value, bool) else None


def _case(wine: dict[str, Any]) -> dict[str, Any] | None:
    name = wine.get("name")
    if not isinstance(name, str) or not name.strip():
        return None
    producer = wine.get("producer")
    producer = producer.strip() if isinstance(producer, str) else ""
    vintage = _year(wine.get("vintage"))
    kind = wine.get("vintage_kind", "known" if vintage is not None else "unknown")
    wine_type = wine.get("wine_type")
    window = None
    if wine.get("maturity_source") in ("manual", "source_text"):
        start, end = _year(wine.get("drink_from")), _year(wine.get("drink_until"))
        if start is not None and end is not None:
            window = [start, end]
    reference = {
        "wine_type": wine_type if wine_type not in (None, "", "unknown") else None,
        "grape": _parts(wine.get("grape"), ",/"),
        "region": [[p] for p in _parts(wine.get("region"), ",")],
        "window": window,
    }
    if not (
        reference["wine_type"]
        or reference["grape"]
        or reference["region"]
        or reference["window"]
    ):
        return None
    return {
        "set": "own",
        "wine": {
            "name": name.strip(),
            "producer": producer or None,
            "vintage": vintage if kind == "known" else None,
        },
        "reference": reference,
    }


def convert(data: dict[str, Any]) -> tuple[list[dict[str, Any]], dict[str, int]]:
    """Return the eval cases and the counts for an export document."""
    version = data.get("format_version") if isinstance(data, dict) else None
    if (
        isinstance(version, bool)
        or version not in (1, 2, 3, 4, 5, 6)
        or not isinstance(data.get("wines"), list)
    ):
        raise ValueError("Unsupported export: format_version 1 to 6 required.")
    cases: list[dict[str, Any]] = []
    seen: set[tuple[Any, ...]] = set()
    skipped = 0
    for wine in data["wines"]:
        case = _case(wine) if isinstance(wine, dict) else None
        if case is None:
            skipped += 1
            continue
        w = case["wine"]
        key = (w["name"], w["producer"], w["vintage"])
        if key in seen:
            skipped += 1
            continue
        seen.add(key)
        cases.append(case)
    counts = {
        "cases": len(cases),
        "window": sum(1 for c in cases if c["reference"]["window"]),
        "grape": sum(1 for c in cases if c["reference"]["grape"]),
        "region": sum(1 for c in cases if c["reference"]["region"]),
        "skipped": skipped,
    }
    return cases, counts


def _check_out(path: Path) -> None:
    resolved = path.resolve()
    inside = resolved.is_relative_to(REPO_ROOT)
    if inside and not resolved.is_relative_to(REPO_ROOT / ".dev"):
        raise ValueError(
            f"Refusing to write inside the repository outside .dev/: {resolved}"
        )


def main(argv: list[str] | None = None) -> int:
    """Run the converter and return the exit code."""
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("export", type=Path, help="JSON export of the panel")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    args = parser.parse_args(argv)
    try:
        _check_out(args.out)
        data = json.loads(args.export.read_text(encoding="utf-8"))
        cases, counts = convert(data)
    except (OSError, ValueError) as err:
        print(f"error: {err}", file=sys.stderr)
        return 2
    args.out.parent.mkdir(parents=True, exist_ok=True)
    document = {"version": 2, "note": NOTE, "cases": cases}
    args.out.write_text(
        json.dumps(document, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    print(
        f"Cases written: {counts['cases']} to {args.out}\n"
        f"  with window: {counts['window']}\n"
        f"  with grape:  {counts['grape']}\n"
        f"  with region: {counts['region']}\n"
        f"  skipped:     {counts['skipped']}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())

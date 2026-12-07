"""Measure the cost of the stored state as the consumption log grows.

Usage (Linux, WSL or the test container, Home Assistant installed)::

    python scripts/bench/storage.py [--wines 200]

For each log size the script builds a valid stored state with the given number
of wines and prints, in milliseconds, the work of one change (copy and
``as_dict``, serialization as Home Assistant's ``Store`` does it, the atomic
write with fsync), the work of a start (parse and validation) and the size of
an unfiltered ``consumption`` answer. The data are synthetic; nothing personal
is read or written. Results and their reading: ``docs/history-concept.md``.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import tempfile
import time
import tracemalloc
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from homeassistant.helpers.json import json_bytes, prepare_save_json  # noqa: E402
from homeassistant.util.file import write_utf8_file_atomic  # noqa: E402

import custom_components.wine_inventory.inventory as inv  # noqa: E402

SIZES = (0, 1_000, 5_000, 10_000, 20_000, 50_000, 100_000, 250_000, 500_000)
REASONS = ("drunk", "gifted", "other")


def make_wine(i: int) -> dict:
    """Return a wine with every text field filled."""
    return {
        "id": str(uuid.uuid4()),
        "name": f"Gran Reserva Example {i}",
        "producer": "Bodegas Example",
        "vintage": 2000 + i % 25,
        "vintage_kind": "known",
        "wine_type": "red",
        "bottle_size_ml": 750,
        "quantity": 2,
        "value_cents": 1500,
        "drink_from": 2020,
        "drink_until": 2030,
        "maturity_source": "ai_estimate",
        "region": "Spain, Rioja",
        "grape": "Tempranillo, Graciano",
        "note": "Value: purchase price per bottle from the invoice.",
        "location": "Cellar",
        "added_at": "2026-12-06T11:39:34.373640+00:00",
        "updated_at": "2026-12-06T11:44:06.702148+00:00",
    }


def make_entry(wine_id: str, k: int) -> dict:
    """Return a consumption entry; every fourth one has a note."""
    return {
        "id": str(uuid.uuid4()),
        "wine_id": wine_id,
        "at": "2026-12-07T18:13:58.334645+00:00",
        "count": 1,
        "reason": REASONS[k % 3],
        "note": "For a birthday dinner" if k % 4 == 0 else None,
    }


def best_ms(fn, repeat: int = 3):
    """Return the fastest of ``repeat`` runs in ms and the last result."""
    best = float("inf")
    out = None
    for _ in range(repeat):
        start = time.perf_counter()
        out = fn()
        best = min(best, (time.perf_counter() - start) * 1000)
    return best, out


def measure(size: int, wines: list[dict], path: str) -> str:
    """Return the table row for a log of ``size`` entries."""
    data = {
        "revision": 1,
        "wines": wines,
        "consumption": [
            make_entry(wines[k % len(wines)]["id"], k) for k in range(size)
        ],
    }
    tracemalloc.start()
    stock = inv.Inventory.from_dict(data)
    ram = tracemalloc.get_traced_memory()[0] / 2**20
    tracemalloc.stop()
    t_copy, plain = best_ms(lambda: stock.copy().as_dict())
    stored = {
        "version": 1,
        "minor_version": 3,
        "key": "wine_inventory.data",
        "data": plain,
    }
    t_ser, (mode, blob) = best_ms(lambda: prepare_save_json(stored))
    t_write, _ = best_ms(lambda: write_utf8_file_atomic(path, blob, False, mode=mode))
    t_parse, parsed = best_ms(lambda: json.loads(Path(path).read_bytes()))
    t_val, _ = best_ms(lambda: inv.Inventory.from_dict(parsed["data"]), 1)
    t_answer, answer = best_ms(
        lambda: json_bytes({"revision": 1, "entries": stock.consumption_entries()})
    )
    return (
        f"{size:>7} | {len(blob) / 1024:>8.0f} | {t_copy:>7.1f} | "
        f"{t_ser:>12.1f} | {t_write:>8.1f} | {t_parse:>8.1f} | "
        f"{t_val:>11.1f} | {t_answer:>6.1f} / {len(answer) / 1024:>6.0f} | "
        f"{ram:>7.1f}"
    )


def main() -> None:
    """Print one table row per log size."""
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--wines", type=int, default=200)
    args = parser.parse_args()

    inv.MAX_CONSUMPTION = 10**9  # lift the cap for the measurement
    wines = [make_wine(i) for i in range(args.wines)]
    path = os.path.join(tempfile.mkdtemp(), "wine_inventory.data")
    print(f"wines={args.wines}")
    print(
        "entries | file KiB | copy ms | serialize ms | write ms | "
        "parse ms | validate ms | answer ms / KiB | RAM MiB"
    )
    for size in SIZES:
        print(measure(size, wines, path))


if __name__ == "__main__":
    main()

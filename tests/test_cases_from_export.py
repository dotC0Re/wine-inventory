"""Tests for the converter from an own export to eval cases."""

from __future__ import annotations

import importlib.util
import json
from pathlib import Path

SCRIPT = (
    Path(__file__).resolve().parents[1] / "scripts" / "eval" / "cases_from_export.py"
)


def _tool():
    spec = importlib.util.spec_from_file_location("cases_from_export", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _wine(**kw):
    base = {
        "name": "Testgut Riesling",
        "producer": "Testgut",
        "vintage": 2020,
        "vintage_kind": "known",
        "wine_type": "white",
        "region": "Deutschland, Mosel",
        "grape": "Riesling / Grüner  Veltliner, Sémillon",
        "drink_from": 2022,
        "drink_until": 2030,
        "maturity_source": "manual",
    }
    base.update(kw)
    return base


def test_convert_format_2() -> None:
    cases, counts = _tool().convert({"format_version": 2, "wines": [_wine()]})
    assert cases == [
        {
            "set": "own",
            "wine": {
                "name": "Testgut Riesling",
                "producer": "Testgut",
                "vintage": 2020,
            },
            "reference": {
                "wine_type": "white",
                "grape": ["riesling", "gruner veltliner", "semillon"],
                "region": [["deutschland"], ["mosel"]],
                "window": [2022, 2030],
            },
        }
    ]
    assert counts == {"cases": 1, "window": 1, "grape": 1, "region": 1, "skipped": 0}


def test_window_sources_and_unknowns() -> None:
    wines = [
        _wine(name="A", maturity_source="ai_estimate"),
        _wine(name="B", maturity_source="source_text"),
        _wine(name="C", vintage=None, vintage_kind="nv", wine_type="unknown"),
    ]
    cases, _ = _tool().convert({"format_version": 1, "wines": wines})
    assert cases[0]["reference"]["window"] is None
    assert cases[1]["reference"]["window"] == [2022, 2030]
    assert cases[2]["wine"]["vintage"] is None
    assert cases[2]["reference"]["wine_type"] is None


def test_skip_empty_and_duplicates() -> None:
    bare = {"name": "Bare", "wine_type": "unknown", "maturity_source": "unknown"}
    wines = [_wine(), _wine(), _wine(name=" "), bare]
    cases, counts = _tool().convert({"format_version": 2, "wines": wines})
    assert len(cases) == 1
    assert counts["skipped"] == 3


def test_unknown_version_exit_code(tmp_path: Path) -> None:
    src = tmp_path / "e.json"
    src.write_text(json.dumps({"format_version": 3, "wines": []}), encoding="utf-8")
    assert _tool().main([str(src), "--out", str(tmp_path / "o.json")]) == 2


def test_main_writes_file(tmp_path: Path, capsys) -> None:
    src = tmp_path / "e.json"
    src.write_text(
        json.dumps({"format_version": 2, "wines": [_wine()]}), encoding="utf-8"
    )
    out = tmp_path / "sub" / "o.json"
    assert _tool().main([str(src), "--out", str(out)]) == 0
    doc = json.loads(out.read_text(encoding="utf-8"))
    assert doc["version"] == 2 and len(doc["cases"]) == 1
    assert out.read_text(encoding="utf-8").endswith("}\n")
    assert "Cases written: 1" in capsys.readouterr().out


def test_out_inside_repo_refused(tmp_path: Path) -> None:
    tool = _tool()
    src = tmp_path / "e.json"
    src.write_text(json.dumps({"format_version": 2, "wines": []}), encoding="utf-8")
    bad = tool.REPO_ROOT / "docs" / "eval" / "own-cases-test.json"
    assert tool.main([str(src), "--out", str(bad)]) == 2
    assert not bad.exists()

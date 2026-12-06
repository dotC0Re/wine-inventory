"""Tests for the builder of the private wine database (spec B.8.6, part 4)."""

from __future__ import annotations

import importlib.util
import sqlite3
from pathlib import Path

from custom_components.wine_inventory.knowledge import lookup_local_db

SCRIPT = (
    Path(__file__).resolve().parents[1] / "scripts" / "knowledge" / "build_local_db.py"
)


def _builder():
    spec = importlib.util.spec_from_file_location("build_local_db", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


XWINES = (
    "WineID,WineName,Type,Elaborate,Grapes,Harmonize,ABV,Body,Acidity,Code,Country,"
    "RegionID,RegionName,WineryID,WineryName,Website,Vintages\n"
    "1,Wehlener Sonnenuhr Riesling Kabinett,White,Varietal/100%,['Riesling'],"
    "\"['Pork', 'Shellfish']\",8.5,Light-bodied,High,DE,Germany,1,Mosel,1,"
    'Beispielgut,,"[2021, 2020]"\n'
    "2,Tawny Port,Dessert/Port,Assemblage/Blend,"
    "\"['Touriga Nacional', 'Tinta Roriz']\","
    "\"['Cheese']\",20,Full-bodied,Medium,PT,Portugal,2,Douro,2,Exemplo Vinhos,,"
    "\"['N.V.']\"\n"
    "3,,Red,,[],[],13,,,FR,France,3,Bordeaux,3,Nameless,,[]\n"
)

PDO = (
    "﻿Country;PDOid;PDOnam;Registration;WineNam;Color;Category;Main_var;Second_var;"
    "Max_yield_hl;Max_yield_kg;Min_density;Info\n"
    "IT;PDO-IT-1;Barolo;2011;Barolo;Red;Wine;Nebbiolo N;;;;;\n"
    "IT;PDO-IT-1;Barolo;2011;Barolo Riserva;Red;Wine;Nebbiolo N;;;;;\n"
    "FR;PDO-FR-1;Crémant d'Alsace;2011;Crémant d'Alsace;White;Quality sparkling wine;"
    '"Pinot blanc B; Riesling B";;;;;\n'
)

WINEMAG = (
    ",country,description,designation,points,price,province,region_1,region_2,"
    "taster_name,taster_twitter_handle,title,variety,winery\n"
    "0,US,Firm and dark. Drink from 2022 through 2030.,,93,80,California,"
    "Napa Valley,,,,Exampleridge 2016 Cabernet Sauvignon (Napa Valley),"
    "Cabernet Sauvignon,Exampleridge\n"
    "1,US,Fresh and simple. Drink now.,,85,12,California,,,,,"
    "Sample Cellars 2020 Rosé (California),Rosé,Sample Cellars\n"
)


def test_build_and_look_up(tmp_path: Path) -> None:
    """The built file answers the integration's own lookup."""
    builder = _builder()
    (tmp_path / "x.csv").write_text(XWINES, encoding="utf-8")
    (tmp_path / "pdo.csv").write_text(PDO, encoding="utf-8")
    (tmp_path / "wm.csv").write_text(WINEMAG, encoding="utf-8")
    out = tmp_path / "knowledge.sqlite"

    counts = builder.build(
        out,
        xwines=tmp_path / "x.csv",
        pdo=tmp_path / "pdo.csv",
        winemag=tmp_path / "wm.csv",
        retrieved="2026-12-06",
    )

    assert counts == {"wines": 4, "appellations": 2}
    with sqlite3.connect(out) as conn:
        sources = conn.execute("SELECT source, retrieved FROM sources").fetchall()
        port = conn.execute(
            "SELECT wine_type, grape, pairing FROM wines WHERE name = 'Tawny Port'"
        ).fetchone()
        windows = conn.execute(
            "SELECT vintage, drink_from, drink_until FROM wines"
            " WHERE source = 'winemag' ORDER BY id"
        ).fetchall()
        alsace = conn.execute(
            "SELECT grapes, wine_types FROM appellations WHERE name LIKE 'Cr%'"
        ).fetchone()
    assert sorted(sources) == [
        ("pdo-it-fr", "2026-12-06"),
        ("winemag", "2026-12-06"),
        ("x-wines", "2026-12-06"),
    ]
    assert port == ("fortified", "Touriga Nacional, Tinta Roriz", "Cheese")
    assert windows == [(2016, 2022, 2030), (2020, None, None)]
    assert alsace == ("Pinot blanc, Riesling", "sparkling")

    found = lookup_local_db(
        out, "Barolo Riesling Kabinett Wehlener Sonnenuhr", "Beispielgut"
    )
    assert [wine["producer"] for wine in found["wines"]] == ["Beispielgut"]
    assert found["wines"][0]["grape"] == "Riesling"
    assert [entry["name"] for entry in found["appellations"]] == ["Barolo"]


def test_mirror_without_title_is_skipped(tmp_path: Path) -> None:
    """A review file without title and winery adds no wines."""
    builder = _builder()
    (tmp_path / "mirror.csv").write_text(
        "index,country,description,points,price,province,variety\n"
        "1,US,Drink from 2019.,90,20,California,Merlot\n",
        encoding="utf-8",
    )
    counts = builder.build(tmp_path / "k.sqlite", winemag=tmp_path / "mirror.csv")
    assert counts == {"wines": 0, "appellations": 0}


def test_review_window() -> None:
    """Only clear windows within 100 years after the vintage are read."""
    window = _builder().review_window
    assert window("Best 2024–2035.", 2018) == (2024, 2035)
    assert window("Drink now through 2022.", 2018) == (2018, 2022)
    assert window("Drink from 2025.", 2018) == (None, None)
    assert window("Drink from 2022 through 2030.", None) == (None, None)
    assert window("Drink 2010-2012.", 2018) == (None, None)

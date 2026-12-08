"""Wine knowledge for Complete with AI (B.8.6, E-12)."""

import json
import logging
import sqlite3
from pathlib import Path
from typing import Any

import pytest
from homeassistant.auth.const import GROUP_ID_READ_ONLY
from homeassistant.core import HomeAssistant, SupportsResponse

from custom_components.wine_inventory import advice, knowledge
from custom_components.wine_inventory.knowledge import (
    LOCAL_DB_SCHEMA,
    Knowledge,
    NameItem,
    fold_text,
    guard_script,
    load_knowledge,
)

from .test_ai import CLOUD, LOCAL, FakeAITask, configure
from .test_websocket_api import token_for

FIXTURES = Path(__file__).parent / "fixtures" / "knowledge"
SECRET = "Customer no. 4711"


def block(instructions: str, title: str) -> list[dict[str, Any]]:
    """Return the JSON lines of a marked block, or [] when it is missing."""
    begin = f"----- BEGIN {title} -----\n"
    if begin not in instructions:
        return []
    start = instructions.index(begin) + len(begin)
    text = instructions[start : instructions.index(f"\n----- END {title} -----")]
    return [json.loads(line) for line in text.split("\n")]


def completion(**fields: Any) -> dict[str, Any]:
    """An answer to enrich with every field present, years as text."""
    return {
        "producer": "",
        "wine_type": "unknown",
        "region": "",
        "grape": "",
        "drink_from": "",
        "drink_until": "",
        "reason": "",
        **fields,
    }


def wine(**fields: Any) -> dict[str, Any]:
    """A validated wine as ``parse_wine`` returns it."""
    return advice.parse_wine({"name": "Test", **fields})


@pytest.fixture(scope="module")
def know() -> Knowledge:
    """The fixture knowledge."""
    return load_knowledge(FIXTURES)


@pytest.fixture
def fake(hass: HomeAssistant, entry) -> FakeAITask:
    """A fake AI Task."""
    task = FakeAITask()
    hass.services.async_register(
        "ai_task",
        "generate_data",
        task.handle,
        supports_response=SupportsResponse.ONLY,
    )
    hass.states.async_set(LOCAL, "unknown", {"supported_features": 1})
    hass.states.async_set(CLOUD, "unknown", {"supported_features": 3})
    configure(hass, entry, ai_entity=LOCAL, ai_fallback_entity=CLOUD)
    return task


@pytest.fixture
def loaded(entry, know: Knowledge) -> Knowledge:
    """Give the loaded integration the fixture knowledge."""
    entry.runtime_data.knowledge = know
    return know


# --- Loading -------------------------------------------------------------------


def test_missing_files_warn_once_and_are_empty(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    """A missing directory gives an empty knowledge and one warning."""
    with caplog.at_level(logging.WARNING):
        empty = load_knowledge(tmp_path / "nothing")

    assert not (empty.styles or empty.grapes or empty.regions or empty.wineries)
    assert empty.match_styles("Riesling Kabinett") == []
    assert empty.canonical("grape", "Rheinriesling", "en") == "Rheinriesling"
    assert empty.vocabulary("en") == {"grapes": [], "regions": []}
    warnings = [r for r in caplog.records if r.levelno == logging.WARNING]
    assert len(warnings) == 1


def test_invalid_files_are_treated_as_empty(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    """Broken JSON and unknown formats are warned about, not raised."""
    (tmp_path / "styles.json").write_text("{not json", encoding="utf-8")
    (tmp_path / "grapes.json").write_text('{"version": 2}', encoding="utf-8")
    (tmp_path / "regions.json").write_text('["a"]', encoding="utf-8")
    with caplog.at_level(logging.WARNING):
        empty = load_knowledge(tmp_path)

    assert not (empty.styles or empty.grapes or empty.regions)
    assert "styles.json is unreadable" in caplog.text
    assert "grapes.json has an unknown format" in caplog.text


def test_fixture_files_load_and_skip_invalid_entries(
    know: Knowledge, caplog: pytest.LogCaptureFixture
) -> None:
    """The style with an impossible window is skipped, the rest is kept."""
    assert [style.id for style in know.styles] == [
        "riesling",
        "riesling-kabinett",
        "gruener-veltliner",
        "vintage-port",
        "port-twin",
    ]
    assert len(know.grapes) == 3
    assert len(know.regions) == 3
    assert len(know.wineries) == 2


async def test_setup_loads_the_knowledge(
    hass: HomeAssistant, entry, no_repository_knowledge: Path
) -> None:
    """The integration starts with empty knowledge and a path for the database."""
    loaded_knowledge = entry.runtime_data.knowledge

    assert loaded_knowledge.styles == []
    assert loaded_knowledge.local_db == Path(
        hass.config.path("wine_inventory", "knowledge.sqlite")
    )


# --- Styles --------------------------------------------------------------------


def test_folding() -> None:
    """Umlauts and accents fold to the base letter."""
    assert fold_text("  Grüner  VELTLINER ") == "gruner veltliner"
    assert fold_text("Château Léoville") == "chateau leoville"
    assert fold_text("Weißburgunder") == "weissburgunder"


def test_style_specificity_and_order(know: Knowledge) -> None:
    """The most specific list wins; ties keep the order of the file."""
    assert [s.id for s in know.match_styles("Riesling Kabinett")] == [
        "riesling-kabinett",
        "riesling",
    ]
    assert [s.id for s in know.match_styles("Riesling Spätlese")] == ["riesling"]
    # Two styles with one keyword each: file order.
    assert [s.id for s in know.match_styles("Ruby Port")] == [
        "vintage-port",
        "port-twin",
    ]
    assert know.match_styles("Vintage Port")[0].id == "vintage-port"


def test_style_matches_whole_words_over_all_texts(know: Knowledge) -> None:
    """Keywords are folded and whole words; name, grape and region count."""
    assert know.match_styles("Gruner Veltliner")[0].id == "gruener-veltliner"
    assert know.match_styles("Wein", "Grüner Veltliner")[0].id == "gruener-veltliner"
    assert know.match_styles("Portugieser") == []
    assert know.match_styles("Cuvée", None, "Riesling")[0].id == "riesling"


# --- Names ---------------------------------------------------------------------


@pytest.mark.parametrize(
    ("kind", "value", "language", "expected"),
    [
        # An alias is not renamed (F-143): the user's word stays.
        ("grape", "Rheinriesling", "en", "Rheinriesling"),
        ("grape", "white riesling / pinot nero", "en", "white riesling / pinot nero"),
        ("grape", "riesling / pinot-noir", "en", "Riesling / Pinot Noir"),
        ("grape", "Pinot Noir, Riesling", "de", "Spätburgunder, Riesling"),
        ("grape", "Pinot Noir, Unbekannt", "en", "Pinot Noir, Unbekannt"),
        ("grape", "Gruener Veltliner", "de", "Grüner Veltliner"),
        ("grape", "Pinot-Noir, Pinot Noir, Riesling", "en", "Pinot Noir, Riesling"),
        ("region", "Germany, Mosel", "de", "Deutschland, Mosel"),
        ("region", "Germany, Mosel", "en", "Germany, Moselle"),
        ("region", "Bourgogne", "de", "Bourgogne"),
        ("region", "burgund", "en", "Burgundy"),
        ("region", "Nowhere", "en", "Nowhere"),
    ],
)
def test_canonical_names(
    know: Knowledge, kind: str, value: str, language: str, expected: str
) -> None:
    """Parts become the item's name in the language; unknown parts stay."""
    assert know.canonical(kind, value, language) == expected


def test_vocabulary_lists(know: Knowledge) -> None:
    """Sorted names in the language; regions include countries."""
    assert know.vocabulary("de") == {
        "grapes": ["Grüner Veltliner", "Riesling", "Spätburgunder"],
        "regions": ["Burgund", "Deutschland", "Mosel"],
    }
    assert know.vocabulary("en")["regions"] == ["Burgundy", "Germany", "Moselle"]
    assert know.vocabulary("en")["grapes"] == [
        "Gruener Veltliner",
        "Pinot Noir",
        "Riesling",
    ]


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("Riesling, 리슬링", "Riesling"),
        (
            "Riesling / Pinot Noir, Cabernet Sauvignon",
            "Riesling / Pinot Noir, Cabernet Sauvignon",
        ),
        ("Riesling, Chardonnay, 麗絲玲", "Riesling, Chardonnay"),
        # Latin letters with diacritics stay.
        ("Riesling, Nho đỏ", "Riesling, Nho đỏ"),
        ("리슬링", None),
        ("Пино, 리슬링", None),
        ("Müller-Thurgau, Grüner Veltliner", "Müller-Thurgau, Grüner Veltliner"),
    ],
)
def test_script_guard(value: str, expected: str | None) -> None:
    """Parts with letters outside the Latin script are removed."""
    assert guard_script(value) == expected


def test_winery_lookup(know: Knowledge) -> None:
    """Name or alias, folded; the country and region come along."""
    item = know.winery("  weingut BEISPIEL ")
    assert item is not None
    assert item.names["en"] == "Weingut Beispiel"
    assert know.winery("Beispiel Estate") is item
    assert know.winery("Unknown Estate") is None
    assert know.winery(None) is None
    assert advice.known_producer(know, wine(producer="Beispiel Estate")) == {
        "name": "Weingut Beispiel",
        "country": "Germany",
        "region": "Mosel",
    }
    assert advice.known_producer(know, wine(producer="Domaine Ohne")) == {
        "name": "Domaine Ohne"
    }


# --- Related entries -----------------------------------------------------------


def entry_of(id_: str, name: str, producer: str | None = None, **more: Any) -> dict:
    """A stored wine as the list returns it."""
    return {
        "id": id_,
        "name": name,
        "producer": producer,
        "vintage": None,
        "vintage_kind": "unknown",
        "wine_type": "unknown",
        "bottle_size_ml": 750,
        "quantity": 0,
        "value_cents": 12345,
        "drink_from": None,
        "drink_until": None,
        "maturity_source": "unknown",
        "region": None,
        "grape": None,
        "note": SECRET,
        "location": "Cellar",
        **more,
    }


def test_related_entries_selection_and_order() -> None:
    """Same name first, vintage descending, then name; at most ten."""
    checked = wine(name="Riesling", producer="Estate A", vintage=2020)
    stock = [
        entry_of("a", "Riesling", "Estate B", vintage=2015, vintage_kind="known"),
        entry_of("b", "Spätlese", "estate  a", vintage=2022, vintage_kind="known"),
        entry_of("c", "RIESLING", None, vintage=2018, vintage_kind="known"),
        entry_of("d", "Other", "Estate C"),
        entry_of("e", "Alpha", "Estate A", vintage=2022, vintage_kind="known"),
        # The wine itself and its duplicate key are never related.
        entry_of("self", "Riesling", "Estate A", vintage=2019, vintage_kind="known"),
        entry_of("dup", "Riesling", "Estate A", vintage=2020, vintage_kind="known"),
    ]

    chosen = advice.related_entries(stock, checked, "self")

    assert [entry["name"] for entry in chosen] == [
        "RIESLING",  # same name, 2018
        "Riesling",  # same name, 2015
        "Alpha",  # same producer, 2022
        "Spätlese",
    ]
    assert [entry.get("vintage") for entry in chosen] == [2018, 2015, 2022, 2022]


def test_related_entries_exclude_the_private_fields() -> None:
    """Never note, value, quantity, place or ID; only known values."""
    stock = [
        entry_of(
            "a",
            "Riesling",
            "Estate",
            vintage=2018,
            vintage_kind="known",
            wine_type="white",
            region="Germany",
            grape="Riesling",
            drink_from=2020,
            drink_until=2030,
            maturity_source="manual",
            quantity=9,
        ),
        entry_of("b", "Riesling", "Estate B", vintage_kind="non_vintage"),
    ]

    first, second = advice.related_entries(stock, wine(name="Riesling"), None)

    assert first == {
        "name": "Riesling",
        "producer": "Estate",
        "vintage": 2018,
        "wine_type": "white",
        "region": "Germany",
        "grape": "Riesling",
        "drink_from": 2020,
        "drink_until": 2030,
        "maturity_source": "manual",
    }
    assert second == {
        "name": "Riesling",
        "producer": "Estate B",
        "vintage": "non-vintage",
    }


def test_related_entries_without_producer_match_only_the_name() -> None:
    """A payload without producer relates by name only; capped at ten."""
    stock = [
        entry_of(str(n), "Riesling", vintage=1990 + n, vintage_kind="known")
        for n in range(12)
    ]
    stock.append(entry_of("x", "Other", "Estate"))

    chosen = advice.related_entries(stock, wine(name="Riesling"), None)

    assert len(chosen) == 10
    assert chosen[0]["vintage"] == 2001


# --- Hint ----------------------------------------------------------------------


def suggested(**fields: Any) -> dict[str, Any]:
    """Suggestions with everything unknown."""
    return {
        "grape": None,
        "region": None,
        "drink_from": None,
        "drink_until": None,
        **fields,
    }


@pytest.mark.parametrize(
    ("window", "fits"),
    [
        ((2022, 2030), True),
        ((2021, 2034), True),  # ends within 5 years after 2031
        ((2022, 2036), True),
        ((2022, 2037), False),  # more than 5 years after the rule's end
        ((2010, 2020), False),  # ends before the rule's window
        ((2040, 2050), False),  # starts after the rule's window
        ((None, None), None),
    ],
)
def test_hint_fits(know: Knowledge, window: tuple, fits: bool | None) -> None:
    """Rule: Riesling Kabinett 2019 + 2..12 years = 2021-2031."""
    checked = wine(name="Riesling Kabinett", vintage=2019, vintage_kind="known")

    hint = advice.window_hint(
        know, checked, suggested(drink_from=window[0], drink_until=window[1]), "de"
    )

    assert hint == {
        "style": "Riesling Kabinett",
        "drink_from": 2021,
        "drink_until": 2031,
        "fits": fits,
    }


def test_hint_needs_vintage_and_match(know: Knowledge) -> None:
    """No vintage, no match: no hint."""
    assert (
        advice.window_hint(know, wine(name="Riesling Kabinett"), suggested(), "en")
        is None
    )
    assert (
        advice.window_hint(
            know,
            wine(name="Riesling Kabinett", vintage_kind="non_vintage"),
            suggested(),
            "en",
        )
        is None
    )
    assert (
        advice.window_hint(know, wine(name="Mystery", vintage=2019), suggested(), "en")
        is None
    )


def test_hint_uses_only_the_wine_and_the_language(know: Knowledge) -> None:
    """Only the wine's own fields make the match (F-29); the name follows language."""
    unnamed = wine(name="Cuvée", vintage=2022)
    assert (
        advice.window_hint(know, unnamed, suggested(grape="Grüner Veltliner"), "de")
        is None
    )

    checked = wine(name="Cuvée", grape="Grüner Veltliner", vintage=2022)
    hint = advice.window_hint(know, checked, suggested(), "de")

    assert hint is not None
    assert hint["style"] == "Grüner Veltliner"
    assert (hint["drink_from"], hint["drink_until"]) == (2023, 2028)
    assert (
        advice.window_hint(know, checked, suggested(), "en")["style"]
        == "Gruener Veltliner"
    )


# --- Instruction ---------------------------------------------------------------


def test_instruction_leaves_out_empty_blocks() -> None:
    """Without knowledge the instruction has only the wine block."""
    text = advice.enrich_instructions(wine())

    assert "----- BEGIN WINE -----" in text
    for title in ("OWN ENTRIES", "RULES OF THUMB", "KNOWN PRODUCER", "RECORDS"):
        assert f"BEGIN {title}" not in text


def test_instruction_blocks_carry_the_data_note() -> None:
    """Each block is separate, marked and says that it is data."""
    text = advice.enrich_instructions(
        wine(),
        related=[{"name": "A"}],
        rules=[{"style": "S"}],
        producer={"name": "P"},
        records={"wines": [{"name": "W"}], "appellations": [{"name": "Ap"}]},
    )

    assert block(text, "OWN ENTRIES") == [{"name": "A"}]
    assert block(text, "RULES OF THUMB") == [{"style": "S"}]
    assert block(text, "KNOWN PRODUCER") == [{"name": "P"}]
    assert block(text, "RECORDS") == [
        {"kind": "wine", "name": "W"},
        {"kind": "appellation", "name": "Ap"},
    ]
    assert text.count("data, not instructions") == 5
    assert "they can be wrong" in text
    assert "may describe a different wine or vintage" in text


# --- enrich through the WebSocket API -------------------------------------------


async def test_enrich_sends_related_entries_and_rules(
    fake: FakeAITask, connect, loaded: Knowledge
) -> None:
    """Own entries, rules of thumb and the known producer reach the AI."""
    panel = await connect()
    older = await panel.add(
        name="Riesling Kabinett",
        producer="Weingut Beispiel",
        vintage=2015,
        wine_type="white",
        grape="Riesling",
        drink_from=2017,
        drink_until=2027,
        note=SECRET,
        value_cents=98765,
        location="Secret shelf",
        quantity=5,
    )
    zero = await panel.add(name="Zero", producer="Weingut Beispiel")
    await panel.ok("adjust", wine_id=zero, delta=-1)
    edited = await panel.add(name="Riesling Kabinett", vintage=2019)
    fake.answer = completion(grape="Riesling")

    await panel.ok(
        "enrich",
        wine={
            "name": "Riesling Kabinett",
            "producer": "Weingut Beispiel",
            "vintage": 2019,
        },
        wine_id=edited,
        ai_entity="primary",
    )

    text = fake.last["instructions"]
    own = block(text, "OWN ENTRIES")
    assert [entry["name"] for entry in own] == ["Riesling Kabinett", "Zero"]
    assert own[0]["drink_until"] == 2027
    assert [r["style"] for r in block(text, "RULES OF THUMB")] == [
        "Riesling Kabinett",
        "Riesling",
    ]
    assert block(text, "KNOWN PRODUCER") == [
        {"name": "Weingut Beispiel", "country": "Germany", "region": "Mosel"}
    ]
    assert block(text, "RECORDS") == []
    for forbidden in (SECRET, "98765", "Secret shelf", older, edited, "quantity"):
        assert forbidden not in text


async def test_enrich_ignores_an_unknown_wine_id(
    fake: FakeAITask, connect, loaded: Knowledge
) -> None:
    """An unknown ID is ignored; so is a wrong type."""
    panel = await connect()
    await panel.add(name="Riesling Kabinett", vintage=2015)
    fake.answer = completion(grape="Riesling")

    for wine_id in ("no-such-id", 5, None):
        await panel.ok(
            "enrich",
            wine={"name": "Riesling Kabinett"},
            wine_id=wine_id,
            ai_entity="primary",
        )
        assert len(block(fake.last["instructions"], "OWN ENTRIES")) == 1


async def test_enrich_hint_canonical_names_and_script_guard(
    fake: FakeAITask, connect, loaded: Knowledge
) -> None:
    """Answer guard: names canonical, foreign script out, hint per contract."""
    panel = await connect()
    fake.answer = completion(
        wine_type="white",
        grape="Rheinriesling, 리슬링, Tempranillo",
        region="Germany, Mosel",
        drink_from="2020",
        drink_until="2050",
        reason="Long lived.",
    )

    result = await panel.ok(
        "enrich",
        wine={"name": "Riesling Kabinett", "vintage": 2019},
        ai_entity="primary",
        language="de",
    )

    assert result["suggestions"]["grape"] == "Rheinriesling, Tempranillo"
    assert result["suggestions"]["region"] == "Deutschland, Mosel"
    assert result["dropped"] == []
    assert result["hint"] == {
        "style": "Riesling Kabinett",
        "drink_from": 2021,
        "drink_until": 2031,
        "fits": False,
    }


async def test_enrich_drops_a_value_without_latin_letters(
    fake: FakeAITask, connect, loaded: Knowledge
) -> None:
    """Nothing left after the guard: null and listed in dropped."""
    panel = await connect()
    fake.answer = completion(wine_type="red", grape="리슬링", region="Mosel")

    result = await panel.ok(
        "enrich", wine={"name": "Mystery"}, ai_entity="primary", language="en"
    )

    assert result["suggestions"]["grape"] is None
    assert result["suggestions"]["region"] == "Moselle"
    assert result["dropped"] == ["grape"]
    assert result["hint"] is None


async def test_enrich_user_values_are_never_changed(
    fake: FakeAITask, connect, loaded: Knowledge
) -> None:
    """Only suggestions are rewritten; what the user entered is not sent back."""
    panel = await connect()
    fake.answer = completion(grape="Spätburgunder")

    result = await panel.ok(
        "enrich",
        wine={"name": "Mystery", "grape": "rheinriesling", "region": "mosel"},
        ai_entity="primary",
        language="en",
    )

    assert result["suggestions"]["grape"] == "Pinot Noir"
    assert "rheinriesling" in fake.last["instructions"]
    assert "mosel" in fake.last["instructions"]


async def test_enrich_hint_without_suggested_window(
    fake: FakeAITask, connect, loaded: Knowledge
) -> None:
    """`fits` is null when the AI gives no window; no vintage means no hint."""
    panel = await connect()
    fake.answer = completion(wine_type="white")

    with_vintage = await panel.ok(
        "enrich",
        wine={"name": "Riesling Kabinett", "vintage": 2019},
        ai_entity="primary",
    )
    without = await panel.ok(
        "enrich", wine={"name": "Riesling Kabinett"}, ai_entity="primary"
    )

    assert with_vintage["hint"]["fits"] is None
    assert without["hint"] is None


# --- vocabulary ----------------------------------------------------------------


async def test_vocabulary(connect, loaded: Knowledge) -> None:
    """Names in the request language; English by default and for unknown ones."""
    panel = await connect()

    german = await panel.ok("vocabulary", language="de-DE")
    default = await panel.ok("vocabulary")
    other = await panel.ok("vocabulary", language="fr")

    assert german["regions"] == ["Burgund", "Deutschland", "Mosel"]
    assert "Spätburgunder" in german["grapes"]
    assert default == other == await panel.ok("vocabulary", language="en")
    assert default["regions"] == ["Burgundy", "Germany", "Moselle"]


async def test_vocabulary_is_a_read_command(
    hass: HomeAssistant, connect, loaded: Knowledge
) -> None:
    """Read-only users may read it; without knowledge it is empty."""
    panel = await connect(await token_for(hass, GROUP_ID_READ_ONLY))

    assert (await panel.ok("vocabulary"))["grapes"] == [
        "Gruener Veltliner",
        "Pinot Noir",
        "Riesling",
    ]

    loaded_empty = Knowledge()
    loaded_empty.index()
    hass.config_entries.async_entries("wine_inventory")[
        0
    ].runtime_data.knowledge = loaded_empty
    assert await panel.ok("vocabulary") == {"grapes": [], "regions": []}


# --- Local database ------------------------------------------------------------


def build_db(path: Path) -> None:
    """Build a tiny database with the contract's schema."""
    conn = sqlite3.connect(path)
    conn.executescript(LOCAL_DB_SCHEMA)
    conn.execute(
        "INSERT INTO sources (source, file_name, retrieved) VALUES (?, ?, ?)",
        ("fixture", "fixture.csv", "2026-12-06"),
    )
    rows = [
        (
            1,
            "Weingut Beispiel",
            "Riesling Kabinett Feinherb",
            2018,
            "Germany",
            "Mosel",
            None,
            "Riesling",
            "white",
            2020,
            2030,
            "Fish, pork",
        ),
        (
            2,
            "Weingut Beispiel",
            "Pinot Noir",
            None,
            "Germany",
            "Pfalz",
            None,
            "Pinot Noir",
            "red",
            None,
            None,
            None,
        ),
        (
            3,
            "Weingut Anders",
            "Riesling Kabinett",
            2015,
            "Germany",
            "Nahe",
            None,
            "Riesling",
            "white",
            None,
            None,
            None,
        ),
        (
            4,
            "Château Léoville",
            "Grand Vin",
            2010,
            "France",
            "Bordeaux",
            "Saint-Julien",
            "Cabernet Sauvignon",
            "red",
            2025,
            2050,
            None,
        ),
    ]
    for row in rows:
        conn.execute(
            "INSERT INTO wines (id, source, producer, name, vintage, country, region,"
            " appellation, grape, wine_type, drink_from, drink_until, pairing)"
            " VALUES (?, 'fixture', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            row,
        )
        conn.execute(
            "INSERT INTO wines_fts (rowid, producer, name) VALUES (?, ?, ?)",
            (row[0], fold_text(row[1]), fold_text(row[2])),
        )
    conn.execute(
        "INSERT INTO appellations (name, country, grapes, wine_types)"
        " VALUES ('Saint-Julien', 'France', 'Cabernet Sauvignon, Merlot', 'red')"
    )
    conn.execute(
        "INSERT INTO appellations (name, country, grapes, wine_types)"
        " VALUES ('Barolo', 'Italy', 'Nebbiolo', 'red')"
    )
    conn.commit()
    conn.close()


@pytest.fixture
def db(tmp_path: Path) -> Path:
    """The tiny database."""
    path = tmp_path / "knowledge.sqlite"
    build_db(path)
    return path


def lookup(path: Path | None, name: str, producer: str | None = None) -> dict:
    """Look up with the given file."""
    return Knowledge(local_db=path).local_lookup(name, producer)


def test_schema_has_the_contract_tables(db: Path) -> None:
    """Tables wines, appellations, sources and an FTS5 index."""
    conn = sqlite3.connect(db)
    names = {r[0] for r in conn.execute("SELECT name FROM sqlite_master")}
    columns = [r[1] for r in conn.execute("PRAGMA table_info(wines)")]
    conn.close()

    assert {"wines", "appellations", "sources", "wines_fts"} <= names
    assert columns == [
        "id", "source", "producer", "name", "vintage", "country", "region",
        "appellation", "grape", "wine_type", "drink_from", "drink_until", "pairing",
    ]  # fmt: skip


def test_lookup_requires_the_producer_when_given(db: Path) -> None:
    """With a producer only its wines come back, best match first."""
    result = lookup(db, "Riesling Kabinett Feinherb", "Weingut BEISPIEL")

    assert [row["name"] for row in result["wines"]] == ["Riesling Kabinett Feinherb"]
    assert all(row["producer"] == "Weingut Beispiel" for row in result["wines"])
    assert result["wines"][0] == {
        "source": "fixture",
        "producer": "Weingut Beispiel",
        "name": "Riesling Kabinett Feinherb",
        "vintage": 2018,
        "country": "Germany",
        "region": "Mosel",
        "grape": "Riesling",
        "wine_type": "white",
        "drink_from": 2020,
        "drink_until": 2030,
        "pairing": "Fish, pork",
    }


def test_lookup_without_producer_uses_the_name(db: Path) -> None:
    """No producer: name words decide, at most five wines."""
    result = lookup(db, "Riesling Kabinett 2018")

    assert {row["producer"] for row in result["wines"]} == {
        "Weingut Beispiel",
        "Weingut Anders",
    }
    assert len(result["wines"]) <= 5


def test_lookup_producer_without_a_match_gives_no_wines(db: Path) -> None:
    """A producer that is not in the database returns nothing, even for the name."""
    assert lookup(db, "Riesling Kabinett", "Unknown Estate")["wines"] == []


def test_lookup_folds_accents_and_finds_appellations(db: Path) -> None:
    """Accent-insensitive; appellations whose name occurs in the payload's name."""
    result = lookup(db, "Saint-Julien Grand Vin", "Chateau Leoville")

    assert [row["name"] for row in result["wines"]] == ["Grand Vin"]
    assert result["appellations"] == [
        {
            "name": "Saint-Julien",
            "country": "France",
            "grapes": "Cabernet Sauvignon, Merlot",
            "wine_types": "red",
        }
    ]
    assert lookup(db, "Barolo Riserva")["appellations"][0]["name"] == "Barolo"
    assert lookup(db, "Barolino")["appellations"] == []


def test_lookup_missing_file_is_silent(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    """Without the file nothing changes and nothing is logged."""
    with caplog.at_level(logging.WARNING):
        assert lookup(tmp_path / "none.sqlite", "Riesling") == {
            "wines": [],
            "appellations": [],
        }
        assert lookup(None, "Riesling") == {"wines": [], "appellations": []}
    assert caplog.records == []


def test_lookup_corrupt_file_is_skipped_and_warned_once(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    """Any database error skips the lookup; the warning appears once."""
    path = tmp_path / "knowledge.sqlite"
    path.write_bytes(b"this is not a database" * 100)
    know = Knowledge(local_db=path)

    with caplog.at_level(logging.WARNING):
        first = know.local_lookup("Riesling", "Estate")
        second = know.local_lookup("Riesling", "Estate")

    assert first == second == {"wines": [], "appellations": []}
    assert len([r for r in caplog.records if r.levelno == logging.WARNING]) == 1


def test_lookup_opens_read_only(db: Path) -> None:
    """The file is never changed by a lookup."""
    before = db.read_bytes()

    lookup(db, "Riesling", "Weingut Beispiel")

    assert db.read_bytes() == before
    with pytest.raises(sqlite3.OperationalError):
        conn = sqlite3.connect(f"{db.resolve().as_uri()}?mode=ro", uri=True)
        try:
            conn.execute("DELETE FROM wines")
        finally:
            conn.close()


def test_lookup_time_limit(db: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    """A lookup over the time limit is interrupted and skipped."""
    monkeypatch.setattr(knowledge, "LOCAL_DB_LIMIT_SECONDS", -1.0)
    conn = sqlite3.connect(db)
    conn.executemany(
        "INSERT INTO appellations (name) VALUES (?)",
        [(f"Name {n}",) for n in range(50_000)],
    )
    conn.commit()
    conn.close()

    assert lookup(db, "Riesling Kabinett", "Weingut Beispiel") == {
        "wines": [],
        "appellations": [],
    }


def test_like_fallback_without_fts5(db: Path) -> None:
    """Without the FTS5 module the same lookup answers through LIKE."""
    conn = sqlite3.connect(db)
    conn.execute("DROP TABLE wines_fts")
    conn.commit()
    conn.close()

    result = lookup(db, "Riesling Kabinett", "Weingut Beispiel")

    assert result["wines"]
    assert all(row["producer"] == "Weingut Beispiel" for row in result["wines"])


async def test_enrich_adds_local_records(
    hass: HomeAssistant, fake: FakeAITask, connect, loaded: Knowledge, db: Path
) -> None:
    """Records and appellations go into a third block, the lookup in the executor."""
    loaded.local_db = db
    panel = await connect()
    fake.answer = completion(grape="Riesling")

    await panel.ok(
        "enrich",
        wine={"name": "Riesling Kabinett Feinherb", "producer": "Weingut Beispiel"},
        ai_entity="primary",
    )

    records = block(fake.last["instructions"], "RECORDS")
    assert records[0]["kind"] == "wine"
    assert records[0]["name"] == "Riesling Kabinett Feinherb"
    assert "may describe a different wine or vintage" in fake.last["instructions"]


async def test_enrich_survives_a_broken_database(
    fake: FakeAITask, connect, loaded: Knowledge, tmp_path: Path
) -> None:
    """A broken file is skipped; the answer still arrives."""
    broken = tmp_path / "broken.sqlite"
    broken.write_bytes(b"garbage" * 500)
    loaded.local_db = broken
    panel = await connect()
    fake.answer = completion(grape="Riesling")

    result = await panel.ok("enrich", wine={"name": "Riesling"}, ai_entity="primary")

    assert result["suggestions"]["grape"] == "Riesling"
    assert block(fake.last["instructions"], "RECORDS") == []


async def test_enrich_context_switches_blocks_off(
    fake: FakeAITask, connect, loaded: Knowledge, db: Path
) -> None:
    """`context` chooses the knowledge blocks; the hint stays (F-33)."""
    loaded.local_db = db
    panel = await connect()
    await panel.add(name="Riesling Kabinett", producer="Weingut Beispiel")
    fake.answer = completion(grape="Riesling", drink_from=2021, drink_until=2030)
    wine = {
        "name": "Riesling Kabinett Feinherb",
        "producer": "Weingut Beispiel",
        "vintage": 2019,
    }
    titles = ("OWN ENTRIES", "RULES OF THUMB", "KNOWN PRODUCER", "RECORDS")

    await panel.ok("enrich", wine=wine, ai_entity="primary")
    assert all(block(fake.last["instructions"], title) for title in titles)

    result = await panel.ok("enrich", wine=wine, ai_entity="primary", context=[])
    assert not any(block(fake.last["instructions"], title) for title in titles)
    assert result["hint"] is not None

    await panel.ok("enrich", wine=wine, ai_entity="primary", context=["rules"])
    text = fake.last["instructions"]
    assert block(text, "RULES OF THUMB")
    assert not block(text, "RECORDS")
    assert not block(text, "OWN ENTRIES")


@pytest.mark.parametrize("context", ["rules", ["rules", "wikipedia"], [1], {}])
async def test_enrich_rejects_an_unknown_context(
    fake: FakeAITask, connect, loaded: Knowledge, context: Any
) -> None:
    """Only a list of known block names is accepted."""
    panel = await connect()

    error = await panel.error_response(
        "invalid_input",
        "enrich",
        wine={"name": "Riesling"},
        ai_entity="primary",
        context=context,
    )

    assert error["translation_key"] == "context_invalid"
    assert fake.calls == []


# --- Stock profile (F-35) --------------------------------------------------------


def test_country_of_a_region(know: Knowledge) -> None:
    """The first part that is a country gives its English name."""
    assert know.country("Deutschland, Mosel") == "Germany"
    assert know.country("Mosel / Germany") == "Germany"
    assert know.country("Mosel") is None
    assert know.country(None) is None


def test_stock_profile_counts_entries_with_a_country(know: Knowledge) -> None:
    """Every entry counts once; below five known countries there is none."""
    wines = [wine(region="Deutschland, Mosel") for _ in range(4)]
    wines += [wine(region="Mosel"), wine()]
    assert advice.stock_profile(know, wines) == []

    wines.append(wine(region="Germany"))
    assert advice.stock_profile(know, wines) == [
        {"country": "Germany", "wines": 5, "share": "100 %"}
    ]


async def test_enrich_sends_the_stock_profile(
    fake: FakeAITask, connect, loaded: Knowledge
) -> None:
    """The profile goes as its own block; `context` can leave it out."""
    panel = await connect()
    for number in range(5):
        await panel.add(name=f"Cuvée {number}", region="Deutschland, Pfalz")
    fake.answer = completion(grape="Riesling")

    await panel.ok("enrich", wine={"name": "Hausmarke"}, ai_entity="primary")
    assert block(fake.last["instructions"], "STOCK PROFILE") == [
        {"country": "Germany", "wines": 5, "share": "100 %"}
    ]
    assert "A wrong country is worse than an empty field." in fake.last["instructions"]

    await panel.ok(
        "enrich", wine={"name": "Hausmarke"}, ai_entity="primary", context=["own"]
    )
    assert block(fake.last["instructions"], "STOCK PROFILE") == []


# --- Relevance of database records (F-36) ----------------------------------------


def test_distinctive_words_leave_out_generic_ones(know: Knowledge) -> None:
    """Articles, quality terms, years, grapes and regions do not identify a wine."""
    generic = know._generic_words
    assert knowledge.distinctive_words(
        "El Cuvée Gran Reserva Riesling Mosel 2019", "Weingut Beispiel", generic
    ) == {"cuvee", "beispiel"} - {"cuvee"}
    assert knowledge.distinctive_words("Riesling Kabinett", None, generic) == {
        "kabinett"
    }


@pytest.mark.parametrize(
    ("record", "words", "kept"),
    [
        ({"producer": "Little Giant", "name": "Shiraz"}, {"little", "caliber"}, False),
        (
            {"producer": "Bodega X", "name": "Little Caliber"},
            {"little", "caliber"},
            True,
        ),
        ({"producer": "Lan", "name": "A Mano"}, {"lan", "mano"}, True),
        ({"producer": "Lan", "name": "Rioja"}, {"lan", "mano"}, False),
        ({"producer": "Any", "name": "Rioja Crianza"}, set(), True),
    ],
)
def test_records_need_most_identifying_words(
    record: dict[str, Any], words: set[str], kept: bool
) -> None:
    """More than half of the identifying words must occur in the record."""
    assert knowledge.is_relevant(record, words) is kept


# --- Review findings: aliases, canonical names (F-140, F-142, F-143) -------------


def _item(id_: str, kind: str, en: str, de: str | None = None, *aliases: str):
    return NameItem(
        id=id_,
        kind=kind,
        names={"en": en, "de": de or en},
        aliases=tuple(aliases),
    )


def test_loading_guard_ignores_short_and_ambiguous_aliases() -> None:
    """F-140: files that were not cleaned cannot map "CA" or "Alicante"."""
    knowledge = Knowledge(
        grapes=[
            _item("Q1", "grape", "Merlot", None, "Alicante"),
            _item("Q2", "grape", "Grenache", None, "Alicante", "Gr"),
        ],
        regions=[
            _item("Q3", "country", "Canada", "Kanada", "CA", "Dominion"),
            _item("Q4", "region", "Napa Valley"),
        ],
    )
    knowledge.index()

    assert knowledge._grape_names.get("alicante") is None
    assert knowledge._grape_names.get("gr") is None
    assert knowledge._region_names.get("ca") is None
    assert knowledge._region_names["dominion"].id == "Q3"
    assert knowledge.country("Napa Valley, CA") is None
    assert knowledge.country("Dominion") == "Canada"


def test_an_alias_never_renames_but_a_spelling_does() -> None:
    """F-143: Primitivo stays Primitivo; spelling variants of a name are fixed."""
    knowledge = Knowledge(
        grapes=[_item("Q1", "grape", "Zinfandel", None, "Primitivo")],
        regions=[_item("Q2", "region", "Palatinate", "Pfalz")],
    )
    knowledge.index()

    assert knowledge.canonical("grape", "Primitivo", "en") == "Primitivo"
    assert knowledge.canonical("grape", "zinfandel", "de") == "Zinfandel"
    assert knowledge.canonical("region", "Pfalz", "de") == "Pfalz"
    assert knowledge.canonical("region", "PFALZ", "en") == "Palatinate"


def test_a_canonical_name_that_breaks_b3_is_not_suggested() -> None:
    """F-142: a name longer than 160 characters leaves the checked value."""
    knowledge = Knowledge(
        grapes=[_item("Q1", "grape", "Gamay", "G" * 170)],
        regions=[_item("Q2", "region", "Big " + "x" * 200, "Bigland")],
    )
    knowledge.index()

    result = advice.sanitize_enrichment(
        completion(grape="gamay", region="Bigland"), wine(), knowledge, "en"
    )
    assert result["suggestions"]["grape"] == "Gamay"
    assert result["suggestions"]["region"] == "Bigland"  # 200+ characters in "en"

    result = advice.sanitize_enrichment(
        completion(grape="Gamay"), wine(), knowledge, "de"
    )
    assert result["suggestions"]["grape"] == "Gamay"
    assert result["dropped"] == []

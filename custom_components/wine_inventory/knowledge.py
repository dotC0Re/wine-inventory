"""Wine knowledge for "Complete with AI" (B.8.6, E-12).

Four sources help the AI; none of them fills a field by itself (E-07):
the style table (rules of thumb), Wikidata name lists (grapes, regions,
wineries) and an optional private SQLite file built on the user's computer.
The repository files are read once at setup in the executor; the SQLite file
is opened read-only per lookup. Anything missing or invalid is logged once
and treated as empty, so the integration always starts.

This module has no Home Assistant imports and never calls the AI; it only
supplies context and canonical spellings. The text it returns ends up in the
prompt (see ``ai.py`` for how that is fenced), so every record from the
private file is treated as untrusted data, like the label text itself.
"""

from __future__ import annotations

import json
import logging
import re
import sqlite3
import time
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Final

from .identity import normalize_text
from .model import WINE_TYPES

_LOGGER = logging.getLogger(__name__)

KNOWLEDGE_DIR: Path = Path(__file__).parent / "knowledge"
LOCAL_DB_RELATIVE: Final = ("wine_inventory", "knowledge.sqlite")
LOCAL_DB_LIMIT_SECONDS: Final = 2.0
LOCAL_DB_MAX_WINES: Final = 5
# Candidates read before the relevance filter keeps LOCAL_DB_MAX_WINES (F-36).
LOCAL_DB_CANDIDATES: Final = 25
LOCAL_DB_MAX_APPELLATIONS: Final = 5
MAX_RULES: Final = 3
# Shorter aliases are ambiguous: country codes, abbreviations (F-140).
MIN_ALIAS_LENGTH: Final = 4
LANGUAGES: Final = ("en", "de")

# Schema of the private SQLite file (B.8.6 part 4). The builder script
# ``scripts/knowledge/build_local_db.py`` reuses it. ``wines_fts`` holds the
# normalized (lower case, accents folded) producer and name of the wine with
# the same rowid.
LOCAL_DB_SCHEMA: Final = """\
CREATE TABLE sources (
  id INTEGER PRIMARY KEY,
  source TEXT NOT NULL,
  file_name TEXT NOT NULL,
  retrieved TEXT NOT NULL
);
CREATE TABLE wines (
  id INTEGER PRIMARY KEY,
  source TEXT NOT NULL,
  producer TEXT,
  name TEXT NOT NULL,
  vintage INTEGER,
  country TEXT,
  region TEXT,
  appellation TEXT,
  grape TEXT,
  wine_type TEXT,
  drink_from INTEGER,
  drink_until INTEGER,
  pairing TEXT
);
CREATE VIRTUAL TABLE wines_fts USING fts5(producer, name);
CREATE TABLE appellations (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT,
  grapes TEXT,
  wine_types TEXT
);
"""

_WORD = re.compile(r"\w+")
_SEPARATORS = re.compile(r"([,/])")
# Words that every winery has; they must not decide a producer match.
_GENERIC_PRODUCER_WORDS: Final = frozenset(
    {
        "weingut",
        "domaine",
        "chateau",
        "cantina",
        "bodega",
        "bodegas",
        "tenuta",
        "casa",
        "maison",
        "estate",
        "winery",
        "schloss",
        "the",
        "de",
        "di",
        "du",
        "des",
        "la",
        "le",
        "von",
    }
)


# Words of wine names that say nothing about which wine it is: articles,
# quality levels, colours and label terms. Grape, country and region names are
# added from the name lists (F-36).
_GENERIC_NAME_WORDS: Final = frozenset(
    (  # noqa: SIM905 - a word list reads better as text
        "a al and d del der die das el en et i l las les lo los of und y reserva "
        "gran crianza joven roble riserva reserve grande grand cru premier "
        "classico superiore tinto blanco rosado negre blanc rosat rouge rose "
        "rosso bianco red white rot weiss edicion limitada seleccion familia "
        "familiar especial cosecha vendimia vino vin wine wein cuvee brut nature "
        "extra dry seco dulce sec trocken halbtrocken feinherb old vines vieilles "
        "vignes vinas viejas single vineyard barrica barrique organic bio "
        "ecologico doc docg do doca dop aoc aop igp igt qba vdp gutswein ortswein "
        "lage "
    ).split()
)


def fold_text(value: str | None) -> str:
    """Normalize as in B.5.2 and fold accents and umlauts (ä→a, é→e, ß→ss).

    Unlike ``normalize_text``, this ignores accents, so it is for matching
    against name lists and the database, never for the duplicate key.
    """
    text = normalize_text(value).replace("ß", "ss")
    decomposed = unicodedata.normalize("NFKD", text)
    return unicodedata.normalize(
        "NFC", "".join(char for char in decomposed if not unicodedata.combining(char))
    )


def tokens(value: str | None) -> list[str]:
    """Return the folded words of a text."""
    return _WORD.findall(fold_text(value))


def _contains(haystack: list[str], needle: list[str]) -> bool:
    """Return whether the words occur contiguously as whole words."""
    size = len(needle)
    if not size:
        return False
    return any(
        haystack[i : i + size] == needle for i in range(len(haystack) - size + 1)
    )


def language_code(value: Any) -> str:
    """Return ``de`` or ``en``; anything else means English."""
    code = value.strip().lower() if isinstance(value, str) else ""
    code = code.replace("_", "-").split("-")[0]
    return code if code in LANGUAGES else "en"


# --- Data ----------------------------------------------------------------------


@dataclass(frozen=True)
class Style:
    """One rule of thumb of the style table."""

    id: str
    names: dict[str, str]
    keywords: tuple[tuple[tuple[str, ...], ...], ...]
    wine_type: str | None
    grape: str | None
    region: str | None
    drink_from: int
    drink_until: int

    def name(self, language: str) -> str:
        """Return the name in a language, English as fallback."""
        return self.names.get(language) or self.names["en"]


@dataclass(frozen=True)
class NameItem:
    """A grape, country, region or winery from the Wikidata lists."""

    id: str
    kind: str
    names: dict[str, str]
    aliases: tuple[str, ...]
    country: str | None = None
    region: str | None = None

    def name(self, language: str) -> str:
        """Return the name in a language, English as fallback."""
        return self.names.get(language) or self.names["en"]


def squash(value: str | None) -> str:
    """Fold a text and drop everything but letters and digits ("Pinot-Noir").

    The key of the label lookup: "Pinot Noir", "pinot-noir" and "PinotNoir"
    are one grape, which is what a model or a label may print.
    """
    return "".join(char for char in fold_text(value) if char.isalnum())


def _lookup(items: list[NameItem]) -> dict[str, NameItem]:
    """Map folded names first, then aliases, to their items (first wins).

    An alias is left out when it is shorter than ``MIN_ALIAS_LENGTH`` ("CA",
    "SA") or when it belongs to more than one item ("Alicante"); the data
    files are cleaned the same way, this guards against files that are not
    (F-140).
    """
    result: dict[str, NameItem] = {}
    names: set[str] = set()
    for item in items:
        for name in item.names.values():
            key = fold_text(name)
            names.add(key)
            result.setdefault(key, item)
    owners: dict[str, set[str]] = {}
    for item in items:
        for alias in item.aliases:
            owners.setdefault(fold_text(alias), set()).add(item.id)
    for item in items:
        for alias in item.aliases:
            key = fold_text(alias)
            if len(key) < MIN_ALIAS_LENGTH or key in names or len(owners[key]) > 1:
                continue
            result.setdefault(key, item)
    return result


def _label_lookup(items: list[NameItem]) -> dict[str, NameItem]:
    """Map the squashed names (not the aliases) of the items to them.

    Used for the canonical spelling only. Aliases are left out on purpose:
    renaming by an alias would turn "Primitivo" into "Zinfandel" (F-143).
    """
    result: dict[str, NameItem] = {}
    for item in items:
        for name in item.names.values():
            result.setdefault(squash(name), item)
    return result


@dataclass
class Knowledge:
    """What the server knows about wine; empty when nothing was loaded."""

    styles: list[Style] = field(default_factory=list)
    grapes: list[NameItem] = field(default_factory=list)
    regions: list[NameItem] = field(default_factory=list)
    wineries: list[NameItem] = field(default_factory=list)
    local_db: Path | None = None
    _grape_names: dict[str, NameItem] = field(default_factory=dict, repr=False)
    _region_names: dict[str, NameItem] = field(default_factory=dict, repr=False)
    _winery_names: dict[str, NameItem] = field(default_factory=dict, repr=False)
    _grape_labels: dict[str, NameItem] = field(default_factory=dict, repr=False)
    _region_labels: dict[str, NameItem] = field(default_factory=dict, repr=False)
    _vocabulary: dict[str, dict[str, list[str]]] = field(
        default_factory=dict, repr=False
    )
    _local_warned: bool = field(default=False, repr=False)
    _generic_words: frozenset[str] = field(
        default=frozenset(_GENERIC_NAME_WORDS | _GENERIC_PRODUCER_WORDS), repr=False
    )

    def index(self) -> None:
        """Build the lookups after the lists were set.

        Must be called after changing a list; the lookups are not kept in sync.
        The generic words also include every grape and region word of more
        than two letters, so "Rioja" or "Merlot" in a name never decides that a
        database record is the same wine (F-36).
        """
        self._grape_names = _lookup(self.grapes)
        self._region_names = _lookup(self.regions)
        self._winery_names = _lookup(self.wineries)
        self._grape_labels = _label_lookup(self.grapes)
        self._region_labels = _label_lookup(self.regions)
        self._vocabulary = {}
        generic = set(_GENERIC_NAME_WORDS) | _GENERIC_PRODUCER_WORDS
        for item in (*self.grapes, *self.regions):
            for text in (*item.names.values(), *item.aliases):
                generic.update(word for word in tokens(text) if len(word) > 2)
        self._generic_words = frozenset(generic)

    # Style table

    def match_styles(self, *texts: str | None) -> list[Style]:
        """Return the styles whose keywords occur in the texts, best first.

        Specificity is the number of keywords of the matching list; the most
        specific match wins and ties keep the order of the file.
        """
        words: list[str] = []
        for text in texts:
            words.extend(tokens(text))
        scored: list[tuple[int, int, Style]] = []
        for order, style in enumerate(self.styles):
            best = 0
            for keyword_list in style.keywords:
                if len(keyword_list) > best and all(
                    _contains(words, list(keyword)) for keyword in keyword_list
                ):
                    best = len(keyword_list)
            if best:
                scored.append((-best, order, style))
        # Sort on (negated specificity, file order) only; ``Style`` is not orderable.
        scored.sort(key=lambda item: item[:2])
        return [style for _, _, style in scored]

    # Names

    def canonical(self, kind: str, value: str, language: str) -> str:
        """Return a grape or region in canonical spelling.

        Each part between commas or slashes that equals a known name of an item
        (ignoring case, accents, spaces and hyphens) becomes the item's name in
        the language; an alias does not rename (F-143), so "Primitivo" stays
        Primitivo. Other parts stay as they are.
        """
        names = self._grape_labels if kind == "grape" else self._region_labels
        if not names:
            return value
        pieces = _SEPARATORS.split(value)
        for position in range(0, len(pieces), 2):
            part = pieces[position].strip()
            item = names.get(squash(part)) if part else None
            if item is not None:
                lead = pieces[position][
                    : len(pieces[position]) - len(pieces[position].lstrip())
                ]
                trail = pieces[position][len(pieces[position].rstrip()) :]
                pieces[position] = lead + item.name(language) + trail
        # A part that now repeats an earlier one goes, with its separator
        # ("Shiraz, Syrah" becomes "Syrah").
        seen: set[str] = set()
        kept: list[str] = []
        for position in range(0, len(pieces), 2):
            key = fold_text(pieces[position])
            if key and key in seen:
                continue
            seen.add(key)
            if kept and position > 0:
                kept.append(pieces[position - 1])
            kept.append(pieces[position])
        return "".join(kept)

    def country(self, region: str | None) -> str | None:
        """Return the English name of the first country named in a region."""
        if not region:
            return None
        for part in _SEPARATORS.split(region)[::2]:
            item = self._region_names.get(fold_text(part.strip()))
            if item is not None and item.kind == "country":
                return item.names["en"]
        return None

    def vocabulary(self, language: str) -> dict[str, list[str]]:
        """Return the sorted grape and region names in a language."""
        if language not in self._vocabulary:
            self._vocabulary[language] = {
                "grapes": _sorted_names(self.grapes, language),
                "regions": _sorted_names(self.regions, language),
            }
        return self._vocabulary[language]

    def winery(self, producer: str | None) -> NameItem | None:
        """Return the winery whose name or alias equals the producer."""
        if not producer or not self._winery_names:
            return None
        return self._winery_names.get(fold_text(producer))

    # Local database

    def local_lookup(self, name: str, producer: str | None) -> dict[str, Any]:
        """Return local wine records and appellations; runs in the executor.

        Without the file the result is empty; any error skips the lookup and
        is logged once.

        The file is private to the user's computer and may be missing or damaged
        at any time, so a failure must never stop the AI call: the answer is
        then just given without database records.
        """
        if self.local_db is None or not self.local_db.is_file():
            return {"wines": [], "appellations": []}
        try:
            return lookup_local_db(
                self.local_db, name, producer, generic=self._generic_words
            )
        except (sqlite3.Error, OSError, ValueError) as err:
            if not self._local_warned:
                self._local_warned = True
                _LOGGER.warning(
                    "Skipping the local wine database %s: %s", self.local_db, err
                )
            return {"wines": [], "appellations": []}


def _sorted_names(items: list[NameItem], language: str) -> list[str]:
    return sorted(
        {item.name(language) for item in items}, key=lambda n: (n.casefold(), n)
    )


# --- Loading -------------------------------------------------------------------


def _read(path: Path, problems: list[str]) -> Any:
    """Read one data file; on any fault note it in ``problems`` and return None.

    The loaders below never raise: a missing or broken file leaves its part of
    the knowledge empty, and the caller logs all problems as one warning.
    """
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        problems.append(f"{path.name} is missing")
    except (OSError, ValueError) as err:
        problems.append(f"{path.name} is unreadable ({err})")
    else:
        if isinstance(data, dict) and data.get("version") == 1:
            return data
        problems.append(f"{path.name} has an unknown format")
    return None


def _is_year_offset(value: Any) -> bool:
    # A style's window is years after the vintage, so 0 to 100 (see _parse_style).
    return isinstance(value, int) and not isinstance(value, bool)


def _parse_style(raw: Any) -> Style | None:
    if not isinstance(raw, dict):
        return None
    names, keywords = raw.get("names"), raw.get("keywords")
    start, end = raw.get("drink_from"), raw.get("drink_until")
    wine_type = raw.get("wine_type")
    if (
        not isinstance(raw.get("id"), str)
        or not isinstance(names, dict)
        or not isinstance(names.get("en"), str)
        or not names["en"]
        or not isinstance(keywords, list)
        or not _is_year_offset(start)
        or not _is_year_offset(end)
        or not 0 <= start <= end <= 100
        or (wine_type is not None and wine_type not in WINE_TYPES)
    ):
        return None
    parsed: list[tuple[tuple[str, ...], ...]] = []
    for keyword_list in keywords:
        if not isinstance(keyword_list, list) or not all(
            isinstance(word, str) and tokens(word) for word in keyword_list
        ):
            return None
        if keyword_list:
            parsed.append(tuple(tuple(tokens(word)) for word in keyword_list))
    if not parsed:
        return None
    return Style(
        id=raw["id"],
        names={
            lang: names[lang]
            for lang in LANGUAGES
            if isinstance(names.get(lang), str) and names[lang]
        },
        keywords=tuple(parsed),
        wine_type=wine_type,
        grape=raw["grape"] if isinstance(raw.get("grape"), str) else None,
        region=raw["region"] if isinstance(raw.get("region"), str) else None,
        drink_from=start,
        drink_until=end,
    )


def _parse_item(raw: Any, kinds: tuple[str, ...]) -> NameItem | None:
    if not isinstance(raw, dict) or raw.get("kind") not in kinds:
        return None
    english = raw.get("en")
    if not isinstance(english, str) or not english.strip():
        return None
    names = {"en": english.strip()}
    german = raw.get("de")
    if isinstance(german, str) and german.strip():
        names["de"] = german.strip()
    aliases = raw.get("aliases")
    return NameItem(
        id=str(raw.get("id", "")),
        kind=raw["kind"],
        names=names,
        aliases=tuple(
            alias.strip()
            for alias in (aliases if isinstance(aliases, list) else [])
            if isinstance(alias, str) and alias.strip()
        ),
        country=raw["country"] if isinstance(raw.get("country"), str) else None,
        region=raw["region"] if isinstance(raw.get("region"), str) else None,
    )


def _load_items(
    directory: Path, name: str, kinds: tuple[str, ...], problems: list[str]
) -> list[NameItem]:
    data = _read(directory / name, problems)
    if data is None:
        return []
    items = [_parse_item(raw, kinds) for raw in data.get("items") or []]
    good = [item for item in items if item is not None]
    if len(good) != len(items):
        problems.append(f"{name} has {len(items) - len(good)} invalid items")
    return good


def load_knowledge(
    directory: Path = KNOWLEDGE_DIR, local_db: Path | None = None
) -> Knowledge:
    """Read the repository files; blocking, run it in the executor.

    Problems are logged once as one warning; the result is then partly or
    wholly empty.
    """
    problems: list[str] = []
    knowledge = Knowledge(local_db=local_db)

    data = _read(directory / "styles.json", problems)
    if data is not None:
        seen: set[str] = set()
        invalid = 0
        for raw in data.get("styles") or []:
            style = _parse_style(raw)
            if style is None or style.id in seen:
                invalid += 1
                continue
            seen.add(style.id)
            knowledge.styles.append(style)
        if invalid:
            problems.append(f"styles.json has {invalid} invalid styles")

    knowledge.grapes = _load_items(directory, "grapes.json", ("grape",), problems)
    knowledge.regions = _load_items(
        directory, "regions.json", ("country", "region"), problems
    )
    knowledge.wineries = _load_items(directory, "wineries.json", ("winery",), problems)
    knowledge.index()
    if problems:
        _LOGGER.warning(
            "Wine knowledge is incomplete, continuing without it: %s",
            "; ".join(problems),
        )
    return knowledge


# --- Script guard --------------------------------------------------------------


def _has_foreign_letters(text: str) -> bool:
    """Return whether a letter is outside the Latin script.

    A character without a Unicode name counts as Latin, so it is not removed.
    """
    return any(
        char.isalpha() and not unicodedata.name(char, "LATIN").startswith("LATIN")
        for char in text
    )


def guard_script(value: str) -> str | None:
    """Remove parts with letters outside the Latin script.

    Parts are separated by commas or slashes. Returns the rest in the original
    separators, or None when nothing is left.

    Applied to the grape and region the model suggests: a model sometimes
    answers a Latin-script label with Cyrillic or CJK text, which would be
    stored and then be unsearchable for the user.
    """
    pieces = _SEPARATORS.split(value)
    kept: list[str] = []
    for position in range(0, len(pieces), 2):
        part = pieces[position]
        if not part.strip() or _has_foreign_letters(part):
            continue
        kept.append(pieces[position - 1] + part if kept else part.lstrip())
    return "".join(kept).strip() or None


# --- Local database ------------------------------------------------------------


def _fts_expression(name: str, producer: str | None) -> str | None:
    """Return the FTS5 query: producer words required, name words optional.

    The words come from ``tokens`` (word characters only), so they can neither contain
    a quote nor an FTS operator; wrapping each in double quotes is therefore
    enough to keep a label text from changing the query. The expression is
    still passed as a bound parameter, never formatted into the SQL.
    """
    name_words = [word for word in tokens(name) if len(word) > 1 and not word.isdigit()]
    producer_words = [word for word in tokens(producer) if len(word) > 1]
    required = [w for w in producer_words if w not in _GENERIC_PRODUCER_WORDS]
    required = required or producer_words
    parts: list[str] = []
    if required:
        parts.append(
            "producer : ("
            + " AND ".join(f'"{word}"' for word in dict.fromkeys(required))
            + ")"
        )
    if name_words:
        parts.append(
            "(" + " OR ".join(f'"{w}"' for w in dict.fromkeys(name_words)) + ")"
        )
    if not required and not name_words:
        return None
    return " AND ".join(parts)


_WINE_COLUMNS: Final = (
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


def distinctive_words(
    name: str | None, producer: str | None, generic: frozenset[str]
) -> set[str]:
    """Return the words of name and producer that identify the wine (F-36)."""
    return {
        word
        for word in (*tokens(name), *tokens(producer))
        if len(word) > 1 and not word.isdigit() and word not in generic
    }


def is_relevant(record: dict[str, Any], distinctive: set[str]) -> bool:
    """Keep a record that has more than half of the identifying words.

    Without identifying words (a style name such as "Rioja Crianza") every
    record counts: they all describe the style.
    """
    if not distinctive:
        return True
    words = set(tokens(record.get("producer"))) | set(tokens(record.get("name")))
    return 2 * len(distinctive & words) > len(distinctive)


def _wine_rows(
    conn: sqlite3.Connection, name: str, producer: str | None, limit: int
) -> list[dict[str, Any]]:
    expression = _fts_expression(name, producer)
    if expression is None:
        return []
    # ``columns`` is built from the constant ``_WINE_COLUMNS``, never from input.
    columns = ", ".join(f"w.{column}" for column in _WINE_COLUMNS)
    try:
        rows = conn.execute(
            f"SELECT {columns} FROM wines_fts JOIN wines w ON w.id = wines_fts.rowid "  # noqa: S608
            "WHERE wines_fts MATCH ? ORDER BY wines_fts.rank LIMIT ?",
            (expression, limit),
        ).fetchall()
    except sqlite3.OperationalError as err:
        if "fts5" not in str(err).lower() and "no such table" not in str(err).lower():
            raise
        rows = _like_rows(conn, name, producer, columns, limit)
    return [
        {key: value for key, value in zip(_WINE_COLUMNS, row, strict=True) if value}
        for row in rows
    ]


def _like_rows(
    conn: sqlite3.Connection,
    name: str,
    producer: str | None,
    columns: str,
    limit: int,
) -> list[tuple[Any, ...]]:
    """Fallback without FTS5: a plain LIKE query on the wine table."""
    clauses: list[str] = []
    arguments: list[Any] = []
    words = [
        w for w in tokens(producer) if len(w) > 1 and w not in _GENERIC_PRODUCER_WORDS
    ]
    for word in dict.fromkeys(words):
        clauses.append("lower(w.producer) LIKE ?")
        arguments.append(f"%{word}%")
    name_words = [w for w in tokens(name) if len(w) > 1 and not w.isdigit()]
    if name_words:
        clauses.append(
            "("
            + " OR ".join("lower(w.name) LIKE ?" for _ in dict.fromkeys(name_words))
            + ")"
        )
        arguments.extend(f"%{word}%" for word in dict.fromkeys(name_words))
    if not clauses:
        return []
    return conn.execute(
        f"SELECT {columns} FROM wines w WHERE {' AND '.join(clauses)} LIMIT ?",  # noqa: S608
        (*arguments, limit),
    ).fetchall()


def _appellation_rows(conn: sqlite3.Connection, name: str) -> list[dict[str, Any]]:
    words = tokens(name)
    found: list[dict[str, Any]] = []
    for row in conn.execute(
        "SELECT name, country, grapes, wine_types FROM appellations ORDER BY id"
    ):
        if _contains(words, tokens(row[0])):
            found.append(
                {
                    key: value
                    for key, value in zip(
                        ("name", "country", "grapes", "wine_types"), row, strict=True
                    )
                    if value
                }
            )
            if len(found) == LOCAL_DB_MAX_APPELLATIONS:
                break
    return found


def lookup_local_db(
    path: Path,
    name: str,
    producer: str | None,
    *,
    generic: frozenset[str] = frozenset(_GENERIC_NAME_WORDS | _GENERIC_PRODUCER_WORDS),
) -> dict[str, Any]:
    """Query the private SQLite file read-only, with a time limit of 2 s.

    Wine records must share most identifying words with the wine (F-36).

    Blocking: call it in the executor. The progress handler aborts a slow query
    (the file may be large and sits on a slow disk) with ``sqlite3.Error``, which
    ``Knowledge.local_lookup`` turns into an empty result. ``mode=ro`` makes the
    integration unable to modify the user's file.
    """
    deadline = time.monotonic() + LOCAL_DB_LIMIT_SECONDS
    conn = sqlite3.connect(f"{path.resolve().as_uri()}?mode=ro", uri=True, timeout=1.0)
    try:
        conn.set_progress_handler(
            lambda: 1 if time.monotonic() > deadline else 0, 10_000
        )
        appellations = _appellation_rows(conn, name)
        # An appellation in the name does not identify the wine either.
        distinctive = distinctive_words(name, producer, generic) - {
            word for entry in appellations for word in tokens(entry["name"])
        }
        return {
            "wines": [
                row
                for row in _wine_rows(conn, name, producer, LOCAL_DB_CANDIDATES)
                if is_relevant(row, distinctive)
            ][:LOCAL_DB_MAX_WINES],
            "appellations": appellations,
        }
    finally:
        conn.close()

#!/usr/bin/env python3
"""Fetch grape, region and winery names from Wikidata (CC0).

Writes ``grapes.json``, ``regions.json`` and ``wineries.json`` into
``custom_components/wine_inventory/knowledge`` (format: specification B.8.6).
Run by hand, standard library only:

    python scripts/fetch_wikidata_names.py [--out DIR] [--date YYYY-MM-DD]
    python scripts/fetch_wikidata_names.py --clean-only [--out DIR]

``--clean-only`` applies the cleaning rules below to the files that are
already there, without network access (used when a new fetch is not possible;
the fetch applies the same rules before it writes).

The queries are split (one per class, wineries per country when a class-wide
query fails) and retried politely to stay clear of the query service timeouts.
"""

from __future__ import annotations

import argparse
import datetime
import json
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ENDPOINT = "https://query.wikidata.org/sparql"
USER_AGENT = (
    "wine-inventory-knowledge-script/1.0 (https://github.com/dotC0Re/wine-inventory)"
)
PAUSE = 3.0  # seconds between queries
RETRY_WAITS = (15, 45, 90)

GRAPE_CLASSES = ["Q958314"]
REGION_CLASSES = ["Q2140699", "Q1565828", "Q654824", "Q2305591", "Q166247"]
WINERY_CLASSES = ["Q156362", "Q20181766"]

MAX_GRAPES = 400
MAX_REGIONS = 2000
MAX_WINERIES = 20000
MAX_ALIASES = 8
MAX_GRAPES_REGIONS_BYTES = 400 * 1024
MAX_WINERIES_BYTES = 3 * 1024 * 1024

# Cleaning rules (F-140, F-143, F-150, F-151).
MIN_ALIAS_LENGTH = 4
# Wikidata labels that are not the name a person writes: "Bordeaux wine region".
LABEL_SUFFIXES = re.compile(
    r"\s*(?:\((?:wine region|wine district|DOC|DO|IPR|DOCa|AOC|IGP|PDO|PGI|"
    r"Weinbaugebiet|Weinregion|Wein)\)"
    r"|\s(?:wine region|wine district|wine|AOC|AVA|PDO|PGI|DOC|Weinanbaugebiet|"
    r"Weinbaugebiet|Weinregion))\s*$",
    re.IGNORECASE,
)
LABEL_PREFIXES = re.compile(
    r"^(?:Weinbau|Weinanbau) (?:in|auf) (?:der |dem |den )?", re.IGNORECASE
)
# Items that are not a wine region or winery at all.
JUNK_LABEL = re.compile(
    r"^Category:|Landscape|Landschaft|Baudenkmal|^Winery (?:at|\()|potatoes|Kartoffeln"
    r"|Weintraubenlandschaften|Weinbaukulturlandschaft|Hügel des Prosecco",
    re.IGNORECASE,
)
# Names that the English label gets in place of Wikidata's (F-150).
PREFERRED = {"Q185439": {"en": "Pfalz"}}
# Words that every winery has; alone they are no producer.
GENERIC_WINERY_WORDS = {
    "weingut", "weinbau", "kellerei", "winery", "wines", "wine", "vineyard",
    "vineyards", "domaine", "chateau", "cantina", "bodega", "bodegas", "tenuta",
    "estate", "winzer", "winzerhof", "weinhaus", "weinkellerei", "the", "and",
    "und", "de", "di", "la", "le", "von", "am", "der", "die", "das",
}  # fmt: skip
STREET = re.compile(
    r"(?:stra(?:ß|ss)e|gasse|weg|platz|allee|ring|ufer|pfad)\s*\d*[a-z]?$"
    r"|\b(?:stra(?:ß|ss)e|gasse|weg|platz|allee)\b.*\d"
    r"|\bin [A-Z][a-z]+ \d",
    re.IGNORECASE,
)

QID = re.compile(r"^[PQ]\d+$")
SEP = "␟"  # unit separator symbol, never part of a label


def run_query(query: str) -> list[dict]:
    """Run one SPARQL query, retrying with growing pauses."""
    url = ENDPOINT + "?" + urllib.parse.urlencode({"query": query})
    request = urllib.request.Request(
        url,
        headers={"User-Agent": USER_AGENT, "Accept": "application/sparql-results+json"},
    )
    last: Exception | None = None
    for attempt in range(len(RETRY_WAITS) + 1):
        try:
            with urllib.request.urlopen(request, timeout=90) as response:
                data = json.load(response)
            time.sleep(PAUSE)
            return data["results"]["bindings"]
        except (urllib.error.URLError, TimeoutError, ValueError, KeyError) as err:
            last = err
            if attempt < len(RETRY_WAITS):
                wait = RETRY_WAITS[attempt]
                print(f"  query failed ({err}); retrying in {wait}s", file=sys.stderr)
                time.sleep(wait)
    raise RuntimeError(f"query failed after retries: {last}")


def value(row: dict, key: str) -> str | None:
    cell = row.get(key)
    return cell["value"] if cell else None


def qid_of(uri: str | None) -> str | None:
    return uri.rsplit("/", 1)[-1] if uri else None


def usable(label: str | None) -> bool:
    return bool(label) and not QID.match(label) and len(label) <= 100


def item_query(class_qid: str, extra: str = "", select: str = "") -> str:
    """Items of a class (and its subclasses) with labels, aliases and sitelinks."""
    return f"""
SELECT ?item
       (SAMPLE(?en) AS ?en_label) (SAMPLE(?de) AS ?de_label)
       (MAX(?links) AS ?sitelinks)
       (GROUP_CONCAT(DISTINCT ?alias; separator="{SEP}") AS ?aliases)
       {select}
WHERE {{
  ?item wdt:P31/wdt:P279* wd:{class_qid} .
  {extra}
  ?item wikibase:sitelinks ?links .
  OPTIONAL {{ ?item rdfs:label ?en . FILTER(LANG(?en) = "en") }}
  OPTIONAL {{ ?item rdfs:label ?de . FILTER(LANG(?de) = "de") }}
  OPTIONAL {{
    ?item skos:altLabel ?alias .
    FILTER(LANG(?alias) = "en" || LANG(?alias) = "de")
  }}
}}
GROUP BY ?item
"""


def build_item(qid: str, kind: str, row: dict) -> dict | None:
    en = value(row, "en_label")
    de = value(row, "de_label")
    if not usable(en) and not usable(de):
        return None
    en = en if usable(en) else de
    de = de if usable(de) else en
    aliases: list[str] = []
    for alias in (value(row, "aliases") or "").split(SEP):
        alias = alias.strip()
        if usable(alias) and alias not in (en, de) and alias not in aliases:
            aliases.append(alias)
    return {
        "id": qid,
        "kind": kind,
        "en": en,
        "de": de,
        "aliases": sorted(aliases, key=str.casefold)[:MAX_ALIASES],
    }


def fold(text: str) -> str:
    """Casefold and drop accents, as the integration compares names."""
    text = unicodedata.normalize("NFKD", text.replace("ß", "ss").casefold())
    return "".join(c for c in text if not unicodedata.combining(c)).strip()


def clean_label(label: str) -> str:
    """Return the common name of a Wikidata label ("Bordeaux wine region")."""
    cleaned = label.strip()
    for _ in range(3):
        before = cleaned
        cleaned = LABEL_PREFIXES.sub("", cleaned)
        cleaned = LABEL_SUFFIXES.sub("", cleaned).strip()
        if cleaned == before:
            break
    if not cleaned or fold(cleaned) in GENERIC_WINERY_WORDS:
        return label.strip()
    return cleaned[0].upper() + cleaned[1:]


def is_producer(item: dict) -> bool:
    """Return whether a winery item names a producer (not "Weingut", an address)."""
    for key in ("en", "de"):
        label = item[key]
        words = [w for w in re.findall(r"\w+", fold(label)) if w]
        if (
            len(fold(label)) < 3
            or JUNK_LABEL.search(label)
            or all(w in GENERIC_WINERY_WORDS or w.isdigit() for w in words)
            or STREET.search(label.strip())
        ):
            return False
    return True


def clean_items(items: list[dict], kind: str) -> list[dict]:
    """Apply the cleaning rules; the order of the items stays.

    * Labels lose Wikidata decoration, ``PREFERRED`` names win; a changed label
      is kept as an alias.
    * Items that are no region or producer are dropped (F-151).
    * An item whose name is already taken by an earlier item is dropped.
    * Aliases shorter than ``MIN_ALIAS_LENGTH`` ("CA", "SA") and aliases that
      are a name of another item or an alias of more than one are removed.
    """
    kept: list[dict] = []
    for original in items:
        item = dict(original)
        if kind != "grape" and item["kind"] != "country":
            if JUNK_LABEL.search(item["en"]) or JUNK_LABEL.search(item["de"]):
                continue
            if kind == "winery" and not is_producer(item):
                continue
        aliases = list(item["aliases"])
        for key in ("en", "de"):
            old = item[key]
            new = PREFERRED.get(item["id"], {}).get(key)
            if new is None and item["kind"] == "region":
                new = clean_label(old)
            if new and new != old:
                item[key] = new
                aliases.append(old)
        item["aliases"] = aliases
        kept.append(item)

    claimed: dict[str, str] = {}
    result: list[dict] = []
    for item in kept:
        keys = {fold(item["en"]), fold(item["de"])}
        if any(claimed.get(key, item["id"]) != item["id"] for key in keys):
            continue
        claimed.update({key: item["id"] for key in keys})
        result.append(item)

    owners: dict[str, set[str]] = {}
    for item in result:
        for alias in item["aliases"]:
            owners.setdefault(fold(alias), set()).add(item["id"])
    for item in result:
        cleaned: list[str] = []
        seen = {fold(item["en"]), fold(item["de"])}
        for alias in item["aliases"]:
            key = fold(alias)
            if (
                len(key) < MIN_ALIAS_LENGTH
                or key in claimed
                or len(owners[key]) > 1
                or key in seen
            ):
                continue
            seen.add(key)
            cleaned.append(alias)
        item["aliases"] = sorted(cleaned, key=str.casefold)[:MAX_ALIASES]
    return result


def fetch_class_items(
    class_qids: list[str], kind: str, extra: str = "", select: str = ""
) -> tuple[dict[str, dict], dict[str, int], dict[str, dict]]:
    """Return items, sitelink counts and the raw rows by QID."""
    items: dict[str, dict] = {}
    links: dict[str, int] = {}
    raw: dict[str, dict] = {}
    for class_qid in class_qids:
        print(f"  class {class_qid} ...", file=sys.stderr)
        rows = run_query(item_query(class_qid, extra, select))
        print(f"    {len(rows)} rows", file=sys.stderr)
        for row in rows:
            qid = qid_of(value(row, "item"))
            if not qid or qid in items:
                continue
            item = build_item(qid, kind, row)
            if item is None:
                continue
            items[qid] = item
            links[qid] = int(value(row, "sitelinks") or 0)
            raw[qid] = row
    return items, links, raw


def top(items: dict[str, dict], links: dict[str, int], limit: int) -> list[dict]:
    ordered = sorted(items, key=lambda q: (-links[q], items[q]["en"].casefold(), q))
    return [items[q] for q in ordered[:limit]]


def fetch_grapes() -> list[dict]:
    print("grapes", file=sys.stderr)
    items, links, _ = fetch_class_items(GRAPE_CLASSES, "grape")
    return top(items, links, MAX_GRAPES)


def fetch_regions() -> tuple[list[dict], dict[str, dict]]:
    """Return the regions and the countries (QID -> item) seen with them."""
    print("regions", file=sys.stderr)
    select = "(SAMPLE(?country) AS ?country_item)"
    extra = "OPTIONAL { ?item wdt:P17 ?country . }"
    items, links, raw = fetch_class_items(REGION_CLASSES, "region", extra, select)
    countries = {}
    for row in raw.values():
        qid = qid_of(value(row, "country_item"))
        if qid:
            countries[qid] = {}
    return top(items, links, MAX_REGIONS), countries


def fetch_wineries() -> tuple[list[dict], dict[str, dict]]:
    print("wineries", file=sys.stderr)
    select = (
        "(SAMPLE(?country_item) AS ?country_qid) "
        "(SAMPLE(?country_en) AS ?country_name) "
        "(SAMPLE(?region_en) AS ?region_name)"
    )
    extra = """
  OPTIONAL {
    ?item wdt:P17 ?country_item .
    ?country_item rdfs:label ?country_en . FILTER(LANG(?country_en) = "en")
  }
  OPTIONAL {
    ?item wdt:P131 ?region_item .
    ?region_item rdfs:label ?region_en . FILTER(LANG(?region_en) = "en")
  }"""
    items, links, raw = fetch_class_items(WINERY_CLASSES, "winery", extra, select)
    countries: dict[str, dict] = {}
    for qid, item in items.items():
        row = raw[qid]
        country = value(row, "country_name")
        region = value(row, "region_name")
        item["country"] = country if usable(country) else None
        item["region"] = region if usable(region) else None
        cqid = qid_of(value(row, "country_qid"))
        if cqid and item["country"]:
            countries[cqid] = {}
    return top(items, links, MAX_WINERIES), countries


def fetch_country_items(country_qids: list[str]) -> list[dict]:
    """Labels and aliases of the wine-producing countries."""
    items: list[dict] = []
    for start in range(0, len(country_qids), 100):
        chunk = country_qids[start : start + 100]
        values = " ".join(f"wd:{q}" for q in chunk)
        query = f"""
SELECT ?item (SAMPLE(?en) AS ?en_label) (SAMPLE(?de) AS ?de_label)
       (GROUP_CONCAT(DISTINCT ?alias; separator="{SEP}") AS ?aliases)
WHERE {{
  VALUES ?item {{ {values} }}
  OPTIONAL {{ ?item rdfs:label ?en . FILTER(LANG(?en) = "en") }}
  OPTIONAL {{ ?item rdfs:label ?de . FILTER(LANG(?de) = "de") }}
  OPTIONAL {{
    ?item skos:altLabel ?alias .
    FILTER(LANG(?alias) = "en" || LANG(?alias) = "de")
  }}
}}
GROUP BY ?item
"""
        for row in run_query(query):
            qid = qid_of(value(row, "item"))
            item = build_item(qid or "", "country", row)
            if item:
                items.append(item)
    return sorted(items, key=lambda i: (i["en"].casefold(), i["id"]))


def dumps_file(retrieved: str, items: list[dict]) -> str:
    """Two-space JSON with one item per line (keeps the files small)."""
    lines = [
        "{",
        '  "version": 1,',
        '  "source": "Wikidata, CC0",',
        f'  "retrieved": "{retrieved}",',
        '  "items": [',
    ]
    body = [
        "    " + json.dumps(item, ensure_ascii=False, separators=(", ", ": "))
        for item in items
    ]
    lines.append(",\n".join(body))
    lines += ["  ]", "}", ""]
    return "\n".join(lines)


def write(path: Path, retrieved: str, items: list[dict]) -> int:
    text = dumps_file(retrieved, items)
    path.write_text(text, encoding="utf-8", newline="\n")
    return len(text.encode("utf-8"))


def clean_files(out: Path) -> None:
    """Clean the files in ``out`` in place, without network access."""
    for name, kind in (
        ("grapes.json", "grape"),
        ("regions.json", "region"),
        ("wineries.json", "winery"),
    ):
        data = json.loads((out / name).read_text(encoding="utf-8"))
        cleaned = clean_items(data["items"], kind)
        write(out / name, data["retrieved"], cleaned)
        print(f"{name}: {len(data['items'])} -> {len(cleaned)} items")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    default_out = (
        Path(__file__).resolve().parent.parent
        / "custom_components"
        / "wine_inventory"
        / "knowledge"
    )
    parser.add_argument("--out", type=Path, default=default_out)
    parser.add_argument("--date", default=datetime.date.today().isoformat())
    parser.add_argument("--clean-only", action="store_true")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    if args.clean_only:
        clean_files(args.out)
        return 0

    grapes = fetch_grapes()
    regions, region_countries = fetch_regions()
    wineries, winery_countries = fetch_wineries()

    country_ids = sorted(set(region_countries) | set(winery_countries))
    countries = fetch_country_items(country_ids)
    region_items = clean_items(countries + regions, "region")
    regions = [item for item in region_items if item["kind"] == "region"]
    countries = [item for item in region_items if item["kind"] == "country"]
    grapes = clean_items(grapes, "grape")
    wineries = clean_items(wineries, "winery")

    # Trim from the least known end until the size caps hold.
    while True:
        small = len(dumps_file(args.date, grapes).encode()) + len(
            dumps_file(args.date, region_items).encode()
        )
        if small <= MAX_GRAPES_REGIONS_BYTES or not regions:
            break
        regions = regions[: int(len(regions) * 0.9)]
        region_items = countries + regions
    while len(dumps_file(args.date, wineries).encode()) > MAX_WINERIES_BYTES:
        wineries = wineries[: int(len(wineries) * 0.9)]

    sizes = {
        "grapes.json": write(args.out / "grapes.json", args.date, grapes),
        "regions.json": write(args.out / "regions.json", args.date, region_items),
        "wineries.json": write(args.out / "wineries.json", args.date, wineries),
    }
    print(
        f"grapes {len(grapes)}, countries {len(countries)}, regions {len(regions)}, "
        f"wineries {len(wineries)}; bytes {sizes}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())

# Wine knowledge data

Free data that helps *Complete with AI* (specification B.8.6, decision E-12).
Nothing here fills a field by itself; the AI answers and the user decides.

## styles.json

Rules of thumb for the typical drinking window of about 100 wine styles
(German, Austrian, French, Italian, Spanish, Portuguese and New World classics,
sparkling, sweet and fortified).

- **Source and licence:** written for this project from general wine knowledge,
  in own wording; MIT, like the rest of the repository. No third-party table was
  copied.
- `drink_from` and `drink_until` are whole years after the vintage for a good
  example of the style; they are a rough guide, not a promise. Individual
  producers and vintages differ a lot.
- A hint always needs a vintage. Non-vintage styles (Champagne, Sekt, Prosecco,
  basic Port) have small offsets, but without a vintage no window can be
  calculated from them.
- Keywords are lowercase words without accents (ä becomes a, é becomes e). A
  style matches when all words of one keyword list occur as whole words in the
  normalized name, grape and region of a wine. Words are meant to be split at
  every character that is not a letter or digit, so "Montepulciano d'Abruzzo"
  and "Châteauneuf-du-Pape" match their lists. Single words are only used where
  they are unambiguous (for example "barolo").
- Order matters only for ties: with the same number of keywords, the style
  earlier in the file wins.

## grapes.json, regions.json, wineries.json

Names for consistent spelling, suggestions and producer lookup.

- **Source and licence:** [Wikidata](https://www.wikidata.org), CC0 1.0
  (public domain dedication). Retrieved on **2026-12-06**.
- `grapes.json`: the 400 grape varieties with the most Wikipedia sitelinks
  (class Q958314).
- `regions.json`: the wine-producing countries found among the regions and
  wineries (`kind` `country`) and wine regions and appellations (`kind`
  `region`; classes Q2140699, Q1565828, Q654824, Q2305591, Q166247 and
  subclasses), most widely known first, at most 2,000.
- `wineries.json`: wineries (Q156362, Q20181766 and subclasses) with country and
  region as English names or `null`, at most 20,000.
- Labels and aliases are English and German only. Items without a usable label
  and labels that are only an identifier are dropped.
- Size caps: grapes and regions together 400 KB, wineries 3 MB. The script
  checks and trims to them.

### Cleaning rules

The script cleans the Wikidata data before it writes (spec F-140, F-143, F-150,
F-151): decoration such as "wine region" or "AOC" is removed from region names
(the old label stays as an alias), aliases under 4 characters or shared by two
items are removed, duplicates of a name are dropped, and wineries that are only
a generic word or a street address are dropped. To apply the rules to the files
without network access:

```sh
python scripts/fetch_wikidata_names.py --clean-only
```

### Regenerate

Standard library only, needs network access, takes a few minutes:

```sh
python scripts/fetch_wikidata_names.py
```

The script queries `https://query.wikidata.org/sparql` one class at a time, waits
between queries and retries failed ones. It overwrites the three files with the
current date as `retrieved`. Review the diff and run `pytest` before committing.

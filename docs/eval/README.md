# Test set for *Complete with AI*

Measures the `wine_inventory/enrich` command against `enrich-cases.json` (spec B.8.6,
B.10.5). The set has two parts:

- `known`: 20 widely known wines with public names (producer and vintage given).
- `style`: 10 common styles without a producer, where knowledge of the style matters.

Reference values are estimates from general wine knowledge, not authoritative; a window
counts as a hit when it overlaps the reference. No household data is part of the set.

## Running it

Only in the development instance (`compose.yaml`), signed in, with an AI Task entity chosen:

1. Open the browser console on the panel page.
2. Paste `run-enrich-eval.js`.
3. Paste `const cases = <contents of enrich-cases.json>.cases;`
4. `const result = await runEnrichEval(document.querySelector("home-assistant").hass, cases);`

`result.summary` holds the rates, `result.rows` one line per wine. Nothing is stored.

## Results

| Date | Version | Model | Set | Type | Grape | Region | Window overlaps | Mean start / end offset (years) | Mean time |
|:--|:--|:--|:--|:--|:--|:--|:--|:--|:--|
| 2026-12-06 | 0.5.1 (baseline) | Ollama `gemma4:26b-a4b-it-qat`, think off | known | 20/20 | 19/20 | 17/20 | 20/20 | 2.1 / 6.3 | 1.7 s |
| 2026-12-06 | 0.5.1 (baseline) | same | style | 10/10 | 8/10 | 7/10 | 10/10 | 1.0 / 1.3 | 1.0 s |
| 2026-12-06 | 0.6.0 dev, knowledge (parts 1–4) | same | known | 20/20 | 20/20 | 14/20 | 20/20 | 2.7 / 5.8 | 2.0 s |
| 2026-12-06 | 0.6.0 dev, knowledge (parts 1–4) | same | style | 10/10 | 10/10 | 8/10 | 9/10 | 0.5 / 1.3 | 1.3 s |
| 2026-12-06 | 0.6.0 dev, after F-29 to F-31 | same | known | 20/20 | 20/20 | 12/20 | 20/20 | 2.7 / 5.5 | 1.9 s |
| 2026-12-06 | 0.6.0 dev, after F-29 to F-31 | same | style | 10/10 | 10/10 | 8/10 | 10/10 | 0.7 / 1.6 | 1.3 s |

Observations on the baseline:

- Famous wines and common styles are largely known; windows for long-lived wines end
  too early (Grange, Tignanello, Rioja, Spätlese: 4–15 years short).
- Grape lists contain invented or garbled parts: "Bobal" in Châteauneuf-du-Pape,
  "Petit Verdon", text in Korean or Vietnamese inside the grape field, "Corvinola".
- Regions differ in depth and spelling ("Rhône Valley", "USA, Santa Cruz Mountains"); a
  generic style ("Grauburgunder trocken", "Blaufränkisch", "Ruby Port") often gets no region.
- The set says little about unknown producers, the most common case in a household; the
  knowledge of producers (B.8.6) is checked with the development stock instead.

Observations with the knowledge (spec B.8.6, rulings F-29 to F-31):

- Grape lists are clean and canonical: no garbled names, no foreign script, "Shiraz" and
  "Syrah" no longer both. One invented part remains ("Tarbes" in the Provence rosé).
- The region rate falls because answers get more specific ("Margaux AOC", "Barbaresco",
  "Porto", "Chianti Classico", "Mosel" for a Saar wine): the metric wants every reference
  keyword. The name lists hold appellations but no administrative wine regions, so
  "Toscana" stays as it is instead of becoming "Tuscany".
- The model leans on the rules of thumb. Before F-31 it copied short rules (Malbec,
  Spätlese); afterwards the classified-growth rule gave *Château Margaux* 2025–2055.
  Long-lived wines still end early (Monte Bello −14, Tignanello −9, Spätlese −13 years).
- The hint now appears only when the wine itself names a style (12 of 20 known wines, 7 of
  10 styles, before F-29: 17 and 7); every hint fitted the suggested window.
- Known quirks: with German as the language "Spätburgunder" becomes "Pinot noir" (the German
  Wikidata label); for "Crémant d'Alsace" the Alsace rule wins over the Crémant rule.

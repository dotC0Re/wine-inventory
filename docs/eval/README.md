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

Observations on the baseline:

- Famous wines and common styles are largely known; windows for long-lived wines end
  too early (Grange, Tignanello, Rioja, Spätlese: 4–15 years short).
- Grape lists contain invented or garbled parts: "Bobal" in Châteauneuf-du-Pape,
  "Petit Verdon", text in Korean or Vietnamese inside the grape field, "Corvinola".
- Regions differ in depth and spelling ("Rhône Valley", "USA, Santa Cruz Mountains"); a
  generic style ("Grauburgunder trocken", "Blaufränkisch", "Ruby Port") often gets no region.
- The set says little about unknown producers, the most common case in a household; the
  knowledge of producers (B.8.6) is checked with the development stock instead.

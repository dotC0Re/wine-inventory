# Test set for *Complete with AI*

Measures the `wine_inventory/enrich` command against `enrich-cases.json` (spec B.8.6,
B.10.5). The set has two parts:

- `known`: 20 widely known wines with public names (producer and vintage given).
- `style`: 10 common styles without a producer, where knowledge of the style matters.

Reference values are estimates from general wine knowledge, not authoritative; they were
written with the help of an AI, so the public set cannot prove much on its own. A window
counts as a hit when it overlaps the reference. No household data is part of the set.

Case file version 2: `region` is a list of groups, each group a list of accepted
alternatives, and every group must occur in the answer (`[["france"], ["bordeaux",
"margaux", "medoc"]]`). Version 1 lists single keywords; the runner reads both.

## Running it

Only in the development instance (`compose.yaml`), signed in, with an AI Task entity chosen:

1. Open the browser console on the panel page.
2. Paste `run-enrich-eval.js`.
3. Paste `const cases = <contents of enrich-cases.json>.cases;`
4. `const result = await runEnrichEval(document.querySelector("home-assistant").hass, cases, options);`

Without `options` every case runs once with all knowledge. `repeats` runs each case several
times, because the answers vary between runs; `configs` compares knowledge blocks through the
`context` field of `enrich` (spec F-33):

```js
const options = {
  repeats: 3,
  configs: {
    none: [],
    all: null,
    "no records": ["own", "rules", "producer"],
    "no rules": ["own", "producer", "records"],
  },
};
```

`result.summary` has one line per configuration and set: hit rates as the mean over the runs
with the lowest and highest run in brackets, mean absolute start and end offset of the window,
`end_bias` (negative: windows end too early), time and number of hints. `result.rows` has one
line per call. Nothing is stored.

Tip: copying the two files to `.dev/config/www/eval/` serves them at `/local/eval/`, so the
console can `fetch` them instead of pasting.

## Own cases (private)

The public set holds famous wines that the model mostly knows already. The common case at
home, a producer the model does not know, needs references from the own stock:

1. Export the stock in the panel (⋮ → *Download export*) and keep the file outside the repository.
2. `python scripts/eval/cases_from_export.py EXPORT.json` writes `.dev/eval/own-cases.json`
   (gitignored). Windows the AI estimated are left out as references.
3. Check every reference by hand: grape and region may come from earlier AI suggestions.
4. Run the eval with these cases in the development instance, whose stock must not contain
   the same wines (the block of own entries would give the answer away).

Results of own cases stay private; only the rates go into the table below, as set `own`.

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

### Comparison of the knowledge blocks (2026-12-06)

Case file version 2 (regions with alternatives), 3 runs per case and configuration, Ollama
`gemma4:26b-a4b-it-qat` with think off, 0.6.0 development state, private database with
X-Wines and PDO. Rates are the mean over the runs, the lowest and highest run in brackets.
`End bias` is the mean signed end offset: negative means windows end too early.

| Configuration (`context`) | Set | Type | Grape | Region | Window overlaps | Start / end offset | End bias | Time |
|:--|:--|:--|:--|:--|:--|:--|:--|:--|
| none (`[]`) | known | 100 % | 95 % | 97 % (95–100) | 100 % | 3.6 / 6.0 | −4.5 | 1.3 s |
| all | known | 100 % | 100 % | 100 % | 97 % (90–100) | 3.1 / 6.1 | −3.8 | 1.3 s |
| no records | known | 100 % | 95 % | 93 % (90–95) | 100 % | 3.3 / 5.4 | −4.9 | 1.1 s |
| no rules | known | 100 % | 100 % | 98 % (95–100) | 97 % (95–100) | 3.2 / 7.4 | −4.2 | 1.3 s |
| none (`[]`) | style | 100 % | 80 % | 93 % (90–100) | 97 % (90–100) | 1.0 / 1.5 | −0.4 | 1.0 s |
| all | style | 100 % | 97 % (90–100) | 100 % | 100 % | 0.5 / 1.1 | +0.2 | 1.3 s |
| no records | style | 100 % | 87 % (80–90) | 90 % | 100 % | 0.5 / 1.0 | +0.2 | 1.0 s |
| no rules | style | 100 % | 97 % (90–100) | 100 % | 93 % (90–100) | 0.8 / 1.3 | +0.4 | 1.2 s |

Findings:

- With alternatives for the region, the region is almost always right, with or without
  knowledge; the earlier "drop" was the metric. Earlier rows in the table above are not
  comparable with these.
- Without knowledge the model leaves the grape of fortified and sparkling wines empty
  (Tawny and Ruby Port, Crémant) and once names Pinot blanc for a Grauburgunder; the records
  of the private database fill these gaps. That is the clearest gain.
- The window barely moves. Known wines end about 4 years too early in every configuration;
  Monte Bello (−12 to −15), Scharzhofberger Spätlese (−8 to −13) and Tignanello (−8) stay
  short whatever the context. The rules help a little (end offset 6.1 instead of 7.4; the
  classified-growth rule fixes Château Margaux, −2 instead of −10) and occasionally overshoot
  (Château d'Yquem +12 to +25 years past the reference).
- The knowledge costs no noticeable time (1.1–1.3 s).
- Limits: the references are estimates written with the help of an AI, and famous wines are
  the easy case. The next step needs own cases with references checked by hand.

### Own cases: everyday wines (2026-12-06)

24 everyday wines from the client's purchases at one merchant, all from one country, mostly
unknown producers. The payload holds name and vintage only, as typed from an invoice. The
references come from the merchant's product pages: type, grapes, appellation and "keeps until
about the end of <year>" as the end of the window (the start is not given, so only the end
offset counts). Case file and per-wine results stay private in `.dev/`. Same model and
settings as above, 3 runs per configuration.

| Configuration (`context`) | Type | Grape | Region | Window overlaps | End offset | End bias | Wrong country | Time |
|:--|:--|:--|:--|:--|:--|:--|:--|:--|
| none (`[]`) | 97 % (96–100) | 60 % (58–63) | 21 % (17–25) | 96 % | 2.6 | +1.0 | 17 of 72 | 1.3 s |
| all | 96 % | 69 % (67–71) | 50 % | 94 % (92–96) | 2.0 | +0.1 | 10 of 72 | 1.2 s |
| no records | 99 % (96–100) | 65 % (63–71) | 24 % (21–25) | 94 % (92–96) | 2.6 | +0.7 | 17 of 72 | 1.1 s |
| no rules | 93 % (92–96) | 69 % (63–75) | 51 % (50–54) | 93 % (83–100) | 2.0 | +0.2 | 7 of 72 | 1.2 s |

"Wrong country" counts answers that name a region in another country; an empty region does
not count.

Findings:

- This is the hard case, and here the knowledge matters: the records of the private
  database more than double the region rate (21 % → 50 %) and add about 9 points for the
  grape. The rules add nothing, because no generic style name matches these wines.
- Without a producer the model guesses with confidence: a quarter of the answers put the wine
  in another country (California, Australia, Brazil, southern France) with grapes to match.
  The records halve that, but 10 to 17 of 72 wrong countries remain the main error.
- The window of everyday wines is close to the merchant's: the end is about 2 years off on
  average without bias. Long-lived wines (public set) are the problem, not these.
- Ideas with the largest expected gain: tell the model what it may assume (for example the
  usual country or merchant of the stock) and let it leave region and grape empty when it
  does not know the wine, instead of guessing; take region and grape from a database record
  only when the match is clear.

### Own cases after F-34 and F-35 (2026-12-06)

The instruction now asks to leave origin and grape empty for a wine the model does not know
(F-34), and a stock profile names the usual countries (F-35). The development stock was
padded for this run with 25 placeholder entries (20 from the wines' country, 3 and 2 from two
others) and cleaned up afterwards. Same cases, model and settings, 3 runs. "Country right"
counts answers whose region names the right country; "country only" answers name nothing
else, which the region metric counts as a miss.

| Configuration (`context`) | Type | Grape | Region | Country right | Wrong country | Empty region | Country only | End offset | Errors |
|:--|:--|:--|:--|:--|:--|:--|:--|:--|:--|
| none (`[]`) | 96 % | 54 % (50–58) | 10 % (8–13) | 41 of 72 | 9 | 22 | 2 | 2.7 | 2 |
| no profile | 89 % (88–92) | 61 % (58–63) | 49 % (46–50) | 46 of 72 | 3 | 23 | 1 | 2.3 | 5 |
| all | 94 % (92–96) | 60 % (54–63) | 44 % (42–46) | 64 of 72 | 1 | 7 | 24 | 2.1 | 1 |

Before F-34 the same counts were 55 of 72 right and 17 (none) or 10 (all) wrong. Errors are
`no_suggestions`: the model left every field empty; they count as misses for the type.

Public set with all blocks, 2 runs: known 100 % type, 98 % grape, 95 % region, 98 % windows,
end offset 6.1 (bias −4.2); styles 100 % type, 85 % grape (97 % before: Ruby Port and
Crémant now come without grape), 100 % region. No public wine was moved to the stock's
country.

Findings:

- F-34 does what it should: wrong countries fall from 10 to 3 of 72 with the knowledge, the
  region rate stays (49 %). The price is more empty fields, also for some grapes the model
  knew (grape 69 % → 61 %).
- The profile turns most empty regions into the right country alone: wrong countries 1 of 72,
  the country right in 64 of 72 answers. It cannot be judged yet for wines from other
  countries in a stock dominated by one country; the own cases are all from one country.

### Own cases after F-36 (2026-12-06)

Database records must now share most distinctive words of the name (F-36), and the
instruction allows the typical grapes of a style or appellation in the name. Same setup as
above (padded stock, 3 runs).

| Configuration (`context`) | Type | Grape | Region | Country right | Wrong country | Empty region | Country only | Grape wrong | Grape empty | End offset |
|:--|:--|:--|:--|:--|:--|:--|:--|:--|:--|:--|
| no profile | 93 % (92–96) | 63 % | 44 % (42–46) | 56 of 72 | 1 | 15 | 0 | 17 | 10 | 2.3 |
| all | 97 % (96–100) | 58 % | 39 % (38–42) | 71 of 72 | 0 | 1 | 25 | 19 | 11 | 2.1 |

Public set with all blocks, 2 runs: known 100 % type, 100 % grape, 98 % region, 98 % windows,
end offset 5.3 (bias −5.0); styles 100 % in type, grape, region and windows.

Findings:

- The filter removes the misleading records; the styles get their grapes back (85 % → 100 %).
- The country is now almost always right with the profile (71 of 72), but the full region
  rate falls (44 % → 39 %): with fewer records the model names the country alone more often.
- The grape of unknown wines does not improve: without records the model still names the
  country's commonest grapes instead of leaving the field empty (19 wrong, 11 empty of 72).
  From name and vintage alone the grape of such a wine cannot be known; it comes reliably
  only from the label (photo capture reads it, B.7) or from the merchant's data.


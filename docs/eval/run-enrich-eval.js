// Measure "Complete with AI" on a test set (spec B.8.6, B.10.5).
//
// Run in the browser console of the development instance, signed in:
//   1. paste this file,
//   2. paste `const cases = <contents of enrich-cases.json>.cases;`,
//   3. `const result = await runEnrichEval(document.querySelector("home-assistant").hass, cases);`
// Options: `repeats` (runs per case and configuration) and `configs`, a map from a label to
// the `context` sent to `enrich` (null = all knowledge blocks, [] = none, F-33), e.g.
//   { repeats: 3, configs: { none: [], all: null, "no records": ["own", "rules", "producer"] } }
// `result.summary` holds one line per configuration and set (mean over the runs, with the
// lowest and highest run), `result.rows` one line per call. `window.__enrichEval` shows the
// progress while it runs. Nothing is stored.

/* exported runEnrichEval */
async function runEnrichEval(
  hass,
  cases,
  { language = "en", aiEntity = "primary", repeats = 1, configs = { all: null } } = {},
) {
  const fold = (text) =>
    String(text ?? "")
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  // Case file version 1 lists keywords, version 2 groups of alternatives.
  const groups = (region) => region.map((group) => (Array.isArray(group) ? group : [group]));
  const regionHits = (value, region) =>
    groups(region).filter((group) => group.some((word) => fold(value).includes(word))).length;
  const progress = { done: 0, total: cases.length * repeats * Object.keys(configs).length };
  globalThis.__enrichEval = progress;
  const rows = [];
  for (const [config, context] of Object.entries(configs)) {
    for (let run = 1; run <= repeats; run += 1) {
      for (const { wine, reference, set = "all" } of cases) {
        const payload = {
          name: wine.name,
          producer: wine.producer ?? null,
          vintage: wine.vintage ?? null,
          vintage_kind: wine.vintage == null ? "non_vintage" : "known",
          wine_type: "unknown",
          bottle_size_ml: 750,
          region: null,
          grape: null,
        };
        const message = { type: "wine_inventory/enrich", wine: payload, ai_entity: aiEntity, language };
        if (context !== null) message.context = context;
        const started = performance.now();
        let answer = null;
        let error = null;
        try {
          answer = await hass.callWS(message);
        } catch (err) {
          error = err.code ?? String(err);
        }
        const s = answer?.suggestions ?? {};
        const window = s.drink_from != null ? [s.drink_from, s.drink_until] : null;
        const ref = reference.window;
        // A reference may give only the end of the window (`[null, 2030]`).
        const overlap = window && ref ? window[0] <= ref[1] && (ref[0] ?? -Infinity) <= window[1] : null;
        const wanted = groups(reference.region ?? []);
        rows.push({
          config,
          run,
          set,
          wine: `${wine.name} ${wine.vintage ?? "NV"}`,
          seconds: Math.round((performance.now() - started) / 100) / 10,
          error,
          type: s.wine_type ?? null,
          type_ok: reference.wine_type == null ? null : s.wine_type === reference.wine_type,
          grape: s.grape ?? null,
          grape_ok: reference.grape?.length
            ? reference.grape.some((word) => fold(s.grape).includes(word))
            : null,
          region: s.region ?? null,
          region_ok: wanted.length ? regionHits(s.region, wanted) === wanted.length : null,
          window: window ? window.join("–") : null,
          reference: ref ? `${ref[0] ?? "…"}–${ref[1]}` : null,
          window_ok: ref ? overlap === true : window === null,
          start_off: window && ref && ref[0] != null ? window[0] - ref[0] : null,
          end_off: window && ref ? window[1] - ref[1] : null,
          hint: answer?.hint ?? null,
        });
        progress.done += 1;
      }
    }
  }
  const round = (value) => (value === null ? null : Math.round(value * 10) / 10);
  const mean = (values) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);
  const rate = (part, key) => {
    // Share of hits per run; cases without a reference for the field do not count.
    const perRun = [...new Set(part.map((row) => row.run))].map((run) => {
      const scored = part.filter((row) => row.run === run && row[key] !== null);
      return scored.length ? scored.filter((row) => row[key]).length / scored.length : null;
    });
    const valid = perRun.filter((value) => value !== null);
    if (!valid.length) return null;
    const pct = (value) => Math.round(value * 100);
    const low = pct(Math.min(...valid));
    const high = pct(Math.max(...valid));
    return low === high ? `${pct(mean(valid))} %` : `${pct(mean(valid))} % (${low}–${high})`;
  };
  const summary = [];
  for (const config of Object.keys(configs)) {
    for (const set of [...new Set(rows.map((row) => row.set))]) {
      const part = rows.filter((row) => row.config === config && row.set === set);
      const starts = part.filter((row) => row.start_off !== null);
      const ends = part.filter((row) => row.end_off !== null);
      summary.push({
        config,
        set,
        calls: part.length,
        errors: part.filter((row) => row.error).length,
        type: rate(part, "type_ok"),
        grape: rate(part, "grape_ok"),
        region: rate(part, "region_ok"),
        window: rate(part, "window_ok"),
        start_off: round(mean(starts.map((row) => Math.abs(row.start_off)))),
        end_off: round(mean(ends.map((row) => Math.abs(row.end_off)))),
        end_bias: round(mean(ends.map((row) => row.end_off))),
        seconds: round(mean(part.map((row) => row.seconds))),
        hints: part.filter((row) => row.hint).length,
      });
    }
  }
  console.table(summary);
  return { summary, rows };
}

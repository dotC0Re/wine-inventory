// Measure "Complete with AI" on the test set (spec B.8.6, B.10.5).
//
// Run in the browser console of the development instance, signed in:
//   1. paste this file,
//   2. paste `const cases = <contents of enrich-cases.json>.cases;`,
//   3. `const result = await runEnrichEval(document.querySelector("home-assistant").hass, cases);`
// `result.summary` holds the rates; `result.rows` one line per wine. Nothing is stored.

/* exported runEnrichEval */
async function runEnrichEval(hass, cases, { language = "en", aiEntity = "primary" } = {}) {
  const fold = (text) =>
    String(text ?? "")
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  const hits = (value, keywords) => keywords.filter((word) => fold(value).includes(word)).length;
  const rows = [];
  for (const { wine, reference } of cases) {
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
    const started = performance.now();
    let answer = null;
    let error = null;
    try {
      answer = await hass.callWS({
        type: "wine_inventory/enrich",
        wine: payload,
        ai_entity: aiEntity,
        language,
      });
    } catch (err) {
      error = err.code ?? String(err);
    }
    const seconds = Math.round((performance.now() - started) / 100) / 10;
    const s = answer?.suggestions ?? {};
    const window = s.drink_from != null ? [s.drink_from, s.drink_until] : null;
    const ref = reference.window;
    const overlap = window && ref ? window[0] <= ref[1] && ref[0] <= window[1] : null;
    rows.push({
      wine: `${wine.name} ${wine.vintage ?? "NV"}`,
      seconds,
      error,
      type: s.wine_type ?? null,
      type_ok: s.wine_type === reference.wine_type,
      grape: s.grape ?? null,
      grape_ok: hits(s.grape, reference.grape) > 0,
      region: s.region ?? null,
      region_hits: `${hits(s.region, reference.region)}/${reference.region.length}`,
      region_ok: hits(s.region, reference.region) === reference.region.length,
      window: window ? window.join("–") : null,
      reference: ref ? ref.join("–") : null,
      window_ok: ref ? overlap === true : window === null,
      start_off: window && ref ? window[0] - ref[0] : null,
      end_off: window && ref ? window[1] - ref[1] : null,
      hint: answer?.hint ?? null,
    });
  }
  const rate = (key) => `${rows.filter((row) => row[key]).length}/${rows.length}`;
  const offs = rows.filter((row) => row.start_off !== null);
  const mean = (key) =>
    offs.length ? Math.round((offs.reduce((sum, row) => sum + Math.abs(row[key]), 0) / offs.length) * 10) / 10 : null;
  const summary = {
    errors: rows.filter((row) => row.error).length,
    type: rate("type_ok"),
    grape: rate("grape_ok"),
    region: rate("region_ok"),
    window: rate("window_ok"),
    mean_start_off: mean("start_off"),
    mean_end_off: mean("end_off"),
    mean_seconds: Math.round((rows.reduce((sum, row) => sum + row.seconds, 0) / rows.length) * 10) / 10,
  };
  console.table(rows);
  console.log(summary);
  return { summary, rows };
}

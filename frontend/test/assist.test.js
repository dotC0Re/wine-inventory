import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MAX_DISH_CHARS,
  applyEnrichment,
  ENRICH_FIELDS,
  canEnrich,
  canPair,
  dishSendable,
  enrichPayload,
  enrichRows,
  hintView,
  keepsAiWindow,
  pairPayload,
  pairResults,
  reasonText,
  withWindowSource,
} from "../src/assist.js";
import { translator } from "../src/i18n.js";
import { emptyForm, formFromWine, parseForm } from "../src/logic.js";

const AI = { ai_entity: "ai_task.local", ai_fallback_entity: null };

function wine(overrides = {}) {
  return {
    id: "w-1",
    name: "Riesling",
    producer: null,
    vintage: 2019,
    vintage_kind: "known",
    wine_type: "unknown",
    bottle_size_ml: 750,
    quantity: 3,
    value_cents: 1290,
    drink_from: null,
    drink_until: null,
    maturity_source: "unknown",
    region: null,
    grape: null,
    note: "Gift from Anna",
    status: "unknown",
    ...overrides,
  };
}

const suggestions = (overrides = {}) => ({
  producer: null,
  wine_type: null,
  region: null,
  grape: null,
  drink_from: null,
  drink_until: null,
  ...overrides,
});

test("Complete with AI needs an AI entity and a name", () => {
  const form = formFromWine(wine(), "en");
  assert.equal(canEnrich(AI, form), true);
  assert.equal(canEnrich(null, form), false);
  assert.equal(canEnrich({ ai_entity: null }, form), false);
  assert.equal(canEnrich(AI, { ...form, name: "  " }), false);
});

test("What goes with needs an AI entity and stock", () => {
  assert.equal(canPair(AI, [wine({ quantity: 0 }), wine({ quantity: 1 })]), true);
  assert.equal(canPair(AI, [wine({ quantity: 0 })]), false);
  assert.equal(canPair(AI, []), false);
  assert.equal(canPair({ ai_entity: null }, [wine()]), false);
});

test("enrich sends only the fields of the contract", () => {
  const form = formFromWine(
    wine({ producer: " Weingut X ", region: "Mosel", wine_type: "white" }),
    "en",
  );
  const { payload, errors } = enrichPayload(form, "primary");
  assert.deepEqual(errors, {});
  assert.deepEqual(payload, {
    wine: {
      name: "Riesling",
      producer: "Weingut X",
      vintage: 2019,
      vintage_kind: "known",
      wine_type: "white",
      bottle_size_ml: 750,
      region: "Mosel",
      grape: null,
    },
    ai_entity: "primary",
  });
  assert.equal("note" in payload.wine, false);
  assert.equal("value_cents" in payload.wine, false);
});

test("enrich uses what is typed, not what is stored", () => {
  const form = { ...formFromWine(wine(), "en"), vintage: "", vintageKind: "non_vintage" };
  const { payload } = enrichPayload(form, "fallback");
  assert.equal(payload.wine.vintage, null);
  assert.equal(payload.wine.vintage_kind, "non_vintage");
  assert.equal(payload.ai_entity, "fallback");
});

test("enrich is stopped only by errors in the fields it sends", () => {
  const base = formFromWine(wine(), "en");
  // A broken value or window is not sent, so it does not matter here.
  const ignored = enrichPayload({ ...base, value: "abc", drinkFrom: "2020" }, "primary");
  assert.deepEqual(ignored.errors, {});
  assert.ok(ignored.payload);
  const stopped = enrichPayload({ ...base, vintage: "19", customSize: "" }, "primary");
  assert.equal(stopped.payload, null);
  assert.deepEqual(Object.keys(stopped.errors), ["vintage"]);
  const size = enrichPayload({ ...base, size: "custom", customSize: "10" }, "primary");
  assert.deepEqual(Object.keys(size.errors), ["customSize"]);
});

test("rows are checked for empty fields and unchecked for replacements", () => {
  const form = formFromWine(wine({ region: "Mosel", wine_type: "white" }), "en");
  const rows = enrichRows(
    form,
    suggestions({
      producer: "Weingut X",
      wine_type: "red",
      region: "Rheingau",
      grape: "Riesling",
      drink_from: 2021,
      drink_until: 2030,
    }),
  );
  assert.deepEqual(rows, [
    { field: "producer", current: null, suggested: "Weingut X", checked: true },
    { field: "wineType", current: "white", suggested: "red", checked: false },
    {
      field: "window",
      current: null,
      suggested: { from: "2021", until: "2030" },
      checked: true,
    },
    { field: "region", current: "Mosel", suggested: "Rheingau", checked: false },
    { field: "grape", current: null, suggested: "Riesling", checked: true },
  ]);
});

test("an unknown type counts as empty", () => {
  const rows = enrichRows(formFromWine(wine(), "en"), suggestions({ wine_type: "white" }));
  assert.deepEqual(rows, [
    { field: "wineType", current: null, suggested: "white", checked: true },
  ]);
  assert.deepEqual(
    enrichRows(formFromWine(wine(), "en"), suggestions({ wine_type: "unknown" })),
    [],
  );
});

test("a filled producer is never offered", () => {
  const form = formFromWine(wine({ producer: "Weingut Y" }), "en");
  assert.deepEqual(enrichRows(form, suggestions({ producer: "Weingut X" })), []);
});

test("a filled window is offered unchecked as one row", () => {
  const form = formFromWine(wine({ drink_from: 2022, drink_until: 2026 }), "en");
  const rows = enrichRows(form, suggestions({ drink_from: 2023, drink_until: 2031 }));
  assert.deepEqual(rows, [
    {
      field: "window",
      current: { from: "2022", until: "2026" },
      suggested: { from: "2023", until: "2031" },
      checked: false,
    },
  ]);
});

test("null, half or reversed suggestions and unchanged values give no row", () => {
  const form = formFromWine(wine({ region: "Mosel" }), "en");
  assert.deepEqual(enrichRows(form, suggestions()), []);
  assert.deepEqual(enrichRows(form, suggestions({ drink_from: 2020 })), []);
  assert.deepEqual(enrichRows(form, suggestions({ drink_from: 2030, drink_until: 2020 })), []);
  assert.deepEqual(enrichRows(form, suggestions({ region: " Mosel ", grape: "" })), []);
  assert.deepEqual(enrichRows(form, null), []);
});

test("the form typed so far is what rows compare with", () => {
  const form = { ...formFromWine(wine(), "en"), grape: "Riesling" };
  assert.deepEqual(enrichRows(form, suggestions({ grape: "Riesling" })), []);
});

test("apply writes only the chosen rows into the form", () => {
  const form = formFromWine(wine({ region: "Mosel" }), "en");
  const rows = enrichRows(
    form,
    suggestions({ wine_type: "white", region: "Rheingau", drink_from: 2021, drink_until: 2030 }),
  );
  const chosen = new Set(rows.filter((row) => row.checked).map((row) => row.field));
  const { form: next, aiWindow } = applyEnrichment(form, rows, chosen);
  assert.equal(next.wineType, "white");
  assert.equal(next.region, "Mosel");
  assert.equal(next.drinkFrom, "2021");
  assert.equal(next.drinkUntil, "2030");
  assert.equal(next.note, form.note);
  assert.deepEqual(aiWindow, { from: 2021, until: 2030 });
  assert.notEqual(next, form);
  assert.equal(form.wineType, "unknown");
});

test("without a chosen window there is no AI window", () => {
  const form = formFromWine(wine(), "en");
  const rows = enrichRows(
    form,
    suggestions({ grape: "Riesling", drink_from: 2021, drink_until: 2030 }),
  );
  const { form: next, aiWindow } = applyEnrichment(form, rows, new Set(["grape"]));
  assert.equal(aiWindow, null);
  assert.equal(next.drinkFrom, "");
  assert.equal(next.grape, "Riesling");
});

test("a kept AI window is saved as an AI estimate, a changed one as manual", () => {
  const base = wine();
  const aiWindow = { from: 2021, until: 2030 };
  const form = { ...formFromWine(base, "en"), drinkFrom: "2021", drinkUntil: "2030" };
  assert.equal(keepsAiWindow(form, aiWindow), true);
  const kept = withWindowSource(parseForm(form, { baseWine: base }).fields, aiWindow);
  assert.equal(kept.maturity_source, "ai_estimate");

  const changed = { ...form, drinkUntil: "2029" };
  assert.equal(keepsAiWindow(changed, aiWindow), false);
  const manual = withWindowSource(parseForm(changed, { baseWine: base }).fields, aiWindow);
  assert.equal(manual.maturity_source, "manual");

  const plain = parseForm(form, { baseWine: base }).fields;
  assert.equal(withWindowSource(plain, null), plain);
  assert.equal(keepsAiWindow(form, null), false);
});

test("reasons become one line", () => {
  assert.equal(reasonText({ reason: "  Ripe\n  now. " }), "Ripe now.");
  assert.equal(reasonText({ reason: null }), "");
  assert.equal(reasonText(null), "");
});

test("a dish has 1 to 500 characters after trimming", () => {
  assert.equal(dishSendable("Lamb"), true);
  assert.equal(dishSendable("   "), false);
  assert.equal(dishSendable(""), false);
  assert.equal(dishSendable("x".repeat(MAX_DISH_CHARS)), true);
  assert.equal(dishSendable(` ${"x".repeat(MAX_DISH_CHARS)} `), true);
  assert.equal(dishSendable("x".repeat(MAX_DISH_CHARS + 1)), false);
  // Counted in code points, as the server does.
  assert.equal(dishSendable("🍷".repeat(MAX_DISH_CHARS)), true);
  assert.deepEqual(pairPayload("  Lamb  ", "primary"), { dish: "Lamb", ai_entity: "primary" });
});

test("pairing results follow the current list", () => {
  const wines = [
    wine({ id: "a" }),
    wine({ id: "b", quantity: 0 }),
    wine({ id: "c" }),
    wine({ id: "d" }),
  ];
  const results = pairResults(
    [
      { wine_id: "c", reason: "Fits.\n" },
      { wine_id: "gone", reason: "Deleted meanwhile." },
      { wine_id: "c", reason: "Again." },
      { wine_id: "a", reason: null },
      { wine_id: "b", reason: "Now empty." },
      { wine_id: "d", reason: "Fourth." },
    ],
    wines,
  );
  assert.deepEqual(
    results.map((result) => [result.wine.id, result.reason]),
    [
      ["c", "Fits."],
      ["a", ""],
      ["b", "Now empty."],
    ],
  );
  assert.deepEqual(pairResults([], wines), []);
  assert.deepEqual(pairResults(null, wines), []);
  assert.deepEqual(pairResults([null, {}], wines), []);
});

test("the empty form has the fields rows read", () => {
  assert.deepEqual(enrichRows(emptyForm(), suggestions({ grape: "Merlot" })), [
    { field: "grape", current: null, suggested: "Merlot", checked: true },
  ]);
});

test("enrich sends wine_id only for an existing wine", () => {
  const form = formFromWine(wine(), "en");
  assert.equal("wine_id" in enrichPayload(form, "primary").payload, false);
  assert.equal("wine_id" in enrichPayload(form, "primary", null).payload, false);
  const edited = enrichPayload(form, "primary", "w-1").payload;
  assert.equal(edited.wine_id, "w-1");
  assert.deepEqual(Object.keys(edited.wine), ENRICH_FIELDS);
});

test("the rule of thumb is shown with its style and years", () => {
  const hint = { style: " Riesling  Kabinett ", drink_from: 2021, drink_until: 2031, fits: true };
  assert.deepEqual(hintView({ hint }), {
    style: "Riesling Kabinett",
    from: 2021,
    until: 2031,
    differs: false,
  });
  assert.equal(hintView({ hint: { ...hint, fits: null } }).differs, false);
  assert.equal(hintView({ hint: { ...hint, fits: false } }).differs, true);
  // Also without a suggested window: the hint does not depend on the rows.
  assert.ok(hintView({ suggestions: {}, hint }));
});

test("no usable hint gives no hint", () => {
  assert.equal(hintView({ hint: null }), null);
  assert.equal(hintView({}), null);
  assert.equal(hintView(null), null);
  assert.equal(hintView({ hint: { style: "", drink_from: 1, drink_until: 2, fits: true } }), null);
  assert.equal(hintView({ hint: { style: "X", drink_from: "1", drink_until: 2 } }), null);
});

test("the hint texts exist in both languages", () => {
  const en = translator("en");
  const de = translator("de");
  const params = { style: "Riesling", from: 2021, until: 2031 };
  assert.equal(en("enrich_hint", params), "Rule of thumb for Riesling: 2021–2031");
  assert.equal(de("enrich_hint", params), "Faustregel für Riesling: 2021–2031");
  assert.equal(en("enrich_hint_differs"), "The suggestion differs from it.");
  assert.equal(de("enrich_hint_differs"), "Der Vorschlag weicht davon ab.");
});

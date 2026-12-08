import assert from "node:assert/strict";
import { test } from "node:test";
import { findDuplicates, findSimilar, matchesSearch } from "../src/identity.js";
import {
  NO_LOCATION,
  atLocation,
  filterWines,
  mergeSuggestions,
  sortWines,
  usedLocations,
  usedValues,
} from "../src/logic.js";
import {
  changedFields,
  emptyForm,
  formFromWine,
  needsWindowQuestion,
  newVintageForm,
  parseForm,
  rebaseForm,
  updateForm,
} from "../src/wine-form.js";

const wine = (overrides = {}) => ({
  id: "1",
  name: "Château Exemple",
  producer: "Domaine Fictif",
  vintage: 2019,
  vintage_kind: "known",
  wine_type: "red",
  bottle_size_ml: 750,
  quantity: 3,
  value_cents: 1250,
  drink_from: 2025,
  drink_until: 2030,
  maturity_source: "source_text",
  region: null,
  grape: null,
  note: null,
  location: null,
  status: "ready",
  ...overrides,
});

test("duplicates compare normalised name and producer, vintage and size exactly", () => {
  const existing = [wine({ name: "Cuvée  Rouge" })];
  const candidate = wine({ id: undefined, name: " CUVÉE rouge ", producer: "domaine fictif" });
  assert.equal(findDuplicates(existing, candidate).length, 1);
  assert.equal(findDuplicates(existing, { ...candidate, vintage: 2020 }).length, 0);
  assert.equal(findDuplicates(existing, { ...candidate, bottle_size_ml: 1500 }).length, 0);
  assert.equal(findDuplicates(existing, candidate, "1").length, 0);
});

test("case folding matches the server", () => {
  const existing = [wine({ name: "Weiß ΟΔΟΣ" })];
  assert.equal(findDuplicates(existing, wine({ name: "WEISS οδοσ" }), null).length, 1);
  assert.equal(findDuplicates(existing, wine({ name: "WEIẞ οδος" }), null).length, 1);
});

test("an empty and a missing producer are the same", () => {
  const existing = [wine({ producer: null })];
  assert.equal(findDuplicates(existing, wine({ producer: "" }), null).length, 1);
});

test("search covers name, producer and vintage and ignores accents", () => {
  assert.ok(matchesSearch(wine(), "chateau"));
  assert.ok(matchesSearch(wine(), "fictif 2019"));
  assert.ok(!matchesSearch(wine(), "2020"));
});

test("similar wines are found while typing", () => {
  assert.deepEqual(findSimilar([wine()], { name: "c" }), []);
  assert.equal(findSimilar([wine()], { name: "exem" }).length, 1);
  assert.equal(findSimilar([wine()], { name: "Château Exemple Grand Vin" }).length, 1);
  assert.equal(findSimilar([wine()], { name: "Riesling" }).length, 0);
  assert.equal(findSimilar([wine({ name: "Ex" })], { name: "Beispiel Extra" }).length, 0);
});

test("empty stock shows only in the catalogue and when searching", () => {
  const wines = [wine(), wine({ id: "2", name: "Leer", quantity: 0, status: "past_window" })];
  const ids = (options) => filterWines(wines, options).map((entry) => entry.id);
  assert.deepEqual(ids({ scope: "all" }), ["1"]);
  assert.deepEqual(ids({ scope: "catalog" }), ["1", "2"]);
  assert.deepEqual(ids({ scope: "all", query: "leer" }), ["2"]);
  assert.deepEqual(ids({ scope: "priority" }), []);
  assert.deepEqual(ids({ scope: "ready", wineType: "white" }), []);
});

test("priority sorts by status, then earliest end, then name", () => {
  const wines = [
    wine({ id: "unknown", status: "unknown", drink_from: null, drink_until: null }),
    wine({ id: "early", status: "too_early", drink_until: 2035 }),
    wine({ id: "ready-b", name: "B", status: "ready", drink_until: 2030 }),
    wine({ id: "ready-a", name: "A", status: "ready", drink_until: 2030 }),
    wine({ id: "ready-z", name: "Z", status: "ready", drink_until: 2029 }),
    wine({ id: "soon", status: "due_soon", drink_until: 2027 }),
    wine({ id: "past", status: "past_window", drink_until: 2024 }),
  ];
  assert.deepEqual(
    sortWines(wines, "priority").map((entry) => entry.id),
    ["past", "soon", "ready-z", "ready-a", "ready-b", "early", "unknown"],
  );
});

test("vintage sort puts wines without a vintage last", () => {
  const wines = [wine({ id: "nv", vintage: null }), wine({ id: "old", vintage: 2001 }), wine()];
  assert.deepEqual(
    sortWines(wines, "vintage").map((entry) => entry.id),
    ["old", "1", "nv"],
  );
});

test("a new wine needs only a name and a quantity", () => {
  const { fields, quantity, errors } = parseForm(
    { ...emptyForm(), name: " Neu " },
    { withQuantity: true },
  );
  assert.deepEqual(errors, {});
  assert.equal(quantity, 1);
  assert.equal(fields.name, "Neu");
  assert.equal(fields.bottle_size_ml, 750);
  assert.equal(fields.vintage_kind, "unknown");
  assert.equal(fields.maturity_source, "unknown");
  assert.equal(fields.value_cents, null);
});

test("invalid input is reported per field", () => {
  const { errors } = parseForm(
    {
      ...emptyForm(),
      name: "x".repeat(161),
      quantity: "1001",
      vintage: "1899",
      vintageKind: "known",
      drinkFrom: "2030",
      drinkUntil: "2029",
      value: "1,234",
    },
    { withQuantity: true },
  );
  assert.deepEqual(Object.keys(errors).sort(), [
    "drinkUntil",
    "name",
    "quantity",
    "value",
    "vintage",
  ]);
});

test("a note may have several lines, a name may not", () => {
  const result = parseForm({ ...emptyForm(), name: "a\nb", note: "one\r\n\ttwo" });
  assert.equal(result.errors.name, "error_control_chars");
  assert.equal(result.errors.note, undefined);
  assert.equal(result.fields.note, "one\n\ttwo");
});

test("typing a vintage and choosing a vintage kind stay consistent", () => {
  let form = updateForm(emptyForm(), "vintage", "2019");
  assert.equal(form.vintageKind, "known");
  assert.equal(updateForm(form, "vintage", "").vintageKind, "unknown");
  form = updateForm(form, "vintageKind", "non_vintage");
  assert.equal(form.vintage, "");
});

test("an untouched form changes nothing and keeps the window's origin", () => {
  const base = wine({ bottle_size_ml: 5000, value_cents: 5 });
  const { fields, errors } = parseForm(formFromWine(base, "de"), { baseWine: base });
  assert.deepEqual(errors, {});
  assert.deepEqual(changedFields(base, fields), {});
});

test("only changed fields are sent, dependent ones together", () => {
  const base = wine();
  const form = { ...formFromWine(base, "de"), drinkUntil: "2031" };
  const { fields } = parseForm(form, { baseWine: base });
  assert.deepEqual(changedFields(base, fields), {
    drink_from: 2025,
    drink_until: 2031,
    maturity_source: "manual",
  });
});

test("rebasing keeps own changes and takes over the others", () => {
  const base = formFromWine(wine(), "de");
  const mine = { ...base, note: "mine" };
  const theirs = formFromWine(wine({ region: "theirs", note: "overruled" }), "de");
  const result = rebaseForm(base, mine, theirs);
  assert.equal(result.note, "mine");
  assert.equal(result.region, "theirs");
});

test("the window question follows identity and type changes", () => {
  const base = wine();
  const ask = (changes, from = base) => {
    const form = { ...formFromWine(from, "de"), ...changes };
    return needsWindowQuestion(from, parseForm(form, { baseWine: from }).fields);
  };
  assert.ok(ask({ vintage: "2020" }));
  assert.ok(ask({ wineType: "white" }));
  assert.ok(ask({ size: "1500" }));
  assert.ok(!ask({ name: "CHÂTEAU EXEMPLE" }), "only the casing");
  assert.ok(!ask({ note: "x" }));
  assert.ok(!ask({ vintage: "2020", drinkUntil: "2032" }), "window already edited");
  const noWindow = wine({ drink_from: null, drink_until: null, maturity_source: "unknown" });
  assert.ok(!ask({ vintage: "2020" }, noWindow));
});

test("newVintageForm takes over master data but not vintage, window, value or note", () => {
  const form = newVintageForm(
    wine({ region: "Nord", grape: "Mix", wine_type: "white", bottle_size_ml: 1500, note: "x" }),
    "de",
  );
  assert.equal(form.name, "Château Exemple");
  assert.equal(form.producer, "Domaine Fictif");
  assert.equal(form.wineType, "white");
  assert.equal(form.size, "1500");
  assert.equal(form.region, "Nord");
  assert.equal(form.grape, "Mix");
  assert.equal(form.vintage, "");
  assert.equal(form.vintageKind, "unknown");
  assert.equal(form.quantity, "1");
  assert.deepEqual([form.value, form.drinkFrom, form.drinkUntil, form.note], ["", "", "", ""]);
});

test("newVintageForm keeps an uncommon size and saves once a vintage is entered", () => {
  const form = newVintageForm(wine({ bottle_size_ml: 900 }), "de");
  assert.equal(form.size, "custom");
  assert.equal(form.customSize, "900");
  const { fields, quantity, errors } = parseForm(updateForm(form, "vintage", "2020"), {
    withQuantity: true,
  });
  assert.deepEqual(errors, {});
  assert.equal(fields.vintage, 2020);
  assert.equal(fields.bottle_size_ml, 900);
  assert.equal(fields.drink_from, null);
  assert.equal(fields.maturity_source, "unknown");
  assert.equal(quantity, 1);
});

test("search also matches the storage place", () => {
  const fridge = wine({ location: "Kühlschrank" });
  assert.ok(matchesSearch(fridge, "kuhlschrank"));
  assert.ok(matchesSearch(fridge, "exemple kühl"));
  assert.ok(!matchesSearch(wine(), "kühlschrank"));
});

test("places compare like names; without place matches empty ones", () => {
  const cellar = wine({ location: "Keller  Nord" });
  assert.ok(atLocation(cellar, " keller nord"));
  assert.ok(!atLocation(cellar, "Keller"));
  assert.ok(!atLocation(cellar, NO_LOCATION));
  assert.ok(atLocation(wine(), NO_LOCATION));
  assert.ok(!atLocation(wine(), "Keller"));
});

test("the place filter narrows the list in every scope", () => {
  const wines = [
    wine({ id: "1", location: "Keller" }),
    wine({ id: "2", location: "keller" }),
    wine({ id: "3", location: "Kühlschrank" }),
    wine({ id: "4" }),
    wine({ id: "5", location: "Keller", quantity: 0 }),
  ];
  const ids = (options) => filterWines(wines, options).map((entry) => entry.id);
  assert.deepEqual(ids({ location: "KELLER" }), ["1", "2"]);
  assert.deepEqual(ids({ location: "Keller", scope: "catalog" }), ["1", "2", "5"]);
  assert.deepEqual(ids({ location: NO_LOCATION }), ["4"]);
  assert.deepEqual(ids({ location: "" }), ["1", "2", "3", "4"]);
  assert.deepEqual(ids({ location: "Keller", query: "kühl" }), []);
});

test("place suggestions come from all variants, by frequency, then alphabetically", () => {
  const wines = [
    wine({ location: "Regal" }),
    wine({ location: "Keller", quantity: 0 }),
    wine({ location: "keller" }),
    wine({ location: " Keller " }),
    wine({ location: "Kühlschrank" }),
    wine({ location: "Regal" }),
    wine({ location: "Abstellraum" }),
    wine({}),
    wine({ location: "" }),
  ];
  assert.deepEqual(usedLocations(wines), ["Keller", "Regal", "Abstellraum", "Kühlschrank"]);
  assert.deepEqual(usedLocations([wine()]), []);
});

test("the place is trimmed, empty becomes null, at most 60 characters", () => {
  const form = { ...emptyForm(), name: "X" };
  assert.equal(parseForm({ ...form, location: "  Keller " }).fields.location, "Keller");
  assert.equal(parseForm({ ...form, location: "   " }).fields.location, null);
  assert.equal(parseForm(form).fields.location, null);
  const long = parseForm({ ...form, location: "x".repeat(61) });
  assert.equal(long.errors.location, "error_location_too_long");
  assert.equal(parseForm({ ...form, location: "ü".repeat(60) }).errors.location, undefined);
  assert.equal(parseForm({ ...form, location: "a	b" }).errors.location, "error_control_chars");
});

test("the place goes through the form and only a changed one is saved", () => {
  const stored = wine({ location: "Keller" });
  const form = formFromWine(stored, "en");
  assert.equal(form.location, "Keller");
  assert.deepEqual(changedFields(stored, parseForm(form, { baseWine: stored }).fields), {});
  const moved = parseForm({ ...form, location: "" }, { baseWine: stored }).fields;
  assert.deepEqual(changedFields(stored, moved), { location: null });
  assert.equal(newVintageForm(stored, "en").location, "Keller");
  const theirs = formFromWine(wine({ location: "Regal" }), "en");
  assert.equal(rebaseForm(form, form, theirs).location, "Regal");
  assert.equal(rebaseForm(form, { ...form, location: "Mine" }, theirs).location, "Mine");
});

test("used values count per field, frequent first, spellings merged", () => {
  const wines = [
    wine({ grape: "Riesling" }),
    wine({ grape: "riesling " }),
    wine({ grape: "Spätburgunder" }),
    wine({ grape: "Merlot" }),
    wine({ grape: "Merlot" }),
    wine({ region: "Mosel" }),
    wine({}),
  ];
  assert.deepEqual(usedValues(wines, "grape"), ["Merlot", "Riesling", "Spätburgunder"]);
  assert.deepEqual(usedValues(wines, "region"), ["Mosel"]);
  assert.deepEqual(usedValues([wine()], "grape"), []);
});

test("suggestions: values in use first, then vocabulary names not listed yet", () => {
  const merged = mergeSuggestions(
    ["Riesling", "Mosel"],
    ["Chardonnay", "riesling", "Mosel ", " Pinot Noir", "Chardonnay", "", 7],
  );
  assert.deepEqual(merged, ["Riesling", "Mosel", "Chardonnay", "Pinot Noir"]);
  assert.deepEqual(mergeSuggestions([], null), []);
  assert.deepEqual(mergeSuggestions(["A"], undefined), ["A"]);
});

test("runOnce lets a second call with the same key pass only after the first ended", async () => {
  const { runOnce } = await import("../src/logic.js");
  const pending = new Set();
  let calls = 0;
  const task = () => new Promise((resolve) => setTimeout(() => { calls += 1; resolve(); }, 10));
  await Promise.all([runOnce(pending, "k", task), runOnce(pending, "k", task), runOnce(pending, "other", task)]);
  assert.equal(calls, 2);
  await runOnce(pending, "k", task);
  assert.equal(calls, 3);
  await assert.rejects(runOnce(pending, "e", () => Promise.reject(new Error("x"))));
  assert.equal(pending.size, 0);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildImport,
  choiceHint,
  completeWine,
  droppedFormFields,
  entryFromItem,
  importedBottles,
  overwriteFields,
  resolveDuplicates,
  targetCandidates,
} from "../src/importing.js";

const stored = (fields) => ({ id: crypto.randomUUID(), quantity: 6, ...completeWine(fields) });

const riesling = stored({
  name: "Riesling trocken",
  producer: "Weingut A",
  vintage: 2023,
  vintage_kind: "known",
  wine_type: "white",
  value_cents: 1250,
  drink_from: 2025,
  drink_until: 2030,
  maturity_source: "manual",
});
const magnum = stored({ name: "Riesling trocken", producer: "Weingut A", vintage: 2023, vintage_kind: "known", bottle_size_ml: 1500, quantity: 1 });
const red = stored({ name: "Rotwein", quantity: 999 });
const wines = [riesling, magnum, red];

const suggestion = (wine, extra = {}) => ({
  wine: completeWine(wine),
  quantity: 3,
  match_wine_id: null,
  dropped: [],
  ...extra,
});

const entry = (wine, extra = {}, key = 0) =>
  entryFromItem(suggestion(wine, extra), key, wines, "en");

test("a match is preselected as an addition, otherwise a new wine", () => {
  const known = entry(
    { name: "Riesling trocken", producer: "Weingut A", vintage: 2023, vintage_kind: "known" },
    { match_wine_id: riesling.id },
  );
  assert.equal(known.mode, "add");
  assert.equal(known.targetId, riesling.id);
  assert.equal(known.overwrite, false);
  assert.equal(known.form.quantity, "3");
  assert.equal(known.form.vintage, "2023");

  const fresh = entry({ name: "Neuer Wein" });
  assert.equal(fresh.mode, "new");
  assert.equal(fresh.targetId, null);

  const gone = entry({ name: "Weg" }, { match_wine_id: crypto.randomUUID() });
  assert.equal(gone.mode, "new", "a match that no longer exists is ignored");
});

test("a similar match is preselected and asks to be checked", () => {
  const read = { name: "RIESLING TROCKEN", producer: "A", vintage: 2023, vintage_kind: "known" };
  const similar = entry(read, { match_wine_id: riesling.id, match_kind: "similar" });
  assert.equal(similar.mode, "add");
  assert.equal(similar.similarId, riesling.id);
  assert.equal(choiceHint(similar, [riesling]), "import_similar_match");
  assert.equal(
    choiceHint({ ...similar, targetId: magnum.id }, [riesling, magnum]),
    null,
    "another wine chosen by hand needs no hint",
  );

  const exact = entry(read, { match_wine_id: riesling.id, match_kind: "exact" });
  assert.equal(exact.similarId, null);
  assert.equal(choiceHint(exact, [riesling]), null);
  const older = entry(read, { match_wine_id: riesling.id });
  assert.equal(older.similarId, null, "an older server sends no kind: an exact match");

  const fresh = entry({ name: "Riesling" });
  assert.equal(choiceHint(fresh, [riesling]), "import_similar_exists");
  assert.equal(choiceHint(fresh, []), null);
});

test("dropped fields are mapped to the form fields that show them", () => {
  assert.deepEqual(
    [...droppedFormFields(["price_per_bottle", "non_vintage", "quantity", "mystery"])].sort(),
    ["quantity", "value", "vintageKind"],
  );
  assert.deepEqual([...droppedFormFields(undefined)], []);
  assert.ok(entry({ name: "X" }, { dropped: ["bottle_size_ml"] }).dropped.has("size"));
});

test("candidates are the chosen wine, exact duplicates and similar wines", () => {
  const fresh = entry({ name: "Riesling trocken", producer: "Weingut A", vintage: 2023, vintage_kind: "known" });
  const candidates = targetCandidates(fresh, wines);
  assert.equal(candidates[0], riesling, "the exact duplicate comes first");
  assert.ok(candidates.includes(magnum), "the other size is a similar wine");
  assert.ok(!candidates.includes(red));
  const chosen = { ...fresh, targetId: red.id };
  assert.equal(targetCandidates(chosen, wines)[0], red);
});

test("overwrite sends only recognised values that differ, never the identity", () => {
  const fields = {
    ...completeWine({ name: "Other name", producer: null, vintage: 2023, vintage_kind: "known" }),
    wine_type: "white",
    value_cents: null,
    drink_from: 2026,
    drink_until: 2032,
    maturity_source: "source_text",
    region: "Somewhere",
    grape: null,
  };
  assert.deepEqual(overwriteFields(riesling, fields), {
    drink_from: 2026,
    drink_until: 2032,
    maturity_source: "source_text",
    region: "Somewhere",
  });
  assert.deepEqual(overwriteFields(riesling, { ...riesling }), {});
});

test("an addition, a new wine and an overwrite become one import", () => {
  const add = {
    ...entry({ name: "Riesling trocken", producer: "Weingut A", vintage: 2023, vintage_kind: "known" }, { match_wine_id: riesling.id }),
  };
  add.form = { ...add.form, value: "13.90" };
  const overwrite = { ...entry({ name: "Riesling", wine_type: "white" }, {}, 1), mode: "add", targetId: magnum.id, overwrite: true };
  const fresh = entry(
    { name: "Neuer Wein", drink_from: 2027, drink_until: 2031, maturity_source: "source_text", value_cents: 990 },
    {},
    2,
  );
  const { items, keys, problems } = buildImport([add, overwrite, fresh], wines);
  assert.equal(problems.size, 0);
  assert.deepEqual(keys, [0, 1, 2]);
  assert.deepEqual(items[0], { wine_id: riesling.id, add: 3 }, "no overwrite: the value stays");
  assert.deepEqual(items[1], { wine_id: magnum.id, add: 3, fields: { wine_type: "white" } });
  assert.equal(items[2].wine.name, "Neuer Wein");
  assert.equal(items[2].wine.quantity, 3);
  assert.equal(items[2].wine.value_cents, 990);
  assert.equal(items[2].wine.maturity_source, "source_text", "an unchanged window keeps its origin");
  assert.equal(importedBottles(items), 9);
});

test("a changed window of a new wine counts as manual", () => {
  const fresh = entry({ name: "Neu", drink_from: 2027, drink_until: 2031, maturity_source: "source_text" });
  fresh.form = { ...fresh.form, drinkUntil: "2033" };
  const { items } = buildImport([fresh], wines);
  assert.equal(items[0].wine.maturity_source, "manual");
});

test("problems stop the import and name the entry", () => {
  const nameless = entry({ name: "X" });
  nameless.form = { ...nameless.form, name: " " };
  const twiceA = entry({ name: "Doppelt" }, {}, 1);
  const twiceB = entry({ name: "doppelt " }, {}, 2);
  const exists = entry({ name: "Riesling trocken", producer: "Weingut A", vintage: 2023, vintage_kind: "known" }, {}, 3);
  const missing = { ...entry({ name: "Y" }, {}, 4), mode: "add", targetId: crypto.randomUUID() };
  const tooMany = { ...entry({ name: "Z" }, {}, 5), mode: "add", targetId: red.id };
  const badQuantity = { ...entry({ name: "Q" }, {}, 6), mode: "add", targetId: riesling.id };
  badQuantity.form = { ...badQuantity.form, quantity: "0" };

  const { problems } = buildImport(
    [nameless, twiceA, twiceB, exists, missing, tooMany, badQuantity],
    wines,
  );
  assert.equal(problems.get(0).fields.name, "error_name_required");
  assert.ok(!problems.has(1));
  assert.deepEqual(problems.get(2).entry, { key: "import_twice", params: { item: 2 } });
  assert.deepEqual(problems.get(3).entry, { key: "import_exists" });
  assert.deepEqual(problems.get(4).entry, { key: "import_target_missing" });
  assert.deepEqual(problems.get(5).entry, { key: "import_too_many", params: { maximum: 1000 } });
  assert.equal(problems.get(6).fields.quantity, "error_quantity_create");
});

test("two additions to one wine count together against the maximum", () => {
  const first = { ...entry({ name: "A" }, {}, 0), mode: "add", targetId: red.id };
  first.form = { ...first.form, quantity: "1" };
  const second = { ...entry({ name: "B" }, {}, 1), mode: "add", targetId: red.id };
  second.form = { ...second.form, quantity: "1" };
  const { problems } = buildImport([first, second], wines);
  assert.ok(!problems.has(0));
  assert.equal(problems.get(1).entry.key, "import_too_many");
});

test("a field error matters for an addition only when overwriting", () => {
  const add = { ...entry({ name: "A" }), mode: "add", targetId: riesling.id };
  add.form = { ...add.form, drinkFrom: "1800" };
  assert.equal(buildImport([add], wines).problems.size, 0);
  assert.equal(buildImport([{ ...add, overwrite: true }], wines).problems.get(0).fields.drinkFrom, "error_year");
});

test("new entries that match an existing wine become additions", () => {
  const exists = entry({ name: "RIESLING  trocken", producer: "weingut a", vintage: 2023, vintage_kind: "known" }, {}, 7);
  const fresh = entry({ name: "Ganz neu" }, {}, 8);
  const { entries, changed } = resolveDuplicates([exists, fresh], wines);
  assert.deepEqual(changed, [7]);
  assert.equal(entries[0].mode, "add");
  assert.equal(entries[0].targetId, riesling.id);
  assert.equal(entries[1], fresh);
  assert.deepEqual(resolveDuplicates(entries, wines).changed, []);
});

test("more than 100 items are refused as a whole", () => {
  const many = Array.from({ length: 101 }, (_, index) => entry({ name: `Wein ${index}` }, {}, index));
  const { problems } = buildImport(many, wines);
  assert.deepEqual(problems.get(null).entry, { key: "import_too_large", params: { maximum: 100 } });
});

test("an invalid price of a bought addition is reported, also without overwrite", () => {
  const add = entry({ name: "Riesling trocken", producer: "Weingut A", vintage: 2023, vintage_kind: "known" }, { match_wine_id: riesling.id });
  add.form = { ...add.form, value: "1.250,00" };
  const { problems, items } = buildImport([add], wines, { source_type: "bought" });
  assert.equal(items.length, 0);
  assert.ok(problems.get(add.key).fields.value);
  // Not bought: the price is not used, so it is no error.
  assert.equal(buildImport([add], wines, { source_type: "gift" }).problems.size, 0);
  assert.equal(buildImport([add], wines).problems.size, 0);
});

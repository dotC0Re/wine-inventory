// Tags (spec B.8.12): normalising, adding, suggestions, the narrowing filter,
// the search and the form.

import assert from "node:assert/strict";
import { test } from "node:test";
import { matchesSearch } from "../src/identity.js";
import { filterWines } from "../src/logic.js";
import { moreEntries, scopeCounts, sheetChanged } from "../src/main-view.js";
import {
  MAX_TAGS,
  activeTags,
  addTag,
  matchesTags,
  normalizeTag,
  parseTag,
  removeTag,
  sameTags,
  sortTags,
  suggestTags,
  tagsText,
  takeTags,
  toggleTag,
  usedTags,
} from "../src/tags.js";
import {
  changedFields,
  emptyForm,
  formFromWine,
  newVintageForm,
  parseForm,
  rebaseForm,
} from "../src/wine-form.js";

const wine = (overrides = {}) => ({
  id: "1",
  name: "Test",
  producer: null,
  vintage: 2020,
  vintage_kind: "known",
  wine_type: "red",
  bottle_size_ml: 750,
  quantity: 2,
  value_cents: null,
  drink_from: null,
  drink_until: null,
  maturity_source: "unknown",
  region: null,
  grape: null,
  note: null,
  location: null,
  tags: [],
  status: "unknown",
  ...overrides,
});

test("a tag is trimmed, inner whitespace collapsed, case kept", () => {
  assert.equal(normalizeTag("  für   Gäste \t "), "für Gäste");
  assert.equal(normalizeTag("BBQ"), "BBQ");
  assert.equal(normalizeTag(null), "");
});

test("a tag is checked for a comma, 24 characters and control characters", () => {
  assert.deepEqual(parseTag("  "), { tag: "", error: "" });
  assert.equal(parseTag("a,b").error, "error_tag_comma");
  assert.equal(parseTag("x".repeat(24)).error, "");
  assert.equal(parseTag("x".repeat(25)).error, "error_tag_too_long");
  // Characters, not UTF-16 units.
  assert.equal(parseTag("🍷".repeat(24)).error, "");
  assert.equal(parseTag("🍷".repeat(25)).error, "error_tag_too_long");
  assert.equal(parseTag("a\u0007b").error, "error_control_chars");
  assert.equal(parseTag("zero​width").error, "error_control_chars");
  assert.equal(parseTag("Für besondere Anlässe").error, "");
});

test("adding keeps the first spelling, sorts by comparison key and stops at eight", () => {
  let tags = [];
  for (const text of ["zum Grillen", "Alltag", "alltag", "ALLTAG", "Geschenk"]) {
    const result = addTag(tags, text);
    assert.equal(result.error, "");
    tags = result.tags;
  }
  assert.deepEqual(tags, ["Alltag", "Geschenk", "zum Grillen"]);
  // Straße and STRASSE are one tag (B.5.2).
  assert.deepEqual(addTag(["Straße"], "STRASSE").tags, ["Straße"]);
  assert.deepEqual(addTag(tags, "   ").tags, tags);

  let full = [];
  for (let index = 1; index <= MAX_TAGS; index += 1) full = addTag(full, `tag ${index}`).tags;
  assert.equal(full.length, 8);
  assert.deepEqual(addTag(full, "one more"), { tags: full, error: "error_tags_max" });
  // A tag it already has is no ninth one.
  assert.deepEqual(addTag(full, "TAG 3"), { tags: full, error: "" });
  assert.equal(addTag(tags, "a,b").error, "error_tag_comma");
});

test("removing and comparing tag lists ignores case", () => {
  assert.deepEqual(removeTag(["Alltag", "Geschenk"], "alltag"), ["Geschenk"]);
  assert.equal(sameTags(["b", "A"], ["a", "B"]), true);
  assert.equal(sameTags(["a"], ["a", "b"]), false);
  assert.deepEqual(sortTags(["b", "Ä", "a"]), ["a", "b", "Ä"]);
});

test("text with commas becomes tags and the rest stays in the field", () => {
  assert.deepEqual(takeTags([], "für Gäste, Geschenk,Gr"), {
    tags: ["für Gäste", "Geschenk"],
    rest: "Gr",
    error: "",
  });
  assert.deepEqual(takeTags(["a"], "abc"), { tags: ["a"], rest: "abc", error: "" });
  assert.deepEqual(takeTags(["a"], "b,"), { tags: ["a", "b"], rest: "", error: "" });
  // A part that fails stays in the field with what follows it.
  const bad = takeTags([], `${"x".repeat(30)},ok,rest`);
  assert.equal(bad.error, "error_tag_too_long");
  assert.deepEqual(bad.tags, []);
  assert.equal(bad.rest, `${"x".repeat(30)},ok,rest`);
});

test("used tags are counted once per wine, most used first, in the most frequent spelling", () => {
  const wines = [
    wine({ id: "1", tags: ["Geschenk", "Alltag"] }),
    wine({ id: "2", tags: ["geschenk"] }),
    wine({ id: "3", tags: ["Geschenk", "grillen"], quantity: 0 }),
    wine({ id: "4", tags: ["Alltag"] }),
    wine({ id: "5" }),
  ];
  assert.deepEqual(usedTags(wines, "de-DE"), [
    { tag: "Geschenk", count: 3 },
    { tag: "Alltag", count: 2 },
    { tag: "grillen", count: 1 },
  ]);
  assert.deepEqual(usedTags([]), []);
  assert.deepEqual(usedTags([wine({ tags: ["A", "a"] })]), [{ tag: "A", count: 1 }]);
});

test("suggestions skip tags the wine has, narrow while typing and show at most eight", () => {
  const used = Array.from({ length: 10 }, (_, index) => ({
    tag: `Tag ${String.fromCharCode(97 + index)}`,
    count: 10 - index,
  }));
  assert.equal(suggestTags(used, []).length, 8);
  assert.deepEqual(
    suggestTags(used, ["tag a"]).map((entry) => entry.tag).slice(0, 2),
    ["Tag b", "Tag c"],
  );
  assert.deepEqual(suggestTags(used, [], "tag j"), [{ tag: "Tag j", count: 1 }]);
  assert.deepEqual(suggestTags(used, [], "zzz"), []);
  // Accents and case do not matter.
  assert.deepEqual(suggestTags([{ tag: "Für Gäste", count: 1 }], [], "fur gas").length, 1);
  // A wine with the most tags gets no suggestions.
  const eight = Array.from({ length: 8 }, (_, index) => `x${index}`);
  assert.deepEqual(suggestTags(used, eight), []);
});

test("chosen filter tags narrow: a wine needs all of them", () => {
  const wines = [
    wine({ id: "1", tags: ["für Gäste", "Geschenk"] }),
    wine({ id: "2", tags: ["für Gäste"] }),
    wine({ id: "3", tags: ["Geschenk"] }),
    wine({ id: "4" }),
  ];
  const ids = (tags) => filterWines(wines, { tags }).map((entry) => entry.id);
  assert.deepEqual(ids([]), ["1", "2", "3", "4"]);
  assert.deepEqual(ids(["für Gäste"]), ["1", "2"]);
  assert.deepEqual(ids(["für Gäste", "geschenk"]), ["1"]);
  assert.deepEqual(ids(["nobody"]), []);
  assert.equal(matchesTags(wine(), []), true);
  assert.equal(matchesTags({ id: "x" }, ["a"]), false);
  // Together with the wine type and the scope.
  assert.deepEqual(
    filterWines([wine({ id: "5", wine_type: "white", tags: ["a"] }), wines[0]], {
      tags: ["a"],
      wineType: "white",
    }).map((entry) => entry.id),
    ["5"],
  );
});

test("a chosen tag that no wine has any more is dropped", () => {
  const used = [
    { tag: "Geschenk", count: 2 },
    { tag: "Alltag", count: 1 },
  ];
  assert.deepEqual(activeTags(used, ["alltag", "weg", "Geschenk", "GESCHENK"]), [
    "Alltag",
    "Geschenk",
  ]);
  assert.deepEqual(activeTags([], ["x"]), []);
  assert.deepEqual(toggleTag(["a"], "B"), ["a", "B"]);
  assert.deepEqual(toggleTag(["a", "B"], "b"), ["a"]);
});

test("the search also matches tags", () => {
  const tagged = wine({ name: "Barolo", tags: ["für Gäste", "Geschenk"] });
  assert.equal(matchesSearch(tagged, "gäste"), true);
  assert.equal(matchesSearch(tagged, "gaste barolo"), true);
  assert.equal(matchesSearch(tagged, "geschenk 2020"), true);
  assert.equal(matchesSearch(tagged, "grillen"), false);
  assert.equal(matchesSearch({ ...tagged, tags: undefined }, "barolo"), true);
});

test("tags are part of the tooltip text, not of the row", () => {
  assert.equal(tagsText(wine({ tags: ["a", "b"] })), "a, b");
  assert.equal(tagsText(wine()), "");
  assert.equal(tagsText({}), "");
});

test("scope counts, the filter dot and the menu follow the tags", () => {
  const wines = [wine({ id: "1", tags: ["a"] }), wine({ id: "2" })];
  assert.equal(scopeCounts(wines, { tags: ["a"] }).all, 1);
  assert.equal(scopeCounts(wines).all, 2);
  assert.equal(sheetChanged({ tags: ["a"] }), true);
  assert.equal(sheetChanged({ tags: [] }), false);
  assert.deepEqual(moreEntries({ hasData: true, isAdmin: true, hasTags: true }), [
    "tags",
    "export",
    "restore",
    "settings",
  ]);
  assert.deepEqual(moreEntries({ hasData: true, isAdmin: false }), ["export"]);
});

test("the form holds tags and takes a tag still in the field along", () => {
  const form = emptyForm();
  assert.deepEqual(form.tags, []);
  assert.equal(form.tagInput, "");
  const base = { ...form, name: "X" };
  assert.deepEqual(parseForm(base).fields.tags, []);
  const typed = parseForm({ ...base, tags: ["Geschenk"], tagInput: "  Alltag " });
  assert.deepEqual(typed.fields.tags, ["Alltag", "Geschenk"]);
  assert.equal(typed.errors.tags, undefined);
  assert.equal(parseForm({ ...base, tagInput: "a,b" }).errors.tags, "error_tag_comma");
  assert.equal(parseForm({ ...base, tagInput: "x".repeat(25) }).errors.tags, "error_tag_too_long");
  const full = Array.from({ length: 8 }, (_, index) => `t${index}`);
  assert.equal(parseForm({ ...base, tags: full, tagInput: "ninth" }).errors.tags, "error_tags_max");
  // A tag it has already is no error even at eight.
  assert.equal(parseForm({ ...base, tags: full, tagInput: "T3" }).errors.tags, undefined);
});

test("only changed tags are sent, and an unchanged list sends nothing", () => {
  const stored = wine({ tags: ["Alltag", "Geschenk"] });
  const form = formFromWine(stored, "en");
  assert.deepEqual(form.tags, ["Alltag", "Geschenk"]);
  assert.deepEqual(changedFields(stored, parseForm(form, { baseWine: stored }).fields), {});
  const added = parseForm({ ...form, tagInput: "Fest" }, { baseWine: stored }).fields;
  assert.deepEqual(changedFields(stored, added), { tags: ["Alltag", "Fest", "Geschenk"] });
  const cleared = parseForm({ ...form, tags: [] }, { baseWine: stored }).fields;
  assert.deepEqual(changedFields(stored, cleared), { tags: [] });
  // A wine from an older server has no tags: an empty list is no change.
  const old = wine();
  delete old.tags;
  assert.deepEqual(changedFields(old, parseForm(formFromWine(old, "en"), { baseWine: old }).fields), {});
  // A different spelling is a change.
  const respelled = parseForm({ ...form, tags: ["alltag", "Geschenk"] }, { baseWine: stored }).fields;
  assert.deepEqual(changedFields(stored, respelled), { tags: ["alltag", "Geschenk"] });
});

test("after a conflict untouched tags take the server's, changed ones are kept", () => {
  const base = formFromWine(wine({ tags: ["a"] }), "en");
  const theirs = formFromWine(wine({ tags: ["a", "b"] }), "en");
  assert.deepEqual(rebaseForm(base, base, theirs).tags, ["a", "b"]);
  assert.deepEqual(rebaseForm(base, { ...base, tags: ["c"] }, theirs).tags, ["c"]);
  // A copy of the same list counts as untouched.
  assert.deepEqual(rebaseForm(base, { ...base, tags: [...base.tags] }, theirs).tags, ["a", "b"]);
});

test("a new vintage takes the tags over", () => {
  const form = newVintageForm(wine({ tags: ["Geschenk"], note: "old", vintage: 2018 }), "en");
  assert.deepEqual(form.tags, ["Geschenk"]);
  assert.equal(form.note, "");
  assert.equal(form.vintage, "");
});

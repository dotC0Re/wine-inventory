// The acquisition log and the origin of bottles (spec B.8.10): the form logic.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_ORIGIN_TYPE,
  ORIGIN_TYPES,
  adjustFields,
  bottlesByType,
  emptyOrigin,
  entryFields,
  entryLine,
  isDefaultOrigin,
  lastPaid,
  originChanged,
  originFromEntry,
  originObject,
  originSummary,
  parseOrigin,
  parseSource,
  plainSources,
  sourceLabelKey,
  suggestionsFor,
  updateOrigin,
} from "../src/acquisition.js";
import { errorText, toInventoryError } from "../src/errors.js";
import { formatEuros } from "../src/stats.js";
import { historyFilters, isFiltered } from "../src/history.js";
import { buildImport, entryFromItem, importOriginDefaults, itemOrigin } from "../src/importing.js";
import { STRINGS, translator } from "../src/i18n.js";
import { readAddress, writeAddress } from "../src/period.js";

const ZONE = "Europe/Berlin";
const NOW = new Date("2026-12-08T15:00:00Z");

test("the origin types are bought, gift and other; bought is the default", () => {
  assert.deepEqual(ORIGIN_TYPES, ["bought", "gift", "other"]);
  assert.equal(DEFAULT_ORIGIN_TYPE, "bought");
});

test("a source is trimmed, one line and at most 100 characters; empty becomes null", () => {
  assert.deepEqual(parseSource("  Weingut Beispiel "), { source: "Weingut Beispiel" });
  assert.deepEqual(parseSource("   "), { source: null });
  assert.deepEqual(parseSource(undefined), { source: null });
  assert.deepEqual(parseSource("x".repeat(100)), { source: "x".repeat(100) });
  assert.deepEqual(parseSource("x".repeat(101)), { error: "error_source" });
  assert.deepEqual(parseSource("one\ntwo"), { error: "error_source" });
});

test("switching the type keeps the text and drops the price unless it is bought", () => {
  let form = { ...emptyOrigin("2026-12-08"), source: "Anna", price: "11,90", note: "x" };
  form = updateOrigin(form, "type", "gift");
  assert.deepEqual(form, { type: "gift", source: "Anna", price: "", day: "2026-12-08", note: "x" });
  form = updateOrigin(form, "type", "bought");
  assert.equal(form.source, "Anna");
  assert.equal(form.price, "");
  // Other fields do not touch the price.
  const priced = updateOrigin(emptyOrigin(), "price", "5");
  assert.equal(updateOrigin(priced, "source", "Shop").price, "5");
});

test("an untouched form is the default origin and sends nothing", () => {
  const { origin, errors } = parseOrigin(emptyOrigin("2026-12-08"), { timeZone: ZONE, now: NOW });
  assert.deepEqual(errors, {});
  assert.deepEqual(origin, { source_type: "bought", source: null, price_cents: null, note: null });
  assert.ok(isDefaultOrigin(origin));
  assert.deepEqual(adjustFields(origin), {});
  assert.equal(originObject(origin), null);
});

test("price, source and note are parsed; a day other than today is sent as 12:00 local", () => {
  const form = {
    type: "bought",
    source: " Weingut Beispiel ",
    price: "11,90",
    day: "2026-12-02",
    note: " order 17 ",
  };
  const { origin, errors } = parseOrigin(form, { timeZone: ZONE, now: NOW });
  assert.deepEqual(errors, {});
  assert.deepEqual(origin, {
    source_type: "bought",
    source: "Weingut Beispiel",
    price_cents: 1190,
    note: "order 17",
    at: "2026-12-02T11:00:00.000Z",
  });
  assert.deepEqual(adjustFields(origin), {
    source_type: "bought",
    source: "Weingut Beispiel",
    price_cents: 1190,
    origin_note: "order 17",
    at: "2026-12-02T11:00:00.000Z",
  });
  assert.deepEqual(originObject(origin), {
    source_type: "bought",
    source: "Weingut Beispiel",
    price_cents: 1190,
    note: "order 17",
    at: "2026-12-02T11:00:00.000Z",
  });
  assert.deepEqual(entryFields(origin).note, "order 17");
});

test("a gift never carries a price; the type alone is not the default", () => {
  const { origin } = parseOrigin(
    { type: "gift", source: "Anna", price: "5", day: "", note: "" },
    { timeZone: ZONE, now: NOW },
  );
  assert.equal(origin.price_cents, null);
  assert.deepEqual(adjustFields(origin), { source_type: "gift", source: "Anna" });
  const other = parseOrigin(
    { ...emptyOrigin(), type: "other" },
    { timeZone: ZONE, now: NOW },
  ).origin;
  assert.deepEqual(adjustFields(other), { source_type: "other" });
});

test("a bad price, source, note or day is reported by field", () => {
  const { errors } = parseOrigin(
    { type: "bought", source: "a\nb", price: "1.000", day: "2027-01-01", note: "x".repeat(501) },
    { timeZone: ZONE, now: NOW },
  );
  assert.deepEqual(errors, {
    source: "error_source",
    price: "error_value",
    day: "error_date",
    note: "error_note",
  });
});

test("a change sends `at` only for another day and needs a day", () => {
  const unchanged = parseOrigin(
    { ...emptyOrigin("2026-11-30") },
    { timeZone: ZONE, unchangedDay: "2026-11-30", now: NOW },
  );
  assert.equal(unchanged.origin.at, undefined);
  const moved = parseOrigin(
    { ...emptyOrigin("2026-11-29") },
    { timeZone: ZONE, unchangedDay: "2026-11-30", now: NOW },
  );
  assert.equal(moved.origin.at, "2026-11-29T11:00:00.000Z");
  const empty = parseOrigin(
    { ...emptyOrigin("") },
    { timeZone: ZONE, unchangedDay: "2026-11-30", now: NOW },
  );
  assert.equal(empty.errors.day, "error_date");
  // Today is not sent for a new entry, so the server uses its own clock.
  const today = parseOrigin({ ...emptyOrigin("2026-12-08") }, { timeZone: ZONE, now: NOW });
  assert.equal(today.origin.at, undefined);
});

test("the form of an entry and the check for changes", () => {
  const entry = {
    at: "2026-12-08T11:00:00.000Z",
    source_type: "gift",
    source: "Anna",
    price_cents: null,
    note: "for a birthday",
  };
  const form = originFromEntry(entry, "en", ZONE);
  assert.deepEqual(form, {
    type: "gift",
    source: "Anna",
    price: "",
    day: "2026-12-08",
    note: "for a birthday",
  });
  assert.equal(originChanged(form, form), false);
  assert.equal(originChanged({ ...form, source: " Anna " }, form), false);
  assert.equal(originChanged({ ...form, source: "Ben" }, form), true);
  const priced = originFromEntry({ ...entry, source_type: "bought", price_cents: 3850 }, "de", ZONE);
  assert.equal(priced.price, "38,50");
});

test("bottles per type, the summary and the last price paid", () => {
  const entries = [
    { count: 1, source_type: "gift", price_cents: null },
    { count: 2, source_type: "bought", price_cents: null },
    { count: 3, source_type: "bought", price_cents: 3850 },
    { count: 4, source_type: "bought", price_cents: 3000 },
  ];
  assert.deepEqual(bottlesByType(entries), { bought: 9, gift: 1, other: 0 });
  assert.deepEqual(bottlesByType(undefined), { bought: 0, gift: 0, other: 0 });
  assert.equal(originSummary(translator("en"), entries), "9 bought · 1 gift");
  assert.equal(originSummary(translator("de"), entries), "9 gekauft · 1 geschenkt");
  assert.equal(originSummary(translator("en"), []), "No origin recorded");
  // Newest first: the first priced bought entry wins; gifts and unpriced ones are skipped.
  assert.equal(lastPaid(entries), 3850);
  assert.equal(lastPaid([{ source_type: "gift", price_cents: 100 }]), null);
  assert.equal(lastPaid([]), null);
});

test("the line of an entry reads like the timeline of the mockup", () => {
  const price = (cents) => formatEuros(cents, "en");
  const en = translator("en");
  const de = translator("de");
  const bought = { count: 6, source_type: "bought", source: "Weingut Beispiel", price_cents: 1190 };
  assert.equal(entryLine(en, bought, price), "6 × bought · Weingut Beispiel · €11.90");
  assert.equal(
    entryLine(de, bought, (cents) => formatEuros(cents, "de")),
    "6 × gekauft · Weingut Beispiel · 11,90 €",
  );
  assert.equal(entryLine(en, { count: 3, source_type: "bought", source: null, price_cents: null }, price), "3 × bought");
  const gift = { count: 1, source_type: "gift", source: "Anna", price_cents: null };
  assert.equal(entryLine(en, gift, price), "1 × from Anna");
  assert.equal(entryLine(de, gift, price), "1 × von Anna");
  assert.equal(entryLine(en, { ...gift, source: null }, price), "1 × gift");
  assert.equal(
    entryLine(en, { count: 2, source_type: "other", source: "Inherited", price_cents: null }, price),
    "2 × other · Inherited",
  );
});

test("suggestions come per type and are cleaned", () => {
  const sources = { bought: ["A", "B", 3, ""], gift: ["Anna"], other: "x" };
  assert.deepEqual(suggestionsFor(sources, "bought"), ["A", "B"]);
  assert.deepEqual(suggestionsFor(sources, "other"), []);
  assert.deepEqual(suggestionsFor(null, "gift"), []);
  assert.deepEqual(plainSources(sources), { bought: ["A", "B"], gift: ["Anna"], other: [] });
  assert.equal(sourceLabelKey("gift"), "origin_source_gift");
  assert.equal(sourceLabelKey("nonsense"), "origin_source_bought");
});

test("every origin text exists in both languages", () => {
  for (const lang of ["en", "de"]) {
    const t = translator(lang);
    for (const type of ORIGIN_TYPES) {
      for (const key of [
        `origin_type_${type}`,
        `origin_source_${type}`,
        `origin_summary_${type}`,
        `origin_line_${type}`,
      ]) {
        assert.ok(STRINGS[lang][key], `${lang} ${key}`);
      }
    }
    assert.equal(t.count("origin_entry_line", 1, { date: "08.12.2026" }).includes("08.12.2026"), true);
    assert.ok(t.count("origin_entry_line_afterwards", 3, { date: "x" }).includes("3"));
  }
  const de = translator("de");
  assert.deepEqual(
    ORIGIN_TYPES.map((type) => de(`origin_type_${type}`)),
    ["Gekauft", "Geschenkt", "Anderweitig"],
  );
  assert.equal(de("origin_source_bought"), "Händler oder Weingut");
  assert.equal(de("origin_source_gift"), "Von wem");
  assert.equal(de("origin_source_other"), "Wie");
  assert.equal(de("dir_out"), "Entnahmen");
  assert.equal(de("dir_in"), "Zugänge");
  assert.equal(de("additions_givers"), "Geschenkt von");
  assert.equal(de("origin_all"), "Herkunft für alle");
  assert.equal(de("origin_add_title"), "Herkunft nachtragen");
  assert.equal(de("origin_section_quantity"), "Herkunft, wenn Flaschen hinzukommen");
  assert.equal(translator("en")("origin_section_quantity"), "Origin when adding bottles");
});

test("the history of additions has its own filters and address", () => {
  assert.deepEqual(historyFilters({ direction: "in" }), { direction: "in" });
  assert.equal(isFiltered({ direction: "in" }), false);
  assert.deepEqual(historyFilters({ direction: "in", sourceType: "gift", reason: "drunk" }), {
    direction: "in",
    source_type: "gift",
  });
  assert.deepEqual(historyFilters({ direction: "out", sourceType: "gift", reason: "drunk" }), {
    reason: "drunk",
  });
  assert.deepEqual(historyFilters({ direction: "in", sourceType: "nonsense" }), { direction: "in" });
  assert.equal(readAddress("?view=history&dir=in", 2026).direction, "in");
  assert.equal(readAddress("?view=stats&dir=in", 2026).direction, "out");
  assert.equal(readAddress("?view=history&dir=sideways", 2026).direction, "out");
  assert.equal(writeAddress("", "history", "all", "in"), "?view=history&dir=in");
  assert.equal(writeAddress("?view=history&dir=in", "history", "all", "out"), "?view=history");
  assert.equal(writeAddress("?view=history&dir=in", "review", "12m", "in"), "?view=review");
  assert.equal(writeAddress("?lang=de", "history", "2025", "in"), "?lang=de&view=history&period=2025&dir=in");
});

test("the new server error keys have texts in both languages", () => {
  const keys = {
    acquisition_not_found: { code: "not_found" },
    origin_needs_addition: {},
    price_needs_purchase: {},
    acquisition_above_stock: { quantity: 6 },
    acquisition_fields_missing: {},
    acquisition_list_required: {},
    too_many_acquisitions: { maximum: 10000 },
    duplicate_acquisition_id: { position: 4 },
    acquisition_wine_unknown: { position: 4 },
  };
  for (const lang of ["en", "de"]) {
    const t = translator(lang);
    for (const [key, placeholders] of Object.entries(keys)) {
      const { code = "invalid_input", ...rest } = placeholders;
      const error = toInventoryError({
        code,
        message: "English",
        translation_key: key,
        translation_placeholders: rest,
      });
      const text = errorText(t, error);
      assert.ok(STRINGS[lang][`exc_${key}`], `${lang} ${key}`);
      assert.ok(!text.includes("{"), `${lang} ${key}: ${text}`);
      assert.ok(!text.includes("English"), `${lang} ${key}: ${text}`);
    }
  }
  // The two keys with their own position are not prefixed with the wine again.
  const duplicate = toInventoryError({
    code: "invalid_input",
    translation_key: "duplicate_acquisition_id",
    translation_placeholders: { position: 4 },
  });
  assert.equal(
    errorText(translator("en"), duplicate),
    "Acquisition entry 4: the ID occurs more than once.",
  );
  for (const field of ["source_type", "source", "price_cents", "count"]) {
    assert.ok(STRINGS.en[`fieldname_${field}`] && STRINGS.de[`fieldname_${field}`], field);
  }
});

test("the import origin comes from the text; every item adds its own price", () => {
  const item = (name, value, extra = {}) => ({
    wine: { name, vintage: 2024, vintage_kind: "known", value_cents: value },
    quantity: 3,
    dropped: [],
    shop: null,
    order_date: null,
    ...extra,
  });
  const items = [
    item("A", 1190),
    item("B", null, { shop: " Weingut Beispiel ", order_date: "2026-12-02" }),
    item("C", 700, { shop: "Elsewhere", order_date: "2026-11-01" }),
  ];
  const { form, read } = importOriginDefaults(items, ZONE, NOW);
  assert.equal(read, true);
  assert.deepEqual(form, {
    type: "bought",
    source: "Weingut Beispiel",
    price: "",
    day: "2026-12-02",
    note: "",
  });
  // A photo names no shop and no date: the fields stay empty and the day is today.
  const empty = importOriginDefaults([item("A", 1190)], ZONE, NOW);
  assert.equal(empty.read, false);
  assert.deepEqual(empty.form, emptyOrigin("2026-12-08"));
  // A photo gives none, even if a server sent them (F-153).
  const photo = importOriginDefaults(items, ZONE, NOW, "photo");
  assert.equal(photo.read, false);
  assert.deepEqual(photo.form, emptyOrigin("2026-12-08"));
  // An invalid day is ignored.
  assert.equal(
    importOriginDefaults([item("A", 1, { order_date: "2026-13-40" })], ZONE, NOW).form.day,
    "2026-12-08",
  );

  const entries = items.map((one, index) => entryFromItem(one, index, [], "en"));
  const shared = parseOrigin(form, { timeZone: ZONE, now: NOW }).origin;
  const built = buildImport(entries, [], shared);
  assert.equal(built.problems.size, 0);
  assert.deepEqual(built.items[0].origin, {
    source_type: "bought",
    source: "Weingut Beispiel",
    price_cents: 1190,
    at: "2026-12-02T11:00:00.000Z",
  });
  assert.equal(built.items[1].origin.price_cents, undefined);
  assert.equal(built.items[2].origin.price_cents, 700);
  // A gift never carries the prices.
  const gift = parseOrigin({ ...form, type: "gift" }, { timeZone: ZONE, now: NOW }).origin;
  assert.equal(buildImport(entries, [], gift).items[0].origin.price_cents, undefined);
  // Nothing to say: nothing is sent, as before 0.9.0.
  const plain = parseOrigin(emptyOrigin("2026-12-08"), { timeZone: ZONE, now: NOW }).origin;
  const bare = buildImport([entryFromItem(item("A", null), 0, [], "en")], [], plain);
  assert.equal(bare.items[0].origin, undefined);
  assert.equal(itemOrigin(null, 100), null);
  // An addition to an existing wine carries the origin too.
  const wines = [
    { id: "w1", name: "A", producer: null, vintage: 2024, bottle_size_ml: 750, quantity: 2 },
  ];
  const added = entryFromItem({ ...item("A", 900), match_wine_id: "w1" }, 0, wines, "en");
  assert.equal(buildImport([added], wines, shared).items[0].origin.price_cents, 900);
});

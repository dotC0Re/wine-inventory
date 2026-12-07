import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CARD_STRINGS,
  cardLanguage,
  cardSize,
  cardTranslator,
  dueWines,
  loadErrorKey,
  normalizeConfig,
  valueText,
} from "../src/card/card-logic.js";

function wine(fields) {
  return {
    id: fields.name,
    producer: null,
    vintage: null,
    bottle_size_ml: 750,
    drink_until: null,
    quantity: 1,
    status: "ready",
    ...fields,
  };
}

test("options get their defaults", () => {
  assert.deepEqual(normalizeConfig({}), { title: null, max_items: 3 });
  assert.deepEqual(normalizeConfig({ type: "custom:wine-inventory-card", title: " Keller " }), {
    type: "custom:wine-inventory-card",
    title: "Keller",
    max_items: 3,
  });
  assert.equal(normalizeConfig({ title: "  " }).title, null);
  assert.equal(normalizeConfig({ title: null, max_items: null }).max_items, 3);
  assert.equal(normalizeConfig({ max_items: 0 }).max_items, 0);
  assert.equal(normalizeConfig({ max_items: 10 }).max_items, 10);
});

test("invalid options are refused", () => {
  for (const config of [null, undefined, "x", [], 3]) {
    assert.throws(() => normalizeConfig(config), /Invalid configuration/, String(config));
  }
  assert.throws(() => normalizeConfig({ title: 5 }), /title/);
  for (const maxItems of [-1, 11, 2.5, "3", true, Number.NaN]) {
    assert.throws(() => normalizeConfig({ max_items: maxItems }), /max_items/, String(maxItems));
  }
});

test("the card size grows with the wines shown", () => {
  assert.equal(cardSize(normalizeConfig({})), 5);
  assert.equal(cardSize(normalizeConfig({ max_items: 0 })), 3);
});

test("only wines in stock that are due are shown, in priority order", () => {
  const wines = [
    wine({ name: "Ready", status: "ready", drink_until: 2020 }),
    wine({ name: "Soon B", status: "due_soon", drink_until: 2027 }),
    wine({ name: "Empty", status: "past_window", drink_until: 2001, quantity: 0 }),
    wine({ name: "Soon A", status: "due_soon", drink_until: 2027 }),
    wine({ name: "Past late", status: "past_window", drink_until: 2025 }),
    wine({ name: "Soon early", status: "due_soon", drink_until: 2026 }),
    wine({ name: "Past early", status: "past_window", drink_until: 2019 }),
    wine({ name: "Keep", status: "too_early" }),
    wine({ name: "Unknown", status: "unknown" }),
  ];
  const names = (list) => list.map((item) => item.name);

  assert.deepEqual(names(dueWines(wines, 10)), [
    "Past early",
    "Past late",
    "Soon early",
    "Soon A",
    "Soon B",
  ]);
  assert.deepEqual(names(dueWines(wines, 3)), ["Past early", "Past late", "Soon early"]);
  assert.deepEqual(dueWines(wines, 0), []);
  assert.deepEqual(dueWines(undefined, 3), []);
  assert.equal(wines[0].name, "Ready", "the input is not reordered");
});

test("wines whose bottles are all reserved are not due on the card", () => {
  const wines = [
    wine({ name: "All reserved", status: "past_window", quantity: 2, reserved: 2 }),
    wine({ name: "One free", status: "due_soon", quantity: 2, reserved: 1 }),
  ];
  assert.deepEqual(
    dueWines(wines, 10).map((item) => item.name),
    ["One free"],
  );
});

test("the value reads as in the panel header", () => {
  const en = cardTranslator("en");
  const de = cardTranslator("de");
  const summary = { bottles: 12, value_cents: 97960, unvalued_bottles: 5 };

  assert.deepEqual(valueText(summary, en), {
    value: "approx. €980",
    unvalued: "(5 without value)",
  });
  const german = valueText(summary, de);
  assert.equal(german.value.replace(/\s/g, " "), "ca. 980 €");
  assert.equal(german.unvalued, "(5 ohne Wert)");
  assert.deepEqual(valueText({ bottles: 2, value_cents: 0, unvalued_bottles: 2 }, en), {
    value: "unknown",
    unvalued: "(2 without value)",
  });
  assert.deepEqual(valueText({ bottles: 0, value_cents: 0, unvalued_bottles: 0 }, en), {
    value: "–",
    unvalued: null,
  });
});

test("the language follows Home Assistant, with English as fallback", () => {
  assert.equal(cardLanguage("de"), "de");
  assert.equal(cardLanguage("de-CH"), "de");
  assert.equal(cardLanguage("fr"), "en");
  assert.equal(cardLanguage(undefined), "en");
  assert.equal(cardTranslator("fr").lang, "en");
  assert.equal(cardTranslator("de")("title"), "Weinkeller");
  assert.equal(cardTranslator("en")("title"), "Wine cellar");
});

test("both languages have the same texts", () => {
  assert.deepEqual(Object.keys(CARD_STRINGS.de).sort(), Object.keys(CARD_STRINGS.en).sort());
});

test("a missing integration is told apart from other errors", () => {
  assert.equal(loadErrorKey({ code: "unknown_command", message: "Unknown command." }), "not_loaded");
  assert.equal(
    loadErrorKey({ error: { code: "not_found", translation_key: "not_loaded" } }),
    "not_loaded",
  );
  assert.equal(loadErrorKey({ code: "not_found", translation_key: "wine_not_found" }), "load_failed");
  assert.equal(loadErrorKey(3), "load_failed");
  assert.equal(loadErrorKey(undefined), "load_failed");
});

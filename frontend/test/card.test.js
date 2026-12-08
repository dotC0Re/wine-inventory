import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CARD_STRINGS,
  cardLanguage,
  cardSize,
  cardTranslator,
  climateEntityIds,
  climateLine,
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
  assert.deepEqual(normalizeConfig({}), { title: null, max_items: 3, show_climate: true });
  assert.deepEqual(normalizeConfig({ type: "custom:wine-inventory-card", title: " Keller " }), {
    type: "custom:wine-inventory-card",
    title: "Keller",
    max_items: 3,
    show_climate: true,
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
  for (const value of ["true", 1, 0, []]) {
    assert.throws(() => normalizeConfig({ show_climate: value }), /show_climate/, String(value));
  }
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

const CLIMATE = {
  configured: true,
  temperature_entity: "sensor.cellar_t",
  humidity_entity: "sensor.cellar_h",
  temperature_unit: "°C",
  problem_entity: "binary_sensor.wine_inventory_climate_problem",
};

function climateStates(overrides = {}) {
  return {
    "sensor.cellar_t": { state: "12.8", attributes: { unit_of_measurement: "°C" } },
    "sensor.cellar_h": { state: "64", attributes: { unit_of_measurement: "%" } },
    "binary_sensor.wine_inventory_climate_problem": { state: "off", attributes: {} },
    ...overrides,
  };
}

test("show_climate defaults to true and can be turned off", () => {
  assert.equal(normalizeConfig({}).show_climate, true);
  assert.equal(normalizeConfig({ show_climate: null }).show_climate, true);
  assert.equal(normalizeConfig({ show_climate: false }).show_climate, false);
  assert.ok(CARD_STRINGS.en.option_show_climate);
});

test("the climate line in English and German", () => {
  assert.deepEqual(climateLine(CLIMATE, climateStates(), cardTranslator("en")), {
    text: "Cellar 12.8 °C · 64 %",
    problem: false,
  });
  assert.equal(
    climateLine(CLIMATE, climateStates(), cardTranslator("de")).text,
    "Keller 12,8 °C · 64 %",
  );
});

test("the climate line leaves out humidity when it is not configured", () => {
  const line = climateLine({ ...CLIMATE, humidity_entity: null }, climateStates(), cardTranslator("en"));
  assert.equal(line.text, "Cellar 12.8 °C");
});

test("the climate line says what is wrong and since when", () => {
  const since = new Date(2026, 11, 8, 14, 20).toISOString();
  const problem = (reason, extra = {}) =>
    climateStates({
      "sensor.cellar_t": { state: "16.9", attributes: { unit_of_measurement: "°C" } },
      "sensor.cellar_h": { state: "58", attributes: { unit_of_measurement: "%" } },
      "binary_sensor.wine_inventory_climate_problem": {
        state: "on",
        attributes: { reason, since, ...extra },
      },
    });
  const en = cardTranslator("en");
  const de = cardTranslator("de");
  assert.deepEqual(climateLine(CLIMATE, problem("temperature_high"), en), {
    text: "⚠ Cellar 16.9 °C · 58 % – too warm since 14:20",
    problem: true,
  });
  assert.equal(
    climateLine(CLIMATE, problem("temperature_high"), de).text,
    "⚠ Keller 16,9 °C · 58 % – zu warm seit 14:20",
  );
  // The time is shown in Home Assistant's time zone, like in the panel.
  const utc = climateStates({
    "binary_sensor.wine_inventory_climate_problem": {
      state: "on",
      attributes: { reason: "temperature_high", since: "2026-12-08T13:20:00+00:00" },
    },
  });
  assert.match(climateLine(CLIMATE, utc, en, "Europe/Berlin").text, / since 14:20$/);
  assert.match(climateLine(CLIMATE, utc, en, "UTC").text, / since 13:20$/);
  const words = {
    temperature_low: ["too cold", "zu kalt"],
    humidity_high: ["too humid", "zu feucht"],
    humidity_low: ["too dry", "zu trocken"],
    no_data: ["no data", "keine Daten"],
  };
  for (const [reason, [english, german]] of Object.entries(words)) {
    assert.match(climateLine(CLIMATE, problem(reason), en).text, new RegExp(` – ${english} since `));
    assert.match(climateLine(CLIMATE, problem(reason), de).text, new RegExp(` – ${german} seit `));
  }
  assert.equal(climateLine(CLIMATE, problem("temperature_high", { since: "x" }), en).text.endsWith("too warm"), true);
  // The time is the start of the current reason, not of the whole problem.
  const active = [
    { reason: "temperature_high", since },
    { reason: "humidity_low", since: new Date(2026, 11, 8, 16, 5).toISOString() },
  ];
  assert.match(climateLine(CLIMATE, problem("humidity_low", { active }), en).text, / too dry since 16:05$/);
  assert.match(climateLine(CLIMATE, problem("humidity_low", { active: [] }), en).text, / too dry since 14:20$/);
  assert.equal(climateLine(CLIMATE, problem("odd"), en).text, "⚠ Cellar 16.9 °C · 58 %");
});

test("unavailable climate values show a dash", () => {
  const en = cardTranslator("en");
  const states = climateStates({
    "sensor.cellar_t": { state: "unavailable", attributes: {} },
    "sensor.cellar_h": { state: "unknown", attributes: {} },
  });
  assert.equal(climateLine(CLIMATE, states, en).text, "Cellar – · –");
  assert.equal(climateLine(CLIMATE, {}, en).text, "Cellar – · –");
});

test("no climate line when the climate is not configured", () => {
  const en = cardTranslator("en");
  assert.equal(climateLine(null, climateStates(), en), null);
  assert.equal(climateLine({ configured: false }, climateStates(), en), null);
  assert.deepEqual(climateEntityIds({ configured: false }), []);
  assert.deepEqual(climateEntityIds(CLIMATE), [
    "sensor.cellar_t",
    "sensor.cellar_h",
    "binary_sensor.wine_inventory_climate_problem",
  ]);
});

// Serving hints (spec B.8.14, V-30): styles, grapes, age, decanting, units, texts.

import assert from "node:assert/strict";
import { test } from "node:test";
import { STRINGS, translator } from "../src/i18n.js";
import {
  DECANTS,
  GLASSES,
  STYLES,
  servingHint,
  servingLine,
  servingStyle,
  servingText,
  temperatureRange,
  temperatureUnitOf,
  wineOfForm,
} from "../src/serving.js";

const YEAR = 2026;
const en = translator("en");
const de = translator("de");

const wine = (wine_type, extra = {}) => ({
  wine_type,
  grape: "",
  name: "Wine",
  vintage: null,
  vintage_kind: "unknown",
  ...extra,
});
const aged = (years) => ({ vintage: YEAR - years, vintage_kind: "known" });

test("every style row gives its temperature and glass", () => {
  const rows = [
    [wine("sparkling", aged(8)), "sparkling_aged", 8, 10, "tulip"],
    [wine("sparkling"), "sparkling", 6, 8, "tulip"],
    [wine("fortified", { name: "Fino La Ina" }), "fino", 7, 9, "sherry"],
    [wine("fortified", { name: "Manzanilla" }), "fino", 7, 9, "sherry"],
    [wine("fortified", { name: "Tawny 10 Year" }), "tawny", 13, 16, "port"],
    [wine("fortified"), "fortified", 15, 18, "port"],
    [wine("dessert"), "dessert", 8, 11, "dessert"],
    [wine("rose"), "rose", 8, 10, "white"],
    [wine("orange"), "orange", 12, 14, "white_large"],
    [wine("white", { grape: "Chardonnay" }), "white_full", 10, 13, "white_large"],
    [wine("white", { grape: "Riesling" }), "white_light", 7, 10, "white"],
    [wine("white", { grape: "Furmint" }), "white", 8, 11, "white"],
    [wine("red", { grape: "Gamay" }), "red_light", 14, 16, "burgundy"],
    [wine("red", { grape: "Syrah" }), "red_full", 16, 18, "bordeaux"],
    [wine("red", { grape: "Dornfelder" }), "red", 15, 17, "red"],
  ];
  for (const [w, style, min, max, glass] of rows) {
    const hint = servingHint(w, YEAR);
    assert.equal(hint.style, style, style);
    assert.deepEqual([hint.min, hint.max, hint.glass], [min, max, glass], style);
    assert.deepEqual(STYLES[style], { min, max, glass });
    assert.ok(GLASSES.includes(glass));
  }
});

test("other and unknown give no hint", () => {
  for (const type of ["other", "unknown", undefined]) {
    assert.equal(servingHint(wine(type), YEAR), null);
    assert.equal(servingText(en, wine(type), YEAR), "");
  }
  assert.equal(servingLine(en, null), "");
});

test("sparkling ages at 8 years, white at 8 years turns full", () => {
  assert.equal(servingStyle(wine("sparkling", aged(7)), YEAR), "sparkling");
  assert.equal(servingStyle(wine("sparkling", aged(8)), YEAR), "sparkling_aged");
  const light = { grape: "Riesling" };
  assert.equal(servingStyle(wine("white", { ...light, ...aged(7) }), YEAR), "white_light");
  assert.equal(servingStyle(wine("white", { ...light, ...aged(8) }), YEAR), "white_full");
  assert.equal(servingStyle(wine("white", aged(8)), YEAR), "white_full");
  assert.equal(servingStyle(wine("white", aged(7)), YEAR), "white");
});

test("an unknown vintage or a non-vintage has no age", () => {
  const unknown = { vintage: 2000, vintage_kind: "unknown" };
  const nonVintage = { vintage: null, vintage_kind: "non_vintage" };
  for (const extra of [unknown, nonVintage]) {
    assert.equal(servingStyle(wine("sparkling", extra), YEAR), "sparkling");
    assert.equal(servingStyle(wine("white", extra), YEAR), "white");
    assert.equal(servingHint(wine("red", { grape: "Syrah", ...extra }), YEAR).decant, null);
    assert.equal(servingHint(wine("red", extra), YEAR).decant, null);
  }
});

test("decanting: younger full reds, 8 to 14 years, 15 years and older, vintage port", () => {
  const decant = (type, grape, years, name = "Wine") =>
    servingHint(wine(type, { grape, name, ...aged(years) }), YEAR).decant;
  assert.equal(decant("red", "Syrah", 0), "hour");
  assert.equal(decant("red", "Syrah", 7), "hour");
  assert.equal(decant("red", "Syrah", 8), "half_hour");
  assert.equal(decant("red", "Syrah", 14), "half_hour");
  assert.equal(decant("red", "Syrah", 15), "sediment");
  assert.equal(decant("red", "", 7), null);
  assert.equal(decant("red", "", 8), "half_hour");
  assert.equal(decant("red", "", 14), "half_hour");
  assert.equal(decant("red", "", 15), "sediment");
  assert.equal(decant("red", "Gamay", 8), null);
  assert.equal(decant("red", "Gamay", 14), null);
  assert.equal(decant("red", "Gamay", 15), "sediment");
  assert.equal(decant("white", "Chardonnay", 20), null);
  assert.equal(decant("fortified", "", 3, "Late Bottled Vintage Port"), "sediment");
  assert.equal(decant("fortified", "", 3, "Ruby Port"), null);
  assert.equal(decant("fortified", "", 3, "Tawny Port"), null);
  assert.ok(DECANTS.includes("hour"));
});

test("a blend with a light and a full grape counts as full", () => {
  const red = wine("red", { grape: "Pinot Noir, Syrah" });
  assert.equal(servingStyle(red, YEAR), "red_full");
  assert.equal(servingStyle(wine("red", { grape: "Gamay, Zweigelt" }), YEAR), "red_light");
  const white = wine("white", { grape: "Riesling / Chardonnay" });
  assert.equal(servingStyle(white, YEAR), "white_full");
});

test("grapes match as whole words, without accents", () => {
  assert.equal(servingStyle(wine("white", { grape: "Grüner Veltliner" }), YEAR), "white_light");
  assert.equal(servingStyle(wine("white", { grape: "Gruner Veltliner" }), YEAR), "white_light");
  assert.equal(servingStyle(wine("white", { grape: "gruner veltliner" }), YEAR), "white_light");
  assert.equal(servingStyle(wine("white", { grape: "Muller Thurgau" }), YEAR), "white_light");
  assert.equal(servingStyle(wine("white", { grape: "Weissburgunder" }), YEAR), "white_full");
  assert.equal(servingStyle(wine("white", { grape: "Semillon" }), YEAR), "white_full");
  assert.equal(servingStyle(wine("red", { grape: "Spatburgunder" }), YEAR), "red_light");
  assert.equal(servingStyle(wine("red", { grape: "St Laurent" }), YEAR), "red_light");
  // Whole word: a part of a longer word is no match.
  assert.equal(servingStyle(wine("white", { grape: "Rieslingx" }), YEAR), "white");
  assert.equal(servingStyle(wine("red", { grape: "Syrahs" }), YEAR), "red");
  assert.equal(servingStyle(wine("red", { grape: "Petite Sirah" }), YEAR), "red_full");
});

test("fortified styles come from the name", () => {
  const style = (name) => servingStyle(wine("fortified", { name }), YEAR);
  assert.equal(style("Tio Pepe Fino"), "fino");
  assert.equal(style("La Gitana MANZANILLA"), "fino");
  assert.equal(style("Colheita Tawny"), "tawny");
  assert.equal(style("Finot"), "fortified");
  assert.equal(style("Vintage Port 2011"), "fortified");
});

test("the form shape follows the current fields", () => {
  const form = {
    wineType: "red",
    grape: "Nebbiolo",
    name: "Barolo",
    vintage: " 2010 ",
    vintageKind: "known",
  };
  const w = wineOfForm(form);
  assert.equal(w.vintage, 2010);
  assert.equal(servingHint(w, YEAR).decant, "sediment");
  assert.equal(servingHint(wineOfForm({ ...form, vintage: "2024" }), YEAR).decant, "hour");
  assert.equal(servingHint(wineOfForm({ ...form, vintage: "20" }), YEAR).decant, null);
  assert.equal(servingHint(wineOfForm({ ...form, vintageKind: "non_vintage" }), YEAR).decant, null);
  assert.equal(servingHint(wineOfForm({ ...form, wineType: "other" }), YEAR), null);
});

test("the line in degrees Celsius and Fahrenheit", () => {
  const w = wine("red", { grape: "Merlot Cabernet Sauvignon", ...aged(3) });
  const hint = servingHint(w, YEAR);
  assert.equal(
    servingLine(en, hint),
    "Serve at 16–18 °C · decant about 1 hour · Bordeaux glass",
  );
  assert.equal(
    servingLine(en, hint, "°F"),
    "Serve at 61–64 °F · decant about 1 hour · Bordeaux glass",
  );
  assert.equal(temperatureRange(servingHint(wine("sparkling"), YEAR), "°F"), "43–46 °F");
  assert.equal(temperatureRange(servingHint(wine("rose"), YEAR), "°C"), "8–10 °C");
  assert.equal(
    servingLine(en, servingHint(wine("rose"), YEAR)),
    "Serve at 8–10 °C · white wine glass",
  );
  assert.equal(servingText(en, w, YEAR), `${servingLine(en, hint)}. Rule of thumb.`);
});

test("the unit comes from Home Assistant", () => {
  assert.equal(temperatureUnitOf({ config: { unit_system: { temperature: "°F" } } }), "°F");
  assert.equal(temperatureUnitOf({ config: { unit_system: { temperature: "°C" } } }), "°C");
  assert.equal(temperatureUnitOf(undefined), "°C");
});

test("the line in German", () => {
  const hint = servingHint(wine("red", { grape: "Syrah", ...aged(16) }), YEAR);
  assert.equal(
    servingLine(de, hint),
    "Servieren bei 16–18 °C · kurz vor dem Servieren dekantieren, Depot in der Flasche lassen · Bordeauxglas",
  );
  assert.equal(
    servingText(de, wine("sparkling"), YEAR),
    "Servieren bei 6–8 °C · Tulpen- oder Weißweinglas. Faustregel.",
  );
});

test("every glass and decanting code has a text in both languages", () => {
  for (const lang of ["en", "de"]) {
    for (const glass of GLASSES) assert.ok(STRINGS[lang][`serving_glass_${glass}`], glass);
    for (const decant of DECANTS) assert.ok(STRINGS[lang][`serving_decant_${decant}`], decant);
  }
  for (const row of Object.values(STYLES)) assert.ok(GLASSES.includes(row.glass));
});

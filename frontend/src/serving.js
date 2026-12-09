// Serving hints (spec B.8.14, V-30): temperature, glass and decanting as a rule
// of thumb, worked out from the type, grape, name and age of a wine. Nothing is
// stored or sent anywhere. No Lit, no DOM access.

import { convertTemperature } from "./climate.js";
import { foldSearch } from "./identity.js";

/** Light white grapes (B.8.14); extended only by a release, with its test. */
export const LIGHT_WHITE = [
  "Riesling",
  "Sauvignon Blanc",
  "Silvaner",
  "Sylvaner",
  "Müller-Thurgau",
  "Rivaner",
  "Grüner Veltliner",
  "Albariño",
  "Muscadet",
  "Melon de Bourgogne",
  "Pinot Grigio",
  "Vermentino",
  "Picpoul",
  "Kerner",
  "Scheurebe",
  "Bacchus",
];

export const FULL_WHITE = [
  "Chardonnay",
  "Viognier",
  "Weißburgunder",
  "Pinot Blanc",
  "Grauburgunder",
  "Pinot Gris",
  "Sémillon",
  "Marsanne",
  "Roussanne",
  "Chenin Blanc",
  "Gewürztraminer",
];

export const LIGHT_RED = [
  "Pinot Noir",
  "Spätburgunder",
  "Frühburgunder",
  "Gamay",
  "Trollinger",
  "Vernatsch",
  "Schiava",
  "St. Laurent",
  "Zweigelt",
  "Cinsault",
];

export const FULL_RED = [
  "Cabernet Sauvignon",
  "Syrah",
  "Shiraz",
  "Nebbiolo",
  "Malbec",
  "Tempranillo",
  "Aglianico",
  "Tannat",
  "Mourvèdre",
  "Monastrell",
  "Primitivo",
  "Zinfandel",
  "Petite Sirah",
  "Sagrantino",
  "Touriga Nacional",
];

/** The style rows: temperature range in °C and glass code. */
export const STYLES = {
  sparkling_aged: { min: 8, max: 10, glass: "tulip" },
  sparkling: { min: 6, max: 8, glass: "tulip" },
  fino: { min: 7, max: 9, glass: "sherry" },
  tawny: { min: 13, max: 16, glass: "port" },
  fortified: { min: 15, max: 18, glass: "port" },
  dessert: { min: 8, max: 11, glass: "dessert" },
  rose: { min: 8, max: 10, glass: "white" },
  orange: { min: 12, max: 14, glass: "white_large" },
  white_full: { min: 10, max: 13, glass: "white_large" },
  white_light: { min: 7, max: 10, glass: "white" },
  white: { min: 8, max: 11, glass: "white" },
  red_light: { min: 14, max: 16, glass: "burgundy" },
  red_full: { min: 16, max: 18, glass: "bordeaux" },
  red: { min: 15, max: 17, glass: "red" },
};

export const GLASSES = [
  "tulip",
  "white",
  "white_large",
  "sherry",
  "port",
  "dessert",
  "burgundy",
  "bordeaux",
  "red",
];
export const DECANTS = ["hour", "half_hour", "sediment"];

/** Letters and digits only, accents folded, padded so a whole word is " word ". */
const words = (text) =>
  ` ${foldSearch(text)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()} `;

/** Whether `text` contains one of the `names` as a whole word or phrase. */
function containsAny(text, names) {
  const haystack = words(text);
  return names.some((name) => {
    const needle = words(name);
    return needle.trim() !== "" && haystack.includes(needle);
  });
}

/** The age of a known vintage in the local year, else null. */
function ageOf(wine, year) {
  const vintage = wine?.vintage;
  if (wine?.vintage_kind !== "known" || !Number.isInteger(vintage)) return null;
  if (!Number.isInteger(year)) return null;
  return year - vintage;
}

const atLeast = (age, years) => age !== null && age >= years;

/** The style of a wine (the first matching row of B.8.14), or null for no hint. */
export function servingStyle(wine, year) {
  const age = ageOf(wine, year);
  const grape = wine?.grape ?? "";
  const name = wine?.name ?? "";
  switch (wine?.wine_type) {
    case "sparkling":
      return atLeast(age, 8) ? "sparkling_aged" : "sparkling";
    case "fortified":
      if (containsAny(name, ["fino", "manzanilla"])) return "fino";
      if (containsAny(name, ["tawny"])) return "tawny";
      return "fortified";
    case "dessert":
      return "dessert";
    case "rose":
      return "rose";
    case "orange":
      return "orange";
    case "white":
      if (containsAny(grape, FULL_WHITE) || atLeast(age, 8)) return "white_full";
      return containsAny(grape, LIGHT_WHITE) ? "white_light" : "white";
    case "red":
      if (containsAny(grape, FULL_RED)) return "red_full";
      return containsAny(grape, LIGHT_RED) ? "red_light" : "red";
    default:
      return null;
  }
}

/** The decanting rule, the first matching row: "hour", "sediment", "half_hour" or null. */
function decantOf(style, wine, age) {
  const red = style === "red_full" || style === "red" || style === "red_light";
  if (style === "red_full" && age !== null && age < 8) return "hour";
  if (
    (red && atLeast(age, 15)) ||
    (["fino", "tawny", "fortified"].includes(style) && containsAny(wine?.name ?? "", ["vintage"]))
  ) {
    return "sediment";
  }
  if ((style === "red_full" || style === "red") && atLeast(age, 8)) return "half_hour";
  return null;
}

/**
 * The serving hint of a wine as codes and numbers, or null for `other`,
 * `unknown` and anything without a rule: `{style, min, max, glass, decant}`
 * with the range in °C and `decant` null or one of `DECANTS`. `year` is the
 * local year.
 */
export function servingHint(wine, year) {
  const style = servingStyle(wine, year);
  if (!style) return null;
  const row = STYLES[style];
  return {
    style,
    min: row.min,
    max: row.max,
    glass: row.glass,
    decant: decantOf(style, wine, ageOf(wine, year)),
  };
}

/** The temperature range as text in "°C" or "°F" (whole degrees): "16–18 °C". */
export function temperatureRange(hint, unit = "°C") {
  const to = unit === "°F" ? "°F" : "°C";
  const round = (value) => Math.round(convertTemperature(value, "°C", to));
  return `${round(hint.min)}–${round(hint.max)} ${to}`;
}

/**
 * "Serve at 16–18 °C · decant about 1 hour · Bordeaux glass"; "" without a
 * hint. `unit` is Home Assistant's `hass.config.unit_system.temperature`.
 */
export function servingLine(t, hint, unit = "°C") {
  if (!hint) return "";
  const parts = [t("serving_temperature", { range: temperatureRange(hint, unit) })];
  if (hint.decant) parts.push(t(`serving_decant_${hint.decant}`));
  parts.push(t(`serving_glass_${hint.glass}`));
  return parts.join(" · ");
}

/**
 * The line of a wine for the panel, marked as a rule of thumb like the keeping
 * hints of opened bottles; "" for a wine without a hint. Any sheet can reuse it.
 */
export function servingText(t, wine, year, unit = "°C") {
  const line = servingLine(t, servingHint(wine, year), unit);
  return line ? `${line}. ${t("serving_rule_of_thumb")}` : "";
}

/** The wine shape of an editor form (text fields) for `servingHint`. */
export function wineOfForm(form) {
  const text = String(form?.vintage ?? "").trim();
  const vintage = /^\d{4}$/.test(text) ? Number(text) : null;
  return {
    wine_type: form?.wineType,
    grape: form?.grape ?? "",
    name: form?.name ?? "",
    vintage: form?.vintageKind === "known" ? vintage : null,
    vintage_kind: form?.vintageKind,
  };
}

/** Home Assistant's temperature unit: "°F" only when it says so. */
export function temperatureUnitOf(hass) {
  return hass?.config?.unit_system?.temperature === "°F" ? "°F" : "°C";
}

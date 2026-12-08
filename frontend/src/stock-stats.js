// The Statistics view (spec B.8.9, revision): figures of the current stock,
// computed from the wines of `list`. Only bottles in stock count. No DOM access.

import { normalizeIdentity } from "./identity.js";
import { WINE_TYPES } from "./logic.js";
import { reservedOf } from "./reservation.js";

/** Maturity in the order of the bar (B.8.9 revision). */
export const MATURITY_ORDER = ["too_early", "ready", "due_soon", "past_window", "unknown"];
/** Most entries of the country and region lists. */
export const TOP_PLACES = 5;
/** Key of the storage place group of wines without a place. */
export const NO_PLACE = null;

/**
 * Counts bottles per text, grouping texts that compare equal (case and
 * accents ignored, like F-77) under the spelling with the most bottles.
 * Returns [{name, bottles}] sorted by bottles, then name.
 */
function rankTexts(pairs, locale) {
  const groups = new Map();
  for (const [text, bottles] of pairs) {
    const name = String(text ?? "").trim();
    if (!name || bottles <= 0) continue;
    const key = normalizeIdentity(name);
    if (!groups.has(key)) groups.set(key, { bottles: 0, spellings: new Map() });
    const group = groups.get(key);
    group.bottles += bottles;
    group.spellings.set(name, (group.spellings.get(name) ?? 0) + bottles);
  }
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  return [...groups.values()]
    .map((group) => {
      const [name] = [...group.spellings].sort(
        (a, b) => b[1] - a[1] || collator.compare(a[0], b[0]),
      )[0];
      return { name, bottles: group.bottles };
    })
    .sort((a, b) => b.bottles - a.bottles || collator.compare(a.name, b.name));
}

/** The country of a region text: the part before the first comma. */
export function countryOf(region) {
  return String(region ?? "").split(",")[0].trim();
}

/** The decade of a vintage, e.g. 2010 for 2017. */
export function decadeOf(vintage) {
  return Math.floor(vintage / 10) * 10;
}

/**
 * Everything the Statistics view shows about the stock:
 * {bottles, reserved, wines, value_cents, unvalued, maturity, by_type,
 *  countries, regions, has_countries, vintages, places, reservations}.
 */
export function stockStatistics(wines, locale = "en-GB") {
  const stock = (Array.isArray(wines) ? wines : []).filter(
    (wine) => Number.isInteger(wine?.quantity) && wine.quantity > 0,
  );
  const result = {
    bottles: 0,
    reserved: 0,
    wines: stock.length,
    value_cents: 0,
    unvalued: 0,
    maturity: [],
    by_type: [],
    countries: [],
    regions: [],
    has_countries: false,
    vintages: [],
    places: [],
    reservations: [],
  };
  const maturity = new Map(MATURITY_ORDER.map((status) => [status, 0]));
  const types = new Map();
  const decades = new Map();
  let nonVintage = 0;
  let unknownVintage = 0;
  const places = [];
  for (const wine of stock) {
    const bottles = wine.quantity;
    result.bottles += bottles;
    result.reserved += reservedOf(wine);
    if (Number.isInteger(wine.value_cents)) result.value_cents += bottles * wine.value_cents;
    else result.unvalued += bottles;
    const status = maturity.has(wine.status) ? wine.status : "unknown";
    maturity.set(status, maturity.get(status) + bottles);
    const type = WINE_TYPES.includes(wine.wine_type) ? wine.wine_type : "unknown";
    types.set(type, (types.get(type) ?? 0) + bottles);
    if (Number.isInteger(wine.vintage)) {
      const decade = decadeOf(wine.vintage);
      decades.set(decade, (decades.get(decade) ?? 0) + bottles);
    } else if (wine.vintage_kind === "non_vintage") nonVintage += bottles;
    else unknownVintage += bottles;
    places.push([wine.location, bottles]);
    if (reservedOf(wine) > 0) {
      result.reservations.push({
        wine_id: wine.id,
        name: wine.name,
        vintage: wine.vintage ?? null,
        wine_type: wine.wine_type,
        reserved: reservedOf(wine),
        quantity: wine.quantity,
        note: wine.reserved_note ?? null,
      });
    }
  }
  result.maturity = MATURITY_ORDER.filter((status) => maturity.get(status) > 0).map((status) => ({
    status,
    bottles: maturity.get(status),
  }));
  result.by_type = [...types]
    .sort((a, b) => b[1] - a[1] || WINE_TYPES.indexOf(a[0]) - WINE_TYPES.indexOf(b[0]))
    .map(([wineType, bottles]) => ({ wine_type: wineType, bottles }));
  const regions = stock.map((wine) => [wine.region, wine.quantity]);
  result.regions = rankTexts(regions, locale).slice(0, TOP_PLACES);
  result.has_countries = stock.some((wine) => String(wine.region ?? "").includes(","));
  result.countries = rankTexts(
    stock.map((wine) => [countryOf(wine.region), wine.quantity]),
    locale,
  ).slice(0, TOP_PLACES);
  result.vintages = [...decades]
    .sort((a, b) => a[0] - b[0])
    .map(([decade, bottles]) => ({ kind: "decade", decade, bottles }));
  if (nonVintage > 0) result.vintages.push({ kind: "non_vintage", bottles: nonVintage });
  if (unknownVintage > 0) result.vintages.push({ kind: "unknown", bottles: unknownVintage });
  const named = rankTexts(places, locale);
  const without = places
    .filter(([place]) => !String(place ?? "").trim())
    .reduce((sum, [, bottles]) => sum + bottles, 0);
  result.places = [...named];
  if (without > 0) result.places.push({ name: NO_PLACE, bottles: without });
  if (result.places.length < 2) result.places = [];
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  result.reservations.sort(
    (a, b) => b.reserved - a.reserved || collator.compare(a.name, b.name),
  );
  return result;
}

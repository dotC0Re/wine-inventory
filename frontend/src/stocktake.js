// Stocktake (spec B.8.14, V-29): the places with how long ago they were
// counted, the wines of a place to count, and the summary at the end. Pure
// functions; the dialog keeps the session and sends `count`.

import { NO_LOCATION, atLocation, usedLocations } from "./logic.js";

/** The key of *All places*; it cannot collide with a place's text. */
export const ALL_PLACES = "\u0000all";

/** A place not counted for longer than this is marked (B.8.14). */
export const COUNT_DUE_DAYS = 180;

const DAY_MS = 86_400_000;

function atPlace(wine, place) {
  return place === ALL_PLACES || atLocation(wine, place);
}

/** Whole days from an ISO time to `now` (a `Date` or milliseconds); never below 0. */
export function daysSince(iso, now) {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return null;
  return Math.max(0, Math.floor((Number(now) - then) / DAY_MS));
}

/**
 * How one place stands: its wines and bottles in stock, `days` since the
 * oldest count of those wines, `complete` false while one of them was never
 * counted, and `due` for a place to count again. A place with nothing in
 * stock is never due.
 */
export function placeStatus(wines, place, now) {
  const inStock = wines.filter((wine) => wine.quantity > 0 && atPlace(wine, place));
  const bottles = inStock.reduce((sum, wine) => sum + wine.quantity, 0);
  if (inStock.length === 0) return { place, wines: 0, bottles: 0, days: null, complete: true, due: false };
  const complete = inStock.every((wine) => wine.counted_at);
  const days = complete
    ? Math.max(...inStock.map((wine) => daysSince(wine.counted_at, now) ?? Infinity))
    : null;
  return {
    place,
    wines: inStock.length,
    bottles,
    days,
    complete,
    due: !complete || days > COUNT_DUE_DAYS,
  };
}

/**
 * The place list: every place in use (most used first, as in the filter),
 * *Without place* when a wine in stock has none, then *All places*.
 */
export function stocktakePlaces(wines, now, locale = "de-DE") {
  const places = usedLocations(wines, locale);
  if (wines.some((wine) => wine.quantity > 0 && !wine.location)) places.push(NO_LOCATION);
  places.push(ALL_PLACES);
  return places.map((place) => placeStatus(wines, place, now));
}

/**
 * The wines of a place to count, by name and vintage: those in stock, all of
 * them with `showEmpty`, and always those in `keep` (a wine counted to zero
 * stays in its row).
 */
export function countRows(wines, place, { showEmpty = false, keep = new Set() } = {}, locale = "de-DE") {
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  return wines
    .filter((wine) => atPlace(wine, place) && (showEmpty || wine.quantity > 0 || keep.has(wine.id)))
    .sort(
      (a, b) =>
        collator.compare(a.name ?? "", b.name ?? "") ||
        (a.vintage ?? 0) - (b.vintage ?? 0) ||
        collator.compare(a.producer ?? "", b.producer ?? ""),
    );
}

/**
 * Whether a row is counted: the dialog's result for the wine, as long as the
 * wine still carries the time of that count (an undo or a later count by
 * someone else takes the mark away).
 */
export function countedRow(wine, result) {
  if (!result || !wine || wine.counted_at !== result.countedAt) return null;
  return result;
}

/**
 * The summary of *Finish*: `counted` of `total` wines (those in stock when the
 * place was opened, and any counted besides), `corrected` of them with the
 * bottles taken off (`minus`) and added (`plus`).
 */
export function countSummary(results, startIds = []) {
  const ids = new Set([...startIds, ...results.keys()]);
  let corrected = 0;
  let minus = 0;
  let plus = 0;
  for (const { expected, counted } of results.values()) {
    if (counted === expected) continue;
    corrected += 1;
    if (counted < expected) minus += expected - counted;
    else plus += counted - expected;
  }
  return { counted: results.size, total: ids.size, corrected, minus, plus };
}

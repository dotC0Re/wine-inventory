// Filter and sort choices of the panel's main view (spec B.6, "Visual design").

import { NO_LOCATION, filterWines, normalizeIdentity, usedLocations } from "./logic.js";

export const SCOPES = ["all", "priority", "ready", "catalog"];
export const SORT_ORDERS = ["name", "vintage", "priority"];
export const DEFAULT_SORT = "name";

/**
 * Number of entries each scope chip would show with the current search, wine
 * type and storage place, so that a chip's count matches the list it leads to.
 */
export function scopeCounts(wines, { query = "", wineType = "", location = "" } = {}) {
  return Object.fromEntries(
    SCOPES.map((scope) => [
      scope,
      filterWines(wines, { query, scope, wineType, location }).length,
    ]),
  );
}

/**
 * The storage place filter that applies, given the places in use
 * (usedLocations): a chosen place in the spelling the sheet shows, or "" (all)
 * for a place that no longer exists and for any choice while no variant has a
 * place.
 */
export function activeLocation(places, location) {
  if (!location || places.length === 0) return "";
  if (location === NO_LOCATION) return location;
  const key = normalizeIdentity(location);
  return places.find((place) => normalizeIdentity(place) === key) ?? "";
}

/**
 * Number of wines behind the priority tile's bottles: the entries the
 * priority chip shows without search and wine type (spec B.6).
 */
export function priorityWineCount(wines) {
  return filterWines(wines, { scope: "priority" }).length;
}

/**
 * Entries of the header's "more" menu (spec B.6): export once data is loaded,
 * restore with data and the integration's settings for administrators only.
 */
export function moreEntries({ hasData = false, isAdmin = false } = {}) {
  const entries = [];
  if (hasData) entries.push("export");
  if (hasData && isAdmin) entries.push("restore");
  if (isAdmin) entries.push("settings");
  return entries;
}

/** Whether the filter sheet holds a choice other than the default. */
export function sheetChanged({ wineType = "", sort = DEFAULT_SORT, location = "" } = {}) {
  return wineType !== "" || sort !== DEFAULT_SORT || location !== "";
}

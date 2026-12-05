// Filter and sort choices of the panel's main view (spec B.6, "Visual design").

import { filterWines } from "./logic.js";

export const SCOPES = ["all", "priority", "ready", "catalog"];
export const SORT_ORDERS = ["name", "vintage", "priority"];
export const DEFAULT_SORT = "name";

/**
 * Number of entries each scope chip would show with the current search and
 * wine type, so that a chip's count matches the list it leads to.
 */
export function scopeCounts(wines, { query = "", wineType = "" } = {}) {
  return Object.fromEntries(
    SCOPES.map((scope) => [scope, filterWines(wines, { query, scope, wineType }).length]),
  );
}

/** Whether the filter sheet holds a choice other than the default. */
export function sheetChanged({ wineType = "", sort = DEFAULT_SORT } = {}) {
  return wineType !== "" || sort !== DEFAULT_SORT;
}

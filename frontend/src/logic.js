// Domain rules the panel needs: filters, sorting, storage places and the
// stock list. Identity and search are in identity.js, tags in tags.js, the
// form in wine-form.js. No DOM access.

import { matchesSearch, normalizeIdentity } from "./identity.js";
import { matchesTags } from "./tags.js";

// Re-exports for modules not yet switched (removed after the merge).
export {
  findDuplicates,
  findSimilar,
  foldSearch,
  identityKey,
  matchesSearch,
  normalizeIdentity,
} from "./identity.js";
export {
  MAX_TAGS,
  MAX_TAG_CHARS,
  addTag,
  matchesTags,
  normalizeTag,
  parseTag,
  removeTag,
  sameTags,
  sortTags,
  tagKey,
  takeTags,
} from "./tags.js";
export {
  COMMON_SIZES_ML,
  CUSTOM_SIZE,
  DEFAULT_SIZE_ML,
  MAX_LOCATION_CHARS,
  changedFields,
  emptyForm,
  formFromWine,
  needsWindowQuestion,
  newVintageForm,
  parseForm,
  rebaseForm,
  updateForm,
} from "./wine-form.js";

export const WINE_TYPES = [
  "unknown",
  "red",
  "white",
  "rose",
  "sparkling",
  "dessert",
  "fortified",
  "orange",
  "other",
];

export const PRIORITY_STATUSES = new Set(["due_soon", "past_window"]);

const STATUS_RANK = {
  past_window: 0,
  due_soon: 1,
  ready: 2,
  too_early: 3,
  unknown: 4,
};

// ---------------------------------------------------------------------------
// Storage place (spec B.8.5)

/**
 * Filter value for "without place". Not a possible place: a place has no
 * control characters.
 */
export const NO_LOCATION = "\u0000none";

/** Whether a wine is stored at `location`; compared like names (B.5.2). */
export function atLocation(wine, location) {
  if (location === NO_LOCATION) return !wine.location;
  if (!wine.location) return false;
  return normalizeIdentity(wine.location) === normalizeIdentity(location);
}

/**
 * The values of a text field in use (`location`, `region`, `grape`), from all
 * variants including empty stock: most frequent first, then alphabetically.
 * Spellings that normalise alike count as one value, shown in their most
 * frequent spelling.
 */
export function usedValues(wines, field, locale = "de-DE") {
  const values = new Map();
  for (const wine of wines) {
    const text = String(wine[field] ?? "").trim();
    if (!text) continue;
    const key = normalizeIdentity(text);
    const entry = values.get(key) ?? { count: 0, spellings: new Map() };
    entry.count += 1;
    entry.spellings.set(text, (entry.spellings.get(text) ?? 0) + 1);
    values.set(key, entry);
  }
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  return [...values.values()]
    .map(({ count, spellings }) => ({
      count,
      text: [...spellings].sort((a, b) => b[1] - a[1] || collator.compare(a[0], b[0]))[0][0],
    }))
    .sort((a, b) => b.count - a.count || collator.compare(a.text, b.text))
    .map((entry) => entry.text);
}

/** The places in use (B.8.5). */
export function usedLocations(wines, locale = "de-DE") {
  return usedValues(wines, "location", locale);
}

/**
 * Suggestions for grape and region (B.8.6): the values in use first, then the
 * vocabulary names that no value in use already stands for.
 */
export function mergeSuggestions(used, vocabulary) {
  const seen = new Set(used.map(normalizeIdentity));
  const merged = [...used];
  for (const name of Array.isArray(vocabulary) ? vocabulary : []) {
    if (typeof name !== "string" || name.trim() === "") continue;
    const key = normalizeIdentity(name);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(name.trim());
  }
  return merged;
}

// ---------------------------------------------------------------------------
// List

/**
 * `scope` is one of all, priority, open, ready, catalog. Empty stock is hidden
 * except in the catalogue and, in the "all" scope, while searching or while
 * the wine has an open bottle (spec B.5.1, B.8.12). The priority scope counts
 * only wines with an unreserved bottle (B.8.9). `location` is a place,
 * NO_LOCATION or "" for every place (B.8.5); `tags` narrow: a wine needs all
 * of them (B.8.12).
 */
export function filterWines(
  wines,
  { query = "", scope = "all", wineType = "", location = "", tags = [] },
) {
  const searching = query.trim() !== "";
  return wines.filter((wine) => {
    if (wineType && wine.wine_type !== wineType) return false;
    if (location && !atLocation(wine, location)) return false;
    if (!matchesTags(wine, tags)) return false;
    const opened = Array.isArray(wine.open_bottles) && wine.open_bottles.length > 0;
    if (scope === "open") {
      if (!opened) return false;
    } else if (scope === "priority") {
      const reserved = Number.isInteger(wine.reserved) ? wine.reserved : 0;
      if (wine.quantity - reserved <= 0 || !PRIORITY_STATUSES.has(wine.status)) return false;
    } else if (scope === "ready") {
      if (wine.quantity === 0 || wine.status !== "ready") return false;
    } else if (scope === "all") {
      if (wine.quantity === 0 && !searching && !opened) return false;
    }
    return matchesSearch(wine, query);
  });
}

/** Sort order: name, vintage (oldest first) or priority (spec B.5.3). */
export function sortWines(wines, order, locale = "de-DE") {
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  const nullsLast = (a, b) => {
    if (a === b) return 0;
    if (a === null) return 1;
    if (b === null) return -1;
    return a - b;
  };
  const byName = (a, b) =>
    collator.compare(a.name, b.name) ||
    nullsLast(a.vintage, b.vintage) ||
    collator.compare(a.producer ?? "", b.producer ?? "") ||
    a.bottle_size_ml - b.bottle_size_ml;
  const compare = {
    name: byName,
    vintage: (a, b) => nullsLast(a.vintage, b.vintage) || byName(a, b),
    priority: (a, b) =>
      STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
      nullsLast(a.drink_until, b.drink_until) ||
      byName(a, b),
  }[order];
  return [...wines].sort(compare);
}

/**
 * Runs `task` unless one with the same key is still running, so that a double
 * tap sends one request. `pending` is a Set the caller keeps.
 */
export async function runOnce(pending, key, task) {
  if (pending.has(key)) return;
  pending.add(key);
  try {
    await task();
  } finally {
    pending.delete(key);
  }
}

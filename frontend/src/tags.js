// Tags in lists and filters (spec B.8.12, concept 4.1 and 4.6): the tags in
// use with their counts, suggestions for the field, the chosen filter tags and
// the text for tooltips. The primitives (normalising, adding, matching) are in
// logic.js. No DOM access.

import { MAX_TAGS, normalizeIdentity, sortTags, tagKey } from "./logic.js";

/** Most suggestions shown below the field. */
export const MAX_SUGGESTIONS = 8;

/**
 * The tags in use, from the catalog including empty stock: [{tag, count}],
 * most used first, then alphabetically. `count` is the number of wines; a
 * wine counts once per tag. Spellings that compare alike are one tag, shown
 * in the most frequent spelling.
 */
export function usedTags(wines, locale = "de-DE") {
  const found = new Map();
  for (const wine of wines) {
    const seen = new Set();
    for (const tag of wine.tags ?? []) {
      const key = tagKey(tag);
      if (seen.has(key)) continue;
      seen.add(key);
      const entry = found.get(key) ?? { count: 0, spellings: new Map() };
      entry.count += 1;
      entry.spellings.set(tag, (entry.spellings.get(tag) ?? 0) + 1);
      found.set(key, entry);
    }
  }
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  return [...found.values()]
    .map(({ count, spellings }) => ({
      count,
      tag: [...spellings].sort((a, b) => b[1] - a[1] || collator.compare(a[0], b[0]))[0][0],
    }))
    .sort((a, b) => b.count - a.count || collator.compare(a.tag, b.tag));
}

/**
 * Suggestions for the tag field: the tags in use that the wine does not have
 * yet and that contain what is typed (ignoring case and accents), most used
 * first, at most MAX_SUGGESTIONS. Nothing once the wine has the most tags.
 */
export function suggestTags(used, have, typed = "", limit = MAX_SUGGESTIONS) {
  if (have.length >= MAX_TAGS) return [];
  const taken = new Set(have.map(tagKey));
  const fold = (text) => normalizeIdentity(String(text).normalize("NFD").replace(/\p{M}/gu, ""));
  const needle = fold(typed);
  return used
    .filter((entry) => !taken.has(tagKey(entry.tag)) && fold(entry.tag).includes(needle))
    .slice(0, limit);
}

/**
 * The filter tags that apply, given the tags in use: the chosen ones in the
 * spelling in use; a tag no wine has any more is dropped (B.8.12).
 */
export function activeTags(used, chosen) {
  const spelling = new Map(used.map((entry) => [tagKey(entry.tag), entry.tag]));
  const result = [];
  for (const tag of chosen ?? []) {
    const have = spelling.get(tagKey(tag));
    if (have !== undefined && !result.includes(have)) result.push(have);
  }
  return sortTags(result);
}

/** Chosen tags with one more or less; the order stays by comparison key. */
export function toggleTag(chosen, tag) {
  const key = tagKey(tag);
  return chosen.some((have) => tagKey(have) === key)
    ? chosen.filter((have) => tagKey(have) !== key)
    : sortTags([...chosen, tag]);
}

/** The tags of a wine as one text for a tooltip or a screen reader: "a, b". */
export function tagsText(wine) {
  return (wine.tags ?? []).join(", ");
}

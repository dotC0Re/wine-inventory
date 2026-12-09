// Tags (spec B.8.12, concept 4.1 and 4.6): the primitives (normalising,
// adding, matching), the tags in use with their counts, suggestions for the
// field, the chosen filter tags and the text for tooltips. No DOM access.
//
// Parity: MAX_TAGS, MAX_TAG_CHARS and the comparison key are those of the
// server (`MAX_TAGS`, `MAX_TAG` in `model.py`, `validation.py`).

import { normalizeIdentity } from "./identity.js";

export const MAX_TAGS = 8;
export const MAX_TAG_CHARS = 24;

const TAG_FORBIDDEN = /[\u0000-\u001f\u007f-\u009f\p{Cf}]/u;

/** A tag as typed: trimmed, inner whitespace collapsed to one space, case kept. */
export function normalizeTag(text) {
  return String(text ?? "")
    .replace(/\s+/gu, " ")
    .trim();
}

/** What two tags are compared by (B.5.2). */
export function tagKey(tag) {
  return normalizeIdentity(tag);
}

/** The order the server stores tags in: by comparison key. */
export function sortTags(tags) {
  const keyed = tags.map((tag) => [tagKey(tag), tag]);
  return keyed.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([, tag]) => tag);
}

/** Whether two lists hold the same tags (compared like names, order ignored). */
export function sameTags(a, b) {
  const keys = (tags) => sortTags(tags ?? []).map(tagKey);
  return JSON.stringify(keys(a)) === JSON.stringify(keys(b));
}

/**
 * Checks one typed tag. Returns {tag, error}: `tag` is "" for nothing typed,
 * `error` a message key for a comma, more than 24 characters or a control or
 * format character.
 */
export function parseTag(text) {
  const tag = normalizeTag(text);
  if (tag === "") return { tag: "", error: "" };
  if (tag.includes(",")) return { tag, error: "error_tag_comma" };
  if ([...tag].length > MAX_TAG_CHARS) return { tag, error: "error_tag_too_long" };
  if (TAG_FORBIDDEN.test(tag)) return { tag, error: "error_control_chars" };
  return { tag, error: "" };
}

/**
 * Adds a typed tag to the list. Returns {tags, error}; a tag the list has
 * already (compared like names) changes nothing, the first spelling wins; the
 * ninth is refused with `error_tags_max`.
 */
export function addTag(tags, text) {
  const { tag, error } = parseTag(text);
  if (error) return { tags, error };
  if (tag === "" || tags.some((have) => tagKey(have) === tagKey(tag))) return { tags, error: "" };
  if (tags.length >= MAX_TAGS) return { tags, error: "error_tags_max" };
  return { tags: sortTags([...tags, tag]), error: "" };
}

/** The list without a tag (compared like names). */
export function removeTag(tags, tag) {
  return tags.filter((have) => tagKey(have) !== tagKey(tag));
}

/**
 * Text typed into the tag field: every part before a comma becomes a tag, the
 * rest stays in the field. Returns {tags, rest, error}; on an error the field
 * keeps the text from the part that failed.
 */
export function takeTags(tags, text) {
  const parts = String(text ?? "").split(",");
  let next = tags;
  for (let index = 0; index < parts.length - 1; index += 1) {
    const result = addTag(next, parts[index]);
    if (result.error) return { tags: next, rest: parts.slice(index).join(","), error: result.error };
    next = result.tags;
  }
  return { tags: next, rest: parts.at(-1), error: "" };
}

/** Whether a wine has every chosen tag (a narrowing filter, B.8.12). */
export function matchesTags(wine, chosen) {
  if (!chosen || chosen.length === 0) return true;
  const have = new Set((wine.tags ?? []).map(tagKey));
  return chosen.every((tag) => have.has(tagKey(tag)));
}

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

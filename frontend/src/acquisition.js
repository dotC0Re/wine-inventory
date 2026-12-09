// The acquisition log and the origin of bottles (spec B.8.10, E-16): the form
// of the origin dialog and its sections, the payloads of the commands and the
// texts of an entry. No DOM access.

import { ORIGIN_TYPES, parseNote } from "./consumption.js";
import { centsToInput, parseEuro } from "./format.js";
import { atForDay, entryDay, today } from "./dates.js";

export { ORIGIN_TYPES };
/** What a bottle is booked as without any further information. */
export const DEFAULT_ORIGIN_TYPE = "bought";
/** Longest source: shop, giver or "how" (B.8.10); as `MAX_SOURCE` in `model.py`. */
export const MAX_SOURCE_LENGTH = 100;
/** Most bottles of one entry; as `MAX_QUANTITY` in `model.py`. */
export const MAX_ENTRY_COUNT = 1000;
/** Suggestions per type the server sends at most (`MAX_SOURCES_LISTED` in `model.py`). */
export const MAX_SUGGESTIONS = 20;
/** The directions of the history: withdrawals and additions. */
export const DIRECTIONS = ["out", "in"];
export const DEFAULT_DIRECTION = "out";

/** Whether the value is one of the three origin types. */
export function isOriginType(value) {
  return ORIGIN_TYPES.includes(value);
}

/**
 * Checks the source field: trimmed, 1 to 100 characters, one line, no control
 * characters. Empty becomes null. Returns {source} or {error: "error_source"}.
 */
export function parseSource(text) {
  const trimmed = String(text ?? "").trim();
  if (trimmed === "") return { source: null };
  // eslint-disable-next-line no-control-regex
  if ([...trimmed].length > MAX_SOURCE_LENGTH || /[\u0000-\u001f\u007f-\u009f]/.test(trimmed)) {
    return { error: "error_source" };
  }
  return { source: trimmed };
}

// ---------------------------------------------------------------------------
// The form

/** An empty origin form: bought, nothing else; `day` is the day shown (default empty). */
export function emptyOrigin(day = "") {
  return { type: DEFAULT_ORIGIN_TYPE, source: "", price: "", day, note: "" };
}

/**
 * A field of the form changed. Switching the type keeps the text; a price is
 * dropped when the type is not "bought" (B.8.10).
 */
export function updateOrigin(form, field, value) {
  const next = { ...form, [field]: value };
  if (field === "type" && value !== "bought") next.price = "";
  return next;
}

/** The form of an existing entry; `day` is the entry's local day. */
export function originFromEntry(entry, lang, timeZone) {
  return {
    type: isOriginType(entry?.source_type) ? entry.source_type : DEFAULT_ORIGIN_TYPE,
    source: entry?.source ?? "",
    price: centsToInput(entry?.price_cents ?? null, lang),
    day: entry?.at ? entryDay(entry.at, timeZone) : "",
    note: entry?.note ?? "",
  };
}

/**
 * Validates the form. `unchangedDay` is the day that sends no `at` (today for
 * a new entry, the entry's own day for a change); any other day is sent as
 * 12:00 local time, or now if that is later (as the reason dialog, F-49).
 * Returns {origin, errors}: `origin` is {source_type, source, price_cents,
 * note, at?} with null for empty values; `errors` maps source, price, day and
 * note to message keys.
 */
export function parseOrigin(form, { timeZone, unchangedDay = null, now = new Date() } = {}) {
  const errors = {};
  const type = isOriginType(form.type) ? form.type : DEFAULT_ORIGIN_TYPE;
  const { source, error: sourceError } = parseSource(form.source);
  if (sourceError) errors.source = sourceError;
  let priceCents = null;
  if (type === "bought") {
    const parsed = parseEuro(form.price);
    if (parsed.error) errors.price = "error_value";
    else priceCents = parsed.cents;
  }
  const { note, error: noteError } = parseNote(form.note);
  if (noteError) errors.note = noteError;
  const origin = { source_type: type, source, price_cents: priceCents, note };
  const day = String(form.day ?? "").trim();
  if (day !== "" && day !== (unchangedDay ?? today(timeZone, now))) {
    const at = atForDay(day, timeZone, now);
    if (at) origin.at = at;
    else errors.day = "error_date";
  } else if (day === "" && unchangedDay !== null) {
    errors.day = "error_date";
  }
  return { origin, errors };
}

/** Whether a parsed origin is what the server books without any fields. */
export function isDefaultOrigin(origin) {
  return (
    origin.source_type === DEFAULT_ORIGIN_TYPE &&
    origin.source === null &&
    origin.price_cents === null &&
    origin.note === null &&
    origin.at === undefined
  );
}

/**
 * The fields of `adjust` for an addition (B.8.10): empty values and the
 * default left out, so that an untouched section books as before. The note is
 * `origin_note` there.
 */
export function adjustFields(origin) {
  if (!origin || isDefaultOrigin(origin)) return {};
  const fields = { source_type: origin.source_type };
  if (origin.source !== null) fields.source = origin.source;
  if (origin.price_cents !== null) fields.price_cents = origin.price_cents;
  if (origin.note !== null) fields.origin_note = origin.note;
  if (origin.at !== undefined) fields.at = origin.at;
  return fields;
}

/** The `origin` object of `create` and of an import item; null for the default. */
export function originObject(origin) {
  if (!origin || isDefaultOrigin(origin)) return null;
  const result = { source_type: origin.source_type };
  for (const key of ["source", "price_cents", "note", "at"]) {
    if (origin[key] !== null && origin[key] !== undefined) result[key] = origin[key];
  }
  return result;
}

/** The fields of `acquisition_add` and `acquisition_update` for a parsed origin. */
export function entryFields(origin) {
  const fields = {
    source_type: origin.source_type,
    source: origin.source,
    price_cents: origin.price_cents,
    note: origin.note,
  };
  if (origin.at !== undefined) fields.at = origin.at;
  return fields;
}

/** Whether the form differs from the one the entry gave (for "nothing to save"). */
export function originChanged(form, original) {
  return ["type", "source", "price", "day", "note"].some((key) => {
    const a = String(form[key] ?? "").trim();
    const b = String(original[key] ?? "").trim();
    return a !== b;
  });
}

// ---------------------------------------------------------------------------
// Entries

/** Bottles per origin type, in display order. */
export function bottlesByType(entries) {
  const totals = Object.fromEntries(ORIGIN_TYPES.map((type) => [type, 0]));
  for (const entry of entries ?? []) {
    if (entry?.source_type in totals && Number.isInteger(entry.count)) {
      totals[entry.source_type] += entry.count;
    }
  }
  return totals;
}

/** "2 bought · 1 gift", or "No origin recorded". */
export function originSummary(t, entries) {
  const totals = bottlesByType(entries);
  const parts = ORIGIN_TYPES.filter((type) => totals[type] > 0).map((type) =>
    t(`origin_summary_${type}`, { count: totals[type] }),
  );
  return parts.length ? parts.join(" · ") : t("origin_none");
}

/**
 * The price per bottle of the newest bought entry that has one, or null.
 * `entries` are newest first, as `acquisitions` sends them.
 */
export function lastPaid(entries) {
  const found = (entries ?? []).find(
    (entry) => entry?.source_type === "bought" && Number.isInteger(entry.price_cents),
  );
  return found ? found.price_cents : null;
}

/** The suggestions for one type from the result of `acquisition_sources`. */
export function suggestionsFor(sources, type) {
  const list = sources?.[type];
  return Array.isArray(list)
    ? list.filter((name) => typeof name === "string" && name !== "").slice(0, MAX_SUGGESTIONS)
    : [];
}

/** `acquisition_sources` as the store keeps it: a list per type. */
export function plainSources(value) {
  const result = {};
  for (const type of ORIGIN_TYPES) result[type] = suggestionsFor(value, type);
  return result;
}

/**
 * One line for an entry, e.g. "6 × bought · Weingut Beispiel · €11.90" or
 * "1 × from Anna". `formatPrice` turns cents into text.
 */
export function entryLine(t, entry, formatPrice) {
  const count = entry.count;
  const parts = [];
  if (entry.source_type === "gift" && entry.source) {
    parts.push(t("origin_line_gift_from", { count, source: entry.source }));
  } else {
    parts.push(t(`origin_line_${isOriginType(entry.source_type) ? entry.source_type : "other"}`, { count }));
    if (entry.source) parts.push(entry.source);
  }
  if (entry.source_type === "bought" && Number.isInteger(entry.price_cents)) {
    parts.push(formatPrice(entry.price_cents));
  }
  return parts.join(" · ");
}

/** The label of the source field for a type. */
export function sourceLabelKey(type) {
  return `origin_source_${isOriginType(type) ? type : DEFAULT_ORIGIN_TYPE}`;
}

/**
 * Whether the open editor may take the wine's new state over without a
 * conflict notice after an origin was saved (F-119, narrowed in F-157): the
 * wine had no reference value before, it has now exactly the price of the
 * entry just saved, and nothing but that value and the time of change differ.
 * Any other change of the value is somebody else's and takes the normal way.
 */
export function takesBookedValue(before, now, priceCents) {
  if (!Number.isInteger(priceCents)) return false;
  if (before?.value_cents !== null || now?.value_cents !== priceCents) return false;
  const { value_cents: _a, updated_at: _b, ...rest } = before;
  const { value_cents: _c, updated_at: _d, ...current } = now;
  return JSON.stringify(rest) === JSON.stringify(current);
}

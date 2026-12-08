// AI help of stage 3 (spec B.8.4): "Complete with AI" in the editor and
// "What goes with …?" in the main view. Which buttons to show, the payloads,
// the selection of suggested fields and the shaping of pairing results.
// No DOM access.

import { textLength } from "./capture.js";
import { parseForm } from "./wine-form.js";
import { unreservedBottles } from "./reservation.js";

/** Most characters a dish may have (B.8.4). */
export const MAX_DISH_CHARS = 500;

/** Most wines a pairing shows (B.8.4). */
export const MAX_PAIRINGS = 3;

/** The wine fields `enrich` accepts; never note, value, quantity or ID. */
export const ENRICH_FIELDS = [
  "name",
  "producer",
  "vintage",
  "vintage_kind",
  "wine_type",
  "bottle_size_ml",
  "region",
  "grape",
];

/** Form fields whose errors stop `enrich`; the others are not sent. */
const ENRICH_FORM_FIELDS = new Set([
  "name",
  "producer",
  "vintage",
  "customSize",
  "region",
  "grape",
]);

/** Rows of the selection, in the order of the editor form. */
export const ENRICH_ROWS = ["producer", "wineType", "window", "region", "grape"];

/** Whether the editor shows "Complete with AI": AI set up and a name typed. */
export function canEnrich(settings, form) {
  return Boolean(settings?.ai_entity) && String(form?.name ?? "").trim() !== "";
}

/**
 * Whether the main view shows "What goes with …?": AI set up and an unreserved
 * bottle in stock, as the server offers only those (B.8.9).
 */
export function canPair(settings, wines) {
  return Boolean(settings?.ai_entity) && (wines ?? []).some((wine) => unreservedBottles(wine) > 0);
}

/**
 * The payload of `enrich` from the editor form, or the form errors that stop
 * it. Only the fields of B.8.4 are sent, with the values the form would save;
 * `wineId` of the wine being edited is added, none for a new wine (B.8.6).
 */
export function enrichPayload(form, attempt, wineId = null) {
  const { fields, errors: all } = parseForm(form);
  const errors = Object.fromEntries(
    Object.entries(all).filter(([field]) => ENRICH_FORM_FIELDS.has(field)),
  );
  if (Object.keys(errors).length) return { payload: null, errors };
  const wine = Object.fromEntries(ENRICH_FIELDS.map((field) => [field, fields[field]]));
  // The wine being edited gives the server its related entries (B.8.6).
  const payload = { wine, ai_entity: attempt, ...(wineId ? { wine_id: wineId } : {}) };
  return { payload, errors: {} };
}

const text = (value) => (typeof value === "string" ? value.trim() : "");
const isYear = (value) => Number.isInteger(value);

/** What a row shows and writes, from the form or from the suggestions. */
function rowValue(row, form, suggestions) {
  if (form) {
    if (row === "window") {
      const from = form.drinkFrom.trim();
      const until = form.drinkUntil.trim();
      return from === "" && until === "" ? null : { from, until };
    }
    if (row === "wineType") return form.wineType === "unknown" ? null : form.wineType;
    const value = text(form[row]);
    return value === "" ? null : value;
  }
  if (row === "window") {
    const { drink_from: from, drink_until: until } = suggestions;
    return isYear(from) && isYear(until) && from <= until
      ? { from: String(from), until: String(until) }
      : null;
  }
  if (row === "wineType") {
    const type = suggestions.wine_type;
    return typeof type === "string" && type !== "unknown" ? type : null;
  }
  const value = text(suggestions[row]);
  return value === "" ? null : value;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * The rows of the selection: one per suggested field that would change the
 * form. Checked where the form is empty (or the type `unknown`), unchecked
 * where a value would be replaced. Producer only when it is empty (identity,
 * B.5.2, F-18); name, vintage and size are never offered.
 * Each row is {field, current, suggested, checked}; `current` is null when
 * empty, the window is {from, until}.
 */
export function enrichRows(form, suggestions) {
  const rows = [];
  if (!suggestions || typeof suggestions !== "object") return rows;
  for (const field of ENRICH_ROWS) {
    const suggested = rowValue(field, null, suggestions);
    if (suggested === null) continue;
    const current = rowValue(field, form, null);
    if (field === "producer" && current !== null) continue;
    if (same(current, suggested)) continue;
    rows.push({ field, current, suggested, checked: current === null });
  }
  return rows;
}

/**
 * Writes the chosen rows into the form. Returns the new form and the window
 * the AI set ({from, until} as numbers) or null when no window was chosen.
 */
export function applyEnrichment(form, rows, chosen) {
  const next = { ...form };
  let aiWindow = null;
  for (const row of rows) {
    if (!chosen.has(row.field)) continue;
    if (row.field === "window") {
      next.drinkFrom = row.suggested.from;
      next.drinkUntil = row.suggested.until;
      aiWindow = { from: Number(row.suggested.from), until: Number(row.suggested.until) };
    } else {
      next[row.field] = row.suggested;
    }
  }
  return { form: next, aiWindow };
}

/**
 * Whether the form still holds the window the AI suggested. Years changed by
 * hand afterwards make it manual again (B.8.4).
 */
export function keepsAiWindow(form, aiWindow) {
  if (!aiWindow) return false;
  return (
    form.drinkFrom.trim() === String(aiWindow.from) &&
    form.drinkUntil.trim() === String(aiWindow.until)
  );
}

/** The parsed fields with `maturity_source` `ai_estimate` for a kept AI window. */
export function withWindowSource(fields, aiWindow) {
  if (!aiWindow || fields.drink_from !== aiWindow.from || fields.drink_until !== aiWindow.until) {
    return fields;
  }
  return { ...fields, maturity_source: "ai_estimate" };
}

/**
 * The rule of thumb of the server (B.8.6) as the selection shows it, or null
 * without a usable hint: {style, from, until, differs}. `differs` is true only
 * for `fits: false`. The text is plain; the view must not render it as HTML.
 */
export function hintView(result) {
  const hint = result?.hint;
  if (!hint || typeof hint !== "object") return null;
  const style = text(hint.style).replace(/\s+/g, " ");
  if (style === "" || !isYear(hint.drink_from) || !isYear(hint.drink_until)) return null;
  return {
    style,
    from: hint.drink_from,
    until: hint.drink_until,
    differs: hint.fits === false,
  };
}

/** A reason of the AI as one trimmed line, or "". */
export function reasonText(result) {
  return text(result?.reason).replace(/\s+/g, " ");
}

/** Whether a dish may be sent: 1–500 characters after trimming. */
export function dishSendable(dish) {
  const length = textLength(String(dish ?? "").trim());
  return length >= 1 && length <= MAX_DISH_CHARS;
}

/** The payload of `pair` (B.8.4). */
export function pairPayload(dish, attempt) {
  return { dish: String(dish ?? "").trim(), ai_entity: attempt };
}

/**
 * The wines of a pairing answer, looked up in the current list: at most three,
 * unknown or removed wines and repeats left out. Each is {wine, reason}.
 */
export function pairResults(suggestions, wines) {
  const byId = new Map((wines ?? []).map((wine) => [wine.id, wine]));
  const seen = new Set();
  const results = [];
  for (const suggestion of Array.isArray(suggestions) ? suggestions : []) {
    const wine = byId.get(suggestion?.wine_id);
    if (!wine || seen.has(wine.id)) continue;
    seen.add(wine.id);
    results.push({ wine, reason: reasonText(suggestion) });
    if (results.length === MAX_PAIRINGS) break;
  }
  return results;
}

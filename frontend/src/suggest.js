// What shall we open? (spec B.8.14, V-27): the pure part of the panel's sheet.
// The server picks the wines (`wine_inventory/suggest`); here the request is
// built from the sheet's choices, the answer is joined with the wines of
// `list`, and the reason codes are put into words. No Lit, no DOM.

import { tagKey } from "./tags.js";

/** Suggestions per request (B.8.14: 1–5, the sheet shows three). */
export const SUGGEST_COUNT = 3;
/** The server accepts at most 50 excluded wines (B.8.14). */
export const MAX_EXCLUDE = 50;
/** At most two reasons are shown per wine (B.8.14). */
export const SHOWN_REASONS = 2;

/** Whether the button can be shown: at least one bottle in stock (B.8.14). */
export function canSuggest(data) {
  return (data?.summary?.bottles ?? 0) > 0;
}

/**
 * The payload of `suggest` for the sheet's choices: one wine type or none,
 * any number of tags, and the wines already shown (the newest kept when there
 * are more than the server takes).
 */
export function suggestPayload({ wineType = null, tags = [], exclude = [] } = {}) {
  const payload = { count: SUGGEST_COUNT };
  if (wineType) payload.wine_type = wineType;
  if (tags.length) payload.tags = [...tags];
  if (exclude.length) payload.exclude = exclude.slice(-MAX_EXCLUDE);
  return payload;
}

/**
 * The wine types with free bottles, in the order of `types` (the panel's
 * order of wine types), for the type chips.
 */
export function typesInStock(wines, types) {
  const present = new Set(
    (wines ?? [])
      .filter((wine) => wine.quantity - (wine.reserved ?? 0) > 0)
      .map((wine) => wine.wine_type),
  );
  return types.filter((type) => present.has(type));
}

/** Adds or removes a tag from the chosen ones (compared as tags). */
export function toggleChosenTag(chosen, tag) {
  const key = tagKey(tag);
  return chosen.some((item) => tagKey(item) === key)
    ? chosen.filter((item) => tagKey(item) !== key)
    : [...chosen, tag];
}

/**
 * The suggestions joined with the current wines; a wine that is gone since
 * the answer is left out, so the sheet never shows a stale entry.
 */
export function suggestionResults(suggestions, wines) {
  const byId = new Map((wines ?? []).map((wine) => [wine.id, wine]));
  return (suggestions ?? [])
    .map((item) => ({ ...item, wine: byId.get(item.wine_id) }))
    .filter((item) => item.wine);
}

/** The open bottles of the answer joined with their wines, as for the suggestions. */
export function openResults(open, wines) {
  return suggestionResults(open, wines);
}

/** "today", "yesterday", "12 days ago", "5 months ago", "3 years ago". */
export function sinceText(t, days) {
  if (days <= 0) return t("suggest_since_today");
  if (days === 1) return t("suggest_since_yesterday");
  if (days < 45) return t.count("suggest_since_days", days);
  if (days < 730) return t.count("suggest_since_months", Math.round(days / 30.44));
  return t.count("suggest_since_years", Math.round(days / 365.25));
}

/** One reason code with its number as text (B.8.14); "" for an unknown code. */
export function reasonText(t, reason) {
  switch (reason?.code) {
    case "past_window":
      return t("suggest_reason_past_window", { year: reason.drink_until });
    case "due_soon":
      return t("suggest_reason_due_soon", { year: reason.drink_until });
    case "ready":
      return t("suggest_reason_ready", { year: reason.drink_from });
    case "no_window":
      return t("suggest_reason_no_window");
    case "last_drunk":
      return t("suggest_reason_last_drunk", { since: sinceText(t, reason.days) });
    case "never_drunk":
      return t("suggest_reason_never_drunk");
    case "bottles":
      return t.count("suggest_reason_bottles", reason.count);
    default:
      return "";
  }
}

/** The first two reasons of a suggestion as one line. */
export function reasonsLine(t, reasons) {
  return (reasons ?? [])
    .map((reason) => reasonText(t, reason))
    .filter(Boolean)
    .slice(0, SHOWN_REASONS)
    .join(" · ");
}

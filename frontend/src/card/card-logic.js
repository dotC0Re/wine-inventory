// Rules of the dashboard card (spec B.8.4) that need no DOM: options, texts,
// which wines are shown and the value line. Kept apart from the panel's large
// text table so that the card bundle stays small.

import { formatEurosRounded } from "../format.js";
import { PRIORITY_STATUSES, sortWines } from "../logic.js";

export const DEFAULT_MAX_ITEMS = 3;
export const MAX_ITEMS_LIMIT = 10;
export const PANEL_PATH = "/wine-inventory";

const STRINGS = {
  en: {
    title: "Wine cellar",
    bottles: "Bottles",
    priority: "Priority",
    value: "Value",
    value_approx: "approx. {amount}",
    value_unvalued: "({count} without value)",
    value_unknown: "unknown",
    no_vintage: "no vintage",
    quantity: "{count} ×",
    status_past_window: "Past drinking window",
    status_due_soon: "Drink soon",
    nothing_due: "Nothing needs drinking soon.",
    loading: "Loading …",
    not_loaded: "Wine Inventory is not loaded.",
    load_failed: "The wine cellar could not be loaded.",
    open_panel: "Open the wine cellar",
    option_title: "Title (optional)",
    option_max_items: "Wines to drink soon (0–10)",
  },
  de: {
    title: "Weinkeller",
    bottles: "Flaschen",
    priority: "Priorität",
    value: "Wert",
    value_approx: "ca. {amount}",
    value_unvalued: "({count} ohne Wert)",
    value_unknown: "unbekannt",
    no_vintage: "ohne Jahrgang",
    quantity: "{count} ×",
    status_past_window: "Trinkfenster überschritten",
    status_due_soon: "Bald trinken",
    nothing_due: "Nichts muss bald getrunken werden.",
    loading: "Wird geladen …",
    not_loaded: "Wine Inventory ist nicht geladen.",
    load_failed: "Der Weinkeller konnte nicht geladen werden.",
    open_panel: "Weinkeller öffnen",
    option_title: "Titel (optional)",
    option_max_items: "Bald zu trinkende Weine (0–10)",
  },
};

export function cardLanguage(language) {
  return String(language ?? "").toLowerCase().split("-")[0] === "de" ? "de" : "en";
}

/** Returns t(key, params) for "en" or "de"; English is the fallback. */
export function cardTranslator(lang) {
  const table = STRINGS[lang] ?? STRINGS.en;
  const t = (key, params = {}) =>
    (table[key] ?? STRINGS.en[key] ?? key).replace(/\{(\w+)\}/g, (match, name) =>
      Object.hasOwn(params, name) ? String(params[name]) : match,
    );
  t.lang = STRINGS[lang] ? lang : "en";
  return t;
}

/** The text keys of both languages, for the tests. */
export const CARD_STRINGS = STRINGS;

/**
 * Checks the card options and fills in defaults. Throws an Error with an
 * English message, which Home Assistant shows in place of the card. Other keys
 * (type, grid_options, visibility, …) belong to Home Assistant and are kept.
 */
export function normalizeConfig(config) {
  if (config === null || typeof config !== "object" || Array.isArray(config)) {
    throw new Error("Invalid configuration");
  }
  const { title, max_items: maxItems } = config;
  if (title !== undefined && title !== null && typeof title !== "string") {
    throw new Error("title must be text");
  }
  if (
    maxItems !== undefined &&
    maxItems !== null &&
    !(Number.isInteger(maxItems) && maxItems >= 0 && maxItems <= MAX_ITEMS_LIMIT)
  ) {
    throw new Error(`max_items must be a whole number from 0 to ${MAX_ITEMS_LIMIT}`);
  }
  return {
    ...config,
    title: typeof title === "string" && title.trim() !== "" ? title.trim() : null,
    max_items: maxItems ?? DEFAULT_MAX_ITEMS,
  };
}

/** Rows of 50 px as Home Assistant counts them: header, summary, one per wine. */
export function cardSize(config) {
  return 2 + Math.max(config.max_items, 1);
}

/**
 * Wines with an unreserved bottle and status past_window or due_soon, in
 * priority order (spec B.5.3, B.8.9), at most `maxItems`.
 */
export function dueWines(wines, maxItems, locale = "en-GB") {
  if (!Array.isArray(wines) || maxItems <= 0) return [];
  const due = wines.filter((wine) => {
    const reserved = Number.isInteger(wine.reserved) ? wine.reserved : 0;
    return wine.quantity - reserved > 0 && PRIORITY_STATUSES.has(wine.status);
  });
  return sortWines(due, "priority", locale).slice(0, maxItems);
}

/**
 * The value as in the panel header: {value, unvalued}, where unvalued is the
 * note on bottles without a value or null.
 */
export function valueText(summary, t) {
  let value = "–";
  if (summary.bottles > 0 && summary.unvalued_bottles >= summary.bottles) {
    value = t("value_unknown");
  } else if (summary.bottles > 0) {
    value = t("value_approx", { amount: formatEurosRounded(summary.value_cents, t.lang) });
  }
  const unvalued =
    summary.unvalued_bottles > 0 ? t("value_unvalued", { count: summary.unvalued_bottles }) : null;
  return { value, unvalued };
}

/** "not_loaded" when the integration is missing or not set up, else "load_failed". */
export function loadErrorKey(error) {
  const raw = error?.error ?? error;
  if (raw?.code === "unknown_command") return "not_loaded";
  if (raw?.code === "not_found" && raw?.translation_key === "not_loaded") return "not_loaded";
  return "load_failed";
}

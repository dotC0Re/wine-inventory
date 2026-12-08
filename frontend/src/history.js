// The consumption history view (spec B.8.8, H2 and H3): filters, grouping by
// month, the chart data and the dates of the reason dialog. No DOM access.
//
// Days, months and years are those of Home Assistant's time zone, so that they
// agree with `years` and `months` of the server (F-47). `timeZone` is an IANA
// name; undefined means the browser's own zone.

import { ORIGIN_TYPES, REASONS } from "./consumption.js";
import { entryMonth, pad } from "./dates.js";

// Re-exports for modules not yet switched (removed after the merge).
export {
  MIN_DAY,
  atForDay,
  currentYear,
  entryDay,
  entryMonth,
  isDay,
  today,
  zonedParts,
} from "./dates.js";

/** Entries loaded at once and per further page. */
export const HISTORY_PAGE = 100;
/** The server's largest page (`limit`). */
export const MAX_HISTORY_LIMIT = 500;
/** Wait after typing before the search is sent, in ms. */
export const SEARCH_DELAY_MS = 300;
export const MIN_RATING = 1;
export const MAX_RATING = 5;
/** "All years" as a value of the year choice. */
export const ALL_YEARS = null;
/** With more years than this between oldest and newest, only years with entries get a bar. */
export const MAX_YEAR_SPAN = 20;

/** Day and month of a timestamp, e.g. "07.12." or "07/12". */
export function dayLabel(at, locale, timeZone) {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale, { timeZone, day: "2-digit", month: "2-digit" }).format(
    date,
  );
}

/** "December 2026" for "2026-12". */
export function monthLabel(month, locale) {
  const [year, number] = month.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(year, number - 1, 15)));
}

/** "Dec" or "Dez." for a month number 1–12. */
export function shortMonthLabel(number, locale) {
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", month: "short" }).format(
    new Date(Date.UTC(2000, number - 1, 15)),
  );
}

/**
 * The filters of `history` and `history_csv` from the view's state. Empty
 * choices are left out; the search is trimmed. `person` is null for all
 * people, a user ID, or the empty text for entries without a user (B.8.9).
 * `range` is the {start, end} of a period (B.8.9 revision), {} for all time.
 * With `direction` "in" (B.8.10) the history lists additions: the reason is
 * replaced by `sourceType`, and `direction: "in"` is sent.
 */
export function historyFilters({
  year = ALL_YEARS,
  range = {},
  reason = "",
  wineId = "",
  query = "",
  person = null,
  direction = "out",
  sourceType = "",
} = {}) {
  const filters = {};
  if (Number.isInteger(year)) filters.year = year;
  if (range?.start) filters.start = range.start;
  if (range?.end) filters.end = range.end;
  if (direction === "in") {
    filters.direction = "in";
    if (ORIGIN_TYPES.includes(sourceType)) filters.source_type = sourceType;
  } else if (REASONS.includes(reason)) {
    filters.reason = reason;
  }
  if (wineId) filters.wine_id = wineId;
  if (typeof person === "string") filters.user_id = person;
  const text = String(query ?? "").trim();
  if (text) filters.query = text;
  return filters;
}

/** Whether any filter narrows the history (used for the empty state). */
export function isFiltered(filters) {
  return Object.keys(filters).some((key) => key !== "direction");
}

/** Whether a value is a rating: integer 1–5. */
export function isRating(value) {
  return Number.isInteger(value) && value >= MIN_RATING && value <= MAX_RATING;
}

/** "★★★★☆" for 4; "" without a rating. */
export function ratingStars(rating) {
  return isRating(rating) ? "★".repeat(rating) + "☆".repeat(MAX_RATING - rating) : "";
}

/**
 * Entries (newest first) grouped by local month, newest month first. Each
 * group's `bottles` comes from the server's `months` (the whole filtered set);
 * without it, the loaded entries are counted.
 */
export function groupByMonth(entries, months, timeZone) {
  const known = new Map((months ?? []).map((item) => [item.month, item.bottles]));
  const groups = [];
  let group = null;
  for (const entry of entries) {
    const month = entryMonth(entry.at, timeZone);
    if (!group || group.month !== month) {
      group = { month, bottles: 0, counted: 0, entries: [] };
      groups.push(group);
    }
    group.entries.push(entry);
    group.counted += entry.count;
  }
  for (const item of groups) {
    item.bottles = known.get(item.month) ?? item.counted;
    delete item.counted;
  }
  return groups;
}

const emptyReasons = () => Object.fromEntries(REASONS.map((reason) => [reason, 0]));

function addReasons(target, source) {
  for (const reason of REASONS) {
    const value = source?.[reason];
    if (Number.isInteger(value)) target[reason] += value;
  }
}

/**
 * The bars of the chart (H3): for a year, its 12 months; for all years, one
 * bar per year from the oldest to the newest year with entries (only the
 * years with entries when they span more than MAX_YEAR_SPAN). Months without
 * entries get zero bars. Each bar: {key, label: number, total, by_reason}.
 */
export function chartData({ year = ALL_YEARS, months = [], years = [] } = {}) {
  if (Number.isInteger(year)) {
    const bars = Array.from({ length: 12 }, (_, index) => ({
      key: `${year}-${pad(index + 1)}`,
      label: index + 1,
      total: 0,
      by_reason: emptyReasons(),
    }));
    for (const item of months ?? []) {
      const [itemYear, number] = String(item.month).split("-").map(Number);
      if (itemYear !== year || !(number >= 1 && number <= 12)) continue;
      addReasons(bars[number - 1].by_reason, item.by_reason);
    }
    for (const bar of bars) bar.total = REASONS.reduce((sum, r) => sum + bar.by_reason[r], 0);
    return bars;
  }
  const perYear = new Map();
  for (const item of months ?? []) {
    const itemYear = Number(String(item.month).slice(0, 4));
    if (!Number.isInteger(itemYear)) continue;
    if (!perYear.has(itemYear)) perYear.set(itemYear, emptyReasons());
    addReasons(perYear.get(itemYear), item.by_reason);
  }
  const known = [...new Set([...(years ?? []), ...perYear.keys()])]
    .filter(Number.isInteger)
    .sort((a, b) => a - b);
  if (known.length === 0) return [];
  const first = known[0];
  const last = known.at(-1);
  const axis =
    last - first > MAX_YEAR_SPAN
      ? known
      : Array.from({ length: last - first + 1 }, (_, index) => first + index);
  return axis.map((axisYear) => {
    const byReason = perYear.get(axisYear) ?? emptyReasons();
    return {
      key: String(axisYear),
      label: axisYear,
      total: REASONS.reduce((sum, r) => sum + byReason[r], 0),
      by_reason: byReason,
    };
  });
}

/**
 * The bars of the Review chart for the months of a period (B.8.9 revision):
 * one bar per "YYYY-MM" of `monthKeys`, zero-filled, from the server's
 * `months`. Each bar: {key, label: month number, total, by_reason}.
 */
export function monthBars(monthKeys, months = []) {
  const known = new Map((months ?? []).map((item) => [String(item.month), item.by_reason]));
  return monthKeys.map((key) => {
    const byReason = emptyReasons();
    addReasons(byReason, known.get(key));
    return {
      key,
      label: Number(key.slice(5, 7)),
      total: REASONS.reduce((sum, reason) => sum + byReason[reason], 0),
      by_reason: byReason,
    };
  });
}

/**
 * The page sizes to load `count` entries again after a change: as many as were
 * shown, at least one page, in steps the server accepts.
 */
export function reloadLimits(count) {
  let left = Math.max(HISTORY_PAGE, count);
  const limits = [];
  while (left > 0) {
    const limit = Math.min(left, MAX_HISTORY_LIMIT);
    limits.push(limit);
    left -= limit;
  }
  return limits;
}

// The four views of the panel and the period choice of History and Review
// (spec B.8.9, "Revision: four views and periods"). No DOM access.
//
// A period is "12m" (the current month and the 11 before it, to date), a
// year (the current one to date, an earlier one whole) or "all". It is sent
// as `start`/`end` (local days, both inclusive, in Home Assistant's zone) and
// kept in the address as `period=12m|YYYY|all`.

import { currentYear, today } from "./history.js";

/** The views of the switch, in order (B.8.9 revision). */
export const VIEWS = ["stock", "history", "stats", "review"];
/** Views with a period choice, and their default period. */
export const PERIOD_DEFAULTS = { history: "all", review: "12m" };
export const LAST_12_MONTHS = "12m";
export const ALL_TIME = "all";
const MIN_YEAR = 1900;

const pad = (value) => String(value).padStart(2, "0");

/**
 * A period from text ("12m", "all" or a year); null for anything else. A year
 * after the current one is no period.
 */
export function parsePeriod(text, current = Infinity) {
  const value = String(text ?? "").trim();
  if (value === LAST_12_MONTHS || value === ALL_TIME) return value;
  if (!/^\d{4}$/.test(value)) return null;
  const year = Number(value);
  return year >= MIN_YEAR && year <= current ? year : null;
}

/** The text of a period for the address. */
export function periodParam(period) {
  return String(period);
}

/**
 * The first and last month of a period as "YYYY-MM", for its bars:
 * 12 months for "12m" and a year, none for all time.
 */
export function periodMonths(period, timeZone, now = new Date()) {
  if (period === ALL_TIME) return [];
  if (Number.isInteger(period)) {
    return Array.from({ length: 12 }, (_, index) => `${period}-${pad(index + 1)}`);
  }
  const [year, month] = today(timeZone, now).split("-").map(Number);
  return Array.from({ length: 12 }, (_, index) => {
    const offset = month - 12 + index; // 0-based month counted from January of `year`
    const shift = Math.floor(offset / 12);
    return `${year + shift}-${pad(offset - shift * 12 + 1)}`;
  });
}

/**
 * `start` and `end` of a period, local days in the zone: {start, end} for
 * "12m" and a year, {} for all time. The current period ends today; an
 * earlier year ends on 31 December.
 */
export function periodRange(period, timeZone, now = new Date()) {
  const day = today(timeZone, now);
  if (period === LAST_12_MONTHS) {
    return { start: `${periodMonths(period, timeZone, now)[0]}-01`, end: day };
  }
  if (Number.isInteger(period)) {
    const end = period === currentYear(timeZone, now) ? day : `${period}-12-31`;
    return { start: `${period}-01-01`, end };
  }
  return {};
}

/**
 * The entries of the period choice: last 12 months, the current year (to
 * date), every earlier year of `years` (newest first), all time. A chosen
 * year that is not among them stays in the list.
 */
export function periodChoices(years, current, chosen = null) {
  const earlier = new Set(
    (Array.isArray(years) ? years : []).filter((year) => Number.isInteger(year) && year < current),
  );
  if (Number.isInteger(chosen) && chosen < current) earlier.add(chosen);
  return [
    LAST_12_MONTHS,
    current,
    ...[...earlier].sort((a, b) => b - a),
    ALL_TIME,
  ];
}

/** The label of a period in the choice. */
export function periodLabel(t, period, current) {
  if (period === LAST_12_MONTHS) return t("period_12m");
  if (period === ALL_TIME) return t("period_all");
  if (period === current) return t("period_year_to_date", { year: period });
  return String(period);
}

/**
 * View and periods from the address: {view, period}. `period` is the period
 * of `view` when the address names a valid one, else null; stock and
 * statistics have none. `direction` is "in" for `dir=in` in the history.
 */
export function readAddress(search, current) {
  const params = new URLSearchParams(search);
  const named = params.get("view");
  const view = VIEWS.includes(named) ? named : "stock";
  const period = view in PERIOD_DEFAULTS ? parsePeriod(params.get("period"), current) : null;
  // `dir=in` shows the additions of the history (B.8.10); anything else the withdrawals.
  const direction = view === "history" && params.get("dir") === "in" ? "in" : "out";
  return { view, period, direction };
}

/**
 * The address for a view and its period: `view` is left out for the stock,
 * `period` for a view without one and for the view's default period. Other
 * parameters stay. `dir=in` is written for the additions of the history and
 * left out for withdrawals. Returns the new search text ("" or "?…").
 */
export function writeAddress(search, view, period, direction = "out") {
  const params = new URLSearchParams(search);
  if (view === "stock") params.delete("view");
  else params.set("view", view);
  if (view in PERIOD_DEFAULTS && period !== null && period !== PERIOD_DEFAULTS[view]) {
    params.set("period", periodParam(period));
  } else {
    params.delete("period");
  }
  if (view === "history" && direction === "in") params.set("dir", "in");
  else params.delete("dir");
  const text = params.toString();
  return text ? `?${text}` : "";
}

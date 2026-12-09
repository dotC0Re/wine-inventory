// Opened bottles (spec B.8.12, concept 4.4 to 4.6): counting the days, the
// state of a record, the labels and the hint on how long an opened wine keeps,
// and the form of the open dialog. No DOM access.
//
// A record is {id, opened_at, preservation, note, keeps_min_days,
// keeps_max_days}; `list` puts the records of a wine in `open_bottles`, oldest
// first. Days are whole local calendar days in Home Assistant's time zone
// (F-155), counted by the panel itself, so a new day needs no server push.

import { atForDay, entryDay, today, zonedParts } from "./dates.js";

export const PRESERVATIONS = ["standard", "gas"];
export const DEFAULT_PRESERVATION = "standard";
export const MAX_OPENED_NOTE = 160;
/** At most this many records (the server refuses more); `MAX_OPENED` in `model.py`. */
export const MAX_OPENED = 50;

/**
 * The keeping time in days per wine type and preservation, as the server's
 * table OPEN_KEEPING_DAYS (B.8.12): [min, max]; `min` null means "up to".
 * Records from the server carry their own values; this table serves the hint
 * for a bottle that is not recorded yet.
 */
const KEEPING_DAYS = {
  sparkling: { standard: [1, 3], gas: [null, 28] },
  dessert: { standard: [5, 7], gas: [null, 28] },
  fortified: { standard: [7, 28], gas: [null, 28] },
};
const COMMON_KEEPING = { standard: [3, 5], gas: [null, 28] };

/** {min, max} for a wine type and a preservation. */
export function keepingDays(wineType, preservation) {
  const row = KEEPING_DAYS[wineType] ?? COMMON_KEEPING;
  const [min, max] = row[preservation === "gas" ? "gas" : "standard"];
  return { min, max };
}

/** The records of a wine, oldest first; empty for a wine from an older server. */
export function openedOf(wine) {
  return Array.isArray(wine?.open_bottles) ? wine.open_bottles : [];
}

/** The wines that have at least one record. */
export function openedWines(wines) {
  return wines.filter((wine) => openedOf(wine).length > 0);
}

/** The oldest record of a wine, or null. */
export function oldestRecord(wine) {
  const records = openedOf(wine);
  return records.length ? records[0] : null;
}

const dayNumber = (day) => {
  const [year, month, date] = day.split("-").map(Number);
  return Math.round(Date.UTC(year, month - 1, date) / 86_400_000);
};

/**
 * Whole local days since the day the bottle was opened: 0 on that day, 1 the
 * next calendar day, even at 00:01 after an opening at 23:00. Never negative.
 */
export function daysOpen(openedAt, timeZone, now = new Date()) {
  const start = entryDay(openedAt, timeZone);
  if (start === "") return 0;
  return Math.max(0, dayNumber(today(timeZone, now)) - dayNumber(start));
}

export const STATES = ["fresh", "last_day", "past"];

/** `fresh` below the last day of keeping, `last_day` on it, `past` beyond it. */
export function openedState(days, keepsMaxDays) {
  if (!Number.isInteger(keepsMaxDays)) return "fresh";
  if (days < keepsMaxDays) return "fresh";
  return days === keepsMaxDays ? "last_day" : "past";
}

/** A record with its days and state: {record, days, state}. */
export function recordView(record, timeZone, now = new Date()) {
  const days = daysOpen(record.opened_at, timeZone, now);
  return { record, days, state: openedState(days, record.keeps_max_days) };
}

/**
 * What a wine shows of its records, or null without any: the records with
 * days and state, their number, the days of the oldest and the most urgent
 * state of them all.
 */
export function wineOpenView(wine, timeZone, now = new Date()) {
  const records = openedOf(wine).map((record) => recordView(record, timeZone, now));
  if (records.length === 0) return null;
  const state = records.reduce(
    (worst, view) => (STATES.indexOf(view.state) > STATES.indexOf(worst) ? view.state : worst),
    "fresh",
  );
  const oldest = records.reduce((best, view) => (view.days > best.days ? view : best));
  return { records, count: records.length, oldestDays: oldest.days, state };
}

/** Wines with records, the longest open first (the one to finish first). */
export function sortLongestOpen(wines) {
  const since = (wine) => Date.parse(oldestRecord(wine)?.opened_at ?? "") || Infinity;
  return [...wines].sort((a, b) => since(a) - since(b));
}

/** The glyph that goes with a state, a second cue besides colour and word. */
export const STATE_GLYPHS = { fresh: "◔", last_day: "◑", past: "◕" };

// ---------------------------------------------------------------------------
// Texts

/** "today", "1 day", "n days". */
export function ageText(t, days) {
  if (days === 0) return t("opened_age_today");
  return t.count("opened_age", days);
}

/** "Opened today", "Open for 1 day", "Open for n days". */
export function daysLabel(t, days) {
  if (days === 0) return t("opened_label_today");
  return t.count("opened_label", days);
}

/** The state as a word: fresh, drink today, past its usual time. */
export function stateWord(t, state) {
  return t(`opened_state_${state}`);
}

/**
 * The label in a row's status line: "Open for 2 days", on the last day and
 * beyond with the state word ("Open for 5 days – drink today"); with several
 * records "2 open · oldest 4 days".
 */
export function openedLabel(t, view) {
  const base =
    view.count > 1
      ? t("opened_label_several", { count: view.count, age: ageText(t, view.oldestDays) })
      : daysLabel(t, view.oldestDays);
  return view.state === "fresh"
    ? base
    : t("opened_label_state", { label: base, state: stateWord(t, view.state) });
}

/** "3–5 days", "up to about 4 weeks", "up to 10 days". */
function keepingSpan(t, min, max) {
  if (Number.isInteger(min) && min !== max) return t("opened_span_range", { min, max });
  if (Number.isInteger(min)) return t.count("opened_span_days", max);
  if (max >= 14 && max % 7 === 0) return t("opened_span_upto_weeks", { weeks: max / 7 });
  return t("opened_span_upto_days", { max });
}

/**
 * "Red wine, resealed and chilled, usually keeps 3–5 days." The record's own
 * keeping time when it has one, else the table; "" without a known maximum.
 */
export function keepingHint(t, wineType, preservation, record = null) {
  const table = keepingDays(wineType, preservation);
  const own = Number.isInteger(record?.keeps_max_days);
  const min = own ? (record.keeps_min_days ?? null) : table.min;
  const max = own ? record.keeps_max_days : table.max;
  if (!Number.isInteger(max)) return "";
  const kind = preservation === "gas" ? "gas" : "standard";
  return t(`opened_hint_${kind}`, {
    type: t(`opened_type_${wineType}`),
    span: keepingSpan(t, min, max),
  });
}

/** The hint with "Taste before serving." for the tooltip and the dialog. */
export function fullHint(t, wineType, preservation, record = null) {
  const hint = keepingHint(t, wineType, preservation, record);
  return hint ? `${hint} ${t("opened_hint_taste")}` : "";
}

/** "1 open · 2 days" for the closed editor section. */
export function openedSummary(t, view) {
  return t("opened_summary", { count: view.count, age: ageText(t, view.oldestDays) });
}

/** One record for a screen reader or a tooltip: "Open for 2 days, resealed, note". */
export function recordText(t, view) {
  const parts = [daysLabel(t, view.days), t(`opened_preservation_${view.record.preservation}`)];
  if (view.state !== "fresh") parts.splice(1, 0, stateWord(t, view.state));
  if (view.record.note) parts.push(view.record.note);
  return parts.join(", ");
}

// ---------------------------------------------------------------------------
// The form of the open dialog

const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]/;

/** A new opening: today, resealed, one bottle taken out of the stock. */
export function emptyOpenedForm(day) {
  return { day, preservation: DEFAULT_PRESERVATION, note: "", withdraw: true };
}

/** The form of an existing record; `day` is its local day. */
export function openedFromRecord(record, timeZone) {
  return {
    day: entryDay(record.opened_at, timeZone),
    preservation: PRESERVATIONS.includes(record.preservation)
      ? record.preservation
      : DEFAULT_PRESERVATION,
    note: record.note ?? "",
    withdraw: false,
  };
}

/** Whether the form differs from the one it started as (day, storage, note). */
export function openedChanged(form, original) {
  return (
    form.day !== original.day ||
    form.preservation !== original.preservation ||
    form.note.trim() !== original.note.trim()
  );
}

/**
 * Validates the form and gives the fields of `open` and `opened_update`:
 * `preservation`, `note` (left out when empty, which clears it on an update)
 * and `opened_at` (left out for the day that stays: today for a new record,
 * the record's day for a change; any other day is 12:00 local time, or now if
 * that is later, as in the reason dialog). Returns {fields, errors}.
 */
export function parseOpenedForm(form, { timeZone, unchangedDay = null, now = new Date() } = {}) {
  const errors = {};
  const fields = {
    preservation: PRESERVATIONS.includes(form.preservation)
      ? form.preservation
      : DEFAULT_PRESERVATION,
  };
  const note = String(form.note ?? "").trim();
  if ([...note].length > MAX_OPENED_NOTE || CONTROL_CHARS.test(note)) {
    errors.note = "error_opened_note";
  } else if (note !== "") {
    fields.note = note;
  }
  // An empty date is an error when editing (iOS "Reset"); a new record takes today.
  const day = form.day || (unchangedDay === null ? today(timeZone, now) : "");
  if (day === "") {
    errors.day = "error_date";
  } else if (day !== (unchangedDay ?? today(timeZone, now))) {
    const at = atForDay(day, timeZone, now);
    if (at === null) errors.day = "error_date";
    else fields.opened_at = at;
  }
  return { fields, errors };
}

/** What an open bottle changes of a wine besides its own record (B.8.12). */
const STOCK_FIELDS = ["quantity", "open_bottles", "updated_at"];
const RESERVATION_FIELDS = ["reserved", "reserved_note"];

/**
 * The reservation the server leaves after a change of the stock (`_set_stock`):
 * never above the new quantity, and no note without a reserved bottle.
 */
function clampedReservation(before, now) {
  const kept = Number.isInteger(before.reserved) && before.reserved > 0 ? before.reserved : 0;
  const quantity = Number.isInteger(now.quantity) && now.quantity > 0 ? now.quantity : 0;
  const reserved = Math.min(kept, quantity);
  return { reserved, note: reserved > 0 ? (before.reserved_note ?? null) : null };
}

/**
 * Whether the wine now differs from the editor's base only in what opening or
 * finishing a bottle changes. Only then may the editor take over the new
 * revision; any other change is a conflict at the next Save (B.4). The
 * reservation counts as stock-driven only when it is what the server's clamp
 * makes of the new quantity; any other reservation is another device's change.
 */
export function differsOnlyInStock(before, now) {
  const strip = (wine) => {
    const rest = { ...wine };
    for (const field of [...STOCK_FIELDS, ...RESERVATION_FIELDS]) delete rest[field];
    return JSON.stringify(Object.entries(rest).sort(([a], [b]) => (a < b ? -1 : 1)));
  };
  if (strip(before) !== strip(now)) return false;
  const expected = clampedReservation(before, now);
  const reserved = Number.isInteger(now.reserved) && now.reserved > 0 ? now.reserved : 0;
  return reserved === expected.reserved && (now.reserved_note ?? null) === expected.note;
}

// ---------------------------------------------------------------------------
// The new day

const MAX_TIMER_MS = 3_600_000;

/**
 * Milliseconds until the panel looks at the clock again: just after the next
 * local midnight, but at most an hour, so that a sleeping device or a change
 * of daylight saving time is caught up. Local midnight is found by counting
 * the wall-clock time left of the day.
 */
export function nextDayDelay(timeZone, now = new Date()) {
  const parts = zonedParts(now, timeZone);
  const left = ((23 - parts.hour) * 60 + (59 - parts.minute)) * 60_000 + (60 - parts.second) * 1000;
  return Math.min(Math.max(left, 0) + 1000, MAX_TIMER_MS);
}

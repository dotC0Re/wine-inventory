// Consumption log helpers (spec B.8.7). No DOM access.

/** The reasons a bottle can leave the stock, in display order. */
export const REASONS = ["drunk", "gifted", "other"];
export const DEFAULT_REASON = "drunk";
/** The ways bottles come in (B.8.10), in display order; not the withdrawal reason "gifted". */
export const ORIGIN_TYPES = ["bought", "gift", "other"];
/** Longest note of an entry (B.8.8, H3; was 160); as `MAX_CONSUMPTION_NOTE` in `model.py`. */
export const MAX_NOTE_LENGTH = 500;

/** Whether the value is one of the three reasons. */
export function isReason(value) {
  return REASONS.includes(value);
}

/**
 * Checks the note field: trimmed, at most 500 characters, one line, no control
 * characters. Empty becomes null. Returns {note} or {error: "error_note"}.
 */
export function parseNote(text) {
  const trimmed = String(text ?? "").trim();
  if (trimmed === "") return { note: null };
  // eslint-disable-next-line no-control-regex
  if ([...trimmed].length > MAX_NOTE_LENGTH || /[\u0000-\u001f\u007f-\u009f]/.test(trimmed)) {
    return { error: "error_note" };
  }
  return { note: trimmed };
}

/**
 * Entries newest first; equal timestamps keep the order the server gave, which
 * is already newest first (B.8.7, B.8.10, F-152).
 */
export function sortEntries(entries) {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => {
      if (a.entry.at !== b.entry.at) return a.entry.at < b.entry.at ? 1 : -1;
      return a.index - b.index;
    })
    .map(({ entry }) => entry);
}

/** Bottles per reason, in display order, without the reasons that are 0. */
export function reasonTotals(entries) {
  const totals = new Map(REASONS.map((reason) => [reason, 0]));
  for (const entry of entries) {
    if (totals.has(entry.reason)) totals.set(entry.reason, totals.get(entry.reason) + entry.count);
  }
  return [...totals].filter(([, count]) => count > 0);
}

/** "3 drunk · 1 gifted" */
export function summaryText(t, entries) {
  return reasonTotals(entries)
    .map(([reason, count]) => t(`consumption_summary_${reason}`, { count }))
    .join(" · ");
}

/**
 * Date of a UTC timestamp, e.g. "06/12/2026" or "06.12.2026", in `timeZone`
 * (Home Assistant's, F-47; undefined: the browser's).
 */
export function formatEntryDate(at, locale, timeZone) {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

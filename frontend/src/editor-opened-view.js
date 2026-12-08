// What the open bottles of the editor say, without a DOM (B.8.12).

import { formatEntryDate } from "./consumption.js";
import { localeFor } from "./format.js";
import { daysLabel, keepingHint, recordView, stateWord } from "./opened.js";

/**
 * What the list shows of one open record: the date, the days, the state, the
 * keeping hint and the spoken label that names the record for both buttons.
 */
export function recordLine(t, wine, record, timeZone) {
  const item = recordView(record, timeZone);
  const date = formatEntryDate(record.opened_at, localeFor(t.lang), timeZone);
  const days = daysLabel(t, item.days);
  const state = stateWord(t, item.state);
  const hint = keepingHint(t, wine.wine_type, record.preservation, record);
  const label = [date, days, state, hint].concat(record.note ? [record.note] : []).join(", ");
  return { item, date, days, state, hint, label };
}

/**
 * After a finished bottle: the inventory is reloaded, the list shows what is
 * left. Only a conflict and a record that is gone are answered with the notice.
 */
export function isOpenedConflict(error) {
  return error.code === "conflict" || error.key === "opened_not_found";
}

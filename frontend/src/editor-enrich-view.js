// What the "Complete with AI" section shows and keeps, without a DOM
// (B.8.4): the words of a row and the selection of fields to take over.

import { enrichRows, hintView, reasonText } from "./assist.js";

/** How a row shows a value: type and window in words, empty as "empty". */
export function suggestionText(t, field, value) {
  if (value === null) return t("enrich_empty_value");
  if (field === "wineType") return t(`type_${value}`);
  if (field === "window") return `${value.from}–${value.until}`;
  return value;
}

/** The names of the fields a row can suggest. */
export function suggestionLabels(t) {
  return {
    producer: t("field_producer"),
    wineType: t("field_type"),
    window: t("field_window"),
    region: t("field_region"),
    grape: t("field_grape"),
  };
}

/** The selection after an answer: all rows the diff checks are chosen. */
export function enrichSelection(form, result, entity) {
  const rows = enrichRows(form, result?.suggestions);
  return {
    rows,
    chosen: new Set(rows.filter((row) => row.checked).map((row) => row.field)),
    entity,
    reason: reasonText(result),
    hint: hintView(result),
  };
}

/** The selection with one field chosen or not; the old one is left alone. */
export function toggleChosen(selection, field, checked) {
  const chosen = new Set(selection.chosen);
  if (checked) chosen.add(field);
  else chosen.delete(field);
  return { ...selection, chosen };
}

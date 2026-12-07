// Reserved bottles with a note (spec B.8.9, V-14). No DOM access.
//
// A wine has `reserved` (0 to its stock) and `reserved_note` (null or one line
// of up to 160 characters, only with at least one reserved bottle). Reserved
// bottles still count as stock and value; they are left out of the priority
// and of "What goes with …?".

/** Longest note of a reservation. */
export const MAX_RESERVED_NOTE = 160;

const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]/;

/** Reserved bottles of a wine; 0 for a wine from an older server. */
export function reservedOf(wine) {
  const value = wine?.reserved;
  return Number.isInteger(value) && value > 0 ? value : 0;
}

/** Bottles in stock that are not reserved. */
export function unreservedBottles(wine) {
  const quantity = Number.isInteger(wine?.quantity) ? wine.quantity : 0;
  return Math.max(0, quantity - reservedOf(wine));
}

/** A reserved count within 0 to the stock. */
export function clampReserved(value, quantity) {
  const top = Number.isInteger(quantity) && quantity > 0 ? quantity : 0;
  const number = Number.isInteger(value) ? value : 0;
  return Math.min(Math.max(number, 0), top);
}

/** One step of the stepper (delta ±1), kept within 0 to the stock. */
export function stepReserved(value, delta, quantity) {
  return clampReserved(clampReserved(value, quantity) + delta, quantity);
}

/** Whether the stepper can move: {down, up}. */
export function reservedSteps(value, quantity) {
  const current = clampReserved(value, quantity);
  return { down: current > 0, up: current < clampReserved(quantity, quantity) };
}

/** The note field is shown only while at least one bottle is reserved. */
export function showsReservedNote(reserved) {
  return Number.isInteger(reserved) && reserved >= 1;
}

/** The form part of the editor for a wine: {reserved, reservedNote}. */
export function reservationForm(wine) {
  return { reserved: reservedOf(wine), reservedNote: wine?.reserved_note ?? "" };
}

/**
 * Checks the form part against the stock and converts it into the fields of
 * `save`: {fields: {reserved, reserved_note}, errors}. The note is trimmed and
 * must be one line of at most 160 characters; with nothing reserved it is
 * sent as null, whatever the field still holds.
 */
export function parseReservation(form, quantity) {
  const errors = {};
  const reserved = Number.isInteger(form?.reserved) ? form.reserved : 0;
  if (reserved < 0 || reserved > (quantity ?? 0)) errors.reserved = "error_reserved_above";
  let note = null;
  if (showsReservedNote(reserved)) {
    const text = String(form?.reservedNote ?? "").trim();
    if ([...text].length > MAX_RESERVED_NOTE || CONTROL_CHARS.test(text)) {
      errors.reservedNote = "error_reserved_note";
    }
    note = text === "" ? null : text;
  }
  return { fields: { reserved, reserved_note: note }, errors };
}

/** Both fields when either differs from the wine, else nothing (they go together). */
export function reservationChanges(wine, fields) {
  if (!("reserved" in fields)) return {};
  const same =
    fields.reserved === reservedOf(wine) &&
    (fields.reserved_note ?? null) === (wine?.reserved_note ?? null);
  return same ? {} : { reserved: fields.reserved, reserved_note: fields.reserved_note ?? null };
}

/**
 * After a conflict: a reservation the user left alone takes the server's new
 * values; a changed one is kept, but never above the new stock.
 */
export function rebaseReservation(oldBase, current, newBase, quantity) {
  const untouched =
    current.reserved === oldBase.reserved && current.reservedNote === oldBase.reservedNote;
  const next = untouched ? { ...newBase } : { ...current };
  return { ...next, reserved: clampReserved(next.reserved, quantity) };
}

// The editor's session state and the decisions about when it takes over what
// the server now has (spec B.4; review 0120 I-4). Pure: no Lit, no DOM.
//
// A session is {base, baseForm, baseReservation, form}:
//   base             {revision, wine}: what the display is based on and sent with Save
//   baseForm         the form as `base.wine` fills it
//   baseReservation  the reservation part as `base.wine` fills it
//   form             what the user sees and has typed (form and reservation fields)
// Functions return a new session or null; none changes its input.
//
// Rebase rules: `base.revision` is what Save sends, so the server can detect
// that the wine changed meanwhile (`conflict`, B.4). The base moves only in
// two cases: after a conflict, when the display is reloaded and the user's own
// input is merged over it (`rebaseOnConflict`), and after the user's own
// booking in a dialog (`followOwnBooking`). Anything else must stay a conflict
// at the next Save, so that nobody overwrites another person's change unseen.

import { takesBookedValue } from "./acquisition.js";
import { formFromWine, rebaseForm } from "./wine-form.js";
import { differsOnlyInStock } from "./opened.js";
import { rebaseReservation, reservationForm } from "./reservation.js";

/** The session of an editor just opened on `wine` at `revision`. */
export function openSession(wine, revision, lang) {
  const baseForm = formFromWine(wine, lang);
  const baseReservation = reservationForm(wine);
  return {
    base: { revision, wine },
    baseForm,
    baseReservation,
    form: { ...baseForm, ...baseReservation },
  };
}

/**
 * The wine as an order-independent text, for comparing two snapshots. Plain
 * `JSON.stringify` would differ with the key order of the server's answer.
 */
function snapshot(wine) {
  return JSON.stringify(Object.entries(wine).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/**
 * The session rebased on `wine` and `revision`: typed input kept, the rest
 * taken over. `withReservation` false keeps the reservation part as it was,
 * for a change that cannot have touched it.
 */
function rebased(session, wine, lang, revision, { withReservation }) {
  const baseForm = formFromWine(wine, lang);
  const baseReservation = reservationForm(wine);
  const form = rebaseForm(session.baseForm, session.form, baseForm);
  return {
    base: { revision, wine },
    baseForm,
    baseReservation: withReservation ? baseReservation : session.baseReservation,
    form: withReservation
      ? {
          ...form,
          ...rebaseReservation(session.baseReservation, session.form, baseReservation, wine.quantity),
        }
      : form,
  };
}

/**
 * After `conflict` or `not_found` and the reload: keep what the user changed,
 * take the server's new values for everything untouched. `wine` and
 * `revision` are the reloaded state; with no wine (deleted) the result is
 * null.
 */
export function rebaseOnConflict(session, wine, lang, revision) {
  if (!wine) return null;
  return rebased(session, wine, lang, revision, { withReservation: true });
}

/**
 * After the user's own booking in a dialog over the editor. `kind` is
 * "opened" (open or finish a bottle) or "log" (an entry of a log was changed;
 * `bookedCents` is the price of the entry just saved, if any). Returns the new
 * session, or null to leave the base alone, so that the next Save gets the
 * server's `conflict` for any change that is not the user's own (B.4).
 */
export function followOwnBooking(session, wine, lang, { kind, bookedCents = null, revision }) {
  if (!wine) return null;
  if (kind === "opened") {
    // Another change of the wine (a cancelled dialog, master data edited
    // elsewhere) stays a conflict at the next Save.
    if (!differsOnlyInStock(session.base.wine, wine)) return null;
    return rebased(session, wine, lang, revision, { withReservation: true });
  }
  // A log change moves the revision but not the wine: stay based on it.
  if (snapshot(wine) === snapshot(session.base.wine)) {
    return { ...session, base: { revision, wine: session.base.wine } };
  }
  // A bought entry with a price gives a wine without a reference value that
  // value (B.8.10): take it over quietly, keeping what was typed.
  if (!takesBookedValue(session.base.wine, wine, bookedCents)) return null;
  return rebased(session, wine, lang, revision, { withReservation: false });
}

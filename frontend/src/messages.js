// The message (toast) after a change: what a booking says, how an Undo moves
// along when its entry is edited, and the text shown. Pure; the store owns the
// state and the timer.
//
// `undoRevision` is the revision after the booking. The server's Undo works
// only while it is still the current one (B.8.1), so an edit of the booked
// entry, which makes a new revision, must move it along (the `follow*`
// functions) or the Undo would end up refused.

import { DEFAULT_REASON } from "./consumption.js";
import { errorText } from "./errors.js";

/** How long a message stays without pointer or focus on it. */
export const MESSAGE_MS = 10000;

/** Whether the message is the toast of an import that still offers Undo. */
export function isImportMessage(message) {
  return message?.key === "toast_imported" && message.undoRevision !== undefined;
}

/**
 * What the Reason and Origin dialogs open with from a toast: the entry built at
 * booking time and the revision of that booking, so that any change since gives
 * `conflict` and the dialog reloads the entry (B.4).
 */
export function toastEntryPayload(message, field) {
  return { entry: message[field], revision: message.undoRevision };
}

/**
 * The message of a booking, without its ID, or null when the result is older
 * than the booking shown now: results of quick taps must not replace the
 * newest booking with an older one.
 */
export function bookingMessage(current, { key, count }, result, label, extra = {}) {
  // Answers can arrive out of order; revisions only grow.
  if (current?.undoRevision > result.revision) return null;
  return {
    key,
    count,
    params: {
      wine: label,
      stock: result.quantity,
      ...(key === "toast_removed" ? { reason: extra.consumption?.reason ?? DEFAULT_REASON } : {}),
    },
    undoRevision: result.revision,
    ...extra,
  };
}

/** The log entry a withdrawal adds to its toast; `now` is an ISO time. */
export function removalExtra(wineId, removal, result, { reason, note } = {}, now) {
  if (!removal || !result?.consumption_id) return {};
  return {
    wineId,
    consumption: {
      id: result.consumption_id,
      // The browser's time stands in for the server's, which this answer does
      // not carry. It differs by the latency at most; the day is what counts.
      at: now,
      count: removal,
      reason: reason ?? DEFAULT_REASON,
      note: note ?? null,
      rating: null,
    },
  };
}

/** The log entry an addition adds to its toast; `now` is an ISO time. */
export function additionExtra(wineId, delta, result, origin, now) {
  if (!(delta > 0) || !result?.acquisition_id) return {};
  return {
    wineId,
    acquisition: {
      id: result.acquisition_id,
      at: origin?.at ?? now,
      count: delta,
      source_type: origin?.source_type ?? "bought",
      source: origin?.source ?? null,
      price_cents: origin?.price_cents ?? null,
      note: origin?.note ?? null,
      stock_neutral: false,
    },
  };
}

/** The entry an opening adds to its toast; a withdrawn bottle adds its log entry. */
export function openingExtra(wineId, withdraw, result, now) {
  const extra = { wineId, opened: { id: result?.opened_id ?? null } };
  if (withdraw && result?.consumption_id) {
    extra.consumption = {
      id: result.consumption_id,
      at: now,
      count: 1,
      reason: DEFAULT_REASON,
      note: null,
      rating: null,
    };
  }
  return extra;
}

/**
 * The toast after an edit of a consumption entry: when it still shows the
 * withdrawal of that entry it follows along and keeps its Undo, which the
 * server moves to the new revision. Null when the toast is not affected.
 */
export function followConsumption(message, entryId, revision, { reason, note, at, rating }) {
  if (message?.consumption?.id !== entryId || message.undoRevision === undefined) return null;
  return {
    ...message,
    undoRevision: revision,
    consumption: {
      ...message.consumption,
      reason,
      note,
      ...(at !== undefined ? { at } : {}),
      ...(rating !== undefined ? { rating } : {}),
    },
    params: { ...message.params, reason },
  };
}

/**
 * The toast after an edit of an acquisition entry (`fields` as entryFields
 * gives them; `before` is the revision before the edit). Returns
 * `{message}` for a toast that follows along, `{clear: true}` for an import
 * whose Undo is out of date, or null when the toast is not affected.
 */
export function followAcquisition(message, entryId, before, revision, fields) {
  if (message?.acquisition?.id === entryId && message.undoRevision !== undefined) {
    return {
      message: {
        ...message,
        undoRevision: revision,
        acquisition: { ...message.acquisition, ...fields },
      },
    };
  }
  if (
    isImportMessage(message) &&
    message.undoRevision === before &&
    message.acquisitionIds?.includes(entryId)
  ) {
    // The server moves the undo of an import along for an entry of the
    // import itself (F-108).
    return { message: { ...message, undoRevision: revision } };
  }
  // Any other entry leaves the Undo out of date at once (F-162, review 0122
  // M-8); an older server sends no IDs, so the Undo ends as well.
  if (isImportMessage(message)) return { clear: true };
  return null;
}

/** The toast after an edit of an open record, or null when it is not affected. */
export function followOpened(message, entryId, revision) {
  if (message?.opened?.id !== entryId || message.undoRevision === undefined) return null;
  return { ...message, undoRevision: revision };
}

/** The text of a message in the language of `t`. */
export function messageText(t, message) {
  const params = { ...message.params };
  if (message.error) {
    const text = errorText(t, message.error);
    return params.wine ? t("toast_error", { wine: params.wine, message: text }) : text;
  }
  if (params.reason !== undefined) params.reason = t(`reason_inline_${params.reason}`);
  if (message.bottles !== undefined) params.bottles = t.count("bottles", message.bottles);
  return message.count === undefined
    ? t(message.key, params)
    : t.count(message.key, message.count, params);
}

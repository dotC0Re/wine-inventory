// Tests for the pure message functions of messages.js.

import assert from "node:assert/strict";
import { test } from "node:test";
import { InventoryError } from "../src/errors.js";
import { translator } from "../src/i18n.js";
import {
  additionExtra,
  bookingMessage,
  followAcquisition,
  followConsumption,
  followOpened,
  isImportMessage,
  messageText,
  openingExtra,
  removalExtra,
} from "../src/messages.js";

const NOW = "2026-01-02T03:04:05.000Z";

test("a booking older than the one shown is dropped", () => {
  const result = { revision: 4, quantity: 2 };
  const booking = { key: "toast_added", count: 1 };
  assert.equal(bookingMessage({ undoRevision: 5 }, booking, result, "A"), null);
  assert.deepEqual(bookingMessage(null, booking, result, "A"), {
    key: "toast_added",
    count: 1,
    params: { wine: "A", stock: 2 },
    undoRevision: 4,
  });
});

test("a removal names its reason, drunk by default", () => {
  const extra = removalExtra("w", 2, { consumption_id: "c1" }, {}, NOW);
  assert.equal(extra.consumption.reason, "drunk");
  assert.equal(extra.consumption.count, 2);
  const booking = { key: "toast_removed", count: 2 };
  const message = bookingMessage(null, booking, { revision: 1, quantity: 0 }, "A", extra);
  assert.equal(message.params.reason, "drunk");
  assert.deepEqual(removalExtra("w", 0, { consumption_id: "c1" }, {}, NOW), {});
  assert.deepEqual(removalExtra("w", 1, {}, {}, NOW), {});
});

test("an addition and an opening build their entries", () => {
  const added = additionExtra("w", 3, { acquisition_id: "a1" }, { source: "Shop" }, NOW);
  assert.equal(added.acquisition.source_type, "bought");
  assert.equal(added.acquisition.at, NOW);
  assert.equal(added.acquisition.source, "Shop");
  assert.deepEqual(additionExtra("w", -1, { acquisition_id: "a1" }, null, NOW), {});
  const opened = openingExtra("w", true, { opened_id: "o1", consumption_id: "c1" }, NOW);
  assert.equal(opened.opened.id, "o1");
  assert.equal(opened.consumption.count, 1);
  assert.equal(openingExtra("w", false, { opened_id: "o1" }, NOW).consumption, undefined);
});

test("the toast follows an edited consumption entry", () => {
  const message = {
    undoRevision: 3,
    consumption: { id: "c", reason: "drunk" },
    params: { reason: "drunk" },
  };
  assert.equal(followConsumption(message, "other", 4, { reason: "gifted" }), null);
  const next = followConsumption(message, "c", 4, { reason: "gifted", note: "n", rating: 5 });
  assert.equal(next.undoRevision, 4);
  assert.equal(next.params.reason, "gifted");
  assert.deepEqual(next.consumption, { id: "c", reason: "gifted", note: "n", rating: 5 });
  assert.equal(followConsumption({ ...message, undoRevision: undefined }, "c", 4, {}), null);
});

test("the toast follows an edited acquisition entry and an import's Undo", () => {
  const added = { undoRevision: 3, acquisition: { id: "a", count: 1 } };
  assert.deepEqual(followAcquisition(added, "a", 3, 4, { note: "x" }), {
    message: { undoRevision: 4, acquisition: { id: "a", count: 1, note: "x" } },
  });
  const imported = { key: "toast_imported", undoRevision: 3, acquisitionIds: ["a"] };
  assert.equal(isImportMessage(imported), true);
  assert.deepEqual(followAcquisition(imported, "a", 3, 4, {}), {
    message: { ...imported, undoRevision: 4 },
  });
  assert.deepEqual(followAcquisition(imported, "z", 3, 4, {}), { clear: true });
  const old = { ...imported, acquisitionIds: null };
  assert.deepEqual(followAcquisition(old, "a", 3, 4, {}), { clear: true });
  assert.equal(followAcquisition({ key: "toast_saved" }, "a", 3, 4, {}), null);
});

test("the toast follows an edited open record", () => {
  const message = { undoRevision: 3, opened: { id: "o" } };
  assert.deepEqual(followOpened(message, "o", 4), { undoRevision: 4, opened: { id: "o" } });
  assert.equal(followOpened(message, "x", 4), null);
});

test("the message text covers counts, bottles and errors", () => {
  const t = translator("en");
  assert.equal(
    messageText(t, { key: "toast_added", count: 2, params: { wine: "A", stock: 5 } }),
    t.count("toast_added", 2, { wine: "A", stock: 5 }),
  );
  assert.equal(
    messageText(t, { key: "toast_created", params: { wine: "A" }, bottles: 3 }),
    t("toast_created", { wine: "A", bottles: t.count("bottles", 3) }),
  );
  const error = new InventoryError("offline");
  const text = messageText(t, { error, params: {} });
  assert.ok(text.length > 0);
  assert.equal(
    messageText(t, { error, params: { wine: "A" } }),
    t("toast_error", { wine: "A", message: text }),
  );
});

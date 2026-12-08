// Reserved bottles (B.8.9): the editor's rules, the list's priority and the
// in-memory server's clamping, summary and pairing.

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import { canPair } from "../src/assist.js";
import { errorText, toInventoryError } from "../src/errors.js";
import { STRINGS, translator } from "../src/i18n.js";
import { filterWines } from "../src/logic.js";
import { priorityWineCount, scopeCounts } from "../src/main-view.js";
import {
  MAX_RESERVED_NOTE,
  clampReserved,
  parseReservation,
  rebaseReservation,
  reservationChanges,
  reservationForm,
  reservedOf,
  reservedSteps,
  showsReservedNote,
  stepReserved,
  unreservedBottles,
} from "../src/reservation.js";
import { InventoryStore } from "../src/store.js";

globalThis.document = Object.assign(new EventTarget(), { visibilityState: "visible" });

test("the stepper stays between 0 and the stock", () => {
  assert.equal(stepReserved(0, -1, 3), 0);
  assert.equal(stepReserved(0, 1, 3), 1);
  assert.equal(stepReserved(3, 1, 3), 3);
  assert.equal(stepReserved(5, -1, 3), 2, "a value above a fallen stock steps down from the stock");
  assert.equal(stepReserved(0, 1, 0), 0);
  assert.deepEqual(reservedSteps(0, 3), { down: false, up: true });
  assert.deepEqual(reservedSteps(2, 3), { down: true, up: true });
  assert.deepEqual(reservedSteps(3, 3), { down: true, up: false });
  assert.deepEqual(reservedSteps(0, 0), { down: false, up: false });
  assert.equal(clampReserved(7, 4), 4);
  assert.equal(clampReserved(-2, 4), 0);
  assert.equal(clampReserved(undefined, 4), 0);
});

test("reserved and unreserved bottles of a wine, also from an older server", () => {
  assert.equal(reservedOf({ quantity: 4 }), 0);
  assert.equal(reservedOf({ quantity: 4, reserved: 3 }), 3);
  assert.equal(unreservedBottles({ quantity: 4, reserved: 3 }), 1);
  assert.equal(unreservedBottles({ quantity: 2, reserved: 2 }), 0);
  assert.equal(unreservedBottles({ quantity: 2 }), 2);
});

test("the note shows from one reserved bottle on and is sent only then", () => {
  assert.equal(showsReservedNote(0), false);
  assert.equal(showsReservedNote(1), true);
  assert.deepEqual(parseReservation({ reserved: 0, reservedNote: "for Christmas" }, 3), {
    fields: { reserved: 0, reserved_note: null },
    errors: {},
  });
  assert.deepEqual(parseReservation({ reserved: 2, reservedNote: "  for Christmas " }, 3), {
    fields: { reserved: 2, reserved_note: "for Christmas" },
    errors: {},
  });
  assert.deepEqual(parseReservation({ reserved: 1, reservedNote: "   " }, 3).fields, {
    reserved: 1,
    reserved_note: null,
  });
});

test("a note longer than 160 characters or with a line break is refused", () => {
  const long = "x".repeat(MAX_RESERVED_NOTE + 1);
  assert.equal(parseReservation({ reserved: 1, reservedNote: long }, 3).errors.reservedNote, "error_reserved_note");
  assert.deepEqual(
    parseReservation({ reserved: 1, reservedNote: "x".repeat(MAX_RESERVED_NOTE) }, 3).errors,
    {},
  );
  assert.equal(
    parseReservation({ reserved: 1, reservedNote: "two\nlines" }, 3).errors.reservedNote,
    "error_reserved_note",
  );
  // Counted in characters, like the server: an emoji is one.
  assert.deepEqual(parseReservation({ reserved: 1, reservedNote: "🍷".repeat(160) }, 3).errors, {});
  assert.equal(parseReservation({ reserved: 4, reservedNote: "" }, 3).errors.reserved, "error_reserved_above");
});

test("both fields are sent together, and only when one changed", () => {
  const wine = { quantity: 3, reserved: 2, reserved_note: "for Christmas" };
  assert.deepEqual(reservationChanges(wine, { reserved: 2, reserved_note: "for Christmas" }), {});
  assert.deepEqual(reservationChanges(wine, { reserved: 1, reserved_note: "for Christmas" }), {
    reserved: 1,
    reserved_note: "for Christmas",
  });
  assert.deepEqual(reservationChanges(wine, { reserved: 0, reserved_note: null }), {
    reserved: 0,
    reserved_note: null,
  });
  assert.deepEqual(reservationChanges({ quantity: 3 }, { reserved: 0, reserved_note: null }), {});
  assert.deepEqual(reservationChanges(wine, { name: "x" }), {}, "no reservation in the fields");
});

test("after a conflict an untouched reservation follows the server, a changed one is kept", () => {
  const old = reservationForm({ reserved: 2, reserved_note: "for Christmas" });
  assert.deepEqual(old, { reserved: 2, reservedNote: "for Christmas" });
  const fresh = reservationForm({ reserved: 1, reserved_note: "for Christmas" });
  assert.deepEqual(rebaseReservation(old, { ...old }, fresh, 1), fresh);
  const changed = { reserved: 3, reservedNote: "gift" };
  assert.deepEqual(rebaseReservation(old, changed, fresh, 2), { reserved: 2, reservedNote: "gift" });
});

test("the priority chip and tile count only wines with an unreserved bottle", () => {
  const wines = [
    { id: "a", name: "A", quantity: 3, reserved: 3, status: "due_soon" },
    { id: "b", name: "B", quantity: 3, reserved: 1, status: "past_window" },
    { id: "c", name: "C", quantity: 2, status: "due_soon" },
    { id: "d", name: "D", quantity: 2, reserved: 2, status: "ready" },
  ];
  assert.deepEqual(
    filterWines(wines, { scope: "priority" }).map((wine) => wine.id),
    ["b", "c"],
  );
  assert.equal(priorityWineCount(wines), 2);
  assert.equal(scopeCounts(wines).priority, 2);
  // A fully reserved wine is still in stock and ready.
  assert.equal(scopeCounts(wines).ready, 1);
  assert.equal(scopeCounts(wines).all, 4);
});

test("What goes with …? needs an unreserved bottle", () => {
  const settings = { ai_entity: "ai_task.x" };
  assert.equal(canPair(settings, [{ quantity: 2, reserved: 2 }]), false);
  assert.equal(canPair(settings, [{ quantity: 2, reserved: 1 }]), true);
  assert.equal(canPair(settings, [{ quantity: 1 }]), true);
});

test("texts of the reservation exist in both languages", () => {
  for (const lang of ["en", "de"]) {
    for (const key of [
      "section_reserved",
      "reserved_count",
      "reserved_decrease",
      "reserved_increase",
      "reserved_note",
      "reserved_note_hint",
      "reserved_hint",
      "error_reserved_note",
      "error_reserved_above",
      "fieldname_reserved",
      "fieldname_reserved_note",
      "fieldname_user_id",
      "fieldname_year",
    ]) {
      assert.ok(STRINGS[lang][key], `${lang} ${key}`);
    }
  }
  assert.equal(translator("en")("reserved_label", { count: 2 }), "2 reserved");
  assert.equal(translator("de")("reserved_label", { count: 2 }), "2 reserviert");
  assert.equal(translator("de")("summary_reserved", { count: 1 }), "1 reserviert");
});

test("the server's error for too many reserved bottles names the stock", () => {
  const error = toInventoryError({
    code: "invalid_input",
    message: "More bottles reserved than in stock.",
    translation_key: "reserved_above_quantity",
    translation_placeholders: { quantity: 3 },
  });
  assert.equal(
    errorText(translator("en"), error),
    "The stock is 3. No more bottles can be reserved.",
  );
  assert.equal(
    errorText(translator("de"), error),
    "Der Bestand ist 3. Es können nicht mehr Flaschen reserviert werden.",
  );
  const field = toInventoryError({
    code: "invalid_input",
    message: "",
    translation_key: "text_too_long",
    translation_placeholders: { field: "reserved_note", max: 160 },
  });
  assert.equal(errorText(translator("de"), field), "Reservierungsnotiz: höchstens 160 Zeichen.");
});

// ---------------------------------------------------------------------------
// The in-memory server (B.8.9)

let server;
let store;
const settle = () => sleep(40);

beforeEach(async () => {
  server = new MockServer({
    wines: [
      { name: "Due", quantity: 4, drink_from: 2020, drink_until: 2026, value_cents: 1000 },
      { name: "Later", quantity: 2, drink_from: 2028, drink_until: 2034 },
    ],
    year: 2026,
  });
  const connection = new MockConnection(server, { id: "dev", is_admin: true }, { latency: 2 });
  store = new InventoryStore(() => {});
  store.setHass({ connection });
  store.attach();
  await settle();
});

afterEach(() => store.detach());

const wine = (name) => store.data.wines.find((item) => item.name === name);

test("save sets the reservation; the summary counts unreserved priority bottles", async () => {
  assert.equal(wine("Due").reserved, 0);
  assert.equal(wine("Due").reserved_note, null);
  assert.equal(store.data.summary.priority_bottles, 4);
  await store.save(store.data.revision, wine("Due").id, { reserved: 3, reserved_note: " for Christmas " }, "Due");
  await settle();
  assert.equal(wine("Due").reserved, 3);
  assert.equal(wine("Due").reserved_note, "for Christmas");
  assert.equal(store.data.summary.priority_bottles, 1);
  assert.equal(store.data.summary.reserved_bottles, 3);
  assert.equal(store.data.summary.bottles, 6, "bottles still count every bottle");
});

test("a reservation above the stock is refused with the stock as placeholder", async () => {
  await assert.rejects(
    store.save(store.data.revision, wine("Due").id, { reserved: 5, reserved_note: null }, "Due"),
    (error) =>
      error.key === "reserved_above_quantity" && error.placeholders.quantity === 4,
  );
});

test("a note without a reservation is stored as null", async () => {
  await store.save(store.data.revision, wine("Due").id, { reserved: 0, reserved_note: "x" }, "Due");
  await settle();
  assert.equal(wine("Due").reserved_note, null);
});

test("withdrawals and corrections lower the reservation to the stock; at 0 the note goes", async () => {
  await store.save(store.data.revision, wine("Due").id, { reserved: 3, reserved_note: "party" }, "Due");
  await settle();
  await store.adjust(wine("Due").id, -2, "Due");
  await settle();
  assert.equal(wine("Due").quantity, 2);
  assert.equal(wine("Due").reserved, 2);
  assert.equal(wine("Due").reserved_note, "party");
  await store.setQuantity(store.data.revision, wine("Due").id, 0, "Due");
  await settle();
  assert.equal(wine("Due").reserved, 0);
  assert.equal(wine("Due").reserved_note, null);
});

test("create and import take no reservation", async () => {
  await assert.rejects(
    store.create({ name: "New", quantity: 2, reserved: 1 }),
    (error) => error.key === "unknown_fields",
  );
  await store.create({ name: "New", quantity: 2 });
  await settle();
  assert.equal(wine("New").reserved, 0);
  assert.equal(wine("New").reserved_note, null);
});

test("pairing offers only wines with an unreserved bottle", async () => {
  await store.save(store.data.revision, wine("Due").id, { reserved: 4, reserved_note: null }, "Due");
  await settle();
  server.analyzeDelay = 2;
  const result = await store.pair({ dish: "pasta", ai_entity: "primary" });
  assert.deepEqual(
    result.suggestions.map((item) => item.wine_id),
    [wine("Later").id],
  );
});

test("an export in format 7 keeps the reservation; older formats get none", async () => {
  await store.save(store.data.revision, wine("Due").id, { reserved: 1, reserved_note: "gift" }, "Due");
  await settle();
  const { json } = await store.export();
  const document = JSON.parse(json);
  assert.equal(document.format_version, 7);
  assert.equal(document.wines.find((item) => item.name === "Due").reserved, 1);
  const old = { ...document, format_version: 4 };
  await store.restore(store.data.revision, { json: JSON.stringify(old) });
  await settle();
  assert.equal(wine("Due").reserved, 0);
});

test("undo of a withdrawal brings the reservation back (F-73)", async () => {
  await store.save(store.data.revision, wine("Due").id, { reserved: 4, reserved_note: "party" }, "Due");
  await settle();
  await store.adjust(wine("Due").id, -4, "Due");
  await settle();
  assert.equal(wine("Due").reserved, 0);
  assert.equal(wine("Due").reserved_note, null);
  await store.undo(store.message);
  await settle();
  assert.equal(wine("Due").quantity, 4);
  assert.equal(wine("Due").reserved, 4);
  assert.equal(wine("Due").reserved_note, "party");
});

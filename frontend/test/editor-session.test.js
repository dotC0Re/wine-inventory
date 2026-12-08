// The editor's session: what it takes over from the server after a conflict
// or after the user's own booking (spec B.4, review 0120 I-4).

import assert from "node:assert/strict";
import { test } from "node:test";
import { followOwnBooking, openSession, rebaseOnConflict } from "../src/editor-session.js";

const wine = (extra = {}) => ({
  id: 1,
  name: "Riesling",
  producer: "Mosel",
  vintage: 2020,
  vintage_kind: "known",
  bottle_size_ml: 750,
  wine_type: "white",
  value_cents: null,
  drink_from: null,
  drink_until: null,
  region: null,
  grape: null,
  note: null,
  location: null,
  tags: [],
  quantity: 3,
  reserved: 0,
  reserved_note: null,
  open_bottles: [],
  updated_at: "2026-12-01T10:00:00Z",
  ...extra,
});

const session = (base = wine(), revision = 5) => openSession(base, revision, "en");
const typing = (start, changes) => ({ ...start, form: { ...start.form, ...changes } });

test("conflict: typed fields are kept, untouched ones take the server's", () => {
  const typed = typing(session(), { name: "Riesling Spaetlese" });
  const server = wine({ note: "From the cellar", location: "Rack 2", updated_at: "x" });
  const next = rebaseOnConflict(typed, server, "en", 6);
  assert.equal(next.form.name, "Riesling Spaetlese");
  assert.equal(next.form.note, "From the cellar");
  assert.equal(next.form.location, "Rack 2");
  assert.equal(next.baseForm.note, "From the cellar");
  assert.deepEqual(next.base, { revision: 6, wine: server });
});

test("conflict: an untouched reservation follows, a changed one is clamped", () => {
  const start = session();
  const server = wine({ quantity: 2, reserved: 1, reserved_note: "Gift" });
  const untouched = rebaseOnConflict(start, server, "en", 6);
  assert.equal(untouched.form.reserved, 1);
  assert.equal(untouched.form.reservedNote, "Gift");
  const kept = rebaseOnConflict(typing(start, { reserved: 3, reservedNote: "Mine" }), server, "en", 6);
  assert.equal(kept.form.reserved, 2);
  assert.equal(kept.form.reservedNote, "Mine");
});

test("not_found: no wine means no session", () => {
  assert.equal(rebaseOnConflict(session(), undefined, "en", 6), null);
});

test("own booking: only stock fields changed is followed", () => {
  const typed = typing(session(), { note: "typed" });
  const server = wine({ quantity: 2, open_bottles: [{ id: "a" }], updated_at: "later" });
  const next = followOwnBooking(typed, server, "en", { kind: "opened", revision: 6 });
  assert.notEqual(next, null);
  assert.equal(next.form.note, "typed");
  assert.equal(next.base.revision, 6);
  assert.equal(next.base.wine, server);
});

test("own booking: master data changed elsewhere leaves the base alone", () => {
  const server = wine({ note: "someone else", quantity: 2 });
  assert.equal(followOwnBooking(session(), server, "en", { kind: "opened", revision: 6 }), null);
  const renamed = wine({ name: "Other" });
  assert.equal(followOwnBooking(session(), renamed, "en", { kind: "log", revision: 6 }), null);
});

test("own booking: key order of the wine does not matter", () => {
  const reordered = Object.fromEntries(Object.entries(wine({ quantity: 1 })).reverse());
  const next = followOwnBooking(session(), reordered, "en", { kind: "opened", revision: 6 });
  assert.notEqual(next, null);
  const same = Object.fromEntries(Object.entries(wine()).reverse());
  const kept = followOwnBooking(session(), same, "en", { kind: "log", revision: 6 });
  assert.equal(kept.base.revision, 6);
});

test("cancelled dialog: an unchanged wine only takes the revision", () => {
  const start = session();
  const typed = typing(start, { name: "typed" });
  const next = followOwnBooking(typed, wine(), "en", { kind: "log", revision: 6 });
  assert.equal(next.base.revision, 6);
  assert.equal(next.base.wine, start.base.wine);
  assert.equal(next.form, typed.form);
});

test("log change: a booked value is taken over quietly, typed input kept", () => {
  const typed = typing(session(), { note: "typed" });
  const server = wine({ value_cents: 1850, updated_at: "later" });
  const next = followOwnBooking(typed, server, "en", {
    kind: "log",
    bookedCents: 1850,
    revision: 6,
  });
  assert.equal(next.form.note, "typed");
  assert.equal(next.form.value, next.baseForm.value);
  assert.notEqual(next.baseForm.value, "");
  assert.equal(next.base.revision, 6);
  assert.equal(next.base.wine, server);
});

test("log change: another price or another change stays a conflict", () => {
  const server = wine({ value_cents: 1850 });
  const book = (other, bookedCents) =>
    followOwnBooking(session(), other, "en", { kind: "log", bookedCents, revision: 6 });
  assert.equal(book(server, 900), null);
  assert.equal(book(server, undefined), null);
  assert.equal(book(wine({ value_cents: 1850, note: "x" }), 1850), null);
});

test("log change: the reservation part is not rebased (as before)", () => {
  const start = session();
  const server = wine({ value_cents: 1850 });
  const next = followOwnBooking(start, server, "en", {
    kind: "log",
    bookedCents: 1850,
    revision: 6,
  });
  assert.equal(next.baseReservation, start.baseReservation);
});

test("a missing wine is left alone", () => {
  assert.equal(followOwnBooking(session(), undefined, "en", { kind: "opened", revision: 6 }), null);
});

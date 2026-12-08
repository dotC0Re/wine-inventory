// Opened bottles (spec B.8.12): whole local days, states, labels, the form,
// the open scope, and the store calls against the in-memory server.

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import { errorText, toInventoryError } from "../src/errors.js";
import { STRINGS, translator } from "../src/i18n.js";
import { filterWines } from "../src/logic.js";
import { activeScope, visibleScopes } from "../src/main-view.js";
import {
  daysOpen,
  differsOnlyInStock,
  emptyOpenedForm,
  fullHint,
  keepingDays,
  keepingHint,
  nextDayDelay,
  openedChanged,
  openedFromRecord,
  openedLabel,
  openedState,
  openedWines,
  parseOpenedForm,
  recordView,
  sortLongestOpen,
  wineOpenView,
} from "../src/opened.js";
import { InventoryStore } from "../src/store.js";

globalThis.document = Object.assign(new EventTarget(), { visibilityState: "visible" });

const en = translator("en");
const de = translator("de");

test("days are whole local calendar days, not 24-hour spans", () => {
  const opened = "2026-12-07T22:00:00Z"; // 23:00 in Berlin, 22:00 in UTC
  // 00:01 local time in Berlin on the 8th is 23:01 UTC on the 7th.
  const now = new Date("2026-12-07T23:01:00Z");
  assert.equal(daysOpen(opened, "Europe/Berlin", now), 1);
  assert.equal(daysOpen(opened, "UTC", now), 0);
  assert.equal(daysOpen(opened, "Europe/Berlin", new Date("2026-12-07T22:30:00Z")), 0);
  // Seven calendar days later, in a zone behind UTC.
  assert.equal(daysOpen("2026-12-01T12:00:00Z", "America/New_York", new Date("2026-12-08T03:00:00Z")), 6);
  // A time in the future (clock skew) is never negative.
  assert.equal(daysOpen("2026-12-09T12:00:00Z", "UTC", new Date("2026-12-08T12:00:00Z")), 0);
  assert.equal(daysOpen("", "UTC"), 0);
});

test("days over the change of daylight saving time still count calendar days", () => {
  // Europe/Berlin changed to winter time on 2026-10-25 (a 25-hour day).
  const opened = "2026-10-24T20:00:00Z"; // 22:00 on the 24th
  assert.equal(daysOpen(opened, "Europe/Berlin", new Date("2026-10-25T22:30:00Z")), 1);
  assert.equal(daysOpen(opened, "Europe/Berlin", new Date("2026-10-26T00:30:00Z")), 2);
});

test("the state follows the last day of keeping", () => {
  assert.equal(openedState(2, 5), "fresh");
  assert.equal(openedState(4, 5), "fresh");
  assert.equal(openedState(5, 5), "last_day");
  assert.equal(openedState(6, 5), "past");
  assert.equal(openedState(40, null), "fresh");
  assert.equal(openedState(0, 1), "fresh");
  assert.equal(openedState(1, 1), "last_day");
});

const record = (overrides = {}) => ({
  id: "o1",
  opened_at: "2026-12-03T12:00:00Z",
  preservation: "standard",
  note: null,
  keeps_min_days: 3,
  keeps_max_days: 5,
  ...overrides,
});
const NOW = new Date("2026-12-08T12:00:00Z");
const openWine = (id, records, overrides = {}) => ({
  id,
  name: id,
  wine_type: "red",
  quantity: 1,
  vintage: 2020,
  vintage_kind: "known",
  tags: [],
  open_bottles: records,
  ...overrides,
});

test("a wine takes the worst state and the oldest days of its records", () => {
  assert.equal(wineOpenView(openWine("a", []), "UTC", NOW), null);
  assert.equal(wineOpenView({ id: "x" }, "UTC", NOW), null);
  const view = wineOpenView(
    openWine("a", [record({ id: "o1" }), record({ id: "o2", opened_at: "2026-12-07T09:00:00Z" })]),
    "UTC",
    NOW,
  );
  assert.equal(view.count, 2);
  assert.equal(view.oldestDays, 5);
  assert.equal(view.state, "last_day");
  const past = recordView(record({ opened_at: "2026-12-01T12:00:00Z" }), "UTC", NOW);
  assert.equal(past.days, 7);
  assert.equal(past.state, "past");
});

test("labels in English and German, with the state word beyond the fresh days", () => {
  const view = (records) => wineOpenView(openWine("a", records), "UTC", NOW);
  const today = view([record({ opened_at: "2026-12-08T08:00:00Z" })]);
  assert.equal(openedLabel(en, today), "Opened today");
  assert.equal(openedLabel(de, today), "Heute geöffnet");
  const one = view([record({ opened_at: "2026-12-07T08:00:00Z" })]);
  assert.match(openedLabel(en, one), /1 day/);
  const fresh = view([record({ opened_at: "2026-12-06T08:00:00Z" })]);
  assert.match(openedLabel(en, fresh), /2 days/);
  const last = view([record()]);
  assert.match(openedLabel(en, last), /5 days/);
  assert.ok(openedLabel(en, last).length > openedLabel(en, fresh).length, "last day adds a word");
  const several = view([record({ id: "o1" }), record({ id: "o2", opened_at: "2026-12-07T09:00:00Z" })]);
  assert.match(openedLabel(en, several), /2 open/);
  assert.match(openedLabel(de, several), /2/);
});

test("the keeping hint uses the table, the gas wording and the record's own time", () => {
  assert.deepEqual(keepingDays("red", "standard"), { min: 3, max: 5 });
  assert.deepEqual(keepingDays("sparkling", "standard"), { min: 1, max: 3 });
  assert.deepEqual(keepingDays("white", "gas"), { min: null, max: 28 });
  assert.match(keepingHint(en, "red", "standard"), /3.5 days/);
  assert.match(keepingHint(en, "red", "gas"), /4 weeks/);
  assert.match(keepingHint(en, "red", "standard", record({ keeps_min_days: 2, keeps_max_days: 9 })), /2.9 days/);
  assert.match(fullHint(en, "red", "standard"), /Taste/);
  assert.ok(keepingHint(de, "red", "standard").length > 0);
});

test("the form: a new opening starts today with a withdrawal, a record starts as it is", () => {
  const form = emptyOpenedForm("2026-12-08");
  assert.deepEqual(form, { day: "2026-12-08", preservation: "standard", note: "", withdraw: true });
  const own = openedFromRecord(record({ note: "n", preservation: "gas" }), "UTC");
  assert.deepEqual(own, { day: "2026-12-03", preservation: "gas", note: "n", withdraw: false });
  assert.equal(openedChanged(own, { ...own }), false);
  assert.equal(openedChanged({ ...own, note: " n " }, own), false);
  assert.equal(openedChanged({ ...own, preservation: "standard" }, own), true);
  assert.equal(openedChanged({ ...own, day: "2026-12-04" }, own), true);
});

test("the form is parsed: today stays out, another day is sent, errors are named", () => {
  const options = { timeZone: "UTC", now: NOW };
  assert.deepEqual(parseOpenedForm(emptyOpenedForm("2026-12-08"), options), {
    fields: { preservation: "standard" },
    errors: {},
  });
  const earlier = parseOpenedForm({ ...emptyOpenedForm("2026-12-05"), note: " rest " }, options);
  assert.equal(earlier.fields.note, "rest");
  assert.ok(earlier.fields.opened_at.startsWith("2026-12-05"));
  assert.equal(parseOpenedForm(emptyOpenedForm("2026-12-09"), options).errors.day, "error_date");
  assert.equal(parseOpenedForm(emptyOpenedForm("1800-01-01"), options).errors.day, "error_date");
  assert.equal(
    parseOpenedForm({ ...emptyOpenedForm("2026-12-08"), note: "x".repeat(161) }, options).errors.note,
    "error_opened_note",
  );
  // A change that leaves the day alone does not send a time.
  const kept = parseOpenedForm(
    { ...emptyOpenedForm("2026-12-03"), preservation: "gas" },
    { ...options, unchangedDay: "2026-12-03" },
  );
  assert.deepEqual(kept.fields, { preservation: "gas" });
});

test("the clock looks again just after local midnight, at most an hour away", () => {
  const delay = nextDayDelay("UTC", new Date("2026-12-08T23:59:30Z"));
  assert.equal(delay, 31_000);
  assert.equal(nextDayDelay("UTC", new Date("2026-12-08T10:00:00Z")), 3_600_000);
  assert.equal(nextDayDelay("Europe/Berlin", new Date("2026-12-08T22:59:00Z")), 61_000);
});

test("the open scope lists wines with records, longest open first; stock 0 stays in All", () => {
  const wines = [
    openWine("young", [record({ opened_at: "2026-12-07T10:00:00Z" })]),
    openWine("old", [record({ opened_at: "2026-12-02T10:00:00Z" })], { quantity: 0 }),
    openWine("none", []),
    openWine("empty", [], { quantity: 0 }),
  ];
  assert.deepEqual(openedWines(wines).map((w) => w.id), ["young", "old"]);
  assert.deepEqual(sortLongestOpen(openedWines(wines)).map((w) => w.id), ["old", "young"]);
  const ids = (scope) => filterWines(wines, { scope }).map((w) => w.id);
  assert.deepEqual(ids("open").sort(), ["old", "young"]);
  assert.deepEqual(ids("all").sort(), ["none", "old", "young"], "stock 0 with a record stays in All");
});

test("the Open chip only exists while a record does", () => {
  const with_ = [openWine("a", [record()])];
  const without = [openWine("a", [])];
  assert.ok(visibleScopes(with_).includes("open"));
  assert.ok(!visibleScopes(without).includes("open"));
  assert.equal(activeScope(with_, "open"), "open");
  assert.equal(activeScope(without, "open"), "all");
  assert.equal(activeScope(without, "ready"), "ready");
});

test("texts for the new server errors exist in both languages", () => {
  for (const key of ["exc_in_opened", "exc_opened_not_found", "exc_tag_not_found", "fieldname_tags", "subject_opened"]) {
    assert.ok(STRINGS.en[key], `en ${key}`);
    assert.ok(STRINGS.de[key], `de ${key}`);
  }
  const error = toInventoryError({ code: "conflict", message: "", translation_key: "revision_conflict" });
  assert.ok(errorText(en, error).length > 0);
});

// ---------------------------------------------------------------------------
// The in-memory server and the store

let server;
let store;
const settle = () => sleep(40);
const find = (name) => store.data.wines.find((item) => item.name === name);

beforeEach(async () => {
  server = new MockServer({
    wines: [
      { name: "Alpha", quantity: 3, tags: ["Alltag", "Gäste"] },
      { name: "Beta", quantity: 0, tags: ["alltag"] },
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

test("opening takes one bottle out and shows a toast with Undo that removes the record", async () => {
  const alpha = find("Alpha");
  await store.open(alpha.id, "Alpha", { preservation: "gas", note: "half" });
  await settle();
  assert.equal(find("Alpha").quantity, 2);
  assert.equal(find("Alpha").open_bottles.length, 1);
  assert.equal(find("Alpha").open_bottles[0].preservation, "gas");
  assert.equal(store.data.summary.open_bottles, 1);
  assert.equal(store.message.key, "toast_opened");
  assert.ok(store.message.undoRevision !== undefined);
  await store.undo(store.message);
  await settle();
  assert.equal(find("Alpha").quantity, 3);
  assert.equal(find("Alpha").open_bottles.length, 0);
});

test("marking as open leaves the stock alone, and works at stock 0", async () => {
  await store.open(find("Alpha").id, "Alpha", { withdraw: false });
  await store.open(find("Beta").id, "Beta", { withdraw: false });
  await settle();
  assert.equal(find("Alpha").quantity, 3);
  assert.equal(find("Beta").quantity, 0);
  assert.equal(find("Beta").open_bottles.length, 1);
  assert.equal(store.message.key, "toast_marked_open");
  assert.equal(store.data.summary.open_bottles, 2);
});

test("changing a record keeps the toast's Undo, finishing it ends the Undo", async () => {
  const alpha = find("Alpha");
  await store.open(alpha.id, "Alpha");
  await settle();
  const id = find("Alpha").open_bottles[0].id;
  await store.updateOpened(store.data.revision, id, { preservation: "gas" });
  await settle();
  assert.equal(find("Alpha").open_bottles[0].preservation, "gas");
  assert.equal(store.message.undoRevision, store.data.revision, "the Undo moved along");
  await store.finishOpened(store.data.revision, id, "Alpha");
  await settle();
  assert.equal(find("Alpha").open_bottles.length, 0);
  assert.equal(find("Alpha").quantity, 2, "finishing books nothing");
  assert.equal(store.message.key, "toast_finished");
  assert.equal(store.message.undoRevision, undefined);
});

test("a stale revision is a conflict and the inventory is reloaded", async () => {
  await store.open(find("Alpha").id, "Alpha");
  await settle();
  const id = find("Alpha").open_bottles[0].id;
  const stale = store.data.revision - 1;
  await assert.rejects(store.updateOpened(stale, id, { preservation: "gas" }), (error) => {
    assert.equal(error.code, "conflict");
    return true;
  });
  await settle();
  assert.equal(find("Alpha").open_bottles[0].preservation, "standard");
});

test("renaming a tag merges with an existing one on every wine", async () => {
  await store.renameTag(store.data.revision, "Alltag", "Gäste");
  await settle();
  assert.deepEqual(find("Alpha").tags, ["Gäste"]);
  assert.deepEqual(find("Beta").tags, ["Gäste"]);
  assert.equal(store.message.key, "toast_tag_renamed");
});

test("deleting a tag leaves the wines, and a tag that is gone is refused", async () => {
  await store.deleteTag(store.data.revision, "Gäste");
  await settle();
  assert.deepEqual(find("Alpha").tags, ["Alltag"]);
  assert.equal(store.data.wines.length, 2);
  await assert.rejects(store.deleteTag(store.data.revision, "Gäste"));
});

test("deleting a wine removes its open records from the summary", async () => {
  await store.open(find("Beta").id, "Beta", { withdraw: false });
  await settle();
  assert.equal(store.data.summary.open_bottles, 1);
  await store.delete(store.data.revision, find("Beta").id, "Beta");
  await settle();
  assert.equal(store.data.summary.open_bottles, 0);
});

test("an empty date of an edited open bottle is an error, a new record takes today", () => {
  const now = new Date("2026-05-10T10:00:00Z");
  const timeZone = "Europe/Berlin";
  const form = { day: "", preservation: "standard", note: "" };
  const edit = parseOpenedForm(form, { timeZone, unchangedDay: "2026-05-01", now });
  assert.equal(edit.errors.day, "error_date");
  assert.equal(edit.fields.opened_at, undefined);
  assert.deepEqual(parseOpenedForm(form, { timeZone, now }).errors, {});
});

test("differsOnlyInStock allows stock fields and nothing else", () => {
  const base = { id: "a", name: "A", note: "x", quantity: 3, reserved: 0, reserved_note: null, open_bottles: [], updated_at: "1" };
  assert.equal(differsOnlyInStock(base, { ...base, quantity: 2, open_bottles: [{ id: "o" }], updated_at: "2" }), true);
  assert.equal(differsOnlyInStock(base, { ...base }), true);
  assert.equal(differsOnlyInStock(base, { ...base, note: "y" }), false);
  assert.equal(differsOnlyInStock(base, { ...base, quantity: 2, name: "B" }), false);
});

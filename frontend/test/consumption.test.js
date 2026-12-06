import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import {
  DEFAULT_REASON,
  REASONS,
  formatEntryDate,
  parseNote,
  reasonTotals,
  sortEntries,
  summaryText,
} from "../src/consumption.js";
import { errorText, toInventoryError } from "../src/errors.js";
import { STRINGS, translator } from "../src/i18n.js";
import { InventoryStore } from "../src/store.js";

globalThis.document = Object.assign(new EventTarget(), { visibilityState: "visible" });

const entry = (at, count, reason, note = null) => ({ id: at, wine_id: "w", at, count, reason, note });

test("the default reason is drunk and the three reasons are in order", () => {
  assert.equal(DEFAULT_REASON, "drunk");
  assert.deepEqual(REASONS, ["drunk", "gifted", "other"]);
});

test("summary counts bottles per reason, in fixed order", () => {
  const entries = [
    entry("2026-01-01T10:00:00Z", 2, "drunk"),
    entry("2026-02-01T10:00:00Z", 1, "gifted"),
    entry("2026-03-01T10:00:00Z", 1, "drunk"),
  ];
  assert.deepEqual(reasonTotals(entries), [
    ["drunk", 3],
    ["gifted", 1],
  ]);
  assert.equal(summaryText(translator("en"), entries), "3 drunk · 1 gifted");
  assert.equal(summaryText(translator("de"), entries), "3 getrunken · 1 verschenkt");
  assert.equal(summaryText(translator("en"), [entry("a", 4, "other")]), "4 other");
  assert.equal(summaryText(translator("en"), []), "");
});

test("entries are sorted newest first, ties by later position first", () => {
  const sorted = sortEntries([
    entry("2026-01-01T10:00:00Z", 1, "drunk"),
    entry("2026-03-01T10:00:00Z", 1, "drunk"),
    entry("2026-03-01T10:00:00Z", 2, "gifted"),
    entry("2026-02-01T10:00:00Z", 1, "other"),
  ]);
  assert.deepEqual(
    sorted.map((item) => [item.at.slice(0, 7), item.count]),
    [
      ["2026-03", 2],
      ["2026-03", 1],
      ["2026-02", 1],
      ["2026-01", 1],
    ],
  );
});

test("note: trimmed, empty is null, one line, at most 160 characters", () => {
  assert.deepEqual(parseNote("  for Anna "), { note: "for Anna" });
  assert.deepEqual(parseNote("   "), { note: null });
  assert.deepEqual(parseNote(undefined), { note: null });
  assert.deepEqual(parseNote("a".repeat(160)), { note: "a".repeat(160) });
  assert.deepEqual(parseNote("a".repeat(161)), { error: "error_note" });
  assert.deepEqual(parseNote("two\nlines"), { error: "error_note" });
  assert.deepEqual(parseNote("tab\there"), { error: "error_note" });
});

test("dates are shown in the local format of the language", () => {
  assert.match(formatEntryDate("2026-12-06T12:00:00Z", "de-DE"), /^0[5-7]\.12\.2026$/);
  assert.equal(formatEntryDate("nonsense", "en-GB"), "");
});

test("every new text exists in both languages, and the new server errors are translated", () => {
  const keys = [
    ...REASONS.map((reason) => `reason_${reason}`),
    ...REASONS.map((reason) => `consumption_summary_${reason}`),
    "reason_title",
    "reason_delete_entry",
    "consumption_title",
    "toast_reason",
    "error_note",
    "delete_text_log",
    "exc_consumption_not_found",
    "exc_reason_needs_withdrawal",
  ];
  for (const lang of ["de", "en"]) {
    for (const key of keys) assert.ok(STRINGS[lang][key], `${lang} ${key}`);
    const t = translator(lang);
    for (const key of ["consumption_not_found", "reason_needs_withdrawal"]) {
      const error = toInventoryError({ code: "not_found", message: "x", translation_key: key });
      assert.equal(errorText(t, error), STRINGS[lang][`exc_${key}`]);
    }
  }
  assert.equal(STRINGS.en.reason_drunk, "Drunk");
  assert.equal(STRINGS.de.reason_other, "Anderweitig");
});

test("the removal toast names the reason", () => {
  for (const lang of ["de", "en"]) {
    const t = translator(lang);
    const text = t.count("toast_removed", 1, { wine: "Test", stock: 5, reason: t("reason_drunk") });
    assert.ok(text.includes(`(${t("reason_drunk")})`), text);
  }
});

// ---------------------------------------------------------------------------
// The store against the in-memory server

let server;
let store;
const settle = () => sleep(40);
const sent = (command) =>
  server.log.filter((message) => message.type === `wine_inventory/${command}`);

beforeEach(async () => {
  server = new MockServer({ wines: [{ name: "Test", quantity: 6 }], year: 2026 });
  const connection = new MockConnection(server, { id: "me", is_admin: true }, { latency: 2 });
  store = new InventoryStore(() => {});
  store.setHass({ connection });
  store.attach();
  await settle();
});

afterEach(() => store.detach());

test("a plain withdrawal sends no reason and the toast offers the reason", async () => {
  const id = store.data.wines[0].id;
  await store.adjust(id, -1, "Test");
  const { type, wine_id: wineId, delta, ...rest } = sent("adjust")[0];
  assert.deepEqual({ type, wineId, delta, rest }, {
    type: "wine_inventory/adjust",
    wineId: id,
    delta: -1,
    rest: {},
  });
  assert.equal(store.message.params.reason, "drunk");
  assert.equal(store.message.consumption.reason, "drunk");
  assert.equal(store.message.wineId, id);
});

test("a withdrawal with reason and note sends both; an addition sends neither", async () => {
  const id = store.data.wines[0].id;
  await store.adjust(id, -2, "Test", { reason: "gifted", note: "for Anna" });
  const message = sent("adjust")[0];
  assert.equal(message.reason, "gifted");
  assert.equal(message.note, "for Anna");
  assert.equal(store.message.params.reason, "gifted");
  await store.adjust(id, 1, "Test", { reason: "gifted", note: null });
  assert.equal("reason" in sent("adjust")[1], false);
  assert.equal(store.message.consumption, undefined);
});

test("the log loads newest first and a reason change keeps the undo", async () => {
  const id = store.data.wines[0].id;
  await store.adjust(id, -1, "Test");
  await sleep(5);
  await store.adjust(id, -2, "Test", { reason: "other" });
  const log = await store.loadConsumption(id);
  assert.deepEqual(log.entries.map((item) => item.count), [2, 1]);
  assert.equal(log.revision, store.data.revision);

  const { id: entryId } = store.message.consumption;
  await store.updateConsumption(store.data.revision, entryId, "gifted", "for Anna");
  assert.equal(store.message.params.reason, "gifted");
  assert.equal(store.message.undoRevision, store.data.revision);
  assert.equal((await store.loadConsumption(id)).entries[0].note, "for Anna");

  await store.undo(store.message);
  assert.equal(store.data.wines[0].quantity, 5);
  assert.equal((await store.loadConsumption(id)).entries.length, 1);
});

test("deleting an entry keeps the stock and ends the undo", async () => {
  const id = store.data.wines[0].id;
  await store.adjust(id, -1, "Test");
  const { id: entryId } = store.message.consumption;
  await store.deleteConsumption(store.data.revision, entryId);
  assert.equal(store.data.wines[0].quantity, 5);
  assert.equal(store.message, null);
  assert.equal((await store.loadConsumption(id)).entries.length, 0);
});

test("a stale revision is a conflict, a missing entry is consumption_not_found", async () => {
  const id = store.data.wines[0].id;
  await store.adjust(id, -1, "Test");
  const { id: entryId } = store.message.consumption;
  await assert.rejects(
    store.updateConsumption(store.data.revision - 1, entryId, "gifted", null),
    (error) => error.code === "conflict",
  );
  await assert.rejects(
    store.updateConsumption(store.data.revision, "missing", "gifted", null),
    (error) => error.code === "not_found" && error.key === "consumption_not_found",
  );
});

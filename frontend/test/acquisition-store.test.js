// The store and the stand-in server for the acquisition log (spec B.8.10).

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import { parseOrigin, emptyOrigin } from "../src/acquisition.js";
import { toInventoryError } from "../src/errors.js";
import { historyFilters } from "../src/history.js";
import { InventoryStore } from "../src/store.js";
import { startClock, stopClock, wait } from "./clock.js";

globalThis.document = Object.assign(new EventTarget(), { visibilityState: "visible" });

let server;
let store;

const settle = () => wait(40);
const ZONE = "Europe/Berlin";
const origin = (fields = {}, now = new Date()) =>
  parseOrigin({ ...emptyOrigin(), ...fields }, { timeZone: ZONE, now }).origin;
const wine = (name = "Test") => store.data.wines.find((item) => item.name === name);

beforeEach(async () => {
  startClock();
  server = new MockServer({
    wines: [
      { name: "Test", quantity: 6 },
      { name: "Priced", quantity: 2, value_cents: 4500 },
    ],
    year: 2026,
  });
  const connection = new MockConnection(server, { id: "me", is_admin: true }, { latency: 2 });
  store = new InventoryStore(() => {});
  store.setHass({ connection });
  store.attach();
  await settle();
});

afterEach(() => {
  store.detach();
  stopClock();
});

test("an addition without origin books bought without source, price or note", async () => {
  const sent = server.log.length;
  await store.adjust(wine().id, 2, "Test");
  const payload = server.log.at(sent);
  assert.deepEqual(Object.keys(payload).sort(), ["delta", "type", "wine_id"]);
  assert.equal(server.acquisitions.length, 1);
  assert.deepEqual(
    { ...server.acquisitions[0], id: undefined, at: undefined, wine_id: undefined },
    {
      id: undefined,
      wine_id: undefined,
      at: undefined,
      count: 2,
      source_type: "bought",
      source: null,
      price_cents: null,
      note: null,
      stock_neutral: false,
      user_id: "me",
    },
  );
  // The toast offers the origin of exactly that entry.
  assert.equal(store.message.key, "toast_added");
  assert.equal(store.message.acquisition.id, server.acquisitions[0].id);
  assert.equal(store.message.acquisition.count, 2);
  assert.equal(store.message.wineId, wine().id);
});

test("an addition with origin sends the fields of the contract", async () => {
  const sent = server.log.length;
  await store.adjust(wine().id, 1, "Test", {
    origin: origin({ source: "Weingut Beispiel", price: "11,90", note: "order 3" }),
  });
  const payload = server.log.at(sent);
  assert.equal(payload.source_type, "bought");
  assert.equal(payload.source, "Weingut Beispiel");
  assert.equal(payload.price_cents, 1190);
  assert.equal(payload.origin_note, "order 3");
  assert.equal(payload.note, undefined);
  assert.equal(server.acquisitions[0].note, "order 3");
  // The wine had no reference value: it takes the price (B.8.10).
  assert.equal(wine().value_cents, 1190);
});

test("an existing reference value is never changed by an entry", async () => {
  await store.adjust(wine("Priced").id, 1, "Priced", { origin: origin({ price: "38,50" }) });
  assert.equal(wine("Priced").value_cents, 4500);
  const [entry] = server.acquisitions;
  assert.equal(entry.price_cents, 3850);
});

test("a withdrawal with an origin is refused; a gift with a price too", async () => {
  assert.throws(
    () =>
      server.handle(
        { type: "wine_inventory/adjust", wine_id: wine().id, delta: -1, source_type: "gift" },
        { id: "me" },
      ),
    { translation_key: "origin_needs_addition" },
  );
  await assert.rejects(
    store._send("adjust", { wine_id: wine().id, delta: 1, source_type: "gift", price_cents: 100 }),
    (error) => toInventoryError(error).key === "price_needs_purchase",
  );
});

test("undo of an addition removes its entry; changing the entry keeps the undo", async () => {
  const id = wine().id;
  await store.adjust(id, 3, "Test", { origin: origin({ source: "Shop" }) });
  const entryId = store.message.acquisition.id;
  const first = store.message.undoRevision;
  await store.updateAcquisition(
    store.data.revision,
    entryId,
    origin({ type: "gift", source: "Anna", note: "birthday" }),
  );
  await settle();
  // The toast follows along and its undo moved to the new revision.
  assert.ok(store.message.undoRevision > first);
  assert.equal(store.message.acquisition.source_type, "gift");
  assert.equal(store.message.acquisition.source, "Anna");
  await store.undo(store.message);
  assert.equal(wine().quantity, 6);
  assert.equal(server.acquisitions.length, 0);
});

test("deleting the entry ends the undo and the toast; the stock stays", async () => {
  await store.adjust(wine().id, 3, "Test");
  const entryId = store.message.acquisition.id;
  await store.deleteAcquisition(store.data.revision, entryId);
  assert.equal(store.message, null);
  assert.equal(wine().quantity, 9);
  assert.equal(server.acquisitions.length, 0);
});

test("recording an origin afterwards leaves the stock and is capped at the stock", async () => {
  const id = wine().id;
  await store.addAcquisition(store.data.revision, id, 4, origin({ type: "gift", source: "Anna" }), "Test");
  assert.equal(wine().quantity, 6);
  assert.equal(server.acquisitions[0].stock_neutral, true);
  assert.equal(store.message.key, "toast_origin_recorded");
  await assert.rejects(
    store.addAcquisition(store.data.revision, id, 7, origin(), "Test"),
    (error) => error.key === "acquisition_above_stock" && error.placeholders.quantity === 6,
  );
});

test("the log of a wine and the sources come newest first, per type", async () => {
  const id = wine().id;
  await store.adjust(id, 1, "Test", { origin: origin({ source: "Old shop", day: "2026-01-10" }) });
  await store.adjust(id, 1, "Test", { origin: origin({ source: "New shop", day: "2026-06-10" }) });
  await store.adjust(id, 1, "Test", { origin: origin({ type: "gift", source: "Anna", day: "2026-03-01" }) });
  const log = await store.loadAcquisitions(id);
  assert.deepEqual(
    log.entries.map((entry) => entry.source),
    ["New shop", "Anna", "Old shop"],
  );
  const sources = await store.loadSources();
  assert.deepEqual(sources, { bought: ["New shop", "Old shop"], gift: ["Anna"], other: [] });
  // The same revision is not asked twice.
  const sent = server.log.length;
  await store.loadSources();
  assert.equal(server.log.length, sent);
});

test("create books the origin of the first bottles", async () => {
  const sent = server.log.length;
  const result = await store.create(
    { name: "New", quantity: 3 },
    { origin: origin({ source: "Shop", price: "9" }) },
  );
  assert.equal(server.log.at(sent).origin.price_cents, 900);
  assert.equal(server.acquisitions.length, 1);
  assert.equal(result.acquisition_id, server.acquisitions[0].id);
  assert.equal(server.acquisitions[0].count, 3);
  // Without an origin the object is not sent at all.
  const sentNext = server.log.length;
  await store.create({ name: "Plain", quantity: 1 });
  assert.equal(server.log.at(sentNext).origin, undefined);
});

test("an import writes an entry per item and its undo removes them all", async () => {
  const items = [
    { wine: { name: "Fresh", quantity: 6, value_cents: 1190 }, origin: { source_type: "bought", source: "Shop", price_cents: 1190 } },
    { wine_id: wine().id, add: 2, origin: { source_type: "bought", source: "Shop", price_cents: 700 } },
  ];
  await store.importItems(items, 8);
  assert.equal(server.acquisitions.length, 2);
  assert.deepEqual(server.acquisitions.map((entry) => entry.count).sort(), [2, 6]);
  assert.equal(wine().value_cents, 700);
  await store.undo(store.message);
  assert.equal(server.acquisitions.length, 0);
});

test("the history of additions: totals, chips, months, search by source and paging", async () => {
  const id = wine().id;
  await store.adjust(id, 6, "Test", { origin: origin({ source: "Weingut Beispiel", price: "11,90" }) });
  await store.adjust(id, 1, "Test", { origin: origin({ type: "gift", source: "Anna", note: "birthday" }) });
  await store.adjust(id, 2, "Test", { origin: origin({ source: "Somewhere" }) });
  const all = await store.history(historyFilters({ direction: "in" }));
  assert.equal(all.entries.length, 3);
  assert.deepEqual(all.totals, {
    bottles: 9,
    price_cents: 6 * 1190,
    unpriced: 2,
    by_type: { bought: 8, gift: 1, other: 0 },
  });
  assert.equal(all.months.length, 1);
  assert.deepEqual(all.months[0].by_type, { bought: 8, gift: 1, other: 0 });
  assert.equal(all.entries[0].wine.name, "Test");
  // The chips keep their numbers while one type is chosen.
  const gifts = await store.history(historyFilters({ direction: "in", sourceType: "gift" }));
  assert.equal(gifts.entries.length, 1);
  assert.equal(gifts.totals.bottles, 1);
  assert.deepEqual(gifts.totals.by_type, { bought: 8, gift: 1, other: 0 });
  const anna = await store.history(historyFilters({ direction: "in", query: "anna" }));
  assert.equal(anna.entries.length, 1);
  const page = await store.history(historyFilters({ direction: "in" }), { limit: 2 });
  assert.equal(page.entries.length, 2);
  const rest = await store.history(historyFilters({ direction: "in" }), { before: page.next });
  assert.equal(rest.entries.length, 1);
  assert.equal(rest.next, null);
  // Withdrawals are unchanged and have no source filter.
  const out = await store.history(historyFilters({}));
  assert.equal(out.entries.length, 0);
  await assert.rejects(store.history({ direction: "in", reason: "drunk" }), {
    code: "invalid_input",
  });
  await assert.rejects(store.history({ direction: "in", before: "nope" }), {
    code: "not_found",
  });
});

test("the review has its additions: tiles, spent, average, shops and givers", async () => {
  const id = wine().id;
  await store.adjust(id, 6, "Test", { origin: origin({ source: "Weingut Beispiel", price: "11,90" }) });
  await store.adjust(id, 3, "Test", { origin: origin({ source: "Vinum", price: "9,50" }) });
  await store.adjust(id, 2, "Test", { origin: origin({ type: "gift", source: "Familie Becker" }) });
  await store.adjust(id, 1, "Test", { origin: origin({ type: "gift", source: "Anna" }) });
  const stats = await store.historyStats({});
  assert.equal(stats.additions.totals.bottles, 12);
  assert.deepEqual(stats.additions.totals.by_type, { bought: 9, gift: 3, other: 0 });
  assert.equal(stats.additions.totals.price_cents, 6 * 1190 + 3 * 950);
  assert.deepEqual(stats.additions.top_shops, [
    { name: "Weingut Beispiel", bottles: 6 },
    { name: "Vinum", bottles: 3 },
  ]);
  assert.deepEqual(stats.additions.givers, [
    { name: "Familie Becker", bottles: 2 },
    { name: "Anna", bottles: 1 },
  ]);
  assert.equal(stats.additions.average_price_cents, Math.round((6 * 1190 + 3 * 950) / 9));
  const none = await store.historyStats({ start: "1999-01-01", end: "1999-12-31" });
  assert.equal(none.additions.totals.bottles, 0);
  assert.equal(none.additions.average_price_cents, null);
});

test("the additions as CSV, with the columns of the contract", async () => {
  await store.adjust(wine().id, 6, "Test", { origin: origin({ source: "Shop; Ltd", price: "11,90" }) });
  const { filename, csv } = await store.historyCsv(historyFilters({ direction: "in" }), "en");
  assert.match(filename, /^wine-additions-\d{4}-\d{2}-\d{2}\.csv$/);
  const [header, row] = csv.replace("﻿", "").trim().split("\r\n");
  assert.equal(header.split(",").length, 14);
  assert.match(row, /,6,Bought,Shop; Ltd,11\.90,/);
  const german = await store.historyCsv(historyFilters({ direction: "in" }), "de");
  assert.match(german.csv, /Zugang|Datum;Wein/);
  assert.match(german.csv, /;6;Gekauft;/);
});

test("export format 7 carries the log; restore accepts 7 and the older formats", async () => {
  await store.adjust(wine().id, 2, "Test", { origin: origin({ source: "Shop" }) });
  const { json } = await store.export();
  const document = JSON.parse(json);
  assert.equal(document.format_version, 7);
  assert.equal(document.acquisitions.length, 1);
  await store.adjust(wine().id, 1, "Test");
  await store.restore(store.data.revision, { json });
  await settle();
  assert.equal(server.acquisitions.length, 1);
  // An older format gets an empty log.
  const { acquisitions: _log, opened: _opened, ...rest } = document;
  const old = { ...rest, format_version: 5, wines: document.wines.map(({ tags: _tags, ...wine }) => wine) };
  await store.restore(store.data.revision, { json: JSON.stringify(old) });
  await settle();
  assert.equal(server.acquisitions.length, 0);
  await assert.rejects(
    store.restore(store.data.revision, {
      json: JSON.stringify({ ...document, acquisitions: [{ ...document.acquisitions[0], wine_id: "x" }] }),
    }),
    (error) => error.key === "acquisition_wine_unknown",
  );
});

test("a wine with additions only is archived on delete and keeps them", async () => {
  await store.adjust(wine().id, 1, "Test");
  await store.setQuantity(store.data.revision, wine().id, 0, "Test");
  const result = await store.delete(store.data.revision, wine().id, "Test");
  assert.equal(result.archived, true);
  assert.equal(server.archive.length, 1);
  const log = await store.loadAcquisitions(server.archive[0].id);
  assert.equal(log.entries.length, 1);
});

test("the AI result names shop and order date; a photo gives none", async () => {
  const text = await store.analyze({ text: "order", ai_entity: "primary" });
  assert.equal(text.items[0].shop, "Weingut Beispiel");
  assert.match(text.items[0].order_date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(text.items[2].shop, null);
  const photo = await store.analyze({
    images: [{ mime_type: "image/png", data: "AAAA" }],
    ai_entity: "primary",
  });
  assert.equal(photo.items[0].shop, null);
  assert.equal(photo.items[0].order_date, null);
});

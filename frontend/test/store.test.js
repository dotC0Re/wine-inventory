// The store against the in-memory server of the dev harness.

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import { changedFields, emptyForm, formFromWine, parseForm } from "../src/wine-form.js";
import { InventoryStore } from "../src/store.js";
import { startClock, stopClock, wait } from "./clock.js";

// The store only listens for visibility changes.
globalThis.document = Object.assign(new EventTarget(), { visibilityState: "visible" });

// The stand-in server answers on the virtual clock.
beforeEach(startClock);
afterEach(stopClock);

let server;
let connection;
let store;

const settle = () => wait(40);
const commands = (from) => server.log.slice(from).map((message) => message.type.split("/")[1]);

beforeEach(async () => {
  server = new MockServer({ wines: [{ name: "Test", quantity: 6 }], year: 2026 });
  connection = new MockConnection(server, { id: "me", is_admin: true }, { latency: 2 });
  store = new InventoryStore(() => {});
  store.setHass({ connection });
  store.attach();
  await settle();
});

afterEach(() => store.detach());

test("subscribes before the first list, then loads the AI settings and the climate", () => {
  assert.deepEqual(commands(0), ["subscribe", "list", "settings", "climate"]);
  assert.equal(store.settings.ai_entity, "ai_task.local_ai");
  assert.ok(store.writable);
  assert.equal(store.data.wines[0].quantity, 6);
});

test("reloads after a change made elsewhere", async () => {
  server.otherDevice((wine) => (wine.quantity = 2));
  await settle();
  assert.equal(store.data.wines[0].quantity, 2);
});

test("two quick removals both count and offer undo for the later one", async () => {
  const id = store.data.wines[0].id;
  const both = Promise.all([store.adjust(id, -1, "Test"), store.adjust(id, -1, "Test")]);
  assert.equal(store.pendingRemovals(id), 2);
  const [, second] = await both;
  assert.equal(store.data.wines[0].quantity, 4);
  assert.equal(store.pendingRemovals(id), 0);
  assert.equal(store.message.undoRevision, second.revision);
  await store.undo(store.message);
  assert.equal(store.data.wines[0].quantity, 5);
});

test("a rejected change has reloaded the list before it throws", async () => {
  const { revision, wines } = store.data;
  server.revision += 1;
  await assert.rejects(store.setQuantity(revision, wines[0].id, 1, "Test"), { code: "conflict" });
  assert.equal(store.data.revision, server.revision);
});

test("nothing is sent or queued while the connection is down", async () => {
  const id = store.data.wines[0].id;
  connection.disconnect();
  assert.ok(!store.writable);
  const from = server.log.length;
  await assert.rejects(store.adjust(id, 1, "Test"), { code: "offline" });
  assert.equal(server.log.length, from);
  connection.reconnect();
  assert.ok(!store.writable, "still outdated until the list is back");
  await settle();
  assert.deepEqual(commands(from), ["subscribe", "list", "settings", "climate"]);
  assert.ok(store.writable);
  assert.equal(connection.subscriptionCount, 1);
});

test("losing the connection during a change is reported as such", async () => {
  const change = store.adjust(store.data.wines[0].id, 1, "Test");
  connection.disconnect();
  await assert.rejects(change, { code: "connection_lost" });
});

test("not_found from a load means the integration is not loaded", async () => {
  server.failNext = "not_found";
  await store.refresh();
  assert.equal(store.loadError.code, "not_loaded");
});

test("not_found from a booking is about the wine", async () => {
  await assert.rejects(store.adjust("gone", 1, "Test"), { code: "not_found" });
});

test("detaching ends the subscription, attaching starts one again", async () => {
  store.detach();
  await settle();
  assert.equal(connection.subscriptionCount, 0);
  store.attach();
  await settle();
  assert.equal(connection.subscriptionCount, 1);
  assert.ok(store.writable);
});

test("detaching while subscribing leaves no subscription behind", async () => {
  store.detach();
  await settle();
  store.attach();
  store.detach();
  await settle();
  assert.equal(connection.subscriptionCount, 0);
});

test("a refresh requested during a load causes one more load", async () => {
  const from = server.log.length;
  await Promise.all([store.refresh(), store.refresh(), store.refresh()]);
  assert.deepEqual(commands(from), ["list", "list"]);
});

test("without the settings command there is no AI capture", async () => {
  server.failNext = "unknown_command";
  await store.loadSettings();
  assert.equal(store.settings, null);
});

test("analyze changes nothing and returns suggestions with matches", async () => {
  server.analyzeDelay = 2;
  server.suggest = () => ({
    items: [{ wine: { name: "Test", producer: null, vintage: null, bottle_size_ml: 750 }, quantity: 2, dropped: [] }],
    skipped: 0,
  });
  const revision = store.data.revision;
  const result = await store.analyze({ text: "2 x Test", ai_entity: "primary" });
  assert.equal(result.entity_id, "ai_task.local_ai");
  assert.equal(result.items[0].match_wine_id, store.data.wines[0].id);
  assert.equal(server.revision, revision);
});

test("a photo analysis names the candidates, a text analysis none (B.8.14)", async () => {
  server = new MockServer({
    wines: [
      { name: "Barolo", producer: "Rinaldi", vintage: 2015, vintage_kind: "known", quantity: 2 },
      { name: "Barolo", producer: "Rinaldi", vintage: 2019, vintage_kind: "known", quantity: 0 },
      { name: "Barolo Riserva Rinaldi", vintage: 2012, vintage_kind: "known", quantity: 1 },
      { name: "Chianti", producer: "Rinaldi", vintage: 2019, vintage_kind: "known", quantity: 1 },
    ],
    year: 2026,
  });
  store.detach();
  store = new InventoryStore(() => {});
  store.setHass({ connection: new MockConnection(server, { id: "me", is_admin: true }, { latency: 2 }) });
  store.attach();
  await settle();
  const [other, same, partial] = store.data.wines.map((wine) => wine.id);
  server.analyzeDelay = 2;
  server.suggest = () => ({
    items: [
      {
        wine: {
          name: "Barolo",
          producer: "Rinaldi",
          vintage: 2019,
          vintage_kind: "known",
          bottle_size_ml: 750,
        },
        quantity: 1,
        dropped: [],
      },
    ],
    skipped: 0,
  });
  const photo = await store.analyze({
    images: [{ mime_type: "image/png", data: "AAAA" }],
    ai_entity: "primary",
  });
  assert.equal(photo.items[0].match_wine_id, same);
  assert.equal(photo.items[0].match_kind, "exact");
  assert.deepEqual(photo.items[0].candidates, [
    { wine_id: same, kind: "exact", same_vintage: true },
    { wine_id: other, kind: "similar", same_vintage: false },
    { wine_id: partial, kind: "partial", same_vintage: false },
  ]);
  const text = await store.analyze({ text: "Barolo", ai_entity: "primary" });
  assert.equal("candidates" in text.items[0], false);
});

test("an unavailable AI is reported as ai_unavailable", async () => {
  server.analyzeDelay = 2;
  server.aiDown.add("primary");
  await assert.rejects(store.analyze({ text: "x", ai_entity: "primary" }), {
    code: "ai_unavailable",
  });
});

test("an import is one change and can be undone as a whole", async () => {
  const wine = store.data.wines[0];
  await store.importItems(
    [
      { wine_id: wine.id, add: 3 },
      { wine: { name: "Neu", quantity: 2 } },
    ],
    5,
  );
  assert.equal(store.data.wines.find((entry) => entry.id === wine.id).quantity, 9);
  assert.equal(store.data.wines.length, 2);
  assert.equal(store.message.key, "toast_imported");
  assert.equal(store.message.count, 2);
  assert.equal(store.message.bottles, 5);
  await store.undo(store.message);
  assert.equal(store.message.key, "toast_import_undone");
  assert.equal(store.data.wines.length, 1);
  assert.equal(store.data.wines[0].quantity, 6);
});

test("a duplicate in an import names the item and changes nothing", async () => {
  const revision = store.data.revision;
  await assert.rejects(
    store.importItems([{ wine: { name: "Anders", quantity: 1 } }, { wine: { name: "test", quantity: 1 } }], 2),
    (error) => error.code === "duplicate" && error.placeholders.item === 2,
  );
  assert.equal(store.data.revision, revision);
  assert.equal(store.data.wines.length, 1);
});

test("create and save carry the storage place; the same wine in a second place", async () => {
  const fields = parseForm({ ...emptyForm(), name: "Test", location: " Cellar " }).fields;
  await assert.rejects(store.create({ ...fields, quantity: 2 }), { code: "duplicate" });
  await store.create({ ...fields, quantity: 2 }, { confirmDuplicate: true });
  const placed = store.data.wines.find((wine) => wine.location === "Cellar");
  assert.equal(placed.quantity, 2);
  assert.equal(store.data.wines.filter((wine) => wine.location === null).length, 1);

  const form = { ...formFromWine(placed, "en"), location: "" };
  const changes = changedFields(placed, parseForm(form, { baseWine: placed }).fields);
  assert.deepEqual(changes, { location: null });
  await store.save(store.data.revision, placed.id, changes, "Test");
  assert.equal(store.data.wines.find((wine) => wine.id === placed.id).location, null);
});

test("the vocabulary is loaded once and a failure is ignored", async () => {
  const from = server.log.length;
  const first = await store.loadVocabulary("de");
  assert.ok(first.grapes.includes("Weißburgunder"));
  assert.deepEqual(await store.loadVocabulary("de"), first);
  assert.deepEqual(commands(from), ["vocabulary"]);
  assert.deepEqual(server.log[from].language, "de");
});

test("a failing vocabulary command gives no names and no error", async () => {
  server.failNext = "storage_error";
  assert.equal(await store.loadVocabulary("en"), null);
  assert.equal(store.vocabulary, null);
  assert.ok((await store.loadVocabulary("en")).regions.length > 0);
});

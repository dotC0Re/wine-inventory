// The store against the in-memory server of the dev harness.

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import { InventoryStore } from "../src/store.js";

// The store only listens for visibility changes.
globalThis.document = Object.assign(new EventTarget(), { visibilityState: "visible" });

let server;
let connection;
let store;

const settle = () => sleep(40);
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

test("subscribes before the first list", () => {
  assert.deepEqual(commands(0), ["subscribe", "list"]);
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
  assert.deepEqual(commands(from), ["subscribe", "list"]);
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

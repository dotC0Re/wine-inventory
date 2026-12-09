// Tests for the findings of the review before 0.9.0 (F-152 to F-166). Several
// run against a scripted connection instead of the stand-in server, so that
// they do not only check what the stand-in does.

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import { CardFeed } from "../src/card/card-feed.js";
import {
  emptyOrigin,
  lastPaid,
  originChanged,
  parseOrigin,
  takesBookedValue,
} from "../src/acquisition.js";
import { referencePriceHint } from "../src/components/origin-fields.js";
import { translator } from "../src/i18n.js";
import { InventoryStore } from "../src/store.js";
import { startClock, stopClock, wait } from "./clock.js";

globalThis.document = Object.assign(new EventTarget(), { visibilityState: "visible" });

// The stand-in server answers on the virtual clock.
beforeEach(startClock);
afterEach(stopClock);

const settle = () => wait(40);

/** A connection that answers each command by `answers[type]` and records the calls. */
class ScriptedConnection extends EventTarget {
  constructor(answers) {
    super();
    this.answers = answers;
    this.connected = true;
    this.calls = [];
    this.subscribeCalls = 0;
    this.subscribeFails = 0;
  }

  async sendMessagePromise(message) {
    this.calls.push(message);
    const answer = this.answers[message.type.split("/")[1]];
    if (answer === undefined) throw { code: "unknown_command", message: "Unknown command." };
    return typeof answer === "function" ? answer(message) : answer;
  }

  async subscribeMessage() {
    this.subscribeCalls += 1;
    if (this.subscribeFails > 0) {
      this.subscribeFails -= 1;
      throw { code: "not_found", message: "Not loaded.", translation_key: "not_loaded" };
    }
    return async () => {};
  }

  count(command) {
    return this.calls.filter((message) => message.type === `wine_inventory/${command}`).length;
  }
}

const LIST = { revision: 1, wines: [], summary: {}, as_of_year: 2026 };

async function scriptedStore(answers) {
  const connection = new ScriptedConnection({ list: LIST, settings: null, ...answers });
  const store = new InventoryStore(() => {});
  store.setHass({ connection });
  store.attach();
  await settle();
  return { store, connection };
}

// --- F-152: the server's order for entries with equal time ---------------------

test("entries with the same time keep the order the server sent", async () => {
  const at = "2026-12-01T12:00:00+00:00";
  const entry = (id, price) => ({
    id,
    wine_id: "w",
    at,
    count: 1,
    source_type: "bought",
    price_cents: price,
  });
  const newestFirst = [entry("b", 1200), entry("a", 1000)];
  const { store } = await scriptedStore({
    acquisitions: { revision: 1, entries: newestFirst },
    consumption: { revision: 1, entries: newestFirst },
  });
  const log = await store.loadAcquisitions("w");
  assert.deepEqual(
    log.entries.map((item) => item.id),
    ["b", "a"],
  );
  // "Last paid" is the price of the newer of the two.
  assert.equal(lastPaid(log.entries), 1200);
  assert.deepEqual(
    (await store.loadConsumption("w")).entries.map((item) => item.id),
    ["b", "a"],
  );
  store.detach();
});

// --- F-159: the years of both logs ---------------------------------------------

test("the period choice of the Review offers the years of both logs", async () => {
  const { store, connection } = await scriptedStore({
    history: (message) => ({
      revision: 1,
      entries: [],
      next: null,
      totals: null,
      years: message.direction === "in" ? [2026, 2024] : [2026, 2025],
      months: [],
      users: {},
    }),
  });
  assert.deepEqual(await store.historyYears(), [2026, 2025, 2024]);
  // One answer per revision.
  await store.historyYears();
  assert.equal(connection.count("history"), 2);
  store.detach();
});

test("an older server without additions gives the years of the withdrawals", async () => {
  const { store } = await scriptedStore({
    history: (message) => {
      if (message.direction === "in") throw { code: "invalid_format", message: "Unknown." };
      return { revision: 1, entries: [], next: null, totals: null, years: [2025], months: [], users: {} };
    },
  });
  assert.deepEqual(await store.historyYears(), [2025]);
  store.detach();
});

// --- F-166: suggestions are loaded once per revision -----------------------------

test("the sources are loaded again only after the revision changed", async () => {
  let revision = 1;
  const { store, connection } = await scriptedStore({
    list: () => ({ ...LIST, revision }),
    acquisition_sources: () => ({ bought: [`Shop ${revision}`], gift: [], other: [] }),
  });
  assert.deepEqual((await store.loadSources()).bought, ["Shop 1"]);
  await store.loadSources();
  assert.equal(connection.count("acquisition_sources"), 1);
  revision = 2;
  await store.refresh();
  assert.deepEqual((await store.loadSources()).bought, ["Shop 2"]);
  assert.equal(connection.count("acquisition_sources"), 2);
  store.detach();
});

test("a failing sources request keeps the sources already known", async () => {
  let fail = false;
  const { store } = await scriptedStore({
    acquisition_sources: () => {
      if (fail) throw { code: "unknown_command", message: "No." };
      return { bought: ["Shop"], gift: [], other: [] };
    },
  });
  await store.loadSources();
  fail = true;
  store.data = { ...store.data, revision: 5 };
  assert.deepEqual((await store.loadSources()).bought, ["Shop"]);
  store.detach();
});

// --- F-162: the toast of an import follows a change of its entries ---------------

describe("the toast of an import", () => {
  let server;
  let store;

  beforeEach(async () => {
    server = new MockServer({ wines: [{ name: "Old", quantity: 1 }], year: 2026 });
    const connection = new MockConnection(server, { id: "me", is_admin: true }, { latency: 2 });
    store = new InventoryStore(() => {});
    store.setHass({ connection });
    store.attach();
    await settle();
  });

  afterEach(() => store.detach());

  const importOne = async () => {
    const item = { wine: { name: "Imported", quantity: 2 } };
    await store.importItems([item], 2);
    const entry = server.acquisitions.find((candidate) => candidate.count === 2);
    return entry;
  };

  test("changing an imported entry keeps the Undo of the import (F-108)", async () => {
    const entry = await importOne();
    const origin = parseOrigin({ ...emptyOrigin(), source: "Shop" }, { timeZone: "UTC" }).origin;
    const result = await store.updateAcquisition(store.data.revision, entry.id, origin);
    assert.equal(store.message.key, "toast_imported");
    assert.equal(store.message.undoRevision, result.revision);
  });

  test("an older server without entry IDs ends the Undo on any edit", async () => {
    const entry = await importOne();
    store.message = { ...store.message, acquisitionIds: null };
    const origin = parseOrigin({ ...emptyOrigin(), source: "Shop" }, { timeZone: "UTC" }).origin;
    await store.updateAcquisition(store.data.revision, entry.id, origin);
    assert.equal(store.message, null);
  });

  test("deleting an imported entry takes the Undo away", async () => {
    const entry = await importOne();
    await store.deleteAcquisition(store.data.revision, entry.id);
    assert.equal(store.message, null);
  });
});

// --- F-157: when the editor takes a new reference value over ---------------------

test("the editor takes a value over only when it is the price just booked", () => {
  const before = { name: "A", value_cents: null, updated_at: "1" };
  const priced = (cents, extra = {}) => ({ ...before, value_cents: cents, updated_at: "2", ...extra });
  assert.equal(takesBookedValue(before, priced(1650), 1650), true);
  // Another person set another value, or the price booked has none.
  assert.equal(takesBookedValue(before, priced(2000), 1650), false);
  assert.equal(takesBookedValue(before, priced(1650), null), false);
  // The wine had a value before: a change of it is somebody else's.
  assert.equal(takesBookedValue({ ...before, value_cents: 1000 }, priced(1650), 1650), false);
  // Something else changed as well.
  assert.equal(takesBookedValue(before, priced(1650, { name: "B" }), 1650), false);
});

// --- F-166: origin form without a day ---------------------------------------------

test("a form without a day compares like one with an empty day", () => {
  const original = { type: "bought", source: "Shop", price: "5", note: "" };
  assert.equal(originChanged({ ...original }, original), false);
  assert.equal(originChanged({ ...original, day: "" }, original), false);
  assert.equal(originChanged({ ...original, note: "x" }, original), true);
  assert.equal(originChanged({ ...original, day: "2026-01-01" }, original), true);
});

// --- F-158: the price hint ----------------------------------------------------------

test("the hint says what a price does to the reference value", () => {
  const t = translator("en");
  assert.match(referencePriceHint(t, "bought", null), /becomes the reference value/);
  assert.match(referencePriceHint(t, "bought", 1650), /stays/);
  assert.equal(referencePriceHint(t, "gift", null), "");
});

// --- F-161: the card tries again ------------------------------------------------------

function feed(connection, delays = [5, 5, 5]) {
  const seen = { data: [], errors: [] };
  const instance = new CardFeed({
    onData: (data) => seen.data.push(data),
    onError: (key) => seen.errors.push(key),
    retryDelays: delays,
  });
  instance.start(connection);
  return { instance, seen };
}

test("the card loads again after the integration was not ready", async () => {
  let ready = false;
  const connection = new ScriptedConnection({
    list: () => {
      if (!ready) throw { code: "not_found", message: "No.", translation_key: "not_loaded" };
      return LIST;
    },
  });
  connection.subscribeFails = 1;
  const { instance, seen } = feed(connection);
  await wait(30);
  assert.ok(seen.errors.length >= 1);
  assert.equal(seen.errors[0], "not_loaded");
  assert.deepEqual(seen.data, []);
  ready = true;
  await wait(60);
  assert.equal(seen.data.length >= 1, true);
  const loads = connection.count("list");
  // Subscribed now: no further loads.
  await wait(40);
  assert.equal(connection.count("list"), loads);
  assert.equal(connection.subscribeCalls, 2);
  instance.stop();
});

test("a card whose subscription failed subscribes again", async () => {
  const connection = new ScriptedConnection({ list: LIST });
  connection.subscribeFails = 2;
  const { instance, seen } = feed(connection);
  await wait(80);
  assert.equal(connection.subscribeCalls, 3);
  assert.ok(seen.data.length >= 1);
  instance.stop();
});

test("after a lost connection the card subscribes and loads again", async () => {
  const connection = new ScriptedConnection({ list: LIST });
  const { instance } = feed(connection);
  await wait(20);
  assert.equal(connection.subscribeCalls, 1);
  const loads = connection.count("list");
  connection.dispatchEvent(new Event("disconnected"));
  connection.dispatchEvent(new Event("ready"));
  await wait(20);
  assert.equal(connection.subscribeCalls, 2);
  assert.equal(connection.count("list"), loads + 1);
  instance.stop();
  // Stopped: events are ignored.
  connection.dispatchEvent(new Event("ready"));
  await wait(20);
  assert.equal(connection.subscribeCalls, 2);
});

// --- Review of 0.12.4 (M-1): the card's back-off and a subscription lost in flight ---

test("a successful load resets the card's back-off", async () => {
  let fails = 1;
  const connection = new ScriptedConnection({
    list: () => {
      if (fails > 0) {
        fails -= 1;
        throw { code: "not_found", message: "No.", translation_key: "not_loaded" };
      }
      return LIST;
    },
  });
  const { instance, seen } = feed(connection, [5, 500, 500]);
  await wait(30);
  assert.equal(seen.data.length, 1);
  // The next failure waits the first delay again, not the third.
  fails = 1;
  instance.reload();
  await wait(30);
  assert.equal(seen.data.length, 2);
  instance.stop();
});

test("a subscription lost in flight is made again when the connection is back", async () => {
  const connection = new ScriptedConnection({ list: LIST });
  const subscribe = connection.subscribeMessage.bind(connection);
  // The first `subscribe` never answers, as when the socket drops while it is sent.
  connection.subscribeMessage = function () {
    if (this.subscribeCalls === 0) {
      this.subscribeCalls += 1;
      return new Promise(() => {});
    }
    return subscribe();
  };
  const { instance } = feed(connection);
  await wait(20);
  connection.dispatchEvent(new Event("disconnected"));
  connection.dispatchEvent(new Event("ready"));
  await wait(20);
  assert.equal(connection.subscribeCalls, 2);
  instance.stop();
});

// --- 0.12.1: the card reads the climate again ---------------------------------------------

test("the feed tells when the connection is ready again", async () => {
  const connection = new ScriptedConnection({ list: LIST });
  let ready = 0;
  const instance = new CardFeed({ onData: () => {}, onError: () => {}, onReady: () => (ready += 1) });
  instance.start(connection);
  await wait(20);
  assert.equal(ready, 0);
  connection.dispatchEvent(new Event("ready"));
  await wait(20);
  assert.equal(ready, 1);
  instance.stop();
});

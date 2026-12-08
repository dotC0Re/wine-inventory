// Tests for the findings M-1, M-2, M-3 and M-8 of review 0122.

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, mock, test } from "node:test";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import { emptyOrigin, parseOrigin } from "../src/acquisition.js";
import { CardFeed } from "../src/card/card-feed.js";
import { followOwnBooking } from "../src/editor-session.js";
import { differsOnlyInStock } from "../src/opened.js";
import { toastEntryPayload } from "../src/messages.js";
import { InventoryStore } from "../src/store.js";
import { startClock, stopClock, wait } from "./clock.js";

globalThis.document = Object.assign(new EventTarget(), { visibilityState: "visible" });

// --- M-1: another device's reservation is a real change --------------------------

describe("M-1 the editor follows only the reservation the stock clamp makes", () => {
  const base = {
    id: "a",
    name: "A",
    quantity: 3,
    reserved: 2,
    reserved_note: "Birthday",
    open_bottles: [],
    updated_at: "1",
  };

  test("a reservation saved elsewhere is not stock-driven", () => {
    assert.equal(differsOnlyInStock(base, { ...base, reserved: 3, reserved_note: "Party" }), false);
    assert.equal(differsOnlyInStock(base, { ...base, reserved_note: null }), false);
    assert.equal(differsOnlyInStock(base, { ...base, reserved: 1 }), false);
    // Even together with the user's own change of the stock.
    assert.equal(differsOnlyInStock(base, { ...base, quantity: 2, reserved: 1 }), false);
  });

  test("the clamp of the server is stock-driven", () => {
    assert.equal(differsOnlyInStock(base, { ...base, quantity: 1, reserved: 1 }), true);
    assert.equal(differsOnlyInStock(base, { ...base, quantity: 2 }), true);
    const last = { ...base, quantity: 1, reserved: 1 };
    assert.equal(
      differsOnlyInStock(last, { ...last, quantity: 0, reserved: 0, reserved_note: null }),
      true,
    );
    // The note must go with the last reserved bottle.
    assert.equal(differsOnlyInStock(last, { ...last, quantity: 0, reserved: 0 }), false);
  });

  test("the editor then keeps its base for another device's reservation", () => {
    const session = { base: { revision: 5, wine: base } };
    const elsewhere = { ...base, reserved: 3, reserved_note: "Party", updated_at: "2" };
    assert.equal(
      followOwnBooking(session, elsewhere, "en", { kind: "opened", revision: 6 }),
      null,
    );
  });
});

// --- M-2: the toast's dialogs carry the booking's revision -----------------------

test("M-2 the dialogs of the toast open with the revision of the booking", () => {
  const consumption = { id: "c1", reason: "drunk" };
  const acquisition = { id: "q1" };
  const message = { undoRevision: 7, consumption, acquisition };
  assert.deepEqual(toastEntryPayload(message, "consumption"), { entry: consumption, revision: 7 });
  assert.deepEqual(toastEntryPayload(message, "acquisition"), { entry: acquisition, revision: 7 });
});

// --- M-3: New Year on a page that stays open -------------------------------------

describe("M-3 a new year loads the statuses again", () => {
  const NEW_YEAR_EVE = Date.parse("2026-12-31T23:59:00Z");
  const flush = () => new Promise((resolve) => setImmediate(resolve));

  /** Moves the virtual clock by `ms`, answering what the stand-in server sends. */
  async function elapse(ms) {
    mock.timers.tick(ms);
    for (let step = 0; step < 60; step += 1) {
      await flush();
      mock.timers.tick(1);
    }
  }

  beforeEach(() => {
    mock.timers.enable({ apis: ["setTimeout", "Date"], now: NEW_YEAR_EVE });
  });
  afterEach(() => mock.timers.reset());

  test("the store lists again after midnight of the new year", async () => {
    const server = new MockServer({ wines: [{ name: "A", quantity: 1 }], year: 2026 });
    const connection = new MockConnection(server, { id: "me", is_admin: true }, { latency: 2 });
    const store = new InventoryStore(() => {});
    store.setHass({ connection, config: { time_zone: "UTC" } });
    store.attach();
    await elapse(0);
    const lists = () => server.log.filter((message) => message.type.endsWith("/list")).length;
    const before = lists();
    assert.ok(before >= 1);
    await elapse(30_000);
    assert.equal(lists(), before);
    await elapse(40_000);
    assert.equal(store.today, "2027-01-01");
    assert.equal(lists(), before + 1);
    store.detach();
  });

  test("the card feed loads again at midnight and stops with the feed", async () => {
    let lists = 0;
    const connection = Object.assign(new EventTarget(), {
      subscribeMessage: async () => () => {},
      sendMessagePromise: async () => {
        lists += 1;
        return { wines: [] };
      },
    });
    const feed = new CardFeed({
      onData: () => {},
      onError: () => {},
      getTimeZone: () => "UTC",
    });
    feed.start(connection);
    await elapse(0);
    const before = lists;
    await elapse(70_000);
    assert.equal(lists, before + 1);
    // Nothing more on the same day, and nothing after stop().
    await elapse(3_600_000);
    assert.equal(lists, before + 1);
    feed.stop();
    await elapse(48 * 3_600_000);
    assert.equal(lists, before + 1);
  });
});

// --- M-8: no dead Undo in the toast of an import ---------------------------------

describe("M-8 the import toast loses its Undo when a foreign entry is edited", () => {
  let server;
  let store;

  beforeEach(async () => {
    startClock();
    server = new MockServer({ wines: [{ name: "Old", quantity: 1 }], year: 2026 });
    const connection = new MockConnection(server, { id: "me", is_admin: true }, { latency: 2 });
    store = new InventoryStore(() => {});
    store.setHass({ connection });
    store.attach();
    await wait(40);
  });

  afterEach(() => {
    store.detach();
    stopClock();
  });

  test("editing an older acquisition entry does not leave a dead Undo", async () => {
    await store.adjust(store.data.wines[0].id, 1, "Old", {
      origin: parseOrigin({ ...emptyOrigin(), source: "Shop" }, { timeZone: "UTC" }).origin,
    });
    const older = server.acquisitions[0];
    await store.importItems([{ wine: { name: "Imported", quantity: 2 } }], 2);
    assert.equal(store.message.key, "toast_imported");
    const origin = parseOrigin({ ...emptyOrigin(), source: "Other" }, { timeZone: "UTC" }).origin;
    await store.updateAcquisition(store.data.revision, older.id, origin);
    assert.equal(store.message, null);
  });
});

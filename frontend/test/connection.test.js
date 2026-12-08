// Tests for the shared connection helpers of connection.js.

import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { RETRY_DELAYS_MS, Retry, Session, sendCommand, subscribeChanges } from "../src/connection.js";

beforeEach(() => mock.timers.enable({ apis: ["setTimeout"] }));
afterEach(() => mock.timers.reset());

test("the retry delays grow and the last one repeats", () => {
  assert.deepEqual(RETRY_DELAYS_MS, [2000, 5000, 10000, 30000]);
  const retry = new Retry();
  let runs = 0;
  const waits = [];
  for (let index = 0; index < 6; index += 1) {
    retry.schedule(() => {
      runs += 1;
    });
    assert.equal(retry.armed, true);
    let waited = 0;
    const before = runs;
    while (runs === before) {
      mock.timers.tick(1000);
      waited += 1000;
    }
    waits.push(waited);
    assert.equal(retry.armed, false);
  }
  assert.deepEqual(waits, [2000, 5000, 10000, 30000, 30000, 30000]);
});

test("one retry waits at a time, and cancel and reset work", () => {
  const retry = new Retry([10, 20]);
  let runs = 0;
  const run = () => {
    runs += 1;
  };
  retry.schedule(run);
  retry.schedule(run);
  mock.timers.tick(10);
  assert.equal(runs, 1);
  retry.schedule(run);
  retry.cancel();
  assert.equal(retry.armed, false);
  mock.timers.tick(100);
  assert.equal(runs, 1);
  retry.reset();
  retry.schedule(run);
  mock.timers.tick(10);
  assert.equal(runs, 2);
});

test("an answer of an ended session is stale", () => {
  const session = new Session();
  const id = session.id;
  assert.equal(session.isCurrent(id), true);
  session.next();
  assert.equal(session.isCurrent(id), false);
  assert.equal(session.isCurrent(session.id), true);
});

test("commands carry the prefix and the subscription does not resubscribe", async () => {
  const sent = [];
  const connection = {
    sendMessagePromise: async (message) => sent.push(message),
    subscribeMessage: async (callback, message, options) => ({ callback, message, options }),
  };
  await sendCommand(connection, "list");
  await sendCommand(connection, "undo", { revision: 3 });
  assert.deepEqual(sent, [{ type: "wine_inventory/list" }, { type: "wine_inventory/undo", revision: 3 }]);
  const subscription = await subscribeChanges(connection, () => {});
  assert.deepEqual(subscription.message, { type: "wine_inventory/subscribe" });
  assert.deepEqual(subscription.options, { resubscribe: false });
});

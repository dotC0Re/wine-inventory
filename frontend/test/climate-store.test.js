// The store's cellar climate calls against the in-memory server of the dev harness.

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import { InventoryStore } from "../src/store.js";
import { startClock, stopClock, wait } from "./clock.js";

globalThis.document = Object.assign(new EventTarget(), { visibilityState: "visible" });

// The stand-in server answers on the virtual clock.
beforeEach(startClock);
afterEach(stopClock);

let server;
let connection;
let user;
let store;

const settle = () => wait(60);
const commands = (from) => server.log.slice(from).map((message) => message.type.split("/")[1]);

beforeEach(async () => {
  server = new MockServer({ wines: [{ name: "Test", quantity: 6 }], year: 2026 });
  user = { id: "me", is_admin: true };
  connection = new MockConnection(server, user, { latency: 2 });
  store = new InventoryStore(() => {});
  store.setHass({ connection });
  store.attach();
  await settle();
});

afterEach(() => store.detach());

test("the climate configuration is loaded with the list", () => {
  assert.equal(store.climate.configured, true);
  assert.equal(store.climate.temperature_entity, "sensor.cellar_temperature");
  assert.equal(store.climate.problem_entity, "binary_sensor.wine_inventory_climate_problem");
  assert.equal(store.climate.temperature_max, 15);
});

test("an unconfigured climate and an older server both mean no climate", async () => {
  server.climate.configured = false;
  await store.loadClimate();
  assert.deepEqual(store.climate, { configured: false });
  server.climate.configured = true;
  await store.loadClimate();
  assert.equal(store.climate.configured, true);
  server.failNext = "unknown_command";
  await store.loadClimate();
  assert.deepEqual(store.climate, { configured: false });
});

test("the warning switch sends the flag and returns the new state", async () => {
  const seen = [];
  server.onClimateWarning = (on) => seen.push(on);
  const from = server.log.length;
  assert.equal(await store.setClimateWarning(false), false);
  assert.equal(await store.setClimateWarning(true), true);
  assert.deepEqual(seen, [false, true]);
  assert.deepEqual(commands(from), ["climate_warning", "climate_warning"]);
  assert.equal(server.log[from].on, false);
});

test("the warning switch needs booking permission and a set-up climate", async () => {
  user.readOnly = true;
  await assert.rejects(store.setClimateWarning(false), { code: "forbidden" });
  user.readOnly = false;
  server.climate.configured = false;
  await assert.rejects(store.setClimateWarning(false), { code: "not_found" });
});

test("the history is asked from Home Assistant with the exact payload", async () => {
  const from = server.log.length;
  const start = Date.now() - 86_400_000;
  const result = await store.climateHistory(
    ["sensor.cellar_temperature", "sensor.cellar_humidity"],
    start,
  );
  const message = server.log[from];
  assert.equal(message.type, "history/history_during_period");
  assert.equal(message.start_time, new Date(start).toISOString());
  assert.deepEqual(message.entity_ids, ["sensor.cellar_temperature", "sensor.cellar_humidity"]);
  assert.equal(message.minimal_response, true);
  assert.equal(message.no_attributes, true);
  assert.equal(message.significant_changes_only, false);
  const entries = result["sensor.cellar_temperature"];
  assert.ok(entries.length > 100);
  assert.equal(entries[0].lu, start / 1000);
  assert.ok(entries.some((entry) => entry.s === "unavailable"));
  assert.ok(result["sensor.cellar_humidity"].length > 100);
});

test("history without a recorder is an empty answer, an offline panel an error", async () => {
  server.climateHistoryDays = null;
  assert.deepEqual(await store.climateHistory(["sensor.cellar_temperature"], Date.now() - 1e6), {});
  connection.disconnect();
  await assert.rejects(store.climateHistory(["sensor.cellar_temperature"], Date.now()), {
    code: "offline",
  });
});

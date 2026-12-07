// The year in review and who took a bottle (B.8.9): formatting, bar data,
// the person choice, and `history_stats` and `user_id` of the in-memory server.

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import { historyFilters } from "../src/history.js";
import { STRINGS, translator } from "../src/i18n.js";
import {
  ALL_PEOPLE,
  STATS_OPEN_KEY,
  UNKNOWN_PERSON,
  averagePriceText,
  averageStars,
  barList,
  firstName,
  formatDecimal,
  mergePeople,
  personChoices,
  personName,
  readStatsOpen,
  rowPerson,
  runwayBasis,
  runwayText,
  shortNames,
  showsPeople,
  statsTitle,
  typeBar,
  writeStatsOpen,
} from "../src/stats.js";
import { InventoryStore } from "../src/store.js";

globalThis.document = Object.assign(new EventTarget(), { visibilityState: "visible" });
const en = translator("en");
const de = translator("de");

test("the card is titled by the year, or Statistics for all years", () => {
  assert.equal(statsTitle(en, 2026), "Year in review 2026");
  assert.equal(statsTitle(de, 2026), "Jahresrückblick 2026");
  assert.equal(statsTitle(en, null), "Statistics");
  assert.equal(statsTitle(de, null), "Statistik");
});

test("one decimal in both languages", () => {
  assert.equal(formatDecimal(2.5, "en"), "2.5");
  assert.equal(formatDecimal(2.5, "de"), "2,5");
  assert.equal(formatDecimal(3, "en"), "3.0");
  assert.equal(formatDecimal(12.04, "de"), "12,0");
  assert.equal(formatDecimal(1234.5, "de"), "1.234,5");
});

test("the runway sentence", () => {
  const runway = { bottles: 24, consumed_365: 10, years: 2.4 };
  assert.equal(
    runwayText(en, runway),
    "The stock lasts about 2.4 years at the pace of the last 12 months.",
  );
  assert.equal(
    runwayText(de, runway),
    "Der Vorrat reicht beim Tempo der letzten 12 Monate etwa 2,4 Jahre.",
  );
  const none = { bottles: 24, consumed_365: 0, years: null };
  assert.equal(runwayText(en, none), "Nothing consumed in the last 12 months.");
  assert.equal(runwayText(de, none), "In den letzten 12 Monaten wurde nichts verbraucht.");
  assert.equal(runwayText(en, null), "Nothing consumed in the last 12 months.");
  assert.equal(runwayText(en, { bottles: 0, consumed_365: 4, years: 0 }), "There are no bottles in stock.");
  assert.equal(runwayBasis(en, runway), "24 bottles in stock, 10 bottles in the last 12 months");
  assert.equal(
    runwayBasis(de, { bottles: 1, consumed_365: 1, years: 1 }),
    "1 Flasche im Bestand, 1 Flasche in den letzten 12 Monaten",
  );
  assert.equal(runwayBasis(en, null), "");
});

test("the average price per bottle with cents, or a dash", () => {
  assert.equal(averagePriceText(en, 1850), "€18.50");
  assert.equal(averagePriceText(de, 1850), "18,50 €");
  assert.equal(averagePriceText(en, null), "–");
});

test("bottles by type become one stacked bar in the server's order", () => {
  const { total, segments } = typeBar([
    { wine_type: "red", bottles: 6 },
    { wine_type: "white", bottles: 3 },
    { wine_type: "rose", bottles: 1 },
    { wine_type: "orange", bottles: 0 },
    { wine_type: 7, bottles: 2 },
  ]);
  assert.equal(total, 10);
  assert.deepEqual(
    segments.map((segment) => [segment.wine_type, segment.start, segment.width]),
    [
      ["red", 0, 60],
      ["white", 60, 30],
      ["rose", 90, 10],
    ],
  );
  assert.deepEqual(typeBar([]), { total: 0, segments: [] });
  assert.deepEqual(typeBar(undefined), { total: 0, segments: [] });
});

test("ranking bars are relative to the first item", () => {
  assert.deepEqual(
    barList([
      { name: "Mosel", bottles: 8 },
      { name: "Rheingau", bottles: 2 },
      { name: "Empty", bottles: 0 },
    ]),
    [
      { name: "Mosel", bottles: 8, share: 100 },
      { name: "Rheingau", bottles: 2, share: 25 },
    ],
  );
  assert.deepEqual(barList(null), []);
});

test("average stars are rounded to whole stars", () => {
  assert.equal(averageStars(4.4), "★★★★☆");
  assert.equal(averageStars(4.5), "★★★★★");
  assert.equal(averageStars(1), "★☆☆☆☆");
  assert.equal(averageStars(null), "");
});

test("first names, and whole names where two people share one", () => {
  assert.equal(firstName("Alex Muster"), "Alex");
  assert.equal(firstName("  Kim  "), "Kim");
  assert.equal(firstName(null), "");
  assert.deepEqual(
    shortNames({ a: "Alex Muster", b: "Kim Beispiel", c: "alex Other", d: null }),
    { a: "Alex Muster", b: "Kim", c: "alex Other" },
  );
  const users = { a: "Alex Muster", b: "Kim Beispiel", gone: null };
  assert.equal(rowPerson(en, "a", users), "Alex");
  assert.equal(rowPerson(en, null, users), "");
  assert.equal(rowPerson(en, "gone", users), "Removed user");
  assert.equal(rowPerson(de, "missing", users), "Entfernter Benutzer");
});

test("the person choice appears once two people with a user appear", () => {
  let known = mergePeople(undefined, { users: {}, ids: [null, null] });
  assert.equal(showsPeople(known), false, "entries without a user are not a person");
  known = mergePeople(known, { users: { a: "Alex Muster" }, ids: ["a"] });
  assert.equal(showsPeople(known), false, "one person and unknown entries");
  known = mergePeople(known, { users: { b: "Kim Beispiel" }, ids: ["b"] });
  assert.equal(showsPeople(known), true);
  // Never forgets: a page that names only one person keeps the others.
  known = mergePeople(known, { users: { a: "Alex Muster" }, ids: ["a"] });
  assert.equal(showsPeople(known), true);
  // A user ID without a name is a removed user; a later name wins.
  known = mergePeople(known, { users: { c: null }, ids: ["c"] });
  assert.equal(known.users.c, null);
  assert.equal(mergePeople(known, { users: { c: "Robin" } }).users.c, "Robin");
  assert.equal(mergePeople(known, { users: { a: null } }).users.a, "Alex Muster");
  assert.equal(known.unknown, true);
});

test("choices: all people, the names in order, removed users, then unknown", () => {
  const known = { users: { b: "Kim Beispiel", a: "Alex Muster", c: null }, unknown: true };
  assert.deepEqual(personChoices(en, known), [
    { value: ALL_PEOPLE, label: "All people" },
    { value: "a", label: "Alex Muster" },
    { value: "b", label: "Kim Beispiel" },
    { value: "c", label: "Removed user" },
    { value: UNKNOWN_PERSON, label: "Unknown" },
  ]);
  const plain = personChoices(de, { users: { a: "Alex" }, unknown: false }, UNKNOWN_PERSON);
  assert.deepEqual(
    plain.map((choice) => choice.label),
    ["Alle Personen", "Alex", "Unbekannt"],
    "a chosen choice stays",
  );
  assert.equal(personName(en, UNKNOWN_PERSON, {}), "Unknown");
  assert.equal(personName(en, null, {}), "Unknown");
});

test("the person filter sends an ID, the empty text for unknown, nothing for all", () => {
  assert.deepEqual(historyFilters({ person: ALL_PEOPLE }), {});
  assert.deepEqual(historyFilters({ person: UNKNOWN_PERSON }), { user_id: "" });
  assert.deepEqual(historyFilters({ year: 2026, person: "a" }), { year: 2026, user_id: "a" });
});

test("the open card is remembered per device, closed by default", () => {
  const store = new Map();
  const storage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: (key) => store.delete(key),
  };
  assert.equal(readStatsOpen(storage), false);
  writeStatsOpen(storage, true);
  assert.equal(store.get(STATS_OPEN_KEY), "1");
  assert.equal(readStatsOpen(storage), true);
  writeStatsOpen(storage, false);
  assert.equal(readStatsOpen(storage), false);
  const broken = {
    getItem() {
      throw new Error("denied");
    },
    setItem() {
      throw new Error("denied");
    },
  };
  assert.equal(readStatsOpen(broken), false);
  assert.doesNotThrow(() => writeStatsOpen(broken, true));
  assert.equal(readStatsOpen(null), false);
});

test("every new text exists in both languages with the same placeholders", () => {
  const keys = Object.keys(STRINGS.en).filter((key) =>
    /^(stats_|history_person|history_all_people|history_by_person|reserved_|summary_reserved)/.test(key),
  );
  assert.ok(keys.length >= 30, String(keys.length));
  for (const key of keys) assert.ok(STRINGS.de[key], `de ${key}`);
  assert.equal(STRINGS.en.exc_reserved_above_quantity.includes("{quantity}"), true);
  assert.equal(STRINGS.de.exc_reserved_above_quantity.includes("{quantity}"), true);
});

// ---------------------------------------------------------------------------
// The in-memory server (B.8.9)

let server;
let store;
const settle = () => sleep(40);
const user = { id: "dev", is_admin: true };

beforeEach(async () => {
  server = new MockServer({
    wines: [
      {
        name: "Alpha",
        producer: "Weingut Eins",
        wine_type: "red",
        region: "Mosel",
        grape: "Riesling, Pinot Noir",
        quantity: 20,
        value_cents: 1000,
      },
      { name: "Beta", wine_type: "white", region: "Rheingau", quantity: 10 },
    ],
    year: 2026,
    users: { dev: "Alex Muster", kim: "Kim Beispiel" },
  });
  const connection = new MockConnection(server, user, { latency: 2 });
  store = new InventoryStore(() => {});
  store.setHass({ connection });
  store.attach();
  await settle();
});

afterEach(() => {
  store.detach();
  user.id = "dev";
});

const id = (name) => store.data.wines.find((wine) => wine.name === name).id;

test("a withdrawal records who booked it; history names and filters people", async () => {
  await store.adjust(id("Alpha"), -2, "Alpha", { reason: "drunk" });
  user.id = "kim";
  await store.adjust(id("Beta"), -1, "Beta", { reason: "gifted" });
  user.id = "gone";
  await store.adjust(id("Beta"), -1, "Beta", { reason: "drunk" });
  server.consumption[0].user_id = null;
  const all = await store.history({});
  assert.deepEqual(
    all.entries.map((entry) => entry.user_id),
    ["gone", "kim", null],
  );
  assert.deepEqual(all.users, { gone: null, kim: "Kim Beispiel" });
  const kim = await store.history(historyFilters({ person: "kim" }));
  assert.deepEqual(kim.entries.map((entry) => entry.wine.name), ["Beta"]);
  const unknown = await store.history(historyFilters({ person: UNKNOWN_PERSON }));
  assert.deepEqual(unknown.entries.map((entry) => entry.user_id), [null]);
  const { csv } = await store.historyCsv(historyFilters({ person: "kim" }), "en");
  assert.ok(csv.includes(",Reason,Person,Value per bottle,"));
  assert.ok(csv.includes(",gifted,Kim Beispiel,,"));
});

test("history_stats counts drunk bottles in the lists and everything in totals and people", async () => {
  await store.adjust(id("Alpha"), -3, "Alpha", { reason: "drunk" });
  await store.adjust(id("Beta"), -1, "Beta", { reason: "drunk" });
  user.id = "kim";
  await store.adjust(id("Beta"), -2, "Beta", { reason: "gifted" });
  const entry = server.consumption.find((item) => item.count === 3);
  entry.rating = 4;
  const stats = await store.historyStats(new Date().getFullYear());
  assert.equal(stats.totals.bottles, 6);
  assert.deepEqual(stats.by_type, [
    { wine_type: "red", bottles: 3 },
    { wine_type: "white", bottles: 1 },
  ]);
  assert.deepEqual(stats.top_regions, [
    { name: "Mosel", bottles: 3 },
    { name: "Rheingau", bottles: 1 },
  ]);
  assert.deepEqual(stats.top_grapes, [
    { name: "Pinot Noir", bottles: 3 },
    { name: "Riesling", bottles: 3 },
  ]);
  assert.deepEqual(stats.top_producers, [{ name: "Weingut Eins", bottles: 3 }]);
  assert.equal(stats.best_rated.length, 1);
  assert.equal(stats.best_rated[0].average, 4);
  assert.equal(stats.best_rated[0].wine.name, "Alpha");
  assert.equal(stats.average_value_cents, 1000, "Beta has no value");
  assert.deepEqual(stats.by_user, [
    { user_id: "dev", bottles: 4 },
    { user_id: "kim", bottles: 2 },
  ]);
  assert.deepEqual(stats.users, { dev: "Alex Muster", kim: "Kim Beispiel" });
  assert.deepEqual(stats.runway, { bottles: 24, consumed_365: 6, years: 4 });
  const sent = server.log.filter((message) => message.type === "wine_inventory/history_stats");
  assert.equal(sent.at(-1).year, new Date().getFullYear());
  await store.historyStats(null);
  assert.equal("year" in server.log.at(-1), false, "all years send no year");
});

test("history_stats of an empty history", async () => {
  const stats = await store.historyStats(null);
  assert.deepEqual(stats.by_type, []);
  assert.equal(stats.average_value_cents, null);
  assert.deepEqual(stats.runway, { bottles: 30, consumed_365: 0, years: null });
  assert.equal(runwayText(en, stats.runway), "Nothing consumed in the last 12 months.");
});

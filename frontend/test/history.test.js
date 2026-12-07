// The history view's pure logic (B.8.8, H2 and H3) and the history commands
// of the store against the in-memory server.

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import {
  ALL_YEARS,
  HISTORY_PAGE,
  MAX_YEAR_SPAN,
  atForDay,
  chartData,
  currentYear,
  dayLabel,
  defaultYear,
  entryDay,
  groupByMonth,
  historyFilters,
  isDay,
  isFiltered,
  monthLabel,
  ratingStars,
  reloadLimits,
  shortMonthLabel,
} from "../src/history.js";
import { STRINGS, translator } from "../src/i18n.js";
import { InventoryStore } from "../src/store.js";

globalThis.document = Object.assign(new EventTarget(), { visibilityState: "visible" });

const BERLIN = "Europe/Berlin";
const NEW_YORK = "America/New_York";

const entry = (id, at, count = 1, reason = "drunk") => ({ id, at, count, reason });

// ---------------------------------------------------------------------------
// Days, months and the time zone

test("days and months are those of the given time zone", () => {
  // 23:30 UTC on 31 December is already 1 January in Berlin, still 31 December in New York.
  const at = "2025-12-31T23:30:00Z";
  assert.equal(entryDay(at, BERLIN), "2026-01-01");
  assert.equal(entryDay(at, NEW_YORK), "2025-12-31");
  assert.equal(entryDay("nonsense", BERLIN), "");
  assert.equal(currentYear(BERLIN, new Date(at)), 2026);
  assert.equal(currentYear(NEW_YORK, new Date(at)), 2025);
});

test("labels for day, month and chart axis follow the language", () => {
  assert.equal(dayLabel("2026-12-07T10:00:00Z", "de-DE", BERLIN), "07.12.");
  assert.equal(dayLabel("2026-12-07T10:00:00Z", "en-GB", BERLIN), "07/12");
  assert.equal(monthLabel("2026-12", "en-GB"), "December 2026");
  assert.equal(monthLabel("2026-03", "de-DE"), "März 2026");
  assert.equal(shortMonthLabel(1, "en-GB"), "Jan");
});

test("a day is a real calendar day", () => {
  assert.ok(isDay("2024-02-29"));
  assert.ok(!isDay("2025-02-29"));
  assert.ok(!isDay("2026-13-01"));
  assert.ok(!isDay("7.12.2026"));
  assert.ok(!isDay(""));
});

// ---------------------------------------------------------------------------
// Date field -> `at`

test("a chosen day is sent as 12:00 local time of that day", () => {
  const now = new Date("2026-12-07T15:00:00Z");
  assert.equal(atForDay("2026-12-01", BERLIN, now), "2026-12-01T11:00:00.000Z");
  assert.equal(atForDay("2026-07-01", BERLIN, now), "2026-07-01T10:00:00.000Z");
  assert.equal(atForDay("2026-07-01", NEW_YORK, now), "2026-07-01T16:00:00.000Z");
  // The day of the change to summer time.
  assert.equal(atForDay("2026-03-29", BERLIN, now), "2026-03-29T10:00:00.000Z");
});

test("today's noon still to come becomes now; the future and before 1900 are refused", () => {
  const morning = new Date("2026-12-07T08:15:00Z");
  assert.equal(atForDay("2026-12-07", BERLIN, morning), morning.toISOString());
  const evening = new Date("2026-12-07T20:00:00Z");
  assert.equal(atForDay("2026-12-07", BERLIN, evening), "2026-12-07T11:00:00.000Z");
  assert.equal(atForDay("2026-12-08", BERLIN, morning), null);
  assert.equal(atForDay("1899-12-31", BERLIN, morning), null);
  assert.equal(atForDay("1900-01-01", BERLIN, morning), "1900-01-01T11:00:00.000Z");
  assert.equal(atForDay("", BERLIN, morning), null);
  // "Today" is the zone's today: 2 a.m. in Berlin is still the 6th in New York.
  const night = new Date("2026-12-07T01:00:00Z");
  assert.equal(atForDay("2026-12-07", NEW_YORK, night), null);
  assert.equal(atForDay("2026-12-06", NEW_YORK, night), "2026-12-06T17:00:00.000Z");
});

// ---------------------------------------------------------------------------
// Year choice, filters and paging

test("the view opens on the current year if it has entries, else on all years", () => {
  assert.equal(defaultYear([2026, 2025], 2026), 2026);
  assert.equal(defaultYear([2025, 2024], 2026), ALL_YEARS);
  assert.equal(defaultYear([], 2026), ALL_YEARS);
});

test("filters leave out empty choices and trim the search", () => {
  assert.deepEqual(historyFilters({}), {});
  assert.deepEqual(historyFilters({ year: ALL_YEARS, reason: "", wineId: "", query: "  " }), {});
  assert.deepEqual(
    historyFilters({ year: 2026, reason: "gifted", wineId: "w1", query: "  for Anna " }),
    { year: 2026, reason: "gifted", wine_id: "w1", query: "for Anna" },
  );
  assert.deepEqual(historyFilters({ reason: "sold" }), {});
  assert.ok(isFiltered({ year: 2026 }));
  assert.ok(!isFiltered({}));
});

test("after a change the view reloads as many entries as it showed, in allowed pages", () => {
  assert.deepEqual(reloadLimits(0), [HISTORY_PAGE]);
  assert.deepEqual(reloadLimits(37), [100]);
  assert.deepEqual(reloadLimits(300), [300]);
  assert.deepEqual(reloadLimits(1200), [500, 500, 200]);
});

test("ratings are shown as five stars", () => {
  assert.equal(ratingStars(4), "★★★★☆");
  assert.equal(ratingStars(1), "★☆☆☆☆");
  assert.equal(ratingStars(null), "");
  assert.equal(ratingStars(6), "");
});

// ---------------------------------------------------------------------------
// Timeline grouping

test("entries are grouped by local month, newest first, with the server's month counts", () => {
  const entries = [
    entry("a", "2026-12-07T10:00:00Z", 2),
    entry("b", "2026-12-01T10:00:00Z"),
    entry("c", "2026-11-30T23:30:00Z"), // 1 December in Berlin
    entry("d", "2026-11-03T10:00:00Z", 3),
  ];
  const months = [
    { month: "2026-12", bottles: 9 },
    { month: "2026-11", bottles: 3 },
  ];
  const groups = groupByMonth(entries, months, BERLIN);
  assert.deepEqual(
    groups.map((group) => [group.month, group.bottles, group.entries.map((item) => item.id)]),
    [
      ["2026-12", 9, ["a", "b", "c"]],
      ["2026-11", 3, ["d"]],
    ],
  );
  // Without `months` (an older server), the loaded entries are counted.
  assert.deepEqual(
    groupByMonth(entries, null, BERLIN).map((group) => group.bottles),
    [4, 3],
  );
  assert.deepEqual(groupByMonth([], [], BERLIN), []);
});

// ---------------------------------------------------------------------------
// Chart data

test("a year's chart has 12 months, zero-filled, stacked by reason", () => {
  const bars = chartData({
    year: 2026,
    months: [
      { month: "2026-12", bottles: 5, by_reason: { drunk: 3, gifted: 2, other: 0 } },
      { month: "2026-02", bottles: 1, by_reason: { drunk: 0, gifted: 0, other: 1 } },
      { month: "2025-12", bottles: 9, by_reason: { drunk: 9, gifted: 0, other: 0 } },
    ],
  });
  assert.equal(bars.length, 12);
  assert.deepEqual(
    bars.map((bar) => bar.total),
    [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5],
  );
  assert.deepEqual(bars[11].by_reason, { drunk: 3, gifted: 2, other: 0 });
  assert.equal(bars[0].key, "2026-01");
  assert.equal(bars[0].label, 1);
});

test("all years: one bar per year from the oldest to the newest, summed over months", () => {
  const bars = chartData({
    year: ALL_YEARS,
    years: [2026, 2023],
    months: [
      { month: "2026-12", bottles: 5, by_reason: { drunk: 3, gifted: 2, other: 0 } },
      { month: "2026-01", bottles: 2, by_reason: { drunk: 1, gifted: 0, other: 1 } },
      { month: "2023-05", bottles: 4, by_reason: { drunk: 4, gifted: 0, other: 0 } },
    ],
  });
  assert.deepEqual(
    bars.map((bar) => [bar.label, bar.total]),
    [
      [2023, 4],
      [2024, 0],
      [2025, 0],
      [2026, 7],
    ],
  );
  assert.deepEqual(bars[3].by_reason, { drunk: 4, gifted: 2, other: 1 });
  assert.deepEqual(chartData({ year: ALL_YEARS, years: [], months: [] }), []);
});

test("a very wide span of years shows only the years with entries", () => {
  const bars = chartData({ year: ALL_YEARS, years: [2026, 2026 - MAX_YEAR_SPAN - 5], months: [] });
  assert.deepEqual(
    bars.map((bar) => bar.label),
    [2026 - MAX_YEAR_SPAN - 5, 2026],
  );
});

// ---------------------------------------------------------------------------
// Texts

test("the history texts exist in both languages", () => {
  const keys = Object.keys(STRINGS.en).filter((key) =>
    /^(view_|history_|reason_(date|rating|go_to)|consumption_show_history|error_date)/.test(key),
  );
  assert.ok(keys.length >= 30, `${keys.length} keys`);
  for (const lang of ["en", "de"]) {
    for (const key of keys) assert.ok(STRINGS[lang][key], `${lang} ${key}`);
  }
  assert.equal(STRINGS.de.view_history, "Historie");
  assert.equal(STRINGS.de.view_stock, "Bestand");
  const t = translator("de");
  assert.equal(
    t("history_month", { month: monthLabel("2026-12", "de-DE"), bottles: t.count("bottles", 5) }),
    "Dezember 2026 · 5 Flaschen",
  );
  assert.equal(t.count("reason_rating_stars", 1), "1 Stern");
});

// ---------------------------------------------------------------------------
// The store against the in-memory server

let server;
let store;
const settle = () => sleep(40);
const sent = (command) =>
  server.log.filter((message) => message.type === `wine_inventory/${command}`);

beforeEach(async () => {
  server = new MockServer({
    wines: [
      { name: "Alpha", producer: "Weingut Eins", quantity: 20, value_cents: 1000 },
      { name: "Beta", quantity: 20 },
    ],
    year: 2026,
    timeZone: BERLIN,
  });
  const connection = new MockConnection(server, { id: "me", is_admin: true }, { latency: 2 });
  store = new InventoryStore(() => {});
  store.setHass({ connection, config: { time_zone: BERLIN } });
  store.attach();
  await settle();
});

afterEach(() => store.detach());

async function book(name, count, reason, note) {
  const wine = store.data.wines.find((item) => item.name === name);
  return store.adjust(wine.id, -count, name, { reason, note });
}

test("the store knows Home Assistant's time zone", () => {
  assert.equal(store.timeZone, BERLIN);
});

test("history: totals per reason ignore the reason filter, months and value follow it", async () => {
  await book("Alpha", 2, "drunk");
  await book("Alpha", 1, "gifted", "for Anna");
  await book("Beta", 3, "other");
  const all = await store.history({});
  assert.equal(all.entries.length, 3);
  assert.equal(all.entries[0].wine.name, "Beta");
  assert.equal(all.entries[0].wine.archived, false);
  assert.equal(all.totals.bottles, 6);
  assert.equal(all.totals.value_cents, 3000);
  assert.equal(all.totals.unvalued, 3);
  const gifted = await store.history({ reason: "gifted" });
  assert.equal(gifted.entries.length, 1);
  assert.equal(gifted.totals.bottles, 1);
  assert.deepEqual(
    Object.fromEntries(Object.entries(gifted.totals.by_reason).map(([k, v]) => [k, v.bottles])),
    { drunk: 2, gifted: 1, other: 3 },
  );
  assert.equal(gifted.months.length, 1);
  assert.deepEqual(gifted.months[0].by_reason, { drunk: 0, gifted: 1, other: 0 });
  const found = await store.history({ query: "anna" });
  assert.deepEqual(
    found.entries.map((item) => item.note),
    ["for Anna"],
  );
  const producer = await store.history({ query: "eins" });
  assert.equal(producer.entries.length, 2);
});

test("history pages with `before` and `next`", async () => {
  for (let index = 0; index < 5; index += 1) await book("Alpha", 1, "drunk");
  const first = await store.history({}, { limit: 2 });
  assert.equal(first.entries.length, 2);
  assert.equal(first.next, first.entries[1].id);
  const second = await store.history({}, { before: first.next, limit: 2 });
  const third = await store.history({}, { before: second.next, limit: 2 });
  assert.equal(third.entries.length, 1);
  assert.equal(third.next, null);
  const ids = [...first.entries, ...second.entries, ...third.entries].map((item) => item.id);
  assert.equal(new Set(ids).size, 5);
  const { type, ...payload } = sent("history").at(-1);
  assert.equal(type, "wine_inventory/history");
  assert.deepEqual(payload, { before: second.next, limit: 2 });
});

test("a changed date and a rating are sent; the toast's entry follows along", async () => {
  await book("Alpha", 1, "drunk");
  const { id } = store.message.consumption;
  assert.equal(store.message.consumption.rating, null);
  assert.ok(store.message.consumption.at);
  const at = atForDay("2026-11-02", BERLIN, new Date());
  await store.updateConsumption(store.data.revision, id, "drunk", null, { at, rating: 4 });
  const update = sent("consumption_update").at(-1);
  assert.equal(update.at, at);
  assert.equal(update.rating, 4);
  assert.equal(store.message.consumption.rating, 4);
  assert.ok(store.message.undoRevision !== undefined);
  const { entries } = await store.history({});
  assert.equal(entries[0].at, at);
  assert.equal(entries[0].rating, 4);
  // Without `at` and `rating` both stay; null clears the rating.
  await store.updateConsumption(store.data.revision, id, "gifted", null);
  assert.ok(!("at" in sent("consumption_update").at(-1)));
  assert.ok(!("rating" in sent("consumption_update").at(-1)));
  await store.updateConsumption(store.data.revision, id, "gifted", null, { rating: null });
  const after = (await store.history({})).entries[0];
  assert.equal(after.at, at);
  assert.equal(after.rating, null);
});

test("a date in the future is refused by the server with its own message", async () => {
  await book("Alpha", 1, "drunk");
  const { id } = store.message.consumption;
  await assert.rejects(
    store.updateConsumption(store.data.revision, id, "drunk", null, {
      at: new Date(Date.now() + 86400000).toISOString(),
    }),
    (error) => error.key === "at_in_future",
  );
});

test("an archived wine stays in the history with its name", async () => {
  await book("Beta", 20, "gifted");
  const wine = store.data.wines.find((item) => item.name === "Beta");
  const result = await store.delete(store.data.revision, wine.id, "Beta");
  assert.equal(result.archived, true);
  const { entries } = await store.history({ wine_id: wine.id });
  assert.equal(entries[0].wine.name, "Beta");
  assert.equal(entries[0].wine.archived, true);
});

test("the CSV export sends the filters and the language", async () => {
  await book("Alpha", 1, "gifted", "=1+1");
  const { filename, csv } = await store.historyCsv({ reason: "gifted" }, "de");
  assert.match(filename, /^wine-history-\d{4}-\d{2}-\d{2}\.csv$/);
  assert.ok(csv.startsWith("﻿Datum;Wein;"));
  assert.ok(csv.includes("'=1+1"));
  // The person follows the reason (B.8.9); "me" is not in the user list.
  assert.ok(csv.startsWith("﻿Datum;Wein;") && csv.includes(";Grund;Person;Wert pro Flasche;"));
  assert.ok(csv.includes(";verschenkt;;10,00;"));
  const payload = sent("history_csv").at(-1);
  assert.equal(payload.reason, "gifted");
  assert.equal(payload.language, "de");
  await store.historyCsv({}, "fr");
  assert.equal(sent("history_csv").at(-1).language, "en");
});

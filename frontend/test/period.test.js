// The four views and the period choice (B.8.9, "Revision: four views and
// periods"): ranges, the address, the stock statistics, the zero-filled month
// bars, `start`/`end` of the in-memory server, and the texts of the views.

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { afterEach, beforeEach, describe, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import { monthBars } from "../src/history.js";
import { STRINGS, translator } from "../src/i18n.js";
import {
  ALL_TIME,
  LAST_12_MONTHS,
  PERIOD_DEFAULTS,
  VIEWS,
  parsePeriod,
  periodChoices,
  periodLabel,
  periodMonths,
  periodRange,
  readAddress,
  writeAddress,
} from "../src/period.js";
import {
  NO_PLACE,
  countryOf,
  decadeOf,
  stockStatistics,
} from "../src/stock-stats.js";
import { InventoryStore } from "../src/store.js";

globalThis.document = Object.assign(new EventTarget(), {
  visibilityState: "visible",
});
const en = translator("en");
const de = translator("de");
const BERLIN = "Europe/Berlin";

// ---------------------------------------------------------------------------
// Periods

test("last 12 months are the current month and the 11 before, across the year change", () => {
  const march = new Date("2027-03-15T10:00:00Z");
  const months = periodMonths(LAST_12_MONTHS, BERLIN, march);
  assert.equal(months.length, 12);
  assert.equal(months[0], "2026-04");
  assert.equal(months[8], "2026-12");
  assert.equal(months[9], "2027-01");
  assert.equal(months.at(-1), "2027-03");
  assert.deepEqual(periodRange(LAST_12_MONTHS, BERLIN, march), {
    start: "2026-04-01",
    end: "2027-03-15",
  });
  const december = new Date("2026-12-07T12:00:00Z");
  assert.deepEqual(
    periodMonths(LAST_12_MONTHS, BERLIN, december)[0],
    "2026-01",
  );
  assert.deepEqual(periodRange(LAST_12_MONTHS, BERLIN, december), {
    start: "2026-01-01",
    end: "2026-12-07",
  });
  const january = new Date("2027-01-01T08:00:00Z");
  assert.deepEqual(periodRange(LAST_12_MONTHS, BERLIN, january), {
    start: "2026-02-01",
    end: "2027-01-01",
  });
});

test("the day and the year are those of Home Assistant's zone", () => {
  // 23:30 UTC on 31 December is already 1 January in Berlin.
  const moment = new Date("2026-12-31T23:30:00Z");
  assert.deepEqual(periodRange(LAST_12_MONTHS, BERLIN, moment), {
    start: "2026-02-01",
    end: "2027-01-01",
  });
  assert.deepEqual(periodRange(LAST_12_MONTHS, "UTC", moment), {
    start: "2026-01-01",
    end: "2026-12-31",
  });
  assert.deepEqual(periodRange(2027, BERLIN, moment), {
    start: "2027-01-01",
    end: "2027-01-01",
  });
});

test("the current year runs to today, an earlier year is whole, all time has no limits", () => {
  const now = new Date("2026-12-07T12:00:00Z");
  assert.deepEqual(periodRange(2026, BERLIN, now), {
    start: "2026-01-01",
    end: "2026-12-07",
  });
  assert.deepEqual(periodRange(2024, BERLIN, now), {
    start: "2024-01-01",
    end: "2024-12-31",
  });
  assert.deepEqual(periodRange(ALL_TIME, BERLIN, now), {});
  assert.deepEqual(periodMonths(2024, BERLIN, now), [
    ...["2024-01", "2024-02", "2024-03", "2024-04", "2024-05", "2024-06"],
    ...["2024-07", "2024-08", "2024-09", "2024-10", "2024-11", "2024-12"],
  ]);
  assert.deepEqual(periodMonths(ALL_TIME, BERLIN, now), []);
});

test("a period is 12m, all or a year up to the current one", () => {
  assert.equal(parsePeriod("12m", 2026), LAST_12_MONTHS);
  assert.equal(parsePeriod(" all ", 2026), ALL_TIME);
  assert.equal(parsePeriod("2024", 2026), 2024);
  assert.equal(parsePeriod("2026", 2026), 2026);
  assert.equal(parsePeriod("2027", 2026), null, "no future year");
  assert.equal(parsePeriod("1899", 2026), null);
  assert.equal(parsePeriod("24", 2026), null);
  assert.equal(parsePeriod("2024-01", 2026), null);
  assert.equal(parsePeriod(null, 2026), null);
  assert.equal(parsePeriod("6m", 2026), null);
});

test("the choice: last 12 months, this year, earlier years newest first, all time", () => {
  assert.deepEqual(periodChoices([2026, 2023, 2025], 2026), [
    "12m",
    2026,
    2025,
    2023,
    "all",
  ]);
  assert.deepEqual(periodChoices([], 2026), ["12m", 2026, "all"]);
  assert.deepEqual(periodChoices(null, 2026), ["12m", 2026, "all"]);
  assert.deepEqual(periodChoices([2025], 2026, 2020), [
    "12m",
    2026,
    2025,
    2020,
    "all",
  ]);
  assert.deepEqual(periodChoices([2025], 2026, 2025), [
    "12m",
    2026,
    2025,
    "all",
  ]);
  assert.equal(periodLabel(en, LAST_12_MONTHS, 2026), "Last 12 months");
  assert.equal(periodLabel(de, LAST_12_MONTHS, 2026), "Letzte 12 Monate");
  assert.equal(periodLabel(en, 2026, 2026), "2026 to date");
  assert.equal(periodLabel(de, 2026, 2026), "2026 bis heute");
  assert.equal(periodLabel(en, 2024, 2026), "2024");
  assert.equal(periodLabel(en, ALL_TIME, 2026), "All time");
  assert.equal(periodLabel(de, ALL_TIME, 2026), "Gesamter Zeitraum");
});

// ---------------------------------------------------------------------------
// The address

test("the address names the view and its period; unknown values fall back", () => {
  assert.deepEqual(VIEWS, ["stock", "history", "stats", "review"]);
  assert.deepEqual(PERIOD_DEFAULTS, { history: "all", review: "12m" });
  assert.deepEqual(readAddress("", 2026), { view: "stock", period: null, direction: "out" });
  assert.deepEqual(readAddress("?view=stats", 2026), {
    view: "stats",
    period: null,
    direction: "out",
  });
  assert.deepEqual(readAddress("?view=stats&period=2024", 2026), {
    view: "stats",
    period: null,
    direction: "out",
  });
  assert.deepEqual(readAddress("?view=review&period=2024", 2026), {
    view: "review",
    period: 2024,
    direction: "out",
  });
  assert.deepEqual(readAddress("?view=history&period=12m", 2026), {
    view: "history",
    period: "12m",
    direction: "out",
  });
  assert.deepEqual(readAddress("?view=review&period=2030", 2026), {
    view: "review",
    period: null,
    direction: "out",
  });
  assert.deepEqual(readAddress("?view=cellar", 2026), {
    view: "stock",
    period: null,
    direction: "out",
  });
});

test("the address leaves out the stock view and default periods, and keeps other parameters", () => {
  assert.equal(writeAddress("?view=review&period=2024", "stock", null), "");
  assert.equal(writeAddress("", "stats", null), "?view=stats");
  assert.equal(writeAddress("?period=2024", "stats", 2024), "?view=stats");
  assert.equal(writeAddress("", "review", "12m"), "?view=review");
  assert.equal(writeAddress("", "review", 2025), "?view=review&period=2025");
  assert.equal(writeAddress("", "review", "all"), "?view=review&period=all");
  assert.equal(writeAddress("", "history", "all"), "?view=history");
  assert.equal(writeAddress("", "history", "12m"), "?view=history&period=12m");
  assert.equal(
    writeAddress("?lang=de&view=history&period=2024", "review", 2024),
    "?lang=de&view=review&period=2024",
  );
  // What is written reads back the same.
  for (const [view, period] of [
    ["stock", null],
    ["history", "all"],
    ["history", 2023],
    ["stats", null],
    ["review", "12m"],
    ["review", "all"],
  ]) {
    const read = readAddress(writeAddress("", view, period), 2026);
    assert.equal(read.view, view);
    assert.equal(read.period ?? PERIOD_DEFAULTS[view] ?? null, period);
  }
});

// ---------------------------------------------------------------------------
// Month bars of the review

test("month bars are zero-filled to the months of the period", () => {
  const keys = periodMonths(
    LAST_12_MONTHS,
    BERLIN,
    new Date("2027-02-10T12:00:00Z"),
  );
  const bars = monthBars(keys, [
    {
      month: "2027-01",
      bottles: 3,
      by_reason: { drunk: 2, gifted: 1, other: 0 },
    },
    {
      month: "2026-03",
      bottles: 1,
      by_reason: { drunk: 1, gifted: 0, other: 0 },
    },
    {
      month: "2025-12",
      bottles: 9,
      by_reason: { drunk: 9, gifted: 0, other: 0 },
    },
  ]);
  assert.equal(bars.length, 12);
  assert.deepEqual(
    bars.map((bar) => bar.label),
    [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2],
  );
  assert.deepEqual(bars[0], {
    key: "2026-03",
    label: 3,
    total: 1,
    by_reason: { drunk: 1, gifted: 0, other: 0 },
  });
  assert.equal(bars[10].total, 3);
  assert.deepEqual(bars[10].by_reason, { drunk: 2, gifted: 1, other: 0 });
  assert.equal(
    bars.reduce((sum, bar) => sum + bar.total, 0),
    4,
    "a month outside the period is left out",
  );
  assert.deepEqual(monthBars([], []), []);
  assert.equal(monthBars(["2026-05"], null)[0].total, 0);
});

// ---------------------------------------------------------------------------
// Statistics of the stock

const STOCK = [
  {
    id: "a",
    name: "Alpha",
    wine_type: "red",
    region: "France, Bordeaux",
    vintage: 2015,
    quantity: 6,
    value_cents: 2000,
    status: "ready",
    location: "Cellar",
    reserved: 2,
    reserved_note: "Christmas",
  },
  {
    id: "b",
    name: "Beta",
    wine_type: "white",
    region: "Germany, Mosel",
    vintage: 2021,
    quantity: 4,
    status: "too_early",
    location: "cellar",
  },
  {
    id: "c",
    name: "Gamma",
    wine_type: "sparkling",
    region: "france, Champagne",
    vintage_kind: "non_vintage",
    quantity: 3,
    value_cents: 3000,
    status: "due_soon",
    location: "Fridge",
  },
  {
    id: "d",
    name: "Delta",
    wine_type: "red",
    region: "Mosel",
    quantity: 1,
    value_cents: 1500,
    status: "past_window",
    reserved: 1,
  },
  {
    id: "e",
    name: "Empty",
    wine_type: "rose",
    region: "Spain",
    vintage: 2019,
    quantity: 0,
  },
  {
    id: "f",
    name: "Odd",
    wine_type: "mystery",
    vintage: 2009,
    quantity: 2,
    status: "strange",
  },
];

test("the stock in figures: bottles, reserved, wines, value and the bottles without one", () => {
  const stats = stockStatistics(STOCK);
  assert.equal(stats.bottles, 16);
  assert.equal(stats.reserved, 3);
  assert.equal(stats.wines, 5, "a wine without bottles does not count");
  assert.equal(stats.value_cents, 6 * 2000 + 3 * 3000 + 1500);
  assert.equal(stats.unvalued, 6);
});

test("maturity in the bar's order and types by bottles", () => {
  const stats = stockStatistics(STOCK);
  assert.deepEqual(stats.maturity, [
    { status: "too_early", bottles: 4 },
    { status: "ready", bottles: 6 },
    { status: "due_soon", bottles: 3 },
    { status: "past_window", bottles: 1 },
    { status: "unknown", bottles: 2 },
  ]);
  assert.deepEqual(stats.by_type, [
    { wine_type: "red", bottles: 7 },
    { wine_type: "white", bottles: 4 },
    { wine_type: "sparkling", bottles: 3 },
    { wine_type: "unknown", bottles: 2 },
  ]);
});

test("countries are the part before the first comma; spellings are merged", () => {
  assert.equal(countryOf("France, Bordeaux, Pauillac"), "France");
  assert.equal(countryOf("Mosel"), "Mosel");
  assert.equal(countryOf(null), "");
  const stats = stockStatistics(STOCK);
  assert.equal(stats.has_countries, true);
  assert.deepEqual(stats.countries, [
    { name: "France", bottles: 9 },
    { name: "Germany", bottles: 4 },
    { name: "Mosel", bottles: 1 },
  ]);
  assert.deepEqual(stats.regions[0], { name: "France, Bordeaux", bottles: 6 });
  assert.equal(stats.regions.length, 4);
  const plain = stockStatistics([{ name: "X", region: "Mosel", quantity: 1 }]);
  assert.equal(plain.has_countries, false);
});

test("the top lists stop at five", () => {
  const wines = Array.from({ length: 7 }, (_, index) => ({
    name: `W${index}`,
    region: `Land ${index}, Region`,
    quantity: index + 1,
  }));
  const stats = stockStatistics(wines);
  assert.equal(stats.countries.length, 5);
  assert.equal(stats.regions.length, 5);
  assert.equal(stats.countries[0].name, "Land 6");
});

test("vintages per decade, then non-vintage and unknown", () => {
  assert.equal(decadeOf(2015), 2010);
  assert.equal(decadeOf(2000), 2000);
  assert.deepEqual(stockStatistics(STOCK).vintages, [
    { kind: "decade", decade: 2000, bottles: 2 },
    { kind: "decade", decade: 2010, bottles: 6 },
    { kind: "decade", decade: 2020, bottles: 4 },
    { kind: "non_vintage", bottles: 3 },
    { kind: "unknown", bottles: 1 },
  ]);
});

test("storage places only when there is more than one; no place last", () => {
  assert.deepEqual(stockStatistics(STOCK).places, [
    { name: "Cellar", bottles: 10 },
    { name: "Fridge", bottles: 3 },
    { name: NO_PLACE, bottles: 3 },
  ]);
  const one = stockStatistics([
    { name: "A", location: "Cellar", quantity: 2 },
    { name: "B", location: " cellar ", quantity: 1 },
  ]);
  assert.deepEqual(one.places, []);
  assert.deepEqual(stockStatistics([{ name: "A", quantity: 2 }]).places, []);
});

test("reservations list the wine, count and note, most reserved first", () => {
  assert.deepEqual(stockStatistics(STOCK).reservations, [
    {
      wine_id: "a",
      name: "Alpha",
      vintage: 2015,
      wine_type: "red",
      reserved: 2,
      quantity: 6,
      note: "Christmas",
    },
    {
      wine_id: "d",
      name: "Delta",
      vintage: null,
      wine_type: "red",
      reserved: 1,
      quantity: 1,
      note: null,
    },
  ]);
});

test("an empty stock gives zeros and empty lists", () => {
  for (const wines of [[], null, [{ name: "Gone", quantity: 0 }]]) {
    const stats = stockStatistics(wines);
    assert.equal(stats.bottles, 0);
    assert.equal(stats.wines, 0);
    assert.deepEqual(stats.maturity, []);
    assert.deepEqual(stats.by_type, []);
    assert.deepEqual(stats.vintages, []);
    assert.deepEqual(stats.reservations, []);
  }
});

// ---------------------------------------------------------------------------
// Texts

test("every view and period text exists in both languages", () => {
  for (const view of VIEWS) {
    assert.ok(STRINGS.en[`view_${view}`], `en view_${view}`);
    assert.ok(STRINGS.de[`view_${view}`], `de view_${view}`);
  }
  assert.equal(de("view_review"), "Rückblick");
  assert.equal(en("review_empty"), "Nothing consumed in this period.");
  assert.equal(de("stats_decade", { decade: 2010 }), "2010er");
  assert.equal(en("stats_decade", { decade: 2010 }), "2010s");
  for (const name of ["start", "end"]) {
    assert.ok(STRINGS.en[`fieldname_${name}`]);
    assert.ok(STRINGS.de[`fieldname_${name}`]);
  }
});

test("every text key the panel names literally exists in English", () => {
  const sources = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      // The card has texts of its own (card/i18n.js).
      if (entry.isDirectory()) {
        if (entry.name !== "card") walk(path);
      } else if (entry.name.endsWith(".js")) sources.push(path);
    }
  };
  walk(
    new URL("../src", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"),
  );
  const missing = [];
  for (const path of sources) {
    const text = readFileSync(path, "utf8");
    for (const [, kind, key] of text.matchAll(
      /\bt(\.count)?\(\s*"([a-z0-9_]+)"/g,
    )) {
      const keys = kind ? [`${key}_one`, `${key}_other`] : [key];
      for (const name of keys)
        if (!(name in STRINGS.en)) missing.push(`${path}: ${name}`);
    }
  }
  assert.deepEqual(missing, []);
});

// ---------------------------------------------------------------------------
// The in-memory server: `start`/`end` (B.8.9 revision)

describe("the in-memory server", () => {
  let server;
  let store;
  const settle = () => sleep(40);

  beforeEach(async () => {
    server = new MockServer({
      wines: [
        { name: "Alpha", wine_type: "red", region: "Mosel", quantity: 20 },
      ],
      year: 2026,
    });
    store = new InventoryStore(() => {});
    store.setHass({
      connection: new MockConnection(
        server,
        { id: "dev", is_admin: true },
        { latency: 2 },
      ),
    });
    store.attach();
    await settle();
    const id = store.data.wines[0].id;
    for (const count of [1, 2, 3])
      await store.adjust(id, -count, "Alpha", { reason: "drunk" });
    // Noon UTC is the same day in every zone of the tests.
    const days = ["2025-12-31", "2026-01-01", "2026-03-15"];
    const entries = [...server.consumption].sort((a, b) => a.count - b.count);
    entries.forEach((entry, index) => {
      entry.at = `${days[index]}T12:00:00+00:00`;
    });
  });

  afterEach(() => store.detach());

  test("history, CSV and statistics take start and end as inclusive days", async () => {
    const range = { start: "2026-01-01", end: "2026-03-15" };
    const history = await store.history(range);
    assert.deepEqual(
      history.entries.map((entry) => entry.count).sort(),
      [2, 3],
    );
    const first = await store.history({
      start: "2025-12-31",
      end: "2025-12-31",
    });
    assert.deepEqual(
      first.entries.map((entry) => entry.count),
      [1],
    );
    const open = await store.history({ start: "2026-01-02" });
    assert.deepEqual(
      open.entries.map((entry) => entry.count),
      [3],
    );
    const stats = await store.historyStats(range);
    assert.equal(stats.totals.bottles, 5);
    assert.equal(stats.start, "2026-01-01");
    assert.equal(stats.end, "2026-03-15");
    assert.deepEqual(
      stats.months.map((item) => [item.month, item.bottles]).sort(),
      [
        ["2026-01", 2],
        ["2026-03", 3],
      ],
    );
    const all = await store.historyStats({});
    assert.equal(all.totals.bottles, 6);
    assert.equal(all.start, null);
    assert.equal(all.end, null);
    const { csv } = await store.historyCsv(range, "en");
    assert.equal(csv.trim().split("\n").length, 3, "header and two rows");
  });

  test("a year with start or end, a malformed day and an end before the start are refused", async () => {
    await assert.rejects(store.history({ year: 2026, start: "2026-01-01" }), {
      code: "invalid_input",
      key: "period_conflict",
    });
    await assert.rejects(store.historyStats({ start: "2026-1-1" }), (error) => {
      assert.equal(error.key, "period_invalid");
      assert.deepEqual(error.placeholders, { field: "start" });
      return true;
    });
    await assert.rejects(
      store.history({ start: "2026-03-01", end: "2026-02-28" }),
      (error) => {
        assert.equal(error.key, "period_invalid");
        assert.deepEqual(error.placeholders, { field: "end" });
        return true;
      },
    );
  });
});

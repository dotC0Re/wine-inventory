import assert from "node:assert/strict";
import { test } from "node:test";
import { translator } from "../src/i18n.js";
import { NO_LOCATION, usedLocations } from "../src/logic.js";
import {
  activeLocation,
  moreEntries,
  priorityWineCount,
  scopeCounts,
  sheetChanged,
} from "../src/main-view.js";
import { describeStatus, describeVariant, statusText, windowText } from "../src/text.js";

const wine = (overrides = {}) => ({
  id: "1",
  name: "Château Exemple",
  producer: "Domaine Fictif",
  vintage: 2019,
  wine_type: "red",
  bottle_size_ml: 750,
  quantity: 3,
  drink_from: 2025,
  drink_until: 2030,
  maturity_source: "source_text",
  status: "ready",
  ...overrides,
});

const wines = [
  wine({ id: "1" }),
  wine({ id: "2", name: "Riesling", wine_type: "white", status: "due_soon" }),
  wine({ id: "3", name: "Old Port", wine_type: "fortified", status: "past_window" }),
  wine({ id: "4", name: "Empty Rosé", wine_type: "rose", quantity: 0, status: "ready" }),
  wine({ id: "5", name: "Young Red", status: "too_early" }),
];

test("scope counts match the list each chip leads to", () => {
  assert.deepEqual(scopeCounts(wines), { all: 4, priority: 2, open: 0, ready: 1, catalog: 5 });
});

test("scope counts follow the search and the wine type", () => {
  assert.deepEqual(scopeCounts(wines, { wineType: "red" }), {
    all: 2,
    priority: 0,
    open: 0,
    ready: 1,
    catalog: 2,
  });
  // While searching, "all" shows empty stock too (spec B.5.1).
  assert.deepEqual(scopeCounts(wines, { query: "rosé" }), {
    all: 1,
    priority: 0,
    open: 0,
    ready: 0,
    catalog: 1,
  });
  assert.deepEqual(scopeCounts([]), { all: 0, priority: 0, open: 0, ready: 0, catalog: 0 });
});

test("the filter sheet counts as changed only away from the defaults", () => {
  assert.equal(sheetChanged({ wineType: "", sort: "name" }), false);
  assert.equal(sheetChanged({}), false);
  assert.equal(sheetChanged({ wineType: "white", sort: "name" }), true);
  assert.equal(sheetChanged({ wineType: "", sort: "priority" }), true);
});

test("status word and window are separate and still add up to the old text", () => {
  const t = translator("en");
  const ready = wine();
  assert.equal(statusText(t, ready, 2026), t("status_ready"));
  assert.equal(windowText(t, ready), `2025–2030 · ${t("source_source_text")}`);
  assert.equal(
    describeStatus(t, ready, 2026),
    `${t("status_ready")} · 2025–2030 · ${t("source_source_text")}`,
  );

  const nextYear = wine({ status: "too_early", drink_from: 2027, maturity_source: "unknown" });
  assert.equal(statusText(t, nextYear, 2026), t("status_too_early_next"));
  assert.equal(windowText(t, nextYear), "2027–2030");

  const open = wine({ status: "unknown", drink_from: null, drink_until: null });
  assert.equal(windowText(t, open), "");
  assert.equal(describeStatus(t, open, 2026), t("status_unknown"));
});

test("the priority tile counts the wines of the priority chip, empty ones left out", () => {
  const withEmpty = [...wines, wine({ id: "6", name: "Gone", quantity: 0, status: "due_soon" })];
  assert.equal(priorityWineCount(withEmpty), 2);
  assert.equal(priorityWineCount(withEmpty), scopeCounts(withEmpty).priority);
  const t = translator("de");
  assert.equal(t.count("summary_priority_wines", 1), "in 1 Wein");
  assert.equal(t.count("summary_priority_wines", 2), "in 2 Weinen");
});

test("scope counts follow the storage place", () => {
  const placed = [
    wine({ id: "1", location: "Keller" }),
    wine({ id: "2", location: "Keller", status: "due_soon" }),
    wine({ id: "3", location: "Kühlschrank", quantity: 0 }),
    wine({ id: "4", location: null }),
  ];
  assert.deepEqual(scopeCounts(placed, { location: "keller" }), {
    all: 2,
    priority: 1,
    open: 0,
    ready: 1,
    catalog: 2,
  });
  assert.deepEqual(scopeCounts(placed, { location: "Kühlschrank" }), {
    all: 0,
    priority: 0,
    open: 0,
    ready: 0,
    catalog: 1,
  });
  assert.deepEqual(scopeCounts(placed, { location: NO_LOCATION }), {
    all: 1,
    priority: 0,
    open: 0,
    ready: 1,
    catalog: 1,
  });
});

test("a place filter counts as a change of the sheet", () => {
  assert.equal(sheetChanged({ location: "" }), false);
  assert.equal(sheetChanged({ location: "Keller" }), true);
  assert.equal(sheetChanged({ location: NO_LOCATION }), true);
});

test("a chosen place that no longer exists falls back to all", () => {
  const places = usedLocations([wine({ id: "1", location: "Keller", quantity: 0 }), wine()]);
  // The choice keeps the spelling the sheet shows, so its option stays checked.
  assert.equal(activeLocation(places, "KELLER"), "Keller");
  assert.equal(activeLocation(places, "Regal"), "");
  assert.equal(activeLocation(places, NO_LOCATION), NO_LOCATION);
  assert.equal(activeLocation(places, ""), "");
  // Without any place the choice is hidden, so no place filter may remain.
  assert.equal(activeLocation(usedLocations([wine()]), NO_LOCATION), "");
  assert.equal(activeLocation([], "Keller"), "");
});

test("the row's secondary line ends with the storage place", () => {
  const t = translator("de");
  assert.equal(describeVariant(t, wine({ location: "Keller" })), "2019 · Domaine Fictif · Keller");
  assert.equal(describeVariant(t, wine({ location: null })), "2019 · Domaine Fictif");
  assert.equal(
    describeVariant(t, wine({ vintage: null, producer: null, location: "Keller" })),
    `${t("no_vintage")} · Keller`,
  );
});

test("the more menu offers export to everyone, restore and settings to administrators", () => {
  assert.deepEqual(moreEntries({ hasData: true }), ["export"]);
  assert.deepEqual(moreEntries({ hasData: true, isAdmin: true }), ["export", "restore", "settings"]);
  assert.deepEqual(moreEntries({ isAdmin: true }), ["settings"]);
  assert.deepEqual(moreEntries(), []);
  assert.deepEqual(moreEntries({ hasData: true, canBook: true }), ["stocktake", "export"]);
  assert.deepEqual(moreEntries({ canBook: true }), []);
});

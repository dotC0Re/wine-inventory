// Stocktake (spec B.8.14, V-29): the place list with its age and marks, the
// rows of a place, when a row counts as counted, and the summary of *Finish*.

import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_LOCATION } from "../src/logic.js";
import {
  ALL_PLACES,
  COUNT_DUE_DAYS,
  countRows,
  countSummary,
  countedRow,
  daysSince,
  placeStatus,
  stocktakePlaces,
} from "../src/stocktake.js";

const NOW = Date.parse("2026-12-09T12:00:00Z");
const ago = (days) => new Date(NOW - days * 86_400_000).toISOString();

const wines = [
  { id: "a", name: "Riesling", vintage: 2022, location: "Keller", quantity: 6, counted_at: ago(10) },
  { id: "b", name: "Barolo", vintage: 2016, location: "Keller", quantity: 2, counted_at: ago(40) },
  { id: "c", name: "Barolo", vintage: 2013, location: "keller", quantity: 0, counted_at: null },
  { id: "d", name: "Crémant", vintage: null, location: "Kühlschrank", quantity: 1, counted_at: null },
  { id: "e", name: "Rosé", vintage: 2024, location: null, quantity: 3, counted_at: ago(200) },
];

test("days since a count are whole days, never negative", () => {
  assert.equal(daysSince(ago(3.5), NOW), 3);
  assert.equal(daysSince(new Date(NOW + 60_000).toISOString(), NOW), 0);
  assert.equal(daysSince("not a time", NOW), null);
});

test("a place is as old as its oldest count of a wine in stock", () => {
  const cellar = placeStatus(wines, "KELLER", NOW);
  assert.deepEqual(cellar, { place: "KELLER", wines: 2, bottles: 8, days: 40, complete: true, due: false });
});

test("a wine in stock never counted makes the place not fully counted and due", () => {
  const fridge = placeStatus(wines, "Kühlschrank", NOW);
  assert.equal(fridge.complete, false);
  assert.equal(fridge.days, null);
  assert.equal(fridge.due, true);
});

test("a place counted longer ago than the limit is due, at the limit not", () => {
  assert.equal(placeStatus(wines, NO_LOCATION, NOW).due, true);
  const atLimit = [{ id: "x", name: "X", location: "P", quantity: 1, counted_at: ago(COUNT_DUE_DAYS) }];
  assert.equal(placeStatus(atLimit, "P", NOW).due, false);
});

test("a place with nothing in stock is never due", () => {
  const empty = [{ id: "x", name: "X", location: "P", quantity: 0, counted_at: null }];
  assert.deepEqual(placeStatus(empty, "P", NOW), {
    place: "P",
    wines: 0,
    bottles: 0,
    days: null,
    complete: true,
    due: false,
  });
});

test("the place list has every place in use, Without place and All places", () => {
  const places = stocktakePlaces(wines, NOW).map((status) => status.place);
  assert.deepEqual(places, ["Keller", "Kühlschrank", NO_LOCATION, ALL_PLACES]);
  const all = stocktakePlaces(wines, NOW).at(-1);
  assert.equal(all.wines, 4);
  assert.equal(all.due, true);
});

test("Without place is left out when every wine in stock has a place", () => {
  const placed = wines.filter((wine) => wine.location);
  assert.ok(!stocktakePlaces(placed, NOW).some((status) => status.place === NO_LOCATION));
});

test("the rows of a place are its wines in stock by name and vintage", () => {
  assert.deepEqual(
    countRows(wines, "Keller").map((wine) => wine.id),
    ["b", "a"],
  );
  assert.deepEqual(
    countRows(wines, "Keller", { showEmpty: true }).map((wine) => wine.id),
    ["c", "b", "a"],
  );
  assert.deepEqual(
    countRows(wines, "Keller", { keep: new Set(["c"]) }).map((wine) => wine.id),
    ["c", "b", "a"],
  );
  assert.equal(countRows(wines, ALL_PLACES).length, 4);
});

test("a row is counted while the wine carries the time of that count", () => {
  const result = { expected: 6, counted: 5, countedAt: ago(10) };
  assert.equal(countedRow(wines[0], result), result);
  assert.equal(countedRow({ ...wines[0], counted_at: ago(1) }, result), null);
  assert.equal(countedRow(wines[0], undefined), null);
});

test("the summary counts the wines and the bottles taken off and added", () => {
  const results = new Map([
    ["a", { expected: 6, counted: 6 }],
    ["b", { expected: 2, counted: 1 }],
    ["d", { expected: 1, counted: 3 }],
  ]);
  assert.deepEqual(countSummary(results, ["a", "b", "d", "e"]), {
    counted: 3,
    total: 4,
    corrected: 2,
    minus: 1,
    plus: 2,
  });
  assert.deepEqual(countSummary(new Map(), ["a"]), { counted: 0, total: 1, corrected: 0, minus: 0, plus: 0 });
});

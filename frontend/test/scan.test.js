// Scan to take (spec B.8.14, V-26): when the scan is offered, how the answer's
// candidates become the sheet, and what *Search* and *Take one* use.

import assert from "node:assert/strict";
import { test } from "node:test";
import { canScan, canTake, scanCandidates, scanOutcome, scanQuery } from "../src/scan.js";

const wines = [
  { id: "a", name: "Barolo", quantity: 3 },
  { id: "b", name: "Barolo", quantity: 1 },
  { id: "z", name: "Barolo", quantity: 0 },
];
const candidate = (wineId, extra = {}) => ({
  wine_id: wineId,
  kind: "similar",
  same_vintage: true,
  ...extra,
});

test("the scan needs a primary AI entity that reads photos", () => {
  assert.equal(canScan(null), false);
  assert.equal(canScan({ ai_entity: "ai_task.x", photo: { primary: false } }), false);
  assert.equal(canScan({ ai_entity: null, photo: { primary: true } }), false);
  assert.equal(canScan({ ai_entity: "ai_task.x", photo: { primary: true } }), true);
});

test("candidates keep the server's order and drop wines that are gone", () => {
  const item = {
    candidates: [candidate("b", { same_vintage: false }), candidate("gone"), candidate("a")],
  };
  assert.deepEqual(
    scanCandidates(item, wines).map(({ wine, sameVintage }) => [wine.id, sameVintage]),
    [
      ["b", false],
      ["a", true],
    ],
  );
  assert.deepEqual(scanCandidates({}, wines), []);
});

test("one candidate in stock and no other shows the wine at once", () => {
  const outcome = scanOutcome({ candidates: [candidate("a")] }, wines);
  assert.equal(outcome.kind, "wine");
  assert.equal(outcome.wine.id, "a");
});

test("several candidates, or one in stock beside zero stock, show the list", () => {
  assert.equal(scanOutcome({ candidates: [candidate("a"), candidate("b")] }, wines).kind, "list");
  const mixed = scanOutcome({ candidates: [candidate("a"), candidate("z")] }, wines);
  assert.equal(mixed.kind, "list");
  assert.equal(mixed.candidates.length, 2);
});

test("no candidate in stock means not in the stock", () => {
  assert.equal(scanOutcome({ candidates: [candidate("z")] }, wines).kind, "none");
  assert.equal(scanOutcome({ candidates: [] }, wines).kind, "none");
  assert.equal(scanOutcome(null, wines).kind, "none");
});

test("Search uses the recognized name, else the producer", () => {
  assert.equal(scanQuery({ wine: { name: " Barolo ", producer: "Vietti" } }), "Barolo");
  assert.equal(scanQuery({ wine: { name: null, producer: "Vietti" } }), "Vietti");
  assert.equal(scanQuery({}), "");
});

test("Take one needs a bottle and the right to book", () => {
  assert.equal(canTake({ quantity: 1 }, true), true);
  assert.equal(canTake({ quantity: 0 }, true), false);
  assert.equal(canTake({ quantity: 2 }, false), false);
});

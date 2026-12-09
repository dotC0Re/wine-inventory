// What shall we open? (spec B.8.14, V-27): the panel's request, the joining
// with the wines, the words of the reasons, and the store call against the
// in-memory server.

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import { translator } from "../src/i18n.js";
import { WINE_TYPES } from "../src/logic.js";
import { InventoryStore } from "../src/store.js";
import {
  MAX_EXCLUDE,
  canSuggest,
  reasonText,
  reasonsLine,
  sinceText,
  suggestPayload,
  suggestionResults,
  toggleChosenTag,
  typesInStock,
} from "../src/suggest.js";
import { startClock, stopClock, wait } from "./clock.js";

globalThis.document = Object.assign(new EventTarget(), { visibilityState: "visible" });

beforeEach(startClock);
afterEach(stopClock);

const en = translator("en");
const de = translator("de");

test("the button needs a bottle in stock", () => {
  assert.equal(canSuggest(null), false);
  assert.equal(canSuggest({ summary: { bottles: 0 } }), false);
  assert.equal(canSuggest({ summary: { bottles: 1 } }), true);
});

test("the payload asks for three and carries only the choices made", () => {
  assert.deepEqual(suggestPayload(), { count: 3 });
  assert.deepEqual(suggestPayload({ wineType: "red", tags: ["Gäste"], exclude: ["a"] }), {
    count: 3,
    wine_type: "red",
    tags: ["Gäste"],
    exclude: ["a"],
  });
  const many = Array.from({ length: MAX_EXCLUDE + 5 }, (_, index) => `w${index}`);
  const sent = suggestPayload({ exclude: many }).exclude;
  assert.equal(sent.length, MAX_EXCLUDE);
  assert.equal(sent.at(-1), "w54", "the newest shown are kept");
});

test("type chips list only the types with free bottles, in the panel's order", () => {
  const wines = [
    { wine_type: "white", quantity: 2, reserved: 0 },
    { wine_type: "red", quantity: 1, reserved: 0 },
    { wine_type: "rose", quantity: 1, reserved: 1 },
    { wine_type: "sparkling", quantity: 0, reserved: 0 },
  ];
  assert.deepEqual(typesInStock(wines, WINE_TYPES), ["red", "white"]);
});

test("a tag is chosen and unchosen whatever its spelling", () => {
  assert.deepEqual(toggleChosenTag([], "Gäste"), ["Gäste"]);
  assert.deepEqual(toggleChosenTag(["Gäste"], "gäste"), []);
});

test("suggestions are joined with the current wines; a vanished wine is left out", () => {
  const wines = [{ id: "a", name: "A" }];
  const joined = suggestionResults([{ wine_id: "a" }, { wine_id: "gone" }], wines);
  assert.deepEqual(
    joined.map((item) => item.wine.name),
    ["A"],
  );
});

test("the time since the last bottle reads naturally", () => {
  assert.equal(sinceText(en, 0), "today");
  assert.equal(sinceText(en, 1), "yesterday");
  assert.equal(sinceText(en, 12), "12 days ago");
  assert.equal(sinceText(en, 44), "44 days ago");
  assert.equal(sinceText(en, 45), "1 month ago");
  assert.equal(sinceText(en, 150), "5 months ago");
  assert.equal(sinceText(en, 730), "2 years ago");
  assert.equal(sinceText(de, 150), "vor 5 Monaten");
});

test("every reason code has words in both languages", () => {
  const reasons = [
    { code: "past_window", drink_until: 2024 },
    { code: "due_soon", drink_until: 2026 },
    { code: "ready", drink_from: 2021 },
    { code: "no_window" },
    { code: "last_drunk", days: 150 },
    { code: "never_drunk" },
    { code: "bottles", count: 6 },
  ];
  assert.deepEqual(
    reasons.map((reason) => reasonText(en, reason)),
    [
      "Past its window since 2024",
      "Window ends 2026",
      "Ready since 2021",
      "No drinking window",
      "Last opened 5 months ago",
      "Not opened yet",
      "6 bottles left",
    ],
  );
  for (const reason of reasons) assert.notEqual(reasonText(de, reason), "");
  assert.equal(reasonText(en, { code: "something_new" }), "");
});

test("at most two reasons are shown", () => {
  const line = reasonsLine(en, [
    { code: "ready", drink_from: 2021 },
    { code: "never_drunk" },
    { code: "bottles", count: 6 },
  ]);
  assert.equal(line, "Ready since 2021 · Not opened yet");
});

test("the store asks the stand-in server and gets ready wines, the urgent first", async () => {
  const server = new MockServer({
    wines: [
      { name: "Late", quantity: 2, drink_from: 2020, drink_until: 2040 },
      { name: "Past", quantity: 1, drink_from: 2000, drink_until: 2005 },
      { name: "Young", quantity: 4, drink_from: 2100, drink_until: 2120 },
    ],
    year: 2026,
  });
  const connection = new MockConnection(server, { id: "dev", is_admin: false }, { latency: 2 });
  const store = new InventoryStore(() => {});
  store.setHass({ connection });
  store.attach();
  await wait(40);
  try {
    const answer = await store.suggest(suggestPayload());
    const names = suggestionResults(answer.suggestions, store.data.wines).map(
      (item) => item.wine.name,
    );
    assert.deepEqual(names, ["Past", "Late"]);
    const others = await store.suggest(suggestPayload({ exclude: [store.data.wines[0].id] }));
    assert.ok(others.suggestions.every((item) => item.wine_id !== store.data.wines[0].id));
  } finally {
    store.detach();
  }
});

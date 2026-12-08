// The pure parts of the editor's sections: "Complete with AI" and open bottles.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  enrichSelection,
  suggestionLabels,
  suggestionText,
  toggleChosen,
} from "../src/editor-enrich-view.js";
import { isOpenedConflict, recordLine } from "../src/editor-opened-view.js";

const t = Object.assign((key, params) => (params ? `${key}:${JSON.stringify(params)}` : key), {
  lang: "en",
  count: (key, count) => `${key}#${count}`,
});

test("a suggested value is shown as words: empty, type, window, text", () => {
  assert.equal(suggestionText(t, "region", null), "enrich_empty_value");
  assert.equal(suggestionText(t, "wineType", "red"), "type_red");
  assert.equal(suggestionText(t, "window", { from: 2026, until: 2032 }), "2026–2032");
  assert.equal(suggestionText(t, "grape", "Riesling"), "Riesling");
  assert.deepEqual(Object.keys(suggestionLabels(t)), [
    "producer",
    "wineType",
    "window",
    "region",
    "grape",
  ]);
});

test("the selection starts with the rows the diff checks and keeps reason and hint", () => {
  const form = {
    producer: "",
    wineType: "red",
    drinkFrom: "",
    drinkUntil: "",
    region: "Mosel",
    grape: "",
  };
  const result = {
    suggestions: { producer: "Egon", wine_type: "red", region: "Rheingau", grape: "Riesling" },
    reason: "  fits\n well ",
    hint: { style: "Riesling", drink_from: 2026, drink_until: 2030, fits: false },
  };
  const selection = enrichSelection(form, result, "AI");
  assert.equal(selection.entity, "AI");
  assert.equal(selection.reason, "fits well");
  assert.equal(selection.hint.differs, true);
  const fields = selection.rows.map((row) => row.field);
  assert.ok(fields.includes("producer") && fields.includes("grape"));
  // A row with a current value is shown, but not checked.
  assert.equal(selection.chosen.has("region"), false);
  assert.equal(selection.chosen.has("grape"), true);
});

test("a result without suggestions gives an empty selection", () => {
  const selection = enrichSelection({}, null, "");
  assert.deepEqual(selection.rows, []);
  assert.equal(selection.chosen.size, 0);
  assert.equal(selection.hint, null);
});

test("toggling a field leaves the old selection untouched", () => {
  const first = { rows: [], chosen: new Set(["grape"]), entity: "AI" };
  const on = toggleChosen(first, "region", true);
  assert.deepEqual([...on.chosen], ["grape", "region"]);
  assert.deepEqual([...first.chosen], ["grape"]);
  const off = toggleChosen(on, "grape", false);
  assert.deepEqual([...off.chosen], ["region"]);
  assert.equal(off.entity, "AI");
});

test("an open record names itself for both of its buttons", () => {
  const wine = { wine_type: "white" };
  const record = { id: "o1", opened_at: "2020-01-01T12:00:00Z", note: "with friends" };
  const line = recordLine(t, wine, record, "UTC");
  assert.ok(line.date.length > 0);
  assert.ok(line.days.startsWith("opened_label"));
  assert.ok(line.label.startsWith(`${line.date}, ${line.days}, ${line.state}`));
  assert.ok(line.label.endsWith(", with friends"));
  assert.equal(line.item.record, record);
  const plain = recordLine(t, wine, { ...record, note: null }, "UTC");
  assert.ok(!plain.label.includes("with friends"));
});

test("only a conflict or a record that is gone keeps the editor open", () => {
  assert.equal(isOpenedConflict({ code: "conflict" }), true);
  assert.equal(isOpenedConflict({ code: "invalid", key: "opened_not_found" }), true);
  assert.equal(isOpenedConflict({ code: "invalid", key: "other" }), false);
});

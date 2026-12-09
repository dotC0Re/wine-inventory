import assert from "node:assert/strict";
import { test } from "node:test";
import { inspectExport } from "../src/backup.js";
import {
  centsToInput,
  formatEurosRounded,
  formatSize,
  parseEuro,
  parseInteger,
} from "../src/format.js";

test("whole numbers are parsed strictly", () => {
  assert.equal(parseInteger(" 12 ", 1, 1000), 12);
  for (const text of ["", "-1", "1.5", "1,5", "1e3", "abc", "1001", "0"]) {
    assert.equal(parseInteger(text, 1, 1000), null, text);
  }
});

test("amounts take a decimal comma and at most two decimals", () => {
  assert.deepEqual(parseEuro("12,5"), { cents: 1250 });
  assert.deepEqual(parseEuro("12.05 €"), { cents: 1205 });
  assert.deepEqual(parseEuro("0,29"), { cents: 29 });
  assert.deepEqual(parseEuro("100000"), { cents: 10_000_000 });
  for (const text of ["1.000", "1.000,50", "12,345", "-1", ",5", "zwölf", "100000,01"]) {
    assert.deepEqual(parseEuro(text), { error: true }, text);
  }
});

test("no value and zero are different", () => {
  assert.deepEqual(parseEuro(""), { cents: null });
  assert.deepEqual(parseEuro("0"), { cents: 0 });
  assert.equal(centsToInput(null, "de"), "");
  assert.equal(centsToInput(0, "de"), "0");
});

test("values and sizes are formatted for the language", () => {
  assert.equal(centsToInput(1205, "de"), "12,05");
  assert.equal(centsToInput(1205, "en"), "12.05");
  assert.equal(formatEurosRounded(97960, "de").replace(/\s/g, " "), "980 €");
  assert.equal(formatEurosRounded(97960, "en"), "€980");
  assert.equal(formatSize(750, "de"), "0,75 l");
  assert.equal(formatSize(375, "en"), "0.375 l");
});

test("only exports in format 7 and 8 are offered for restore", () => {
  for (const version of [7, 8]) {
    const text = JSON.stringify({ format_version: version, wines: [{ quantity: 2 }, { quantity: 0 }] });
    assert.deepEqual(inspectExport(text), { wines: 2, bottles: 2 }, "format " + version);
  }
  for (const bad of ["", "[]", "null", '{"format_version":9,"wines":[]}', '{"format_version":8}']) {
    assert.equal(inspectExport(bad), null, bad);
  }
  // An export from before the baseline (E-20) is named, so the panel can say what to do.
  assert.deepEqual(inspectExport('{"format_version":6,"wines":[]}'), { tooOld: 6 });
  assert.deepEqual(inspectExport('{"format_version":1,"wines":[]}'), { tooOld: 1 });
  assert.equal(inspectExport('{"format_version":0,"wines":[]}'), null);
  assert.equal(inspectExport('{"format_version":6}'), null);
});

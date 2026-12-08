import assert from "node:assert/strict";
import { test } from "node:test";
import { SERVER_CODES, errorText, toInventoryError } from "../src/errors.js";
import { STRINGS, languageFor, translator } from "../src/i18n.js";
import { DIRECTIONS } from "../src/acquisition.js";
import { RANGE_NAMES, STATUSES } from "../src/climate.js";
import { ORIGIN_TYPES, REASONS } from "../src/consumption.js";
import { WINE_TYPES } from "../src/logic.js";
import { SCOPES, SORT_ORDERS } from "../src/main-view.js";
import { PRESERVATIONS, STATES } from "../src/opened.js";
import { VIEWS } from "../src/period.js";
import { MATURITY_ORDER } from "../src/stock-stats.js";

const placeholders = (text) => (text.match(/\{\w+\}/g) ?? []).sort();

test("German and English have the same texts and placeholders", () => {
  assert.deepEqual(Object.keys(STRINGS.de).sort(), Object.keys(STRINGS.en).sort());
  for (const [key, text] of Object.entries(STRINGS.de)) {
    assert.deepEqual(placeholders(text), placeholders(STRINGS.en[key]), key);
  }
});

test("German for German, otherwise English", () => {
  assert.equal(languageFor("de"), "de");
  assert.equal(languageFor("de-CH"), "de");
  assert.equal(languageFor("fr"), "en");
  assert.equal(languageFor(undefined), "en");
});

test("every error code has its own message", () => {
  for (const lang of ["de", "en"]) {
    const t = translator(lang);
    for (const code of SERVER_CODES) {
      const text = errorText(t, toInventoryError({ code, message: "" }));
      assert.equal(text, STRINGS[lang][`server_${code}`], `${lang} ${code}`);
    }
  }
});

test("errors of Home Assistant and of the library are recognised", () => {
  const code = (raw) => toInventoryError(raw).code;
  assert.equal(code(3), "connection_lost");
  assert.equal(code({ type: "result", success: false, error: { code: 3 } }), "connection_lost");
  assert.equal(code({ code: "unauthorized" }), "forbidden");
  assert.equal(code({ code: "invalid_format" }), "invalid_input");
  assert.equal(code({ code: "unknown_command" }), "not_loaded");
  assert.equal(code({ code: "toString" }), "unknown");
  assert.equal(code(new Error("boom")), "unknown");
});

test("placeholders are filled once and stay plain text", () => {
  const t = translator("en");
  assert.equal(t("toast_saved", { wine: "<b>{stock}</b>" }), "Saved: <b>{stock}</b>.");
  // A placeholder without a value is left as it is.
  assert.equal(t("toast_saved"), "Saved: {wine}.");
});

test("every key the panel builds from a list of values has a text", () => {
  // The literal keys are checked by scanning the sources (period.test.js);
  // these are put together at run time, as `reason_${reason}`.
  const families = [
    [WINE_TYPES, ["type_", "opened_type_"]],
    [MATURITY_ORDER, ["status_"]],
    [REASONS, ["reason_", "reason_inline_", "consumption_summary_"]],
    [ORIGIN_TYPES, ["origin_type_", "origin_source_", "origin_summary_", "origin_line_"]],
    [DIRECTIONS, ["dir_"]],
    [VIEWS, ["view_"]],
    [SCOPES, ["filter_"]],
    [SORT_ORDERS, ["sort_"]],
    [STATUSES, ["climate_status_"]],
    [RANGE_NAMES, ["climate_range_", "climate_period_", "climate_from_"]],
    [STATES, ["opened_state_"]],
    [PRESERVATIONS, ["opened_preservation_", "opened_hint_"]],
  ];
  const missing = [];
  for (const [values, prefixes] of families) {
    for (const prefix of prefixes) {
      for (const value of values) if (!STRINGS.en[prefix + value]) missing.push(prefix + value);
    }
  }
  assert.deepEqual(missing, []);
});

test("a count picks the singular or the plural text", () => {
  const text = (lang, count) =>
    translator(lang).count("delete_text_history", count, { wine: "Merlot" });
  assert.equal(text("en", 1), "Merlot leaves the catalog. Its history (1 entry) is kept.");
  assert.equal(text("en", 3), "Merlot leaves the catalog. Its history (3 entries) is kept.");
  assert.equal(text("de", 0), "Merlot verlässt den Katalog. Die Historie (0 Einträge) bleibt erhalten.");
});

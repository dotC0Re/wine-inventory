import assert from "node:assert/strict";
import { test } from "node:test";
import { SERVER_CODES, errorText, toInventoryError } from "../src/errors.js";
import { STRINGS, languageFor, translator } from "../src/i18n.js";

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
});

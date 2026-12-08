import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { errorText, toInventoryError, toLoadError } from "../src/errors.js";
import { STRINGS, translator } from "../src/i18n.js";

const wsError = (code, translation_key, translation_placeholders, message = "English text.") => ({
  code,
  message,
  translation_key,
  translation_domain: "wine_inventory",
  translation_placeholders,
});

test("the translation of the server is read from the error", () => {
  const error = toInventoryError(wsError("invalid_input", "text_too_long", { field: "note", max: 500 }));
  assert.equal(error.code, "invalid_input");
  assert.equal(error.key, "text_too_long");
  assert.deepEqual(error.placeholders, { field: "note", max: 500 });
  assert.equal(error.detail, "English text.");
});

test("a result message wraps the same fields", () => {
  const error = toInventoryError({ success: false, error: wsError("conflict", "conflict", null) });
  assert.equal(error.key, "conflict");
  assert.deepEqual(error.placeholders, {});
});

test("errors without a translation have an empty key", () => {
  const error = toInventoryError({ code: "invalid_input", message: "Oops." });
  assert.equal(error.key, "");
  assert.deepEqual(error.placeholders, {});
  assert.equal(toInventoryError(3).key, "");
});

test("a load error keeps the translation of not_found", () => {
  const error = toLoadError(wsError("not_found", "not_loaded", null));
  assert.equal(error.code, "not_loaded");
  assert.equal(error.key, "not_loaded");
});

test("field names and numbers are localised", () => {
  const error = toInventoryError(
    wsError("invalid_input", "invalid_integer", { field: "bottle_size_ml", min: 50, max: 30000 }),
  );
  assert.equal(
    errorText(translator("en"), error),
    "Bottle size: whole number from 50 to 30000 required.",
  );
  assert.equal(
    errorText(translator("de"), error),
    "Flaschengröße: ganze Zahl von 50 bis 30000 erforderlich.",
  );
});

test("the English server message is not appended to a translated text", () => {
  const error = toInventoryError(
    wsError("invalid_input", "quantity_below_zero", { quantity: 0 }, "Not enough bottles: the stock is 0."),
  );
  assert.equal(errorText(translator("de"), error), "Nicht genug Flaschen. Der Bestand ist 0.");
  assert.equal(errorText(translator("en"), error), "Not enough bottles. The stock is 0.");
});

test("names, counts and kinds of object are filled in", () => {
  const t = translator("de");
  const ambiguous = toInventoryError(wsError("invalid_input", "name_ambiguous", { name: "Rot", count: 2 }));
  assert.equal(
    errorText(t, ambiguous),
    "2 Varianten passen zu Rot. Bitte die Wein-ID verwenden oder den Jahrgang ergänzen.",
  );
  const object = toInventoryError(wsError("invalid_input", "object_required", { subject: "change" }));
  assert.equal(errorText(t, object), "Änderung: Objekt erforderlich.");
});

test("the position of a wine in a backup is put in front", () => {
  const error = toInventoryError(
    wsError("invalid_input", "control_characters", { field: "name", position: 3 }),
  );
  assert.equal(errorText(translator("en"), error), "Wine 3: Name: control characters are not allowed.");
  assert.equal(errorText(translator("de"), error), "Wein 3: Name: Steuerzeichen sind nicht erlaubt.");

  const twice = toInventoryError(wsError("invalid_input", "duplicate_wine_id", { position: 2 }));
  assert.equal(errorText(translator("en"), twice), "Wine 2: the ID occurs more than once.");
});

test("the position of a log entry in a backup names the entry, not a wine", () => {
  const error = (detail) =>
    toInventoryError(
      wsError("invalid_input", "invalid_integer", { field: "count", min: 1, max: 1000, position: 4 }, detail),
    );
  assert.equal(
    errorText(translator("en"), error("Consumption entry 4: Count: whole number.")),
    "Consumption entry 4: Number of bottles: whole number from 1 to 1000 required.",
  );
  assert.match(errorText(translator("de"), error("Acquisition entry 4: Count: whole number.")), /^Zugangseintrag 4: /);
  assert.match(errorText(translator("en"), error("Archived wine 4: Count: whole number.")), /^Archived wine 4: /);
  // A wine, and a message the panel does not know, keep "Wine".
  assert.match(errorText(translator("en"), error("Wine 4: Count: whole number.")), /^Wine 4: /);
  assert.match(errorText(translator("en"), error("English text.")), /^Wine 4: /);
});

test("the placeholder log of the server decides the list (F-135)", () => {
  const error = (log) =>
    toInventoryError(
      wsError("invalid_input", "invalid_integer", { field: "count", min: 1, max: 1000, position: 5, log }, "English text."),
    );
  assert.match(errorText(translator("en"), error("consumption")), /^Consumption entry 5: /);
  assert.match(errorText(translator("de"), error("acquisition")), /^Zugangseintrag 5: /);
  assert.match(errorText(translator("en"), error("archive")), /^Archived wine 5: /);
  assert.match(errorText(translator("en"), error("wine")), /^Wine 5: /);
});

test("an import error names the item", () => {
  const error = toInventoryError(
    wsError("invalid_input", "invalid_integer", { field: "quantity", min: 1, max: 1000, item: 2 }),
  );
  assert.equal(
    errorText(translator("en"), error),
    "Wine 2: Quantity: whole number from 1 to 1000 required.",
  );
  const duplicate = toInventoryError(wsError("duplicate", "duplicate", { item: 3 }));
  assert.equal(
    errorText(translator("de"), duplicate),
    "Wein 3: Ein Wein mit denselben Angaben ist bereits vorhanden.",
  );
});

test("every stage 2 error key has a text in both languages", () => {
  const keys = [
    ...["ai_unavailable", "ai_answer_unusable", "ai_not_configured", "fallback_not_configured"],
    ...["photo_not_supported", "text_too_long", "image_invalid", "image_too_large", "not_a_label"],
  ];
  for (const lang of ["en", "de"]) {
    for (const key of keys) assert.ok(STRINGS[lang][`exc_${key}`], `${lang} ${key}`);
    for (const field of ["text", "images", "ai_entity", "items", "add", "fields"]) {
      assert.ok(STRINGS[lang][`fieldname_${field}`], `${lang} ${field}`);
    }
  }
  const tooLong = toInventoryError(
    wsError("invalid_input", "text_too_long", { field: "text", max: 65536 }),
  );
  assert.equal(errorText(translator("de"), tooLong), "Text: höchstens 65536 Zeichen.");
});

test("an unknown field name is shown as sent", () => {
  const error = toInventoryError(wsError("invalid_input", "field_required", { field: "mystery" }));
  assert.equal(errorText(translator("en"), error), "mystery: required.");
});

test("codes with their own panel text keep it", () => {
  for (const [code, key] of [
    ["conflict", "conflict"],
    ["duplicate", "duplicate"],
    ["forbidden", "forbidden"],
    ["undo_unavailable", "undo_unavailable"],
    ["storage_error", "storage_error"],
    ["not_found", "wine_not_found"],
  ]) {
    const error = toInventoryError(wsError(code, key, null));
    assert.equal(errorText(translator("de"), error), STRINGS.de[`server_${code}`], code);
  }
});

test("an unknown key falls back to the code text and the English message", () => {
  const error = toInventoryError(wsError("invalid_input", "brand_new_rule", { x: 1 }, "Brand new rule."));
  assert.equal(
    errorText(translator("en"), error),
    "Invalid input. Nothing was changed. Server message: Brand new rule.",
  );
  assert.equal(
    errorText(translator("de"), error),
    "Ungültige Eingabe. Es wurde nichts geändert. Meldung des Servers: Brand new rule.",
  );
});

test("the panel has a text for every translation key of the server", () => {
  const server = JSON.parse(
    readFileSync(
      new URL("../../custom_components/wine_inventory/translations/en.json", import.meta.url),
      "utf-8",
    ),
  );
  // These keys are answered with the text of their error code.
  const byCode = new Set([
    "conflict",
    "data_unavailable",
    "duplicate",
    "forbidden",
    "not_loaded",
    "storage_error",
    "undo_unavailable",
    "wine_not_found",
  ]);
  const placeholders = (text) => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const [key, { message }] of Object.entries(server.exceptions)) {
    if (byCode.has(key)) continue;
    for (const lang of ["en", "de"]) {
      const text = STRINGS[lang][`exc_${key}`];
      assert.ok(text, `${lang} exc_${key}`);
      // The panel adds the position itself where the server only sends it.
      assert.deepEqual(placeholders(text), placeholders(message), `${lang} exc_${key}`);
    }
  }
});

test("every field and object name of the server is known in both languages", () => {
  const fields = [
    ...["name", "producer", "vintage", "vintage_kind", "wine_type", "bottle_size_ml"],
    ...["quantity", "value_cents", "drink_from", "drink_until", "maturity_source"],
    ...["region", "grape", "note", "location", "added_at", "updated_at", "revision", "wine_id"],
    ...["confirm_duplicate", "confirmed"],
  ];
  for (const lang of ["en", "de"]) {
    for (const field of fields) assert.ok(STRINGS[lang][`fieldname_${field}`], `${lang} ${field}`);
    for (const subject of ["wine", "change", "stored_state"]) {
      assert.ok(STRINGS[lang][`subject_${subject}`], `${lang} ${subject}`);
    }
  }
});

test("every field and object name in the server's source has a text in both languages", () => {
  // `_LABELS` names every field `_field_invalid` can report, `_SUBJECTS` every
  // object of `unknown_fields` and `object_required` (F-163).
  const source = readFileSync(
    new URL("../../custom_components/wine_inventory/inventory.py", import.meta.url),
    "utf-8",
  );
  const keys = (name) => {
    const start = source.indexOf(`\n${name}: Final = {`);
    assert.ok(start >= 0, `${name} not found in inventory.py`);
    const block = source.slice(start, source.indexOf("\n}", start));
    return [...block.matchAll(/^\s+"(\w+)":/gm)].map((match) => match[1]);
  };
  const fields = keys("_LABELS");
  const subjects = keys("_SUBJECTS");
  assert.ok(fields.length > 30 && subjects.length >= 6);
  for (const lang of ["en", "de"]) {
    for (const field of fields) assert.ok(STRINGS[lang][`fieldname_${field}`], `${lang} ${field}`);
    for (const subject of subjects) {
      assert.ok(STRINGS[lang][`subject_${subject}`], `${lang} ${subject}`);
    }
  }
});

test("not_found with the key not_loaded is not_loaded, not a missing wine", () => {
  const error = toInventoryError({ code: "not_found", message: "No.", translation_key: "not_loaded" });
  assert.equal(error.code, "not_loaded");
  assert.equal(toInventoryError({ code: "not_found", translation_key: "wine_not_found" }).code, "not_found");
  for (const lang of ["en", "de"]) {
    const t = translator(lang);
    assert.ok(errorText(t, error).length > 0);
    assert.notEqual(errorText(t, error), errorText(t, toInventoryError({ code: "not_found" })));
  }
});

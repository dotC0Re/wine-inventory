// The wine form: the conversion between a stored wine and the fields the
// dialogs edit, validation into server fields, merging after a conflict. No
// DOM access. The server validates everything again; this only gives early
// feedback.
//
// Parity: the limits below (160 characters for text fields, 500 for the note,
// 1900 to 2200 for years, 50 to 30,000 ml, 1 to 1,000 bottles) are those of
// `model.py` and `validation.py`. Lengths count code points, as Python does.
// A limit changed there must change here, or the panel would reject what the
// server accepts, or the other way round.

import { centsToInput, parseEuro, parseInteger } from "./format.js";
import { identityKey } from "./identity.js";
import { addTag, sortTags } from "./tags.js";

export const DEFAULT_SIZE_ML = 750;
export const COMMON_SIZES_ML = [187, 200, 375, 500, 620, 750, 1000, 1500, 3000, 6000];
export const CUSTOM_SIZE = "custom";

export const MAX_LOCATION_CHARS = 60;

/**
 * Form fields that only make sense together when rebasing after a conflict:
 * a group is taken over from the server only if the user touched none of it
 * (`rebaseForm`). The same grouping for the server's field names is
 * `FIELD_GROUPS`.
 */
const FORM_GROUPS = [
  ["name"],
  ["producer"],
  ["vintage", "vintageKind"],
  ["size", "customSize"],
  ["wineType"],
  ["value"],
  ["drinkFrom", "drinkUntil"],
  ["region"],
  ["grape"],
  ["note"],
  ["location"],
  ["tags"],
];

/**
 * Server fields that are always sent together, because they depend on each
 * other (vintage and its kind, a drinking window and its source). A change to
 * one sends the whole group (`changedFields`).
 */
const FIELD_GROUPS = [
  ["name"],
  ["producer"],
  ["vintage", "vintage_kind"],
  ["bottle_size_ml"],
  ["wine_type"],
  ["value_cents"],
  ["drink_from", "drink_until", "maturity_source"],
  ["region"],
  ["grape"],
  ["note"],
  ["location"],
  ["tags"],
];

export function emptyForm() {
  return {
    name: "",
    producer: "",
    vintage: "",
    vintageKind: "unknown",
    quantity: "1",
    size: String(DEFAULT_SIZE_ML),
    customSize: "",
    wineType: "unknown",
    value: "",
    drinkFrom: "",
    drinkUntil: "",
    region: "",
    grape: "",
    note: "",
    location: "",
    tags: [],
    /** What is typed into the tag field and not yet a chip. */
    tagInput: "",
  };
}

export function formFromWine(wine, lang) {
  const common = COMMON_SIZES_ML.includes(wine.bottle_size_ml);
  return {
    name: wine.name,
    producer: wine.producer ?? "",
    vintage: wine.vintage === null ? "" : String(wine.vintage),
    vintageKind: wine.vintage_kind,
    size: common ? String(wine.bottle_size_ml) : CUSTOM_SIZE,
    customSize: common ? "" : String(wine.bottle_size_ml),
    wineType: wine.wine_type,
    value: centsToInput(wine.value_cents, lang),
    drinkFrom: wine.drink_from === null ? "" : String(wine.drink_from),
    drinkUntil: wine.drink_until === null ? "" : String(wine.drink_until),
    region: wine.region ?? "",
    grape: wine.grape ?? "",
    note: wine.note ?? "",
    location: wine.location ?? "",
    tags: sortTags(wine.tags ?? []),
    tagInput: "",
  };
}

/**
 * The add form for a new vintage of an existing wine (spec B.12, V-01): master
 * data, the storage place and the tags are taken over, the vintage is left empty, the
 * quantity is 1. Note, value, drinking window and its source describe the old
 * bottles and are not copied.
 */
export function newVintageForm(wine, lang) {
  return {
    ...emptyForm(),
    ...formFromWine(wine, lang),
    vintage: "",
    vintageKind: "unknown",
    quantity: "1",
    value: "",
    drinkFrom: "",
    drinkUntil: "",
    note: "",
  };
}

/** Applies one input, keeping vintage and vintage kind consistent. */
export function updateForm(form, field, value) {
  const next = { ...form, [field]: value };
  if (field === "vintage") {
    if (value.trim() !== "") next.vintageKind = "known";
    else if (form.vintageKind === "known") next.vintageKind = "unknown";
  } else if (field === "vintageKind" && value !== "known") {
    next.vintage = "";
  }
  return next;
}

const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]/;

/**
 * Validates a form and converts it into server fields.
 * `baseWine` is the wine being edited; an unchanged drinking window keeps its
 * origin, a new or changed one counts as manual.
 * Returns {fields, quantity, errors}; errors maps form fields to message keys.
 */
export function parseForm(form, { withQuantity = false, baseWine = null } = {}) {
  const errors = {};
  const text = (field, limit, { required = false } = {}) => {
    const value = form[field].trim();
    if (required && value === "") errors[field] = "error_name_required";
    else if ([...value].length > limit) errors[field] = "error_too_long";
    else if (CONTROL_CHARS.test(value)) errors[field] = "error_control_chars";
    return value === "" ? null : value;
  };
  const year = (field) => {
    if (form[field].trim() === "") return null;
    const value = parseInteger(form[field], 1900, 2200);
    if (value === null) errors[field] = "error_year";
    return value;
  };

  const name = text("name", 160, { required: true }) ?? "";
  const producer = text("producer", 160);
  const region = text("region", 160);
  const grape = text("grape", 160);
  const location = text("location", MAX_LOCATION_CHARS);
  if (errors.location === "error_too_long") errors.location = "error_location_too_long";

  // A tag still in the field counts: Save takes it along.
  const typed = addTag(form.tags ?? [], form.tagInput ?? "");
  if (typed.error) errors.tags = typed.error;
  const tags = typed.tags;

  // The note is the one multi-line field.
  const noteText = form.note.replace(/\r\n?/g, "\n").trim();
  if ([...noteText].length > 500) errors.note = "error_note_too_long";
  else if (CONTROL_CHARS.test(noteText.replace(/[\n\t]/g, " "))) {
    errors.note = "error_control_chars";
  }
  const note = noteText === "" ? null : noteText;

  const vintage = year("vintage");
  const vintageKind = form.vintageKind;
  if (vintageKind === "known" && form.vintage.trim() === "") {
    errors.vintage = "error_vintage_required";
  }

  const size =
    form.size === CUSTOM_SIZE
      ? parseInteger(form.customSize, 50, 30000)
      : parseInteger(form.size, 50, 30000);
  if (size === null) errors.customSize = "error_size";

  const euro = parseEuro(form.value);
  if (euro.error) errors.value = "error_value";

  const drinkFrom = year("drinkFrom");
  const drinkUntil = year("drinkUntil");
  const hasFrom = form.drinkFrom.trim() !== "";
  const hasUntil = form.drinkUntil.trim() !== "";
  if (hasFrom !== hasUntil) {
    errors[hasFrom ? "drinkUntil" : "drinkFrom"] = "error_window_incomplete";
  } else if (drinkFrom !== null && drinkUntil !== null && drinkFrom > drinkUntil) {
    errors.drinkUntil = "error_window_order";
  }

  let maturitySource = "unknown";
  if (drinkFrom !== null) {
    const unchanged =
      baseWine && baseWine.drink_from === drinkFrom && baseWine.drink_until === drinkUntil;
    maturitySource = unchanged ? baseWine.maturity_source : "manual";
  }

  let quantity;
  if (withQuantity) {
    quantity = parseInteger(form.quantity, 1, 1000);
    if (quantity === null) errors.quantity = "error_quantity_create";
  }

  return {
    fields: {
      name,
      producer,
      vintage: vintageKind === "known" ? vintage : null,
      vintage_kind: vintageKind,
      wine_type: form.wineType,
      bottle_size_ml: size,
      value_cents: euro.cents ?? null,
      drink_from: drinkFrom,
      drink_until: drinkUntil,
      maturity_source: maturitySource,
      region,
      grape,
      note,
      location,
      tags,
    },
    quantity,
    errors,
  };
}

/** Equal values; lists (tags) are equal when they hold the same items in the same order. */
function sameValue(a, b) {
  return Array.isArray(a) && Array.isArray(b) ? JSON.stringify(a) === JSON.stringify(b) : a === b;
}

/** What a wine holds for a field; a list a wine does not carry yet counts as empty. */
function stored(wine, key) {
  return key === "tags" ? sortTags(wine.tags ?? []) : (wine[key] ?? null);
}

/**
 * Only the fields that differ from the wine, so others' changes survive: Save
 * sends a subset (B.8.1), and a field the user did not touch is left to
 * whatever the server holds now.
 */
export function changedFields(wine, fields) {
  const result = {};
  for (const group of FIELD_GROUPS) {
    // A field the wine does not carry yet counts as empty.
    if (group.some((key) => !sameValue(fields[key], stored(wine, key)))) {
      for (const key of group) result[key] = fields[key];
    }
  }
  return result;
}

/**
 * After a conflict: keep what the user changed, take the server's new values
 * for everything they did not touch.
 */
export function rebaseForm(oldBase, current, newBase) {
  const result = { ...current };
  for (const group of FORM_GROUPS) {
    if (group.every((key) => sameValue(current[key], oldBase[key]))) {
      for (const key of group) result[key] = newBase[key];
    }
  }
  return result;
}

/**
 * Spec B.5.3: if identity or wine type changes while a drinking window exists
 * that the user left as it was, ask what should happen to the window.
 */
export function needsWindowQuestion(wine, fields) {
  if (wine.drink_from === null) return false;
  if (fields.drink_from !== wine.drink_from || fields.drink_until !== wine.drink_until) {
    return false;
  }
  return identityKey(fields) !== identityKey(wine) || fields.wine_type !== wine.wine_type;
}

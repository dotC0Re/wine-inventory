// Domain rules the panel needs: search, filters, sorting, duplicates and the
// conversion between a stored wine and the form that edits it. No DOM access.
// The server validates everything again; this only gives early feedback.

import { centsToInput, parseEuro, parseInteger } from "./format.js";

export const WINE_TYPES = [
  "unknown",
  "red",
  "white",
  "rose",
  "sparkling",
  "dessert",
  "fortified",
  "orange",
  "other",
];

export const DEFAULT_SIZE_ML = 750;
export const COMMON_SIZES_ML = [187, 200, 375, 500, 620, 750, 1000, 1500, 3000, 6000];
export const CUSTOM_SIZE = "custom";

export const PRIORITY_STATUSES = new Set(["due_soon", "past_window"]);

const STATUS_RANK = {
  past_window: 0,
  due_soon: 1,
  ready: 2,
  too_early: 3,
  unknown: 4,
};

// ---------------------------------------------------------------------------
// Text comparison

/**
 * Normalisation for duplicate detection (spec B.5.2). The detour through upper
 * case matches the server's case folding, so that "ß" equals "ss".
 */
export function normalizeIdentity(text) {
  return String(text ?? "")
    .normalize("NFC")
    .toLowerCase()
    .toUpperCase()
    .toLowerCase()
    .replace(/ς/g, "σ")
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();
}

/** Lenient folding for searching: also ignores accents ("chateau" finds "Château"). */
export function foldSearch(text) {
  return normalizeIdentity(String(text ?? "").normalize("NFD").replace(/\p{M}/gu, ""));
}

export function identityKey(wine) {
  return JSON.stringify([
    normalizeIdentity(wine.name),
    normalizeIdentity(wine.producer),
    wine.vintage ?? null,
    wine.bottle_size_ml,
  ]);
}

export function findDuplicates(wines, candidate, excludeId = null) {
  const key = identityKey(candidate);
  return wines.filter((wine) => wine.id !== excludeId && identityKey(wine) === key);
}

/** Every word of the query must occur in name, producer or vintage. */
export function matchesSearch(wine, query) {
  const words = foldSearch(query).split(" ").filter(Boolean);
  if (words.length === 0) return true;
  const haystack = foldSearch(`${wine.name} ${wine.producer ?? ""} ${wine.vintage ?? ""}`);
  return words.every((word) => haystack.includes(word));
}

/**
 * Existing wines resembling what is being typed into the add dialog. A plain
 * substring search over name and producer, deliberately not a fuzzy engine.
 * A typed vintage ranks matching wines first but hides none.
 */
export function findSimilar(wines, { name, producer, vintage }, limit = 5) {
  const typedName = foldSearch(name);
  if (typedName.length < 2) return [];
  const words = typedName.split(" ");
  const typedProducer = foldSearch(producer);
  const score = (wine) => {
    const haystack = foldSearch(`${wine.name} ${wine.producer ?? ""}`);
    const wineName = foldSearch(wine.name);
    const nameHit =
      words.every((word) => haystack.includes(word)) ||
      (wineName.length >= 4 && typedName.includes(wineName));
    if (!nameHit) return 0;
    let points = 1;
    if (wineName === typedName) points += 4;
    if (typedProducer && foldSearch(wine.producer).includes(typedProducer)) points += 2;
    if (vintage !== null && vintage !== undefined && wine.vintage === vintage) points += 1;
    return points;
  };
  return wines
    .map((wine) => ({ wine, points: score(wine) }))
    .filter((entry) => entry.points > 0)
    .sort((a, b) => b.points - a.points || a.wine.name.localeCompare(b.wine.name))
    .slice(0, limit)
    .map((entry) => entry.wine);
}

// ---------------------------------------------------------------------------
// List

/**
 * `scope` is one of all, priority, ready, catalog. Empty stock is hidden except
 * in the catalogue and, in the "all" scope, while searching (spec B.5.1).
 */
export function filterWines(wines, { query = "", scope = "all", wineType = "" }) {
  const searching = query.trim() !== "";
  return wines.filter((wine) => {
    if (wineType && wine.wine_type !== wineType) return false;
    if (scope === "priority") {
      if (wine.quantity === 0 || !PRIORITY_STATUSES.has(wine.status)) return false;
    } else if (scope === "ready") {
      if (wine.quantity === 0 || wine.status !== "ready") return false;
    } else if (scope === "all") {
      if (wine.quantity === 0 && !searching) return false;
    }
    return matchesSearch(wine, query);
  });
}

/** Sort order: name, vintage (oldest first) or priority (spec B.5.3). */
export function sortWines(wines, order, locale = "de-DE") {
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  const nullsLast = (a, b) => {
    if (a === b) return 0;
    if (a === null) return 1;
    if (b === null) return -1;
    return a - b;
  };
  const byName = (a, b) =>
    collator.compare(a.name, b.name) ||
    nullsLast(a.vintage, b.vintage) ||
    collator.compare(a.producer ?? "", b.producer ?? "") ||
    a.bottle_size_ml - b.bottle_size_ml;
  const compare = {
    name: byName,
    vintage: (a, b) => nullsLast(a.vintage, b.vintage) || byName(a, b),
    priority: (a, b) =>
      STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
      nullsLast(a.drink_until, b.drink_until) ||
      byName(a, b),
  }[order];
  return [...wines].sort(compare);
}

// ---------------------------------------------------------------------------
// Forms

/** Form fields that only make sense together when merging or sending. */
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
];

/** Server fields that are always sent together. */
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
  };
}

/**
 * The add form for a new vintage of an existing wine (spec B.12, V-01): master
 * data is taken over, the vintage is left empty, the quantity is 1. Note, value,
 * drinking window and its source describe the old bottles and are not copied.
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
    },
    quantity,
    errors,
  };
}

/** Only the fields that differ from the wine, so others' changes survive. */
export function changedFields(wine, fields) {
  const result = {};
  for (const group of FIELD_GROUPS) {
    if (group.some((key) => fields[key] !== wine[key])) {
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
    if (group.every((key) => current[key] === oldBase[key])) {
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

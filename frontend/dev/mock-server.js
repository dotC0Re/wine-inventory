// In-memory stand-in for the integration's WebSocket API (spec B.8 and B.8.1),
// plus a stand-in for the connection object of Home Assistant. It rejects
// unknown keys, so that a payload that drifts from the contract is noticed.
// For development and tests only; never part of the bundle.
//
// The limits and checks below copy those of `model.py` and `validation.py` by
// hand, as the panel's tests have no Home Assistant to ask. When the server's
// contract changes, change this file with it, or the tests prove the panel
// against a contract that no longer exists. It is a double, not a second
// implementation: it keeps everything in memory.

import { entryDay, entryMonth, isDay, today as localDay, zonedParts } from "../src/dates.js";
import { daysOpen, keepingDays, openedState } from "../src/opened.js";
import { WINE_TYPES } from "../src/logic.js";
import { foldSearch, identityKey, normalizeIdentity } from "../src/identity.js";
import { sampleSuggestions } from "./sample-wines.js";

const PREFIX = "wine_inventory/";
const OPTIONAL_TEXT = { producer: 160, region: 160, grape: 160, note: 500, location: 60 };
const WINE_FIELDS = [
  "name",
  "producer",
  "vintage",
  "vintage_kind",
  "wine_type",
  "bottle_size_ml",
  "quantity",
  "value_cents",
  "drink_from",
  "drink_until",
  "maturity_source",
  "region",
  "grape",
  "note",
  "location",
  "tags",
];
/** Fields `save` takes besides those of a new wine (B.8.9). */
const SAVE_FIELDS = [...WINE_FIELDS, "reserved", "reserved_note"];
const MAX_RESERVED_NOTE = 160;
const MAX_TAGS = 8;
const MAX_TAG_CHARS = 24;
const MAX_OPENED = 50;
const MAX_OPENED_NOTE = 160;
const PRESERVATIONS = ["standard", "gas"];
const REASONS = ["drunk", "gifted", "other"];
const MAX_ENTRIES = 20000;
const MAX_NOTE = 500;
const ORIGIN_TYPES = ["bought", "gift", "other"];
const MAX_ACQUISITIONS = 10000;
const MAX_SOURCE = 100;
const MAX_PRICE_CENTS = 10_000_000;
const MAX_RESTORED_TEXT = 64 * 1024 * 1024;
const SOURCES = ["unknown", "manual", "source_text", "ai_estimate"];

/** [required keys, optional keys] per command. */
const SCHEMAS = {
  list: [[], []],
  suggest: [[], ["count", "wine_type", "tags", "location", "exclude"]],
  subscribe: [[], []],
  create: [["wine"], ["confirm_duplicate", "origin"]],
  save: [["revision", "wine_id", "fields"], ["confirm_duplicate"]],
  adjust: [
    ["wine_id", "delta"],
    ["reason", "note", "source_type", "source", "price_cents", "origin_note", "at"],
  ],
  consumption: [[], ["wine_id"]],
  consumption_update: [["revision", "entry_id", "reason", "note"], ["at", "rating"]],
  consumption_delete: [["revision", "entry_id"], []],
  acquisitions: [[], ["wine_id"]],
  acquisition_add: [
    ["revision", "wine_id", "count", "source_type"],
    ["source", "price_cents", "note", "at"],
  ],
  acquisition_update: [
    ["revision", "entry_id", "source_type"],
    ["source", "price_cents", "note", "at"],
  ],
  acquisition_delete: [["revision", "entry_id"], []],
  acquisition_sources: [[], []],
  tag_rename: [["revision", "from", "to"], []],
  tag_delete: [["revision", "tag"], []],
  open: [["wine_id"], ["withdraw", "preservation", "note", "opened_at"]],
  opened_update: [["revision", "entry_id", "preservation"], ["note", "opened_at"]],
  opened_finish: [["revision", "entry_id"], []],
  history: [
    [],
    [
      ...["year", "start", "end", "reason", "wine_id", "query", "user_id", "before", "limit"],
      ...["direction", "source_type"],
    ],
  ],
  history_csv: [
    [],
    [
      ...["year", "start", "end", "reason", "wine_id", "query", "user_id", "language"],
      ...["direction", "source_type"],
    ],
  ],
  history_stats: [[], ["year", "start", "end"]],
  set_quantity: [["revision", "wine_id", "quantity"], []],
  count: [["wine_id", "quantity", "expected"], []],
  delete: [["revision", "wine_id"], ["with_history"]],
  undo: [["revision"], []],
  export: [[], []],
  restore: [[], ["revision", "confirmed", "json", "json_gzip"]],
  settings: [[], []],
  climate: [[], []],
  climate_warning: [[], ["on"]],
  analyze: [["ai_entity"], ["text", "images"]],
  enrich: [["wine", "ai_entity"], ["language", "wine_id"]],
  vocabulary: [[], ["language"]],
  pair: [["dish", "ai_entity"], ["language"]],
  import: [["items"], []],
};
const WRITES = [
  "create",
  "save",
  "adjust",
  "consumption_update",
  "consumption_delete",
  "acquisition_add",
  "acquisition_update",
  "acquisition_delete",
  "tag_rename",
  "tag_delete",
  "open",
  "opened_update",
  "opened_finish",
  "set_quantity",
  "count",
  "delete",
  "undo",
  "climate_warning",
  "restore",
  "analyze",
  "import",
  "enrich",
  "pair",
];
const ENRICH_FIELDS = [
  "name",
  "producer",
  "vintage",
  "vintage_kind",
  "wine_type",
  "bottle_size_ml",
  "region",
  "grape",
];
const AI_COMMANDS = ["analyze", "enrich", "pair"];
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const GENERIC_PRODUCER_WORDS = new Set([
  "azienda", "agricola", "bodega", "bodegas", "cantina", "cantine", "domaine", "estate",
  "tenuta", "weinbau", "weingut", "weinhaus", "weinkellerei", "winery",
  "winzergenossenschaft", "winzerhof",
]);

/** The words of name and producer for the tolerant match, as `similar_words` of the server. */
function similarWords(wine) {
  const text = foldSearch(`${wine.name ?? ""} ${wine.producer ?? ""}`);
  const words = text.replace(/[^\p{L}\p{N}]+/gu, " ").split(" ").filter(Boolean);
  return [...new Set(words)].filter((word) => !GENERIC_PRODUCER_WORDS.has(word)).sort();
}

/** The existing wine a recognized wine most likely is, and how (B.8.3, `match_wine`). */
function matchWine(wines, wine) {
  const exact = wines.find((w) => identityKey(w) === identityKey(wine));
  if (exact) return [exact.id, "exact"];
  const words = similarWords(wine).join(" ");
  const similar = wines.filter(
    (w) =>
      words !== "" &&
      w.bottle_size_ml === wine.bottle_size_ml &&
      (wine.vintage_kind === "unknown" || w.vintage === wine.vintage) &&
      similarWords(w).join(" ") === words,
  );
  return similar.length === 1 ? [similar[0].id, "similar"] : [null, null];
}

/** The catalog wines a photographed wine may be, best first (B.8.14, `rank_candidates`). */
function rankCandidates(wines, wine) {
  const words = similarWords(wine);
  const nameWords = similarWords({ name: wine.name });
  const sameVintage = (w) =>
    w.vintage_kind === wine.vintage_kind &&
    (w.vintage_kind === "known" ? w.vintage === wine.vintage : w.vintage_kind === "non_vintage");
  const ranked = [];
  wines.forEach((w, position) => {
    const have = similarWords(w);
    let rank;
    if (identityKey(w) === identityKey(wine)) rank = 0;
    else if (words.length && have.join(" ") === words.join(" ")) rank = 1;
    else if (nameWords.length && nameWords.every((word) => have.includes(word))) rank = 2;
    else return;
    ranked.push({ rank, other: !sameVintage(w), empty: !(w.quantity > 0), position, w });
  });
  ranked.sort((a, b) => a.rank - b.rank || a.other - b.other || a.empty - b.empty || a.position - b.position);
  return ranked.slice(0, 5).map(({ rank, other, w }) => ({
    wine_id: w.id,
    kind: ["exact", "similar", "partial"][rank],
    same_vintage: !other,
  }));
}

/** The texts of the CSV files, as in history.py of the server. */
const CSV_TEXTS = {
  en: {
    delimiter: ",",
    decimal: ".",
    yes: "yes",
    no: "no",
    headers: ["Date", "Wine", "Producer", "Vintage", "Wine type", "Bottle size (ml)", "Count", "Reason", "Person", "Value per bottle", "Note", "Rating", "No longer in the catalog"],
    additions_headers: ["Date", "Wine", "Producer", "Vintage", "Wine type", "Bottle size (ml)", "Count", "Type", "Source", "Price per bottle", "Note", "Person", "Recorded afterwards", "No longer in the catalog"],
    source_types: { bought: "Bought", gift: "Gift", other: "Other" },
    reasons: { drunk: "Drunk", gifted: "Gifted", other: "Other" },
    types: { unknown: "Unknown", red: "Red", white: "White", rose: "Rosé", sparkling: "Sparkling", dessert: "Dessert", fortified: "Fortified", orange: "Orange", other: "Other" },
  },
  de: {
    delimiter: ";",
    decimal: ",",
    yes: "ja",
    no: "nein",
    headers: ["Datum", "Wein", "Erzeuger", "Jahrgang", "Weinart", "Flaschengröße (ml)", "Anzahl", "Grund", "Person", "Wert pro Flasche", "Notiz", "Bewertung", "Nicht mehr im Katalog"],
    additions_headers: ["Datum", "Wein", "Erzeuger", "Jahrgang", "Weinart", "Flaschengröße (ml)", "Anzahl", "Art", "Quelle", "Preis pro Flasche", "Notiz", "Person", "Nachgetragen", "Nicht mehr im Katalog"],
    source_types: { bought: "Gekauft", gift: "Geschenkt", other: "Anderweitig" },
    reasons: { drunk: "Getrunken", gifted: "Verschenkt", other: "Anderweitig" },
    types: { unknown: "Unbekannt", red: "Rot", white: "Weiß", rose: "Rosé", sparkling: "Schaumwein", dessert: "Süßwein", fortified: "Likörwein", orange: "Orange", other: "Sonstige" },
  },
};
const STORED_WINE_FIELDS = [
  ...["id", "name", "producer", "vintage", "vintage_kind", "wine_type", "bottle_size_ml", "quantity"],
  ...["value_cents", "drink_from", "drink_until", "maturity_source", "region", "grape", "note"],
  ...["location", "tags", "reserved", "reserved_note", "added_at", "updated_at"],
  "counted_at",
];
// What a format 7 wine has: no counted_at (B.8.14).
const FORMAT_7_WINE_FIELDS = STORED_WINE_FIELDS.filter((name) => name !== "counted_at");
const NEWEST_FORMAT = 8;
// The baseline of the export formats, as in the server's upgrade chain (B.8.12):
// format 7 is the oldest one that is restored, an older one is refused.
const OLDEST_FORMAT = 7;
const VOCABULARY = {
  en: {
    grapes: ["Chardonnay", "Pinot Noir", "Riesling", "Sauvignon Blanc", "Spätburgunder"],
    regions: ["Bordeaux", "Germany", "Mosel", "Piedmont", "Tuscany"],
  },
  de: {
    grapes: ["Chardonnay", "Riesling", "Sauvignon Blanc", "Spätburgunder", "Weißburgunder"],
    regions: ["Bordeaux", "Deutschland", "Mosel", "Piemont", "Toskana"],
  },
};

/** Rejects like the server: contract code, English message and a translation. */
function fail(code, message, key = code, placeholders = null) {
  throw {
    code,
    message,
    translation_key: key,
    translation_domain: "wine_inventory",
    translation_placeholders: placeholders,
  };
}

const isInt = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;

/** A time as the server writes it: UTC with "+00:00", the fraction only if there is one. */
function utcText(date) {
  const text = date.toISOString();
  const milliseconds = date.getUTCMilliseconds();
  const whole = text.slice(0, 19);
  return `${whole}${milliseconds ? `.${String(milliseconds).padStart(3, "0")}000` : ""}+00:00`;
}

/** A whole number of a field as the server checks it; `optional` allows null. */
function checkInt(value, min, max, field, optional = false) {
  if ((optional && value === null) || isInt(value, min, max)) return;
  fail(
    "invalid_input",
    `${field}: whole number from ${min} to ${max} required.`,
    "invalid_integer",
    { field, min, max },
  );
}

/** One of a list of choices. */
function checkChoice(value, choices, field) {
  if (!choices.includes(value)) {
    fail("invalid_input", `${field}: unknown value.`, "unknown_value", { field });
  }
}

/** Text of a field, trimmed already: text, one line, not too long. */
function checkText(value, field, limit, { required = false } = {}) {
  if (value === undefined || value === null || (required && value === "")) {
    if (required) fail("invalid_input", `${field}: required.`, "field_required", { field });
    return;
  }
  if (typeof value !== "string") {
    fail("invalid_input", `${field}: text required.`, "text_required", { field });
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/.test(value)) {
    fail("invalid_input", `${field}: control characters.`, "control_characters", { field });
  }
  if ([...value].length > limit) {
    fail("invalid_input", `${field}: at most ${limit} characters.`, "text_too_long", {
      field,
      max: limit,
    });
  }
}

/** The checks of the server, in its order and with its error keys (B.3, B.8.1). */
function validateWine(wine) {
  const mismatch = (key, message) => fail("invalid_input", message, key);
  checkText(wine.name, "name", 160, { required: true });
  checkText(wine.producer, "producer", OPTIONAL_TEXT.producer);
  checkInt(wine.vintage, 1900, 2200, "vintage", true);
  checkChoice(wine.vintage_kind, ["known", "non_vintage", "unknown"], "vintage_kind");
  checkChoice(wine.wine_type, WINE_TYPES, "wine_type");
  checkInt(wine.bottle_size_ml, 50, 30000, "bottle_size_ml");
  checkInt(wine.value_cents, 0, 10_000_000, "value_cents", true);
  checkInt(wine.drink_from, 1900, 2200, "drink_from", true);
  checkInt(wine.drink_until, 1900, 2200, "drink_until", true);
  checkChoice(wine.maturity_source, SOURCES, "maturity_source");
  for (const field of ["region", "grape", "note", "location"]) {
    checkText(wine[field], field, OPTIONAL_TEXT[field]);
  }
  validateTags(wine.tags ?? []);
  if ((wine.vintage_kind === "known") !== (wine.vintage !== null)) {
    mismatch("vintage_mismatch", "Vintage: give it exactly when the vintage kind is known.");
  }
  const { drink_from: from, drink_until: until } = wine;
  if ((from === null) !== (until === null)) {
    mismatch("window_incomplete", "Drinking window: give start and end together or not at all.");
  }
  if (from !== null && from > until) {
    mismatch("window_order", "Drinking window: the start is after the end.");
  }
  if ((from === null) !== (wine.maturity_source === "unknown")) {
    mismatch("window_source_mismatch", "Drinking window source does not fit the window.");
  }
  const reserved = wine.reserved ?? 0;
  checkInt(reserved, 0, 1000, "reserved");
  if (reserved > wine.quantity) {
    fail("invalid_input", "More bottles reserved than in stock.", "reserved_above_quantity", {
      quantity: wine.quantity,
    });
  }
  const note = wine.reserved_note ?? null;
  if (note !== null) {
    if (typeof note !== "string") {
      fail("invalid_input", "Reservation note: text required.", "text_required", {
        field: "reserved_note",
      });
    }
    if ([...note].length > MAX_RESERVED_NOTE) {
      fail("invalid_input", "Reservation note too long.", "text_too_long", {
        field: "reserved_note",
        max: MAX_RESERVED_NOTE,
      });
    }
    // eslint-disable-next-line no-control-regex
    if (/[\u0000-\u001f\u007f-\u009f]/.test(note)) {
      fail("invalid_input", "Reservation note: control characters.", "control_characters", {
        field: "reserved_note",
      });
    }
  }
}

/** The time of a count as stored: `null` or ISO 8601 with a zero UTC offset (B.8.14). */
function validCountedAt(value) {
  if (value === null) return true;
  return (
    typeof value === "string" &&
    /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]00:00)$/.test(value) &&
    !Number.isNaN(Date.parse(value))
  );
}

/** Tags as the server checks them (B.8.12): 0 to 8, one line, 1 to 24 characters, no comma. */
function validateTags(tags) {
  if (!Array.isArray(tags)) {
    fail("invalid_input", "Tags: list required.", "tags_list_required");
  }
  if (tags.length > MAX_TAGS) {
    fail("invalid_input", "Too many tags.", "too_many_tags", { maximum: MAX_TAGS });
  }
  for (const tag of tags) {
    if (typeof tag !== "string" || tag === "") {
      fail("invalid_input", "Tags: text required.", "text_required", { field: "tags" });
    }
    if (tag.includes(",")) fail("invalid_input", "A tag has a comma.", "tag_comma");
    if ([...tag].length > MAX_TAG_CHARS) {
      fail("invalid_input", "A tag is too long.", "text_too_long", {
        field: "tags",
        max: MAX_TAG_CHARS,
      });
    }
    if (/[\u0000-\u001f\u007f-\u009f]/.test(tag)) {
      fail("invalid_input", "Tags: one line.", "control_characters", { field: "tags" });
    }
  }
}

/** Trimmed, one space inside, no twin (first spelling wins), sorted by key. */
function normalizeTags(tags) {
  if (!Array.isArray(tags)) return tags;
  const seen = new Map();
  for (const tag of tags) {
    const text = typeof tag === "string" ? tag.replace(/\s+/g, " ").trim() : tag;
    const key = typeof text === "string" ? normalizeIdentity(text) : text;
    if (!seen.has(key)) seen.set(key, text);
  }
  return [...seen].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([, tag]) => tag);
}

/**
 * The reservation after a change of the stock (B.8.9): never above the stock,
 * and without a note at 0.
 */
function clampReserved(wine) {
  wine.reserved = Math.min(wine.reserved ?? 0, wine.quantity);
  if (wine.reserved === 0) wine.reserved_note = null;
  wine.reserved_note ??= null;
  return wine;
}

function normalizeText(wine) {
  if (typeof wine.name === "string") wine.name = wine.name.trim();
  for (const field of Object.keys(OPTIONAL_TEXT)) {
    if (typeof wine[field] === "string") wine[field] = wine[field].trim() || null;
  }
  if ("tags" in wine) wine.tags = normalizeTags(wine.tags);
  return wine;
}

/** A new wine as `create` stores it (B.8.1, defaults for `create`). */
function withDefaults(wine) {
  const hasWindow = wine.drink_from !== null && wine.drink_from !== undefined;
  return normalizeText({
    producer: null,
    vintage: null,
    vintage_kind: wine.vintage ? "known" : "unknown",
    wine_type: "unknown",
    bottle_size_ml: 750,
    value_cents: null,
    drink_from: null,
    drink_until: null,
    maturity_source: hasWindow ? "manual" : "unknown",
    region: null,
    grape: null,
    note: null,
    location: null,
    tags: [],
    ...wine,
    reserved: 0,
    reserved_note: null,
  });
}

export function statusFor(wine, year) {
  if (wine.drink_from === null) return "unknown";
  if (year < wine.drink_from) return "too_early";
  if (year > wine.drink_until) return "past_window";
  if (wine.drink_until <= year + 1) return "due_soon";
  return "ready";
}

const SUGGEST_STATUSES = ["past_window", "due_soon", "ready", "unknown"];
const SUGGEST_RECENT_DAYS = 30;
const SUGGEST_RECENT_GRAPE_DAYS = 7;
const SUGGEST_MAX_EXCLUDE = 50;

const dayNumber = (day) => {
  const [year, month, date] = day.split("-").map(Number);
  return Math.round(Date.UTC(year, month - 1, date) / 86_400_000);
};

/** The comparison key of wine type and grape, or null without a grape (B.8.14). */
function grapeKey(wine) {
  const grape = normalizeIdentity(wine.grape);
  return grape ? `${wine.wine_type}\u0000${grape}` : null;
}

/** The kinds of a wine in the variety rule: type and grape, and the wine by name and producer. */
function varietyKeys(wine) {
  const keys = [`wine ${normalizeIdentity(wine.name)} ${normalizeIdentity(wine.producer)}`];
  const grape = grapeKey(wine);
  if (grape !== null) keys.push(grape);
  return keys;
}

/** The checks of the fields of `suggest`, as `parse_request` in `suggest.py`. */
function parseSuggestRequest({ count, wine_type: type, tags, location, exclude }) {
  if (count !== undefined && count !== null) checkInt(count, 1, 5, "count");
  if (type !== undefined && type !== null) checkChoice(type, WINE_TYPES, "wine_type");
  const wanted = new Set();
  if (tags !== undefined && tags !== null) {
    if (!Array.isArray(tags)) {
      fail("invalid_input", "Tags: list required.", "tags_list_required", { field: "tags" });
    }
    for (const tag of tags) {
      validateTags([typeof tag === "string" ? tag.trim() : tag]);
      wanted.add(normalizeIdentity(tag));
    }
    if (wanted.size > MAX_TAGS) {
      fail("invalid_input", "Too many tags.", "too_many_tags", { field: "tags", maximum: MAX_TAGS });
    }
  }
  if (location !== undefined && location !== null) {
    checkText(typeof location === "string" ? location.trim() : location, "location", 60);
  }
  const excluded = new Set();
  if (exclude !== undefined && exclude !== null) {
    if (!Array.isArray(exclude)) {
      fail("invalid_input", "Wine ID: list required.", "tags_list_required", { field: "wine_id" });
    }
    if (exclude.length > SUGGEST_MAX_EXCLUDE) {
      fail("invalid_input", "Too many excluded wines.", "too_many_wines", {
        maximum: SUGGEST_MAX_EXCLUDE,
      });
    }
    for (const id of exclude) {
      if (typeof id !== "string") {
        fail("invalid_input", "Wine ID: text required.", "text_required", { field: "wine_id" });
      }
      excluded.add(id);
    }
  }
  return {
    count: count ?? 3,
    wineType: type ?? null,
    tags: wanted,
    // undefined: any place; null or empty text: the wines without one.
    place: location === undefined ? undefined : normalizeIdentity(location),
    excluded,
  };
}

/** Invented Home Assistant users (B.8.9): ID to name. */
export const SAMPLE_USERS = {
  dev: "Alex Muster",
  "c0ffee00c0ffee00c0ffee00c0ffee01": "Kim Beispiel",
};

export class MockServer {
  constructor({
    wines = [],
    year = new Date().getFullYear(),
    timeZone = undefined,
    users = SAMPLE_USERS,
  } = {}) {
    this.year = year;
    /** Home Assistant's user list: ID to name; an ID missing here is a removed user. */
    this.users = { ...users };
    /** Home Assistant's time zone (IANA name); undefined: the local one. */
    this.timeZone = timeZone;
    /** Clock of the server, replaceable in tests. */
    this.now = () => new Date();
    this.revision = 1;
    this.wines = [];
    this.preRestore = null;
    this.subscribers = new Set();
    this.lastBooking = new Map();
    /** The consumption log (B.8.7), oldest first. */
    this.consumption = [];
    /** The acquisition log (B.8.10), oldest first. */
    this.acquisitions = [];
    /** The open bottles (B.8.12), oldest first. */
    this.opened = [];
    /** Wines removed from the catalog that keep their entries (B.8.8). */
    this.archive = [];
    /** Code with which the next command fails, e.g. "storage_error". */
    this.failNext = null;
    /** Every message received, for inspecting payloads. */
    this.log = [];
    /** Result of `settings` (B.8.3). */
    this.ai = {
      ai_entity: "ai_task.local_ai",
      ai_fallback_entity: "ai_task.cloud_ai",
      photo: { primary: true, fallback: true },
    };
    /** Result of `climate` (B.8.13); `configured: false` answers the unconfigured form. */
    this.climate = {
      configured: true,
      temperature_entity: "sensor.cellar_temperature",
      humidity_entity: "sensor.cellar_humidity",
      temperature_min: 10,
      temperature_max: 15,
      temperature_unit: "°C",
      humidity_min: 50,
      humidity_max: 80,
      delay_minutes: 30,
      problem_entity: "binary_sensor.wine_inventory_climate_problem",
      warning_entity: "switch.wine_inventory_climate_warning",
    };
    /** Whether the fake history ends in a warm spell ("warm") or stays calm ("calm"). */
    this.climateTrend = "calm";
    /** Days the fake recorder keeps; null: no history (the recorder answers nothing). */
    this.climateHistoryDays = 10;
    /** Called with the new state of the warning switch, so the harness can move the entity. */
    this.onClimateWarning = null;
    /** AI entities ("primary", "fallback") that answer ai_unavailable. */
    this.aiDown = new Set();
    /** How long `analyze` takes, in ms. */
    this.analyzeDelay = 1500;
    /** Builds the suggestions of `analyze`; replace it to test other answers. */
    this.suggest = () => ({ items: sampleSuggestions(this.year), skipped: 1 });
    /** Builds the answer of `enrich`; replace it to test other answers. */
    this.enrichAnswer = (wine) => {
      const from = wine.vintage ? Math.max(wine.vintage + 2, this.year - 1) : this.year;
      return {
        suggestions: {
          producer: wine.producer ? null : "Weingut Beispiel",
          wine_type: "white",
          region: "Mosel, Germany",
          grape: "Riesling",
          drink_from: from,
          drink_until: from + 8,
        },
        reason: "A Riesling of this kind keeps well for about ten years.",
        dropped: [],
      };
    };
    /**
     * The rule of thumb of `enrich` (B.8.6): a Riesling Kabinett rule with
     * `fits` true, false (old vintages) or null; null without a known vintage.
     */
    this.hintFor = (wine, suggestions) => {
      if (!Number.isInteger(wine.vintage)) return null;
      const from = wine.vintage + 2;
      const until = wine.vintage + 12;
      const given = suggestions.drink_from;
      const fits = Number.isInteger(given)
        ? given <= until && suggestions.drink_until >= from && suggestions.drink_until <= until + 5
        : null;
      return { style: "Riesling Kabinett", drink_from: from, drink_until: until, fits };
    };
    /** Builds the suggestions of `pair` from the wines in stock. */
    this.pairAnswer = (stock) =>
      stock.slice(0, 3).map((wine, index) => ({
        wine_id: wine.id,
        reason: ["Fresh acidity cuts the fat.", "Due soon and fits well.", "A safe choice."][
          index
        ],
      }));
    this.reset(wines);
  }

  reset(wines) {
    const now = new Date().toISOString();
    this.wines = wines.map((wine) => ({
      id: crypto.randomUUID(),
      producer: null,
      vintage: null,
      wine_type: "unknown",
      bottle_size_ml: 750,
      quantity: 1,
      value_cents: null,
      drink_from: null,
      drink_until: null,
      region: null,
      grape: null,
      note: null,
      location: null,
      tags: [],
      reserved: 0,
      reserved_note: null,
      added_at: now,
      updated_at: now,
      counted_at: null,
      ...wine,
      vintage_kind: wine.vintage_kind ?? (wine.vintage ? "known" : "unknown"),
      maturity_source: wine.maturity_source ?? (wine.drink_from ? "manual" : "unknown"),
    }));
    this.consumption = [];
    this.acquisitions = [];
    this.opened = [];
    this.archive = [];
    this.lastBooking.clear();
    this._changed();
  }

  /** Every change makes the revision grow by one and tells the subscribers, as the real server does (B.4). */
  _changed() {
    this.revision += 1;
    for (const notify of this.subscribers) notify({ revision: this.revision });
    return this.revision;
  }

  _list() {
    const wines = this.wines.map((wine) => ({
      ...wine,
      status: statusFor(wine, this.year),
      open_bottles: this._records(wine.id),
    }));
    const summary = {
      open_bottles: 0,
      open_overdue: 0,
      bottles: 0,
      priority_bottles: 0,
      value_cents: 0,
      unvalued_bottles: 0,
      active_wines: 0,
      reserved_bottles: 0,
    };
    for (const wine of wines) {
      summary.open_bottles += wine.open_bottles.length;
      summary.open_overdue += wine.open_bottles.filter(
        (record) =>
          openedState(
            daysOpen(record.opened_at, this.timeZone, this.now()),
            record.keeps_max_days,
          ) === "past",
      ).length;
      summary.bottles += wine.quantity;
      summary.reserved_bottles += wine.reserved;
      // Only unreserved bottles are a priority (B.8.9).
      if (wine.status === "due_soon" || wine.status === "past_window") {
        summary.priority_bottles += wine.quantity - wine.reserved;
      }
      if (wine.value_cents === null) summary.unvalued_bottles += wine.quantity;
      else summary.value_cents += wine.quantity * wine.value_cents;
      if (wine.quantity > 0) summary.active_wines += 1;
    }
    return { revision: this.revision, as_of_year: this.year, wines, summary };
  }

  _find(id) {
    return this.wines.find((wine) => wine.id === id) ?? fail("not_found", "The wine was not found.", "wine_not_found");
  }

  /** The conflict rule of B.4: a command that sends a revision needs the current one. */
  _checkRevision(revision) {
    if (!isInt(revision, 0, Number.MAX_SAFE_INTEGER)) {
      fail("invalid_input", "revision: whole number from 0 required.", "invalid_revision", {
        field: "revision",
      });
    }
    if (revision !== this.revision) fail("conflict", "The inventory has changed in the meantime.");
  }

  _checkDuplicate(candidate, excludeId, confirmed) {
    const key = identityKey(candidate);
    if (!confirmed && this.wines.some((w) => w.id !== excludeId && identityKey(w) === key)) {
      fail("duplicate", "This wine variant already exists.");
    }
  }

  _book(wine, quantity, user) {
    const previous = wine.quantity;
    // Undo brings the reservation back as it was (F-73).
    const reservation = { reserved: wine.reserved, reserved_note: wine.reserved_note };
    wine.quantity = quantity;
    clampReserved(wine);
    wine.updated_at = new Date().toISOString();
    const revision = this.revision + 1;
    this.lastBooking.set(user.id, { revision, wineId: wine.id, previous, reservation });
    this._changed();
    return { revision, wine_id: wine.id, quantity, undo: true };
  }

  handle(message, user) {
    this.log.push(structuredClone(message));
    const { type, id: _id, ...payload } = message;
    if (!type.startsWith(PREFIX)) fail("unknown_command", "Unknown command.");
    const command = type.slice(PREFIX.length);
    const schema = SCHEMAS[command];
    if (!schema) fail("unknown_command", "Unknown command.");
    const [required, optional] = schema;
    for (const key of required) {
      if (!(key in payload)) fail("invalid_format", `required key not provided: ${key}`);
    }
    for (const key of Object.keys(payload)) {
      if (!required.includes(key) && !optional.includes(key)) {
        fail("invalid_format", `extra keys not allowed: ${key}`);
      }
    }
    if (this.failNext) {
      const code = this.failNext;
      this.failNext = null;
      if (code === "conflict") this._changed();
      fail(code, `Simulated error: ${code}`);
    }
    if (WRITES.includes(command) && user.readOnly) fail("forbidden", "Read-only access.");
    if ("confirm_duplicate" in payload && typeof payload.confirm_duplicate !== "boolean") {
      fail("invalid_input", "confirm_duplicate: boolean required.", "flag_required", {
        field: "confirm_duplicate",
      });
    }
    if (command === "restore" && !user.is_admin) fail("forbidden", "Administrators only.");
    return this[`_cmd_${command}`](payload, user);
  }

  _cmd_list() {
    return this._list();
  }

  /** What shall we open? (B.8.14): the rules of `suggest.py`, on the mock's data. */
  _cmd_suggest(payload) {
    const request = parseSuggestRequest(payload);
    const now = this.now();
    const todayDay = dayNumber(localDay(this.timeZone, now));
    const daysSince = (at) => Math.max(0, todayDay - dayNumber(entryDay(at, this.timeZone)));
    const openIds = new Set(this.opened.map((record) => record.wine_id));

    const lastDrunk = new Map();
    const recentGrapes = new Set();
    for (const entry of this.consumption) {
      if (entry.reason !== "drunk") continue;
      const known = lastDrunk.get(entry.wine_id);
      if (!known || new Date(entry.at) > new Date(known.at)) lastDrunk.set(entry.wine_id, entry);
      if (daysSince(entry.at) <= SUGGEST_RECENT_GRAPE_DAYS) {
        const wine = [...this.wines, ...this.archive].find((item) => item.id === entry.wine_id);
        const key = wine ? grapeKey(wine) : null;
        if (key) recentGrapes.add(key);
      }
    }

    const ranked = [];
    for (const wine of this.wines) {
      const free = wine.quantity - wine.reserved;
      const status = statusFor(wine, this.year);
      if (free < 1 || !SUGGEST_STATUSES.includes(status) || openIds.has(wine.id)) continue;
      if (request.excluded.has(wine.id)) continue;
      if (request.wineType !== null && wine.wine_type !== request.wineType) continue;
      if (request.place !== undefined && normalizeIdentity(wine.location) !== request.place) continue;
      const have = new Set(wine.tags.map(normalizeIdentity));
      if ([...request.tags].some((tag) => !have.has(tag))) continue;
      const last = lastDrunk.get(wine.id);
      const days = last ? daysSince(last.at) : null;
      const key = grapeKey(wine);
      const recent =
        (days !== null && days <= SUGGEST_RECENT_DAYS) || (key !== null && recentGrapes.has(key));
      ranked.push({ wine, status, free, days, last, key, recent });
    }
    const text = (item) => normalizeIdentity(item.wine.name);
    ranked.sort(
      (a, b) =>
        SUGGEST_STATUSES.indexOf(a.status) - SUGGEST_STATUSES.indexOf(b.status) ||
        Number(a.recent) - Number(b.recent) ||
        (a.wine.drink_until ?? Infinity) - (b.wine.drink_until ?? Infinity) ||
        b.free - a.free ||
        (text(a) < text(b) ? -1 : text(a) > text(b) ? 1 : 0) ||
        (a.wine.id < b.wine.id ? -1 : a.wine.id > b.wine.id ? 1 : 0),
    );

    // Variety: skip a kind that is already chosen while others are left, then fill up.
    const chosen = [];
    const skipped = [];
    const kinds = new Set();
    for (const item of ranked) {
      if (chosen.length >= request.count) break;
      const keys = varietyKeys(item.wine);
      if (keys.some((key) => kinds.has(key))) {
        skipped.push(item);
        continue;
      }
      for (const key of keys) kinds.add(key);
      chosen.push(item);
    }
    chosen.push(...skipped.slice(0, request.count - chosen.length));

    const suggestions = chosen.map(({ wine, status, free, days, last }) => {
      const reasons = [];
      if (status === "past_window" || status === "due_soon") {
        reasons.push({ code: status, drink_until: wine.drink_until });
      } else if (status === "ready") reasons.push({ code: "ready", drink_from: wine.drink_from });
      else reasons.push({ code: "no_window" });
      reasons.push(days === null ? { code: "never_drunk" } : { code: "last_drunk", days });
      if (free >= 3) reasons.push({ code: "bottles", count: free });
      return {
        wine_id: wine.id,
        status,
        drink_from: wine.drink_from,
        drink_until: wine.drink_until,
        free_bottles: free,
        last_drunk_at: last ? last.at : null,
        reasons,
      };
    });
    const open = [];
    for (const record of this.opened) {
      const wine = this.wines.find((item) => item.id === record.wine_id);
      if (!wine) continue;
      const keeps = keepingDays(wine.wine_type, record.preservation);
      if (openedState(daysOpen(record.opened_at, this.timeZone, now), keeps.max) === "past") continue;
      const { user_id: _user, ...rest } = record;
      open.push({ ...rest, keeps_min_days: keeps.min, keeps_max_days: keeps.max });
    }
    return { as_of_year: this.year, open, suggestions };
  }

  _cmd_settings() {
    return structuredClone(this.ai);
  }

  _cmd_climate() {
    return structuredClone(
      this.climate.configured
        ? this.climate
        : {
            configured: false,
            temperature_entity: null,
            humidity_entity: null,
            problem_entity: null,
            warning_entity: null,
          },
    );
  }

  _cmd_climate_warning({ on }) {
    if (typeof on !== "boolean") {
      fail("invalid_input", "on: boolean required.", "flag_required", { field: "on" });
    }
    if (!this.climate.configured) fail("not_found", "Climate not set up.", "climate_not_configured");
    this.onClimateWarning?.(on);
    return { on };
  }

  /**
   * `history/history_during_period` of Home Assistant with `minimal_response`:
   * `{entity_id: [{lu, s}]}`, the first entry clipped to `start_time`. The
   * sensors report every ten minutes; one short outage is a gap.
   */
  historyDuring(message) {
    this.log.push(structuredClone(message));
    if (this.climateHistoryDays === null) return {};
    const now = this.now().getTime();
    const keep = Math.max(Date.parse(message.start_time), now - this.climateHistoryDays * 86_400_000);
    const first = Math.ceil(keep / 600_000) * 600_000;
    const result = {};
    for (const entity of message.entity_ids) {
      const humidity = entity === this.climate.humidity_entity;
      const entries = [];
      for (let at = first; at <= now; at += 600_000) {
        const day = (at / 86_400_000) * 2 * Math.PI;
        const warm = this.climateTrend === "warm" && now - at < 2 * 3_600_000;
        let value = humidity ? 64 + 3 * Math.sin(day * 1.3) : 12.6 + 0.6 * Math.sin(day) + 0.25 * Math.sin(at / 97_000);
        if (warm) value += humidity ? -6 : 4.3 * Math.min(1, (2 * 3_600_000 - (now - at)) / 3_600_000);
        const outage = Math.abs(now - at - 5 * 3_600_000) < 1_200_000;
        entries.push({ lu: at / 1000, s: outage ? "unavailable" : value.toFixed(1) });
      }
      if (entries.length > 0 && keep === Date.parse(message.start_time)) {
        entries.unshift({ lu: keep / 1000, s: entries[0].s });
      }
      result[entity] = entries;
    }
    return result;
  }

  _cmd_analyze({ text, images, ai_entity: attempt }) {
    if ((text === undefined) === (images === undefined)) {
      fail("invalid_format", "Exactly one of text and images is required.");
    }
    if (!["primary", "fallback"].includes(attempt)) {
      fail("invalid_input", "AI entity: unknown value.", "unknown_value", { field: "ai_entity" });
    }
    const entity = this._aiEntity(attempt);
    if (text !== undefined) {
      const length = [...String(text)].length;
      if (typeof text !== "string" || length < 1 || length > 65536) {
        fail("invalid_input", "Text: at most 65536 characters.", "text_too_long", {
          field: "text",
          max: 65536,
        });
      }
    } else {
      if (!this.ai.photo[attempt]) {
        fail("invalid_input", "This AI cannot read photos.", "photo_not_supported");
      }
      if (!Array.isArray(images) || images.length < 1 || images.length > 2) {
        fail("invalid_input", "One or two photos.", "image_invalid");
      }
      for (const image of images) {
        const keys = Object.keys(image ?? {}).sort().join();
        if (keys !== "data,mime_type" || !IMAGE_TYPES.includes(image.mime_type)) {
          fail("invalid_input", "Photo: invalid.", "image_invalid");
        }
        if (!/^[A-Za-z0-9+/]+={0,2}$/.test(image.data)) {
          fail("invalid_input", "Photo: invalid.", "image_invalid");
        }
        if (Math.floor((image.data.length * 3) / 4) > 2 * 1024 * 1024) {
          fail("invalid_input", "Photo: too large.", "image_too_large");
        }
      }
    }
    if (this.aiDown.has(attempt)) {
      fail("ai_unavailable", "The AI is not available.", "ai_unavailable");
    }
    const { items, skipped } = this.suggest({ text, images, attempt });
    return {
      entity_id: entity,
      items: items.map((item) => {
        const [matchId, matchKind] = matchWine(this.wines, item.wine);
        return {
          // A photo gives no origin (B.8.10); a text may name shop and order date.
          shop: null,
          order_date: null,
          ...item,
          ...(text === undefined ? { shop: null, order_date: null } : {}),
          match_wine_id: matchId,
          match_kind: matchKind,
          // Scan to take (B.8.14): only a photo names the wines it may be.
          ...(text === undefined ? { candidates: rankCandidates(this.wines, item.wine) } : {}),
        };
      }),
      skipped,
    };
  }

  /** The entity for an attempt, or the error of B.8.3. */
  _aiEntity(attempt) {
    if (!["primary", "fallback"].includes(attempt)) {
      fail("invalid_input", "AI entity: unknown value.", "unknown_value", { field: "ai_entity" });
    }
    const entity = attempt === "primary" ? this.ai.ai_entity : this.ai.ai_fallback_entity;
    if (!entity) {
      if (attempt === "primary") fail("invalid_input", "No AI is set up.", "ai_not_configured");
      fail("invalid_input", "No fallback AI is set up.", "fallback_not_configured");
    }
    return entity;
  }

  /** Canonical names for grape and region suggestions (B.8.6). */
  _cmd_vocabulary({ language } = {}) {
    return structuredClone(VOCABULARY[language === "de" ? "de" : "en"]);
  }

  _cmd_enrich({ wine, ai_entity: attempt }) {
    const keys = Object.keys(wine ?? {});
    if (!keys.includes("name") || keys.some((key) => !ENRICH_FIELDS.includes(key))) {
      fail("invalid_input", "Wine: unknown or disallowed fields.", "unknown_fields", {
        subject: "wine",
      });
    }
    validateWine({ ...withDefaults({ ...wine }), quantity: 0 });
    const entity = this._aiEntity(attempt);
    if (this.aiDown.has(attempt)) {
      fail("ai_unavailable", "The AI is not available.", "ai_unavailable");
    }
    const answer = this.enrichAnswer(wine, attempt);
    if (Object.values(answer.suggestions).every((value) => value === null)) {
      fail("invalid_input", "The AI found no supplementary data.", "no_suggestions");
    }
    return { entity_id: entity, hint: this.hintFor(wine, answer.suggestions), ...answer };
  }

  _cmd_pair({ dish, ai_entity: attempt }) {
    const text = typeof dish === "string" ? dish.trim() : "";
    if (text === "" || [...text].length > 500) {
      fail("invalid_input", "Describe the dish in 1 to 500 characters.", "dish_invalid");
    }
    const entity = this._aiEntity(attempt);
    const rank = { past_window: 0, due_soon: 1, ready: 2, too_early: 3, unknown: 4 };
    const stock = this._list()
      .wines.filter((wine) => wine.quantity - wine.reserved > 0)
      .sort((a, b) => rank[a.status] - rank[b.status]);
    if (stock.length === 0) {
      fail("invalid_input", "There are no wines in stock.", "no_stock");
    }
    if (this.aiDown.has(attempt)) {
      fail("ai_unavailable", "The AI is not available.", "ai_unavailable");
    }
    return { entity_id: entity, suggestions: this.pairAnswer(stock, text) };
  }

  _cmd_import({ items }, user) {
    if (!Array.isArray(items) || items.length < 1 || items.length > 100) {
      fail("invalid_input", "Import: 1 to 100 items required.", "import_items", { maximum: 100 });
    }
    const before = structuredClone(this.wines);
    const wines = structuredClone(this.wines);
    const now = new Date().toISOString();
    const ids = [];
    /** The acquisition entries to write once every item is valid (B.8.10). */
    const pending = [];
    items.forEach((entry, index) => {
      const item = index + 1;
      const keys = Object.keys(entry ?? {});
      try {
        if ("wine" in entry) {
          if (keys.some((key) => !["wine", "origin"].includes(key))) {
            fail("invalid_format", "extra keys not allowed");
          }
          const origin = this._origin(entry.origin ?? {});
          for (const key of Object.keys(entry.wine)) {
            if (!WINE_FIELDS.includes(key) || key === "reserved" || key === "reserved_note") {
              fail("invalid_input", `Unknown field: ${key}`, "unknown_fields", { subject: "wine" });
            }
          }
          const record = withDefaults(entry.wine);
          for (const field of ["name", "quantity"]) {
            if (!(field in entry.wine)) {
              fail("invalid_input", `${field}: required.`, "field_required", { field });
            }
          }
          checkInt(record.quantity, 1, 1000, "quantity");
          validateWine(record);
          if (wines.some((wine) => identityKey(wine) === identityKey(record))) {
            fail("duplicate", "This wine variant already exists.");
          }
          const id = crypto.randomUUID();
          wines.push({ id, ...record, added_at: now, updated_at: now, counted_at: null });
          ids.push(id);
          pending.push({ wineId: id, count: record.quantity, origin });
          return;
        }
        if (keys.some((key) => !["wine_id", "add", "fields", "origin"].includes(key))) {
          fail("invalid_format", "extra keys not allowed");
        }
        const origin = this._origin(entry.origin ?? {});
        const wine = wines.find((candidate) => candidate.id === entry.wine_id);
        if (!wine) fail("not_found", "The wine was not found.", "wine_not_found");
        if (!isInt(entry.add, 1, 1000)) {
          fail("invalid_input", "Addition.", "invalid_integer", { field: "add", min: 1, max: 1000 });
        }
        const fields = entry.fields ?? {};
        for (const key of Object.keys(fields)) {
          if (key === "quantity" || !WINE_FIELDS.includes(key)) {
            fail("invalid_input", `Field not allowed: ${key}`, "unknown_fields", { subject: "change" });
          }
        }
        const next = normalizeText({ ...wine, ...fields, quantity: wine.quantity + entry.add });
        if (next.quantity > 1000) {
          fail("invalid_input", "Too many bottles.", "quantity_above_maximum", { maximum: 1000 });
        }
        validateWine(next);
        Object.assign(wine, next, { updated_at: now });
        ids.push(wine.id);
        pending.push({ wineId: wine.id, count: entry.add, origin });
      } catch (error) {
        throw {
          ...error,
          translation_placeholders: { ...error.translation_placeholders, item },
        };
      }
    });
    this.wines = wines;
    const acquisitionIds = pending.map(
      ({ wineId, count, origin }) =>
        this._acquire(
          this.wines.find((wine) => wine.id === wineId),
          count,
          origin,
          user,
        ).id,
    );
    const revision = this.revision + 1;
    this.lastBooking.set(user.id, { revision, before, acquisitionIds });
    this._changed();
    return { revision, wine_ids: ids, acquisition_ids: acquisitionIds, undo: true };
  }

  _cmd_create({ wine, origin: originFields, confirm_duplicate: confirmed }, user) {
    for (const key of Object.keys(wine)) {
      if (!WINE_FIELDS.includes(key)) fail("invalid_input", `Unknown field: ${key}`, "unknown_fields", { subject: "wine" });
    }
    for (const field of ["name", "quantity"]) {
      if (!(field in wine)) {
        fail("invalid_input", `${field}: required.`, "field_required", { field });
      }
    }
    checkInt(wine.quantity, 1, 1000, "quantity");
    const record = withDefaults(wine);
    validateWine(record);
    const origin = this._origin(originFields ?? {});
    this._checkDuplicate(record, null, confirmed);
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const created = { id, ...record, added_at: now, updated_at: now, counted_at: null };
    this.wines.push(created);
    const entry = this._acquire(created, created.quantity, origin, user);
    return { revision: this._changed(), wine_id: id, acquisition_id: entry.id };
  }

  _cmd_save({ revision, wine_id: id, fields, confirm_duplicate: confirmed }) {
    for (const key of Object.keys(fields)) {
      if (key === "quantity" || !SAVE_FIELDS.includes(key)) {
        fail("invalid_input", `Field not allowed: ${key}`, "unknown_fields", { subject: "change" });
      }
    }
    this._checkRevision(revision);
    const wine = this._find(id);
    const next = normalizeText({ ...wine, ...fields });
    if (typeof next.reserved_note === "string") {
      next.reserved_note = next.reserved_note.trim() || null;
    }
    validateWine(next);
    // A note needs a reservation; with 0 it is stored as null (B.8.9).
    if (next.reserved === 0) next.reserved_note = null;
    if (identityKey(next) !== identityKey(wine)) this._checkDuplicate(next, id, confirmed);
    Object.assign(wine, next, { updated_at: new Date().toISOString() });
    return { revision: this._changed() };
  }

  _cmd_adjust(
    { wine_id: id, delta, reason, note, source_type, source, price_cents, origin_note, at },
    user,
  ) {
    if (!isInt(delta, -1000, 1000) || delta === 0) fail("invalid_input", "Invalid booking.", "invalid_delta", { maximum: 1000 });
    if ((reason !== undefined || note !== undefined) && delta > 0) {
      fail("invalid_input", "A reason needs a withdrawal.", "reason_needs_withdrawal");
    }
    if (reason !== undefined && !REASONS.includes(reason)) {
      fail("invalid_input", "Unknown reason.", "unknown_value", { field: "reason" });
    }
    const fields = { source_type, source, price_cents, note: origin_note, at };
    if (delta < 0 && Object.values(fields).some((value) => value !== undefined)) {
      fail("invalid_input", "An origin needs an addition.", "origin_needs_addition");
    }
    const origin = delta > 0 ? this._origin(fields) : null;
    const wine = this._find(id);
    const quantity = wine.quantity + delta;
    if (quantity < 0 || quantity > 1000) {
      fail(
        "invalid_input",
        quantity < 0 ? "Not enough bottles." : "At most 1000 bottles per wine.",
        quantity < 0 ? "quantity_below_zero" : "quantity_above_maximum",
        quantity < 0 ? { quantity: wine.quantity } : { maximum: 1000 },
      );
    }
    const result = this._book(wine, quantity, user);
    if (delta < 0) {
      const entry = {
        id: crypto.randomUUID(),
        wine_id: wine.id,
        at: this.now().toISOString(),
        count: -delta,
        reason: reason ?? "drunk",
        note: this._note(note),
        value_cents: wine.value_cents,
        rating: null,
        user_id: user.id ?? null,
      };
      this._insert(entry);
      // At most 20,000 entries; an archived wine without entries goes too (B.8.8).
      while (this.consumption.length > MAX_ENTRIES) this.consumption.shift();
      this._dropUnusedArchive();
      this.lastBooking.get(user.id).consumptionId = entry.id;
      result.consumption_id = entry.id;
    } else {
      const entry = this._acquire(wine, delta, origin, user);
      this.lastBooking.get(user.id).acquisitionIds = [entry.id];
      result.acquisition_id = entry.id;
    }
    return result;
  }

  /** Puts an entry at its place by `at`; equal times keep their order (B.8.8). */
  _insert(entry, log = this.consumption) {
    let index = log.length;
    while (index > 0 && log[index - 1].at > entry.at) index -= 1;
    log.splice(index, 0, entry);
  }

  _dropUnusedArchive() {
    const used = new Set(
      [...this.consumption, ...this.acquisitions].map((entry) => entry.wine_id),
    );
    this.archive = this.archive.filter((wine) => used.has(wine.id));
  }

  /** The source of an origin: one line of 1 to 100 characters, or null. */
  _source(value) {
    if (value === undefined || value === null) return null;
    if (typeof value !== "string") {
      fail("invalid_input", "Source: text required.", "text_required", { field: "source" });
    }
    const text = value.trim();
    if (text.length > MAX_SOURCE) {
      fail("invalid_input", "Source too long.", "text_too_long", { field: "source", max: MAX_SOURCE });
    }
    if (/[\u0000-\u001f\u007f-\u009f]/.test(text)) {
      fail("invalid_input", "Source: one line.", "text_required", { field: "source" });
    }
    return text === "" ? null : text;
  }

  /** Checks origin fields (B.8.10); returns {source_type, source, price_cents, note, at?}. */
  _origin(fields) {
    if (fields === null || typeof fields !== "object" || Array.isArray(fields)) {
      fail("invalid_input", "Origin: object required.", "text_required", { field: "origin" });
    }
    const allowed = ["source_type", "source", "price_cents", "note", "at"];
    for (const key of Object.keys(fields)) {
      if (!allowed.includes(key)) {
        fail("invalid_input", `Unknown field: ${key}`, "unknown_fields", { subject: "change" });
      }
    }
    const type = fields.source_type ?? "bought";
    if (!ORIGIN_TYPES.includes(type)) {
      fail("invalid_input", "Unknown origin type.", "unknown_value", { field: "source_type" });
    }
    const source = this._source(fields.source);
    const price = fields.price_cents ?? null;
    if (price !== null && !isInt(price, 0, MAX_PRICE_CENTS)) {
      fail("invalid_input", "Price.", "invalid_integer", {
        field: "price_cents",
        min: 0,
        max: MAX_PRICE_CENTS,
      });
    }
    if (price !== null && type !== "bought") {
      fail("invalid_input", "A price needs a purchase.", "price_needs_purchase");
    }
    const origin = { source_type: type, source, price_cents: price, note: this._note(fields.note) };
    if (fields.at !== undefined && fields.at !== null) origin.at = this._at(fields.at);
    return origin;
  }

  /**
   * Writes an entry of the acquisition log. A bought entry with a price gives
   * a wine of the catalog without a reference value that value (B.8.10).
   */
  _acquire(wine, count, origin, user, neutral = false) {
    const entry = {
      id: crypto.randomUUID(),
      wine_id: wine.id,
      at: origin.at ?? this.now().toISOString(),
      count,
      source_type: origin.source_type,
      source: origin.source,
      price_cents: origin.price_cents,
      note: origin.note,
      stock_neutral: neutral,
      user_id: user?.id ?? null,
    };
    this._insert(entry, this.acquisitions);
    this._referenceValue(wine, entry);
    while (this.acquisitions.length > MAX_ACQUISITIONS) this.acquisitions.shift();
    this._dropUnusedArchive();
    return entry;
  }

  _referenceValue(wine, entry) {
    if (
      entry.source_type === "bought" &&
      entry.price_cents !== null &&
      wine.value_cents === null &&
      this.wines.includes(wine)
    ) {
      wine.value_cents = entry.price_cents;
    }
  }

  _acq(id) {
    return (
      this.acquisitions.find((entry) => entry.id === id) ??
      fail("not_found", "The entry was not found.", "acquisition_not_found")
    );
  }

  _cmd_acquisitions({ wine_id: id }) {
    if (id !== undefined) this._anyWine(id);
    const entries = this.acquisitions.filter((entry) => id === undefined || entry.wine_id === id);
    return { revision: this.revision, entries: structuredClone(entries).reverse() };
  }

  _cmd_acquisition_add({ revision, wine_id: id, count, ...fields }, user) {
    this._checkRevision(revision);
    const wine = this._find(id);
    if (!isInt(count, 1, 1000)) {
      fail("invalid_input", "Count.", "invalid_integer", { field: "count", min: 1, max: 1000 });
    }
    if (count > wine.quantity) {
      fail("invalid_input", "More than the stock.", "acquisition_above_stock", {
        quantity: wine.quantity,
      });
    }
    const origin = this._origin(fields);
    const entry = this._acquire(wine, count, origin, user, true);
    return { revision: this._changed(), acquisition_id: entry.id };
  }

  _cmd_acquisition_update({ revision, entry_id: id, ...fields }, user) {
    this._checkRevision(revision);
    const entry = this._acq(id);
    const origin = this._origin(fields);
    entry.source_type = origin.source_type;
    entry.source = origin.source;
    entry.price_cents = origin.price_cents;
    entry.note = origin.note;
    if (origin.at !== undefined && origin.at !== entry.at) {
      entry.at = origin.at;
      this.acquisitions = this.acquisitions.filter((item) => item !== entry);
      this._insert(entry, this.acquisitions);
    }
    const wine = this.wines.find((candidate) => candidate.id === entry.wine_id);
    if (wine) this._referenceValue(wine, entry);
    // The undo of an addition stays possible, one revision further (like a withdrawal).
    const booking = this.lastBooking.get(user.id);
    if (booking?.acquisitionIds?.includes(id) && booking.revision === this.revision) {
      booking.revision = this.revision + 1;
    }
    return { revision: this._changed() };
  }

  _cmd_acquisition_delete({ revision, entry_id: id }, user) {
    this._checkRevision(revision);
    this._acq(id);
    this.acquisitions = this.acquisitions.filter((entry) => entry.id !== id);
    this._dropUnusedArchive();
    const booking = this.lastBooking.get(user.id);
    if (booking?.acquisitionIds?.includes(id)) this.lastBooking.delete(user.id);
    return { revision: this._changed() };
  }

  /** The distinct sources per type, most recent first, at most 20 each (B.8.10). */
  _cmd_acquisition_sources() {
    const result = { bought: [], gift: [], other: [] };
    for (let index = this.acquisitions.length - 1; index >= 0; index -= 1) {
      const { source_type: type, source } = this.acquisitions[index];
      if (source && !result[type].includes(source) && result[type].length < 20) {
        result[type].push(source);
      }
    }
    return result;
  }

  _note(note) {
    const text = typeof note === "string" ? note.trim() : "";
    if (note !== undefined && note !== null && typeof note !== "string") {
      fail("invalid_input", "Note: text required.", "text_required", { field: "note" });
    }
    if (text.length > MAX_NOTE) {
      fail("invalid_input", "Note too long.", "text_too_long", { field: "note", max: MAX_NOTE });
    }
    return text === "" ? null : text;
  }

  _entry(id) {
    return this.consumption.find((entry) => entry.id === id) ?? fail("not_found", "The entry was not found.", "consumption_not_found");
  }

  /** A wine of the catalog or of the archive. */
  _anyWine(id) {
    return (
      this.wines.find((wine) => wine.id === id) ??
      this.archive.find((wine) => wine.id === id) ??
      fail("not_found", "The wine was not found.", "wine_not_found")
    );
  }

  _cmd_consumption({ wine_id: id }) {
    if (id !== undefined) this._anyWine(id);
    const entries = this.consumption.filter((entry) => id === undefined || entry.wine_id === id);
    return { revision: this.revision, entries: structuredClone(entries).reverse() };
  }

  /** `at` of consumption_update (B.8.8, F-42): ISO 8601 with offset, 1900 to now. */
  _at(at, field = "at") {
    const invalid = () =>
      fail("invalid_input", "Time: ISO 8601 with offset required.", "at_invalid", { field });
    if (typeof at !== "string") invalid();
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(at)) invalid();
    const date = new Date(at);
    if (Number.isNaN(date.getTime())) invalid();
    if (date.getUTCFullYear() < 1900) {
      fail("invalid_input", "Time: not before 1900.", "at_too_old", { field, year: 1900 });
    }
    if (date.getTime() > this.now().getTime()) {
      fail("invalid_input", "Time: not in the future.", "at_in_future", { field });
    }
    return utcText(date);
  }

  _cmd_consumption_update({ revision, entry_id: id, reason, note, at, rating }, user) {
    this._checkRevision(revision);
    const entry = this._entry(id);
    if (!REASONS.includes(reason)) fail("invalid_input", "Unknown reason.", "unknown_value", { field: "reason" });
    const time = at === undefined || at === null ? entry.at : this._at(at);
    if (rating !== undefined && rating !== null && !isInt(rating, 1, 5)) {
      fail("invalid_input", "Rating: 1 to 5.", "invalid_integer", { field: "rating", min: 1, max: 5 });
    }
    entry.reason = reason;
    entry.note = this._note(note);
    if (rating !== undefined) entry.rating = rating;
    if (time !== entry.at) {
      entry.at = time;
      this.consumption = this.consumption.filter((item) => item !== entry);
      this._insert(entry);
    }
    const next = this.revision + 1;
    const booking = this.lastBooking.get(user.id);
    if (booking?.consumptionId === id && booking.revision === this.revision) booking.revision = next;
    return { revision: this._changed() };
  }

  _cmd_consumption_delete({ revision, entry_id: id }, user) {
    this._checkRevision(revision);
    this._entry(id);
    this.consumption = this.consumption.filter((entry) => entry.id !== id);
    this._dropUnusedArchive();
    const booking = this.lastBooking.get(user.id);
    if (booking?.consumptionId === id) this.lastBooking.delete(user.id);
    return { revision: this._changed() };
  }

  /** The entries `history` and `history_csv` choose, newest first, and the year of each. */
  /**
   * The period of `history`, `history_csv` and `history_stats` (B.8.9 revision):
   * `year`, or `start`/`end` as local days (both inclusive, either may be open).
   */
  _period({ year, start, end }) {
    if (year != null && (start != null || end != null)) {
      fail("invalid_input", "Give a year or start and end, not both.", "period_conflict");
    }
    const day = (value, field) => {
      if (value != null && !isDay(value)) {
        fail("invalid_input", `${field}: a day YYYY-MM-DD required.`, "period_invalid", { field });
      }
      return value ?? undefined;
    };
    const from = day(start, "start");
    const to = day(end, "end");
    if (from !== undefined && to !== undefined && to < from) {
      fail("invalid_input", "end: before start.", "period_invalid", { field: "end" });
    }
    return { from, to };
  }

  _historyMatches(
    {
      year,
      start,
      end,
      reason,
      wine_id: wineId,
      query,
      user_id: userId,
      direction = "out",
      source_type: sourceType,
    },
    { ignoreReason = false } = {},
  ) {
    if (!["out", "in"].includes(direction)) {
      fail("invalid_input", "Unknown direction.", "unknown_value", { field: "direction" });
    }
    const incoming = direction === "in";
    if (incoming && reason !== undefined) fail("invalid_input", "Use source_type.", "unknown_fields", { subject: "change" });
    if (!incoming && sourceType !== undefined) {
      fail("invalid_input", "source_type needs direction in.", "unknown_fields", { subject: "change" });
    }
    if (incoming && sourceType !== undefined && !ORIGIN_TYPES.includes(sourceType)) {
      fail("invalid_input", "Unknown origin type.", "unknown_value", { field: "source_type" });
    }
    const log = incoming ? this.acquisitions : this.consumption;
    const { from, to } = this._period({ year, start, end });
    if (userId !== undefined && (typeof userId !== "string" || userId.length > 64)) {
      fail("invalid_input", "User: text required.", "text_too_long", { field: "user_id", max: 64 });
    }
    // The empty text chooses the entries without a user (B.8.9).
    const person = userId === "" ? null : userId;
    if (year !== undefined && !isInt(year, 1900, 2200)) {
      fail("invalid_input", "Year.", "invalid_integer", { field: "year", min: 1900, max: 2200 });
    }
    if (reason !== undefined && !REASONS.includes(reason)) {
      fail("invalid_input", "Unknown reason.", "unknown_value", { field: "reason" });
    }
    if (wineId !== undefined) this._anyWine(wineId);
    if (query !== undefined && (typeof query !== "string" || query.length > 160)) {
      fail("invalid_input", "Search too long.", "text_too_long", { field: "query", max: 160 });
    }
    const words = foldSearch(query ?? "").split(" ").filter(Boolean);
    const matches = [];
    for (let index = log.length - 1; index >= 0; index -= 1) {
      const entry = log[index];
      const wine = this._anyWine(entry.wine_id);
      const text = foldSearch(
        `${wine.name} ${wine.producer ?? ""} ${entry.note ?? ""} ${entry.source ?? ""}`,
      );
      if (year !== undefined && zonedParts(entry.at, this.timeZone).year !== year) continue;
      if (from !== undefined || to !== undefined) {
        const day = entryDay(entry.at, this.timeZone);
        if ((from !== undefined && day < from) || (to !== undefined && day > to)) continue;
      }
      if (!ignoreReason && reason !== undefined && entry.reason !== reason) continue;
      if (!ignoreReason && sourceType !== undefined && entry.source_type !== sourceType) continue;
      if (wineId !== undefined && entry.wine_id !== wineId) continue;
      if (userId !== undefined && (entry.user_id ?? null) !== person) continue;
      if (!words.every((word) => text.includes(word))) continue;
      matches.push({ index, entry, wine });
    }
    return matches;
  }

  _historyWine(wine) {
    const { name, producer, vintage, vintage_kind, wine_type, bottle_size_ml, location } = wine;
    return {
      name,
      producer,
      vintage,
      vintage_kind,
      wine_type,
      bottle_size_ml,
      location,
      archived: this.archive.includes(wine),
    };
  }

  /** The history view (B.8.8 with H3: `months`, `rating`, by_reason without the reason filter). */
  _cmd_history(payload) {
    if (payload.direction === "in") return this._historyIn(payload);
    const { before, limit = 100 } = payload;
    if (!isInt(limit, 1, 500)) {
      fail("invalid_input", "Limit.", "invalid_integer", { field: "limit", min: 1, max: 500 });
    }
    const matches = this._historyMatches(payload);
    const zeros = () => ({ bottles: 0, value_cents: 0 });
    const totals = {
      bottles: 0,
      value_cents: 0,
      unvalued: 0,
      by_reason: { drunk: zeros(), gifted: zeros(), other: zeros() },
    };
    const months = new Map();
    for (const { entry } of matches) {
      totals.bottles += entry.count;
      if (entry.value_cents === null) totals.unvalued += entry.count;
      else totals.value_cents += entry.count * entry.value_cents;
      const month = entryMonth(entry.at, this.timeZone);
      if (!months.has(month)) {
        months.set(month, { month, bottles: 0, by_reason: { drunk: 0, gifted: 0, other: 0 } });
      }
      const item = months.get(month);
      item.bottles += entry.count;
      item.by_reason[entry.reason] += entry.count;
    }
    for (const { entry } of this._historyMatches(payload, { ignoreReason: true })) {
      const part = totals.by_reason[entry.reason];
      part.bottles += entry.count;
      if (entry.value_cents !== null) part.value_cents += entry.count * entry.value_cents;
    }
    let page = matches;
    if (before !== undefined) {
      const index = this.consumption.indexOf(this._entry(before));
      page = matches.filter((match) => match.index < index);
    }
    const shown = page.slice(0, limit);
    const years = [
      ...new Set(this.consumption.map((entry) => zonedParts(entry.at, this.timeZone).year)),
    ].sort((a, b) => b - a);
    return {
      revision: this.revision,
      entries: shown.map(({ entry, wine }) => ({ ...entry, wine: this._historyWine(wine) })),
      next: page.length > limit ? shown.at(-1).entry.id : null,
      totals,
      years,
      months: [...months.values()],
      users: this._userNames(shown.map(({ entry }) => entry.user_id)),
    };
  }

  /** `history` with `direction: "in"` (B.8.10): the acquisition log. */
  _historyIn(payload) {
    const { before, limit = 100 } = payload;
    if (!isInt(limit, 1, 500)) {
      fail("invalid_input", "Limit.", "invalid_integer", { field: "limit", min: 1, max: 500 });
    }
    const matches = this._historyMatches(payload);
    const totals = this._additionTotals(matches);
    for (const type of ORIGIN_TYPES) totals.by_type[type] = 0;
    for (const { entry } of this._historyMatches(payload, { ignoreReason: true })) {
      totals.by_type[entry.source_type] += entry.count;
    }
    const months = new Map();
    for (const { entry } of matches) {
      const month = entryMonth(entry.at, this.timeZone);
      if (!months.has(month)) {
        months.set(month, { month, bottles: 0, by_type: { bought: 0, gift: 0, other: 0 } });
      }
      const item = months.get(month);
      item.bottles += entry.count;
      item.by_type[entry.source_type] += entry.count;
    }
    let page = matches;
    if (before !== undefined) {
      const index = this.acquisitions.indexOf(this._acq(before));
      page = matches.filter((match) => match.index < index);
    }
    const shown = page.slice(0, limit);
    const years = [
      ...new Set(this.acquisitions.map((entry) => zonedParts(entry.at, this.timeZone).year)),
    ].sort((a, b) => b - a);
    return {
      revision: this.revision,
      entries: shown.map(({ entry, wine }) => ({ ...entry, wine: this._historyWine(wine) })),
      next: page.length > limit ? shown.at(-1).entry.id : null,
      totals,
      years,
      months: [...months.values()],
      users: this._userNames(shown.map(({ entry }) => entry.user_id)),
    };
  }

  /** `totals` of the additions: bottles, the price of the priced ones, the unpriced bought ones. */
  _additionTotals(matches) {
    const totals = { bottles: 0, price_cents: 0, unpriced: 0, by_type: {} };
    for (const { entry } of matches) {
      totals.bottles += entry.count;
      if (entry.source_type !== "bought") continue;
      if (entry.price_cents === null) totals.unpriced += entry.count;
      else totals.price_cents += entry.count * entry.price_cents;
    }
    return totals;
  }

  /** `additions` of `history_stats` (B.8.10). */
  _additions({ year, start, end }) {
    const matches = this._historyMatches({ year, start, end, direction: "in" });
    const totals = this._additionTotals(matches);
    for (const type of ORIGIN_TYPES) totals.by_type[type] = 0;
    const shops = new Map();
    const givers = new Map();
    let pricedBottles = 0;
    let pricedCents = 0;
    for (const { entry } of matches) {
      totals.by_type[entry.source_type] += entry.count;
      const map = entry.source_type === "bought" ? shops : entry.source_type === "gift" ? givers : null;
      if (map && entry.source) map.set(entry.source, (map.get(entry.source) ?? 0) + entry.count);
      if (entry.source_type === "bought" && entry.price_cents !== null) {
        pricedBottles += entry.count;
        pricedCents += entry.count * entry.price_cents;
      }
    }
    const ranked = (map) =>
      [...map]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 5)
        .map(([name, bottles]) => ({ name, bottles }));
    return {
      totals,
      top_shops: ranked(shops),
      givers: ranked(givers),
      average_price_cents: pricedBottles ? Math.round(pricedCents / pricedBottles) : null,
    };
  }

  /** `users` of `history` (B.8.9): a name per user ID, null for a removed user. */
  _userNames(ids) {
    const names = {};
    for (const id of ids) {
      if (id === null || id === undefined) continue;
      names[id] = Object.hasOwn(this.users, id) ? this.users[id] : null;
    }
    return names;
  }

  /** The year in review (B.8.9): lists over the drunk bottles, runway over the last 365 days. */
  _cmd_history_stats({ year, start, end }) {
    const matches = this._historyMatches({ year, start, end });
    const months = new Map();
    for (const { entry } of matches) {
      const month = entryMonth(entry.at, this.timeZone);
      if (!months.has(month)) {
        months.set(month, { month, bottles: 0, by_reason: { drunk: 0, gifted: 0, other: 0 } });
      }
      const item = months.get(month);
      item.bottles += entry.count;
      item.by_reason[entry.reason] += entry.count;
    }
    const zeros = () => ({ bottles: 0, value_cents: 0 });
    const totals = {
      bottles: 0,
      value_cents: 0,
      unvalued: 0,
      by_reason: { drunk: zeros(), gifted: zeros(), other: zeros() },
    };
    const types = new Map();
    const regions = new Map();
    const grapes = new Map();
    const producers = new Map();
    const ratings = new Map();
    const people = new Map();
    let valuedBottles = 0;
    let valuedCents = 0;
    const add = (map, key, count) => map.set(key, (map.get(key) ?? 0) + count);
    for (const { entry, wine } of matches) {
      totals.bottles += entry.count;
      if (entry.value_cents === null) totals.unvalued += entry.count;
      else totals.value_cents += entry.count * entry.value_cents;
      const part = totals.by_reason[entry.reason];
      part.bottles += entry.count;
      if (entry.value_cents !== null) part.value_cents += entry.count * entry.value_cents;
      add(people, entry.user_id ?? null, entry.count);
      if (Number.isInteger(entry.rating)) {
        if (!ratings.has(entry.wine_id)) ratings.set(entry.wine_id, { wine, sum: 0, count: 0 });
        const item = ratings.get(entry.wine_id);
        item.sum += entry.rating;
        item.count += 1;
      }
      if (entry.reason !== "drunk") continue;
      add(types, wine.wine_type, entry.count);
      if (wine.region) add(regions, wine.region, entry.count);
      if (wine.producer) add(producers, wine.producer, entry.count);
      for (const grape of (wine.grape ?? "").split(",")) {
        if (grape.trim()) add(grapes, grape.trim(), entry.count);
      }
      if (entry.value_cents !== null) {
        valuedBottles += entry.count;
        valuedCents += entry.count * entry.value_cents;
      }
    }
    const ranked = (map, limit, key = "name") =>
      [...map]
        .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
        .slice(0, limit)
        .map(([name, bottles]) => ({ [key]: name, bottles }));
    const bestRated = [...ratings]
      .map(([wineId, { wine, sum, count }]) => ({
        wine: this._historyWine(wine),
        wine_id: wineId,
        average: Math.round((sum / count) * 10) / 10,
        ratings: count,
      }))
      .sort(
        (a, b) =>
          b.average - a.average || b.ratings - a.ratings || a.wine.name.localeCompare(b.wine.name),
      )
      .slice(0, 5);
    // Equal counts by name, unknown last (F-79).
    const nameOf = (userId) => (userId === null ? null : (this.users[userId] ?? ""));
    const byUser = [...people]
      .sort(
        (a, b) =>
          b[1] - a[1] ||
          (a[0] === null) - (b[0] === null) ||
          String(nameOf(a[0])).localeCompare(String(nameOf(b[0]))),
      )
      .map(([userId, bottles]) => ({ user_id: userId, bottles }));
    const since = this.now().getTime() - 365 * 86400000;
    const consumed = this.consumption
      .filter((entry) => new Date(entry.at).getTime() >= since)
      .reduce((sum, entry) => sum + entry.count, 0);
    const stock = this.wines.reduce((sum, wine) => sum + wine.quantity, 0);
    return {
      revision: this.revision,
      // `start` and `end` as sent, and `months` as in `history` (B.8.9 revision).
      start: start ?? null,
      end: end ?? null,
      months: [...months.values()],
      totals,
      by_type: ranked(types, Infinity, "wine_type"),
      top_regions: ranked(regions, 5),
      top_grapes: ranked(grapes, 5),
      top_producers: ranked(producers, 5),
      best_rated: bestRated,
      average_value_cents: valuedBottles ? Math.round(valuedCents / valuedBottles) : null,
      by_user: byUser,
      users: this._userNames(byUser.map((item) => item.user_id)),
      additions: this._additions({ year, start, end }),
      runway: {
        bottles: stock,
        consumed_365: consumed,
        years: consumed ? Math.round((stock / consumed) * 10) / 10 : null,
      },
    };
  }

  /** The filtered history as CSV (H3); the texts are those of the server (B.8.8). */
  _cmd_history_csv(payload) {
    // Like language_code of the server: de or en, anything else means English.
    const code = String(typeof payload.language === "string" ? payload.language : "")
      .trim()
      .toLowerCase()
      .replaceAll("_", "-")
      .split("-")[0];
    const text = CSV_TEXTS[code === "de" ? "de" : "en"];
    const incoming = payload.direction === "in";
    const separator = text.delimiter;
    const cell = (value) => {
      let result = value === null || value === undefined ? "" : String(value);
      if (/^[=+\-@]/.test(result)) result = `'${result}`;
      const quote = result.includes(separator) || /["\r\n]/.test(result);
      return quote ? `"${result.replaceAll('"', '""')}"` : result;
    };
    const money = (cents) => {
      if (cents === null || cents === undefined) return "";
      const rest = String(cents % 100).padStart(2, "0");
      return `${Math.floor(cents / 100)}${text.decimal}${rest}`;
    };
    const rows = this._historyMatches(payload).map(({ entry, wine }) => {
      let vintage = "";
      if (wine.vintage_kind === "known") vintage = String(wine.vintage);
      else if (wine.vintage_kind === "non_vintage") vintage = "NV";
      const common = [
        entryDay(entry.at, this.timeZone),
        wine.name,
        wine.producer,
        vintage,
        text.types[wine.wine_type],
        wine.bottle_size_ml,
        entry.count,
      ];
      const person = entry.user_id ? (this.users[entry.user_id] ?? "") : "";
      const archived = this.archive.includes(wine) ? text.yes : text.no;
      return incoming
        ? [
            ...common,
            text.source_types[entry.source_type],
            entry.source,
            money(entry.price_cents),
            entry.note,
            person,
            entry.stock_neutral ? text.yes : text.no,
            archived,
          ]
        : [
            ...common,
            text.reasons[entry.reason],
            person,
            money(entry.value_cents),
            entry.note,
            entry.rating,
            archived,
          ];
    });
    const header = incoming ? text.additions_headers : text.headers;
    const csv = [header, ...rows].map((row) => row.map(cell).join(separator)).join("\r\n");
    return {
      filename: `wine-${incoming ? "additions" : "history"}-${entryDay(this.now(), this.timeZone)}.csv`,
      csv: `﻿${csv}\r\n`,
    };
  }

  /** Fills the history with entries and archived wines, e.g. sampleHistory(). */
  seedHistory({ consumption = [], archive = [], acquisitions = [] }) {
    this.archive = structuredClone(archive).map((wine) => ({
      reserved: 0,
      reserved_note: null,
      tags: [],
      ...wine,
    }));
    this.consumption = structuredClone(consumption).map((entry) => ({ user_id: null, ...entry }));
    this.acquisitions = structuredClone(acquisitions).map((entry) => ({
      price_cents: null,
      note: null,
      source: null,
      stock_neutral: false,
      user_id: null,
      ...entry,
    }));
    this._changed();
  }

  /** Reserves bottles of a wine of the sample (B.8.9), as `save` would. */
  seedReservation(name, reserved, note = null) {
    const wine = this.findByName(name);
    if (!wine) return;
    wine.reserved = Math.min(reserved, wine.quantity);
    wine.reserved_note = wine.reserved > 0 ? note : null;
    this._changed();
  }

  /** The records of a wine as `list` sends them, oldest first, with the keeping time. */
  _records(wineId) {
    const wine = this.wines.find((entry) => entry.id === wineId);
    return this.opened
      .filter((record) => record.wine_id === wineId)
      .map(({ wine_id: _wine, user_id: _user, ...record }) => {
        const keeps = keepingDays(wine?.wine_type, record.preservation);
        return { ...record, keeps_min_days: keeps.min, keeps_max_days: keeps.max };
      });
  }

  _record(id) {
    return (
      this.opened.find((record) => record.id === id) ??
      fail("not_found", "The open bottle was not found.", "opened_not_found")
    );
  }

  _preservation(value) {
    if (!PRESERVATIONS.includes(value)) {
      fail("invalid_input", "Unknown storage.", "unknown_value", { field: "preservation" });
    }
    return value;
  }

  _openedNote(note) {
    if (note === undefined || note === null) return null;
    const text = typeof note === "string" ? note.trim() : null;
    if (text === null) fail("invalid_input", "Note: text required.", "text_required", { field: "note" });
    if ([...text].length > MAX_OPENED_NOTE) {
      fail("invalid_input", "Note too long.", "text_too_long", { field: "note", max: MAX_OPENED_NOTE });
    }
    if (/[\u0000-\u001f\u007f-\u009f]/.test(text)) {
      fail("invalid_input", "Note: one line.", "control_characters", { field: "note" });
    }
    return text === "" ? null : text;
  }

  _cmd_tag_rename({ revision, from, to }) {
    this._checkRevision(revision);
    if (typeof to !== "string") {
      fail("invalid_input", "Tag: text required.", "text_required", { field: "to" });
    }
    const target = normalizeTags([to]);
    validateTags(target);
    const key = normalizeIdentity(from);
    const wines = [...this.wines, ...this.archive];
    const hit = wines.filter((wine) => wine.tags.some((tag) => normalizeIdentity(tag) === key));
    if (hit.length === 0) fail("not_found", "No wine has this tag.", "tag_not_found");
    for (const wine of hit) {
      // A merge keeps one tag; a wine with the new name keeps its spelling.
      const kept = wine.tags.filter((tag) => normalizeIdentity(tag) !== key);
      const present = kept.some((tag) => normalizeIdentity(tag) === normalizeIdentity(target[0]));
      wine.tags = normalizeTags(present ? kept : [...kept, target[0]]);
    }
    return { revision: this._changed(), changed: hit.length };
  }

  _cmd_tag_delete({ revision, tag }) {
    this._checkRevision(revision);
    const key = normalizeIdentity(tag);
    const hit = [...this.wines, ...this.archive].filter((wine) =>
      wine.tags.some((have) => normalizeIdentity(have) === key),
    );
    if (hit.length === 0) fail("not_found", "No wine has this tag.", "tag_not_found");
    for (const wine of hit) {
      wine.tags = wine.tags.filter((have) => normalizeIdentity(have) !== key);
    }
    return { revision: this._changed(), changed: hit.length };
  }

  _cmd_open({ wine_id: id, withdraw = true, preservation = "standard", note, opened_at: at }, user) {
    const wine = this._find(id);
    if (typeof withdraw !== "boolean") {
      fail("invalid_input", "withdraw: boolean required.", "flag_required", { field: "withdraw" });
    }
    this._preservation(preservation);
    const text = this._openedNote(note);
    const openedAt = at === undefined ? this.now().toISOString() : this._at(at, "opened_at");
    if (this.opened.length >= MAX_OPENED) {
      fail("invalid_input", "Too many open bottles.", "too_many_opened", { maximum: MAX_OPENED });
    }
    if (withdraw && wine.quantity < 1) {
      fail("invalid_input", "Not enough bottles.", "quantity_below_zero", { quantity: wine.quantity });
    }
    const record = {
      id: crypto.randomUUID(),
      wine_id: wine.id,
      opened_at: openedAt,
      preservation,
      note: text,
      user_id: user.id ?? null,
    };
    this.opened.push(record);
    this.opened.sort((a, b) => (a.opened_at < b.opened_at ? -1 : a.opened_at > b.opened_at ? 1 : 0));
    let result;
    if (withdraw) {
      // The same code as - 1: reservation, undo, consumption entry, user.
      result = this._cmd_adjust({ wine_id: wine.id, delta: -1 }, user);
    } else {
      result = this._book(wine, wine.quantity, user);
      result.consumption_id = null;
    }
    this.lastBooking.get(user.id).openedId = record.id;
    const previous = withdraw ? wine.quantity + 1 : wine.quantity;
    return {
      revision: result.revision,
      opened_id: record.id,
      consumption_id: result.consumption_id ?? null,
      previous,
      quantity: wine.quantity,
      undo: true,
    };
  }

  _cmd_opened_update({ revision, entry_id: id, preservation, note, opened_at: at }, user) {
    this._checkRevision(revision);
    const record = this._record(id);
    record.preservation = this._preservation(preservation);
    record.note = this._openedNote(note);
    if (at !== undefined) {
      record.opened_at = this._at(at, "opened_at");
      this.opened.sort((a, b) => (a.opened_at < b.opened_at ? -1 : a.opened_at > b.opened_at ? 1 : 0));
    }
    // The undo of the opening stays possible, one revision further.
    const booking = this.lastBooking.get(user.id);
    if (booking?.openedId === id && booking.revision === this.revision) {
      booking.revision = this.revision + 1;
    }
    return { revision: this._changed() };
  }

  _cmd_opened_finish({ revision, entry_id: id }, user) {
    this._checkRevision(revision);
    this._record(id);
    this.opened = this.opened.filter((record) => record.id !== id);
    const booking = this.lastBooking.get(user.id);
    if (booking?.openedId === id) this.lastBooking.delete(user.id);
    return { revision: this._changed() };
  }

  /** Test and harness helper: tags for a wine by name. */
  seedTags(name, tags) {
    const wine = this.findByName(name);
    if (!wine) return;
    wine.tags = normalizeTags(tags);
    this._changed();
  }

  /** Test and harness helper: an open bottle `days` ago (UTC midday). */
  seedOpened(name, { days = 0, preservation = "standard", note = null } = {}) {
    const wine = this.findByName(name);
    if (!wine) return null;
    const at = new Date(this.now().getTime() - days * 86_400_000).toISOString();
    const record = {
      id: crypto.randomUUID(),
      wine_id: wine.id,
      opened_at: at,
      preservation,
      note,
      user_id: null,
    };
    this.opened.push(record);
    this.opened.sort((a, b) => (a.opened_at < b.opened_at ? -1 : 1));
    this._changed();
    return record;
  }

  _cmd_set_quantity({ revision, wine_id: id, quantity }, user) {
    this._checkRevision(revision);
    if (!isInt(quantity, 0, 1000)) {
      fail("invalid_input", "Quantity: whole number from 0 to 1000 required.", "invalid_integer", {
        field: "quantity",
        min: 0,
        max: 1000,
      });
    }
    return this._book(this._find(id), quantity, user);
  }

  /**
   * The stocktake of one wine (B.8.14): no revision, the stock must still be `expected`.
   * It sets the quantity and `counted_at`, writes no log entry and can be undone.
   */
  _cmd_count({ wine_id: id, quantity, expected }, user) {
    for (const [field, label, value] of [
      ["quantity", "Quantity", quantity],
      ["expected", "Expected quantity", expected],
    ]) {
      if (!isInt(value, 0, 1000)) {
        fail("invalid_input", `${label}: whole number from 0 to 1000 required.`, "invalid_integer", {
          field,
          min: 0,
          max: 1000,
        });
      }
    }
    const wine = this._find(id);
    if (wine.quantity !== expected) {
      fail("conflict", `The stock changed in the meantime. It is now ${wine.quantity}.`, "count_changed", {
        quantity: wine.quantity,
      });
    }
    const previous = wine.quantity;
    const reservation = { reserved: wine.reserved, reserved_note: wine.reserved_note };
    const countedBefore = wine.counted_at ?? null;
    const now = new Date().toISOString();
    wine.quantity = quantity;
    clampReserved(wine);
    if (quantity !== previous) wine.updated_at = now;
    wine.counted_at = now;
    const revision = this.revision + 1;
    this.lastBooking.set(user.id, { revision, wineId: wine.id, previous, reservation, countedBefore });
    this._changed();
    return { revision, wine_id: wine.id, quantity, counted_at: now, undo: true };
  }

  _cmd_delete({ revision, wine_id: id, with_history: withHistory = false }) {
    this._checkRevision(revision);
    const wine = this._find(id);
    if (wine.quantity !== 0) fail("invalid_input", "A wine can only be deleted at quantity 0.", "delete_needs_empty");
    if (typeof withHistory !== "boolean") {
      fail("invalid_input", "with_history: boolean required.", "flag_required", { field: "with_history" });
    }
    this.wines = this.wines.filter((entry) => entry !== wine);
    this.opened = this.opened.filter((record) => record.wine_id !== wine.id);
    // A wine with entries keeps them in the archive, unless told otherwise (B.8.8).
    const archived =
      !withHistory &&
      [...this.consumption, ...this.acquisitions].some((entry) => entry.wine_id === wine.id);
    if (archived) this.archive.push(wine);
    else {
      this.consumption = this.consumption.filter((entry) => entry.wine_id !== wine.id);
      this.acquisitions = this.acquisitions.filter((entry) => entry.wine_id !== wine.id);
    }
    return { revision: this._changed(), archived };
  }

  _cmd_undo({ revision }, user) {
    const booking = this.lastBooking.get(user.id);
    if (!booking || booking.revision !== revision || revision !== this.revision) {
      fail("undo_unavailable", "Undo is no longer possible.");
    }
    this.lastBooking.delete(user.id);
    if (booking.openedId) {
      this.opened = this.opened.filter((record) => record.id !== booking.openedId);
    }
    if (booking.acquisitionIds) {
      this.acquisitions = this.acquisitions.filter(
        (entry) => !booking.acquisitionIds.includes(entry.id),
      );
      this._dropUnusedArchive();
    }
    if (booking.before) {
      this.wines = booking.before;
      return { revision: this._changed(), wine_id: null, quantity: null, imported: true };
    }
    const wine = this._find(booking.wineId);
    wine.quantity = booking.previous;
    Object.assign(wine, booking.reservation);
    clampReserved(wine);
    if ("countedBefore" in booking) wine.counted_at = booking.countedBefore;
    if (booking.consumptionId) {
      this.consumption = this.consumption.filter((entry) => entry.id !== booking.consumptionId);
    }
    return { revision: this._changed(), wine_id: wine.id, quantity: wine.quantity };
  }

  _cmd_export() {
    return {
      json: JSON.stringify(
        {
          format_version: NEWEST_FORMAT,
          wines: this.wines,
          consumption: this.consumption,
          acquisitions: this.acquisitions,
          opened: this.opened,
          archive: this.archive,
        },
        null,
        2,
      ),
      filename: `wine-inventory-${new Date().toISOString().slice(0, 10)}.json`,
    };
  }

  /** The text of `json_gzip`: base64, then gzip (B.8.8). Async, like reading a stream. */
  async _gunzip(encoded) {
    const bad = () =>
      fail("invalid_input", "Backup: not valid base64 or gzip.", "restore_bad_encoding");
    if (typeof encoded !== "string" || !/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) bad();
    let bytes;
    try {
      bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
    } catch {
      bad();
    }
    let text;
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
      text = await new Response(stream).text();
    } catch {
      bad();
    }
    if (text.length > MAX_RESTORED_TEXT) {
      fail("invalid_input", "Backup: too large.", "restore_too_large");
    }
    return text;
  }

  _cmd_restore({ revision, json, json_gzip: compressed, confirmed }) {
    // The order of the server: confirmed, payload, unpacking, revision, parsing.
    if (confirmed !== true) fail("invalid_input", "The restore must be confirmed.", "restore_unconfirmed");
    if ((json == null) === (compressed == null)) {
      fail("invalid_input", "Send json or json_gzip.", "restore_payload_required");
    }
    if (compressed == null) {
      this._checkRevision(revision);
      return this._restoreText(json);
    }
    return this._gunzip(compressed).then((text) => {
      this._checkRevision(revision);
      return this._restoreText(text);
    });
  }

  _restoreText(json) {
    if (typeof json !== "string") fail("invalid_input", "Backup: JSON text required.", "backup_not_text");
    let document;
    try {
      document = JSON.parse(json);
    } catch {
      fail("invalid_input", "Backup: not valid JSON.", "backup_not_json");
    }
    const unknownFormat = () => fail("invalid_input", "Backup: unknown format.", "backup_unknown_format");
    const sections = ["consumption", "archive", "acquisitions", "opened"];
    const keys = document && typeof document === "object" ? Object.keys(document) : [];
    if (
      Array.isArray(document) ||
      !keys.includes("format_version") ||
      !keys.includes("wines") ||
      keys.some((key) => !["format_version", "wines", ...sections].includes(key))
    ) {
      unknownFormat();
    }
    const version = document.format_version;
    if (!Number.isInteger(version) || version < 1 || version > NEWEST_FORMAT) {
      fail("invalid_input", "Backup: this format version is not supported.", "backup_unsupported_version");
    }
    if (version < OLDEST_FORMAT) {
      fail(
        "invalid_input",
        `Backup: format ${version} comes from a version before 0.11.0 and can no longer be restored. Restore it with release 0.12.5 and export again.`,
        "backup_too_old",
        { version },
      );
    }
    // Every section of the baseline is there (B.8.12).
    if (sections.some((name) => !(name in document))) unknownFormat();
    if (!Array.isArray(document.wines)) fail("invalid_input", "Wine list: list required.", "list_required");
    // Format 8 added counted_at; a format 7 wine that has it is refused (F-74).
    const known = version === 7 ? FORMAT_7_WINE_FIELDS : STORED_WINE_FIELDS;
    const checkFields = (wines, log) =>
      wines.forEach((wine, index) => {
        const at = { position: index + 1, log };
        if (!wine || typeof wine !== "object" || Array.isArray(wine)) {
          fail("invalid_input", "Wine: object required.", "object_required", { subject: "wine", ...at });
        }
        if (Object.keys(wine).some((name) => !known.includes(name))) {
          fail("invalid_input", "Wine: unknown or disallowed fields.", "unknown_fields", { subject: "wine", ...at });
        }
        if (known.some((name) => !(name in wine))) {
          fail("invalid_input", "Wine: fields are missing.", "fields_missing", at);
        }
      });
    checkFields(document.wines, "wine");
    if (Array.isArray(document.archive)) checkFields(document.archive, "archive");
    const { consumption, archive, acquisitions, opened } = document;
    if (!Array.isArray(acquisitions)) {
      fail("invalid_input", "Acquisition log: list required.", "acquisition_list_required");
    }
    if (acquisitions.length > MAX_ACQUISITIONS) {
      fail("invalid_input", "Too many entries.", "too_many_acquisitions", {
        maximum: MAX_ACQUISITIONS,
      });
    }
    if (!Array.isArray(opened)) {
      fail("invalid_input", "Open bottles: list required.", "opened_list_required");
    }
    if (opened.length > MAX_OPENED) {
      fail("invalid_input", "Too many open bottles.", "too_many_opened", { maximum: MAX_OPENED });
    }
    if (!Array.isArray(consumption)) {
      fail("invalid_input", "Consumption log: list required.", "consumption_list_required");
    }
    if (!Array.isArray(archive)) {
      fail("invalid_input", "Archive: list required.", "archive_list_required");
    }
    const ids = new Set();
    for (const wine of [...document.wines, ...archive]) {
      // The upgrade step 7 to 8 (B.8.14).
      if (version === 7) wine.counted_at = null;
      if (!validCountedAt(wine.counted_at)) {
        fail("invalid_input", "Counted at: UTC timestamp (ISO 8601) required.", "invalid_timestamp", {
          field: "counted_at",
        });
      }
      wine.tags = normalizeTags(wine.tags);
      validateWine(wine);
      if (typeof wine.id !== "string" || ids.has(wine.id)) {
        fail("invalid_input", "Duplicate or missing ID.", "duplicate_wine_id", {
          position: document.wines.indexOf(wine) + 1,
        });
      }
      ids.add(wine.id);
    }
    consumption.forEach((entry, index) => {
      if (!ids.has(entry?.wine_id)) {
        fail("invalid_input", "Unknown wine.", "consumption_wine_unknown", { position: index + 1 });
      }
      entry.rating ??= null;
    });
    const acquisitionIds = new Set();
    acquisitions.forEach((entry, index) => {
      const position = index + 1;
      const keys = ["id", "wine_id", "at", "count", "source_type", "source", "price_cents", "note", "stock_neutral"];
      if (!keys.every((key) => key in (entry ?? {}))) {
        fail("invalid_input", "Fields missing.", "acquisition_fields_missing");
      }
      if (!ids.has(entry.wine_id)) {
        fail("invalid_input", "Unknown wine.", "acquisition_wine_unknown", { position });
      }
      if (acquisitionIds.has(entry.id)) {
        fail("invalid_input", "Duplicate ID.", "duplicate_acquisition_id", { position });
      }
      acquisitionIds.add(entry.id);
      entry.user_id ??= null;
    });
    this.preRestore = structuredClone(this.wines);
    this.wines = structuredClone(document.wines);
    this.consumption = structuredClone(consumption).sort((a, b) =>
      a.at < b.at ? -1 : a.at > b.at ? 1 : 0,
    );
    this.acquisitions = structuredClone(acquisitions).sort((a, b) =>
      a.at < b.at ? -1 : a.at > b.at ? 1 : 0,
    );
    this.opened = structuredClone(opened);
    this.archive = structuredClone(archive);
    this.lastBooking.clear();
    return { revision: this._changed() };
  }

  /** A change made on another device. */
  otherDevice(change) {
    const wine = this.wines.find((entry) => entry.quantity > 0) ?? this.wines[0];
    if (!wine) return;
    change(wine, this);
    this._changed();
  }

  findByName(name) {
    return this.wines.find((w) => normalizeIdentity(w.name) === normalizeIdentity(name));
  }
}

/**
 * Mimics the parts of home-assistant-js-websocket's Connection the panel uses.
 * A lost connection rejects pending requests with the library's numeric code 3,
 * which errors.js turns into `connection_lost`.
 */
export class MockConnection extends EventTarget {
  constructor(server, user, { latency = 60 } = {}) {
    super();
    this.server = server;
    this.user = user;
    this.latency = latency;
    this.connected = true;
    this._inFlight = new Set();
    this._subscriptions = new Set();
  }

  _lost() {
    return { type: "result", success: false, error: { code: 3, message: "Connection lost" } };
  }

  _deliver(work, delay = this.latency) {
    if (!this.connected) return Promise.reject(this._lost());
    return new Promise((resolve, reject) => {
      const entry = { reject };
      this._inFlight.add(entry);
      setTimeout(() => {
        if (!this._inFlight.delete(entry)) return;
        // A command may answer later (restore with json_gzip decompresses).
        Promise.resolve()
          .then(work)
          .then((result) => resolve(structuredClone(result)), reject);
      }, delay);
    });
  }

  sendMessagePromise(message) {
    // Home Assistant's own history command, which has no prefix.
    if (message.type === "history/history_during_period") {
      return this._deliver(() => this.server.historyDuring(message));
    }
    const ai = AI_COMMANDS.some((command) => message.type === PREFIX + command);
    const delay = ai ? this.server.analyzeDelay : this.latency;
    return this._deliver(() => this.server.handle(message, this.user), delay);
  }

  async subscribeMessage(callback, message) {
    await this._deliver(() => {
      this.server.log.push(structuredClone(message));
      if (message.type !== `${PREFIX}subscribe`) {
        fail("unknown_command", "Unknown command.");
      }
      return null;
    });
    const notify = (event) => setTimeout(() => callback(structuredClone(event)), this.latency / 2);
    this.server.subscribers.add(notify);
    this._subscriptions.add(notify);
    return async () => {
      this.server.subscribers.delete(notify);
      this._subscriptions.delete(notify);
    };
  }

  get subscriptionCount() {
    return this._subscriptions.size;
  }

  disconnect() {
    if (!this.connected) return;
    this.connected = false;
    for (const notify of this._subscriptions) this.server.subscribers.delete(notify);
    this._subscriptions.clear();
    for (const entry of this._inFlight) entry.reject(this._lost());
    this._inFlight.clear();
    this.dispatchEvent(new Event("disconnected"));
  }

  reconnect() {
    if (this.connected) return;
    this.connected = true;
    this.dispatchEvent(new Event("ready"));
  }
}

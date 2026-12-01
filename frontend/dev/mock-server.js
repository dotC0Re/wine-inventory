// In-memory stand-in for the integration's WebSocket API (spec B.8 and B.8.1),
// plus a stand-in for the connection object of Home Assistant. It rejects
// unknown keys, so that a payload that drifts from the contract is noticed.
// For development and tests only; never part of the bundle.

import { WINE_TYPES, identityKey, normalizeIdentity } from "../src/logic.js";

const PREFIX = "wine_inventory/";
const OPTIONAL_TEXT = { producer: 160, region: 160, grape: 160, note: 500 };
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
];
const SOURCES = ["unknown", "manual", "source_text", "ai_estimate"];

/** [required keys, optional keys] per command. */
const SCHEMAS = {
  list: [[], []],
  subscribe: [[], []],
  create: [["wine"], ["confirm_duplicate"]],
  save: [["revision", "wine_id", "fields"], ["confirm_duplicate"]],
  adjust: [["wine_id", "delta"], []],
  set_quantity: [["revision", "wine_id", "quantity"], []],
  delete: [["revision", "wine_id"], []],
  undo: [["revision"], []],
  export: [[], []],
  restore: [["revision", "json", "confirmed"], []],
};
const WRITES = ["create", "save", "adjust", "set_quantity", "delete", "undo", "restore"];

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

function validateWine(wine) {
  const bad = (what) =>
    fail("invalid_input", `${what}: invalid value.`, "unknown_value", { field: what });
  if (typeof wine.name !== "string" || !wine.name || wine.name.length > 160) bad("name");
  for (const [field, limit] of Object.entries(OPTIONAL_TEXT)) {
    const value = wine[field];
    if (value !== null && (typeof value !== "string" || value.length > limit)) bad(field);
  }
  if (wine.vintage !== null && !isInt(wine.vintage, 1900, 2200)) bad("vintage");
  if (!["known", "non_vintage", "unknown"].includes(wine.vintage_kind)) bad("vintage_kind");
  if ((wine.vintage_kind === "known") !== (wine.vintage !== null)) bad("vintage_kind");
  if (!WINE_TYPES.includes(wine.wine_type)) bad("wine_type");
  if (!isInt(wine.bottle_size_ml, 50, 30000)) bad("bottle_size_ml");
  if (!isInt(wine.quantity, 0, 1000)) bad("quantity");
  if (wine.value_cents !== null && !isInt(wine.value_cents, 0, 10_000_000)) bad("value_cents");
  const { drink_from: from, drink_until: until } = wine;
  if ((from === null) !== (until === null)) bad("drink_from");
  if (from !== null && (!isInt(from, 1900, 2200) || !isInt(until, 1900, 2200) || from > until)) {
    bad("drink_until");
  }
  if (!SOURCES.includes(wine.maturity_source)) bad("maturity_source");
  if ((wine.maturity_source === "unknown") !== (from === null)) bad("maturity_source");
}

function normalizeText(wine) {
  if (typeof wine.name === "string") wine.name = wine.name.trim();
  for (const field of Object.keys(OPTIONAL_TEXT)) {
    if (typeof wine[field] === "string") wine[field] = wine[field].trim() || null;
  }
  return wine;
}

export function statusFor(wine, year) {
  if (wine.drink_from === null) return "unknown";
  if (year < wine.drink_from) return "too_early";
  if (year > wine.drink_until) return "past_window";
  if (wine.drink_until <= year + 1) return "due_soon";
  return "ready";
}

export class MockServer {
  constructor({ wines = [], year = new Date().getFullYear() } = {}) {
    this.year = year;
    this.revision = 1;
    this.wines = [];
    this.preRestore = null;
    this.subscribers = new Set();
    this.lastBooking = new Map();
    /** Code with which the next command fails, e.g. "storage_error". */
    this.failNext = null;
    /** Every message received, for inspecting payloads. */
    this.log = [];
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
      added_at: now,
      updated_at: now,
      ...wine,
      vintage_kind: wine.vintage_kind ?? (wine.vintage ? "known" : "unknown"),
      maturity_source: wine.maturity_source ?? (wine.drink_from ? "manual" : "unknown"),
    }));
    this.lastBooking.clear();
    this._changed();
  }

  _changed() {
    this.revision += 1;
    for (const notify of this.subscribers) notify({ revision: this.revision });
    return this.revision;
  }

  _list() {
    const wines = this.wines.map((wine) => ({ ...wine, status: statusFor(wine, this.year) }));
    const summary = {
      bottles: 0,
      priority_bottles: 0,
      value_cents: 0,
      unvalued_bottles: 0,
      active_wines: 0,
    };
    for (const wine of wines) {
      summary.bottles += wine.quantity;
      if (wine.status === "due_soon" || wine.status === "past_window") {
        summary.priority_bottles += wine.quantity;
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

  _checkRevision(revision) {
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
    wine.quantity = quantity;
    wine.updated_at = new Date().toISOString();
    const revision = this.revision + 1;
    this.lastBooking.set(user.id, { revision, wineId: wine.id, previous });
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
    if (command === "restore" && !user.is_admin) fail("forbidden", "Administrators only.");
    return this[`_cmd_${command}`](payload, user);
  }

  _cmd_list() {
    return this._list();
  }

  _cmd_create({ wine, confirm_duplicate: confirmed }) {
    for (const key of Object.keys(wine)) {
      if (!WINE_FIELDS.includes(key)) fail("invalid_input", `Unknown field: ${key}`, "unknown_fields", { subject: "wine" });
    }
    if (!isInt(wine.quantity, 1, 1000)) fail("invalid_input", "Quantity: whole number from 1 to 1000 required.", "invalid_integer", {
      field: "quantity",
      min: 1,
      max: 1000,
    });
    const hasWindow = wine.drink_from !== null && wine.drink_from !== undefined;
    const record = normalizeText({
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
      ...wine,
    });
    validateWine(record);
    this._checkDuplicate(record, null, confirmed);
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    this.wines.push({ id, ...record, added_at: now, updated_at: now });
    return { revision: this._changed(), wine_id: id };
  }

  _cmd_save({ revision, wine_id: id, fields, confirm_duplicate: confirmed }) {
    for (const key of Object.keys(fields)) {
      if (key === "quantity" || !WINE_FIELDS.includes(key)) {
        fail("invalid_input", `Field not allowed: ${key}`, "unknown_fields", { subject: "change" });
      }
    }
    this._checkRevision(revision);
    const wine = this._find(id);
    const next = normalizeText({ ...wine, ...fields });
    validateWine(next);
    if (identityKey(next) !== identityKey(wine)) this._checkDuplicate(next, id, confirmed);
    Object.assign(wine, next, { updated_at: new Date().toISOString() });
    return { revision: this._changed() };
  }

  _cmd_adjust({ wine_id: id, delta }, user) {
    if (!isInt(delta, -1000, 1000) || delta === 0) fail("invalid_input", "Invalid booking.", "invalid_delta", { maximum: 1000 });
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
    return this._book(wine, quantity, user);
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

  _cmd_delete({ revision, wine_id: id }) {
    this._checkRevision(revision);
    const wine = this._find(id);
    if (wine.quantity !== 0) fail("invalid_input", "A wine can only be deleted at quantity 0.", "delete_needs_empty");
    this.wines = this.wines.filter((entry) => entry !== wine);
    return { revision: this._changed() };
  }

  _cmd_undo({ revision }, user) {
    const booking = this.lastBooking.get(user.id);
    if (!booking || booking.revision !== revision || revision !== this.revision) {
      fail("undo_unavailable", "Undo is no longer possible.");
    }
    this.lastBooking.delete(user.id);
    const wine = this._find(booking.wineId);
    wine.quantity = booking.previous;
    return { revision: this._changed(), wine_id: wine.id, quantity: wine.quantity };
  }

  _cmd_export() {
    return {
      json: JSON.stringify({ format_version: 1, wines: this.wines }, null, 2),
      filename: `wine-inventory-${new Date().toISOString().slice(0, 10)}.json`,
    };
  }

  _cmd_restore({ revision, json, confirmed }) {
    if (confirmed !== true) fail("invalid_input", "The restore must be confirmed.", "restore_unconfirmed");
    this._checkRevision(revision);
    let document;
    try {
      document = JSON.parse(json);
    } catch {
      fail("invalid_input", "Backup: not valid JSON.", "backup_not_json");
    }
    if (document?.format_version !== 1 || !Array.isArray(document.wines)) {
      fail("invalid_input", "Backup: unknown format.", "backup_unknown_format");
    }
    const ids = new Set();
    for (const wine of document.wines) {
      validateWine(wine);
      if (typeof wine.id !== "string" || ids.has(wine.id)) {
        fail("invalid_input", "Duplicate or missing ID.", "duplicate_wine_id", {
          position: document.wines.indexOf(wine) + 1,
        });
      }
      ids.add(wine.id);
    }
    this.preRestore = structuredClone(this.wines);
    this.wines = structuredClone(document.wines);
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

/** Mimics the parts of home-assistant-js-websocket's Connection the panel uses. */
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

  _deliver(work) {
    if (!this.connected) return Promise.reject(this._lost());
    return new Promise((resolve, reject) => {
      const entry = { reject };
      this._inFlight.add(entry);
      setTimeout(() => {
        if (!this._inFlight.delete(entry)) return;
        try {
          resolve(structuredClone(work()));
        } catch (error) {
          reject(error);
        }
      }, this.latency);
    });
  }

  sendMessagePromise(message) {
    return this._deliver(() => this.server.handle(message, this.user));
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

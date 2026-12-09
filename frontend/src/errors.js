// Turns whatever the WebSocket layer rejects with into one shape.

/**
 * Error codes of the integration (spec B.8), as the server's WebSocket layer
 * sends them. Anything else becomes `unknown`, so a new server code shows a
 * generic text instead of a missing translation.
 */
export const SERVER_CODES = [
  "invalid_input",
  "forbidden",
  "not_found",
  "conflict",
  "duplicate",
  "undo_unavailable",
  "storage_error",
  "ai_unavailable",
];

/** Codes Home Assistant itself can answer with. */
const ALIASES = {
  invalid_format: "invalid_input",
  unauthorized: "forbidden",
  unknown_command: "not_loaded",
};

/** ERR_CONNECTION_LOST of home-assistant-js-websocket. */
const LIBRARY_CONNECTION_LOST = 3;

export class InventoryError extends Error {
  /**
   * @param {string} code a server code, or connection_lost, offline,
   *   not_loaded or unknown
   * @param {string} [detail] the server's message (English)
   * @param {{key?: string, placeholders?: object}} [translation] what the
   *   server sent to name a translation of the message
   */
  constructor(code, detail = "", { key = "", placeholders = {} } = {}) {
    super(detail || code);
    this.name = "InventoryError";
    this.code = code;
    this.detail = detail;
    this.key = key;
    this.placeholders = placeholders;
  }
}

function plainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : {};
}

/**
 * Turns anything a request rejects with (a server error, the library's
 * numeric code, an InventoryError already) into an InventoryError.
 */
export function toInventoryError(raw) {
  if (raw instanceof InventoryError) return raw;
  // The library rejects with a bare number or wraps it in a result message.
  const error = raw?.error ?? raw;
  const rawCode = typeof error === "number" ? error : error?.code;
  if (rawCode === LIBRARY_CONNECTION_LOST) return new InventoryError("connection_lost");
  let code = Object.hasOwn(ALIASES, rawCode) ? ALIASES[rawCode] : rawCode;
  // The integration is not loaded (a reload, or unloaded): not a missing wine.
  if (code === "not_found" && error?.translation_key === "not_loaded") code = "not_loaded";
  const detail = typeof error?.message === "string" ? error.message : "";
  const translation = {
    key: typeof error?.translation_key === "string" ? error.translation_key : "",
    placeholders: plainObject(error?.translation_placeholders),
  };
  if (SERVER_CODES.includes(code) || code === "not_loaded") {
    return new InventoryError(code, detail, translation);
  }
  return new InventoryError("unknown", detail);
}

/**
 * An error of `list` or `subscribe`. Neither asks for a particular wine, so the
 * server's `not_found` can only mean that the integration is not loaded.
 */
export function toLoadError(raw) {
  const error = toInventoryError(raw);
  return error.code === "not_found"
    ? new InventoryError("not_loaded", error.detail, error)
    : error;
}

/** Placeholders that name a field or a kind of object by key. */
const NAMED = { field: "fieldname_", subject: "subject_" };

/** Keys whose text already starts with the position of the wine in the file. */
const OWN_POSITION = new Set([
  "duplicate_wine_id",
  "consumption_wine_unknown",
  "duplicate_consumption_id",
  "archive_wine_not_empty",
  "archive_wine_unused",
  "duplicate_acquisition_id",
  "acquisition_wine_unknown",
  "duplicate_opened_id",
  "opened_wine_unknown",
]);

/** The text of the server's translation key, or "" if the panel has none. */
function translatedText(t, error) {
  const key = `exc_${error.key}`;
  if (!error.key || !t.has(key)) return "";
  const params = { ...error.placeholders };
  for (const [name, prefix] of Object.entries(NAMED)) {
    const value = params[name];
    if (typeof value === "string" && t.has(prefix + value)) params[name] = t(prefix + value);
  }
  const text = t(key, params);
  const position = error.placeholders.position;
  return position !== undefined && !OWN_POSITION.has(error.key)
    ? t(positionKey(error.placeholders.log, error.detail), { position, text })
    : text;
}

const LOG_KEYS = {
  wine: "exc_in_wine",
  archive: "exc_in_archived",
  consumption: "exc_in_consumption",
  acquisition: "exc_in_acquisition",
  opened: "exc_in_opened",
};

/**
 * Which list a position counts in: the server's placeholder `log` (F-135)
 * when it sends one; an older server's English message tells otherwise:
 * "Consumption entry 3: ...", "Acquisition entry 3: ...", "Archived wine 3:
 * ...", else a wine (F-164).
 */
function positionKey(log, detail) {
  if (Object.hasOwn(LOG_KEYS, log)) return LOG_KEYS[log];
  if (/^Consumption entry \d/.test(detail)) return "exc_in_consumption";
  if (/^Acquisition entry \d/.test(detail)) return "exc_in_acquisition";
  if (/^Archived wine \d/.test(detail)) return "exc_in_archived";
  return "exc_in_wine";
}

/**
 * Localised text for an error. The server's translation key wins. Without a
 * key the panel knows, the text of the error code is shown and, for invalid
 * input, what the server said (in English).
 */
export function errorText(t, error) {
  const item = error.placeholders?.item;
  const text = codeText(t, error);
  // An import names the item it rejects, counted from 1 (B.8.3).
  return item === undefined ? text : t("exc_in_item", { item, text });
}

function codeText(t, error) {
  const translated = translatedText(t, error);
  if (translated) return translated;
  const text = t(`server_${error.code}`);
  const showDetail = error.code === "invalid_input" || error.code === "unknown";
  return showDetail && error.detail
    ? `${text} ${t("server_detail", { message: error.detail })}`
    : text;
}

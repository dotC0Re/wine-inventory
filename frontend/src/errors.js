// Turns whatever the WebSocket layer rejects with into one shape.

/** Error codes of the integration (spec B.8). */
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
   * @param {string} [detail] the server's message
   */
  constructor(code, detail = "") {
    super(detail || code);
    this.name = "InventoryError";
    this.code = code;
    this.detail = detail;
  }
}

export function toInventoryError(raw) {
  if (raw instanceof InventoryError) return raw;
  // The library rejects with a bare number or wraps it in a result message.
  const error = raw?.error ?? raw;
  const rawCode = typeof error === "number" ? error : error?.code;
  if (rawCode === LIBRARY_CONNECTION_LOST) return new InventoryError("connection_lost");
  const code = Object.hasOwn(ALIASES, rawCode) ? ALIASES[rawCode] : rawCode;
  const detail = typeof error?.message === "string" ? error.message : "";
  if (SERVER_CODES.includes(code) || code === "not_loaded") {
    return new InventoryError(code, detail);
  }
  return new InventoryError("unknown", detail);
}

/**
 * An error of `list` or `subscribe`. Neither asks for a particular wine, so the
 * server's `not_found` can only mean that the integration is not loaded.
 */
export function toLoadError(raw) {
  const error = toInventoryError(raw);
  return error.code === "not_found" ? new InventoryError("not_loaded", error.detail) : error;
}

/** Localised text for an error; invalid input also shows what the server said. */
export function errorText(t, error) {
  const text = t(`server_${error.code}`);
  const showDetail = error.code === "invalid_input" || error.code === "unknown";
  return showDetail && error.detail
    ? `${text} ${t("server_detail", { message: error.detail })}`
    : text;
}

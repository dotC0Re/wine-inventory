// AI capture (spec B.7, B.8.3): which entry points to show, the limits of the
// input, the maths of scaling a photo down and when to offer the fallback.
// No DOM access.

/** Most characters `analyze` accepts as text. */
export const MAX_TEXT_CHARS = 65536;

/** Long edge of a photo after scaling down, in pixels. */
export const LONG_EDGE_PX = 1600;

/** JPEG qualities tried one after another until a photo is small enough. */
export const JPEG_QUALITIES = [0.85, 0.75, 0.65, 0.5];

/**
 * Size a photo should stay below. Two of them in base64 stay well below the
 * 4 MiB WebSocket limit of Home Assistant (F-12).
 */
export const IMAGE_TARGET_BYTES = 1024 * 1024;

/** Most bytes one decoded image may have on the server (B.8.3). */
export const IMAGE_MAX_BYTES = 2 * 1024 * 1024;

/** Which capture buttons the panel shows; none without an AI entity (B.2). */
export function captureModes(settings) {
  const ai = Boolean(settings?.ai_entity);
  return { text: ai, photo: ai && settings?.photo?.primary === true };
}

/** Length as the server counts it: in code points, not UTF-16 units. */
export function textLength(text) {
  let count = 0;
  for (const _char of String(text ?? "")) count += 1;
  return count;
}

/** Whether a pasted text may be sent: not blank and within the limit. */
export function textSendable(text) {
  return String(text ?? "").trim() !== "" && textLength(text) <= MAX_TEXT_CHARS;
}

/** Quarter turns clockwise, reduced to 0–3. */
export function normalizeTurns(turns) {
  return ((Math.trunc(turns) % 4) + 4) % 4;
}

/**
 * Size of the scaled photo: the long edge at most `longEdge`, the aspect ratio
 * kept, never enlarged, and turned by the given quarter turns.
 */
export function scaledSize(width, height, turns = 0, longEdge = LONG_EDGE_PX) {
  const scale = Math.min(1, longEdge / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  return normalizeTurns(turns) % 2 === 0 ? { width: w, height: h } : { width: h, height: w };
}

/**
 * How to draw the unturned, scaled image onto the canvas of `scaledSize` for
 * the given turns: translate to (x, y), then rotate by `angle` radians.
 */
export function drawTransform(width, height, turns) {
  switch (normalizeTurns(turns)) {
    case 1:
      return { x: height, y: 0, angle: Math.PI / 2 };
    case 2:
      return { x: width, y: height, angle: Math.PI };
    case 3:
      return { x: 0, y: width, angle: -Math.PI / 2 };
    default:
      return { x: 0, y: 0, angle: 0 };
  }
}

/** Bytes that a base64 text decodes to. */
export function base64Bytes(base64) {
  const text = String(base64 ?? "").replace(/\s/g, "");
  if (text === "") return 0;
  const padding = text.endsWith("==") ? 2 : text.endsWith("=") ? 1 : 0;
  return Math.floor((text.length * 3) / 4) - padding;
}

/**
 * The next quality to try for a JPEG of `bytes` made at `quality`, or null when
 * it is small enough or there is nothing lower left.
 */
export function nextQuality(bytes, quality) {
  if (bytes <= IMAGE_TARGET_BYTES) return null;
  return JPEG_QUALITIES.find((candidate) => candidate < quality) ?? null;
}

/**
 * The fallback entity to offer after a failed `analyze`, or null. Only after
 * `ai_unavailable` from the primary entity, only if a fallback is set up and,
 * for photos, can take attachments (E-03: the user confirms each time).
 */
export function fallbackOffer(settings, { kind, attempt, error }) {
  if (error?.code !== "ai_unavailable" || attempt !== "primary") return null;
  const entity = settings?.ai_fallback_entity;
  if (!entity) return null;
  if (kind === "photo" && settings?.photo?.fallback !== true) return null;
  return entity;
}

/** The payload of `analyze` (B.8.3). */
export function analyzePayload({ text, images }, attempt) {
  if (images) {
    return {
      images: images.map(({ mimeType, data }) => ({ mime_type: mimeType, data })),
      ai_entity: attempt,
    };
  }
  return { text, ai_entity: attempt };
}

/** Display name of an entity: its friendly name and ID, or the ID alone. */
export function entityName(hass, entityId) {
  const name = hass?.states?.[entityId]?.attributes?.friendly_name;
  return name && name !== entityId ? `${name} (${entityId})` : entityId;
}

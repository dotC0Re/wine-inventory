// Export download and a first look at a file chosen for restore. The server
// validates the whole document before it writes anything.

/**
 * HA's WebSocket accepts messages up to 4 MiB. A file sent as plain `json` may
 * have 3 MiB; a compressed one (`json_gzip`, B.8.8) 32 MiB, and its encoded
 * payload again at most 3 MiB. The server's own limit is 64 MiB after
 * decompressing (`MAX_RESTORE_BYTES` in `model.py`), a different constant
 * from the one below, which is the panel's own bound for what it sends.
 */
export const MAX_RESTORE_BYTES = 3 * 1024 * 1024;
export const MAX_COMPRESSED_FILE_BYTES = 32 * 1024 * 1024;
export const MAX_PAYLOAD_BYTES = MAX_RESTORE_BYTES;

/**
 * Export formats the server restores, from the baseline (7) to the current one
 * (8; B.8.12, B.8.14, E-20). An older file is not offered here; the server would refuse it
 * as `backup_too_old`. The parity test keeps this list in step.
 */
export const RESTORE_FORMATS = [7, 8];

/**
 * Returns {wines, bottles} for an export the server reads, {tooOld: version} for
 * an export of a format before the baseline (E-20), so that the panel can say
 * how to bring it over, otherwise null.
 */
export function inspectExport(text) {
  let document;
  try {
    document = JSON.parse(text);
  } catch {
    return null;
  }
  const version = document?.format_version;
  if (!Array.isArray(document?.wines)) return null;
  if (Number.isInteger(version) && version >= 1 && version < RESTORE_FORMATS[0]) {
    return { tooOld: version };
  }
  if (!RESTORE_FORMATS.includes(version)) return null;
  const bottles = document.wines.reduce(
    (sum, wine) => sum + (Number.isInteger(wine?.quantity) ? wine.quantity : 0),
    0,
  );
  return { wines: document.wines.length, bottles };
}

/** Whether the browser can compress the file before sending it. */
export function canCompress() {
  return typeof globalThis.CompressionStream === "function";
}

/** The largest file the panel accepts for restore, in bytes. */
export function restoreFileLimit(compress = canCompress()) {
  return compress ? MAX_COMPRESSED_FILE_BYTES : MAX_RESTORE_BYTES;
}

/** Bytes as base64, in chunks, so that large arrays do not overflow the stack. */
export function toBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let start = 0; start < bytes.length; start += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(start, start + chunk));
  }
  return btoa(binary);
}

/** The text as UTF-8, gzip-compressed and base64-encoded (`json_gzip`). */
export async function gzipBase64(text) {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  return toBase64(bytes);
}

/**
 * The payload of `restore` for a file's text: `{json_gzip}` when the browser
 * can compress, else `{json}`. Returns null if it would be too large to send.
 */
export async function restorePayload(text, compress = canCompress()) {
  if (compress) {
    const encoded = await gzipBase64(text);
    return encoded.length > MAX_PAYLOAD_BYTES ? null : { json_gzip: encoded };
  }
  return new Blob([text]).size > MAX_RESTORE_BYTES ? null : { json: text };
}

export function downloadText(filename, text, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.append(link);
  link.click();
  link.remove();
  // Revoking at once can cancel the download in some WebViews.
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

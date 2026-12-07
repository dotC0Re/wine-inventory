// Export download and a first look at a file chosen for restore. The server
// validates the whole document before it writes anything.

/** HA's WebSocket accepts messages up to 4 MiB; 1000 wines stay well below. */
export const MAX_RESTORE_BYTES = 3 * 1024 * 1024;

/** Export formats the server restores (B.8.5, B.8.7, B.8.8). */
const RESTORE_FORMATS = [1, 2, 3, 4];

/** Returns {wines, bottles} for an export the server reads, otherwise null. */
export function inspectExport(text) {
  let document;
  try {
    document = JSON.parse(text);
  } catch {
    return null;
  }
  if (!RESTORE_FORMATS.includes(document?.format_version) || !Array.isArray(document.wines)) {
    return null;
  }
  const bottles = document.wines.reduce(
    (sum, wine) => sum + (Number.isInteger(wine?.quantity) ? wine.quantity : 0),
    0,
  );
  return { wines: document.wines.length, bottles };
}

export function downloadText(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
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

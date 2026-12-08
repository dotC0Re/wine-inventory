// Keys of a menu button with a popup list (WAI-ARIA menu button pattern). Pure:
// it decides what a key means; the app bar does it.

/**
 * What a key does in a header menu.
 *
 * @param {{key: string, target: {classList: {contains: (name: string) => boolean}}}} event
 * @param {unknown[]} items the menu entries, in order
 * @param {number} index position of `event.target` among the entries, -1 if it is none
 * @param {{open?: boolean}} [state] whether the popup is open
 * @returns {null | {
 *   prevent: boolean,
 *   open?: "first" | "last",
 *   close?: {refocus: boolean},
 *   focus?: number,
 * }} null when the key means nothing here; `prevent` tells to cancel the event's default
 */
export function menuKey(event, items, index, { open = true } = {}) {
  if (event.target.classList.contains("menu-button")) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      return open ? { prevent: true } : { prevent: true, open: event.key === "ArrowUp" ? "last" : "first" };
    }
    if (event.key === "Escape" && open) return { prevent: true, close: { refocus: true } };
    return null;
  }
  if (index < 0) return null;
  const last = items.length - 1;
  const move = {
    ArrowDown: (index + 1) % items.length,
    ArrowUp: (index - 1 + items.length) % items.length,
    Home: 0,
    End: last,
  }[event.key];
  if (move !== undefined) return { prevent: true, focus: move };
  if (event.key === "Escape") return { prevent: true, close: { refocus: true } };
  if (event.key === "Tab") return { prevent: false, close: { refocus: false } };
  return null;
}

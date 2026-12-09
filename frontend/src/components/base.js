// What all dialog contents share: sending with a busy state, error display,
// moving the focus when the content changes and how a wine is shown (bottle
// symbol, name, description and status label; spec B.6).
//
// Every dialog of the panel extends `DialogContent`. The panel sets the same
// five properties on all of them: `store` (the one `InventoryStore`), `t`,
// `data` (the loaded list, so a dialog renders again after a reload), `writable`
// and `connected`. Dialogs never write to the panel; they talk to the store and
// to the panel by events that bubble out of the shadow roots (`composed`):
//   - `wi-close` ends the dialog. `detail` is open: `{changed}` from `close()`
//     (only the open dialog reports it), `{priceCents}` from the origin dialog,
//     nothing from the frame's X button or Escape.
//   - `wi-open` `{type, wineId, payload}` asks the panel for another dialog.
// A dialog inside the editor stops the `wi-close` it causes (see
// `editor-logs.js`), because the same event would otherwise close the editor.
//
// `_busy` marks a running request. It locks the frame (no close, no Escape) and
// is why every save goes through `send()`.

import { LitElement, html, nothing } from "lit";
import { errorText, toInventoryError } from "../errors.js";
import { bottle, lookStyles, statusLabel } from "../look.js";
import { describeWine } from "../text.js";
import { baseStyles, formStyles } from "../styles.js";

export class DialogContent extends LitElement {
  static properties = {
    store: { attribute: false },
    t: { attribute: false },
    data: { attribute: false },
    writable: { type: Boolean },
    connected: { type: Boolean },
    _busy: { state: true },
    _error: { state: true },
    _notice: { state: true },
  };

  static styles = [baseStyles, lookStyles, formStyles];

  constructor() {
    super();
    this._busy = false;
    this._error = null;
    this._notice = "";
  }

  /**
   * Whether a write button is usable: the user may write (not read-only, E-02),
   * the connection is up (B.6: write buttons stay blocked until it is back) and
   * no request runs.
   */
  get canWrite() {
    return this.writable && !this._busy;
  }

  /**
   * Runs one request. Returns true on success; otherwise `onError` may handle
   * the error and returns true (or a promise of it) if it did, else the error
   * is shown. The dialog stays busy until `onError` has finished.
   */
  async send(request, onError) {
    if (this._busy) return false;
    this._busy = true;
    this._error = null;
    this._notice = "";
    try {
      await request();
      return true;
    } catch (raw) {
      const error = toInventoryError(raw);
      if (!(await onError?.(error))) this._error = error;
      return false;
    } finally {
      this._busy = false;
    }
  }

  /** Closes the dialog; `changed` tells that it has booked a change first. */
  close({ changed = false } = {}) {
    this.dispatchEvent(
      new CustomEvent("wi-close", { bubbles: true, composed: true, detail: { changed } }),
    );
  }

  /**
   * Focuses an element once the pending update has been rendered. Use it after
   * a step change or an error: the target may not exist before that render.
   * Selectors are looked up in this dialog's own shadow root only.
   */
  async focusLater(selector) {
    await this.updateComplete;
    this.renderRoot.querySelector(selector)?.focus();
  }

  /**
   * The connection notice and the error area. The error sits in a `role="alert"`
   * region that stays in the page, so a new error is announced; the connection
   * notice is a polite `status`.
   */
  renderStatus() {
    return html`
      ${this.connected
        ? nothing
        : html`<p class="notice" role="status">${this.t("connection_lost")}</p>`}
      <div role="alert">
        ${this._notice ? html`<p class="notice">${this._notice}</p>` : nothing}
        ${this._error
          ? html`<p class="notice error">${errorText(this.t, this._error)}</p>`
          : nothing}
      </div>
    `;
  }

  /** The status word of a wine, as in the list ("Keep – from next year"). */
  statusText(wine) {
    const nextYear =
      wine.status === "too_early" && wine.drink_from === (this.data?.as_of_year ?? 0) + 1;
    return this.t(nextYear ? "status_too_early_next" : `status_${wine.status}`);
  }

  /**
   * One wine in a dialog list: small bottle symbol, name, description and the
   * status label. `meta` replaces the description line; `extra` follows it.
   */
  renderWineLine(wine, { meta = describeWine(this.t, wine), extra = nothing } = {}) {
    return html`
      <span class="wine-line">
        ${bottle(wine.wine_type, "small")}
        <span class="about">
          <span class="name">${wine.name}</span>
          <span class="meta">${meta}</span>
          ${wine.status ? statusLabel(wine.status, this.statusText(wine)) : nothing} ${extra}
        </span>
      </span>
    `;
  }

  /** Wraps the content in the modal frame, which is locked while a request runs. */
  renderFrame(heading, content) {
    return html`
      <wine-inventory-dialog
        .heading=${heading}
        .closeLabel=${this.t("close")}
        .locked=${this._busy}
      >
        ${content}
      </wine-inventory-dialog>
    `;
  }
}

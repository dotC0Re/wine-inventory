// What all dialog contents share: sending with a busy state, error display,
// moving the focus when the content changes and how a wine is shown (bottle
// symbol, name, description and status label; spec B.6).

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

  /** Focuses an element once the pending update has been rendered. */
  async focusLater(selector) {
    await this.updateComplete;
    this.renderRoot.querySelector(selector)?.focus();
  }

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

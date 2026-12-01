// What all dialog contents share: sending with a busy state, error display and
// moving the focus when the content changes.

import { LitElement, html, nothing } from "lit";
import { errorText, toInventoryError } from "../errors.js";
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

  static styles = [baseStyles, formStyles];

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
   * the error and returns true if it did, else the error is shown.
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
      if (!onError?.(error)) this._error = error;
      return false;
    } finally {
      this._busy = false;
    }
  }

  close() {
    this.dispatchEvent(new CustomEvent("wi-close", { bubbles: true, composed: true }));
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

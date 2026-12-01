// Modal frame around the dialog contents, based on the native <dialog>, which
// traps the focus and handles Escape. Full screen on phones.

import { LitElement, css, html } from "lit";
import { define } from "../define.js";
import { baseStyles } from "../styles.js";

class WineInventoryDialog extends LitElement {
  static properties = {
    heading: { type: String },
    closeLabel: { type: String },
    /** Set while a request runs, so the dialog cannot vanish under it. */
    locked: { type: Boolean },
  };

  static styles = [
    baseStyles,
    css`
      dialog {
        width: min(560px, calc(100vw - 32px));
        max-height: calc(100vh - 48px);
        max-height: calc(100dvh - 48px);
        padding: 0;
        overflow: hidden;
        border: 0;
        border-radius: var(--wi-radius);
        background: var(--wi-card);
        color: var(--wi-text);
      }

      dialog:focus {
        outline: none;
      }

      dialog[open] {
        display: flex;
        flex-direction: column;
      }

      dialog::backdrop {
        background: rgba(0, 0, 0, 0.5);
      }

      header {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 8px 8px 16px;
        border-bottom: 1px solid var(--wi-divider);
      }

      h2 {
        flex: 1;
        min-width: 0;
        margin: 0;
        font-size: 1.15rem;
        font-weight: 500;
        overflow-wrap: anywhere;
      }

      .close {
        flex: none;
        width: 44px;
        height: 44px;
        border: 0;
        border-radius: 50%;
        background: none;
        font-size: 1.6rem;
        line-height: 1;
      }

      .body {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 16px;
      }

      @media (max-width: 600px) {
        dialog {
          width: 100vw;
          max-width: 100vw;
          height: 100vh;
          height: 100dvh;
          max-height: 100vh;
          max-height: 100dvh;
          margin: 0;
          border-radius: 0;
          padding-top: var(--safe-area-inset-top, env(safe-area-inset-top, 0px));
          padding-bottom: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
        }
      }
    `,
  ];

  firstUpdated() {
    this._dialog.showModal();
    // Without a marked field, focus the dialog itself rather than "close".
    (this.querySelector("[data-autofocus]") ?? this._dialog).focus();
  }

  disconnectedCallback() {
    this._dialog?.close();
    super.disconnectedCallback();
  }

  get _dialog() {
    return this.renderRoot.querySelector("dialog");
  }

  _requestClose() {
    if (this.locked || !this.isConnected) return;
    this.dispatchEvent(new CustomEvent("wi-close", { bubbles: true, composed: true }));
  }

  _onCancel(event) {
    event.preventDefault();
    this._requestClose();
  }

  _onNativeClose() {
    // Browsers may close on a repeated Escape without asking.
    if (!this.isConnected || this._dialog.open) return;
    if (this.locked) this._dialog.showModal();
    else this._requestClose();
  }

  render() {
    return html`
      <dialog
        tabindex="-1"
        aria-labelledby="heading"
        @cancel=${this._onCancel}
        @close=${this._onNativeClose}
      >
        <header>
          <h2 id="heading">${this.heading}</h2>
          <button
            type="button"
            class="close"
            aria-label=${this.closeLabel}
            ?disabled=${this.locked}
            @click=${this._requestClose}
          >
            ×
          </button>
        </header>
        <div class="body"><slot></slot></div>
      </dialog>
    `;
  }
}

define("wine-inventory-dialog", WineInventoryDialog);

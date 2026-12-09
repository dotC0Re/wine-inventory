// Modal frame around the dialog contents, based on the native <dialog>, which
// traps the focus and handles Escape. Full screen on phones.
//
// Inputs: `heading`, `closeLabel` and `locked`; the dialog content is slotted.
// Output: `wi-close` (without a detail) when the user asks to close by the
// X button, Escape or a browser close. The frame never removes itself: the
// panel drops the element on `wi-close`, and `disconnectedCallback` then closes
// the native dialog. That one path keeps focus return in one place
// (`_closeDialog` in the panel).
//
// The content is slotted, so it keeps the styles of the component that renders
// it, and `[data-autofocus]` in it is found with `this.querySelector`.

import { LitElement, css, html } from "lit";
import { define } from "../define.js";
import { ICONS, icon, lookStyles } from "../look.js";
import { baseStyles } from "../styles.js";

class WineInventoryDialog extends LitElement {
  static properties = {
    heading: { type: String },
    closeLabel: { type: String },
    /** Set while a request runs, so the dialog cannot vanish under it. */
    locked: { type: Boolean },
    /** Set once the body is scrolled, to separate it from the header. */
    _scrolled: { state: true },
  };

  static styles = [
    baseStyles,
    lookStyles,
    css`
      :host {
        /* Inherited by the slotted content, which aligns to it. */
        --wi-pad: 20px;
      }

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
        padding: 12px 8px 4px var(--wi-pad);
        border-bottom: 1px solid transparent;
        transition: border-color 0.15s;
      }

      header.scrolled {
        border-bottom-color: var(--wi-divider);
      }

      h2 {
        flex: 1;
        min-width: 0;
        margin: 0;
        font-size: 1.25rem;
        font-weight: 400;
        line-height: 1.3;
        overflow-wrap: anywhere;
      }

      .close {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: none;
        color: var(--wi-text-2);
      }

      .close:hover:not(:disabled) {
        background: color-mix(in srgb, currentColor 10%, transparent);
        color: var(--wi-text);
      }

      .body {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 8px var(--wi-pad) var(--wi-pad);
      }

      @media (max-width: 600px) {
        :host {
          --wi-pad: 16px;
        }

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

  // `firstUpdated`: the native dialog exists only after the first render, and
  // `showModal` makes the page behind it inert and traps the focus.
  firstUpdated() {
    this._dialog.showModal();
    // Without a marked field, focus the dialog itself rather than "close".
    (this.querySelector("[data-autofocus]") ?? this._dialog).focus();
  }

  disconnectedCallback() {
    this._dialog?.close();
    super.disconnectedCallback();
  }

  _onScroll(event) {
    const scrolled = event.target.scrollTop > 0;
    if (scrolled !== this._scrolled) this._scrolled = scrolled;
  }

  get _dialog() {
    return this.renderRoot.querySelector("dialog");
  }

  /**
   * Asks the panel to close. Nothing closes here: while `locked` (a request
   * runs) the answer is ignored, so a booking is never cut off from its result.
   */
  _requestClose() {
    if (this.locked || !this.isConnected) return;
    this.dispatchEvent(new CustomEvent("wi-close", { bubbles: true, composed: true }));
  }

  // Escape: the native dialog would close itself; the panel decides instead.
  _onCancel(event) {
    event.preventDefault();
    this._requestClose();
  }

  _onNativeClose() {
    // Browsers may close on a repeated Escape without asking. While locked the
    // dialog is opened again, which brings the focus trap back too.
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
        <header class=${this._scrolled ? "scrolled" : ""}>
          <h2 id="heading">${this.heading}</h2>
          <button
            type="button"
            class="close"
            aria-label=${this.closeLabel}
            title=${this.closeLabel}
            ?disabled=${this.locked}
            @click=${this._requestClose}
          >
            ${icon(ICONS.close)}
          </button>
        </header>
        <div class="body" @scroll=${this._onScroll}><slot></slot></div>
      </dialog>
    `;
  }
}

define("wine-inventory-dialog", WineInventoryDialog);

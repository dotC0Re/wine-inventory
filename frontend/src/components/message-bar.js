// The toast after a change, with Undo and the follow-up buttons. It renders
// into its own element, inside the panel's shadow root, so that the panel's
// styles apply as before. It asks the panel to open a dialog with `wi-open`.

import { LitElement, html, nothing } from "lit";
import { define } from "../define.js";
import { runOnce } from "../logic.js";
import { messageText, toastEntryPayload } from "../messages.js";
import { wineLabel } from "../store.js";

class WineInventoryMessageBar extends LitElement {
  static properties = {
    store: { attribute: false },
    t: { attribute: false },
    /** A new object at every render of the panel, so that this element renders with it. */
    state: { attribute: false },
  };

  createRenderRoot() {
    return this;
  }

  connectedCallback() {
    super.connectedCallback();
    this.style.display = "contents";
  }

  _open(type, wineId, payload) {
    this.dispatchEvent(
      new CustomEvent("wi-open", { bubbles: true, composed: true, detail: { type, wineId, payload } }),
    );
  }

  /** Requests of "Mark as open" that are still running (double tap). */
  _pendingOpen() {
    this._pendingOpenKeys ??= new Set();
    return this._pendingOpenKeys;
  }

  /** "Mark as open" in the toast after −: records the bottle just taken out. */
  async _markOpen(message) {
    const wine = this.store.data?.wines.find((item) => item.id === message.wineId);
    if (!wine || !this.store.writable) return;
    const label = wineLabel(wine);
    const key = `open:${message.consumption?.id ?? wine.id}`;
    await runOnce(this._pendingOpen(), key, async () => {
      try {
        await this.store.open(wine.id, label, { withdraw: false });
      } catch (error) {
        this.store.showError(error, label);
      }
    });
  }

  render() {
    const t = this.t;
    const store = this.store;
    const message = store.message;
    // The live region stays in the page, so that new messages are announced.
    return html`
      <div class="toast-area" role="status">
        ${
          message
            ? html`<div
                class="toast ${message.error ? "error" : ""}"
                @pointerenter=${() => store.holdMessage(true)}
                @pointerleave=${() => store.holdMessage(false)}
                @focusin=${() => store.holdMessage(true)}
                @focusout=${() => store.holdMessage(false)}
              >
                <span class="text">${messageText(t, message)}</span>
                ${
                  message.undoRevision === undefined
                    ? nothing
                    : html`<button
                        type="button"
                        class="btn undo"
                        ?disabled=${!store.writable}
                        @click=${() => store.undo(message)}
                      >
                        ${t("undo")}
                      </button>`
                }
                ${
                  message.key === "toast_removed" && message.consumption
                    ? html`<button
                        type="button"
                        class="btn mark-open"
                        ?disabled=${!store.writable}
                        @click=${() => this._markOpen(message)}
                      >
                        ${t("toast_mark_open")}
                      </button>`
                    : nothing
                }
                ${
                  message.acquisition
                    ? html`<button
                        type="button"
                        class="btn origin"
                        ?disabled=${!store.writable}
                        @click=${() =>
                          this._open(
                            "origin",
                            message.wineId,
                            toastEntryPayload(message, "acquisition"),
                          )}
                      >
                        ${t("toast_origin")}
                      </button>`
                    : nothing
                }
                ${
                  message.consumption
                    ? html`<button
                        type="button"
                        class="btn reason"
                        ?disabled=${!store.writable}
                        @click=${() =>
                          this._open(
                            "reason",
                            message.wineId,
                            toastEntryPayload(message, "consumption"),
                          )}
                      >
                        ${t("toast_reason")}
                      </button>`
                    : nothing
                }
                <button
                  type="button"
                  class="icon-button dismiss"
                  aria-label=${t("dismiss")}
                  @click=${() => store.clearMessage()}
                >
                  ×
                </button>
              </div>`
            : nothing
        }
      </div>
    `;
  }
}

define("wine-inventory-message-bar", WineInventoryMessageBar);

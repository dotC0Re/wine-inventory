// Restore from an export, for administrators; the panel offers it only to them
// and the server checks it again. The export itself is an entry of the panel's
// "more" menu (spec B.6).

import { css, html, nothing } from "lit";
import { inspectExport, restoreFileLimit, restorePayload } from "../backup.js";
import { define } from "../define.js";
import { DialogContent } from "./base.js";

class WineInventoryDataDialog extends DialogContent {
  static properties = {
    /** The chosen file waiting for confirmation, or null. */
    _file: { state: true },
    _fileError: { state: true },
  };

  static styles = [
    ...DialogContent.styles,
    css`
      input[type="file"] {
        padding: 9px 12px;
      }
    `,
  ];

  constructor() {
    super();
    this._file = null;
    this._fileError = "";
  }

  /**
   * Checks the chosen file and prepares what is sent: compressed when the
   * browser can (`json_gzip`, up to 32 MiB), else as text (3 MiB, B.8.8).
   */
  async _choose(event) {
    const input = event.target;
    const file = input.files?.[0];
    // So that choosing the same file again is noticed.
    input.value = "";
    if (!file) return;
    this._fileError = "";
    this._error = null;
    const limit = restoreFileLimit();
    const tooLarge = () => {
      this._fileError = this.t("restore_too_large", { max: limit / (1024 * 1024) });
    };
    if (file.size > limit) {
      tooLarge();
      return;
    }
    this._busy = true;
    try {
      const text = await file.text();
      const content = inspectExport(text);
      if (!content) {
        this._fileError = this.t("restore_bad_file");
        return;
      }
      const payload = await restorePayload(text);
      if (!payload) {
        tooLarge();
        return;
      }
      this._file = { name: file.name, payload, revision: this.data.revision, ...content };
      this.focusLater("[data-autofocus]");
    } catch {
      this._fileError = this.t("restore_bad_file");
    } finally {
      this._busy = false;
    }
  }

  async _restore() {
    if (!this.canWrite) return;
    const done = await this.send(
      () => this.store.restore(this._file.revision, this._file.payload),
      (error) => {
        if (error.code !== "conflict") return false;
        this._file = { ...this._file, revision: this.store.data.revision };
        this._notice = this.t("conflict_notice");
        return true;
      },
    );
    if (done) this.close();
  }

  _renderConfirmation() {
    const t = this.t;
    return html`
      <div class="stack">
        <p>
          ${t("restore_confirm_text", {
            file: this._file.name,
            fileWines: this._file.wines,
            fileBottles: this._file.bottles,
            wines: this.data.wines.length,
            bottles: this.data.summary.bottles,
          })}
        </p>
        ${this.renderStatus()}
        <div class="actions sticky">
          <button
            type="button"
            class="btn"
            data-autofocus
            ?disabled=${this._busy}
            @click=${() => {
              this._file = null;
              this._error = null;
              this._notice = "";
            }}
          >
            ${t("cancel")}
          </button>
          <button
            type="button"
            class="btn danger filled confirm-restore"
            ?disabled=${!this.canWrite}
            @click=${this._restore}
          >
            ${t("restore_confirm")}
          </button>
        </div>
      </div>
    `;
  }

  _renderChoice() {
    const t = this.t;
    return html`
      <div class="stack">
        <p>${t("restore_text")}</p>
        <div class="field">
          <label for="restore-file">${t("restore_file")}</label>
          <input
            id="restore-file"
            type="file"
            accept=".json,application/json"
            ?disabled=${!this.canWrite}
            @change=${this._choose}
          />
          ${this._fileError
            ? html`<span class="field-error" role="alert">${this._fileError}</span>`
            : nothing}
        </div>
        ${this.renderStatus()}
      </div>
    `;
  }

  render() {
    return this.renderFrame(
      this.t(this._file ? "restore_confirm_title" : "restore_title"),
      this._file ? this._renderConfirmation() : this._renderChoice(),
    );
  }
}

define("wine-inventory-data-dialog", WineInventoryDataDialog);

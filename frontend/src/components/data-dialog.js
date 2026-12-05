// Restore from an export, for administrators; the panel offers it only to them
// and the server checks it again. The export itself is an entry of the panel's
// "more" menu (spec B.6).

import { css, html, nothing } from "lit";
import { MAX_RESTORE_BYTES, inspectExport } from "../backup.js";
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

  async _choose(event) {
    const input = event.target;
    const file = input.files?.[0];
    // So that choosing the same file again is noticed.
    input.value = "";
    if (!file) return;
    this._fileError = "";
    this._error = null;
    if (file.size > MAX_RESTORE_BYTES) {
      this._fileError = "restore_too_large";
      return;
    }
    const text = await file.text();
    const content = inspectExport(text);
    if (!content) {
      this._fileError = "restore_bad_file";
      return;
    }
    this._file = { name: file.name, text, revision: this.data.revision, ...content };
    this.focusLater("[data-autofocus]");
  }

  async _restore() {
    if (!this.canWrite) return;
    const done = await this.send(
      () => this.store.restore(this._file.revision, this._file.text),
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
            ? html`<span class="field-error" role="alert">${t(this._fileError)}</span>`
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

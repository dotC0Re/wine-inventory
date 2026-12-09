// Restore from an export, for administrators; the panel offers it only to them
// and the server checks it again. The export itself is an entry of the panel's
// "more" menu (spec B.6).
//
// Two steps in one dialog: choose a file, then confirm (`_file` set). The file
// is read and compressed as soon as it is chosen (F-59), so that the size
// limits are checked before the user confirms anything. The confirmation shows
// the counts of the file next to the current stock, because a restore replaces
// everything. It sends the revision from the moment the file was chosen, so a
// change made on another device in the meantime gives `conflict`; the dialog
// then takes the new revision and asks again instead of restoring over it.
// Output: `wi-close` after a restore. The export formats the panel accepts are
// decided in `backup.js` (F-46, F-70).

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
    // Not `send()`: this is reading a local file, not a request. Busy still
    // locks the dialog against closing while the file is processed.
    this._busy = true;
    try {
      const text = await file.text();
      const content = inspectExport(text);
      if (!content) {
        this._fileError = this.t("restore_bad_file");
        return;
      }
      if (content.tooOld) {
        // The same text the server gives for such a file (E-20).
        this._fileError = this.t("exc_backup_too_old", { version: content.tooOld });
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

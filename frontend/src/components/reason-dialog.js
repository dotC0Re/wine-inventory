// Changes how the bottles of one consumption entry left the stock, or deletes
// the entry (spec B.8.7). Opened from the toast after a withdrawal and from the
// list of consumed bottles in the editor.

import { html, nothing } from "lit";
import { DEFAULT_REASON, formatEntryDate, isReason, parseNote } from "../consumption.js";
import { define } from "../define.js";
import { localeFor } from "../format.js";
import { DialogContent } from "./base.js";
import { reasonStyles, renderReasonFields } from "./reason-fields.js";

class WineInventoryReasonDialog extends DialogContent {
  static properties = {
    wineId: { attribute: false },
    /** {id, count, reason, note, at?} */
    entry: { attribute: false },
    /** Revision the entry was loaded with; defaults to the current one. */
    revision: { attribute: false },
    /** Offers "Delete entry" (opened from the editor). */
    deletable: { type: Boolean },
    _reason: { state: true },
    _note: { state: true },
    _noteError: { state: true },
    _confirmDelete: { state: true },
  };

  static styles = [...DialogContent.styles, reasonStyles];

  constructor() {
    super();
    this._reason = DEFAULT_REASON;
    this._note = "";
    this._noteError = "";
    this._confirmDelete = false;
    this._revision = null;
    this._ready = false;
  }

  willUpdate() {
    if (this._ready || !this.entry) return;
    this._ready = true;
    this._reason = isReason(this.entry.reason) ? this.entry.reason : DEFAULT_REASON;
    this._note = this.entry.note ?? "";
    this._revision = this.revision ?? this.data?.revision ?? null;
  }

  get _wine() {
    return this.data?.wines.find((wine) => wine.id === this.wineId);
  }

  /** After a conflict: take over the current revision and keep the input. */
  _onError(error) {
    if (error.code !== "conflict") return false;
    this._revision = this.store.data.revision;
    this._notice = this.t("conflict_notice");
    return true;
  }

  async _save(event) {
    event.preventDefault();
    if (!this.canWrite || !this.entry) return;
    const { note, error } = parseNote(this._note);
    this._noteError = error ?? "";
    if (error) {
      this.focusLater("#reason-note");
      return;
    }
    const unchanged = this._reason === this.entry.reason && note === (this.entry.note ?? null);
    if (unchanged) {
      this.close();
      return;
    }
    const done = await this.send(
      () => this.store.updateConsumption(this._revision, this.entry.id, this._reason, note),
      (failure) => this._onError(failure),
    );
    if (done) this.close();
  }

  async _delete() {
    if (!this.canWrite || !this.entry) return;
    const done = await this.send(
      () => this.store.deleteConsumption(this._revision, this.entry.id),
      (failure) => this._onError(failure),
    );
    if (done) this.close();
  }

  _renderConfirm() {
    const t = this.t;
    return html`
      <div class="stack">
        <p>${t("reason_delete_text")}</p>
        ${this.renderStatus()}
        <div class="actions sticky">
          <button
            type="button"
            class="btn"
            data-autofocus
            ?disabled=${this._busy}
            @click=${() => {
              this._confirmDelete = false;
              this._error = null;
            }}
          >
            ${t("cancel")}
          </button>
          <button
            type="button"
            class="btn danger filled confirm-delete-entry"
            ?disabled=${!this.canWrite}
            @click=${this._delete}
          >
            ${t("reason_delete_entry")}
          </button>
        </div>
      </div>
    `;
  }

  render() {
    const t = this.t;
    if (!this.entry) {
      return this.renderFrame(
        t("reason_title"),
        html`<p class="notice error" role="alert">${t("exc_consumption_not_found")}</p>`,
      );
    }
    if (this._confirmDelete) return this.renderFrame(t("reason_delete_title"), this._renderConfirm());
    const wine = this._wine;
    const line = this.entry.at
      ? t("reason_entry_line", {
          count: this.entry.count,
          date: formatEntryDate(this.entry.at, localeFor(t.lang)),
        })
      : t.count("bottles", this.entry.count);
    return this.renderFrame(
      t("reason_title"),
      html`
        <form class="stack" novalidate @submit=${this._save}>
          ${wine ? this.renderWineLine(wine) : nothing}
          <p class="secondary">${line}</p>
          ${this.renderStatus()}
          ${renderReasonFields(this, {
            id: "reason",
            legend: t("reason_legend"),
            reason: this._reason,
            note: this._note,
            noteError: this._noteError,
            disabled: this._busy,
            onReason: (value) => {
              this._reason = value;
            },
            onNote: (value) => {
              this._note = value;
              this._noteError = "";
            },
          })}
          <div class="actions sticky">
            ${this.deletable
              ? html`<button
                  type="button"
                  class="btn text danger start delete-entry"
                  ?disabled=${!this.canWrite}
                  @click=${() => {
                    this._error = null;
                    this._notice = "";
                    this._confirmDelete = true;
                    this.focusLater("[data-autofocus]");
                  }}
                >
                  ${t("reason_delete_entry")}
                </button>`
              : nothing}
            <button type="button" class="btn" ?disabled=${this._busy} @click=${this.close}>
              ${t("cancel")}
            </button>
            <button type="submit" class="btn primary" data-autofocus ?disabled=${!this.canWrite}>
              ${t("save")}
            </button>
          </div>
        </form>
      `,
    );
  }
}

define("wine-inventory-reason-dialog", WineInventoryReasonDialog);

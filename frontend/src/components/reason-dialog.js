// Changes how the bottles of one consumption entry left the stock, when and
// how they were rated, or deletes the entry (spec B.8.7, B.8.8). Opened from
// the toast after a withdrawal, from the history and from the list of consumed
// bottles in the editor.

import { css, html, nothing } from "lit";
import { DEFAULT_REASON, formatEntryDate, isReason, parseNote } from "../consumption.js";
import { define } from "../define.js";
import { localeFor } from "../format.js";
import {
  MAX_RATING,
  MIN_DAY,
  atForDay,
  entryDay,
  isRating,
  today,
} from "../history.js";
import { describeWine } from "../text.js";
import { DialogContent } from "./base.js";
import { reasonStyles, renderReasonFields } from "./reason-fields.js";

class WineInventoryReasonDialog extends DialogContent {
  static properties = {
    wineId: { attribute: false },
    /** {id, count, reason, note, at?, rating?, wine?}; `wine` as `history` sends it. */
    entry: { attribute: false },
    /** Revision the entry was loaded with; defaults to the current one. */
    revision: { attribute: false },
    /** Offers "Delete entry" (opened from the editor and the history). */
    deletable: { type: Boolean },
    /** Offers "Go to wine" while the wine is in the catalog (not inside the editor). */
    linkable: { type: Boolean },
    _reason: { state: true },
    _note: { state: true },
    _noteError: { state: true },
    _day: { state: true },
    _dayError: { state: true },
    _rating: { state: true },
    _confirmDelete: { state: true },
  };

  static styles = [
    ...DialogContent.styles,
    reasonStyles,
    css`
      .rating {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin: 0;
        padding: 0;
        border: 0;
        min-width: 0;
      }

      .stars {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
      }

      .star {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        font-size: 1.75rem;
        line-height: 1;
        color: var(--wi-text-2);
        cursor: pointer;
      }

      .star.on {
        color: var(--wi-warning);
      }

      .star input {
        position: absolute;
        width: 1px;
        height: 1px;
        min-height: 0;
        margin: 0;
        padding: 0;
        opacity: 0;
      }

      .star span {
        border-radius: 8px;
        padding: 2px;
      }

      .star input:focus-visible + span {
        outline: 2px solid var(--wi-primary);
        outline-offset: 1px;
      }

      .star input:disabled + span {
        opacity: 0.4;
      }

      .rating .clear {
        margin-inline-start: 4px;
      }

      .archived {
        font-size: 0.875rem;
        color: var(--wi-text-2);
        font-style: italic;
      }
    `,
  ];

  constructor() {
    super();
    this._reason = DEFAULT_REASON;
    this._note = "";
    this._noteError = "";
    this._day = "";
    this._dayError = "";
    this._rating = null;
    this._confirmDelete = false;
    this._revision = null;
    this._ready = false;
  }

  willUpdate() {
    if (this._ready || !this.entry) return;
    this._ready = true;
    this._reason = isReason(this.entry.reason) ? this.entry.reason : DEFAULT_REASON;
    this._note = this.entry.note ?? "";
    this._day = this.entry.at ? entryDay(this.entry.at, this._zone) : "";
    this._rating = isRating(this.entry.rating) ? this.entry.rating : null;
    this._revision = this.revision ?? this.data?.revision ?? null;
  }

  get _zone() {
    return this.store?.timeZone;
  }

  /** The wine in the catalog, if it is still there. */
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
    const originalDay = this.entry.at ? entryDay(this.entry.at, this._zone) : "";
    const dayChanged = this._day !== originalDay;
    let at;
    if (dayChanged) {
      at = atForDay(this._day, this._zone);
      this._dayError = at ? "" : "error_date";
    } else {
      this._dayError = "";
    }
    if (this._dayError) {
      this.focusLater("#reason-date");
      return;
    }
    if (error) {
      this.focusLater("#reason-note");
      return;
    }
    const originalRating = isRating(this.entry.rating) ? this.entry.rating : null;
    const ratingChanged = this._rating !== originalRating;
    const unchanged =
      this._reason === this.entry.reason &&
      note === (this.entry.note ?? null) &&
      !dayChanged &&
      !ratingChanged;
    if (unchanged) {
      this.close();
      return;
    }
    const extra = {};
    if (dayChanged) extra.at = at;
    if (ratingChanged) extra.rating = this._rating;
    const done = await this.send(
      () =>
        this.store.updateConsumption(this._revision, this.entry.id, this._reason, note, extra),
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

  /** Leaves this dialog and opens the editor of the wine. */
  _goToWine() {
    this.dispatchEvent(
      new CustomEvent("wi-open", {
        detail: { type: "edit", wineId: this.wineId },
        bubbles: true,
        composed: true,
      }),
    );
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

  /** The wine of the entry: from the catalog, or as the history sent it. */
  _renderWine() {
    const wine = this._wine;
    if (wine) return this.renderWineLine(wine);
    const known = this.entry.wine;
    if (!known) return nothing;
    return this.renderWineLine(
      { ...known, status: null },
      {
        meta: describeWine(this.t, known),
        extra: known.archived
          ? html`<span class="archived">${this.t("history_archived")}</span>`
          : nothing,
      },
    );
  }

  _renderDate() {
    const t = this.t;
    if (!this.entry.at) return nothing;
    return html`<div class="field">
      <label for="reason-date">${t("reason_date")}</label>
      <input
        id="reason-date"
        type="date"
        min=${MIN_DAY}
        max=${today(this._zone)}
        required
        aria-invalid=${this._dayError ? "true" : "false"}
        aria-describedby=${this._dayError ? "reason-date-error" : nothing}
        ?disabled=${this._busy}
        .value=${this._day}
        @input=${(event) => {
          this._day = event.target.value;
          this._dayError = "";
        }}
      />
      ${this._dayError
        ? html`<span class="field-error" id="reason-date-error">${t(this._dayError)}</span>`
        : nothing}
    </div>`;
  }

  _renderRating() {
    const t = this.t;
    const stars = Array.from({ length: MAX_RATING }, (_, index) => index + 1);
    return html`<fieldset class="rating">
      <legend>${t("reason_rating")}</legend>
      <div class="stars">
        ${stars.map(
          (value) => html`<label
            class="star ${this._rating !== null && value <= this._rating ? "on" : ""}"
            title=${t.count("reason_rating_stars", value)}
          >
            <input
              type="radio"
              name="reason-rating"
              value=${value}
              aria-label=${t.count("reason_rating_stars", value)}
              .checked=${this._rating === value}
              ?disabled=${this._busy}
              @change=${() => {
                this._rating = value;
              }}
            /><span aria-hidden="true"
              >${this._rating !== null && value <= this._rating ? "★" : "☆"}</span
            >
          </label>`,
        )}
        ${this._rating !== null
          ? html`<button
              type="button"
              class="btn text clear"
              ?disabled=${this._busy}
              @click=${() => {
                this._rating = null;
                this.focusLater("input[name='reason-rating']");
              }}
            >
              ${t("reason_rating_clear")}
            </button>`
          : nothing}
      </div>
    </fieldset>`;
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
    const line = this.entry.at
      ? t("reason_entry_line", {
          count: this.entry.count,
          date: formatEntryDate(this.entry.at, localeFor(t.lang)),
        })
      : t.count("bottles", this.entry.count);
    const linkable = this.linkable && Boolean(this._wine);
    return this.renderFrame(
      t("reason_title"),
      html`
        <form class="stack" novalidate @submit=${this._save}>
          ${this._renderWine()}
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
          ${this._renderDate()} ${this._renderRating()}
          ${linkable
            ? html`<div>
                <button type="button" class="btn text go-to-wine" @click=${this._goToWine}>
                  ${t("reason_go_to_wine")}
                </button>
              </div>`
            : nothing}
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

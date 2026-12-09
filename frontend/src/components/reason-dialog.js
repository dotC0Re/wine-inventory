// Changes how the bottles of one consumption entry left the stock, when and
// how they were rated, or deletes the entry (spec B.8.7, B.8.8). Opened from
// the toast after a withdrawal, from the history and from the list of consumed
// bottles in the editor.
//
// Inputs: the common ones, `wineId`, `entry` ({id, count, reason, note, at?,
// rating?, wine?}), `revision` (of the log the entry came from), `deletable`
// and `linkable`. Outputs: `wi-close` after a save or delete, and `wi-open`
// {type: "edit", wineId} for *Go to wine*. Which buttons exist depends on where
// the dialog was opened (F-52): the toast has *Undo* instead of *Delete entry*,
// and inside the editor *Go to wine* would lead nowhere.
//
// The dialog edits a copy (`_reason`, `_note`, `_day`, `_rating`) and saves
// against `_revision`, the revision of the consumption log. Only changed values
// are sent: the day only when it differs from the entry's own day, the rating
// only when it changed (F-50, F-111), so an untouched entry is not rewritten.

import { css, html, nothing } from "lit";
import { DEFAULT_REASON, formatEntryDate, isReason, parseNote } from "../consumption.js";
import { MIN_DAY, atForDay, entryDay, today } from "../dates.js";
import { define } from "../define.js";
import { toInventoryError } from "../errors.js";
import { localeFor } from "../format.js";
import {
  MAX_RATING,
  isRating,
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
    _gone: { state: true },
    _fresh: { state: true },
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
    this._gone = false;
    /** The entry as last loaded from the server; replaces `entry` after a conflict. */
    this._fresh = null;
  }

  /** The entry as shown: the copy loaded after a conflict, else the one passed in. */
  get _entry() {
    return this._fresh ?? this.entry;
  }

  // Runs once, when the entry is there: copies it into the form fields. Later
  // renders (a reload of the list, a new `entry` object from the panel) must not
  // overwrite what the user has typed.
  willUpdate() {
    if (this._ready || !this._entry) return;
    this._ready = true;
    this._load(this._entry);
    this._revision = this.revision ?? this.data?.revision ?? null;
  }

  get _zone() {
    return this.store?.timeZone;
  }

  /** The wine in the catalog, if it is still there. */
  get _wine() {
    return this.data?.wines.find((wine) => wine.id === this.wineId);
  }

  /**
   * After a conflict: the entry is loaded again from the server and shown, and
   * the input is dropped, so that a second save cannot bring back values
   * another device has changed (F-156). Without a fresh copy the revision stays
   * old and the next save is refused again.
   */
  async _onError(error) {
    if (error.code !== "conflict") return false;
    try {
      const log = await this.store.loadConsumption(this._entry.wine_id ?? this.wineId);
      const fresh = log.entries.find((item) => item.id === this._entry.id);
      this._confirmDelete = false;
      this._revision = log.revision;
      if (!fresh) {
        this._gone = true;
        return true;
      }
      this._fresh = { ...this._entry, ...fresh };
      this._load(this._fresh);
      this._notice = this.t("entry_conflict_notice");
    } catch (failure) {
      this._error = toInventoryError(failure);
    }
    return true;
  }

  /** Puts the fields of the form to the values of an entry. */
  _load(entry) {
    this._reason = isReason(entry.reason) ? entry.reason : DEFAULT_REASON;
    this._note = entry.note ?? "";
    this._noteError = "";
    this._day = entry.at ? entryDay(entry.at, this._zone) : "";
    this._dayError = "";
    this._rating = isRating(entry.rating) ? entry.rating : null;
  }

  /**
   * Validates the note and the day, then sends only what changed. A day that is
   * unchanged is not sent, so the entry keeps its exact time; a changed day
   * becomes 12:00 local time, or now if that is later (F-111). Nothing changed
   * closes without a request.
   */
  async _save(event) {
    event.preventDefault();
    if (!this.canWrite || !this._entry) return;
    const { note, error } = parseNote(this._note);
    this._noteError = error ?? "";
    const originalDay = this._entry.at ? entryDay(this._entry.at, this._zone) : "";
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
    const originalRating = isRating(this._entry.rating) ? this._entry.rating : null;
    const ratingChanged = this._rating !== originalRating;
    const unchanged =
      this._reason === this._entry.reason &&
      note === (this._entry.note ?? null) &&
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
        this.store.updateConsumption(this._revision, this._entry.id, this._reason, note, extra),
      (failure) => this._onError(failure),
    );
    if (done) this.close();
  }

  async _delete() {
    if (!this.canWrite || !this._entry) return;
    const done = await this.send(
      () => this.store.deleteConsumption(this._revision, this._entry.id),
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
    const known = this._entry.wine;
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

  // A native date input from 1900-01-01 to today (F-49). Left out for an entry
  // without a time, which cannot be moved to another day.
  _renderDate() {
    const t = this.t;
    if (!this._entry.at) return nothing;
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

  // Five stars as a radio group, so the arrow keys and screen readers work
  // without extra code; the stars are only drawn, the real inputs are hidden but
  // focusable. *No rating* is a separate button while one is set (F-50).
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
    if (this._gone || !this._entry) {
      return this.renderFrame(
        t("reason_title"),
        html`<p class="notice error" role="alert">${t("exc_consumption_not_found")}</p>`,
      );
    }
    if (this._confirmDelete) return this.renderFrame(t("reason_delete_title"), this._renderConfirm());
    const line = this._entry.at
      ? t("reason_entry_line", {
          count: this._entry.count,
          date: formatEntryDate(this._entry.at, localeFor(t.lang), this._zone),
        })
      : t.count("bottles", this._entry.count);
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

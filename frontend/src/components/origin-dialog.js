// Changes where the bottles of one acquisition entry came from, or records an
// origin for bottles already in stock (spec B.8.10). Opened from the toast
// after an addition, from the history of additions and from the editor.
//
// Inputs: the common ones, `wineId`, `entry`, `revision`, `deletable`,
// `linkable` and `adding`. Outputs: `wi-close` with `detail.priceCents` (the
// price just saved, or null) so that an open editor can take over a new
// reference value (F-157), and `wi-open` for *Go to wine*. The buttons follow
// the place it was opened from, as for the reason dialog (F-52).
//
// Two modes share the form. With an entry the dialog changes it and sends all
// four fields on every change, so a field left empty is cleared (F-122). With
// `adding` it records an origin for bottles already in stock (`acquisition_add`
// with a count) and has no entry to protect.

import { css, html, nothing } from "lit";
import {
  emptyOrigin,
  originChanged,
  originFromEntry,
  parseOrigin,
  updateOrigin,
} from "../acquisition.js";
import { formatEntryDate } from "../consumption.js";
import { today } from "../dates.js";
import { toInventoryError } from "../errors.js";
import { define } from "../define.js";
import { localeFor, parseInteger } from "../format.js";
import { wineLabel } from "../store.js";
import { describeWine } from "../text.js";
import { DialogContent } from "./base.js";
import {
  firstOriginError,
  loadOriginSources,
  originStyles,
  referencePriceHint,
  renderOriginFields,
} from "./origin-fields.js";

class WineInventoryOriginDialog extends DialogContent {
  static properties = {
    wineId: { attribute: false },
    /** {id, at, count, source_type, source, price_cents, note, stock_neutral, wine?}; `wine` as `history` sends it. */
    entry: { attribute: false },
    /** Revision the entry was loaded with; defaults to the current one. */
    revision: { attribute: false },
    /** Offers "Delete entry" (opened from the editor and the history, not from the toast). */
    deletable: { type: Boolean },
    /** Offers "Go to wine" while the wine is in the catalog (not inside the editor). */
    linkable: { type: Boolean },
    /** Records an origin for bottles in stock (`acquisition_add`) instead of changing an entry. */
    adding: { type: Boolean },
    _form: { state: true },
    _errors: { state: true },
    _count: { state: true },
    _countError: { state: true },
    _confirmDelete: { state: true },
    _gone: { state: true },
    _fresh: { state: true },
  };

  static styles = [
    ...DialogContent.styles,
    originStyles,
    css`
      .archived {
        font-size: 0.875rem;
        color: var(--wi-text-2);
        font-style: italic;
      }
    `,
  ];

  constructor() {
    super();
    this.adding = false;
    this._form = null;
    this._original = null;
    this._errors = {};
    this._count = "1";
    this._countError = "";
    this._confirmDelete = false;
    this._gone = false;
    this._revision = null;
    /** The entry as last loaded from the server; replaces `entry` after a conflict. */
    this._fresh = null;
  }

  get _entry() {
    return this._fresh ?? this.entry;
  }

  connectedCallback() {
    super.connectedCallback();
    loadOriginSources(this);
  }

  get _zone() {
    return this.store?.timeZone;
  }

  // Builds the form once, from the entry (or empty). `_original` is kept apart,
  // so a save can tell an unchanged form (closes without a request) and an
  // unchanged day (not sent, F-111) from real input.
  willUpdate() {
    if (this._form || !this.data) return;
    if (this.adding) {
      this._form = emptyOrigin(today(this._zone));
    } else if (this._entry) {
      this._form = originFromEntry(this.entry, this.t.lang, this._zone);
      this._original = { ...this._form };
    }
    this._revision = this.revision ?? this.data.revision;
  }

  /** The wine in the catalog, if it is still there. */
  get _wine() {
    return this.data?.wines.find((wine) => wine.id === this.wineId);
  }

  _change(field, value) {
    // A price goes when the type is not "bought" (B.8.10); the text stays.
    this._form = updateOrigin(this._form, field, value);
    if (this._errors[field]) {
      const { [field]: _removed, ...rest } = this._errors;
      this._errors = rest;
    }
  }

  /**
   * After a conflict: an entry that is being changed is loaded again from the
   * server and shown, and the input is dropped, so that a second save cannot
   * bring back values another device has changed (F-156). Recording an origin
   * (`adding`) has no entry to overwrite: the input stays.
   */
  async _onError(error) {
    if (error.code !== "conflict") return false;
    if (this.adding) {
      this._revision = this.store.data.revision;
      this._notice = this.t("conflict_notice");
      return true;
    }
    try {
      const log = await this.store.loadAcquisitions(this._entry.wine_id ?? this.wineId);
      const fresh = log.entries.find((item) => item.id === this._entry.id);
      this._confirmDelete = false;
      this._revision = log.revision;
      if (!fresh) {
        this._gone = true;
        return true;
      }
      this._fresh = { ...this._entry, ...fresh };
      this._form = originFromEntry(this._fresh, this.t.lang, this._zone);
      this._original = { ...this._form };
      this._errors = {};
      this._notice = this.t("entry_conflict_notice");
    } catch (failure) {
      // Still on the old revision: a second save is refused again, nothing is overwritten.
      this._error = toInventoryError(failure);
    }
    return true;
  }

  async _save(event) {
    event.preventDefault();
    if (!this.canWrite || !this._form) return;
    const wine = this._wine;
    let count = null;
    if (this.adding) {
      count = wine ? parseInteger(this._count, 1, Math.min(wine.quantity, 1000)) : null;
      this._countError = count === null ? "error_origin_count" : "";
    }
    const { origin, errors } = parseOrigin(this._form, {
      timeZone: this._zone,
      unchangedDay: this.adding ? null : this._original.day,
    });
    this._errors = errors;
    if (this._countError) {
      this.focusLater("#origin-count");
      return;
    }
    const selector = firstOriginError("origin", errors);
    if (selector) {
      this.focusLater(selector);
      return;
    }
    if (!this.adding && !originChanged(this._form, this._original)) {
      this.close();
      return;
    }
    const done = await this.send(
      () =>
        this.adding
          ? this.store.addAcquisition(this._revision, this.wineId, count, origin, wineLabel(wine))
          : this.store.updateAcquisition(this._revision, this._entry.id, origin),
      (failure) => this._onError(failure),
    );
    if (done) this._closeSaved(origin);
  }

  /** Closes after a save; says which price was saved, for the editor's reference value (F-157). */
  _closeSaved(origin) {
    this.dispatchEvent(
      new CustomEvent("wi-close", {
        bubbles: true,
        composed: true,
        detail: { priceCents: origin.price_cents ?? null },
      }),
    );
  }

  async _delete() {
    if (!this.canWrite || !this._entry) return;
    const done = await this.send(
      () => this.store.deleteAcquisition(this._revision, this._entry.id),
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

  /** The wine of the entry: from the catalog, or as the history sent it. */
  _renderWine() {
    const wine = this._wine;
    if (wine) return this.renderWineLine(wine);
    const known = this._entry?.wine;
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

  _renderConfirm() {
    const t = this.t;
    return html`
      <div class="stack">
        <p>${t("origin_delete_text")}</p>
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

  /** What the price does to the reference value of the wine (B.8.10). */
  _priceHint() {
    const wine = this._wine;
    if (!wine) return "";
    return referencePriceHint(this.t, this._form.type, wine.value_cents);
  }

  _renderCount(wine) {
    const t = this.t;
    return html`<div class="field">
      <label for="origin-count">${t("origin_count")}</label>
      <input
        id="origin-count"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        aria-invalid=${this._countError ? "true" : "false"}
        aria-describedby=${this._countError ? "origin-count-error" : "origin-count-hint"}
        ?disabled=${this._busy}
        .value=${this._count}
        @input=${(event) => {
          this._count = event.target.value;
          this._countError = "";
        }}
      />
      ${this._countError
        ? html`<span class="field-error" id="origin-count-error">${t(this._countError)}</span>`
        : html`<span class="hint" id="origin-count-hint"
            >${t("origin_count_hint", { quantity: wine?.quantity ?? 0 })}</span
          >`}
    </div>`;
  }

  render() {
    const t = this.t;
    const title = this.adding ? t("origin_add_title") : t("origin_title");
    if (this._gone || (!this.adding && !this._entry)) {
      return this.renderFrame(
        title,
        html`<p class="notice error" role="alert">${t("exc_acquisition_not_found")}</p>`,
      );
    }
    if (this.adding && !this._wine) {
      return this.renderFrame(title, html`<p class="notice error" role="alert">${t("wine_gone")}</p>`);
    }
    if (!this._form) return this.renderFrame(title, nothing);
    if (this._confirmDelete) return this.renderFrame(t("origin_delete_title"), this._renderConfirm());
    const wine = this._wine;
    const line = this.adding
      ? ""
      : t.count(
          this._entry.stock_neutral ? "origin_entry_line_afterwards" : "origin_entry_line",
          this._entry.count,
          { date: formatEntryDate(this._entry.at, localeFor(t.lang), this._zone) },
        );
    const linkable = this.linkable && Boolean(wine);
    return this.renderFrame(
      title,
      html`
        <form class="stack" novalidate @submit=${this._save}>
          ${this._renderWine()} ${line ? html`<p class="secondary">${line}</p>` : nothing}
          ${this.renderStatus()}
          ${renderOriginFields(this, {
            id: "origin",
            form: this._form,
            errors: this._errors,
            disabled: this._busy,
            priceHint: this._priceHint(),
            timeZone: this._zone,
            onChange: (field, value) => this._change(field, value),
          })}
          ${this.adding ? this._renderCount(wine) : nothing}
          ${linkable
            ? html`<div>
                <button type="button" class="btn text go-to-wine" @click=${this._goToWine}>
                  ${t("reason_go_to_wine")}
                </button>
              </div>`
            : nothing}
          <div class="actions sticky">
            ${this.deletable && !this.adding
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

define("wine-inventory-origin-dialog", WineInventoryOriginDialog);

// Several bottles at once (relative) or setting the stock (absolute, spec B.5.1).
//
// Two forms in one dialog, with different guarantees. Adding or removing is a
// relative booking (`adjust`): the server applies it to the stock it has, so it
// sends no revision and cannot conflict. Setting the stock is absolute and is sent with the
// revision the user has seen (`_revision`), so it can report a conflict; an
// absolute correction is not logged as a consumption (E-13, B.8.7). The reason
// and note apply to *Remove* only (F-39), the origin to *Add* only (B.8.10).
//
// Inputs: the common ones and `wineId`. Output: `wi-close` after a booking.

import { css, html, nothing } from "lit";
import { emptyOrigin, parseOrigin, updateOrigin } from "../acquisition.js";
import { DEFAULT_REASON, parseNote } from "../consumption.js";
import { today } from "../dates.js";
import { define } from "../define.js";
import { parseInteger } from "../format.js";
import { ICONS, icon } from "../look.js";
import { wineLabel } from "../store.js";
import { DialogContent } from "./base.js";
import {
  firstOriginError,
  loadOriginSources,
  originStyles,
  referencePriceHint,
  renderOriginFields,
} from "./origin-fields.js";
import { reasonStyles, renderReasonFields } from "./reason-fields.js";

class WineInventoryQuantityDialog extends DialogContent {
  static properties = {
    wineId: { attribute: false },
    _count: { state: true },
    _target: { state: true },
    _countError: { state: true },
    _targetError: { state: true },
    _reason: { state: true },
    _note: { state: true },
    _noteError: { state: true },
    /** The origin of added bottles (B.8.10), collapsed until opened. */
    _origin: { state: true },
    _originErrors: { state: true },
    _originOpen: { state: true },
  };

  static styles = [
    ...DialogContent.styles,
    reasonStyles,
    originStyles,
    css`
      form.multi,
      form.set {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
    `,
  ];

  constructor() {
    super();
    this._count = "1";
    this._target = "";
    this._countError = "";
    this._targetError = "";
    this._reason = DEFAULT_REASON;
    this._note = "";
    this._noteError = "";
    this._origin = null;
    this._originErrors = {};
    this._originOpen = false;
    /** Revision the user has seen; sent with the correction. */
    this._revision = null;
  }

  connectedCallback() {
    super.connectedCallback();
    loadOriginSources(this);
  }

  // The revision is taken once, from the first data, and not updated by later
  // reloads: it is the state the user's number refers to, and a newer one would
  // hide a change made elsewhere.
  willUpdate() {
    if (this._revision === null && this.data) this._revision = this.data.revision;
    this._origin ??= emptyOrigin(today(this.store?.timeZone));
  }

  get _wine() {
    return this.data?.wines.find((entry) => entry.id === this.wineId);
  }

  /**
   * Books `sign * count` bottles. The limits (1 to 1000, not below 0) are
   * checked here so the message can name the field; the server checks them too.
   * Only the options of the chosen direction are sent: the origin on +, the
   * reason and note on −.
   */
  async _book(sign) {
    const wine = this._wine;
    if (!this.canWrite || !wine) return;
    const count = parseInteger(this._count, 1, 1000);
    let error = "";
    if (count === null) error = "error_quantity_multi";
    else if (sign < 0 && count > wine.quantity) error = "error_quantity_remove";
    else if (sign > 0 && wine.quantity + count > 1000) error = "error_quantity_max";
    this._countError = error;
    if (error) {
      this.focusLater("#count");
      return;
    }
    let options;
    if (sign > 0) {
      const { origin, errors } = parseOrigin(this._origin, { timeZone: this.store?.timeZone });
      this._originErrors = errors;
      const selector = firstOriginError("count-origin", errors);
      if (selector) {
        this._originOpen = true;
        this.focusLater(selector);
        return;
      }
      options = { origin };
    }
    if (sign < 0) {
      const { note, error: noteError } = parseNote(this._note);
      this._noteError = noteError ?? "";
      if (noteError) {
        this.focusLater("#count-reason-note");
        return;
      }
      options = { reason: this._reason, note };
    }
    const done = await this.send(() =>
      this.store.adjust(wine.id, sign * count, wineLabel(wine), options),
    );
    if (done) this.close();
  }

  /**
   * The actual-count correction. On `conflict` the dialog takes the new
   * revision and keeps the input, so the user confirms against what is now
   * there instead of losing the typed number.
   */
  async _setQuantity(event) {
    event.preventDefault();
    const wine = this._wine;
    if (!this.canWrite || !wine) return;
    const quantity = parseInteger(this._target, 0, 1000);
    this._targetError = quantity === null ? "error_quantity_set" : "";
    if (quantity === null) {
      this.focusLater("#target");
      return;
    }
    const done = await this.send(
      () => this.store.setQuantity(this._revision, wine.id, quantity, wineLabel(wine)),
      (error) => {
        if (error.code !== "conflict") return false;
        this._revision = this.store.data.revision;
        this._notice = this.t("conflict_notice");
        return true;
      },
    );
    if (done) this.close();
  }

  _renderCount(id, label, value, error, onInput, placeholder = "") {
    return html`
      <div class="field">
        <label for=${id}>${label}</label>
        <input
          id=${id}
          type="text"
          inputmode="numeric"
          autocomplete="off"
          placeholder=${placeholder}
          aria-invalid=${error ? "true" : "false"}
          aria-describedby=${error ? `${id}-error` : nothing}
          .value=${value}
          @input=${(event) => onInput(event.target.value)}
        />
        ${error
          ? html`<span class="field-error" id="${id}-error">${this.t(error)}</span>`
          : nothing}
      </div>
    `;
  }

  render() {
    const t = this.t;
    const wine = this._wine;
    if (!wine) {
      return this.renderFrame(
        t("quantity_title"),
        html`<p class="notice error" role="alert">${t("wine_gone")}</p>`,
      );
    }
    return this.renderFrame(
      t("quantity_title"),
      html`
        <div class="stack">
          ${this.renderWineLine(wine, {
            extra: html`<span class="stock"
              >${t("stock_line", { bottles: t.count("bottles", wine.quantity) })}</span
            >`,
          })}
          ${this.renderStatus()}
          <form
            class="multi"
            novalidate
            @submit=${(event) => {
              event.preventDefault();
              this._book(1);
            }}
          >
            <h3 class="section-title">${t("multi_title")}</h3>
            ${this._renderCount(
              "count",
              t("multi_count"),
              this._count,
              this._countError,
              (value) => {
                this._count = value;
                this._countError = "";
              },
            )}
            ${renderReasonFields(this, {
              id: "count-reason",
              legend: t("reason_when_removing"),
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
            <details
              class="origin-details"
              ?open=${this._originOpen}
              @toggle=${(event) => (this._originOpen = event.target.open)}
            >
              <summary>${t("origin_section_quantity")}</summary>
              <div class="stack">
                ${renderOriginFields(this, {
                  id: "count-origin",
                  form: this._origin,
                  errors: this._originErrors,
                  disabled: this._busy,
                  priceHint: this._wine
                    ? referencePriceHint(t, this._origin.type, this._wine.value_cents)
                    : "",
                  timeZone: this.store?.timeZone,
                  onChange: (field, value) => {
                    this._origin = updateOrigin(this._origin, field, value);
                    const { [field]: _removed, ...rest } = this._originErrors;
                    this._originErrors = rest;
                  },
                })}
              </div>
            </details>
            <div class="columns">
              <!-- First in order, so that Enter adds; shown on the right. -->
              <button
                type="submit"
                class="btn primary add-bottles"
                style="order: 2"
                ?disabled=${!this.canWrite}
              >
                ${icon(ICONS.plus)} ${t("multi_add")}
              </button>
              <button
                type="button"
                class="btn remove-bottles"
                style="order: 1"
                ?disabled=${!this.canWrite || wine.quantity === 0}
                @click=${() => this._book(-1)}
              >
                ${icon(ICONS.minus)} ${t("multi_remove")}
              </button>
            </div>
          </form>
          <form class="set" novalidate @submit=${this._setQuantity}>
            <h3 class="section-title">${t("set_title")}</h3>
            ${this._renderCount(
              "target",
              t("set_label"),
              this._target,
              this._targetError,
              (value) => {
                this._target = value;
                this._targetError = "";
              },
              String(wine.quantity),
            )}
            <button type="submit" class="btn" ?disabled=${!this.canWrite}>
              ${t("set_submit")}
            </button>
          </form>
        </div>
      `,
    );
  }
}

define("wine-inventory-quantity-dialog", WineInventoryQuantityDialog);

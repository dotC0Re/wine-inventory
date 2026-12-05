// Several bottles at once (relative) or setting the stock (absolute, spec B.5.1).

import { html, nothing } from "lit";
import { define } from "../define.js";
import { parseInteger } from "../format.js";
import { ICONS, icon } from "../look.js";
import { wineLabel } from "../store.js";
import { DialogContent } from "./base.js";

class WineInventoryQuantityDialog extends DialogContent {
  static properties = {
    wineId: { attribute: false },
    _count: { state: true },
    _target: { state: true },
    _countError: { state: true },
    _targetError: { state: true },
  };

  constructor() {
    super();
    this._count = "1";
    this._target = "";
    this._countError = "";
    this._targetError = "";
    /** Revision the user has seen; sent with the correction. */
    this._revision = null;
  }

  willUpdate() {
    if (this._revision === null && this.data) this._revision = this.data.revision;
  }

  get _wine() {
    return this.data?.wines.find((entry) => entry.id === this.wineId);
  }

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
    const done = await this.send(() => this.store.adjust(wine.id, sign * count, wineLabel(wine)));
    if (done) this.close();
  }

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

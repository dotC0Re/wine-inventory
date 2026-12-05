import { html, nothing } from "lit";
import { define } from "../define.js";
import { formatSize, parseInteger } from "../format.js";
import { ICONS, icon } from "../look.js";
import {
  CUSTOM_SIZE,
  emptyForm,
  findDuplicates,
  findSimilar,
  newVintageForm,
  parseForm,
} from "../logic.js";
import { wineLabel } from "../store.js";
import { describeVariant } from "../text.js";
import { WineFormContent } from "./wine-form.js";

class WineInventoryAddDialog extends WineFormContent {
  static properties = {
    /** The wine to take the master data from (V-01), or null for an empty form. */
    templateWineId: { attribute: false },
    /** The wine the server rejected as a duplicate, or null. */
    _duplicate: { state: true },
  };

  constructor() {
    super();
    this._form = emptyForm();
    this._duplicate = null;
    this._prefilled = false;
  }

  willUpdate() {
    if (this._prefilled) return;
    const wine = this.data?.wines.find((entry) => entry.id === this.templateWineId);
    if (!wine) return;
    this._prefilled = true;
    this._form = newVintageForm(wine, this.t.lang);
  }

  get _size() {
    const text = this._form.size === CUSTOM_SIZE ? this._form.customSize : this._form.size;
    return parseInteger(text, 50, 30000);
  }

  async _submit(event) {
    event.preventDefault();
    if (!this.canWrite) return;
    const { fields, quantity, errors } = parseForm(this._form, { withQuantity: true });
    if (this.showFieldErrors(errors)) return;
    await this._create({ ...fields, quantity }, false);
  }

  async _create(wine, confirmDuplicate) {
    const done = await this.send(
      () => this.store.create(wine, { confirmDuplicate }),
      (error) => {
        if (error.code !== "duplicate" || confirmDuplicate) return false;
        // The store has reloaded the list, so the matches can be shown.
        this._duplicate = wine;
        this.focusLater("[data-autofocus]");
        return true;
      },
    );
    if (done) this.close();
  }

  /** Books the entered quantity onto an existing wine instead. */
  async _takeOver(wine) {
    if (!this.canWrite) return;
    const quantity = parseInteger(this._form.quantity, 1, 1000);
    if (quantity === null) {
      this.showFieldErrors({ quantity: "error_quantity_create" });
      return;
    }
    const done = await this.send(() => this.store.adjust(wine.id, quantity, wineLabel(wine)));
    if (done) this.close();
  }

  _renderMatches(wines) {
    const t = this.t;
    const count = parseInteger(this._form.quantity, 1, 1000);
    return html`
      <ul class="matches">
        ${wines.map(
          (wine) => html`
            <li>
              ${this.renderWineLine(wine, {
                meta: `${describeVariant(t, wine)} · ${t("similar_stock", {
                  count: wine.quantity,
                })}`,
              })}
              <button
                type="button"
                class="btn take-over"
                aria-label=${t("take_over_label", {
                  count: count ?? "",
                  wine: wineLabel(wine),
                })}
                ?disabled=${!this.canWrite || count === null}
                @click=${() => this._takeOver(wine)}
              >
                ${t("take_over", { count: count ?? "?" })}
              </button>
            </li>
          `,
        )}
      </ul>
    `;
  }

  _renderDuplicate() {
    const t = this.t;
    const matches = findDuplicates(this.data?.wines ?? [], this._duplicate);
    return html`
      <div class="stack">
        <p>${t("duplicate_create_text")}</p>
        ${this.renderStatus()}
        ${matches.length ? this._renderMatches(matches) : html`<p>${t("duplicate_unlisted")}</p>`}
        <div class="actions sticky">
          <button
            type="button"
            class="btn start"
            data-autofocus
            ?disabled=${this._busy}
            @click=${() => {
              this._duplicate = null;
              this._error = null;
              this.focusLater("#name");
            }}
          >
            ${t("back")}
          </button>
          <button
            type="button"
            class="btn primary"
            ?disabled=${!this.canWrite}
            @click=${() => this._create(this._duplicate, true)}
          >
            ${t("duplicate_create_anyway")}
          </button>
        </div>
      </div>
    `;
  }

  _renderForm() {
    const t = this.t;
    const similar = findSimilar(this.data?.wines ?? [], {
      name: this._form.name,
      producer: this._form.producer,
      vintage: parseInteger(this._form.vintage, 1900, 2200),
    });
    const size = this._size;
    const fromWine = this._prefilled;
    return html`
      <form novalidate @submit=${this._submit}>
        ${this.renderSection(
          "identity-section",
          t("section_wine"),
          html`
            ${this.renderInput("name", t("field_name"), { autofocus: !fromWine })}
            ${similar.length
              ? html`<section class="stack similar" aria-live="polite">
                  <h4 class="similar-title">${t("similar_title")}</h4>
                  ${this._renderMatches(similar)}
                </section>`
              : nothing}
            ${this.renderInput("producer", t("field_producer"))}
            <div class="columns">
              ${this.renderVintage(this.data?.as_of_year, { autofocus: fromWine })}
              ${this.renderInput("quantity", t("field_quantity"), { inputmode: "numeric" })}
            </div>
            <div class="size-line">
              <span>${t("size_line", { size: size ? formatSize(size, t.lang) : "–" })}</span>
              <button
                type="button"
                class="btn text"
                @click=${() => {
                  this._detailsOpen = true;
                  this.focusLater("#size");
                }}
              >
                ${t("change")}
              </button>
            </div>
          `,
        )}
        ${this.renderDetails()} ${this.renderStatus()}
        <div class="actions sticky">
          <button type="button" class="btn" ?disabled=${this._busy} @click=${this.close}>
            ${t("cancel")}
          </button>
          <button type="submit" class="btn primary" ?disabled=${!this.canWrite}>
            ${icon(ICONS.plus)} ${t("add_submit")}
          </button>
        </div>
      </form>
    `;
  }

  render() {
    return this.renderFrame(
      this.t(this._duplicate ? "duplicate_title" : "add_title"),
      this._duplicate ? this._renderDuplicate() : this._renderForm(),
    );
  }
}

define("wine-inventory-add-dialog", WineInventoryAddDialog);

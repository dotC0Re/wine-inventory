// The dialog "Add a wine" (spec B.6): the form of `WineFormContent` with an
// optional origin of the first bottles (B.8.10), and the take-over of an
// existing wine when the server (or the live check) finds a duplicate.
//
// Inputs: the common ones of `DialogContent` plus `templateWineId`, the wine
// whose master data prefill a new vintage (V-01). Output: `wi-close` after a
// wine was created or bottles were taken over. The store books and reloads;
// nothing is kept here after closing.

import { html, nothing } from "lit";
import { emptyOrigin, parseOrigin, updateOrigin } from "../acquisition.js";
import { today } from "../dates.js";
import { define } from "../define.js";
import { formatSize, parseEuro, parseInteger } from "../format.js";
import { findDuplicates, findSimilar } from "../identity.js";
import { ICONS, icon } from "../look.js";
import { wineLabel } from "../store.js";
import { describeVariant } from "../text.js";
import { CUSTOM_SIZE, emptyForm, newVintageForm, parseForm } from "../wine-form.js";
import {
  firstOriginError,
  loadOriginSources,
  originStyles,
  referencePriceHint,
  renderOriginFields,
} from "./origin-fields.js";
import { WineFormContent } from "./wine-form.js";

class WineInventoryAddDialog extends WineFormContent {
  static properties = {
    /** The wine to take the master data from (V-01), or null for an empty form. */
    templateWineId: { attribute: false },
    /** The place to fill in, from the stocktake (B.8.14), or null. */
    location: { attribute: false },
    hass: { attribute: false },
    /** The wine the server rejected as a duplicate, or null. */
    _duplicate: { state: true },
    /** The origin of the first bottles (B.8.10), collapsed until opened. */
    _origin: { state: true },
    _originErrors: { state: true },
    _originOpen: { state: true },
  };

  static styles = [...WineFormContent.styles, originStyles];

  constructor() {
    super();
    this._form = emptyForm();
    this._duplicate = null;
    this._prefilled = false;
    this._origin = null;
    this._originErrors = {};
    this._originOpen = false;
    /** The origin as parsed at the last submit; sent with the wine and with a take-over. */
    this._parsedOrigin = null;
  }

  connectedCallback() {
    super.connectedCallback();
    loadOriginSources(this);
  }

  // `willUpdate`, not the constructor: the date of the origin needs the store's
  // time zone, and `data` may arrive after the dialog was created. The template
  // wine is copied once (`_prefilled`), so a later reload cannot overwrite input.
  willUpdate() {
    this._origin ??= emptyOrigin(today(this.store?.timeZone));
    if (this._prefilled) return;
    const wine = this.data?.wines.find((entry) => entry.id === this.templateWineId);
    if (!wine) {
      if (!this.location) return;
      this._prefilled = true;
      this._form = { ...this._form, location: this.location };
      return;
    }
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
    const parsed = parseOrigin(this._origin, { timeZone: this.store?.timeZone });
    this._originErrors = parsed.errors;
    const selector = firstOriginError("add-origin", parsed.errors);
    if (selector) {
      this._originOpen = true;
      this.focusLater(selector);
      return;
    }
    this._parsedOrigin = parsed.origin;
    await this._create({ ...fields, quantity }, false);
  }

  /**
   * Sends `create`. A `duplicate` answer is not an error: the dialog switches to
   * the duplicate view (the store has reloaded the list, so the matches are
   * current). "Create anyway" repeats the call with `confirmDuplicate`, and the
   * origin parsed at the last submit goes with it.
   */
  async _create(wine, confirmDuplicate) {
    const done = await this.send(
      () => this.store.create(wine, { confirmDuplicate, origin: this._parsedOrigin }),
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

  /**
   * Books the entered quantity onto an existing wine instead. The origin goes
   * with it, as it would with a new wine (F-123); only the quantity is checked
   * here, since the rest of the form is not sent.
   */
  async _takeOver(wine) {
    if (!this.canWrite) return;
    const quantity = parseInteger(this._form.quantity, 1, 1000);
    if (quantity === null) {
      this.showFieldErrors({ quantity: "error_quantity_create" });
      return;
    }
    const parsed = parseOrigin(this._origin, { timeZone: this.store?.timeZone });
    this._originErrors = parsed.errors;
    const selector = firstOriginError("add-origin", parsed.errors);
    if (selector) {
      this._originOpen = true;
      this.focusLater(selector);
      return;
    }
    const done = await this.send(() =>
      this.store.adjust(wine.id, quantity, wineLabel(wine), { origin: parsed.origin }),
    );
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

  /** The reference value typed into the form, or null (F-158). */
  _formValueCents() {
    const parsed = parseEuro(this._form.value);
    return parsed.error ? null : parsed.cents;
  }

  /** The origin of the first bottles; only while there are some (B.8.10, F-123). */
  _renderOrigin() {
    const t = this.t;
    if (parseInteger(this._form.quantity, 1, 1000) === null) return nothing;
    return html`<details
      class="origin-details"
      ?open=${this._originOpen}
      @toggle=${(event) => (this._originOpen = event.target.open)}
    >
      <summary>${t("origin_section_create")}</summary>
      <div class="stack">
        ${renderOriginFields(this, {
          id: "add-origin",
          form: this._origin,
          errors: this._originErrors,
          disabled: this._busy,
          priceHint: referencePriceHint(t, this._origin.type, this._formValueCents()),
          timeZone: this.store?.timeZone,
          onChange: (field, value) => {
            this._origin = updateOrigin(this._origin, field, value);
            const { [field]: _removed, ...rest } = this._originErrors;
            this._originErrors = rest;
          },
        })}
      </div>
    </details>`;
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
        ${this._renderOrigin()} ${this.renderDetails()} ${this.renderStatus()}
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

// The wine fields shared by the add dialog and the editor.

import { html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { formatSize } from "../format.js";
import { COMMON_SIZES_ML, CUSTOM_SIZE, WINE_TYPES, updateForm } from "../logic.js";
import { DialogContent } from "./base.js";

/** Fields inside the collapsed part; an error there has to open it. */
const DETAIL_FIELDS = [
  "customSize",
  "wineType",
  "value",
  "drinkFrom",
  "drinkUntil",
  "region",
  "grape",
  "note",
];

export class WineFormContent extends DialogContent {
  static properties = {
    _form: { state: true },
    _errors: { state: true },
    _detailsOpen: { state: true },
  };

  constructor() {
    super();
    this._form = null;
    this._errors = {};
    this._detailsOpen = false;
  }

  _set(field, value) {
    this._form = updateForm(this._form, field, value);
    if (this._errors[field]) {
      const { [field]: _removed, ...rest } = this._errors;
      this._errors = rest;
    }
  }

  /** Shows validation errors and focuses the first invalid field. */
  showFieldErrors(errors) {
    this._errors = errors;
    const fields = Object.keys(errors);
    if (fields.length === 0) return false;
    const inDetails = fields.some(
      (field) =>
        DETAIL_FIELDS.includes(field) ||
        // The vintage kind that explains this error sits in the details.
        (field === "vintage" && errors[field] === "error_vintage_required"),
    );
    if (inDetails) this._detailsOpen = true;
    this.focusLater("[aria-invalid='true']");
    return true;
  }

  _errorFor(field) {
    return this._errors[field]
      ? html`<span class="field-error" id="${field}-error"
          >${this.t(this._errors[field])}</span
        >`
      : nothing;
  }

  renderInput(field, label, { inputmode = "text", autofocus = false, hint = "" } = {}) {
    const invalid = Boolean(this._errors[field]);
    return html`
      <div class="field">
        <label for=${field}>${label}</label>
        <input
          id=${field}
          name=${field}
          type="text"
          inputmode=${inputmode}
          autocomplete="off"
          ?data-autofocus=${autofocus}
          aria-invalid=${invalid ? "true" : "false"}
          aria-describedby=${invalid ? `${field}-error` : nothing}
          .value=${live(this._form[field])}
          @input=${(event) => this._set(field, event.target.value)}
        />
        ${hint ? html`<span class="hint">${hint}</span>` : nothing} ${this._errorFor(field)}
      </div>
    `;
  }

  renderSelect(field, label, options) {
    return html`
      <div class="field">
        <label for=${field}>${label}</label>
        <select id=${field} @change=${(event) => this._set(field, event.target.value)}>
          ${options.map(
            ([value, text]) =>
              // The property, not the attribute: the attribute no longer moves
              // the selection once the user has used the list.
              html`<option value=${value} .selected=${live(this._form[field] === value)}>
                ${text}
              </option>`,
          )}
        </select>
        ${this._errorFor(field)}
      </div>
    `;
  }

  renderVintage(asOfYear, { autofocus = false } = {}) {
    const year = Number(this._form.vintage);
    const future = /^\d{4}$/.test(this._form.vintage.trim()) && year > asOfYear + 1;
    return this.renderInput("vintage", this.t("field_vintage"), {
      inputmode: "numeric",
      autofocus,
      hint: future ? this.t("hint_future_vintage") : "",
    });
  }

  renderDetails(windowHint = "") {
    const t = this.t;
    return html`
      <details
        ?open=${this._detailsOpen}
        @toggle=${(event) => (this._detailsOpen = event.target.open)}
      >
        <summary>${t("more_fields")}</summary>
        <div class="stack">
          <div class="columns">
            ${this.renderSelect("size", t("field_size"), [
              ...COMMON_SIZES_ML.map((ml) => [String(ml), formatSize(ml, t.lang)]),
              [CUSTOM_SIZE, t("size_custom")],
            ])}
            ${this._form.size === CUSTOM_SIZE
              ? this.renderInput("customSize", t("field_custom_size"), { inputmode: "numeric" })
              : nothing}
          </div>
          <div class="columns">
            ${this.renderSelect("vintageKind", t("field_vintage_kind"), [
              ["known", t("vintage_kind_known")],
              ["non_vintage", t("vintage_kind_non_vintage")],
              ["unknown", t("vintage_kind_unknown")],
            ])}
            ${this.renderSelect(
              "wineType",
              t("field_type"),
              WINE_TYPES.map((type) => [type, t(`type_${type}`)]),
            )}
          </div>
          ${this.renderInput("value", t("field_value"), { inputmode: "decimal" })}
          <fieldset>
            <legend>${t("field_window")}</legend>
            <div class="columns">
              ${this.renderInput("drinkFrom", t("field_drink_from"), { inputmode: "numeric" })}
              ${this.renderInput("drinkUntil", t("field_drink_until"), {
                inputmode: "numeric",
              })}
            </div>
            ${windowHint ? html`<span class="hint">${windowHint}</span>` : nothing}
          </fieldset>
          ${this.renderInput("region", t("field_region"))}
          ${this.renderInput("grape", t("field_grape"))}
          <div class="field">
            <label for="note">${t("field_note")}</label>
            <textarea
              id="note"
              rows="3"
              aria-invalid=${this._errors.note ? "true" : "false"}
              .value=${live(this._form.note)}
              @input=${(event) => this._set("note", event.target.value)}
            ></textarea>
            ${this._errorFor("note")}
          </div>
        </div>
      </details>
    `;
  }
}

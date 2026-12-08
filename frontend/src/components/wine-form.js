// The wine fields shared by the add dialog and the editor.

import { html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { formatSize, localeFor } from "../format.js";
import {
  COMMON_SIZES_ML,
  CUSTOM_SIZE,
  WINE_TYPES,
  mergeSuggestions,
  updateForm,
  usedLocations,
  usedValues,
} from "../logic.js";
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
  "location",
  "tags",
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

  renderInput(field, label, { inputmode = "text", autofocus = false, hint = "", list = "" } = {}) {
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
          list=${list || nothing}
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

  /** A part of the form with a small heading (spec B.6). */
  renderSection(name, title, content) {
    return html`
      <section class="section ${name}" aria-labelledby="${name}-title">
        <h3 class="section-title" id="${name}-title">${title}</h3>
        ${content}
      </section>
    `;
  }

  connectedCallback() {
    super.connectedCallback();
    // Names for grape and region suggestions, once per panel session (B.8.6).
    this.store?.loadVocabulary(this.t.lang).then((vocabulary) => {
      if (vocabulary && this.isConnected) this.requestUpdate();
    });
  }

  /** Grape or region input with the values in use, then vocabulary names (B.8.6). */
  renderSuggested(field, label, vocabularyKey) {
    const used = usedValues(this.data?.wines ?? [], field, localeFor(this.t.lang));
    const names = mergeSuggestions(used, this.store?.vocabulary?.[vocabularyKey]);
    const id = `${field}-options`;
    return html`
      ${this.renderInput(field, label, { list: names.length ? id : "" })}
      ${names.length
        ? html`<datalist id=${id}>
            ${names.map((name) => html`<option value=${name}></option>`)}
          </datalist>`
        : nothing}
    `;
  }

  /** Storage place with the places already in use as suggestions (B.8.5). */
  renderLocation() {
    const places = usedLocations(this.data?.wines ?? [], localeFor(this.t.lang));
    return html`
      ${this.renderInput("location", this.t("field_location"), {
        list: places.length ? "location-options" : "",
      })}
      ${places.length
        ? html`<datalist id="location-options">
            ${places.map((place) => html`<option value=${place}></option>`)}
          </datalist>`
        : nothing}
    `;
  }

  renderVintageKind() {
    const t = this.t;
    return this.renderSelect("vintageKind", t("field_vintage_kind"), [
      ["known", t("vintage_kind_known")],
      ["non_vintage", t("vintage_kind_non_vintage")],
      ["unknown", t("vintage_kind_unknown")],
    ]);
  }

  /**
   * Everything beyond name, producer and vintage, in three sections: details,
   * drinking window and value, note. `collapsible` puts them under "More
   * details" (add dialog); `vintageKind` adds the vintage kind to the details
   * when the identity section does not show it. `valueExtra` follows the value
   * field (the editor puts the last price paid there, B.8.10).
   */
  renderDetails(
    windowHint = "",
    { collapsible = true, vintageKind = true, valueExtra = nothing } = {},
  ) {
    const t = this.t;
    const sections = html`
      ${this.renderSection(
        "details-section",
        t("section_details"),
        html`
          <div class="columns">
            ${this.renderSelect(
              "wineType",
              t("field_type"),
              WINE_TYPES.map((type) => [type, t(`type_${type}`)]),
            )}
            ${this.renderSelect("size", t("field_size"), [
              ...COMMON_SIZES_ML.map((ml) => [String(ml), formatSize(ml, t.lang)]),
              [CUSTOM_SIZE, t("size_custom")],
            ])}
          </div>
          ${this._form.size === CUSTOM_SIZE || vintageKind
            ? html`<div class="columns">
                ${this._form.size === CUSTOM_SIZE
                  ? this.renderInput("customSize", t("field_custom_size"), {
                      inputmode: "numeric",
                    })
                  : nothing}
                ${vintageKind ? this.renderVintageKind() : nothing}
              </div>`
            : nothing}
          <div class="columns">
            ${this.renderSuggested("region", t("field_region"), "regions")}
            ${this.renderSuggested("grape", t("field_grape"), "grapes")}
          </div>
          ${this.renderLocation()}
        `,
      )}
      ${this.renderSection(
        "window-section",
        t("section_window_value"),
        html`
          <fieldset>
            <legend class="visually-hidden">${t("field_window")}</legend>
            <div class="columns">
              ${this.renderInput("drinkFrom", t("field_drink_from"), { inputmode: "numeric" })}
              ${this.renderInput("drinkUntil", t("field_drink_until"), {
                inputmode: "numeric",
              })}
            </div>
            ${windowHint ? html`<span class="hint window-hint">${windowHint}</span>` : nothing}
          </fieldset>
          ${this.renderInput("value", t("field_value"), { inputmode: "decimal" })}
          ${valueExtra}
        `,
      )}
      <section class="section note-section">
        <label class="section-title" for="note">${t("field_note")}</label>
        <textarea
          id="note"
          rows="3"
          aria-invalid=${this._errors.note ? "true" : "false"}
          aria-describedby=${this._errors.note ? "note-error" : nothing}
          .value=${live(this._form.note)}
          @input=${(event) => this._set("note", event.target.value)}
        ></textarea>
        ${this._errorFor("note")}
      </section>
    `;
    if (!collapsible) return sections;
    return html`
      <details
        ?open=${this._detailsOpen}
        @toggle=${(event) => (this._detailsOpen = event.target.open)}
      >
        <summary>${t("more_fields")}</summary>
        <div class="stack">${sections}</div>
      </details>
    `;
  }
}

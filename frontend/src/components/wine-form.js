// The wine fields shared by the add dialog and the editor.
//
// `WineFormContent` extends `DialogContent` with the form state (`_form`, a
// plain object of strings from `wine-form.js`, `_errors` keyed by field) and
// the render helpers for the inputs, the tag box and the collapsed details.
// Subclasses set `_form` themselves, parse it with `parseForm` on submit and
// pass the errors to `showFieldErrors`. Text stays text until `parseForm`, so
// half-typed numbers are never rewritten under the cursor.

import { css, html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { formatSize, localeFor } from "../format.js";
import {
  WINE_TYPES,
  mergeSuggestions,
  usedLocations,
  usedValues,
} from "../logic.js";
import { MAX_TAGS, addTag, removeTag, suggestTags, takeTags, usedTags } from "../tags.js";
import { servingText, temperatureUnitOf, wineOfForm } from "../serving.js";
import { COMMON_SIZES_ML, CUSTOM_SIZE, updateForm } from "../wine-form.js";
import { DialogContent } from "./base.js";

/** The tag field: chips inside a box, suggestions below (B.8.12). */
const tagStyles = css`
  .tag-box {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 4px 8px;
    border: 1px solid var(--wi-divider);
    border-radius: 8px;
    background: var(--wi-card);
  }

  .tag-box:focus-within {
    border-color: var(--wi-primary);
    box-shadow: 0 0 0 1px var(--wi-primary);
  }

  .tag-box[data-invalid] {
    border-color: var(--wi-error);
  }

  .tag-box input {
    flex: 1 1 8rem;
    width: auto;
    min-width: 6rem;
    min-height: 36px;
    padding: 0 4px;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    outline: none;
  }

  .tag-chip {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-height: 32px;
    padding: 0 2px 0 10px;
    border-radius: 16px;
    background: color-mix(in srgb, var(--wi-primary) 14%, transparent);
    color: var(--wi-text);
    max-width: 100%;
    overflow-wrap: anywhere;
  }

  .tag-chip button {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    color: var(--wi-text-2);
    font-size: 1.1rem;
    line-height: 1;
  }

  .tag-chip button:hover:not(:disabled) {
    background: color-mix(in srgb, currentColor 12%, transparent);
    color: var(--wi-text);
  }

  .tag-suggestions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 6px 0 0;
    padding: 0;
    list-style: none;
  }

  .tag-suggestions button {
    min-height: 36px;
    padding: 0 12px;
    border: 1px solid var(--wi-divider);
    border-radius: 18px;
    background: var(--wi-card);
    font-size: 0.9375rem;
  }

  .tag-suggestions button:hover:not(:disabled) {
    background: color-mix(in srgb, var(--wi-primary) 10%, var(--wi-card));
  }

  .tag-suggestions .count {
    margin-left: 6px;
    color: var(--wi-text-2);
    font-size: 0.8125rem;
  }
`;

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
  static styles = [...DialogContent.styles, tagStyles];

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

  /**
   * Shows validation errors and focuses the first invalid field. Returns true
   * when there are errors. The collapsed "More details" opens first when an
   * error sits inside it, otherwise the invalid field would be hidden and
   * unreachable by focus.
   */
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

  /**
   * A text input bound to `_form[field]`. `live()` writes the value back to the
   * DOM property even when Lit thinks it is unchanged, so a form that is set
   * from outside (a conflict, a take-over) shows the new text. `autofocus` marks
   * the field the frame focuses when the dialog opens (`data-autofocus`).
   */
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

  /** The serving hint of the form's current type, grape and vintage (B.8.14); nothing without one. */
  renderServing() {
    const year = this.data?.as_of_year ?? Number(String(this.today ?? "").slice(0, 4));
    const line = servingText(
      this.t,
      wineOfForm(this._form),
      year,
      temperatureUnitOf(this.hass),
    );
    return line ? html`<span class="hint serving-hint">${line}</span>` : nothing;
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
    // A render is requested only when they arrived and the dialog is still open.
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

  /**
   * A change of the tags and of the text still being typed. Tags are part of the
   * form but the box has its own typing state (`tagInput`), which is not a wine
   * field and is never sent. An error of the field goes with the next input.
   */
  _setTags(tags, tagInput = "", error = "") {
    this._form = { ...this._form, tags, tagInput };
    const { tags: _removed, ...rest } = this._errors;
    this._errors = error ? { ...rest, tags: error } : rest;
  }

  _addTag(text) {
    const { tags, error } = addTag(this._form.tags, text);
    if (error) this._setTags(this._form.tags, text, error);
    else this._setTags(tags);
    this.focusLater("#tagInput");
  }

  // A comma commits every complete part at once (so pasted lists work); the
  // rest stays in the box and is written back, since `live` would not do it.
  _onTagInput(event) {
    const value = event.target.value;
    if (!value.includes(",")) {
      this._setTags(this._form.tags, value);
      return;
    }
    const { tags, rest, error } = takeTags(this._form.tags, value);
    event.target.value = rest;
    this._setTags(tags, rest, error);
  }

  _onTagKey(event) {
    if (event.key === "Enter") {
      // Enter commits the tag; it must not save the form.
      event.preventDefault();
      if (this._form.tagInput.trim() !== "") this._addTag(this._form.tagInput);
    } else if (event.key === "Backspace" && this._form.tagInput === "" && this._form.tags.length) {
      this._setTags(this._form.tags.slice(0, -1));
    }
  }

  /**
   * Tags (B.8.12): chips in a box, committed by Enter or comma and removed
   * with ×, and the tags in use as suggestions, most used first.
   */
  renderTags() {
    const t = this.t;
    const { tags, tagInput } = this._form;
    const used = usedTags(this.data?.wines ?? [], localeFor(t.lang));
    const suggestions = suggestTags(used, tags, tagInput);
    const error = this._errors.tags;
    const full = tags.length >= MAX_TAGS;
    return html`
      <div class="field tag-field">
        <label for="tagInput">${t("field_tags")}</label>
        <div class="tag-box" ?data-invalid=${Boolean(error)}>
          ${tags.map(
            (tag) => html`<span class="tag-chip"
              ><span>${tag}</span
              ><button
                type="button"
                aria-label=${t("tags_remove", { tag })}
                title=${t("tags_remove", { tag })}
                ?disabled=${this._busy}
                @click=${() => {
                  this._setTags(removeTag(tags, tag), tagInput);
                  this.focusLater("#tagInput");
                }}
              >
                ×
              </button></span
            >`,
          )}
          <input
            id="tagInput"
            name="tagInput"
            type="text"
            autocomplete="off"
            enterkeyhint="done"
            aria-invalid=${error ? "true" : "false"}
            aria-describedby=${error ? "tags-error" : "tags-hint"}
            .value=${live(tagInput)}
            @input=${this._onTagInput}
            @keydown=${this._onTagKey}
          />
        </div>
        ${suggestions.length
          ? html`<ul class="tag-suggestions" aria-label=${t("tags_suggestions")}>
              ${suggestions.map(
                (entry) => html`<li>
                  <button
                    type="button"
                    aria-label=${t("tags_suggestion", {
                      tag: entry.tag,
                      wines: t.count("tags_wines", entry.count),
                    })}
                    ?disabled=${this._busy}
                    @click=${() => this._addTag(entry.tag)}
                  >
                    ${entry.tag}<span class="count" aria-hidden="true">${entry.count}</span>
                  </button>
                </li>`,
              )}
            </ul>`
          : nothing}
        ${error
          ? html`<span class="field-error" id="tags-error">${t(error)}</span>`
          : html`<span class="hint" id="tags-hint">${t(full ? "tags_max_hint" : "tags_hint")}</span>`}
      </div>
    `;
  }

  /** Storage place as free text with the places already in use as suggestions (E-09, B.8.5). */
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
          ${this.renderLocation()} ${this.renderTags()}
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
            ${this.renderServing()}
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

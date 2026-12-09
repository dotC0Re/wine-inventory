// Editable preview of an AI result and the import of it in one change (spec
// B.7, B.8.3). Each suggestion is a card: its recognised fields, and whether
// the bottles go to an existing wine or make a new one.
//
// Inputs: the common ones and `result` ({items, kind, skipped, entity}) from the
// capture dialog. Output: `wi-close` after the import. The AI result is only
// input here: nothing is saved before *Import*, and the user may change or drop
// every field (E-07, B.7). Everything the user edits lives in `_entries`
// (a form per item, keyed by `entry.key`, which is stable across removals);
// `_problems` holds the errors found by `buildImport`, per entry key, and the
// key `null` for an error of the whole import.
//
// The import is one request, so it is all or nothing. Before sending, entries
// that now match an existing wine (a duplicate the server would refuse) are
// turned into additions to it (`_resolve`), once, and the user is told which
// ones; only a second press sends. The server numbers the items it received,
// but the cards number what is left, so error positions are translated back
// through `keys`.
//
// The block *Origin for all* applies one origin to every item (B.8.10). It is
// prefilled from a text, never from a photo (F-117, F-153).

import { css, html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import { parseOrigin, updateOrigin } from "../acquisition.js";
import { define } from "../define.js";
import { formatSize, parseInteger } from "../format.js";
import {
  buildImport,
  choiceHint,
  entryFromItem,
  importOriginDefaults,
  importedBottles,
  resolveDuplicates,
  targetCandidates,
} from "../importing.js";
import { WINE_TYPES } from "../logic.js";
import { ICONS, bottle, icon } from "../look.js";
import { describeWine } from "../text.js";
import { COMMON_SIZES_ML, CUSTOM_SIZE, updateForm } from "../wine-form.js";
import { DialogContent } from "./base.js";
import { firstOriginError, loadOriginSources, originStyles, renderOriginFields } from "./origin-fields.js";

/** Fields in the collapsed part of a card; an error or a mark there opens it. */
const DETAIL_FIELDS = ["region", "grape"];

class WineInventoryImportDialog extends DialogContent {
  static properties = {
    /** {items, skipped, entity} from the capture dialog. */
    result: { attribute: false },
    _entries: { state: true },
    /** Map of entry key (null: the whole import) to {fields, entry}. */
    _problems: { state: true },
    /** The origin for all items (B.8.10): the form and its errors. */
    _origin: { state: true },
    _originErrors: { state: true },
  };

  static styles = [
    ...DialogContent.styles,
    originStyles,
    css`
      .origin-all {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px;
        border: 1px solid var(--wi-divider);
        border-radius: var(--wi-radius);
      }

      .origin-all h3 {
        margin: 0;
      }

      .items {
        display: flex;
        flex-direction: column;
        gap: 16px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .item {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px;
        border: 1px solid var(--wi-divider);
        border-radius: var(--wi-radius);
      }

      .item.invalid {
        border-color: var(--wi-error);
      }

      .item-head {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .item-head .about {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .item-head .meta {
        font-size: 0.875rem;
        color: var(--wi-text-2);
      }

      .btn.remove {
        margin: -6px -6px -6px 0;
        color: var(--wi-text-2);
      }

      .target {
        padding: 8px 12px;
        border-radius: 8px;
        background: color-mix(in srgb, var(--wi-text) 4%, transparent);
      }

      .unrecognized input,
      .unrecognized select {
        border-style: dashed;
        border-color: var(--wi-warning);
      }

      .badge {
        display: inline-block;
        margin-left: 6px;
        padding: 0 6px;
        border: 1px solid var(--wi-warning);
        border-radius: 8px;
        font-size: 0.75rem;
        color: var(--wi-text);
      }

      .choice {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding-top: 12px;
        border-top: 1px solid var(--wi-divider);
      }

      .radio,
      .toggle {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 44px;
        font-size: 1rem;
        color: var(--wi-text);
        cursor: pointer;
      }

      .radio input,
      .toggle input {
        flex: none;
        width: 22px;
        min-height: 22px;
        height: 22px;
        margin: 0;
        accent-color: var(--wi-primary);
      }

      .radio:has(input:disabled) {
        cursor: default;
        opacity: 0.5;
      }

      .stock {
        font-variant-numeric: tabular-nums;
      }

      details {
        border-bottom: 0;
      }
    `,
  ];

  constructor() {
    super();
    this.result = null;
    this._entries = null;
    this._problems = new Map();
    this._origin = null;
    this._originRead = false;
    this._originErrors = {};
  }

  connectedCallback() {
    super.connectedCallback();
    loadOriginSources(this);
  }

  // Both pieces are built once: the origin from the items (a read shop or date
  // from a text), the entries as soon as the list is there to compare against.
  // Later renders and reloads must not overwrite the user's edits.
  willUpdate() {
    if (this._origin === null && this.result) {
      const { form, read } = importOriginDefaults(
        this.result.items,
        this.store?.timeZone,
        new Date(),
        this.result.kind,
      );
      this._origin = form;
      this._originRead = read;
    }
    if (this._entries === null && this.result && this.data) {
      this._entries = this.result.items.map((item, index) =>
        entryFromItem(item, index, this.data.wines, this.t.lang),
      );
    }
  }

  // -------------------------------------------------------------------------
  // Changes to entries

  _update(key, change) {
    this._entries = this._entries.map((entry) =>
      entry.key === key ? { ...entry, ...change(entry) } : entry,
    );
  }

  _clearProblem(key, field = null) {
    const problem = this._problems.get(key);
    if (!problem) return;
    const next = new Map(this._problems);
    if (field) {
      const { [field]: _removed, ...fields } = problem.fields;
      next.set(key, { ...problem, fields });
    } else next.delete(key);
    next.delete(null);
    this._problems = next;
  }

  _set(key, field, value) {
    this._update(key, (entry) => {
      // What the user typed is no longer the AI's guess.
      const dropped = new Set(entry.dropped);
      dropped.delete(field);
      if (field === "vintage") dropped.delete("vintageKind");
      return { form: updateForm(entry.form, field, value), dropped };
    });
    this._clearProblem(key, field);
  }

  _setMode(key, mode, candidates) {
    this._update(key, (entry) => ({
      mode,
      turned: false,
      targetId: mode === "add" ? (entry.targetId ?? candidates[0]?.id ?? null) : entry.targetId,
    }));
    this._clearProblem(key);
  }

  _remove(key) {
    this._entries = this._entries.filter((entry) => entry.key !== key);
    this._clearProblem(key);
    this.focusLater(".import");
  }

  // -------------------------------------------------------------------------
  // Import

  _position(key) {
    return this._entries.findIndex((entry) => entry.key === key) + 1;
  }

  /**
   * Turns duplicates into additions; true if any entry changed. A change stops
   * the import and asks the user to look again, because the result is a
   * different booking from what the card showed (marked `turned`).
   */
  _resolve(wines) {
    const { entries, changed } = resolveDuplicates(this._entries, wines);
    if (changed.length === 0) return false;
    this._entries = entries.map((entry) =>
      changed.includes(entry.key) ? { ...entry, turned: true } : entry,
    );
    this._notice = this.t("import_turned", {
      items: changed.map((key) => this._position(key)).join(", "),
    });
    this.focusLater(`li[data-key="${changed[0]}"] input[value="add"]`);
    return true;
  }

  async _import() {
    if (!this.canWrite || !this._entries?.length) return;
    this._error = null;
    this._notice = "";
    if (this._resolve(this.data.wines)) return;
    const parsed = parseOrigin(this._origin, { timeZone: this.store?.timeZone });
    this._originErrors = parsed.errors;
    const originSelector = firstOriginError("import-origin", parsed.errors);
    if (originSelector) {
      this.focusLater(originSelector);
      return;
    }
    const { items, keys, problems } = buildImport(this._entries, this.data.wines, parsed.origin);
    this._problems = problems;
    if (problems.size) {
      this.focusLater(".item.invalid [aria-invalid='true'], .item.invalid input[type='radio']");
      return;
    }
    const done = await this.send(
      () => this.store.importItems(items, importedBottles(items)),
      (error) => {
        // The store has reloaded the list before the error arrives here.
        if (error.code === "duplicate" && this._resolve(this.store.data.wines)) return true;
        const item = error.placeholders?.item;
        if (Number.isInteger(item) && keys[item - 1] !== undefined) {
          // The server counts sent items; the cards count all that are left.
          error.placeholders = { ...error.placeholders, item: this._position(keys[item - 1]) };
        }
        return false;
      },
    );
    if (done) this.close();
    else if (this._error) this._reveal("[role='alert'] .error");
  }

  /** Scrolls a message into view once it is rendered. */
  async _reveal(selector) {
    await this.updateComplete;
    this.renderRoot.querySelector(selector)?.scrollIntoView({ block: "nearest" });
  }

  // -------------------------------------------------------------------------
  // Rendering

  // `entry.dropped` holds the fields the server could not take from the AI
  // (invalid or too long, B.8.3). They are marked in the label and the border,
  // not only by colour, and the mark goes when the user types in the field.
  _label(entry, field, text) {
    const id = `e${entry.key}-${field}`;
    return html`<label for=${id}
      >${text}${entry.dropped.has(field)
        ? html`<span class="badge">${this.t("not_recognized")}</span>`
        : nothing}</label
    >`;
  }

  _fieldError(entry, field) {
    const key = this._problems.get(entry.key)?.fields?.[field];
    return key
      ? html`<span class="field-error" id="e${entry.key}-${field}-error">${this.t(key)}</span>`
      : nothing;
  }

  _input(entry, field, label, { inputmode = "text" } = {}) {
    const id = `e${entry.key}-${field}`;
    const invalid = Boolean(this._problems.get(entry.key)?.fields?.[field]);
    return html`
      <div class="field ${entry.dropped.has(field) ? "unrecognized" : ""}">
        ${this._label(entry, field, label)}
        <input
          id=${id}
          type="text"
          inputmode=${inputmode}
          autocomplete="off"
          aria-invalid=${invalid ? "true" : "false"}
          aria-describedby=${invalid ? `${id}-error` : nothing}
          .value=${live(entry.form[field])}
          @input=${(event) => this._set(entry.key, field, event.target.value)}
        />
        ${this._fieldError(entry, field)}
      </div>
    `;
  }

  _select(entry, field, label, options) {
    return html`
      <div class="field ${entry.dropped.has(field) ? "unrecognized" : ""}">
        ${this._label(entry, field, label)}
        <select
          id="e${entry.key}-${field}"
          @change=${(event) => this._set(entry.key, field, event.target.value)}
        >
          ${options.map(
            ([value, text]) =>
              html`<option value=${value} .selected=${live(entry.form[field] === value)}>
                ${text}
              </option>`,
          )}
        </select>
        ${this._fieldError(entry, field)}
      </div>
    `;
  }

  _renderFields(entry) {
    const t = this.t;
    const problem = this._problems.get(entry.key)?.fields ?? {};
    const detailsOpen = DETAIL_FIELDS.some((field) => entry.dropped.has(field) || problem[field]);
    return html`
      ${this._input(entry, "name", t("field_name"))}
      ${this._input(entry, "producer", t("field_producer"))}
      <div class="columns">
        ${this._input(entry, "vintage", t("field_vintage"), { inputmode: "numeric" })}
        ${this._select(entry, "vintageKind", t("field_vintage_kind"), [
          ["known", t("vintage_kind_known")],
          ["non_vintage", t("vintage_kind_non_vintage")],
          ["unknown", t("vintage_kind_unknown")],
        ])}
      </div>
      <div class="columns">
        ${this._input(entry, "quantity", t("field_quantity"), { inputmode: "numeric" })}
        ${this._select(
          entry,
          "wineType",
          t("field_type"),
          WINE_TYPES.map((type) => [type, t(`type_${type}`)]),
        )}
      </div>
      <div class="columns">
        ${this._select(entry, "size", t("field_size"), [
          ...COMMON_SIZES_ML.map((ml) => [String(ml), formatSize(ml, t.lang)]),
          [CUSTOM_SIZE, t("size_custom")],
        ])}
        ${entry.form.size === CUSTOM_SIZE
          ? this._input(entry, "customSize", t("field_custom_size"), { inputmode: "numeric" })
          : this._input(entry, "value", t("field_value"), { inputmode: "decimal" })}
      </div>
      ${entry.form.size === CUSTOM_SIZE
        ? this._input(entry, "value", t("field_value"), { inputmode: "decimal" })
        : nothing}
      <fieldset>
        <legend>${t("field_window")}</legend>
        <div class="columns">
          ${this._input(entry, "drinkFrom", t("field_drink_from"), { inputmode: "numeric" })}
          ${this._input(entry, "drinkUntil", t("field_drink_until"), { inputmode: "numeric" })}
        </div>
      </fieldset>
      <details ?open=${detailsOpen}>
        <summary>${t("more_fields")}</summary>
        <div class="stack">
          ${this._input(entry, "region", t("field_region"))}
          ${this._input(entry, "grape", t("field_grape"))}
        </div>
      </details>
    `;
  }

  _candidateText(wine) {
    return `${wine.name} · ${describeWine(this.t, wine)} · ${this.t("similar_stock", {
      count: wine.quantity,
    })}`;
  }

  _renderChoice(entry, candidates) {
    const t = this.t;
    const name = `mode-${entry.key}`;
    const target = candidates.find((wine) => wine.id === entry.targetId);
    const adding = entry.mode === "add";
    const quantity = parseInteger(entry.form.quantity, 1, 1000);
    const problem = this._problems.get(entry.key)?.entry;
    const hint = choiceHint(entry, candidates);
    return html`
      <fieldset class="choice">
        <legend>${t("import_choice")}</legend>
        ${entry.turned ? html`<p class="notice turned">${t("import_turned_here")}</p>` : nothing}
        ${hint === "import_similar_match"
          ? html`<p class="notice similar">${t(hint)}</p>`
          : hint
            ? html`<p class="hint similar">${t(hint)}</p>`
            : nothing}
        <label class="radio">
          <input
            type="radio"
            name=${name}
            value="add"
            .checked=${live(adding)}
            ?disabled=${candidates.length === 0}
            @change=${() => this._setMode(entry.key, "add", candidates)}
          />
          ${t(candidates.length ? "import_add" : "import_add_none")}
        </label>
        ${adding
          ? html`
              <div class="field">
                <label for="e${entry.key}-target">${t("import_target")}</label>
                <select
                  id="e${entry.key}-target"
                  @change=${(event) => {
                    this._update(entry.key, () => ({ targetId: event.target.value, turned: false }));
                    this._clearProblem(entry.key);
                  }}
                >
                  ${candidates.map(
                    (wine) =>
                      html`<option value=${wine.id} .selected=${live(wine.id === entry.targetId)}>
                        ${this._candidateText(wine)}
                      </option>`,
                  )}
                </select>
              </div>
              ${target
                ? html`<div class="target">
                    ${this.renderWineLine(target, {
                      extra: html`<span class="stock">
                        ${t("import_stock_change", {
                          from: target.quantity,
                          to: quantity === null ? "?" : target.quantity + quantity,
                        })}
                      </span>`,
                    })}
                  </div>`
                : nothing}
              <label class="toggle">
                <input
                  type="checkbox"
                  role="switch"
                  .checked=${live(entry.overwrite)}
                  @change=${(event) => {
                    this._update(entry.key, () => ({ overwrite: event.target.checked }));
                    this._clearProblem(entry.key);
                  }}
                />
                ${t("import_overwrite")}
              </label>
              <span class="hint">
                ${t(entry.overwrite ? "import_overwrite_on" : "import_overwrite_off")}
              </span>
            `
          : nothing}
        <label class="radio">
          <input
            type="radio"
            name=${name}
            value="new"
            .checked=${live(!adding)}
            @change=${() => this._setMode(entry.key, "new", candidates)}
          />
          ${t("import_new")}
        </label>
        ${problem
          ? html`<p class="notice error" role="alert">${t(problem.key, problem.params)}</p>`
          : nothing}
      </fieldset>
    `;
  }

  _renderEntry(entry, index) {
    const t = this.t;
    const candidates = targetCandidates(entry, this.data.wines);
    const invalid = this._problems.has(entry.key);
    const position = index + 1;
    return html`
      <li class="item ${invalid ? "invalid" : ""}" data-key=${entry.key}>
        <div class="item-head">
          ${bottle(entry.form.wineType, "small")}
          <div class="about">
            <h3>${t("import_item", { item: position })}</h3>
            ${entry.form.name.trim()
              ? html`<span class="meta">${entry.form.name}</span>`
              : nothing}
          </div>
          <button
            type="button"
            class="btn text icon-only remove"
            aria-label=${t("import_remove", { item: position })}
            title=${t("import_remove", { item: position })}
            ?disabled=${this._busy}
            @click=${() => this._remove(entry.key)}
          >
            ${icon(ICONS.close)}
          </button>
        </div>
        ${this._renderFields(entry)} ${this._renderChoice(entry, candidates)}
      </li>
    `;
  }

  /** Which hint fits: read from the text, a photo, or a text without shop and date (F-154). */
  _originHint() {
    if (this._originRead) return "origin_all_hint_read";
    return this.result?.kind === "photo" ? "origin_all_hint_empty" : "origin_all_hint_none";
  }

  /** Type, source and date for every wine; the price is each wine's own (B.8.10). */
  _renderOriginAll() {
    const t = this.t;
    if (!this._origin) return nothing;
    return html`<section class="origin-all" aria-labelledby="origin-all-title">
      <h3 class="section-title" id="origin-all-title">${t("origin_all")}</h3>
      ${renderOriginFields(this, {
        id: "import-origin",
        form: this._origin,
        errors: this._originErrors,
        disabled: this._busy,
        fields: { price: false, note: false },
        dayLabel: t("origin_all_date"),
        timeZone: this.store?.timeZone,
        onChange: (field, value) => {
          this._origin = updateOrigin(this._origin, field, value);
          const { [field]: _removed, ...rest } = this._originErrors;
          this._originErrors = rest;
        },
      })}
      <span class="hint"
        >${t(this._originHint())}</span
      >
    </section>`;
  }

  render() {
    const t = this.t;
    const entries = this._entries ?? [];
    const whole = this._problems.get(null)?.entry;
    const count = entries.length;
    return this.renderFrame(
      t("import_title"),
      html`
        <div class="stack">
          <p class="secondary">
            ${this.result?.entity ? t("import_source", { entity: this.result.entity }) : nothing}
            ${t("import_intro")}
          </p>
          ${this.result?.skipped > 0
            ? html`<p class="notice skipped">
                ${t.count("import_skipped", this.result.skipped)}
              </p>`
            : nothing}
          ${count ? this._renderOriginAll() : nothing}
          ${count
            ? html`<ol class="items">
                ${repeat(
                  entries,
                  (entry) => entry.key,
                  (entry, index) => this._renderEntry(entry, index),
                )}
              </ol>`
            : html`<p class="empty">${t("import_empty")}</p>`}
          ${whole ? html`<p class="notice error">${t(whole.key, whole.params)}</p>` : nothing}
          ${this.renderStatus()}
          <div class="actions sticky">
            <button type="button" class="btn" ?disabled=${this._busy} @click=${this.close}>
              ${t("cancel")}
            </button>
            <button
              type="button"
              class="btn primary import"
              ?disabled=${!this.canWrite || count === 0}
              @click=${this._import}
            >
              ${count ? t.count("import_submit", count) : t("import_submit_none")}
            </button>
          </div>
        </div>
      `,
    );
  }
}

define("wine-inventory-import-dialog", WineInventoryImportDialog);

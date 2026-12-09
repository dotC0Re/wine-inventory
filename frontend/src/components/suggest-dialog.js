// What shall we open? (spec B.8.14, V-27): three wines from the stock by local
// rules, no AI. The server picks them (`suggest`); the sheet shows the open
// bottles first, then the suggestions with status, serving hint and reasons.
// Chips narrow by wine type and tags; "Show others" asks again without the
// wines already shown. Nothing is booked here: a tap opens the wine sheet
// (*Take one*, *Open*, *Details*, B.8.14).
//
// Inputs: the common ones and `hass` (the temperature unit of the serving
// hint). Output: `wi-open` {type: "take", wineId}. `_request` counts the
// requests, so an answer that arrives after a newer request is ignored.

import { css, html, nothing } from "lit";
import { define } from "../define.js";
import { toInventoryError } from "../errors.js";
import { WINE_TYPES } from "../logic.js";
import { daysLabel, daysOpen } from "../opened.js";
import { servingText, temperatureUnitOf } from "../serving.js";
import {
  openResults,
  reasonsLine,
  suggestPayload,
  suggestionResults,
  toggleChosenTag,
  typesInStock,
} from "../suggest.js";
import { tagKey, usedTags } from "../tags.js";
import { describeWine } from "../text.js";
import { DialogContent } from "./base.js";

class WineInventorySuggestDialog extends DialogContent {
  static properties = {
    hass: { attribute: false },
    /** One wine type or null. */
    _wineType: { state: true },
    _tags: { state: true },
    /** Wine IDs already shown, sent as `exclude` by "Show others". */
    _shown: { state: true },
    /** The last answer `{open, suggestions}`, or null while loading. */
    _answer: { state: true },
    _loading: { state: true },
  };

  static styles = [
    ...DialogContent.styles,
    css`
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .chip {
        min-height: 44px;
        padding: 0 14px;
        border: 1px solid var(--wi-divider);
        border-radius: 22px;
        background: var(--wi-card);
        color: inherit;
        font: inherit;
        font-weight: 500;
        cursor: pointer;
      }

      .chip[aria-pressed="true"] {
        border-color: var(--wi-primary);
        box-shadow: inset 0 0 0 1px var(--wi-primary);
        background: color-mix(in srgb, var(--wi-primary) 12%, var(--wi-card));
      }

      .suggestions {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .suggestion {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 6px;
        width: 100%;
        min-height: 44px;
        padding: 10px 12px;
        border: 1px solid var(--wi-divider);
        border-radius: 8px;
        background: var(--wi-card);
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
        overflow-wrap: anywhere;
      }

      .suggestion:hover {
        border-color: color-mix(in srgb, var(--wi-primary) 50%, var(--wi-divider));
      }

      /* Aligned with the text next to the bottle symbol. */
      .suggestion .reasons,
      .suggestion .serving-hint {
        padding-inline-start: 44px;
      }

      .still-open {
        margin: 0;
        padding: 0;
        list-style: none;
      }
    `,
  ];

  constructor() {
    super();
    this._wineType = null;
    this._tags = [];
    this._shown = [];
    this._answer = null;
    this._loading = false;
    this._request = 0;
  }

  connectedCallback() {
    super.connectedCallback();
    this._ask();
  }

  disconnectedCallback() {
    this._request += 1;
    super.disconnectedCallback();
  }

  /** Asks the server; `exclude` is empty for a fresh list, the shown ones for "Show others". */
  async _ask({ exclude = [] } = {}) {
    this._request += 1;
    const request = this._request;
    this._loading = true;
    this._error = null;
    try {
      const answer = await this.store.suggest(
        suggestPayload({ wineType: this._wineType, tags: this._tags, exclude }),
      );
      if (request !== this._request || !this.isConnected) return;
      this._answer = {
        open: Array.isArray(answer?.open) ? answer.open : [],
        suggestions: Array.isArray(answer?.suggestions) ? answer.suggestions : [],
        excluded: exclude.length > 0,
      };
      this._shown = [...exclude, ...this._answer.suggestions.map((item) => item.wine_id)];
    } catch (raw) {
      if (request !== this._request || !this.isConnected) return;
      this._error = toInventoryError(raw);
    } finally {
      if (request === this._request) this._loading = false;
    }
  }

  _chooseType(type) {
    this._wineType = this._wineType === type ? null : type;
    this._ask();
  }

  _chooseTag(tag) {
    this._tags = toggleChosenTag(this._tags, tag);
    this._ask();
  }

  _openWine(wineId) {
    this.dispatchEvent(
      new CustomEvent("wi-open", {
        bubbles: true,
        composed: true,
        detail: { type: "take", wineId },
      }),
    );
  }

  // -------------------------------------------------------------------------
  // Rendering

  _renderChips() {
    const t = this.t;
    const wines = this.data?.wines ?? [];
    const types = typesInStock(wines, WINE_TYPES);
    const tags = usedTags(wines, t.lang === "de" ? "de-DE" : "en-GB");
    if (types.length < 2 && !tags.length) return nothing;
    const chosenTags = new Set(this._tags.map(tagKey));
    return html`
      <div class="chips" role="group" aria-label=${t("suggest_narrow")}>
        ${types.length > 1
          ? types.map(
              (type) => html`<button
                type="button"
                class="chip type"
                aria-pressed=${this._wineType === type ? "true" : "false"}
                @click=${() => this._chooseType(type)}
              >
                ${t(`type_${type}`)}
              </button>`,
            )
          : nothing}
        ${tags.map(
          ({ tag }) => html`<button
            type="button"
            class="chip tag"
            aria-pressed=${chosenTags.has(tagKey(tag)) ? "true" : "false"}
            @click=${() => this._chooseTag(tag)}
          >
            ${tag}
          </button>`,
        )}
      </div>
    `;
  }

  _renderOpen(open) {
    const t = this.t;
    if (!open.length) return nothing;
    const zone = this.store?.timeZone;
    return html`
      <ul class="still-open">
        ${open.map(
          ({ wine, opened_at: openedAt }) => html`<li class="notice open-first">
            ${t("suggest_still_open", {
              wine: wine.name,
              days: daysLabel(t, daysOpen(openedAt, zone)),
            })}
          </li>`,
        )}
      </ul>
    `;
  }

  _renderSuggestion({ wine, reasons }) {
    const t = this.t;
    const year = this.data?.as_of_year;
    const serving = servingText(t, wine, year, temperatureUnitOf(this.hass));
    const place = wine.location ? ` · ${wine.location}` : "";
    return html`<li>
      <button
        type="button"
        class="suggestion"
        data-id=${wine.id}
        @click=${() => this._openWine(wine.id)}
      >
        ${this.renderWineLine(wine, {
          meta: `${describeWine(t, wine)}${place} · ${t.count("bottles", wine.quantity)}`,
        })}
        <span class="reasons">${reasonsLine(t, reasons)}</span>
        ${serving ? html`<span class="hint serving-hint">${serving}</span>` : nothing}
      </button>
    </li>`;
  }

  _renderBody() {
    const t = this.t;
    if (!this._answer) {
      return this._loading
        ? html`<div class="progress" role="status">
            <span class="spinner" aria-hidden="true"></span>
            <p>${t("suggest_loading")}</p>
          </div>`
        : nothing;
    }
    const wines = this.data?.wines;
    const open = openResults(this._answer.open, wines);
    const results = suggestionResults(this._answer.suggestions, wines);
    let empty = nothing;
    if (!results.length) {
      empty = html`<p class="none">
        ${t(this._answer.excluded ? "suggest_all_shown" : "suggest_none")}
      </p>`;
    }
    return html`
      ${this._renderOpen(open)}
      ${results.length
        ? html`<ul class="suggestions">
              ${results.map((item) => this._renderSuggestion(item))}
            </ul>
            <p class="hint">${t("suggest_open_hint")}</p>`
        : empty}
    `;
  }

  render() {
    const t = this.t;
    const more = Boolean(this._answer?.suggestions.length);
    const again = !more && this._answer?.excluded;
    const body = html`
      <div class="stack" aria-busy=${this._loading ? "true" : "false"}>
        ${this._renderChips()} ${this._renderBody()} ${this.renderStatus()}
        <div class="actions sticky">
          ${more || again
            ? html`<button
                type="button"
                class="btn others"
                ?disabled=${this._loading || !this.connected}
                @click=${() => this._ask(again ? {} : { exclude: this._shown })}
              >
                ${t(again ? "suggest_start_again" : "suggest_others")}
              </button>`
            : nothing}
          <button type="button" class="btn primary" data-autofocus @click=${this.close}>
            ${t("close")}
          </button>
        </div>
      </div>
    `;
    return this.renderFrame(t("suggest_title"), body);
  }
}

define("wine-inventory-suggest-dialog", WineInventorySuggestDialog);

// Wine type, storage place and sort order of the main view (spec B.6, "Visual
// design", B.8.5). A choice applies at once; the sheet only reports it with
// `wi-filter`.
//
// Inputs: the current choices (`wineType`, `location`, `tags`, `sort`), the
// lists they are chosen from (`locations`, `tagList`) and the usual dialog
// properties. Output: `wi-filter` with the complete new choice as `detail`
// ({wineType, location, tags, sort}), not only the part that changed. The panel
// owns the filter state and passes it back in, so this sheet is stateless
// between openings; it also assigns the new values to itself so that the radio
// buttons answer at once, before the panel has rendered. There is no Apply
// button: *Done* only closes.

import { css, html, nothing } from "lit";
import { define } from "../define.js";
import { NO_LOCATION, WINE_TYPES } from "../logic.js";
import { bottle, lookStyles } from "../look.js";
import { DEFAULT_SORT, SORT_ORDERS, sheetChanged } from "../main-view.js";
import { baseStyles, formStyles } from "../styles.js";
import { matchesTags, toggleTag } from "../tags.js";
import { DialogContent } from "./base.js";

/** The filter state key each group of choices sets. */
const KEYS = { type: "wineType", location: "location", sort: "sort" };

class WineInventoryFilterSheet extends DialogContent {
  static properties = {
    wineType: { type: String },
    /** A place, NO_LOCATION or "" for all places. */
    location: { type: String },
    /** The places in use; the place choice is hidden without any. */
    locations: { attribute: false },
    /** The chosen tags; a wine needs all of them (B.8.12). */
    tags: { attribute: false },
    /** The tags in use, [{tag, count}]; the tag choice is hidden without any. */
    tagList: { attribute: false },
    sort: { type: String },
  };

  static styles = [
    baseStyles,
    formStyles,
    lookStyles,
    css`
      .options {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
        gap: 4px 12px;
      }

      .option {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 44px;
        padding: 2px 8px 2px 4px;
        border-radius: 8px;
        font-size: 1rem;
        color: var(--wi-text);
        cursor: pointer;
      }

      .option:has(input:checked) {
        background: color-mix(in srgb, var(--wi-primary) 12%, transparent);
        font-weight: 500;
      }

      .option input {
        flex: none;
        width: 20px;
        min-height: 20px;
        height: 20px;
        margin: 0;
        accent-color: var(--wi-primary);
      }

      .tag-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .tag-chips .chip {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 44px;
        padding: 0 8px 0 14px;
        border: 1px solid var(--wi-divider);
        border-radius: 22px;
        background: var(--wi-card);
        font-weight: 500;
      }

      .tag-chips .chip[aria-pressed="true"] {
        border-color: var(--wi-primary);
        box-shadow: inset 0 0 0 1px var(--wi-primary);
        background: color-mix(in srgb, var(--wi-primary) 12%, var(--wi-card));
      }

      .tag-chips .chip-count {
        min-width: 24px;
        padding: 0 7px;
        border-radius: 11px;
        background: color-mix(in srgb, var(--wi-text-2) 16%, transparent);
        color: var(--wi-text-2);
        font-size: 0.8125rem;
        line-height: 22px;
        text-align: center;
        font-variant-numeric: tabular-nums;
      }

      .tag-chips .chip[aria-pressed="true"] .chip-count {
        background: var(--wi-primary);
        color: var(--wi-on-primary);
      }

      .option .all {
        width: 32px;
        height: 32px;
        flex: none;
      }
    `,
  ];

  constructor() {
    super();
    this.wineType = "";
    this.location = "";
    this.locations = [];
    this.tags = [];
    this.tagList = [];
    this.sort = DEFAULT_SORT;
  }

  /** Applies one change on top of the current choice and reports the whole choice. */
  _emit(change) {
    const detail = {
      wineType: this.wineType,
      location: this.location,
      tags: this.tags,
      sort: this.sort,
      ...change,
    };
    this.wineType = detail.wineType;
    this.location = detail.location;
    this.tags = detail.tags;
    this.sort = detail.sort;
    this.dispatchEvent(new CustomEvent("wi-filter", { detail, bubbles: true, composed: true }));
  }

  // One radio of a group (`name` is "type", "location" or "sort"). The checked
  // type radio takes the initial focus, so the sheet opens on a useful control.
  _option(name, value, checked, label, symbol) {
    return html`<label class="option">
      <input
        type="radio"
        name=${name}
        .value=${value}
        .checked=${checked}
        ?data-autofocus=${checked && name === "type"}
        @change=${() => this._emit({ [KEYS[name]]: value })}
      />
      ${symbol}<span>${label}</span>
    </label>`;
  }

  _renderLocations() {
    const t = this.t;
    return html`<fieldset>
      <legend>${t("field_location")}</legend>
      <div class="options">
        ${this._option("location", "", this.location === "", t("location_all"))}
        ${this.locations.map((place) =>
          this._option("location", place, this.location === place, place),
        )}
        ${this._option("location", NO_LOCATION, this.location === NO_LOCATION, t("location_none"))}
      </div>
    </fieldset>`;
  }

  /** The tags in use as toggles; several narrow the list to wines with all of them. */
  _renderTags() {
    const t = this.t;
    const chosen = this.tags;
    const wines = this.data?.wines ?? [];
    const count = chosen.length ? wines.filter((wine) => matchesTags(wine, chosen)).length : 0;
    const quoted = chosen.map((tag) => t("tag_quoted", { tag })).join(` ${t("filter_tags_and")} `);
    return html`<fieldset class="tag-filter">
      <legend>${t("filter_tags")}</legend>
      <div class="tag-chips">
        ${this.tagList.map(
          ({ tag, count: wineCount }) => html`<button
            type="button"
            class="chip"
            data-tag=${tag}
            aria-pressed=${chosen.includes(tag) ? "true" : "false"}
            @click=${() => this._emit({ tags: toggleTag(chosen, tag) })}
          >
            <span>${tag}</span><span class="chip-count">${wineCount}</span>
          </button>`,
        )}
      </div>
      <p class="hint" aria-live="polite">
        ${chosen.length
          ? t.count("filter_tags_result", count, { tags: quoted })
          : t("filter_tags_none")}
      </p>
    </fieldset>`;
  }

  render() {
    const t = this.t;
    return this.renderFrame(
      t("filter_sheet"),
      html`<div class="stack">
        <fieldset>
          <legend>${t("type_filter")}</legend>
          <div class="options">
            ${this._option(
              "type",
              "",
              this.wineType === "",
              t("type_all"),
              html`<span class="all" aria-hidden="true"></span>`,
            )}
            ${WINE_TYPES.map((type) =>
              this._option(
                "type",
                type,
                this.wineType === type,
                t(`type_${type}`),
                bottle(type, "small"),
              ),
            )}
          </div>
        </fieldset>
        ${this.locations.length ? this._renderLocations() : nothing}
        ${this.tagList.length ? this._renderTags() : nothing}
        <fieldset>
          <legend>${t("sort")}</legend>
          <div class="options">
            ${SORT_ORDERS.map((order) =>
              this._option("sort", order, this.sort === order, t(`sort_${order}`)),
            )}
          </div>
        </fieldset>
        <div class="actions">
          <button
            type="button"
            class="btn start reset"
            ?disabled=${!sheetChanged({
              wineType: this.wineType,
              location: this.location,
              tags: this.tags,
              sort: this.sort,
            })}
            @click=${() =>
              this._emit({ wineType: "", location: "", tags: [], sort: DEFAULT_SORT })}
          >
            ${t("filter_reset")}
          </button>
          <button type="button" class="btn primary done" @click=${() => this.close()}>
            ${t("filter_done")}
          </button>
        </div>
      </div>`,
    );
  }
}

define("wine-inventory-filter-sheet", WineInventoryFilterSheet);

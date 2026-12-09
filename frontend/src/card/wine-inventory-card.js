// Dashboard card `custom:wine-inventory-card` (spec B.8.4): the totals of the
// panel header and the wines to drink soon. Read-only; a tap opens the panel.
//
// Config: `title`, `max_items` (0 to 10; 0 hides the list) and `show_climate`
// (all optional, checked by `normalizeConfig`). Home Assistant sets `hass` on
// every state change, so `set hass` only reacts to the language, a new
// connection and the climate entities. Loading, the subscription, the retry and
// the midnight timer live in `CardFeed`; this element only renders its result
// and holds the optional climate setup next to it (B.8.13).
//
// The card does not use the panel's text table or styles: it carries its own
// small texts (`card-logic.js`) and takes its colours from the theme, so the
// card bundle stays small and works in the dashboard without the panel.

import { css, html, LitElement, nothing } from "lit";
import { sendCommand } from "../connection.js";
import { define } from "../define.js";
import { localeFor } from "../format.js";
import { bottle, ICONS, icon, lookStyles, statusLabel } from "../look.js";
import { CardFeed } from "./card-feed.js";
import {
  cardLanguage,
  cardSize,
  cardTranslator,
  climateEntityIds,
  climateLine,
  dueWines,
  MAX_ITEMS_LIMIT,
  normalizeConfig,
  PANEL_PATH,
  valueText,
} from "./card-logic.js";

const CARD_TYPE = "wine-inventory-card";

function pageTranslator() {
  return cardTranslator(cardLanguage(document.documentElement.lang));
}

class WineInventoryCard extends LitElement {
  static properties = {
    _config: { state: true },
    _lang: { state: true },
    _data: { state: true },
    _error: { state: true },
    _climate: { state: true },
    _climateStates: { state: true },
  };

  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        {
          name: "max_items",
          selector: { number: { min: 0, max: MAX_ITEMS_LIMIT, step: 1, mode: "box" } },
        },
        { name: "show_climate", selector: { boolean: {} } },
      ],
      computeLabel: (schema) => pageTranslator()(`option_${schema.name}`),
    };
  }

  static getStubConfig() {
    return {};
  }

  constructor() {
    super();
    this._config = normalizeConfig({});
    this._lang = "en";
    this._data = null;
    this._error = null;
    this._climate = null;
    this._climateStates = {};
    this._hass = null;
    // The climate setup is read with its own `climate` command and only the
    // entity states come from `hass`. `_climateStale` (set where it is used,
    // not here) asks the next data to read the setup again.
    this._feed = new CardFeed({
      getTimeZone: () => this._hass?.config?.time_zone || undefined,
      onData: (data) => {
        this._data = data;
        this._error = null;
        // Read on the first data, after an error, and when asked to read again
        // (a reconnect, the page visible again): the setup may have changed.
        if (!this._climate || this._climateStale) this._loadClimate();
      },
      onReady: () => {
        // After a reconnect the setup may have changed, e.g. a restart of Home Assistant.
        this._climateStale = true;
      },
      onError: (key) => {
        this._error = key;
        if (key === "not_loaded") this._data = null;
      },
    });
    this._onVisibility = () => {
      // A new year changes the status without a new revision.
      if (document.visibilityState === "visible") {
        this._climateStale = true;
        this._feed.reload();
      }
    };
  }

  setConfig(config) {
    this._config = normalizeConfig(config);
  }

  getCardSize() {
    return cardSize(this._config);
  }

  set hass(hass) {
    this._hass = hass;
    // Home Assistant sets hass on every state change; only the language and
    // the connection matter here.
    this._lang = cardLanguage(hass?.locale?.language ?? hass?.language);
    this._updateClimateStates();
    if (this.isConnected && (hass?.connection ?? null) !== this._feed.connection) {
      this._start();
    }
  }

  /** Only a change of one of the climate entities renders again (by reference). */
  _updateClimateStates() {
    const next = {};
    let changed = false;
    for (const id of climateEntityIds(this._climate)) {
      next[id] = this._hass?.states?.[id];
      if (next[id] !== this._climateStates[id]) changed = true;
    }
    if (changed || Object.keys(next).length !== Object.keys(this._climateStates).length) {
      this._climateStates = next;
    }
  }

  async _loadClimate() {
    const connection = this._feed.connection;
    if (!connection || this._climateLoading) return;
    this._climateLoading = true;
    this._climateStale = false;
    try {
      const climate = await sendCommand(connection, "climate");
      if (connection === this._feed.connection) {
        this._climate = climate;
        this._updateClimateStates();
      }
    } catch {
      // The line is left out; the card works without it. The next data reads again.
      this._climateStale = true;
    } finally {
      this._climateLoading = false;
    }
  }

  get hass() {
    return this._hass;
  }

  connectedCallback() {
    super.connectedCallback();
    if (this._hass) this._start();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._stop();
  }

  // -------------------------------------------------------------------------
  // Data

  _start() {
    this._climate = null;
    this._climateStale = false;
    this._climateStates = {};
    this._feed.start(this._hass?.connection);
    document.removeEventListener("visibilitychange", this._onVisibility);
    if (this._feed.connection) document.addEventListener("visibilitychange", this._onVisibility);
  }

  _stop() {
    this._feed.stop();
    document.removeEventListener("visibilitychange", this._onVisibility);
  }

  // -------------------------------------------------------------------------
  // View

  /**
   * Opens the panel the way Home Assistant's own links do: push the path and
   * announce `location-changed`, which the router listens for. The whole card
   * acts as one link (`role="link"`, Enter and Space), see `render`.
   */
  _open() {
    history.pushState(null, "", PANEL_PATH);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  }

  _onKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this._open();
    }
  }

  render() {
    const t = cardTranslator(this._lang);
    return html`
      <ha-card
        role="link"
        tabindex="0"
        aria-label=${t("open_panel")}
        @click=${this._open}
        @keydown=${this._onKeyDown}
      >
        <div class="header">
          <span class="header-icon">${icon(ICONS.glass)}</span>
          <span class="title">${this._config.title ?? t("title")}</span>
        </div>
        ${this._renderBody(t)}
      </ha-card>
    `;
  }

  // After the first data, a later load error shows its message below the old
  // data instead of replacing it: the figures are still usable, only stale.
  _renderBody(t) {
    if (this._error === "not_loaded") return html`<p class="message">${t("not_loaded")}</p>`;
    if (!this._data) {
      return html`<p class="message">${t(this._error ?? "loading")}</p>`;
    }
    const summary = this._data.summary;
    const { value, unvalued } = valueText(summary, t);
    return html`
      <div class="summary">
        <div class="tile">
          <span class="number">${summary.bottles}</span>
          <span class="term">${t("bottles")}</span>
        </div>
        <div class="tile ${summary.priority_bottles > 0 ? "attention" : ""}">
          <span class="number">${summary.priority_bottles}</span>
          <span class="term">${t("priority")}</span>
        </div>
        <div class="tile value">
          <span class="number">${value}</span>
          <span class="term">${t("value")}</span>
          ${unvalued ? html`<span class="unvalued">${unvalued}</span>` : nothing}
        </div>
      </div>
      ${this._renderClimate(t)} ${this._renderDue(t)}
      ${this._error ? html`<p class="message">${t(this._error)}</p>` : nothing}
    `;
  }

  _renderClimate(t) {
    if (!this._config.show_climate) return nothing;
    const zone = this._hass?.config?.time_zone;
    const line = climateLine(
      this._climate,
      this._climateStates,
      t,
      typeof zone === "string" && zone ? zone : undefined,
    );
    if (!line) return nothing;
    return html`<p class="climate ${line.problem ? "problem" : ""}">${line.text}</p>`;
  }

  _renderDue(t) {
    if (this._config.max_items === 0) return nothing;
    // "Nothing needs drinking soon." is the empty case, not an error (F-24).
    const wines = dueWines(this._data.wines, this._config.max_items, localeFor(t.lang));
    if (wines.length === 0) return html`<p class="message">${t("nothing_due")}</p>`;
    return html`
      <ul>
        ${wines.map(
          (wine) => html`
            <li>
              ${bottle(wine.wine_type, "small")}
              <div class="wine">
                <span class="name">${wine.name}</span>
                <span class="details">
                  <span class="vintage">${wine.vintage ?? t("no_vintage")}</span>
                  ${statusLabel(wine.status, t(`status_${wine.status}`))}
                </span>
              </div>
              <span class="quantity">${t("quantity", { count: wine.quantity })}</span>
            </li>
          `,
        )}
      </ul>
    `;
  }

  static styles = [
    lookStyles,
    css`
      :host {
        display: block;
        /* The card has no baseStyles of the panel; these are the theme values
           that lookStyles and the rules below read. */
        --wi-text: var(--primary-text-color, #212121);
        --wi-text-2: var(--secondary-text-color, #5f5f5f);
        --wi-primary: var(--primary-color, #03a9f4);
        --wi-divider: var(--divider-color, rgba(0, 0, 0, 0.12));
        --wi-error: var(--error-color, #db4437);
        --wi-warning: var(--warning-color, #ffa600);
        --wi-success: var(--success-color, #43a047);
      }

      ha-card {
        display: block;
        height: 100%;
        padding: 16px;
        cursor: pointer;
        box-sizing: border-box;
        color: var(--wi-text);
        container-type: inline-size;
      }

      ha-card:focus-visible {
        outline: 2px solid var(--wi-primary);
        outline-offset: 2px;
      }

      .header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 12px;
      }

      .header-icon {
        display: inline-flex;
        color: var(--wi-type-red);
      }

      .title {
        min-width: 0;
        font-size: var(--ha-card-header-font-size, 1.25rem);
        line-height: 1.3;
        overflow-wrap: anywhere;
      }

      .summary {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }

      .tile {
        display: flex;
        flex-direction: column;
        min-width: 0;
        padding: 8px 10px;
        border-radius: 12px;
        background: color-mix(in srgb, var(--wi-text) 5%, transparent);
      }

      .tile.attention {
        background: color-mix(in srgb, var(--wi-warning) 16%, transparent);
      }

      .number {
        font-size: 1.25rem;
        font-weight: 500;
        line-height: 1.3;
        font-variant-numeric: tabular-nums;
        overflow-wrap: anywhere;
      }

      .tile.value .number {
        font-size: 1rem;
        line-height: 1.6;
      }

      .tile.attention .number {
        color: color-mix(in srgb, var(--wi-warning) 70%, var(--wi-text));
      }

      .term,
      .unvalued,
      .vintage,
      .message {
        color: var(--wi-text-2);
        font-size: 0.875rem;
      }

      .unvalued {
        font-size: 0.75rem;
      }

      ul {
        list-style: none;
        margin: 12px 0 0;
        padding: 0;
      }

      li {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 0;
        border-top: 1px solid var(--wi-divider);
      }

      li:last-child {
        padding-bottom: 0;
      }

      .wine {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }

      .name {
        font-weight: 500;
        overflow-wrap: anywhere;
      }

      .details {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
        min-width: 0;
      }

      .quantity {
        flex: none;
        font-variant-numeric: tabular-nums;
      }

      .message {
        margin: 12px 0 0;
      }

      .climate {
        margin: 12px 0 0;
        font-size: 0.875rem;
        font-variant-numeric: tabular-nums;
        color: var(--wi-text-2);
        overflow-wrap: anywhere;
      }

      .climate.problem {
        color: color-mix(in srgb, var(--wi-warning) 70%, var(--wi-text));
        font-weight: 500;
      }

      .header + .message {
        margin-top: 0;
      }

      /* Narrow sections: the value gets a row of its own; in the narrowest
         the rows leave out the bottle symbol, which the panel still shows. */
      @container (max-width: 279px) {
        .summary {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .tile.value {
          grid-column: 1 / -1;
        }

        /* The status is the one word that carries the meaning; wrap it
           rather than cut it. */
        .wi-status {
          white-space: normal;
        }
      }

      @container (max-width: 199px) {
        li > .wi-bottle {
          display: none;
        }

        li {
          gap: 8px;
        }
      }
    `,
  ];
}

define(CARD_TYPE, WineInventoryCard);

window.customCards = window.customCards ?? [];
if (!window.customCards.some((card) => card.type === CARD_TYPE)) {
  window.customCards.push({
    type: CARD_TYPE,
    name: "Wine Inventory",
    description: "Bottles, priority, value and the wines to drink soon.",
    preview: true,
    documentationURL: "https://github.com/dotC0Re/wine-inventory",
  });
}

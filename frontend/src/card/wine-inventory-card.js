// Dashboard card `custom:wine-inventory-card` (spec B.8.4): the totals of the
// panel header and the wines to drink soon. Read-only; a tap opens the panel.

import { css, html, LitElement, nothing } from "lit";
import { define } from "../define.js";
import { localeFor } from "../format.js";
import {
  cardLanguage,
  cardSize,
  cardTranslator,
  dueWines,
  loadErrorKey,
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
  };

  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        {
          name: "max_items",
          selector: { number: { min: 0, max: MAX_ITEMS_LIMIT, step: 1, mode: "box" } },
        },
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
    this._hass = null;
    this._connection = null;
    this._session = 0;
    this._loads = 0;
    this._unsubscribe = null;
    this._onReady = null;
    this._onVisibility = () => {
      // A new year changes the status without a new revision.
      if (document.visibilityState === "visible") this._load(this._session);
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
    if (this.isConnected && hass?.connection !== this._connection) this._start();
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
    this._stop();
    const connection = this._hass?.connection;
    if (!connection) return;
    this._connection = connection;
    const session = ++this._session;
    this._load(session);
    connection
      .subscribeMessage(() => this._load(session), { type: "wine_inventory/subscribe" })
      .then((unsubscribe) => {
        if (session === this._session) this._unsubscribe = unsubscribe;
        else this._release(unsubscribe);
      })
      .catch(() => {
        // The list request reports the reason.
      });
    // After a lost connection the library subscribes again, but changes made
    // meanwhile send no event.
    this._onReady = () => this._load(session);
    connection.addEventListener("ready", this._onReady);
    document.addEventListener("visibilitychange", this._onVisibility);
  }

  _stop() {
    this._session += 1;
    if (this._unsubscribe) this._release(this._unsubscribe);
    this._unsubscribe = null;
    if (this._connection && this._onReady) {
      this._connection.removeEventListener("ready", this._onReady);
    }
    this._onReady = null;
    this._connection = null;
    document.removeEventListener("visibilitychange", this._onVisibility);
  }

  _release(unsubscribe) {
    Promise.resolve()
      .then(unsubscribe)
      .catch(() => {
        // The connection is gone, and the subscription with it.
      });
  }

  async _load(session) {
    if (session !== this._session || !this._connection) return;
    const load = ++this._loads;
    try {
      const data = await this._connection.sendMessagePromise({ type: "wine_inventory/list" });
      if (session !== this._session || load !== this._loads) return;
      this._data = data;
      this._error = null;
    } catch (error) {
      if (session !== this._session || load !== this._loads) return;
      this._error = loadErrorKey(error);
      if (this._error === "not_loaded") this._data = null;
    }
  }

  // -------------------------------------------------------------------------
  // View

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
        <div class="title">${this._config.title ?? t("title")}</div>
        ${this._renderBody(t)}
      </ha-card>
    `;
  }

  _renderBody(t) {
    if (this._error === "not_loaded") return html`<p class="message">${t("not_loaded")}</p>`;
    if (!this._data) {
      return html`<p class="message">${t(this._error ?? "loading")}</p>`;
    }
    const summary = this._data.summary;
    const { value, unvalued } = valueText(summary, t);
    return html`
      <div class="summary">
        <div>
          <span class="number">${summary.bottles}</span>
          <span class="term">${t("bottles")}</span>
        </div>
        <div>
          <span class="number">${summary.priority_bottles}</span>
          <span class="term">${t("priority")}</span>
        </div>
        <div>
          <span class="number">${value}</span>
          <span class="term">${t("value")}</span>
          ${unvalued ? html`<span class="unvalued">${unvalued}</span>` : nothing}
        </div>
      </div>
      ${this._renderDue(t)}
      ${this._error ? html`<p class="message">${t(this._error)}</p>` : nothing}
    `;
  }

  _renderDue(t) {
    if (this._config.max_items === 0) return nothing;
    const wines = dueWines(this._data.wines, this._config.max_items, localeFor(t.lang));
    if (wines.length === 0) return html`<p class="message">${t("nothing_due")}</p>`;
    return html`
      <ul>
        ${wines.map(
          (wine) => html`
            <li>
              <div class="wine">
                <span class="name">${wine.name}</span>
                <span class="vintage">${wine.vintage ?? t("no_vintage")}</span>
                <span class="status ${wine.status}">${t(`status_${wine.status}`)}</span>
              </div>
              <span class="quantity">${t("quantity", { count: wine.quantity })}</span>
            </li>
          `,
        )}
      </ul>
    `;
  }

  static styles = css`
    :host {
      display: block;
    }

    ha-card {
      height: 100%;
      padding: 16px;
      cursor: pointer;
      box-sizing: border-box;
      color: var(--primary-text-color);
    }

    ha-card:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }

    .title {
      font-size: var(--ha-card-header-font-size, 1.25rem);
      line-height: 1.3;
      margin-bottom: 12px;
      overflow-wrap: anywhere;
    }

    .summary {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
    }

    .summary > div {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .number {
      font-size: 1.25rem;
      font-weight: 500;
      overflow-wrap: anywhere;
    }

    .term,
    .unvalued,
    .vintage,
    .message {
      color: var(--secondary-text-color);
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
      justify-content: space-between;
      gap: 12px;
      padding: 8px 0;
      border-top: 1px solid var(--divider-color);
    }

    .wine {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      column-gap: 8px;
      min-width: 0;
    }

    .name {
      font-weight: 500;
      overflow-wrap: anywhere;
    }

    .status {
      flex-basis: 100%;
      font-size: 0.875rem;
    }

    .status.past_window {
      color: var(--error-color);
    }

    .status.due_soon {
      color: var(--warning-color);
    }

    .quantity {
      flex: none;
      font-variant-numeric: tabular-nums;
    }

    .message {
      margin: 12px 0 0;
    }

    .title + .message {
      margin-top: 0;
    }
  `;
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

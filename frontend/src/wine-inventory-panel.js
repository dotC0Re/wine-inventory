// Sidebar panel of Wine Inventory. Home Assistant creates the element and sets
// `hass`, `narrow`, `route` and `panel` (spec B.8.1).

import { LitElement, html, nothing, svg } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { repeat } from "lit/directives/repeat.js";
import "./components/add-dialog.js";
import "./components/capture-dialog.js";
import "./components/data-dialog.js";
import "./components/dialog.js";
import "./components/editor-dialog.js";
import "./components/import-dialog.js";
import "./components/pair-dialog.js";
import "./components/quantity-dialog.js";
import { canPair } from "./assist.js";
import { captureModes } from "./capture.js";
import { define } from "./define.js";
import { errorText } from "./errors.js";
import { formatEurosRounded, localeFor } from "./format.js";
import { languageFor, translator } from "./i18n.js";
import { WINE_TYPES, filterWines, sortWines } from "./logic.js";
import { panelStyles } from "./panel-styles.js";
import { InventoryStore, wineLabel } from "./store.js";
import { baseStyles, formStyles } from "./styles.js";
import { describeStatus, describeWine } from "./text.js";

const SCOPES = ["all", "priority", "ready", "catalog"];
const SORT_ORDERS = ["name", "vintage", "priority"];

const MENU_PATH = "M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z";
// Drawn for this panel: a sheet of text and a camera.
const TEXT_PATH =
  "M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm1 9v2h10v-2zm0 4v2h10v-2zm0-8v2h6V7z";
const CAMERA_PATH =
  "M4 6h3.2l1.8-2h6l1.8 2H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm8 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z";
// A wine glass.
const GLASS_PATH =
  "M6 2h12v6a6 6 0 0 1-5 5.92V20h4v2H7v-2h4v-6.08A6 6 0 0 1 6 8zm2 2v3h8V4z";
const MORE_PATH =
  "M12 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4z";

const icon = (path) =>
  html`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    ${svg`<path fill-rule="evenodd" d=${path}></path>`}
  </svg>`;

/** The parts of `hass` the panel shows; the rest changes many times a second. */
function viewKey(hass, narrow) {
  return JSON.stringify([
    hass?.language,
    hass?.themes?.darkMode,
    hass?.user?.is_admin,
    hass?.dockedSidebar,
    narrow,
  ]);
}

class WineInventoryPanel extends LitElement {
  static properties = {
    narrow: { type: Boolean },
    route: { attribute: false },
    panel: { attribute: false },
    _query: { state: true },
    _scope: { state: true },
    _wineType: { state: true },
    _sort: { state: true },
    _dialog: { state: true },
  };

  static styles = [baseStyles, formStyles, panelStyles];

  constructor() {
    super();
    this.narrow = false;
    this._query = "";
    this._scope = "all";
    this._wineType = "";
    this._sort = "name";
    this._dialog = null;
    this._dialogCount = 0;
    this._opener = null;
    this._hass = undefined;
    this._viewKey = "";
    this._t = translator("en");
    this._store = new InventoryStore(() => this.requestUpdate());

    // A value set before the element was defined would hide the accessor.
    if (Object.hasOwn(this, "hass")) {
      const hass = this.hass;
      delete this.hass;
      this.hass = hass;
    }
  }

  get hass() {
    return this._hass;
  }

  set hass(hass) {
    this._hass = hass;
    this._store.setHass(hass);
    this._updateView();
  }

  _updateView() {
    const key = viewKey(this._hass, this.narrow);
    if (key === this._viewKey) return;
    this._viewKey = key;
    const lang = languageFor(this._hass?.language);
    if (lang !== this._t.lang) this._t = translator(lang);
    // Native form controls follow the theme through this.
    this.style.colorScheme = this._hass?.themes?.darkMode ? "dark" : "light";
    this.requestUpdate();
  }

  connectedCallback() {
    super.connectedCallback();
    this._store.attach();
    // The toast is fixed to the viewport; keep it centred over the panel, not
    // under the sidebar. The panel's width changes whenever the sidebar does.
    this._resizeObserver ??= new ResizeObserver(() => this._trackPanelLeft());
    this._resizeObserver.observe(this);
  }

  _trackPanelLeft() {
    const left = Math.max(0, Math.round(this.getBoundingClientRect().left));
    this.style.setProperty("--wi-panel-left", `${left}px`);
  }

  disconnectedCallback() {
    this._resizeObserver?.disconnect();
    this._store.detach();
    this._dialog = null;
    super.disconnectedCallback();
  }

  willUpdate(changed) {
    if (changed.has("narrow")) this._updateView();
    this.lang = this._t.lang;
  }

  // -------------------------------------------------------------------------
  // Actions

  _openDialog(type, wineId = null, payload = null) {
    if (!this._dialog) this._opener = this.renderRoot.activeElement;
    this._dialogCount += 1;
    this._dialog = { type, wineId, payload, key: this._dialogCount };
  }

  async _closeDialog() {
    this._dialog = null;
    await this.updateComplete;
    if (this._opener?.isConnected) this._opener.focus();
    this._opener = null;
  }

  _toggleSidebar() {
    this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true }));
  }

  async _step(wine, delta) {
    if (!this._store.writable) return;
    const label = wineLabel(wine);
    try {
      await this._store.adjust(wine.id, delta, label);
    } catch (error) {
      this._store.showError(error, label);
    }
  }

  // -------------------------------------------------------------------------
  // Rendering

  _renderAppBar() {
    const t = this._t;
    const showMenu = this.narrow || this._hass?.dockedSidebar === "always_hidden";
    return html`
      <header class="appbar">
        <div class="appbar-row">
          ${showMenu
            ? html`<button
                type="button"
                class="icon-button menu"
                aria-label=${t("open_menu")}
                @click=${this._toggleSidebar}
              >
                ${icon(MENU_PATH)}
              </button>`
            : nothing}
          <h1>${t("title")}</h1>
          ${this._renderCaptureButtons()}
          <button
            type="button"
            class="btn add"
            ?disabled=${!this._store.writable}
            @click=${() => this._openDialog("add")}
          >
            <span aria-hidden="true">+</span> ${t("add")}
          </button>
          <button
            type="button"
            class="icon-button data"
            aria-label=${t("data_menu")}
            title=${t("data_menu")}
            ?disabled=${!this._store.data}
            @click=${() => this._openDialog("data")}
          >
            ${icon(MORE_PATH)}
          </button>
        </div>
      </header>
    `;
  }

  /** "From text" and "Photo" only when an AI entity is set up (B.2, B.8.3). */
  _renderCaptureButtons() {
    const t = this._t;
    const modes = captureModes(this._store.settings);
    const button = (type, path, label) =>
      html`<button
        type="button"
        class="btn capture ${type}"
        aria-label=${label}
        title=${label}
        ?disabled=${!this._store.writable}
        @click=${() => this._openDialog(type)}
      >
        ${icon(path)}<span class="label">${label}</span>
      </button>`;
    return html`
      ${modes.text ? button("text", TEXT_PATH, t("capture_text")) : nothing}
      ${modes.photo ? button("photo", CAMERA_PATH, t("capture_photo")) : nothing}
    `;
  }

  _renderBanners() {
    const t = this._t;
    const store = this._store;
    const banners = [];
    if (!store.connected) {
      banners.push(html`<p class="notice">${t("connection_lost")}</p>`);
    } else if (store.data && store.loadError) {
      banners.push(html`<div class="notice error banner">
        <span>${t("outdated")} ${errorText(t, store.loadError)}</span>
        <button type="button" class="btn" @click=${() => store.retry()}>${t("retry")}</button>
      </div>`);
    } else if (store.data && store.stale) {
      banners.push(html`<p class="notice">${t("reloading")}</p>`);
    }
    return html`<div role="status">${banners}</div>`;
  }

  _renderSummary() {
    const t = this._t;
    const summary = this._store.data.summary;
    const unknown = summary.bottles > 0 && summary.unvalued_bottles >= summary.bottles;
    let value = "–";
    if (unknown) value = t("value_unknown");
    else if (summary.bottles > 0) {
      value = t("value_approx", { amount: formatEurosRounded(summary.value_cents, t.lang) });
    }
    return html`
      <div class="card summary">
        <div class="bottles">
          <span class="term">${t("summary_bottles")}</span>
          <span class="number">${summary.bottles}</span>
        </div>
        <button
          type="button"
          class="priority"
          aria-pressed=${this._scope === "priority" ? "true" : "false"}
          @click=${() => {
            this._scope = this._scope === "priority" ? "all" : "priority";
          }}
        >
          <span class="term">${t("summary_priority")}</span>
          <span class="number">${summary.priority_bottles}</span>
        </button>
        <div class="value">
          <span class="term">${t("summary_value")}</span>
          <span class="number">${value}</span>
          ${summary.unvalued_bottles > 0
            ? html`<span class="unvalued"
                >${t("value_unvalued", { count: summary.unvalued_bottles })}</span
              >`
            : nothing}
        </div>
      </div>
    `;
  }

  /**
   * "What goes with …?" (B.8.4) sits in the main view below the summary, not in
   * the app bar, which on a phone has no room for a fourth action with a label.
   */
  _renderPairButton() {
    const t = this._t;
    if (!canPair(this._store.settings, this._store.data.wines)) return nothing;
    return html`<div class="ai-actions">
      <button
        type="button"
        class="btn pair"
        ?disabled=${!this._store.writable}
        @click=${() => this._openDialog("pair")}
      >
        ${icon(GLASS_PATH)}<span>${t("pair_button")}</span>
      </button>
    </div>`;
  }

  _renderControls() {
    const t = this._t;
    return html`
      <input
        type="search"
        class="search"
        aria-label=${t("search")}
        placeholder=${t("search_placeholder")}
        autocomplete="off"
        enterkeyhint="search"
        .value=${this._query}
        @input=${(event) => (this._query = event.target.value)}
      />
      <div class="chips" role="group" aria-label=${t("filter_label")}>
        ${SCOPES.map(
          (scope) => html`<button
            type="button"
            class="btn chip"
            data-scope=${scope}
            aria-pressed=${this._scope === scope ? "true" : "false"}
            @click=${() => (this._scope = scope)}
          >
            ${t(`filter_${scope}`)}
          </button>`,
        )}
      </div>
      <div class="selects">
        <label>
          ${t("type_filter")}
          <select class="type" @change=${(event) => (this._wineType = event.target.value)}>
            <option value="" ?selected=${this._wineType === ""}>${t("type_all")}</option>
            ${WINE_TYPES.map(
              (type) =>
                html`<option value=${type} ?selected=${this._wineType === type}>
                  ${t(`type_${type}`)}
                </option>`,
            )}
          </select>
        </label>
        <label>
          ${t("sort")}
          <select class="sort" @change=${(event) => (this._sort = event.target.value)}>
            ${SORT_ORDERS.map(
              (order) =>
                html`<option value=${order} ?selected=${this._sort === order}>
                  ${t(`sort_${order}`)}
                </option>`,
            )}
          </select>
        </label>
      </div>
    `;
  }

  _renderRow(wine) {
    const t = this._t;
    const store = this._store;
    const label = wineLabel(wine);
    return html`
      <li class="row ${wine.quantity === 0 ? "out-of-stock" : ""}" data-id=${wine.id}>
        <button type="button" class="info" @click=${() => this._openDialog("edit", wine.id)}>
          <span class="name">${wine.name}</span>
          <span class="meta">${describeWine(t, wine)}</span>
          <span class="status ${wine.status}"
            >${describeStatus(t, wine, store.data.as_of_year)}</span
          >
        </button>
        <div class="stepper">
          <button
            type="button"
            class="btn step minus"
            aria-label=${t("quantity_decrease", { wine: label })}
            ?disabled=${!store.writable || wine.quantity - store.pendingRemovals(wine.id) <= 0}
            @click=${() => this._step(wine, -1)}
          >
            −
          </button>
          <button
            type="button"
            class="btn quantity"
            aria-label=${t("quantity_open", { count: wine.quantity, wine: label })}
            ?disabled=${!store.writable}
            @click=${() => this._openDialog("quantity", wine.id)}
          >
            ${wine.quantity}
          </button>
          <button
            type="button"
            class="btn step plus"
            aria-label=${t("quantity_increase", { wine: label })}
            ?disabled=${!store.writable || wine.quantity >= 1000}
            @click=${() => this._step(wine, 1)}
          >
            +
          </button>
        </div>
      </li>
    `;
  }

  _renderList() {
    const t = this._t;
    const all = this._store.data.wines;
    const wines = sortWines(
      filterWines(all, { query: this._query, scope: this._scope, wineType: this._wineType }),
      this._sort,
      localeFor(t.lang),
    );
    if (wines.length === 0) {
      const unfiltered = this._scope === "all" && !this._query.trim() && !this._wineType;
      let key = "no_matches";
      if (all.length === 0) key = "empty";
      else if (unfiltered) key = "empty_stock";
      return html`<p class="empty secondary">${t(key)}</p>`;
    }
    return html`
      <p class="count secondary" aria-live="polite">${t.count("result_count", wines.length)}</p>
      <ul class="card wines">
        ${repeat(
          wines,
          (wine) => wine.id,
          (wine) => this._renderRow(wine),
        )}
      </ul>
    `;
  }

  _renderNoData() {
    const t = this._t;
    const store = this._store;
    if (store.loadError) {
      return html`<div class="stack empty">
        <p role="alert">${t("load_failed")} ${errorText(t, store.loadError)}</p>
        <div>
          <button
            type="button"
            class="btn retry"
            ?disabled=${!store.connected}
            @click=${() => store.retry()}
          >
            ${t("retry")}
          </button>
        </div>
      </div>`;
    }
    return html`<p class="empty secondary">${t("loading")}</p>`;
  }

  _messageText(message) {
    const t = this._t;
    const params = { ...message.params };
    if (message.error) {
      const text = errorText(t, message.error);
      return params.wine ? t("toast_error", { wine: params.wine, message: text }) : text;
    }
    if (message.bottles !== undefined) params.bottles = t.count("bottles", message.bottles);
    return message.count === undefined
      ? t(message.key, params)
      : t.count(message.key, message.count, params);
  }

  _renderMessage() {
    const t = this._t;
    const store = this._store;
    const message = store.message;
    // The live region stays in the page, so that new messages are announced.
    return html`
      <div class="toast-area" role="status">
        ${message
          ? html`<div
              class="toast ${message.error ? "error" : ""}"
              @pointerenter=${() => store.holdMessage(true)}
              @pointerleave=${() => store.holdMessage(false)}
              @focusin=${() => store.holdMessage(true)}
              @focusout=${() => store.holdMessage(false)}
            >
              <span class="text">${this._messageText(message)}</span>
              ${message.undoRevision === undefined
                ? nothing
                : html`<button
                    type="button"
                    class="btn undo"
                    ?disabled=${!store.writable}
                    @click=${() => store.undo(message)}
                  >
                    ${t("undo")}
                  </button>`}
              <button
                type="button"
                class="icon-button dismiss"
                aria-label=${t("dismiss")}
                @click=${() => store.clearMessage()}
              >
                ×
              </button>
            </div>`
          : nothing}
      </div>
    `;
  }

  _renderDialog() {
    if (!this._dialog || !this._store.data) return nothing;
    const { type, wineId, payload, key } = this._dialog;
    const store = this._store;
    const t = this._t;
    const { data, writable, connected } = store;
    const dialog = {
      add: () => html`<wine-inventory-add-dialog
        .templateWineId=${wineId}
        .store=${store}
        .t=${t}
        .data=${data}
        .writable=${writable}
        .connected=${connected}
      ></wine-inventory-add-dialog>`,
      edit: () => html`<wine-inventory-editor-dialog
        .store=${store}
        .t=${t}
        .data=${data}
        .writable=${writable}
        .connected=${connected}
        .wineId=${wineId}
        .settings=${store.settings}
        .hass=${this._hass}
      ></wine-inventory-editor-dialog>`,
      quantity: () => html`<wine-inventory-quantity-dialog
        .store=${store}
        .t=${t}
        .data=${data}
        .writable=${writable}
        .connected=${connected}
        .wineId=${wineId}
      ></wine-inventory-quantity-dialog>`,
      pair: () => html`<wine-inventory-pair-dialog
        .store=${store}
        .t=${t}
        .data=${data}
        .writable=${writable}
        .connected=${connected}
        .settings=${store.settings}
        .hass=${this._hass}
      ></wine-inventory-pair-dialog>`,
      text: () => this._renderCapture("text"),
      photo: () => this._renderCapture("photo"),
      import: () => html`<wine-inventory-import-dialog
        .store=${store}
        .t=${t}
        .data=${data}
        .writable=${writable}
        .connected=${connected}
        .result=${payload}
      ></wine-inventory-import-dialog>`,
      data: () => html`<wine-inventory-data-dialog
        .store=${store}
        .t=${t}
        .data=${data}
        .writable=${writable}
        .connected=${connected}
        .isAdmin=${Boolean(this._hass?.user?.is_admin)}
      ></wine-inventory-data-dialog>`,
    }[type]();
    return html`<div
      class="dialog-host"
      @wi-close=${this._closeDialog}
      @wi-open=${(event) =>
        this._openDialog(event.detail.type, event.detail.wineId, event.detail.payload)}
    >
      ${keyed(key, dialog)}
    </div>`;
  }

  _renderCapture(kind) {
    const store = this._store;
    return html`<wine-inventory-capture-dialog
      .store=${store}
      .t=${this._t}
      .data=${store.data}
      .writable=${store.writable}
      .connected=${store.connected}
      .kind=${kind}
      .settings=${store.settings}
      .hass=${this._hass}
    ></wine-inventory-capture-dialog>`;
  }

  render() {
    return html`
      ${this._renderAppBar()}
      <main>
        ${this._renderBanners()}
        ${this._store.data
          ? html`${this._renderSummary()} ${this._renderPairButton()} ${this._renderControls()}
            ${this._renderList()}`
          : this._renderNoData()}
      </main>
      ${this._renderMessage()} ${this._renderDialog()}
    `;
  }
}

define("wine-inventory-panel", WineInventoryPanel);

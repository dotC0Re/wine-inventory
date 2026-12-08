// Sidebar panel of Wine Inventory. Home Assistant creates the element and sets
// `hass`, `narrow`, `route` and `panel` (spec B.8.1).

import { LitElement, html, nothing } from "lit";
import { keyed } from "lit/directives/keyed.js";
import "./components/add-dialog.js";
import "./components/app-bar.js";
import "./components/capture-dialog.js";
import "./components/data-dialog.js";
import "./components/dialog.js";
import "./components/editor-dialog.js";
import "./components/filter-sheet.js";
import "./components/history-view.js";
import "./components/import-dialog.js";
import "./components/message-bar.js";
import "./components/open-dialog.js";
import "./components/origin-dialog.js";
import "./components/pair-dialog.js";
import "./components/quantity-dialog.js";
import "./components/reason-dialog.js";
import "./components/review-view.js";
import "./components/stats-view.js";
import "./components/tags-dialog.js";
import "./components/wine-list.js";
import { climateKey, bannerParts, bannerText, liveClimate } from "./climate.js";
import { climateStyles } from "./climate-styles.js";
import { define } from "./define.js";
import { errorText } from "./errors.js";
import { localeFor } from "./format.js";
import { languageFor, translator } from "./i18n.js";
import { usedLocations } from "./logic.js";
import { lookStyles } from "./look.js";
import { DEFAULT_SORT, activeLocation, activeScope } from "./main-view.js";
import { panelStyles } from "./panel-styles.js";
import { ALL_TIME, PERIOD_DEFAULTS, VIEWS, readAddress, writeAddress } from "./period.js";
import { currentYear } from "./history.js";
import { InventoryStore } from "./store.js";
import { baseStyles, formStyles } from "./styles.js";
import { activeTags, usedTags } from "./tags.js";

/** The parts of `hass` the panel shows; the rest changes many times a second. */
function viewKey(hass, narrow, climate) {
  return JSON.stringify([
    hass?.language,
    hass?.themes?.darkMode,
    hass?.user?.is_admin,
    hass?.dockedSidebar,
    narrow,
    // The live values of the cellar climate (B.8.13), without the rest of the states.
    climateKey(hass, climate),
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
    _location: { state: true },
    /** The chosen tags; a wine needs all of them (B.8.12). */
    _tags: { state: true },
    _sort: { state: true },
    _dialog: { state: true },
    /** "stock", "history", "stats" or "review" (B.8.9 revision). */
    _view: { state: true },
    /** The period of History and Review: {history, review} (B.8.9 revision). */
    _periods: { state: true },
    /** "out" (withdrawals) or "in" (additions) in the history (B.8.10); `dir=in` in the address. */
    _direction: { state: true },
    /** The wine the history is filtered to from the editor, {id, label}, or null. */
    _historyWine: { state: true },
  };

  static styles = [baseStyles, formStyles, lookStyles, panelStyles, climateStyles];

  constructor() {
    super();
    this.narrow = false;
    this._query = "";
    this._scope = "all";
    this._wineType = "";
    /** Storage place filter: a place, NO_LOCATION or "" for all (B.8.5). */
    this._location = "";
    this._places = [];
    this._tags = [];
    /** The tags in use, [{tag, count}], most used first. */
    this._tagList = [];
    this._sort = DEFAULT_SORT;
    this._dialog = null;
    this._view = "stock";
    this._periods = { ...PERIOD_DEFAULTS };
    this._direction = "out";
    this._historyWine = null;
    /** Views that stay once shown, so that their state survives a switch (F-58). */
    this._seen = new Set();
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
    const key = viewKey(this._hass, this.narrow, this._store.climate);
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
    this._readAddress();
    this._store.attach();
    // The toast is fixed to the viewport; keep it centred over the panel, not
    // under the sidebar. The panel's width changes whenever the sidebar does.
    this._resizeObserver ??= new ResizeObserver(() => this._trackPanelLeft());
    this._resizeObserver.observe(this);
  }

  /** View and period from the address (`?view=…&period=…`, B.8.9 revision). */
  _readAddress() {
    const { view, period, direction } = readAddress(
      location.search,
      currentYear(this._store.timeZone),
    );
    this._view = view;
    this._direction = direction;
    if (view in PERIOD_DEFAULTS) {
      this._periods = { ...this._periods, [view]: period ?? PERIOD_DEFAULTS[view] };
    }
  }

  /** Puts the shown view and its period into the address (replaced, not pushed). */
  _writeAddress() {
    const url = new URL(location.href);
    url.search = writeAddress(
      url.search,
      this._view,
      this._periods[this._view] ?? null,
      this._direction,
    );
    history.replaceState(history.state, "", url);
  }

  _trackPanelLeft() {
    const left = Math.max(0, Math.round(this.getBoundingClientRect().left));
    this.style.setProperty("--wi-panel-left", `${left}px`);
    // Sticky month headers of the history sit below the app bar.
    const appbar = this.renderRoot.querySelector(".appbar");
    if (appbar) this.style.setProperty("--wi-appbar-height", `${appbar.offsetHeight}px`);
  }

  disconnectedCallback() {
    this._resizeObserver?.disconnect();
    this._store.detach();
    this._dialog = null;
    super.disconnectedCallback();
  }

  willUpdate(changed) {
    if (changed.has("narrow")) this._updateView();
    // A link into the panel (e.g. from the Companion app) may name the view.
    if (changed.has("route") && changed.get("route") !== undefined) this._readAddress();
    this._seen.add(this._view);
    this.lang = this._t.lang;
    // The places in use; a chosen place that no longer exists falls back to all.
    this._places = usedLocations(this._store.data?.wines ?? [], localeFor(this._t.lang));
    if (this._store.data) this._location = activeLocation(this._places, this._location);
    // The tags in use; a chosen tag that no wine has any more is dropped, and
    // the scope "open" goes back to "all" once no bottle is open (B.8.12).
    this._tagList = usedTags(this._store.data?.wines ?? [], localeFor(this._t.lang));
    if (this._store.data) {
      const tags = activeTags(this._tagList, this._tags);
      if (JSON.stringify(tags) !== JSON.stringify(this._tags)) this._tags = tags;
      this._scope = activeScope(this._store.data.wines, this._scope);
    }
  }

  firstUpdated() {
    this._trackPanelLeft();
    // The app bar renders after the panel; its height is known once it has.
    this.renderRoot.querySelector("wine-inventory-app-bar")?.updateComplete.then(() => {
      this._trackPanelLeft();
    });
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
    const opener = this._opener;
    this._opener = null;
    if (!opener?.isConnected) return;
    // The history view puts the focus back on the entry inside it.
    if (typeof opener.restoreFocus === "function") opener.restoreFocus();
    else opener.focus();
  }

  /** Switches between stock and history and keeps the choice in the address. */
  _setView(view) {
    if (!VIEWS.includes(view) || view === this._view) return;
    this._view = view;
    this._writeAddress();
  }

  /** Withdrawals or additions in the history; kept in the address as `dir=in` (B.8.10). */
  _setDirection(direction) {
    if (direction !== "in" && direction !== "out") return;
    if (direction === this._direction) return;
    this._direction = direction;
    if (this._view === "history") this._writeAddress();
  }

  /** A period chosen in History or Review; kept per view and in the address. */
  _setPeriod(view, period) {
    if (!(view in PERIOD_DEFAULTS)) return;
    this._periods = { ...this._periods, [view]: period };
    if (view === this._view) this._writeAddress();
  }

  /** "Show in history" in the editor: the history of that wine, all years. */
  _showHistory(wineId, label) {
    this._dialog = null;
    this._opener = null;
    this._historyWine = { id: wineId, label };
    // The whole history of the wine (B.8.9 revision), of the withdrawals it came from.
    this._periods = { ...this._periods, history: ALL_TIME };
    this._direction = "out";
    if (this._view === "history") this._writeAddress();
    else this._setView("history");
    window.scrollTo?.({ top: 0 });
  }

  // -------------------------------------------------------------------------
  // Rendering

  _renderBanners() {
    const t = this._t;
    const store = this._store;
    const banners = [];
    if (!store.connected) {
      banners.push(html`<p class="notice">${t("connection_lost")}</p>`);
    } else if (store.data && store.loadError) {
      banners.push(
        html`<div class="notice error banner">
          <span>${t("outdated")} ${errorText(t, store.loadError)}</span>
          <button type="button" class="btn" @click=${() => store.retry()}>${t("retry")}</button>
        </div>`,
      );
    } else if (store.data && store.stale) {
      banners.push(html`<p class="notice">${t("reloading")}</p>`);
    }
    return html`<div role="status">${banners}</div>`;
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

  _renderDialog() {
    if (!this._dialog || !this._store.data) return nothing;
    const { type, wineId, payload, key } = this._dialog;
    const store = this._store;
    const t = this._t;
    const { data, writable, connected } = store;
    const dialog = {
      add: () =>
        html`<wine-inventory-add-dialog
          .templateWineId=${wineId}
          .store=${store}
          .t=${t}
          .data=${data}
          .writable=${writable}
          .connected=${connected}
        ></wine-inventory-add-dialog>`,
      edit: () =>
        html`<wine-inventory-editor-dialog
          .store=${store}
          .t=${t}
          .data=${data}
          .writable=${writable}
          .connected=${connected}
          .wineId=${wineId}
          .settings=${store.settings}
          .hass=${this._hass}
          .today=${store.today}
        ></wine-inventory-editor-dialog>`,
      open: () =>
        html`<wine-inventory-open-dialog
          .store=${store}
          .t=${t}
          .data=${data}
          .writable=${writable}
          .connected=${connected}
          .wineId=${wineId}
          .entry=${payload?.entry}
          .today=${store.today}
        ></wine-inventory-open-dialog>`,
      tags: () =>
        html`<wine-inventory-tags-dialog
          .store=${store}
          .t=${t}
          .data=${data}
          .writable=${writable}
          .connected=${connected}
        ></wine-inventory-tags-dialog>`,
      quantity: () =>
        html`<wine-inventory-quantity-dialog
          .store=${store}
          .t=${t}
          .data=${data}
          .writable=${writable}
          .connected=${connected}
          .wineId=${wineId}
        ></wine-inventory-quantity-dialog>`,
      reason: () =>
        html`<wine-inventory-reason-dialog
          .store=${store}
          .t=${t}
          .data=${data}
          .writable=${writable}
          .connected=${connected}
          .wineId=${wineId}
          .entry=${payload?.entry}
          .revision=${payload?.revision}
          .deletable=${Boolean(payload?.deletable)}
          .linkable=${true}
        ></wine-inventory-reason-dialog>`,
      origin: () =>
        html`<wine-inventory-origin-dialog
          .store=${store}
          .t=${t}
          .data=${data}
          .writable=${writable}
          .connected=${connected}
          .wineId=${wineId}
          .entry=${payload?.entry}
          .revision=${payload?.revision}
          .deletable=${Boolean(payload?.deletable)}
          .linkable=${true}
        ></wine-inventory-origin-dialog>`,
      pair: () =>
        html`<wine-inventory-pair-dialog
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
      import: () =>
        html`<wine-inventory-import-dialog
          .store=${store}
          .t=${t}
          .data=${data}
          .writable=${writable}
          .connected=${connected}
          .result=${payload}
        ></wine-inventory-import-dialog>`,
      filter: () =>
        html`<wine-inventory-filter-sheet
          .store=${store}
          .t=${t}
          .data=${data}
          .writable=${writable}
          .connected=${connected}
          .wineType=${this._wineType}
          .location=${this._location}
          .locations=${this._places}
          .tags=${this._tags}
          .tagList=${this._tagList}
          .sort=${this._sort}
          @wi-filter=${(event) => {
            this._wineType = event.detail.wineType;
            this._location = event.detail.location;
            this._tags = event.detail.tags;
            this._sort = event.detail.sort;
          }}
        ></wine-inventory-filter-sheet>`,
      restore: () =>
        html`<wine-inventory-data-dialog
          .store=${store}
          .t=${t}
          .data=${data}
          .writable=${writable}
          .connected=${connected}
        ></wine-inventory-data-dialog>`,
    }[type]();
    return html`<div
      class="dialog-host"
      @wi-close=${this._closeDialog}
      @wi-open=${(event) =>
        this._openDialog(event.detail.type, event.detail.wineId, event.detail.payload)}
      @wi-show-history=${(event) => this._showHistory(event.detail.wineId, event.detail.label)}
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

  _renderSwitch() {
    const t = this._t;
    return html`<div class="view-switch" role="group" aria-label=${t("view_label")}>
      ${VIEWS.map(
        (view) =>
          html`<button
            type="button"
            class="segment ${view}"
            aria-pressed=${this._view === view ? "true" : "false"}
            @click=${() => this._setView(view)}
          >
            ${t(`view_${view}`)}
          </button>`,
      )}
    </div>`;
  }

  _renderHistory() {
    if (!this._seen.has("history")) return nothing;
    const store = this._store;
    return html`<wine-inventory-history-view
      ?hidden=${this._view !== "history"}
      .store=${store}
      .t=${this._t}
      .data=${store.data}
      .writable=${store.writable}
      .connected=${store.connected}
      .active=${this._view === "history"}
      .dark=${Boolean(this._hass?.themes?.darkMode)}
      .wine=${this._historyWine}
      .period=${this._periods.history}
      .direction=${this._direction}
      @wi-direction=${(event) => this._setDirection(event.detail.direction)}
      @wi-period=${(event) => this._setPeriod(event.detail.view, event.detail.period)}
      @wi-open=${(event) =>
        this._openDialog(event.detail.type, event.detail.wineId, event.detail.payload)}
      @wi-history-wine=${() => {
        this._historyWine = null;
      }}
    ></wine-inventory-history-view>`;
  }

  /** Statistics of the stock and the Review of a period (B.8.9 revision). */
  _renderInsights() {
    const store = this._store;
    const dark = Boolean(this._hass?.themes?.darkMode);
    return html`${this._seen.has("stats")
      ? html`<wine-inventory-stats-view
          ?hidden=${this._view !== "stats"}
          .store=${store}
          .t=${this._t}
          .data=${store.data}
          .connected=${store.connected}
          .active=${this._view === "stats"}
          .dark=${dark}
          .hass=${this._hass}
          .climate=${store.climate}
        ></wine-inventory-stats-view>`
      : nothing}
    ${this._seen.has("review")
      ? html`<wine-inventory-review-view
          ?hidden=${this._view !== "review"}
          .store=${store}
          .t=${this._t}
          .data=${store.data}
          .connected=${store.connected}
          .active=${this._view === "review"}
          .dark=${dark}
          .period=${this._periods.review}
          @wi-period=${(event) => this._setPeriod(event.detail.view, event.detail.period)}
        ></wine-inventory-review-view>`
      : nothing}`;
  }

  /** A thin line above the tiles while the climate problem is on; a tap opens Statistics (B.8.13). */
  _renderClimateBanner() {
    const config = this._store.climate;
    const parts = bannerParts(liveClimate(this._hass, config), config);
    if (!parts) return nothing;
    const text = bannerText(this._t, parts, {
      nowMs: Date.now(),
      timeZone: this._store.timeZone,
    });
    return html`<button type="button" class="climate-banner" @click=${() => this._setView("stats")}>
      <span aria-hidden="true">🌡</span><span class="text">${text}</span
      ><span aria-hidden="true">›</span>
    </button>`;
  }

  _renderStock() {
    if (this._view !== "stock") return nothing;
    const store = this._store;
    return html`${this._renderClimateBanner()}
    <wine-inventory-wine-list
      .store=${store}
      .t=${this._t}
      .state=${{
        query: this._query,
        scope: this._scope,
        wineType: this._wineType,
        location: this._location,
        tags: this._tags,
        sort: this._sort,
      }}
      @wi-open=${this._onComponentOpen}
      @wi-list-filter=${this._onListFilter}
    ></wine-inventory-wine-list>`;
  }

  _onComponentOpen(event) {
    this._openDialog(event.detail.type, event.detail.wineId, event.detail.payload);
  }

  /** A change of the scope, the search or the tags in the stock list. */
  _onListFilter(event) {
    const { scope, query, tags } = event.detail;
    if (scope !== undefined) this._scope = scope;
    if (query !== undefined) this._query = query;
    if (tags !== undefined) this._tags = tags;
  }

  _renderAppBar() {
    return html`<wine-inventory-app-bar
      .store=${this._store}
      .t=${this._t}
      .state=${{
        showMenu: this.narrow || this._hass?.dockedSidebar === "always_hidden",
        isAdmin: Boolean(this._hass?.user?.is_admin),
        hasTags: this._tagList.length > 0,
      }}
      @wi-open=${this._onComponentOpen}
    ></wine-inventory-app-bar>`;
  }

  _renderMessage() {
    return html`<wine-inventory-message-bar
      .store=${this._store}
      .t=${this._t}
      .state=${{}}
      @wi-open=${this._onComponentOpen}
    ></wine-inventory-message-bar>`;
  }

  render() {
    return html`
      ${this._renderAppBar()}
      <main>
        ${this._renderBanners()}
        ${
          this._store.data
            ? html`${this._renderSwitch()} ${this._renderStock()} ${this._renderHistory()}
              ${this._renderInsights()}`
            : this._renderNoData()
        }
      </main>
      ${this._renderMessage()} ${this._renderDialog()}
    `;
  }
}

define("wine-inventory-panel", WineInventoryPanel);

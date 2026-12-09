// Sidebar panel of Wine Inventory. Home Assistant creates the element and sets
// `hass`, `narrow`, `route` and `panel` (spec B.8.1).
//
// Who owns what. The store (`store.js`) owns everything that comes from or goes
// to the server: the inventory and its revision, the connection and its retry,
// the settings, the climate setup, the toast message and its timer, and every
// request. The panel owns what only this screen decides: the shown view, the
// filters of the stock list, the period and direction of History and Review,
// the wine History is limited to, and which dialog is open. Views and dialogs
// own their own transient state (a form, a loaded page) and are given the store
// and the translator, never the panel. They talk back by events that bubble out
// of the shadow roots (`composed`):
//   - `wi-open` {type, wineId, payload}: open (or replace with) a dialog;
//   - `wi-close`: the dialog ends, whatever its `detail`;
//   - `wi-show-history` {wineId, label}: leave the editor for History;
//   - `wi-filter` (filter sheet), `wi-list-filter` (stock list),
//     `wi-period` and `wi-direction` (History, Review), `wi-history-wine`.
// The panel applies the change and passes the result down as a property, so
// there is one source of truth for every value.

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
import "./components/scan-dialog.js";
import "./components/stocktake-dialog.js";
import "./components/suggest-dialog.js";
import "./components/take-dialog.js";
import "./components/quantity-dialog.js";
import "./components/reason-dialog.js";
import "./components/review-view.js";
import "./components/stats-view.js";
import "./components/tags-dialog.js";
import "./components/wine-list.js";
import { climateKey, bannerParts, bannerText, liveClimate } from "./climate.js";
import { climateStyles } from "./climate-styles.js";
import { currentYear } from "./dates.js";
import { define } from "./define.js";
import { errorText } from "./errors.js";
import { localeFor } from "./format.js";
import { languageFor, translator } from "./i18n.js";
import { usedLocations } from "./logic.js";
import { lookStyles } from "./look.js";
import { DEFAULT_SORT, activeLocation, activeScope } from "./main-view.js";
import { panelStyles } from "./panel-styles.js";
import { ALL_TIME, PERIOD_DEFAULTS, VIEWS, readAddress, writeAddress } from "./period.js";
import { InventoryStore } from "./store.js";
import { baseStyles, formStyles } from "./styles.js";
import { activeTags, usedTags } from "./tags.js";

/**
 * The parts of `hass` the panel shows; the rest changes many times a second.
 * Home Assistant assigns a new `hass` object on every state change of the
 * whole installation. The panel renders again only when this key changes, so
 * the inventory, the statistics and an open form are not rebuilt for an
 * unrelated sensor. Anything new that the panel reads from `hass` and shows
 * must be added here, or it will not update.
 */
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
    /**
     * Views that stay in the page once shown (hidden, not removed), so that
     * their filters and loaded data survive a switch (F-58, F-96). A view that
     * was never shown is not rendered, so it does not load.
     */
    this._seen = new Set();
    /** Counts opened dialogs; the count is the key that gives each one a fresh element. */
    this._dialogCount = 0;
    /** The control to focus when the dialog closes; set when the first dialog opens. */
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

  // Set by Home Assistant on every state change. The store gets every one (it
  // follows the connection through it); the panel itself renders again only when
  // `viewKey` changes.
  set hass(hass) {
    this._hass = hass;
    this._store.setHass(hass);
    this._updateView();
  }

  /** Renders again, with the language and colour scheme, if what the panel shows from `hass` changed. */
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

  /**
   * View, period and direction from the address (`?view=…&period=…&dir=in`,
   * B.8.9 revision, F-91, F-113). The address is read on connect and when the
   * route changes, so a link into the panel (for example from the Companion
   * app, or the card) opens the named view. A period that is not valid is
   * ignored and the view's default stays.
   */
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

  /**
   * Puts the shown view and its period into the address. The entry is replaced,
   * not pushed: switching views is not navigation, so the browser's Back button
   * leaves the panel instead of stepping through every tab.
   */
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

  /**
   * Publishes two measurements as custom properties for the styles: the panel's
   * left edge (the toast is `position: fixed` and must centre over the panel,
   * not under the sidebar) and the app bar's height (the sticky month headers
   * of History sit below it). Both change with the window and the sidebar.
   */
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

  // Derived state is settled here, before the render, so one update is enough
  // and no child sees a filter that points at something that is gone. The
  // places and tags come from the loaded wines on every update; a chosen one
  // that no wine has any more is dropped (a rename or delete on another device
  // can do that), and the scope "open" falls back once no bottle is open.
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

  /**
   * Opens a dialog, or replaces the open one (the editor opens the quantity
   * dialog of another wine, the capture dialog opens the import preview). Only
   * one dialog exists at a time. The control to return the focus to is taken
   * when the first one opens and kept through replacements, so closing the
   * last one lands where the user started, not on a button that is gone. The
   * running number is the `keyed` key, so a replacement is always a new element
   * with fresh state, even when the type is the same (editor of wine A, then B).
   * A dialog that must sit on top of another (reason or origin dialog in the
   * editor) is not opened here: the editor renders it itself (F-40).
   */
  _openDialog(type, wineId = null, payload = null) {
    if (!this._dialog) this._opener = this.renderRoot.activeElement;
    this._dialogCount += 1;
    this._dialog = { type, wineId, payload, key: this._dialogCount };
  }

  /**
   * Ends the open dialog, whatever the reason (`wi-close` carries no decision
   * for the panel; the dialog has already booked or not). The focus returns
   * only after the render that removes the dialog, otherwise the native
   * dialog's own focus restore and this one would fight.
   */
  async _closeDialog() {
    // A dialog opened from the stocktake goes back to it (B.8.14).
    const back = this._dialog?.payload?.returnTo;
    if (back) {
      this._dialogCount += 1;
      this._dialog = { ...back, key: this._dialogCount };
      return;
    }
    this._dialog = null;
    await this.updateComplete;
    const opener = this._opener;
    this._opener = null;
    if (!opener?.isConnected) return;
    // The history view puts the focus back on the entry inside it.
    if (typeof opener.restoreFocus === "function") opener.restoreFocus();
    else opener.focus();
  }

  /** Switches between Stock, History, Statistics and Review and keeps the choice in the address. */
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

  /**
   * "Show in history" in the editor: the history of that wine, all years, the
   * withdrawals (F-56, F-67). The editor is dropped without restoring the focus
   * (`_opener` cleared): the user is leaving for another view, and the control
   * the editor was opened from is no longer the right place.
   */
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

  /**
   * The notices above the views. They are mutually exclusive: no connection;
   * a failed reload with the old data still shown (a banner with Retry, so the
   * user can read on but knows the figures may be stale); an ordinary reload.
   * The wrapper is a live region that stays in the page, so a notice that
   * appears is announced.
   */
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

  /** Before the first load: "Loading", or the failure with Retry (disabled while offline). */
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

  /**
   * The open dialog. Every dialog gets the same five properties (`store`, `t`,
   * `data`, `writable`, `connected`) plus what it needs of its own; `data` is
   * passed so a dialog renders again after a reload, `writable` and `connected`
   * are what lock its buttons (B.6). The table is a map of type to template, so
   * only the chosen dialog's template is built. The event handlers sit on the
   * wrapper, not on the dialogs: `wi-close` of any dialog ends it, `wi-open`
   * replaces it, and `wi-show-history` hands over to the History view.
   * Nothing is rendered without data: a dialog cannot work without it.
   */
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
          .location=${payload?.location ?? null}
          .hass=${this._hass}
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
          .hass=${this._hass}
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
      // `reason` and `origin` here come from the toast and from History, where
      // `linkable` offers *Go to wine* (not inside the editor, F-52). The payload
      // names the entry and the revision of the log it was read at.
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
      suggest: () =>
        html`<wine-inventory-suggest-dialog
          .store=${store}
          .t=${t}
          .data=${data}
          .writable=${writable}
          .connected=${connected}
          .hass=${this._hass}
        ></wine-inventory-suggest-dialog>`,
      scan: () =>
        html`<wine-inventory-scan-dialog
          .store=${store}
          .t=${t}
          .data=${data}
          .writable=${writable}
          .connected=${connected}
          .settings=${store.settings}
          .hass=${this._hass}
          .file=${payload?.file ?? null}
        ></wine-inventory-scan-dialog>`,
      stocktake: () =>
        html`<wine-inventory-stocktake-dialog
          .store=${store}
          .t=${t}
          .data=${data}
          .writable=${writable}
          .connected=${connected}
          .session=${payload?.session ?? null}
        ></wine-inventory-stocktake-dialog>`,
      take: () =>
        html`<wine-inventory-take-dialog
          .store=${store}
          .t=${t}
          .data=${data}
          .writable=${writable}
          .connected=${connected}
          .wineId=${wineId}
          .hass=${this._hass}
        ></wine-inventory-take-dialog>`,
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
      // The sheet reports the whole choice with `wi-filter`; the panel stores it
      // and passes it back in, so the filter state has one owner.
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
    // `keyed` makes every opening a new element: a dialog never inherits the
    // form, step or request counter of the one it replaced.
    return html`<div
      class="dialog-host"
      @wi-close=${this._closeDialog}
      @wi-list-filter=${this._onListFilter}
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

  /**
   * History stays in the page once shown and is hidden on the other views
   * (F-58); `active` tells it to load only while visible. Its `wi-open` opens
   * the reason or origin dialog and the panel restores the focus to the entry
   * afterwards (`restoreFocus`).
   */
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

  // The stock list is the one view that is removed while another is shown: it
  // loads nothing of its own, and its state (search, scope, filters, sort)
  // lives in the panel, so nothing is lost by removing it.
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

  /**
   * A change of the scope, the search or the tags in the stock list. The list
   * sends only what changed (`undefined` keeps the value), because the panel,
   * not the list, owns them; the filter sheet sends all of its own.
   */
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

  // The app bar and the message bar sit outside `<main>`, so a view switch does
  // not touch them and the toast survives it. The `state` objects handed to the
  // bar, the list and the message bar are new at every render on purpose: those
  // elements have no shadow root of their own and render again with the panel.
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

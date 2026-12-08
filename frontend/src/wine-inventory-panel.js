// Sidebar panel of Wine Inventory. Home Assistant creates the element and sets
// `hass`, `narrow`, `route` and `panel` (spec B.8.1).

import { LitElement, html, nothing } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { repeat } from "lit/directives/repeat.js";
import "./components/add-dialog.js";
import "./components/capture-dialog.js";
import "./components/data-dialog.js";
import "./components/dialog.js";
import "./components/editor-dialog.js";
import "./components/filter-sheet.js";
import "./components/history-view.js";
import "./components/import-dialog.js";
import "./components/open-dialog.js";
import "./components/origin-dialog.js";
import "./components/pair-dialog.js";
import "./components/quantity-dialog.js";
import "./components/reason-dialog.js";
import "./components/review-view.js";
import "./components/stats-view.js";
import "./components/tags-dialog.js";
import { canPair } from "./assist.js";
import { climateKey, bannerParts, bannerText, liveClimate } from "./climate.js";
import { climateStyles } from "./climate-styles.js";
import { downloadText } from "./backup.js";
import { captureModes } from "./capture.js";
import { define } from "./define.js";
import { errorText } from "./errors.js";
import { formatEurosRounded, localeFor } from "./format.js";
import { languageFor, translator } from "./i18n.js";
import { filterWines, runOnce, sortWines, usedLocations } from "./logic.js";
import { ICONS, bottle, icon, lookStyles, openedPill, statusLabel } from "./look.js";
import {
  DEFAULT_SORT,
  activeLocation,
  activeScope,
  moreEntries,
  priorityWineCount,
  scopeCounts,
  sheetChanged,
  visibleScopes,
} from "./main-view.js";
import { fullHint, openedLabel, openedOf, oldestRecord, sortLongestOpen, wineOpenView } from "./opened.js";
import { panelStyles } from "./panel-styles.js";
import { ALL_TIME, PERIOD_DEFAULTS, VIEWS, readAddress, writeAddress } from "./period.js";
import { currentYear } from "./history.js";
import { reservedOf } from "./reservation.js";
import { InventoryStore, wineLabel } from "./store.js";
import { baseStyles, formStyles } from "./styles.js";
import { activeTags, tagsText, toggleTag, usedTags } from "./tags.js";
import { describeVariant, statusText, windowText } from "./text.js";

/** The integration's page in the Home Assistant settings, for its options. */
const SETTINGS_PATH = "/config/integrations/integration/wine_inventory";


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
    /** The open header menu: "ai", "more" or null. */
    _menu: { state: true },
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
    this._menu = null;
    this._view = "stock";
    this._periods = { ...PERIOD_DEFAULTS };
    this._direction = "out";
    this._historyWine = null;
    /** Views that stay once shown, so that their state survives a switch (F-58). */
    this._seen = new Set();
    this._onOutsidePointer = (event) => {
      const host = this.renderRoot.querySelector(`.menu-host.${this._menu}`);
      if (!event.composedPath().includes(host)) this._menu = null;
    };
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
    this._menu = null;
    window.removeEventListener("pointerdown", this._onOutsidePointer, true);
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
    // A menu closes when no entry is left, e.g. when the connection drops.
    if (this._menu === "ai" && (!this._store.writable || this._aiEntries().length === 0)) {
      this._menu = null;
    }
    if (this._menu === "more" && this._moreEntries().length === 0) this._menu = null;
  }

  firstUpdated() {
    this._trackPanelLeft();
  }

  updated(changed) {
    if (changed.has("_menu")) {
      const method = this._menu ? "addEventListener" : "removeEventListener";
      window[method]("pointerdown", this._onOutsidePointer, true);
    }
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
          ${
            showMenu
              ? html`<button
                  type="button"
                  class="icon-button menu"
                  aria-label=${t("open_menu")}
                  @click=${this._toggleSidebar}
                >
                  ${icon(ICONS.menu)}
                </button>`
              : nothing
          }
          <h1>${t("title")}</h1>
          <button
            type="button"
            class="icon-button add"
            aria-label=${t("add")}
            title=${t("add")}
            ?disabled=${!this._store.writable}
            @click=${() => this._openDialog("add")}
          >
            ${icon(ICONS.plus)}
          </button>
          ${this._renderAiMenu()} ${this._renderMoreMenu()}
        </div>
      </header>
    `;
  }

  /**
   * Entries of the AI menu: "From text" and "Photo" only when an AI entity is
   * set up (B.2, B.8.3), "What goes with …?" only when it can work (B.8.4).
   */
  _aiEntries() {
    const t = this._t;
    const store = this._store;
    const modes = captureModes(store.settings);
    const entries = [];
    if (modes.text) entries.push({ type: "text", path: ICONS.text, label: t("capture_text") });
    if (modes.photo) entries.push({ type: "photo", path: ICONS.camera, label: t("capture_photo") });
    if (store.data && canPair(store.settings, store.data.wines)) {
      entries.push({ type: "pair", path: ICONS.glass, label: t("pair_button") });
    }
    return entries;
  }

  _renderAiMenu() {
    const t = this._t;
    return this._renderMenu("ai", {
      label: t("ai_menu"),
      path: ICONS.sparkles,
      entries: this._aiEntries(),
      disabled: !this._store.writable,
      choose: (type) => this._openDialog(type),
    });
  }

  /**
   * Entries of the "more" menu (spec B.6): export with data, restore and the
   * integration's settings for administrators only.
   */
  _moreEntries() {
    const t = this._t;
    const details = {
      export: { path: ICONS.download, label: t("export_button") },
      restore: { path: ICONS.upload, label: t("restore_menu") },
      settings: { path: ICONS.settings, label: t("settings_menu") },
      tags: { path: ICONS.tag, label: t("tags_manage") },
    };
    return moreEntries({
      hasData: Boolean(this._store.data),
      isAdmin: Boolean(this._hass?.user?.is_admin),
      hasTags: this._tagList.length > 0,
    }).map((type) => ({ type, ...details[type] }));
  }

  _renderMoreMenu() {
    return this._renderMenu("more", {
      label: this._t("more_menu"),
      path: ICONS.more,
      entries: this._moreEntries(),
      disabled: false,
      choose: (type) => this._chooseMore(type),
    });
  }

  _chooseMore(type) {
    if (type === "tags") this._openDialog("tags");
    else if (type === "export") this._export();
    else if (type === "restore") this._openDialog("restore");
    else if (type === "settings") this._navigate(SETTINGS_PATH);
  }

  async _export() {
    try {
      const { json, filename } = await this._store.export();
      downloadText(filename, json);
      this._store.showMessage({ key: "toast_exported", params: { filename } });
    } catch (error) {
      this._store.showError(error);
    }
  }

  /** Navigation inside Home Assistant without reloading the page. */
  _navigate(path) {
    history.pushState(null, "", path);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  }

  /** A menu button with a popup list (WAI-ARIA menu button pattern). */
  _renderMenu(name, { label, path, entries, disabled, choose }) {
    if (entries.length === 0) return nothing;
    const open = this._menu === name;
    return html`<div class="menu-host ${name}" @keydown=${(event) => this._onMenuKey(event, name)}>
      <button
        type="button"
        class="icon-button menu-button"
        aria-label=${label}
        title=${label}
        aria-haspopup="menu"
        aria-expanded=${open ? "true" : "false"}
        aria-controls="${name}-menu"
        ?disabled=${disabled}
        @click=${() => this._toggleMenu(name)}
      >
        ${icon(path)}
      </button>
      ${
        open
          ? html`<div class="menu-popup" id="${name}-menu" role="menu" aria-label=${label}>
              ${entries.map(
                (entry) =>
                  html`<button
                    type="button"
                    class="menu-item ${entry.type}"
                    role="menuitem"
                    tabindex="-1"
                    @click=${() => {
                      // The menu button, not the vanishing entry, gets the focus back later.
                      this._closeMenu(name, true);
                      choose(entry.type);
                    }}
                  >
                    ${icon(entry.path)}<span>${entry.label}</span>
                  </button>`,
              )}
            </div>`
          : nothing
      }
    </div>`;
  }

  async _toggleMenu(name, focus = "first") {
    this._menu = this._menu === name ? null : name;
    if (this._menu !== name) return;
    await this.updateComplete;
    const items = this._menuItems(name);
    (focus === "last" ? items.at(-1) : items[0])?.focus();
  }

  _menuItems(name) {
    return [...this.renderRoot.querySelectorAll(`.menu-host.${name} .menu-item`)];
  }

  _closeMenu(name, refocus) {
    if (this._menu === name) this._menu = null;
    if (refocus) this.renderRoot.querySelector(`.menu-host.${name} .menu-button`)?.focus();
  }

  /** Menu keys (WAI-ARIA menu button pattern). */
  _onMenuKey(event, name) {
    const open = this._menu === name;
    if (event.target.classList.contains("menu-button")) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (!open) this._toggleMenu(name, event.key === "ArrowUp" ? "last" : "first");
      } else if (event.key === "Escape" && open) {
        event.preventDefault();
        this._closeMenu(name, true);
      }
      return;
    }
    const items = this._menuItems(name);
    const index = items.indexOf(event.target);
    if (index < 0) return;
    const move = {
      ArrowDown: (index + 1) % items.length,
      ArrowUp: (index - 1 + items.length) % items.length,
      Home: 0,
      End: items.length - 1,
    }[event.key];
    if (move !== undefined) {
      event.preventDefault();
      items[move].focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      this._closeMenu(name, true);
    } else if (event.key === "Tab") {
      this._closeMenu(name, false);
    }
  }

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

  _renderSummary() {
    const t = this._t;
    const summary = this._store.data.summary;
    const unknown = summary.bottles > 0 && summary.unvalued_bottles >= summary.bottles;
    let value = "–";
    if (unknown) value = t("value_unknown");
    else if (summary.bottles > 0) {
      value = t("value_approx", { amount: formatEurosRounded(summary.value_cents, t.lang) });
    }
    const priority = summary.priority_bottles;
    const priorityWines = priority > 0 ? priorityWineCount(this._store.data.wines) : 0;
    return html`
      <div class="summary">
        <div class="tile bottles">
          <span class="term">${t("summary_bottles")}</span>
          <span class="number">${summary.bottles}</span>
          ${
            summary.reserved_bottles > 0
              ? html`<span class="sub"
                  >${t("summary_reserved", { count: summary.reserved_bottles })}</span
                >`
              : nothing
          }
          ${
            summary.open_bottles > 0
              ? html`<span class="sub open-count"
                  >${t("summary_open", { count: summary.open_bottles })}</span
                >`
              : nothing
          }
        </div>
        <button
          type="button"
          class="tile priority ${priority > 0 ? "attention" : ""}"
          aria-pressed=${this._scope === "priority" ? "true" : "false"}
          @click=${() => {
            this._scope = this._scope === "priority" ? "all" : "priority";
          }}
        >
          <span class="term">${t("summary_priority")}</span>
          <span class="number">${priority}</span>
          ${
            priority > 0
              ? html`<span class="sub">${t.count("summary_priority_wines", priorityWines)}</span>`
              : nothing
          }
        </button>
        <div class="tile value">
          <span class="term">${t("summary_value")}</span>
          <span class="number">${value}</span>
          ${
            summary.unvalued_bottles > 0
              ? html`<span class="sub"
                  >${t("value_unvalued", { count: summary.unvalued_bottles })}</span
                >`
              : nothing
          }
        </div>
      </div>
    `;
  }

  _renderControls() {
    const t = this._t;
    const counts = scopeCounts(this._store.data.wines, {
      query: this._query,
      wineType: this._wineType,
      location: this._location,
      tags: this._tags,
    });
    const changed = sheetChanged({
      wineType: this._wineType,
      location: this._location,
      tags: this._tags,
      sort: this._sort,
    });
    return html`
      <div class="search-row">
        <div class="search-field">
          ${icon(ICONS.search)}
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
        </div>
        <button
          type="button"
          class="icon-button filter ${changed ? "changed" : ""}"
          aria-label=${t(changed ? "filter_sheet_changed" : "filter_sheet")}
          title=${t("filter_sheet")}
          aria-haspopup="dialog"
          @click=${() => this._openDialog("filter")}
        >
          ${icon(ICONS.filter)}${changed ? html`<span class="dot"></span>` : nothing}
        </button>
      </div>
      ${this._renderActiveTags()}
      <div class="chips" role="group" aria-label=${t("filter_label")}>
        ${visibleScopes(this._store.data.wines).map(
          (scope) =>
            html`<button
              type="button"
              class="chip"
              data-scope=${scope}
              aria-pressed=${this._scope === scope ? "true" : "false"}
              @click=${() => (this._scope = scope)}
            >
              <span>${t(`filter_${scope}`)}</span><span class="chip-count">${counts[scope]}</span>
            </button>`,
        )}
      </div>
    `;
  }

  /** The chosen tags as removable chips under the search field (B.8.12). */
  _renderActiveTags() {
    const t = this._t;
    if (this._tags.length === 0) return nothing;
    return html`<div class="active-tags" role="group" aria-label=${t("filter_tags_group")}>
      ${this._tags.map(
        (tag) => html`<button
          type="button"
          class="tag-chip"
          data-tag=${tag}
          aria-label=${t("filter_tag_remove", { tag })}
          title=${t("filter_tag_remove", { tag })}
          @click=${() => {
            this._tags = toggleTag(this._tags, tag);
          }}
        >
          <span>${tag}</span><span class="x" aria-hidden="true">×</span>
        </button>`,
      )}
    </div>`;
  }

  /**
   * A tap on the label of an open bottle opens the open dialog for the record;
   * with several records the editor, which lists each of them (B.8.12).
   */
  _onInfoClick(event, wine) {
    if (event.target.closest?.(".open-label")) {
      const records = openedOf(wine);
      if (records.length === 1) {
        this._openDialog("open", wine.id, { entry: records[0] });
        return;
      }
    }
    this._openDialog("edit", wine.id);
  }

  /** "Finished" in the scope Open ends the oldest record and books nothing. */
  async _finishOldest(wine) {
    const record = oldestRecord(wine);
    if (!record || !this._store.writable) return;
    const label = wineLabel(wine);
    await runOnce(this._pendingOpen(), `finish:${record.id}`, async () => {
      try {
        await this._store.finishOpened(this._store.data.revision, record.id, label);
      } catch (error) {
        this._store.showError(error, label);
      }
    });
  }

  /** Requests of "Mark as open" and "Finished" that are still running (double tap). */
  _pendingOpen() {
    this._pendingOpenKeys ??= new Set();
    return this._pendingOpenKeys;
  }

  /** "Mark as open" in the toast after −: records the bottle just taken out. */
  async _markOpen(message) {
    const wine = this._store.data?.wines.find((item) => item.id === message.wineId);
    if (!wine || !this._store.writable) return;
    const label = wineLabel(wine);
    const key = `open:${message.consumption?.id ?? wine.id}`;
    await runOnce(this._pendingOpen(), key, async () => {
      try {
        await this._store.open(wine.id, label, { withdraw: false });
      } catch (error) {
        this._store.showError(error, label);
      }
    });
  }

  /** The label in the status line: days and state in words and colour (B.8.12). */
  _renderOpenLabel(wine, view) {
    const t = this._t;
    const oldest = oldestRecord(wine);
    const hint = fullHint(t, wine.wine_type, oldest.preservation, oldest);
    return html`<span class="open-label" title=${hint || nothing}
      >${openedPill(openedLabel(t, view), view.state)}</span
    >`;
  }

  _renderRow(wine) {
    const t = this._t;
    const store = this._store;
    const label = wineLabel(wine);
    const windowLabel = windowText(t, wine);
    const reserved = reservedOf(wine);
    const openView = wineOpenView(wine, store.timeZone);
    const inOpenScope = this._scope === "open";
    const tags = tagsText(wine);
    return html`
      <li
        class="row ${wine.quantity === 0 ? "out-of-stock" : ""} ${openView ? "has-open" : ""} ${inOpenScope ? "open-row" : ""}"
        data-id=${wine.id}
      >
        <button
          type="button"
          class="info"
          title=${tags ? t("row_tags", { tags }) : nothing}
          @click=${(event) => this._onInfoClick(event, wine)}
        >
          ${bottle(wine.wine_type)}
          <span class="text">
            <span class="name">${wine.name}</span>
            <span class="meta">${describeVariant(t, wine)}</span>
            <span class="status-line">
              ${statusLabel(wine.status, statusText(t, wine, store.data.as_of_year))}
              ${windowLabel ? html`<span class="window">${windowLabel}</span>` : nothing}
              ${reserved > 0 ? this._renderReserved(reserved, wine.reserved_note) : nothing}
              ${openView ? this._renderOpenLabel(wine, openView) : nothing}
            </span>
            ${tags ? html`<span class="sr-only">${t("row_tags", { tags })}</span>` : nothing}
          </span>
        </button>
        ${inOpenScope
          ? html`<div class="finish-line">
              <button
                type="button"
                class="btn finish"
                aria-label=${t("opened_finish_label", { entry: label })}
                ?disabled=${!store.writable}
                @click=${() => this._finishOldest(wine)}
              >
                ${t("opened_finish")}
              </button>
            </div>`
          : html`<div class="stepper">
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
        </div>`}
      </li>
    `;
  }

  /**
   * The label of reserved bottles; the note is its tooltip and part of the
   * row's text for screen readers (B.8.9).
   */
  _renderReserved(count, note) {
    const t = this._t;
    return html`<span
      class="reserved-label"
      title=${note || nothing}
      aria-label=${note ? t("reserved_label_note", { count, note }) : nothing}
      >${t("reserved_label", { count })}</span
    >`;
  }

  _renderList() {
    const t = this._t;
    const all = this._store.data.wines;
    const filtered = filterWines(all, {
      query: this._query,
      scope: this._scope,
      wineType: this._wineType,
      location: this._location,
      tags: this._tags,
    });
    // The longest open bottle first: that is the one to finish (B.8.12).
    const wines =
      this._scope === "open"
        ? sortLongestOpen(filtered)
        : sortWines(filtered, this._sort, localeFor(t.lang));
    if (wines.length === 0) {
      const unfiltered =
        this._scope === "all" &&
        !this._query.trim() &&
        !this._wineType &&
        !this._location &&
        this._tags.length === 0;
      if (all.length === 0) return this._renderInvite("empty", "empty_invite");
      if (unfiltered) return this._renderInvite("empty_stock");
      return html`<p class="empty secondary">${t("no_matches")}</p>`;
    }
    return html`
      <p class="count secondary" aria-live="polite">${this._countText(wines.length)}</p>
      <ul class="card wines">
        ${repeat(
          wines,
          (wine) => wine.id,
          (wine) => this._renderRow(wine),
        )}
      </ul>
      ${this._scope === "open"
        ? html`<p class="secondary open-hint">${t("opened_scope_hint")}</p>`
        : nothing}
    `;
  }

  /** "3 entries", with the chosen tags: "3 entries · Tags: “a”, “b”". */
  _countText(count) {
    const t = this._t;
    const text = t.count(this._scope === "open" ? "result_count_open" : "result_count", count);
    if (this._tags.length === 0) return text;
    const tags = this._tags.map((tag) => t("tag_quoted", { tag })).join(", ");
    return `${text} · ${t("result_tags", { tags })}`;
  }

  /** Empty stock: an invitation to add a wine instead of an empty list. */
  _renderInvite(key, hintKey) {
    const t = this._t;
    return html`<div class="invite">
      ${bottle("red")}
      <p class="invite-title">${t(key)}</p>
      ${hintKey ? html`<p class="secondary">${t(hintKey)}</p>` : nothing}
      <button
        type="button"
        class="btn primary invite-add"
        ?disabled=${!this._store.writable}
        @click=${() => this._openDialog("add")}
      >
        ${icon(ICONS.plus)}<span>${t("add")}</span>
      </button>
    </div>`;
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
    if (params.reason !== undefined) params.reason = t(`reason_inline_${params.reason}`);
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
        ${
          message
            ? html`<div
                class="toast ${message.error ? "error" : ""}"
                @pointerenter=${() => store.holdMessage(true)}
                @pointerleave=${() => store.holdMessage(false)}
                @focusin=${() => store.holdMessage(true)}
                @focusout=${() => store.holdMessage(false)}
              >
                <span class="text">${this._messageText(message)}</span>
                ${
                  message.undoRevision === undefined
                    ? nothing
                    : html`<button
                        type="button"
                        class="btn undo"
                        ?disabled=${!store.writable}
                        @click=${() => store.undo(message)}
                      >
                        ${t("undo")}
                      </button>`
                }
                ${
                  message.key === "toast_removed" && message.consumption
                    ? html`<button
                        type="button"
                        class="btn mark-open"
                        ?disabled=${!store.writable}
                        @click=${() => this._markOpen(message)}
                      >
                        ${t("toast_mark_open")}
                      </button>`
                    : nothing
                }
                ${
                  message.acquisition
                    ? html`<button
                        type="button"
                        class="btn origin"
                        ?disabled=${!store.writable}
                        @click=${() =>
                          this._openDialog("origin", message.wineId, {
                            entry: message.acquisition,
                          })}
                      >
                        ${t("toast_origin")}
                      </button>`
                    : nothing
                }
                ${
                  message.consumption
                    ? html`<button
                        type="button"
                        class="btn reason"
                        ?disabled=${!store.writable}
                        @click=${() =>
                          this._openDialog("reason", message.wineId, {
                            entry: message.consumption,
                          })}
                      >
                        ${t("toast_reason")}
                      </button>`
                    : nothing
                }
                <button
                  type="button"
                  class="icon-button dismiss"
                  aria-label=${t("dismiss")}
                  @click=${() => store.clearMessage()}
                >
                  ×
                </button>
              </div>`
            : nothing
        }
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
    return html`${this._renderClimateBanner()} ${this._renderSummary()}
    ${this._store.data.wines.length > 0 ? this._renderControls() : nothing} ${this._renderList()}`;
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

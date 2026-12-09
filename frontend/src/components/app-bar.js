// The panel's header: the sidebar button, the title, "Add" and the two menus
// (AI and More) with their keyboard model. It renders into its own element,
// inside the panel's shadow root, so that the panel's styles apply as before.
// It asks the panel to open a dialog with `wi-open`.
//
// Inputs: `store`, `t` and `state` {showMenu, isAdmin, hasTags}, which the panel
// builds from `hass` and the loaded wines. Outputs: `wi-open` with
// `detail: {type, wineId, payload}` (a dialog type of the panel) and
// `hass-toggle-menu` for the sidebar of Home Assistant. Export and the
// integration's settings are not dialogs: the bar runs them itself.

import { LitElement, html, nothing } from "lit";
import { canPair } from "../assist.js";
import { downloadText } from "../backup.js";
import { captureModes } from "../capture.js";
import { define } from "../define.js";
import { ICONS, brandLogo, icon } from "../look.js";
import { moreEntries } from "../main-view.js";
import { canScan } from "../scan.js";
import { menuKey } from "../menu.js";

/** The integration's page in the Home Assistant settings, for its options. */
const SETTINGS_PATH = "/config/integrations/integration/wine_inventory";

class WineInventoryAppBar extends LitElement {
  static properties = {
    store: { attribute: false },
    t: { attribute: false },
    /** What the panel knows: {showMenu, isAdmin, hasTags}; a new object at every render of the panel. */
    state: { attribute: false },
    /** The open header menu: "ai", "more" or null. */
    _menu: { state: true },
  };

  constructor() {
    super();
    this._menu = null;
    // Closes the open menu on a press outside it. It listens on `window` in the
    // capture phase, so a click that another element stops still closes the menu;
    // `composedPath` is needed because the menu sits inside shadow roots.
    this._onOutsidePointer = (event) => {
      const host = this.renderRoot.querySelector(`.menu-host.${this._menu}`);
      if (!event.composedPath().includes(host)) this._menu = null;
    };
  }

  // No shadow root of its own: the panel's styles (`panelStyles`) address the
  // bar's markup, and `display: contents` keeps the element out of the layout.
  createRenderRoot() {
    return this;
  }

  connectedCallback() {
    super.connectedCallback();
    this.style.display = "contents";
  }

  disconnectedCallback() {
    this._menu = null;
    window.removeEventListener("pointerdown", this._onOutsidePointer, true);
    super.disconnectedCallback();
  }

  willUpdate() {
    // A menu closes when no entry is left, e.g. when the connection drops.
    if (this._menu === "ai" && (!this.store.writable || this._aiEntries().length === 0)) {
      this._menu = null;
    }
    if (this._menu === "more" && this._moreEntries().length === 0) this._menu = null;
  }

  updated(changed) {
    // The outside listener exists only while a menu is open, so a closed bar
    // costs no work on every pointer press of the page.
    if (changed.has("_menu")) {
      const method = this._menu ? "addEventListener" : "removeEventListener";
      window[method]("pointerdown", this._onOutsidePointer, true);
    }
  }

  _open(type) {
    this.dispatchEvent(
      new CustomEvent("wi-open", {
        bubbles: true,
        composed: true,
        detail: { type, wineId: null, payload: null },
      }),
    );
  }

  _toggleSidebar() {
    this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true }));
  }

  /**
   * Entries of the AI menu: "From text" and "Photo" only when an AI entity is
   * set up (B.2, B.8.3), "What goes with …?" only when it can work (B.8.4).
   */
  _aiEntries() {
    const t = this.t;
    const store = this.store;
    const modes = captureModes(store.settings);
    const entries = [];
    if (modes.text) entries.push({ type: "text", path: ICONS.text, label: t("capture_text") });
    if (modes.photo) entries.push({ type: "photo", path: ICONS.camera, label: t("capture_photo") });
    if (canScan(store.settings)) entries.push({ type: "scan", path: ICONS.camera, label: t("scan_button") });
    if (store.data && canPair(store.settings, store.data.wines)) {
      entries.push({ type: "pair", path: ICONS.glass, label: t("pair_button") });
    }
    return entries;
  }

  /**
   * Entries of the "more" menu (spec B.6): export with data, restore and the
   * integration's settings for administrators only.
   */
  _moreEntries() {
    const t = this.t;
    const details = {
      export: { path: ICONS.download, label: t("export_button") },
      restore: { path: ICONS.upload, label: t("restore_menu") },
      settings: { path: ICONS.settings, label: t("settings_menu") },
      tags: { path: ICONS.tag, label: t("tags_manage") },
      stocktake: { path: ICONS.check, label: t("stocktake_menu") },
    };
    return moreEntries({
      hasData: Boolean(this.store.data),
      isAdmin: Boolean(this.state.isAdmin),
      hasTags: Boolean(this.state.hasTags),
      canBook: Boolean(this.store.writable),
    }).map((type) => ({ type, ...details[type] }));
  }

  _chooseMore(type) {
    if (type === "stocktake") this._open("stocktake");
    else if (type === "tags") this._open("tags");
    else if (type === "export") this._export();
    else if (type === "restore") this._open("restore");
    else if (type === "settings") this._navigate(SETTINGS_PATH);
  }

  async _export() {
    try {
      const { json, filename } = await this.store.export();
      downloadText(filename, json);
      this.store.showMessage({ key: "toast_exported", params: { filename } });
    } catch (error) {
      this.store.showError(error);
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

  /**
   * Opens or closes a menu. After opening, the focus moves to the first (or,
   * for ArrowUp, the last) entry once it has been rendered, as the menu button
   * pattern asks.
   */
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

  /** Menu keys (WAI-ARIA menu button pattern); what they mean is decided by menuKey. */
  _onMenuKey(event, name) {
    const items = this._menuItems(name);
    const action = menuKey(event, items, items.indexOf(event.target), {
      open: this._menu === name,
    });
    if (!action) return;
    if (action.prevent) event.preventDefault();
    if (action.open) this._toggleMenu(name, action.open);
    else if (action.close) this._closeMenu(name, action.close.refocus);
    else if (action.focus !== undefined) items[action.focus].focus();
  }

  render() {
    const t = this.t;
    return html`
      <header class="appbar">
        <div class="appbar-row">
          ${
            this.state.showMenu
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
          <h1>${brandLogo()}<span class="sr-only">${t("title")}</span></h1>
          <button
            type="button"
            class="icon-button add"
            aria-label=${t("add")}
            title=${t("add")}
            ?disabled=${!this.store.writable}
            @click=${() => this._open("add")}
          >
            ${icon(ICONS.plus)}
          </button>
          ${this._renderMenu("ai", {
            label: t("ai_menu"),
            path: ICONS.sparkles,
            entries: this._aiEntries(),
            disabled: !this.store.writable,
            choose: (type) => this._open(type),
          })}
          ${this._renderMenu("more", {
            label: t("more_menu"),
            path: ICONS.more,
            entries: this._moreEntries(),
            disabled: false,
            choose: (type) => this._chooseMore(type),
          })}
        </div>
      </header>
    `;
  }
}

define("wine-inventory-app-bar", WineInventoryAppBar);

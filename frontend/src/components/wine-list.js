// The stock list of the panel: the tiles, the search and filter controls, the
// chosen tags, the scope chips and the rows with their steppers. It renders
// into its own element, inside the panel's shadow root, so that the panel's
// styles apply as before. The filter values are the panel's: a change is
// announced with `wi-list-filter` ({scope}, {query} or {tags}), and a dialog
// is asked for with `wi-open`.
//
// Inputs: `store` (data, bookings, connection state), `t` and `state`. The list
// keeps no state of its own, so a reload of the data or a new filter simply
// renders again. Filtering and sorting are pure functions of `logic.js` and
// `main-view.js`; the scopes and the search follow F-08. Rows are keyed by wine
// id (`repeat`), so the focus stays on a stepper button while bookings change
// the order of the list.

import { LitElement, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { define } from "../define.js";
import { formatEurosRounded, localeFor } from "../format.js";
import { filterWines, runOnce, sortWines } from "../logic.js";
import { ICONS, bottle, icon, openedPill, statusLabel } from "../look.js";
import { priorityWineCount, scopeCounts, sheetChanged, visibleScopes } from "../main-view.js";
import { fullHint, openedLabel, openedOf, oldestRecord, sortLongestOpen, wineOpenView } from "../opened.js";
import { reservedOf } from "../reservation.js";
import { canScan } from "../scan.js";
import { canSuggest } from "../suggest.js";
import { wineLabel } from "../store.js";
import { tagsText, toggleTag } from "../tags.js";
import { describeVariant, statusText, windowText } from "../text.js";

class WineInventoryWineList extends LitElement {
  static properties = {
    store: { attribute: false },
    t: { attribute: false },
    /** The panel's {query, scope, wineType, location, tags, sort}; a new object at every render of the panel. */
    state: { attribute: false },
  };

  createRenderRoot() {
    return this;
  }

  connectedCallback() {
    super.connectedCallback();
    this.style.display = "contents";
  }

  _open(type, wineId = null, payload = null) {
    this.dispatchEvent(
      new CustomEvent("wi-open", { bubbles: true, composed: true, detail: { type, wineId, payload } }),
    );
  }

  _filter(patch) {
    this.dispatchEvent(
      new CustomEvent("wi-list-filter", { bubbles: true, composed: true, detail: patch }),
    );
  }

  /**
   * One tap on + or −: books at once and shows a toast with Undo (B.6), no
   * dialog. A failure is shown in the toast, labelled with the wine.
   */
  async _step(wine, delta) {
    if (!this.store.writable) return;
    const label = wineLabel(wine);
    try {
      await this.store.adjust(wine.id, delta, label);
    } catch (error) {
      this.store.showError(error, label);
    }
  }

  // The three tiles of the header. The value text follows B.5.4 and is the same
  // rule as `valueText` of the card (kept apart there to keep the card bundle small).
  _renderSummary() {
    const t = this.t;
    const summary = this.store.data.summary;
    const unknown = summary.bottles > 0 && summary.unvalued_bottles >= summary.bottles;
    let value = "–";
    if (unknown) value = t("value_unknown");
    else if (summary.bottles > 0) {
      value = t("value_approx", { amount: formatEurosRounded(summary.value_cents, t.lang) });
    }
    const priority = summary.priority_bottles;
    const priorityWines = priority > 0 ? priorityWineCount(this.store.data.wines) : 0;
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
          aria-pressed=${this.state.scope === "priority" ? "true" : "false"}
          @click=${() => {
            this._filter({ scope: this.state.scope === "priority" ? "all" : "priority" });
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
    const t = this.t;
    const counts = scopeCounts(this.store.data.wines, {
      query: this.state.query,
      wineType: this.state.wineType,
      location: this.state.location,
      tags: this.state.tags,
    });
    const changed = sheetChanged({
      wineType: this.state.wineType,
      location: this.state.location,
      tags: this.state.tags,
      sort: this.state.sort,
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
            .value=${this.state.query}
            @input=${(event) => this._filter({ query: event.target.value })}
          />
          ${this._renderScan()}
        </div>
        <button
          type="button"
          class="icon-button filter ${changed ? "changed" : ""}"
          aria-label=${t(changed ? "filter_sheet_changed" : "filter_sheet")}
          title=${t("filter_sheet")}
          aria-haspopup="dialog"
          @click=${() => this._open("filter")}
        >
          ${icon(ICONS.filter)}${changed ? html`<span class="dot"></span>` : nothing}
        </button>
      </div>
      ${this._renderActiveTags()}
      <div class="chips scopes" role="group" aria-label=${t("filter_label")}>
        ${visibleScopes(this.store.data.wines).map(
          (scope) =>
            html`<button
              type="button"
              class="chip"
              data-scope=${scope}
              aria-pressed=${this.state.scope === scope ? "true" : "false"}
              @click=${() => this._filter({ scope })}
            >
              <span>${t(`filter_${scope}`)}</span><span class="chip-count">${counts[scope]}</span>
            </button>`,
        )}
      </div>
    `;
  }

  /** The chosen tags as removable chips under the search field (B.8.12). */
  _renderActiveTags() {
    const t = this.t;
    if (this.state.tags.length === 0) return nothing;
    return html`<div class="active-tags" role="group" aria-label=${t("filter_tags_group")}>
      ${this.state.tags.map(
        (tag) => html`<button
          type="button"
          class="tag-chip"
          data-tag=${tag}
          aria-label=${t("filter_tag_remove", { tag })}
          title=${t("filter_tag_remove", { tag })}
          @click=${() => {
            this._filter({ tags: toggleTag(this.state.tags, tag) });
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
        this._open("open", wine.id, { entry: records[0] });
        return;
      }
    }
    this._open("edit", wine.id);
  }

  /** "Finished" in the scope Open ends the oldest record and books nothing. */
  async _finishOldest(wine) {
    const record = oldestRecord(wine);
    if (!record || !this.store.writable) return;
    const label = wineLabel(wine);
    await runOnce(this._pendingOpen(), `finish:${record.id}`, async () => {
      try {
        await this.store.finishOpened(this.store.data.revision, record.id, label);
      } catch (error) {
        this.store.showError(error, label);
      }
    });
  }

  /** Requests of "Finished" that are still running (double tap). */
  _pendingOpen() {
    this._pendingOpenKeys ??= new Set();
    return this._pendingOpenKeys;
  }

  /** The label in the status line: days and state in words and colour (B.8.12). */
  _renderOpenLabel(wine, view) {
    const t = this.t;
    const oldest = oldestRecord(wine);
    const hint = fullHint(t, wine.wine_type, oldest.preservation, oldest);
    return html`<span class="open-label" title=${hint || nothing}
      >${openedPill(openedLabel(t, view), view.state)}</span
    >`;
  }

  /**
   * One row. The row is two controls side by side: the info button (opens the
   * editor, or the open dialog from the label of a single open bottle) and the
   * stepper. The minus button counts removals still in flight
   * (`pendingRemovals`), so quick taps cannot book below 0. In the scope
   * "Open" the stepper gives way to "Finished", since the bottle is already out
   * of the stock (B.8.12).
   */
  _renderRow(wine) {
    const t = this.t;
    const store = this.store;
    const label = wineLabel(wine);
    const windowLabel = windowText(t, wine);
    const reserved = reservedOf(wine);
    const openView = wineOpenView(wine, store.timeZone);
    const inOpenScope = this.state.scope === "open";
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
            @click=${() => this._open("quantity", wine.id)}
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
    const t = this.t;
    return html`<span
      class="reserved-label"
      title=${note || nothing}
      aria-label=${note ? t("reserved_label_note", { count, note }) : nothing}
      >${t("reserved_label", { count })}</span
    >`;
  }

  _renderList() {
    const t = this.t;
    const all = this.store.data.wines;
    const filtered = filterWines(all, {
      query: this.state.query,
      scope: this.state.scope,
      wineType: this.state.wineType,
      location: this.state.location,
      tags: this.state.tags,
    });
    // The longest open bottle first: that is the one to finish (B.8.12).
    const wines =
      this.state.scope === "open"
        ? sortLongestOpen(filtered)
        : sortWines(filtered, this.state.sort, localeFor(t.lang));
    if (wines.length === 0) {
      const unfiltered =
        this.state.scope === "all" &&
        !this.state.query.trim() &&
        !this.state.wineType &&
        !this.state.location &&
        this.state.tags.length === 0;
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
      ${this.state.scope === "open"
        ? html`<p class="secondary open-hint">${t("opened_scope_hint")}</p>`
        : nothing}
    `;
  }

  /** "3 entries", with the chosen tags: "3 entries · Tags: “a”, “b”". */
  _countText(count) {
    const t = this.t;
    const text = t.count(this.state.scope === "open" ? "result_count_open" : "result_count", count);
    if (this.state.tags.length === 0) return text;
    const tags = this.state.tags.map((tag) => t("tag_quoted", { tag })).join(", ");
    return `${text} · ${t("result_tags", { tags })}`;
  }

  /** Empty stock: an invitation to add a wine instead of an empty list. */
  _renderInvite(key, hintKey) {
    const t = this.t;
    return html`<div class="invite">
      ${bottle("red")}
      <p class="invite-title">${t(key)}</p>
      ${hintKey ? html`<p class="secondary">${t(hintKey)}</p>` : nothing}
      <button
        type="button"
        class="btn primary invite-add"
        ?disabled=${!this.store.writable}
        @click=${() => this._open("add")}
      >
        ${icon(ICONS.plus)}<span>${t("add")}</span>
      </button>
    </div>`;
  }

  /**
   * The camera button in the search field (B.8.14): it opens the phone camera
   * at once, from the tap itself, and hands the photo to the scan dialog.
   */
  _renderScan() {
    if (!canScan(this.store.settings) || !this.store.writable) return nothing;
    const t = this.t;
    return html`<button
        type="button"
        class="icon-button scan"
        aria-label=${t("scan_button")}
        title=${t("scan_button")}
        @click=${(event) => event.currentTarget.nextElementSibling.click()}
      >
        ${icon(ICONS.camera)}
      </button>
      <input
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        @change=${(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) this._open("scan", null, { file });
        }}
      />`;
  }

  /** "What shall we open?" below the summary while a bottle is in stock (B.8.14). */
  _renderSuggest() {
    if (!canSuggest(this.store.data)) return nothing;
    return html`<button type="button" class="btn suggest-open" @click=${() => this._open("suggest")}>
      ${icon(ICONS.glass)} ${this.t("suggest_button")}
    </button>`;
  }

  render() {
    return html`${this._renderSummary()} ${this._renderSuggest()}
    ${this.store.data.wines.length > 0 ? this._renderControls() : nothing} ${this._renderList()}`;
  }
}

define("wine-inventory-wine-list", WineInventoryWineList);

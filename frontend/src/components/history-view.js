// The history view of the panel (spec B.8.8, H2 and H3): year choice, tiles,
// chart, search, reason chips, CSV export and the timeline grouped by month.
// It reads with `history`; a change signal of the store (a new revision in
// `data`) reloads as many entries as it showed.

import { LitElement, css, html, nothing, svg } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { downloadText } from "../backup.js";
import { REASONS } from "../consumption.js";
import { define } from "../define.js";
import { errorText, toInventoryError } from "../errors.js";
import { formatEurosRounded, localeFor } from "../format.js";
import {
  ALL_YEARS,
  HISTORY_PAGE,
  SEARCH_DELAY_MS,
  chartData,
  currentYear,
  dayLabel,
  groupByMonth,
  historyFilters,
  isFiltered,
  isRating,
  monthLabel,
  ratingStars,
  reloadLimits,
  shortMonthLabel,
} from "../history.js";
import { ICONS, bottle, icon, lookStyles } from "../look.js";
import { panelStyles } from "../panel-styles.js";
import { baseStyles, formStyles } from "../styles.js";

/** Short name of a wine as `history` sends it. */
function wineName(wine) {
  if (!wine) return "";
  return wine.vintage ? `${wine.name} ${wine.vintage}` : wine.name;
}

class WineInventoryHistoryView extends LitElement {
  static properties = {
    store: { attribute: false },
    t: { attribute: false },
    data: { attribute: false },
    writable: { type: Boolean },
    connected: { type: Boolean },
    /** Shown; while hidden the view does not load. */
    active: { type: Boolean },
    /** Dark theme: the reason colours take their dark steps. */
    dark: { type: Boolean, reflect: true },
    /** The wine chosen in the editor, {id, label}, or null. */
    wine: { attribute: false },
    _year: { state: true },
    _reason: { state: true },
    _query: { state: true },
    _result: { state: true },
    _loading: { state: true },
    _loadingMore: { state: true },
    _error: { state: true },
    _exporting: { state: true },
  };

  static styles = [
    baseStyles,
    formStyles,
    lookStyles,
    panelStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-height: 0;
        background: none;
        /* Reason colours, checked for colour vision deficiencies and 3:1 contrast. */
        --wi-reason-drunk: #c0354d;
        --wi-reason-gifted: #257de0;
        --wi-reason-other: #b37a00;
      }

      :host([hidden]) {
        display: none;
      }

      :host([dark]) {
        --wi-reason-drunk: #d9485f;
        --wi-reason-gifted: #338ced;
        --wi-reason-other: #d28e05;
      }

      .year-row {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .year-row select {
        width: auto;
        min-width: 9rem;
        border-radius: 22px;
        padding-inline: 16px;
      }

      .tiles {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }

      .tiles .tile.value {
        grid-column: 1 / -1;
      }

      @media (min-width: 560px) {
        .tiles {
          grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(0, 1.5fr);
        }

        .tiles .tile.value {
          grid-column: auto;
        }
      }

      .swatch {
        display: inline-block;
        flex: none;
        width: 10px;
        height: 10px;
        border-radius: 3px;
        background: var(--wi-reason, var(--wi-text-2));
      }

      [data-reason="drunk"] {
        --wi-reason: var(--wi-reason-drunk);
      }
      [data-reason="gifted"] {
        --wi-reason: var(--wi-reason-gifted);
      }
      [data-reason="other"] {
        --wi-reason: var(--wi-reason-other);
      }

      .tile .term {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      /* Chart: one column per month or year; the bars are SVG, the labels text. */
      .chart {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px;
      }

      .chart h2 {
        margin: 0;
        font-size: 0.875rem;
        font-weight: 500;
        color: var(--wi-text-2);
      }

      .legend {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 14px;
        margin: 0;
        padding: 0;
        list-style: none;
        font-size: 0.8125rem;
        color: var(--wi-text-2);
      }

      .legend li {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .bars {
        display: grid;
        grid-auto-columns: minmax(0, 1fr);
        grid-auto-flow: column;
        gap: 2px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .bar {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        min-width: 0;
      }

      .bar-value,
      .bar-label {
        overflow: hidden;
        font-size: 0.6875rem;
        line-height: 16px;
        text-align: center;
        white-space: nowrap;
        color: var(--wi-text-2);
        font-variant-numeric: tabular-nums;
      }

      .bar-value {
        color: var(--wi-text);
      }

      .bar svg {
        display: block;
        width: 100%;
        max-width: 48px;
        margin: 0 auto;
        height: 96px;
        border-bottom: 1px solid var(--wi-divider);
      }

      .bar rect {
        stroke: var(--wi-card);
        stroke-width: 2px;
        vector-effect: non-scaling-stroke;
      }

      .bar rect.drunk {
        fill: var(--wi-reason-drunk);
      }
      .bar rect.gifted {
        fill: var(--wi-reason-gifted);
      }
      .bar rect.other {
        fill: var(--wi-reason-other);
      }

      .chip .swatch {
        margin-inline-end: -2px;
      }

      .chip.wine-chip {
        max-width: 16rem;
        padding-inline-end: 4px;
      }

      .chip.wine-chip .label {
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .chip.wine-chip .wi-icon {
        width: 18px;
        height: 18px;
      }

      .tools {
        display: flex;
        justify-content: flex-end;
        margin-top: -4px;
      }

      .month {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .month-head {
        position: sticky;
        top: var(--wi-appbar-height, 57px);
        z-index: 1;
        margin: 0 -12px;
        padding: 8px 12px 6px;
        background: var(--wi-bg);
        font-size: 0.875rem;
        font-weight: 500;
        color: var(--wi-text-2);
      }

      .entries {
        margin: 0;
        padding: 0;
        overflow: hidden;
        list-style: none;
      }

      .entries li + li {
        border-top: 1px solid var(--wi-divider);
      }

      .entry {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        width: 100%;
        min-height: 60px;
        padding: 10px 12px;
        border: 0;
        background: none;
        text-align: left;
        overflow-wrap: anywhere;
      }

      .entry:hover:not(:disabled) {
        background: color-mix(in srgb, currentColor 6%, transparent);
      }

      .entry:focus-visible {
        outline-offset: -2px;
      }

      .entry:disabled {
        opacity: 1;
      }

      .entry .day {
        flex: none;
        min-width: 3.25em;
        padding-top: 6px;
        font-size: 0.875rem;
        color: var(--wi-text-2);
        font-variant-numeric: tabular-nums;
      }

      .entry .text {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }

      .entry .line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 2px 8px;
        font-size: 0.875rem;
        color: var(--wi-text-2);
      }

      .entry .stars {
        color: var(--wi-warning);
        letter-spacing: 1px;
      }

      .entry .note {
        font-size: 0.875rem;
        color: var(--wi-text);
      }

      .archived {
        padding: 0 8px;
        border-radius: 10px;
        box-shadow: inset 0 0 0 1px var(--wi-divider);
        font-size: 0.8125rem;
        line-height: 1.5;
        color: var(--wi-text-2);
      }

      .more {
        align-self: center;
      }

      .history-empty .wi-bottle {
        opacity: 0.8;
      }
    `,
  ];

  constructor() {
    super();
    this.active = false;
    this.dark = false;
    this.wine = null;
    /** undefined until the first answer decides the default (B.8.8). */
    this._year = undefined;
    this._reason = "";
    this._query = "";
    /** The search that was sent; follows `_query` after a short pause. */
    this._sentQuery = "";
    /** {revision, entries, next, totals, years, months} or null. */
    this._result = null;
    this._loading = false;
    this._loadingMore = false;
    this._error = null;
    this._exporting = false;
    /** Revision of `data` the shown result was requested for. */
    this._loadedFor = null;
    this._request = 0;
    this._searchTimer = null;
    this._observer = null;
    this._observed = null;
    /** The entry whose dialog was opened, for the focus afterwards. */
    this._lastOpened = null;
    /** The wine filter the state belongs to; undefined before the first update. */
    this._wineFor = undefined;
  }

  disconnectedCallback() {
    clearTimeout(this._searchTimer);
    this._observer?.disconnect();
    this._observer = null;
    this._observed = null;
    this._request += 1;
    super.disconnectedCallback();
  }

  get _zone() {
    return this.store?.timeZone;
  }

  willUpdate() {
    const wineId = this.wine?.id ?? null;
    if (wineId === this._wineFor) return;
    this._wineFor = wineId;
    if (wineId) {
      // "Show in history" from the editor: this wine in all years (B.8.8).
      this._year = ALL_YEARS;
      this._reason = "";
      this._query = "";
      this._sentQuery = "";
      clearTimeout(this._searchTimer);
    }
    // Drops an answer still to come; updated() loads for the new filter.
    this._request += 1;
    this._loading = false;
    this._loadedFor = null;
  }

  updated() {
    // `_loadedFor` is null after a new filter, else a change signal reloads.
    if (this._wantsLoad()) this._reload({ keep: this._result !== null && this._loadedFor !== null });
    this._observeMore();
  }

  /** Loads when shown and the inventory changed since the last load. */
  _wantsLoad() {
    if (!this.active || !this.connected || !this.store || !this.data) return false;
    if (this._loading) return false;
    if (this._error && this._loadedFor === this.data.revision) return false;
    return this._loadedFor !== this.data.revision;
  }

  _filters() {
    return historyFilters({
      year: this._year,
      reason: this._reason,
      wineId: this.wine?.id ?? "",
      query: this._sentQuery,
    });
  }

  /**
   * Loads the first page for the current filters. With `keep`, it loads as
   * many entries as are shown, so that the list does not shrink after a change.
   */
  async _reload({ keep = false } = {}) {
    if (!this.store || !this.data) return;
    this._request += 1;
    const request = this._request;
    this._loadedFor = this.data.revision;
    this._loading = true;
    this._error = null;
    let deciding = false;
    if (this._year === undefined) {
      this._year = currentYear(this._zone);
      deciding = true;
    }
    try {
      const limits = keep ? reloadLimits(this._result?.entries.length ?? 0) : [HISTORY_PAGE];
      let result = null;
      for (const limit of limits) {
        const page = await this.store.history(this._filters(), {
          before: result?.next ?? undefined,
          limit,
        });
        if (request !== this._request) return;
        result = result ? { ...page, entries: [...result.entries, ...page.entries] } : page;
        if (!page.next) break;
      }
      if (deciding && !result.years.includes(this._year)) {
        // The current year has no entries: all years instead.
        this._year = ALL_YEARS;
        this._loading = false;
        await this._reload();
        return;
      }
      this._result = result;
    } catch (raw) {
      if (request !== this._request) return;
      if (deciding) this._year = undefined;
      this._error = toInventoryError(raw);
    } finally {
      if (request === this._request) this._loading = false;
    }
  }

  async _loadMore() {
    const result = this._result;
    if (!result?.next || this._loading || this._loadingMore || !this.connected) return;
    const request = this._request;
    this._loadingMore = true;
    try {
      const page = await this.store.history(this._filters(), {
        before: result.next,
        limit: HISTORY_PAGE,
      });
      if (request !== this._request || this._result !== result) return;
      this._result = { ...page, entries: [...result.entries, ...page.entries] };
    } catch (raw) {
      if (request === this._request) this._error = toInventoryError(raw);
      return;
    } finally {
      this._loadingMore = false;
    }
    // A short page may leave the end of the list in view: load on.
    await this.updateComplete;
    const more = this.renderRoot.querySelector(".more");
    if (more && more.getBoundingClientRect().top < window.innerHeight + 400) this._loadMore();
  }

  /** Loads older entries once the end of the list comes into view. */
  _observeMore() {
    const target = this.renderRoot.querySelector(".more");
    if (target === this._observed) return;
    this._observer?.disconnect();
    this._observed = target;
    if (!target || typeof IntersectionObserver !== "function") return;
    this._observer = new IntersectionObserver(
      (records) => {
        if (records.some((record) => record.isIntersecting)) this._loadMore();
      },
      { rootMargin: "0px 0px 400px 0px" },
    );
    this._observer.observe(target);
  }

  _setYear(value) {
    this._year = value === "" ? ALL_YEARS : Number(value);
    this._reload();
  }

  _setReason(reason) {
    if (reason === this._reason) return;
    this._reason = reason;
    this._reload();
  }

  _onSearch(value) {
    this._query = value;
    clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => {
      if (this._query.trim() === this._sentQuery.trim()) return;
      this._sentQuery = this._query;
      this._reload();
    }, SEARCH_DELAY_MS);
  }

  _clearWine() {
    this.dispatchEvent(
      new CustomEvent("wi-history-wine", { detail: null, bubbles: true, composed: true }),
    );
  }

  _open(entry) {
    this._lastOpened = entry.id;
    this.dispatchEvent(
      new CustomEvent("wi-open", {
        detail: {
          type: "reason",
          wineId: entry.wine_id,
          payload: { entry, revision: this._result?.revision, deletable: true },
        },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** Called by the panel when a dialog opened from here closes. */
  restoreFocus() {
    const row = this._lastOpened
      ? this.renderRoot.querySelector(`.entry[data-id="${CSS.escape(this._lastOpened)}"]`)
      : null;
    (row ?? this.renderRoot.querySelector("select, input, button"))?.focus();
  }

  async _exportCsv() {
    if (this._exporting) return;
    this._exporting = true;
    try {
      const { filename, csv } = await this.store.historyCsv(this._filters(), this.t.lang);
      downloadText(filename, csv, "text/csv;charset=utf-8");
      this.store.showMessage({ key: "toast_exported", params: { filename } });
    } catch (error) {
      this.store.showError(error);
    } finally {
      this._exporting = false;
    }
  }

  // -------------------------------------------------------------------------
  // Rendering

  _renderYear(years) {
    const t = this.t;
    const value = Number.isInteger(this._year) ? String(this._year) : "";
    const choices = [...years];
    // A chosen year stays in the list while it has no entries any more.
    if (Number.isInteger(this._year) && !choices.includes(this._year)) choices.unshift(this._year);
    return html`<div class="year-row">
      <label class="sr-only" for="history-year">${t("history_year")}</label>
      <select
        id="history-year"
        .value=${value}
        @change=${(event) => this._setYear(event.target.value)}
      >
        <option value="" ?selected=${value === ""}>${t("history_all_years")}</option>
        ${choices.map(
          (year) =>
            html`<option value=${String(year)} ?selected=${value === String(year)}>
              ${year}
            </option>`,
        )}
      </select>
    </div>`;
  }

  _renderTiles(totals) {
    const t = this.t;
    const byReason = totals?.by_reason ?? {};
    const bottles = totals?.bottles ?? 0;
    const unvalued = totals?.unvalued ?? 0;
    let value = "–";
    if (bottles > 0 && unvalued >= bottles) value = t("value_unknown");
    else if (bottles > 0) {
      value = t("value_approx", { amount: formatEurosRounded(totals.value_cents ?? 0, t.lang) });
    }
    return html`<section class="tiles" aria-label=${t("history_tiles")}>
      ${REASONS.map(
        (reason) => html`<div class="tile" data-reason=${reason}>
          <span class="term"><span class="swatch"></span>${t(`reason_${reason}`)}</span>
          <span class="number">${byReason[reason]?.bottles ?? 0}</span>
        </div>`,
      )}
      <div class="tile value">
        <span class="term">${t("summary_value")}</span>
        <span class="number">${value}</span>
        ${unvalued > 0
          ? html`<span class="sub">${t("value_unvalued", { count: unvalued })}</span>`
          : nothing}
      </div>
    </section>`;
  }

  _barText(bar, period) {
    const t = this.t;
    const details = REASONS.filter((reason) => bar.by_reason[reason] > 0)
      .map((reason) => t(`consumption_summary_${reason}`, { count: bar.by_reason[reason] }))
      .join(", ");
    const bottles = t.count("bottles", bar.total);
    return details
      ? t("history_chart_bar_detail", { period, bottles, details })
      : t("history_chart_bar", { period, bottles });
  }

  _renderChart(result) {
    if (!Array.isArray(result.months)) return nothing;
    const t = this.t;
    const locale = localeFor(t.lang);
    const year = Number.isInteger(this._year) ? this._year : ALL_YEARS;
    const bars = chartData({ year, months: result.months, years: result.years });
    if (bars.length === 0) return nothing;
    const max = Math.max(1, ...bars.map((bar) => bar.total));
    const title =
      year === ALL_YEARS ? t("history_chart_years") : t("history_chart_months", { year });
    return html`<section class="card chart" aria-labelledby="chart-title">
      <h2 id="chart-title">${title}</h2>
      <ul class="legend" aria-hidden="true">
        ${REASONS.map(
          (reason) =>
            html`<li data-reason=${reason}><span class="swatch"></span>${t(`reason_${reason}`)}</li>`,
        )}
      </ul>
      <ul class="bars">
        ${bars.map((bar) => {
          const period =
            year === ALL_YEARS
              ? String(bar.label)
              : monthLabel(bar.key, locale);
          const short =
            year === ALL_YEARS
              ? String(bar.label)
              : shortMonthLabel(bar.label, locale).replace(/\.$/, "");
          const text = this._barText(bar, period);
          let bottom = 100;
          const rects = REASONS.map((reason) => {
            const height = (bar.by_reason[reason] / max) * 100;
            if (height <= 0) return nothing;
            bottom -= height;
            return svg`<rect class=${reason} x="1" width="8" y=${bottom} height=${height}></rect>`;
          });
          return html`<li class="bar" role="img" aria-label=${text} title=${text}>
            <span class="bar-value" aria-hidden="true">${bar.total > 0 ? bar.total : " "}</span>
            <svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true">
              ${rects}
            </svg>
            <span class="bar-label" aria-hidden="true">${short}</span>
          </li>`;
        })}
      </ul>
    </section>`;
  }

  _renderSearch() {
    const t = this.t;
    return html`<div class="search-row">
      <div class="search-field">
        ${icon(ICONS.search)}
        <input
          type="search"
          class="search"
          aria-label=${t("search")}
          placeholder=${t("history_search_placeholder")}
          autocomplete="off"
          enterkeyhint="search"
          .value=${this._query}
          @input=${(event) => this._onSearch(event.target.value)}
        />
      </div>
    </div>`;
  }

  _renderChips(totals) {
    const t = this.t;
    const byReason = totals?.by_reason ?? {};
    const count = (reason) => byReason[reason]?.bottles ?? 0;
    const all = REASONS.reduce((sum, reason) => sum + count(reason), 0);
    const chip = (reason, label, number) =>
      html`<button
        type="button"
        class="chip"
        data-reason=${reason || nothing}
        aria-pressed=${this._reason === reason ? "true" : "false"}
        @click=${() => this._setReason(reason)}
      >
        ${reason ? html`<span class="swatch"></span>` : nothing}<span>${label}</span
        ><span class="chip-count">${number}</span>
      </button>`;
    // The chosen wine comes first, so that it is in view on a phone.
    return html`<div class="chips" role="group" aria-label=${t("history_reasons")}>
      ${this.wine
        ? html`<button
            type="button"
            class="chip wine-chip"
            aria-pressed="true"
            aria-label=${t("history_wine_remove", { wine: this.wine.label })}
            title=${t("history_wine_remove", { wine: this.wine.label })}
            @click=${this._clearWine}
          >
            <span class="label">${this.wine.label}</span>${icon(ICONS.close)}
          </button>`
        : nothing}
      ${chip("", t("filter_all"), all)}
      ${REASONS.map((reason) => chip(reason, t(`reason_${reason}`), count(reason)))}
    </div>`;
  }

  _renderTools() {
    const t = this.t;
    return html`<div class="tools">
      <button
        type="button"
        class="btn text export-csv"
        ?disabled=${!this.connected || this._exporting}
        @click=${this._exportCsv}
      >
        ${icon(ICONS.download)}<span>${t("history_export_csv")}</span>
      </button>
    </div>`;
  }

  _renderEntry(entry) {
    const t = this.t;
    const locale = localeFor(t.lang);
    const wine = entry.wine ?? {};
    const name = wineName(wine) || "–";
    const count = t("history_count", { count: entry.count });
    const reason = t(`reason_${entry.reason}`);
    const rating = isRating(entry.rating) ? entry.rating : null;
    const day = dayLabel(entry.at, locale, this._zone);
    const label = [
      day,
      name,
      `${count} ${reason}`,
      rating ? t("history_rating", { rating }) : "",
      entry.note ?? "",
      wine.archived ? t("history_archived") : "",
    ]
      .filter(Boolean)
      .join(", ");
    return html`<li>
      <button
        type="button"
        class="entry"
        data-id=${entry.id}
        aria-label=${t("history_entry_open", { entry: label })}
        ?disabled=${!this.writable}
        @click=${() => this._open(entry)}
      >
        <span class="day">${day}</span>
        ${bottle(wine.wine_type, "small")}
        <span class="text">
          <span class="name">${name}</span>
          <span class="line">
            <span>${count} ${reason}</span>
            ${rating ? html`<span class="stars">${ratingStars(rating)}</span>` : nothing}
            ${wine.archived ? html`<span class="archived">${t("history_archived")}</span>` : nothing}
          </span>
          ${entry.note ? html`<span class="note">${entry.note}</span>` : nothing}
        </span>
      </button>
    </li>`;
  }

  _renderTimeline(result) {
    const t = this.t;
    const locale = localeFor(t.lang);
    if (result.entries.length === 0) {
      return html`<p class="empty secondary">${t("history_no_matches")}</p>`;
    }
    const groups = groupByMonth(result.entries, result.months, this._zone);
    return html`
      ${repeat(
        groups,
        (group) => group.month,
        (group) => html`<section class="month">
          <h3 class="month-head">
            ${t("history_month", {
              month: monthLabel(group.month, locale),
              bottles: t.count("bottles", group.bottles),
            })}
          </h3>
          <ul class="card entries">
            ${repeat(
              group.entries,
              (entry) => entry.id,
              (entry) => this._renderEntry(entry),
            )}
          </ul>
        </section>`,
      )}
      ${result.next
        ? html`<button
            type="button"
            class="btn more"
            ?disabled=${this._loadingMore || !this.connected}
            @click=${this._loadMore}
          >
            ${t(this._loadingMore ? "history_loading_more" : "history_more")}
          </button>`
        : nothing}
    `;
  }

  _renderError() {
    const t = this.t;
    if (!this._error) return nothing;
    return html`<div class="notice error banner" role="alert">
      <span>${t("history_load_failed")} ${errorText(t, this._error)}</span>
      <button
        type="button"
        class="btn"
        ?disabled=${!this.connected}
        @click=${() => this._reload({ keep: this._result !== null })}
      >
        ${t("retry")}
      </button>
    </div>`;
  }

  render() {
    const t = this.t;
    if (!t) return nothing;
    const result = this._result;
    if (!result) {
      if (this._error) return this._renderError();
      return html`<p class="empty secondary">${t("history_loading")}</p>`;
    }
    const filters = this._filters();
    if (result.years.length === 0 && !this.wine) {
      return html`${this._renderError()}
        <div class="invite history-empty">
          ${bottle("red")}
          <p class="invite-title">${t("history_empty")}</p>
        </div>`;
    }
    return html`
      ${this._renderError()} ${this._renderYear(result.years)} ${this._renderTiles(result.totals)}
      ${this._renderChart(result)} ${this._renderSearch()} ${this._renderChips(result.totals)}
      ${isFiltered(filters) || result.entries.length > 0 ? this._renderTools() : nothing}
      <div aria-busy=${this._loading ? "true" : "false"}>${this._renderTimeline(result)}</div>
    `;
  }
}

define("wine-inventory-history-view", WineInventoryHistoryView);

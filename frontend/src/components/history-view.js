// The history view of the panel (spec B.8.8, H2 and H3): year choice, tiles,
// chart, search, reason chips, CSV export and the timeline grouped by month.
// It reads with `history`; a change signal of the store (a new revision in
// `data`) reloads as many entries as it showed.

import { LitElement, css, html, nothing, svg } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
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
import {
  ALL_PEOPLE,
  UNKNOWN_PERSON,
  averagePriceText,
  averageStars,
  barList,
  formatDecimal,
  mergePeople,
  personChoices,
  personName,
  readStatsOpen,
  rowPerson,
  runwayBasis,
  runwayText,
  showsPeople,
  statsTitle,
  typeBar,
  writeStatsOpen,
} from "../stats.js";
import { baseStyles, formStyles } from "../styles.js";

/** A chevron that turns when the statistics open; drawn here, not in the shared icons. */
const CHEVRON = "M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z";

/** The browser's localStorage, or null where it cannot be reached. */
function deviceStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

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
    /** null: all people; a user ID; "": entries without a user (B.8.9). */
    _person: { state: true },
    /** Everyone the loaded data named so far: {users, unknown}. */
    _people: { state: true },
    _statsOpen: { state: true },
    _stats: { state: true },
    _statsLoading: { state: true },
    _statsError: { state: true },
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

      .year-row {
        flex-wrap: wrap;
      }

      .year-row select {
        width: auto;
        min-width: 9rem;
        max-width: 100%;
        border-radius: 22px;
        padding-inline: 16px;
      }

      /* Statistics (B.8.9): a card that opens below the chart. */
      .stats {
        display: flex;
        flex-direction: column;
        padding: 0;
      }

      .stats h2 {
        margin: 0;
        font-size: inherit;
      }

      .stats-toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        width: 100%;
        min-height: 48px;
        padding: 8px 12px;
        border: 0;
        border-radius: inherit;
        background: none;
        color: var(--wi-text);
        font: inherit;
        font-weight: 500;
        text-align: start;
        cursor: pointer;
      }

      .stats-toggle:hover {
        background: color-mix(in srgb, currentColor 6%, transparent);
      }

      .stats-toggle:focus-visible {
        outline-offset: -2px;
      }

      .stats-toggle .wi-icon {
        color: var(--wi-text-2);
        transition: transform 0.15s;
      }

      .stats-toggle[aria-expanded="true"] .wi-icon {
        transform: rotate(180deg);
      }

      .stats-body {
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding: 4px 12px 14px;
      }

      .stats-body h3 {
        margin: 0 0 6px;
        font-size: 0.8125rem;
        font-weight: 500;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--wi-text-2);
      }

      .facts {
        display: grid;
        gap: 12px;
      }

      .fact {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .fact .term,
      .fact .basis {
        font-size: 0.8125rem;
        color: var(--wi-text-2);
      }

      .fact .figure {
        font-size: 1.25rem;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
      }

      .fact .sentence {
        margin: 0;
      }

      @media (min-width: 560px) {
        .facts {
          grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
        }
      }

      .type-bar {
        display: flex;
        height: 16px;
        overflow: hidden;
        border-radius: 8px;
        background: var(--wi-divider);
      }

      .type-bar span {
        min-width: 3px;
        background: var(--wi-type);
      }

      .type-bar span + span {
        border-inline-start: 2px solid var(--wi-card);
      }

      [data-type="red"] {
        --wi-type: var(--wi-type-red);
      }
      [data-type="white"] {
        --wi-type: var(--wi-type-white);
      }
      [data-type="rose"] {
        --wi-type: var(--wi-type-rose);
      }
      [data-type="sparkling"] {
        --wi-type: var(--wi-type-sparkling);
      }
      [data-type="dessert"] {
        --wi-type: var(--wi-type-dessert);
      }
      [data-type="fortified"] {
        --wi-type: var(--wi-type-fortified);
      }
      [data-type="orange"] {
        --wi-type: var(--wi-type-orange);
      }
      [data-type="other"] {
        --wi-type: var(--wi-type-other);
      }
      [data-type="unknown"] {
        --wi-type: var(--wi-type-unknown);
      }

      .type-legend .swatch {
        background: var(--wi-type);
      }

      .type-legend {
        margin-top: 8px;
      }

      .rankings {
        display: grid;
        gap: 16px;
      }

      @media (min-width: 720px) {
        .rankings {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
      }

      .ranking {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .ranking li {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: center;
        gap: 2px 8px;
        font-size: 0.875rem;
      }

      .ranking .label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .ranking .count {
        color: var(--wi-text-2);
        font-variant-numeric: tabular-nums;
      }

      .ranking .meter {
        grid-column: 1 / -1;
        height: 6px;
        border-radius: 3px;
        background: color-mix(in srgb, var(--wi-reason-drunk) 14%, transparent);
      }

      .ranking .meter span {
        display: block;
        height: 100%;
        min-width: 3px;
        border-radius: inherit;
        background: var(--wi-reason-drunk);
      }

      .ranking.people .meter {
        background: color-mix(in srgb, var(--wi-primary) 14%, transparent);
      }

      .ranking.people .meter span {
        background: var(--wi-primary);
      }

      .best {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .best li {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .best .about {
        display: flex;
        flex-direction: column;
        min-width: 0;
        font-size: 0.875rem;
        overflow-wrap: anywhere;
      }

      .best .score {
        display: flex;
        flex-wrap: wrap;
        gap: 0 8px;
        color: var(--wi-text-2);
      }

      .stars {
        color: var(--wi-warning);
        letter-spacing: 1px;
      }

      .stats-state {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin: 0;
      }

      .entry .person {
        font-size: 0.8125rem;
        color: var(--wi-text-2);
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
    this._person = ALL_PEOPLE;
    this._people = { users: {}, unknown: false };
    this._statsOpen = readStatsOpen(deviceStorage());
    /** The answer of `history_stats` for the year shown, or null. */
    this._stats = null;
    this._statsLoading = false;
    this._statsError = null;
    /** "revision|year" the statistics were requested for. */
    this._statsFor = null;
    this._statsRequest = 0;
  }

  disconnectedCallback() {
    clearTimeout(this._searchTimer);
    this._observer?.disconnect();
    this._observer = null;
    this._observed = null;
    this._request += 1;
    this._statsRequest += 1;
    this._statsLoading = false;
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
      this._person = ALL_PEOPLE;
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
    if (this._wantsStats()) this._loadStats();
    this._observeMore();
  }

  /** "revision|year" of the statistics the view should show. */
  _statsKey() {
    const year = Number.isInteger(this._year) ? this._year : "all";
    return `${this.data?.revision}|${year}`;
  }

  /** The statistics load while open and shown, for the year chosen, after every change. */
  _wantsStats() {
    if (!this._statsOpen || !this.active || !this.connected || !this.store || !this.data) {
      return false;
    }
    // After the history, so that the year is decided (F-48).
    if (this._year === undefined || this._loading || this._statsLoading) return false;
    return this._statsFor !== this._statsKey();
  }

  async _loadStats() {
    this._statsRequest += 1;
    const request = this._statsRequest;
    const key = this._statsKey();
    const year = Number.isInteger(this._year) ? this._year : ALL_YEARS;
    this._statsFor = key;
    this._statsLoading = true;
    this._statsError = null;
    try {
      const stats = await this.store.historyStats(year);
      if (request !== this._statsRequest) return;
      this._stats = stats;
      this._people = mergePeople(this._people, {
        users: stats.users,
        ids: stats.by_user.map((item) => item.user_id),
      });
    } catch (raw) {
      if (request === this._statsRequest) this._statsError = toInventoryError(raw);
    } finally {
      if (request === this._statsRequest) this._statsLoading = false;
    }
  }

  _toggleStats() {
    this._statsOpen = !this._statsOpen;
    writeStatsOpen(deviceStorage(), this._statsOpen);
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
      person: this._person,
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
      this._learnPeople(result);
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
      this._result = {
        ...page,
        entries: [...result.entries, ...page.entries],
        users: { ...result.users, ...page.users },
      };
      this._learnPeople(page);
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

  /** Remembers the people a page of `history` names (B.8.9). */
  _learnPeople(result) {
    this._people = mergePeople(this._people, {
      users: result.users,
      ids: result.entries.map((entry) => entry.user_id ?? null),
    });
  }

  _setYear(value) {
    this._year = value === "" ? ALL_YEARS : Number(value);
    this._reload();
  }

  /** `value` of the person choice: "*" for all people, "~" for unknown, else an ID. */
  _setPerson(value) {
    this._person = value === "*" ? ALL_PEOPLE : value === "~" ? UNKNOWN_PERSON : value;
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

  /** The person choice next to the year, once two people appear (B.8.9). */
  _renderPerson() {
    const t = this.t;
    if (!showsPeople(this._people) && this._person === ALL_PEOPLE) return nothing;
    const encode = (value) => (value === ALL_PEOPLE ? "*" : value === UNKNOWN_PERSON ? "~" : value);
    const chosen = encode(this._person);
    const choices = personChoices(t, this._people, this._person, localeFor(t.lang));
    return html`<label class="sr-only" for="history-person">${t("history_person")}</label>
      <select
        id="history-person"
        .value=${chosen}
        @change=${(event) => this._setPerson(event.target.value)}
      >
        ${choices.map(
          (choice) =>
            html`<option value=${encode(choice.value)} ?selected=${chosen === encode(choice.value)}>
              ${choice.label}
            </option>`,
        )}
      </select>`;
  }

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
      ${this._renderPerson()}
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

  /** The year in review below the chart (B.8.9), collapsed by default. */
  _renderStats() {
    const t = this.t;
    const year = Number.isInteger(this._year) ? this._year : ALL_YEARS;
    const open = this._statsOpen;
    return html`<section class="card stats">
      <h2>
        <button
          type="button"
          class="stats-toggle"
          aria-expanded=${open ? "true" : "false"}
          aria-controls="stats-body"
          @click=${this._toggleStats}
        >
          <span>${statsTitle(t, year)}</span>${icon(CHEVRON)}
        </button>
      </h2>
      ${open
        ? html`<div
            class="stats-body"
            id="stats-body"
            aria-busy=${this._statsLoading ? "true" : "false"}
          >
            ${this._renderStatsBody()}
          </div>`
        : nothing}
    </section>`;
  }

  _renderStatsBody() {
    const t = this.t;
    const stats = this._stats;
    const failed = this._statsError
      ? html`<p class="stats-state" role="alert">
          <span>${t("stats_load_failed")} ${errorText(t, this._statsError)}</span>
          <button
            type="button"
            class="btn"
            ?disabled=${!this.connected}
            @click=${() => this._loadStats()}
          >
            ${t("retry")}
          </button>
        </p>`
      : nothing;
    if (!stats) {
      return html`${failed}
        ${this._statsError
          ? nothing
          : html`<p class="stats-state secondary">${t("stats_loading")}</p>`}`;
    }
    const drunk = stats.totals?.by_reason?.drunk?.bottles ?? 0;
    const basis = runwayBasis(t, stats.runway);
    return html`
      ${failed}
      <div class="facts">
        <div class="fact average">
          <span class="term">${t("stats_average_price")}</span>
          <span class="figure">${averagePriceText(t, stats.average_value_cents)}</span>
          ${stats.average_value_cents === null && drunk > 0
            ? html`<span class="basis">${t("stats_average_none")}</span>`
            : nothing}
        </div>
        <div class="fact runway">
          <p class="sentence">${runwayText(t, stats.runway)}</p>
          ${basis ? html`<span class="basis">${basis}</span>` : nothing}
        </div>
      </div>
      ${drunk > 0
        ? html`${this._renderTypeBar(stats.by_type)}
            <div class="rankings">
              ${this._renderRanking("regions", t("stats_top_regions"), stats.top_regions)}
              ${this._renderRanking("grapes", t("stats_top_grapes"), stats.top_grapes)}
              ${this._renderRanking("producers", t("stats_top_producers"), stats.top_producers)}
            </div>`
        : html`<p class="stats-state secondary">${t("stats_nothing_drunk")}</p>`}
      ${this._renderBestRated(stats.best_rated)} ${this._renderWho(stats)}
    `;
  }

  _renderTypeBar(byType) {
    const t = this.t;
    const { segments } = typeBar(byType);
    if (segments.length === 0) return nothing;
    const items = segments.map((segment) =>
      t("stats_type_item", {
        type: t(`type_${segment.wine_type}`),
        bottles: t.count("bottles", segment.bottles),
      }),
    );
    return html`<section class="types" aria-labelledby="stats-types">
      <h3 id="stats-types">${t("stats_by_type")}</h3>
      <div class="type-bar" role="img" aria-label=${items.join(", ")}>
        ${segments.map(
          (segment, index) =>
            html`<span
              data-type=${segment.wine_type}
              title=${items[index]}
              style=${styleMap({ flex: `${segment.width} 0 0` })}
            ></span>`,
        )}
      </div>
      <ul class="legend type-legend" aria-hidden="true">
        ${segments.map(
          (segment) =>
            html`<li data-type=${segment.wine_type}>
              <span class="swatch"></span>${t(`type_${segment.wine_type}`)} ${segment.bottles}
            </li>`,
        )}
      </ul>
    </section>`;
  }

  /** A short list with bars: the name, the bottles and a bar relative to the first. */
  _renderRanking(name, title, items, options = {}) {
    const { key = "name", label = (value) => value, people = false } = options;
    const t = this.t;
    const rows = barList(items, key);
    if (rows.length === 0) return nothing;
    return html`<section aria-labelledby="stats-${name}">
      <h3 id="stats-${name}">${title}</h3>
      <ol class="ranking ${people ? "people" : ""}">
        ${rows.map(
          (row) => html`<li>
            <span class="label" title=${label(row.name)}>${label(row.name)}</span>
            <span class="count"
              ><span aria-hidden="true">${row.bottles}</span
              ><span class="sr-only">${t.count("bottles", row.bottles)}</span></span
            >
            <span class="meter" aria-hidden="true"
              ><span style=${styleMap({ width: `${row.share}%` })}></span
            ></span>
          </li>`,
        )}
      </ol>
    </section>`;
  }

  _renderBestRated(bestRated) {
    const t = this.t;
    const items = (bestRated ?? []).filter((item) => Number.isFinite(item?.average));
    if (items.length === 0) return nothing;
    return html`<section aria-labelledby="stats-best">
      <h3 id="stats-best">${t("stats_best_rated")}</h3>
      <ol class="best">
        ${items.map((item) => {
          const average = t("stats_rating_average", {
            average: formatDecimal(item.average, t.lang),
          });
          return html`<li>
            ${bottle(item.wine?.wine_type, "small")}
            <span class="about">
              <span class="name">${wineName(item.wine) || "–"}</span>
              <span class="score">
                <span class="stars" aria-hidden="true">${averageStars(item.average)}</span>
                <span>${average} · ${t.count("stats_ratings", item.ratings ?? 0)}</span>
              </span>
            </span>
          </li>`;
        })}
      </ol>
    </section>`;
  }

  /** Bottles per person, once two people with a user appear (B.8.9). */
  _renderWho(stats) {
    const t = this.t;
    const ids = stats.by_user.map((item) => item.user_id).filter((id) => typeof id === "string");
    if (new Set(ids).size < 2) return nothing;
    const items = stats.by_user.map((item) => ({
      name: item.user_id ?? UNKNOWN_PERSON,
      bottles: item.bottles,
    }));
    return this._renderRanking("who", t("stats_who"), items, {
      label: (id) => personName(t, id, stats.users),
      people: true,
    });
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
    // The first name of who took it, once two people appear (B.8.9).
    const person = showsPeople(this._people)
      ? rowPerson(t, entry.user_id, this._people.users)
      : "";
    const label = [
      day,
      name,
      `${count} ${reason}`,
      person ? t("history_by_person", { person }) : "",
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
            ${person ? html`<span class="person">${person}</span>` : nothing}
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
      ${this._renderChart(result)} ${this._renderStats()} ${this._renderSearch()}
      ${this._renderChips(result.totals)}
      ${isFiltered(filters) || result.entries.length > 0 ? this._renderTools() : nothing}
      <div aria-busy=${this._loading ? "true" : "false"}>${this._renderTimeline(result)}</div>
    `;
  }
}

define("wine-inventory-history-view", WineInventoryHistoryView);

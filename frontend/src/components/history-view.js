// The history view of the panel (spec B.8.8, H2 and H3, and the B.8.9
// revision): period choice, person choice, search, reason chips, CSV export
// and the timeline grouped by month. It reads with `history`; a change signal
// of the store (a new revision in `data`) reloads as many entries as it showed.
// The period is the panel's (kept in the address); a choice asks the panel
// to change it with `wi-period`.
//
// Inputs: `store`, `t`, `data` (its `revision` is the change signal), `active`,
// `dark`, `period`, `direction` and `wine` (all set by the panel), and
// `writable`/`connected`. Outputs: `wi-period` {view, period}, `wi-direction`
// {direction}, `wi-history-wine` (drop the wine chip) and `wi-open`
// {type, wineId, payload} for the reason dialog (withdrawals) or the origin
// dialog (additions). The panel keeps period, direction and wine, because they
// are in the address and survive a view switch; the view keeps what is only a
// filter of this screen (reason, origin type, search, person) and its result.
//
// The panel keeps this element in the page once opened and only hides it, so
// filters and loaded entries survive a switch (F-58); `active` makes it load
// only while shown. A reload caused by a change signal asks for as many entries
// as are shown (`reloadLimits`), so the list does not shrink under the reader
// (F-57). `_request` is raised by every new filter and by closing, so an answer
// to an older request never replaces a newer result.

import { LitElement, css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { DIRECTIONS, entryLine } from "../acquisition.js";
import { downloadText } from "../backup.js";
import { ORIGIN_TYPES, REASONS } from "../consumption.js";
import { currentYear } from "../dates.js";
import { define } from "../define.js";
import { errorText, toInventoryError } from "../errors.js";
import { localeFor } from "../format.js";
import {
  HISTORY_PAGE,
  SEARCH_DELAY_MS,
  dayLabel,
  groupByMonth,
  historyFilters,
  isFiltered,
  isRating,
  monthLabel,
  ratingStars,
  reloadLimits,
} from "../history.js";
import { ICONS, bottle, icon, lookStyles } from "../look.js";
import { panelStyles } from "../panel-styles.js";
import { ALL_TIME, parsePeriod, periodRange } from "../period.js";
import {
  ALL_PEOPLE,
  UNKNOWN_PERSON,
  formatEuros,
  mergePeople,
  personChoices,
  rowPerson,
  showsPeople,
} from "../stats.js";
import { baseStyles, formStyles } from "../styles.js";
import { insightStyles, renderPeriodSelect, wineName } from "./insights.js";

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
    /** "out" (withdrawals) or "in" (additions, B.8.10); set by the panel. */
    direction: { attribute: false },
    _reason: { state: true },
    /** The origin type chosen with the chips of the additions, or "". */
    _type: { state: true },
    _query: { state: true },
    _result: { state: true },
    _loading: { state: true },
    _loadingMore: { state: true },
    _error: { state: true },
    _exporting: { state: true },
    /** The period: "12m", a year or "all" (B.8.9 revision); set by the panel. */
    period: { attribute: false },
    /** null: all people; a user ID; "": entries without a user (B.8.9). */
    _person: { state: true },
    /** Everyone the loaded data named so far: {users, unknown}. */
    _people: { state: true },
  };

  static styles = [
    baseStyles,
    formStyles,
    lookStyles,
    panelStyles,
    insightStyles,
    css`
      .entry .person {
        font-size: 0.8125rem;
        color: var(--wi-text-2);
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

      .dir-switch {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        border: 1px solid var(--wi-divider);
        border-radius: 22px;
        background: var(--wi-card);
      }

      .dir-switch .segment {
        min-width: 0;
        min-height: 44px;
        padding: 0 4px;
        overflow: hidden;
        border: 0;
        border-radius: 21px;
        background: none;
        color: var(--wi-text-2);
        font-weight: 500;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .dir-switch .segment:focus-visible {
        outline-offset: -2px;
      }

      .dir-switch .segment[aria-pressed="true"] {
        background: color-mix(in srgb, var(--wi-primary) 16%, var(--wi-card));
        color: color-mix(in srgb, var(--wi-primary) 75%, var(--wi-text));
      }

      @media (min-width: 871px) {
        .dir-switch {
          align-self: flex-start;
          width: 20rem;
          max-width: 100%;
        }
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
    this.period = ALL_TIME;
    this.direction = "out";
    /** The period and the direction the shown result belongs to. */
    this._periodFor = undefined;
    this._directionFor = undefined;
    this._reason = "";
    this._type = "";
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

  // Reacts to the three filters that come from the panel (wine, period,
  // direction) before the render, so the old result is never shown with the new
  // header. It only resets state and drops the pending request; the load itself
  // starts in `updated` (a request is a side effect and must not run here).
  willUpdate() {
    const wineId = this.wine?.id ?? null;
    if (
      wineId === this._wineFor &&
      this.period === this._periodFor &&
      this.direction === this._directionFor
    ) {
      return;
    }
    const newWine = wineId !== this._wineFor;
    const newDirection = this._directionFor !== undefined && this.direction !== this._directionFor;
    this._wineFor = wineId;
    this._periodFor = this.period;
    this._directionFor = this.direction;
    if (newDirection) {
      // The other log: its chips and its entries do not fit the old result.
      this._reason = "";
      this._type = "";
      this._result = null;
    }
    if (newWine && wineId) {
      // "Show in history" from the editor: this wine, all time (the panel sets
      // the period), with every other filter cleared (F-56, F-67).
      this._reason = "";
      this._type = "";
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

  updated(changed) {
    // After a lost connection the banner goes and the view loads again by
    // itself, keeping the length of the list (F-160); -1 matches no revision.
    if (this._error && changed.has("connected") && this.connected) this._loadedFor = -1;
    // `_loadedFor` is null after a new filter, else a change signal reloads.
    if (this._wantsLoad()) this._reload({ keep: this._result !== null && this._loadedFor !== null });
    this._observeMore();
  }

  /**
   * Loads when shown and the inventory changed since the last load. After a
   * failed load the same revision is not asked again in a loop: the error
   * stays until the connection returns or the data changes.
   */
  _wantsLoad() {
    if (!this.active || !this.connected || !this.store || !this.data) return false;
    if (this._loading) return false;
    if (this._error && this._loadedFor === this.data.revision) return false;
    return this._loadedFor !== this.data.revision;
  }

  _filters() {
    return historyFilters({
      range: periodRange(this.period, this._zone),
      reason: this._reason,
      sourceType: this._type,
      direction: this.direction,
      wineId: this.wine?.id ?? "",
      query: this._sentQuery,
      person: this._person,
    });
  }

  get _incoming() {
    return this.direction === "in";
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
      this._result = result;
      this._learnPeople(result);
    } catch (raw) {
      if (request !== this._request) return;
      this._error = toInventoryError(raw);
    } finally {
      if (request === this._request) this._loading = false;
    }
  }

  /**
   * Appends the next page. It does not raise `_request`, so a filter change or
   * a reload during the call is recognised (request or result differ) and the
   * page is dropped instead of being appended to a different list.
   */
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

  /**
   * Loads older entries once the end of the list comes into view, 400 px ahead
   * (F-57). Called after every update because the "more" button comes and
   * goes with the list; the observer follows the current one. Without
   * `IntersectionObserver` the button still works by hand.
   */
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

  /** Asks the panel for another period; it comes back as `period`. */
  _setPeriod(value) {
    const period = parsePeriod(value, currentYear(this._zone));
    if (period === null || period === this.period) return;
    this.dispatchEvent(
      new CustomEvent("wi-period", {
        detail: { view: "history", period },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** `value` of the person choice: "*" for all people, "~" for unknown, else an ID. */
  _setPerson(value) {
    this._person = value === "*" ? ALL_PEOPLE : value === "~" ? UNKNOWN_PERSON : value;
    this._reload();
  }

  /** Asks the panel for the other log; it comes back as `direction`. */
  _setDirection(direction) {
    if (direction === this.direction) return;
    this.dispatchEvent(
      new CustomEvent("wi-direction", {
        detail: { direction },
        bubbles: true,
        composed: true,
      }),
    );
  }

  _setType(type) {
    if (type === this._type) return;
    this._type = type;
    this._reload();
  }

  _setReason(reason) {
    if (reason === this._reason) return;
    this._reason = reason;
    this._reload();
  }

  // The text is kept at once, the request follows after a pause, and only if
  // the trimmed text differs from the one last sent.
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

  // The payload carries the log's revision the list was read at, so a save
  // from the dialog gives `conflict` if the log changed since (F-156).
  _open(entry) {
    this._lastOpened = entry.id;
    this.dispatchEvent(
      new CustomEvent("wi-open", {
        detail: {
          type: this._incoming ? "origin" : "reason",
          wineId: entry.wine_id,
          payload: { entry, revision: this._result?.revision, deletable: true },
        },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /**
   * Called by the panel when a dialog opened from here closes (it checks for
   * this method; see `_closeDialog`). The entry's row may have moved or gone,
   * so the focus falls back to the first control of the view.
   */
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

  /**
   * The person choice next to the period, once the loaded data names two
   * different people (F-63). It stays while a person is chosen, otherwise a
   * filter could not be taken off again. The values "*" and "~" encode "all"
   * and "unknown", since an option value cannot be null or an empty ID.
   */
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

  /** The period and, once two people appear, the person (B.8.9 revision). */
  _renderPeriodRow(years) {
    return html`<div class="period-row">
      ${renderPeriodSelect(this.t, {
        id: "history-period",
        period: this.period,
        years,
        current: currentYear(this._zone),
        onChange: (value) => this._setPeriod(value),
      })}
      ${this._renderPerson()}
    </div>`;
  }

  /** The switch Withdrawals | Additions (B.8.10). */
  _renderDirection() {
    const t = this.t;
    return html`<div class="dir-switch" role="group" aria-label=${t("dir_label")}>
      ${DIRECTIONS.map(
        (direction) => html`<button
          type="button"
          class="segment dir-${direction}"
          aria-pressed=${this.direction === direction ? "true" : "false"}
          @click=${() => this._setDirection(direction)}
        >
          ${t(`dir_${direction}`)}
        </button>`,
      )}
    </div>`;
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
          placeholder=${t(this._incoming ? "history_in_search_placeholder" : "history_search_placeholder")}
          autocomplete="off"
          enterkeyhint="search"
          .value=${this._query}
          @input=${(event) => this._onSearch(event.target.value)}
        />
      </div>
    </div>`;
  }

  _renderChips(totals) {
    if (this._incoming) return this._renderTypeChips(totals);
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

  /** The chips of the additions: All and the three origin types with their bottles. */
  _renderTypeChips(totals) {
    const t = this.t;
    const byType = totals?.by_type ?? {};
    const count = (type) => byType[type] ?? 0;
    const all = ORIGIN_TYPES.reduce((sum, type) => sum + count(type), 0);
    const chip = (type, label, number) =>
      html`<button
        type="button"
        class="chip"
        data-origin=${type || nothing}
        aria-pressed=${this._type === type ? "true" : "false"}
        @click=${() => this._setType(type)}
      >
        ${type ? html`<span class="swatch"></span>` : nothing}<span>${label}</span><span class="chip-count">${number}</span>
      </button>`;
    return html`<div class="chips" role="group" aria-label=${t("history_in_types")}>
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
      ${ORIGIN_TYPES.map((type) => chip(type, t(`origin_type_${type}`), count(type)))}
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

  /** A row of the additions: "6 × bought · Shop · €11.90", "1 × from Anna" (B.8.10). */
  _renderAddition(entry) {
    const t = this.t;
    const locale = localeFor(t.lang);
    const wine = entry.wine ?? {};
    const name = wineName(wine) || "–";
    const day = dayLabel(entry.at, locale, this._zone);
    const text = entryLine(t, entry, (cents) => formatEuros(cents, t.lang));
    const person = showsPeople(this._people)
      ? rowPerson(t, entry.user_id, this._people.users)
      : "";
    const afterwards = entry.stock_neutral ? t("origin_afterwards") : "";
    const label = [
      day,
      name,
      text,
      afterwards,
      person ? t("history_by_person", { person }) : "",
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
        aria-label=${t("history_in_entry_open", { entry: label })}
        ?disabled=${!this.writable}
        @click=${() => this._open(entry)}
      >
        <span class="day">${day}</span>
        ${bottle(wine.wine_type, "small")}
        <span class="text">
          <span class="name">${name}</span>
          <span class="line">
            <span>${text}</span>
            ${afterwards ? html`<span class="archived">${afterwards}</span>` : nothing}
            ${wine.archived ? html`<span class="archived">${t("history_archived")}</span>` : nothing}
            ${person ? html`<span class="person">${person}</span>` : nothing}
          </span>
          ${entry.note ? html`<span class="note">${entry.note}</span>` : nothing}
        </span>
      </button>
    </li>`;
  }

  // One row is one button. The visible text is split over several spans, so
  // `aria-label` holds the whole entry as one sentence (day, wine, count and
  // reason, person, rating, note) for screen readers.
  _renderEntry(entry) {
    if (this._incoming) return this._renderAddition(entry);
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

  /**
   * Entries grouped by month in the time zone of Home Assistant (F-47). The
   * month totals come from the server (`result.months`), not from the loaded
   * entries, so the figure is right while only part of the month is loaded.
   * Both lists are keyed, so rows keep their DOM (and focus) across reloads.
   */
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
    const direction = this._renderDirection();
    if (!result) {
      if (this._error) return html`${direction}${this._renderError()}`;
      return html`${direction}<p class="empty secondary">${t("history_loading")}</p>`;
    }
    const filters = this._filters();
    // Without any entry in the log only the invitation shows: there is nothing
    // to filter yet (F-55). A wine chip keeps the view, so it can be removed.
    if (result.years.length === 0 && !this.wine) {
      return html`${direction}${this._renderError()}
        <div class="invite history-empty">
          ${bottle("red")}
          <p class="invite-title">${t(this._incoming ? "history_in_empty" : "history_empty")}</p>
        </div>`;
    }
    return html`
      ${direction} ${this._renderError()} ${this._renderPeriodRow(result.years)}
      ${this._renderSearch()}
      ${this._renderChips(result.totals)}
      ${isFiltered(filters) || result.entries.length > 0 ? this._renderTools() : nothing}
      <div aria-busy=${this._loading ? "true" : "false"}>${this._renderTimeline(result)}</div>
    `;
  }
}

define("wine-inventory-history-view", WineInventoryHistoryView);

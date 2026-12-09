// The Review view (spec B.8.9, revision): what was consumed in a period, from
// `history_stats` with `start`/`end`. Tiles, bottles per month (or per year
// for all time), by type, top lists, best rated and who. The period is the
// panel's (kept in the address); a choice asks for another with `wi-period`.
//
// Inputs: `store`, `t`, `data`, `connected`, `active`, `dark` and `period`, all
// set by the panel, which keeps the view in the page once opened and hides it
// while another is shown (F-96). Output: `wi-period` {view: "review", period}.
// Like the history view it loads only while `active`, and it loads again when
// the inventory revision, the period or the day changes, which is `_key()`:
// "Last 12 months" and "{year} to date" end today (F-92), so a new day moves them
// without any signal from the server. `_request` drops answers of older loads.

import { LitElement, html, nothing } from "lit";
import { currentYear, today } from "../dates.js";
import { define } from "../define.js";
import { errorText, toInventoryError } from "../errors.js";
import { ALL_YEARS, chartData, monthBars } from "../history.js";
import { lookStyles } from "../look.js";
import { panelStyles } from "../panel-styles.js";
import { ALL_TIME, LAST_12_MONTHS, parsePeriod, periodMonths, periodRange } from "../period.js";
import { averagePriceText } from "../stats.js";
import { baseStyles, formStyles } from "../styles.js";
import {
  insightStyles,
  renderAdditions,
  renderBestRated,
  renderPeriodSelect,
  renderRanking,
  renderReasonChart,
  renderReasonTiles,
  renderStackBar,
  renderWho,
} from "./insights.js";

class WineInventoryReviewView extends LitElement {
  static properties = {
    store: { attribute: false },
    t: { attribute: false },
    data: { attribute: false },
    connected: { type: Boolean },
    /** Shown; while hidden the view does not load. */
    active: { type: Boolean },
    dark: { type: Boolean, reflect: true },
    /** "12m", a year or "all"; set by the panel. */
    period: { attribute: false },
    _stats: { state: true },
    _years: { state: true },
    _loading: { state: true },
    _error: { state: true },
  };

  static styles = [baseStyles, formStyles, lookStyles, panelStyles, insightStyles];

  constructor() {
    super();
    this.active = false;
    this.dark = false;
    this.period = LAST_12_MONTHS;
    this._stats = null;
    this._years = [];
    this._loading = false;
    this._error = null;
    /** "revision|period|today" the shown answer was requested for. */
    this._loadedFor = null;
    this._request = 0;
  }

  disconnectedCallback() {
    this._request += 1;
    this._loading = false;
    super.disconnectedCallback();
  }

  get _zone() {
    return this.store?.timeZone;
  }

  /** Changes with the inventory, the period and the day (12 months and "to date" move). */
  _key() {
    return `${this.data?.revision}|${this.period}|${today(this._zone)}`;
  }

  updated(changed) {
    if (!this.active || !this.connected || !this.store || !this.data || this._loading) return;
    // After a lost connection the banner goes and the view loads again by itself (F-160).
    if (this._error && changed.has("connected")) this._loadedFor = null;
    if (this._error && this._loadedFor === this._key()) return;
    if (this._loadedFor !== this._key()) this._load();
  }

  async _load() {
    this._request += 1;
    const request = this._request;
    this._loadedFor = this._key();
    this._loading = true;
    this._error = null;
    try {
      const [years, stats] = await Promise.all([
        // The period choice needs the years of both logs (F-159); a failure
        // keeps the years known so far and does not fail the whole view.
        this.store.historyYears().catch(() => this._years),
        this.store.historyStats(periodRange(this.period, this._zone)),
      ]);
      if (request !== this._request) return;
      this._years = years;
      this._stats = stats;
    } catch (raw) {
      if (request === this._request) this._error = toInventoryError(raw);
    } finally {
      if (request === this._request) this._loading = false;
    }
  }

  _setPeriod(value) {
    const period = parsePeriod(value, currentYear(this._zone));
    if (period === null || period === this.period) return;
    this.dispatchEvent(
      new CustomEvent("wi-period", {
        detail: { view: "review", period },
        bubbles: true,
        composed: true,
      }),
    );
  }

  _renderChart(stats) {
    const t = this.t;
    if (!Array.isArray(stats.months)) return nothing;
    if (this.period === ALL_TIME) {
      const bars = chartData({ year: ALL_YEARS, months: stats.months, years: this._years });
      return renderReasonChart(t, bars, { title: t("history_chart_years"), perYear: true });
    }
    const bars = monthBars(periodMonths(this.period, this._zone), stats.months);
    return renderReasonChart(t, bars, { title: t("review_chart_months") });
  }

  /** The consumption, then the additions of the period (B.8.10). */
  _renderBody(stats) {
    return html`${this._renderConsumption(stats)}
    ${stats.additions ? renderAdditions(this.t, stats.additions) : nothing}`;
  }

  _renderConsumption(stats) {
    const t = this.t;
    if (!(stats.totals?.bottles > 0)) {
      return html`<p class="empty-period">${t("review_empty")}</p>`;
    }
    return html`
      ${renderReasonTiles(t, stats.totals, averagePriceText(t, stats.average_value_cents))}
      ${this._renderChart(stats)}
      <div class="cards">
        ${renderStackBar(t, {
          id: "review-types",
          title: t("stats_by_type"),
          items: stats.by_type.map((item) => ({ key: item.wine_type, bottles: item.bottles })),
          attribute: "type",
          label: (type) => t(`type_${type}`),
        })}
        ${renderRanking(t, { id: "review-regions", title: t("stats_top_regions"), items: stats.top_regions })}
        ${renderRanking(t, { id: "review-grapes", title: t("stats_top_grapes"), items: stats.top_grapes })}
        ${renderRanking(t, {
          id: "review-producers",
          title: t("stats_top_producers"),
          items: stats.top_producers,
        })}
        ${renderBestRated(t, stats.best_rated)} ${renderWho(t, stats)}
      </div>
    `;
  }

  render() {
    const t = this.t;
    if (!t) return nothing;
    const stats = this._stats;
    return html`
      <div class="period-row">
        ${renderPeriodSelect(t, {
          id: "review-period",
          period: this.period,
          years: this._years,
          current: currentYear(this._zone),
          onChange: (value) => this._setPeriod(value),
        })}
      </div>
      ${this._error
        ? html`<div class="notice error banner" role="alert">
            <span>${t("review_load_failed")} ${errorText(t, this._error)}</span>
            <button
              type="button"
              class="btn"
              ?disabled=${!this.connected}
              @click=${() => this._load()}
            >
              ${t("retry")}
            </button>
          </div>`
        : nothing}
      <div class="review" aria-busy=${this._loading ? "true" : "false"}>
        ${stats
          ? this._renderBody(stats)
          : this._error
            ? nothing
            : html`<p class="empty secondary">${t("stats_loading")}</p>`}
      </div>
    `;
  }
}

define("wine-inventory-review-view", WineInventoryReviewView);

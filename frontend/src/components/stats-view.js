// The Statistics view (spec B.8.9, revision): the current stock, computed in
// the panel from `list`, plus the runway from `history_stats`. No period.
//
// Inputs: `store`, `t`, `data`, `connected`, `active`, `dark`, `hass` and
// `climate` (the setup from the store). No outputs. The stock figures are pure
// functions of `data.wines` (`stock-stats.js`), so they need no request and
// follow every reload; only the runway and the climate chart are fetched, and
// only while `active` (F-96). The view is kept in the page once opened.
//
// The cellar climate block (B.8.13) mixes two sources on purpose. The live
// tiles and the warning come from `hass.states` (they must be current without
// a request); the chart comes from the recorder history, fetched when the view
// opens or the period or the sensors change, never on each `hass` update (which
// is several times a second). The chosen period is kept per device in
// `localStorage`, since a phone and a wall tablet may want different ones.

import { LitElement, html, nothing, svg } from "lit";
import {
  RANGES,
  RANGE_NAMES,
  analyzeSeries,
  buildChart,
  convertTemperature,
  formatRange,
  formatValue,
  isConfigured,
  liveClimate,
  parseHistory,
  readRange,
  sinceTexts,
  tileAlert,
  tileDetail,
  whenText,
  writeRange,
} from "../climate.js";
import { climateStyles } from "../climate-styles.js";
import { today } from "../dates.js";
import { define } from "../define.js";
import { formatEurosRounded, localeFor } from "../format.js";
import { bottle, lookStyles } from "../look.js";
import { panelStyles } from "../panel-styles.js";
import { runwayBasis, runwayText } from "../stats.js";
import { NO_PLACE, stockStatistics } from "../stock-stats.js";
import { baseStyles, formStyles } from "../styles.js";
import { insightStyles, renderRanking, renderStackBar, valueText, wineName } from "./insights.js";

class WineInventoryStatsView extends LitElement {
  static properties = {
    store: { attribute: false },
    t: { attribute: false },
    data: { attribute: false },
    connected: { type: Boolean },
    active: { type: Boolean },
    dark: { type: Boolean, reflect: true },
    hass: { attribute: false },
    climate: { attribute: false },
    _runway: { state: true },
    _range: { state: true },
    _history: { state: true },
    _warningPending: { state: true },
  };

  static styles = [baseStyles, formStyles, lookStyles, panelStyles, insightStyles, climateStyles];

  constructor() {
    super();
    this.active = false;
    this.dark = false;
    /** The chosen period of the climate chart, kept per device (B.8.13). */
    this._range = readRange(globalThis.localStorage);
    /** Analysed history, {failed: true} or null while it is loading. */
    this._history = null;
    this._historyKey = null;
    this._historyRequest = 0;
    this._historyFailed = false;
    /** The state the warning switch was just set to, until the answer is in. */
    this._warningPending = null;
    /** `runway` of `history_stats`, or null until it is loaded or when it failed. */
    this._runway = null;
    /** "revision|today" the runway was requested for. */
    this._runwayFor = null;
    this._runwayFailed = false;
    this._request = 0;
  }

  disconnectedCallback() {
    this._request += 1;
    this._historyRequest += 1;
    super.disconnectedCallback();
  }

  updated(changed) {
    this._updateHistory(changed);
    if (!this.active || !this.connected || !this.store || !this.data) return;
    // A runway that failed is asked for again after a lost connection (F-160).
    if (this._runwayFailed && changed.has("connected")) this._runwayFor = null;
    const key = `${this.data.revision}|${today(this.store.timeZone)}`;
    if (key !== this._runwayFor) this._loadRunway(key);
  }

  /** The runway is a side figure: a failure leaves its card out, the rest stays (F-95). */
  async _loadRunway(key) {
    this._runwayFor = key;
    this._request += 1;
    const request = this._request;
    try {
      const stats = await this.store.historyStats({});
      if (request === this._request) {
        this._runway = stats.runway;
        this._runwayFailed = false;
      }
    } catch {
      if (request === this._request) {
        this._runway = null;
        this._runwayFailed = true;
      }
    }
  }

  // -------------------------------------------------------------------------
  // Cellar climate (B.8.13)

  /**
   * The history is fetched when the view opens and when the period or the
   * sensors change, not with every update of `hass`; a failed fetch is tried
   * again after a lost connection.
   */
  _updateHistory(changed) {
    if (changed.has("active") && !this.active) this._historyKey = null;
    if (!this.active || !this.connected || !this.store || !isConfigured(this.climate)) return;
    if (this._historyFailed && changed.has("connected")) this._historyKey = null;
    const key = `${this._range}|${this.climate.temperature_entity}|${this.climate.humidity_entity}`;
    if (key !== this._historyKey) this._loadHistory(key);
  }

  async _loadHistory(key) {
    this._historyKey = key;
    this._historyRequest += 1;
    const request = this._historyRequest;
    const range = this._range;
    const config = this.climate;
    const nowMs = Date.now();
    this._history = null;
    const live = liveClimate(this.hass, config);
    try {
      const ids = [config.temperature_entity, config.humidity_entity].filter(Boolean);
      const raw = await this.store.climateHistory(ids, nowMs - RANGES[range]);
      if (request !== this._historyRequest) return;
      const tile = live.tiles.temperature;
      const convert = (value) => convertTemperature(value, tile.sensorUnit, tile.unit);
      const series = (id, convertValue) =>
        analyzeSeries(parseHistory(raw, id, convertValue), range, nowMs);
      this._history = {
        range,
        nowMs,
        temperature: series(config.temperature_entity, convert),
        humidity: config.humidity_entity ? series(config.humidity_entity) : null,
      };
      this._historyFailed = false;
    } catch {
      if (request !== this._historyRequest) return;
      this._history = { failed: true };
      this._historyFailed = true;
    }
  }

  _setRange(range) {
    if (range === this._range || !RANGE_NAMES.includes(range)) return;
    this._range = range;
    writeRange(globalThis.localStorage, range);
  }

  /**
   * Switches the climate warning (B.8.13). `_warningPending` shows the new
   * position at once and blocks a second press until the answer is in, so the
   * switch never flips back and forth while the entity state is on its way.
   */
  async _toggleWarning(on) {
    if (this._warningPending !== null) return;
    this._warningPending = on;
    try {
      await this.store.setClimateWarning(on);
    } catch (error) {
      this.store.showError(error);
    } finally {
      this._warningPending = null;
    }
  }

  _renderClimateTile(tile, live, context) {
    const t = this.t;
    const word = t(`climate_status_${tile.status}`);
    // A symbol and a word besides the colour: status is never only a colour (B.6).
    const icons = { in_range: "✓", too_warm: "▲", too_humid: "▲", too_cold: "▼", too_dry: "▼", no_data: "?" };
    const kind = tile.status === "in_range" ? "ok" : tile.status === "no_data" ? "" : "out";
    return html`<div class="tile climate-tile ${tileAlert(tile, live.problem) ? "alert" : ""}">
      <span class="term">${t(`climate_${tile.kind}`)}</span>
      <span class="number">
        ${tile.value === null ? "–" : formatValue(tile.kind, tile.value, tile.unit, t.lang)}
      </span>
      <span class="sub">${tileDetail(t, tile, live, this.climate, context)}</span>
      <span class="climate-chip ${kind}"
        ><span aria-hidden="true">${icons[tile.status]}</span> ${word}</span
      >
    </div>`;
  }

  // The chart is an SVG with `role="img"`, so its text alternative is one
  // sentence (period, minimum, maximum, target range) built in `aria-label`;
  // the numbers below it repeat the extremes for everyone else.
  _renderClimateChart(live, context) {
    const t = this.t;
    const config = this.climate;
    const history = this._history;
    const analysis = history?.temperature;
    const lang = t.lang;
    const unit = config.temperature_unit;
    let body;
    let footer = nothing;
    if (history === null) {
      body = html`<p class="climate-empty" role="status">${t("climate_loading")}</p>`;
    } else {
      const chart = history.failed
        ? null
        : buildChart(
            analysis,
            { min: config.temperature_min, max: config.temperature_max },
            { timeZone: context.timeZone, lang },
          );
      if (!chart) {
        body = html`<p class="climate-empty" role="status">${t("climate_no_history")}</p>`;
      } else {
        const alert = tileAlert(live.tiles.temperature, live.problem);
        const { extremes } = analysis;
        const label = t("climate_chart_summary", {
          period: t(`climate_period_${history.range === "7d" ? "7d" : "24h"}`),
          min: formatValue("temperature", extremes.min, unit, lang),
          max: formatValue("temperature", extremes.max, unit, lang),
          range: formatRange(config.temperature_min, config.temperature_max, unit, lang),
        });
        body = html`<svg
          class="climate-svg ${alert ? "alert" : ""}"
          viewBox="0 0 ${chart.width} ${chart.height}"
          role="img"
          aria-label=${label}
        >
          ${svg`<rect class="band" x=${chart.plot.left} y=${chart.band.y}
            width=${chart.plot.right - chart.plot.left} height=${chart.band.height}></rect>`}
          ${chart.yLabels.map(
            (item) => svg`<line class="band-line" x1=${chart.plot.left} x2=${chart.plot.right}
              y1=${item.y} y2=${item.y}></line>
              <text x=${chart.plot.left - 4} y=${item.y + 3.5} text-anchor="end">${item.text}</text>`,
          )}
          ${chart.area ? svg`<path class="spread" d=${chart.area}></path>` : nothing}
          ${chart.line ? svg`<path class="series" d=${chart.line}></path>` : nothing}
          ${chart.xLabels.map(
            (item) => svg`<text x=${item.x} y=${chart.height - 5} text-anchor=${item.anchor}>${item.text}</text>`,
          )}
        </svg>`;
        const when = whenText(t, analysis.from, history.nowMs, context.timeZone);
        const humidity = history.humidity?.extremes;
        footer = html`<div class="climate-extremes">
            <span
              >${t("climate_min_max", {
                min: formatValue("temperature", extremes.min, unit, lang),
                max: formatValue("temperature", extremes.max, unit, lang),
              })}</span
            >
            <span>${t(`climate_from_${history.range === "7d" ? "7d" : "24h"}`, { when })}</span>
          </div>
          ${humidity
            ? html`<div class="climate-extremes">
                <span
                  >${t("climate_humidity_min_max", {
                    min: formatValue("humidity", humidity.min, "%", lang),
                    max: formatValue("humidity", humidity.max, "%", lang),
                  })}</span
                >
              </div>`
            : nothing}`;
      }
    }
    return html`<section class="card panel-card climate-chart" aria-label=${t("climate_temperature")}>
      <div class="top">
        <span class="title">${t("climate_temperature")}</span>
        <div class="climate-range" role="group" aria-label=${t("climate_range_label")}>
          ${RANGE_NAMES.map(
            (range) => html`<button
              type="button"
              aria-pressed=${this._range === range ? "true" : "false"}
              @click=${() => this._setRange(range)}
            >
              ${t(`climate_range_${range}`)}
            </button>`,
          )}
        </div>
      </div>
      ${body} ${footer}
    </section>`;
  }

  _renderClimateSwitch(live) {
    const t = this.t;
    const config = this.climate;
    if (!config.warning_entity) return nothing;
    const on = this._warningPending ?? live.warningOn ?? true;
    const sub =
      config.delay_minutes > 0
        ? config.delay_minutes === 1
          ? t("climate_warning_sub_one")
          : t("climate_warning_sub", { minutes: config.delay_minutes })
        : t("climate_warning_sub_now");
    return html`<button
      type="button"
      class="climate-switch"
      role="switch"
      aria-checked=${on ? "true" : "false"}
      ?disabled=${!this.connected || this._warningPending !== null}
      @click=${() => this._toggleWarning(!on)}
    >
      <span class="label">${t("climate_warning")}<span class="sub">${sub}</span></span>
      <span class="track" aria-hidden="true"></span>
    </button>`;
  }

  /** The block *Cellar climate*, only while the climate is configured. */
  _renderClimate() {
    const config = this.climate;
    if (!isConfigured(config)) return nothing;
    const live = liveClimate(this.hass, config);
    if (!live) return nothing;
    const t = this.t;
    const context = { nowMs: Date.now(), timeZone: this.store?.timeZone };
    const warningOff = (this._warningPending ?? live.warningOn) === false;
    const problem = live.problem;
    const since =
      problem?.on && problem.reason && !warningOff
        ? sinceTexts(t, problem, config, context)
        : null;
    return html`<section class="climate" aria-labelledby="stats-climate">
      <h2 id="stats-climate">${t("climate_title")}</h2>
      <div class="climate-tiles">
        ${this._renderClimateTile(live.tiles.temperature, live, context)}
        ${live.tiles.humidity ? this._renderClimateTile(live.tiles.humidity, live, context) : nothing}
      </div>
      ${since
        ? html`<p class="climate-note alert" role="status">
            <span aria-hidden="true">⚠</span><span>${since.line} ${since.hint ?? ""}</span>
          </p>`
        : nothing}
      ${this._renderClimateChart(live, context)} ${this._renderClimateSwitch(live)}
      ${warningOff
        ? html`<p class="climate-note" role="status">
            <span aria-hidden="true">🔕</span><span>${t("climate_warning_off")}</span>
          </p>`
        : nothing}
      <p class="climate-hint">${t("climate_warning_hint")}</p>
    </section>`;
  }

  _renderTiles(stats) {
    const t = this.t;
    const totals = { bottles: stats.bottles, value_cents: stats.value_cents, unvalued: stats.unvalued };
    return html`<section class="tiles stock-tiles" aria-label=${t("stats_tiles")}>
      <div class="tile">
        <span class="term">${t("summary_bottles")}</span>
        <span class="number">${stats.bottles}</span>
        ${stats.reserved > 0
          ? html`<span class="sub">${t("summary_reserved", { count: stats.reserved })}</span>`
          : nothing}
      </div>
      <div class="tile">
        <span class="term">${t("stats_wines")}</span>
        <span class="number">${stats.wines}</span>
      </div>
      <div class="tile value">
        <span class="term">${t("summary_value")}</span>
        <span class="number">${valueText(t, totals, formatEurosRounded)}</span>
        ${stats.unvalued > 0
          ? html`<span class="sub">${t("value_unvalued", { count: stats.unvalued })}</span>`
          : nothing}
      </div>
    </section>`;
  }

  _renderRunway() {
    const t = this.t;
    if (!this._runway) return nothing;
    const basis = runwayBasis(t, this._runway);
    return html`<section class="card panel-card wide" aria-labelledby="stats-runway">
      <h2 id="stats-runway">${t("stats_runway_title")}</h2>
      <p class="sentence">${runwayText(t, this._runway)}</p>
      ${basis ? html`<span class="hint">${basis}</span>` : nothing}
    </section>`;
  }

  _vintageLabel(name) {
    const t = this.t;
    if (name === "non_vintage") return t("stats_vintage_non_vintage");
    if (name === "unknown") return t("stats_vintage_unknown");
    return t("stats_decade", { decade: name });
  }

  _renderReservations(stats) {
    const t = this.t;
    if (stats.reservations.length === 0) return nothing;
    return html`<section class="card panel-card wide" aria-labelledby="stats-reservations">
      <h2 id="stats-reservations">${t("stats_reservations")}</h2>
      <ul class="reservations">
        ${stats.reservations.map(
          (item) => html`<li>
            ${bottle(item.wine_type, "small")}
            <span class="about">
              <span class="name">${wineName(item)}</span>
              <span class="hint">
                ${t("stats_reserved_of", { count: item.reserved, quantity: item.quantity })}
              </span>
              ${item.note ? html`<span class="note">${item.note}</span>` : nothing}
            </span>
          </li>`,
        )}
      </ul>
    </section>`;
  }

  render() {
    const t = this.t;
    if (!t || !this.data) return nothing;
    // Computed on every render. That is cheap enough because the panel renders
    // again only when a value it shows has changed (`viewKey` in the panel),
    // not on every state change of Home Assistant.
    const stats = stockStatistics(this.data.wines, localeFor(t.lang));
    // Without bottles only the climate and the runway card show (F-95); the
    // climate does not depend on the stock.
    if (stats.bottles === 0) {
      return html`${this._renderClimate()}
        <p class="empty-period">${t("stats_runway_empty")}</p>
        <div class="cards">${this._renderRunway()}</div>`;
    }
    return html`
      ${this._renderClimate()} ${this._renderTiles(stats)}
      <div class="cards">
        ${renderStackBar(t, {
          id: "stats-maturity",
          title: t("stats_by_maturity"),
          items: stats.maturity.map((item) => ({ key: item.status, bottles: item.bottles })),
          attribute: "status",
          label: (status) => t(`status_${status}`),
        })}
        ${renderStackBar(t, {
          id: "stats-types",
          title: t("stats_stock_by_type"),
          items: stats.by_type.map((item) => ({ key: item.wine_type, bottles: item.bottles })),
          attribute: "type",
          label: (type) => t(`type_${type}`),
        })}
        ${stats.has_countries
          ? renderRanking(t, { id: "stats-countries", title: t("stats_countries"), items: stats.countries })
          : nothing}
        ${renderRanking(t, { id: "stats-regions", title: t("stats_regions"), items: stats.regions })}
        ${renderRanking(t, {
          id: "stats-vintages",
          title: t("stats_vintages"),
          items: stats.vintages.map((item) => ({
            name: item.kind === "decade" ? item.decade : item.kind,
            bottles: item.bottles,
          })),
          label: (name) => this._vintageLabel(name),
        })}
        ${renderRanking(t, {
          id: "stats-places",
          title: t("stats_places"),
          items: stats.places,
          label: (name) => (name === NO_PLACE ? t("location_none") : name),
        })}
        ${this._renderReservations(stats)} ${this._renderRunway()}
      </div>
    `;
  }
}

define("wine-inventory-stats-view", WineInventoryStatsView);

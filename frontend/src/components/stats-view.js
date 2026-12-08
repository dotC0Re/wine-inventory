// The Statistics view (spec B.8.9, revision): the current stock, computed in
// the panel from `list`, plus the runway from `history_stats`. No period.

import { LitElement, html, nothing } from "lit";
import { define } from "../define.js";
import { formatEurosRounded, localeFor } from "../format.js";
import { today } from "../history.js";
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
    _runway: { state: true },
  };

  static styles = [baseStyles, formStyles, lookStyles, panelStyles, insightStyles];

  constructor() {
    super();
    this.active = false;
    this.dark = false;
    /** `runway` of `history_stats`, or null until it is loaded or when it failed. */
    this._runway = null;
    /** "revision|today" the runway was requested for. */
    this._runwayFor = null;
    this._runwayFailed = false;
    this._request = 0;
  }

  disconnectedCallback() {
    this._request += 1;
    super.disconnectedCallback();
  }

  updated(changed) {
    if (!this.active || !this.connected || !this.store || !this.data) return;
    // A runway that failed is asked for again after a lost connection (F-160).
    if (this._runwayFailed && changed.has("connected")) this._runwayFor = null;
    const key = `${this.data.revision}|${today(this.store.timeZone)}`;
    if (key !== this._runwayFor) this._loadRunway(key);
  }

  /** The runway is a side figure: a failure leaves its card out (F-90). */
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
    const stats = stockStatistics(this.data.wines, localeFor(t.lang));
    if (stats.bottles === 0) {
      return html`<p class="empty-period">${t("stats_runway_empty")}</p>
        <div class="cards">${this._renderRunway()}</div>`;
    }
    return html`
      ${this._renderTiles(stats)}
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

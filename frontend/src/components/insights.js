// What the Statistics and Review views share (spec B.8.9, revision): the
// period choice, tiles, the stacked bars, the month chart, short ranked lists,
// best rated and who. Plain SVG and CSS, no library. Render functions take
// the translator and plain data; the views own loading and state.
//
// No element is defined here: these are functions that return templates, so
// they render into the shadow root of the view that calls them and pick up its
// styles (`insightStyles`, which each view includes). The `id` passed to a
// section is its heading id for `aria-labelledby`, and must be unique within
// one view. Charts are not interactive. Each month bar, and each stacked bar
// as a whole, is an element with `role="img"` and a full text (period,
// bottles, reasons); the drawn parts are `aria-hidden`, so a screen reader
// hears one sentence per bar instead of a list of fragments. Colour is never
// the only carrier (B.6): every legend and tooltip also names the reason, type
// or status in words.

import { css, html, nothing, svg } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { ORIGIN_TYPES, REASONS } from "../consumption.js";
import { localeFor } from "../format.js";
import { monthLabel, shortMonthLabel } from "../history.js";
import { bottle } from "../look.js";
import { periodChoices, periodLabel } from "../period.js";
import {
  UNKNOWN_PERSON,
  averagePriceText,
  averageStars,
  barList,
  formatDecimal,
  personName,
  typeBar,
} from "../stats.js";

/** Short name of a wine as `history` sends it. */
export function wineName(wine) {
  if (!wine) return "";
  return wine.vintage ? `${wine.name} ${wine.vintage}` : wine.name;
}

export const insightStyles = css`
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
    /* Origin colours of the additions (B.8.10); "other" shares the reason's ochre. */
    --wi-origin-bought: #23806e;
    --wi-origin-gift: #b23f7d;
    --wi-origin-other: var(--wi-reason-other);
  }

  :host([hidden]) {
    display: none;
  }

  :host([dark]) {
    --wi-reason-drunk: #d9485f;
    --wi-reason-gifted: #338ced;
    --wi-reason-other: #d28e05;
    --wi-origin-bought: #3aa38e;
    --wi-origin-gift: #d45e9e;
  }

  .period-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .period-row select {
    width: auto;
    min-width: 9rem;
    max-width: 100%;
    border-radius: 22px;
    padding-inline: 16px;
  }

  /* A card of one figure or list, with a small heading. */
  .panel-card {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
  }

  .panel-card h2,
  .panel-card h3 {
    margin: 0;
    font-size: 0.8125rem;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--wi-text-2);
  }

  .cards {
    display: grid;
    gap: 12px;
  }

  @media (min-width: 720px) {
    .cards {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .cards .wide {
      grid-column: 1 / -1;
    }
  }

  .review {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .sentence {
    margin: 0;
  }

  /* Statistics: bottles and wines side by side, the value below on phones. */
  .tiles.stock-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (min-width: 560px) {
    .tiles.stock-tiles {
      grid-template-columns: repeat(2, minmax(0, 1fr)) minmax(0, 1.5fr);
    }
  }

  /* Additions of the Review (B.8.10): a heading, tiles and two lists. */
  .additions {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .additions > h2 {
    margin: 8px 0 0;
    font-size: 1rem;
    font-weight: 500;
  }

  .additions .empty-period {
    padding: 8px 0;
  }

  .empty-period {
    margin: 0;
    padding: 24px 0;
    text-align: center;
    color: var(--wi-text-2);
  }

  /* Maturity bar: the status colours of the labels (look.js). */
  [data-status="ready"] {
    --wi-type: var(--wi-success);
  }
  [data-status="due_soon"] {
    --wi-type: var(--wi-warning);
  }
  [data-status="past_window"] {
    --wi-type: var(--wi-error);
  }
  [data-status="too_early"] {
    --wi-type: var(--wi-primary);
  }
  [data-status="unknown"] {
    --wi-type: var(--wi-text-2);
  }

  .reservations {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .reservations li {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 0.875rem;
    overflow-wrap: anywhere;
  }

  .reservations .about {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .reservations .note {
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

  .ranking.bought .meter {
    background: color-mix(in srgb, var(--wi-origin-bought) 14%, transparent);
  }

  .ranking.bought .meter span {
    background: var(--wi-origin-bought);
  }

  .ranking.gift .meter {
    background: color-mix(in srgb, var(--wi-origin-gift) 14%, transparent);
  }

  .ranking.gift .meter span {
    background: var(--wi-origin-gift);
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
  [data-origin="bought"] {
    --wi-reason: var(--wi-origin-bought);
  }
  [data-origin="gift"] {
    --wi-reason: var(--wi-origin-gift);
  }
  [data-origin="other"] {
    --wi-reason: var(--wi-origin-other);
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
`;

/**
 * The period choice (History and Review): last 12 months, the current year to
 * date, earlier years with entries, all time.
 */
export function renderPeriodSelect(t, { id, period, years, current, onChange }) {
  const choices = periodChoices(years, current, period);
  const value = String(period);
  return html`<label class="sr-only" for=${id}>${t("period_label")}</label>
    <select id=${id} .value=${value} @change=${(event) => onChange(event.target.value)}>
      ${choices.map(
        (choice) =>
          html`<option value=${String(choice)} ?selected=${value === String(choice)}>
            ${periodLabel(t, choice, current)}
          </option>`,
      )}
    </select>`;
}

/** Tiles of bottles per reason, value and average price (Review). */
export function renderReasonTiles(t, totals, averageText) {
  const byReason = totals?.by_reason ?? {};
  return html`<section class="tiles" aria-label=${t("review_tiles")}>
    ${REASONS.map(
      (reason) => html`<div class="tile" data-reason=${reason}>
        <span class="term"><span class="swatch"></span>${t(`reason_${reason}`)}</span>
        <span class="number">${byReason[reason]?.bottles ?? 0}</span>
      </div>`,
    )}
    <div class="tile value">
      <span class="term">${t("summary_value")}</span>
      <span class="number">${valueText(t, totals)}</span>
      ${totals?.unvalued > 0
        ? html`<span class="sub">${t("value_unvalued", { count: totals.unvalued })}</span>`
        : nothing}
      <span class="sub">${t("review_average", { amount: averageText })}</span>
    </div>
  </section>`;
}

/**
 * "approx. €343", "unknown" or "–", as in the stock summary (B.5.4). `format`
 * lets the Statistics view pass its own rounding of the euro amount.
 */
export function valueText(t, totals, format = null) {
  const bottles = totals?.bottles ?? 0;
  const unvalued = totals?.unvalued ?? 0;
  if (bottles > 0 && unvalued >= bottles) return t("value_unknown");
  if (bottles === 0) return "–";
  const amount = (format ?? defaultEuros)(totals.value_cents ?? 0, t.lang);
  return t("value_approx", { amount });
}

function defaultEuros(cents, lang) {
  return new Intl.NumberFormat(localeFor(lang), {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function barText(t, bar, period) {
  const details = REASONS.filter((reason) => bar.by_reason[reason] > 0)
    .map((reason) => t(`consumption_summary_${reason}`, { count: bar.by_reason[reason] }))
    .join(", ");
  const bottles = t.count("bottles", bar.total);
  return details
    ? t("history_chart_bar_detail", { period, bottles, details })
    : t("history_chart_bar", { period, bottles });
}

/**
 * Bottles per month (or year) as stacked bars by reason, with the totals above
 * and, per bar, a text for screen readers and as tooltip. `perYear` labels the
 * bars with their year instead of the month.
 */
export function renderReasonChart(t, bars, { title, perYear = false }) {
  if (bars.length === 0) return nothing;
  const locale = localeFor(t.lang);
  const max = Math.max(1, ...bars.map((bar) => bar.total));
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
        const period = perYear ? String(bar.label) : monthLabel(bar.key, locale);
        const short = perYear
          ? String(bar.label)
          : shortMonthLabel(bar.label, locale).replace(/\.$/, "");
        const text = barText(t, bar, period);
        let bottom = 100;
        const rects = REASONS.map((reason) => {
          const height = (bar.by_reason[reason] / max) * 100;
          if (height <= 0) return nothing;
          bottom -= height;
          return svg`<rect class=${reason} x="1" width="8" y=${bottom} height=${height}></rect>`;
        });
        return html`<li class="bar" role="img" aria-label=${text} title=${text}>
          <span class="bar-value" aria-hidden="true">${bar.total > 0 ? bar.total : " "}</span>
          <svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true">${rects}</svg>
          <span class="bar-label" aria-hidden="true">${short}</span>
        </li>`;
      })}
    </ul>
  </section>`;
}

/**
 * One stacked bar with a legend: `items` are [{key, bottles}], `attribute`
 * the data attribute that picks the colour ("type" or "status"), `label` the
 * name of a key. It reuses `typeBar`, which was written for wine types; that
 * is why the key is passed on as `wine_type` and read back as `segment.wine_type`
 * even for statuses. The segment widths are shares, not pixels.
 */
export function renderStackBar(t, { id, title, items, attribute, label }) {
  const { segments } = typeBar(items.map((item) => ({ wine_type: item.key, bottles: item.bottles })));
  if (segments.length === 0) return nothing;
  const texts = segments.map((segment) =>
    t("stats_type_item", {
      type: label(segment.wine_type),
      bottles: t.count("bottles", segment.bottles),
    }),
  );
  return html`<section class="card panel-card" aria-labelledby=${id}>
    <h2 id=${id}>${title}</h2>
    <div class="type-bar" role="img" aria-label=${texts.join(", ")}>
      ${segments.map(
        (segment, index) =>
          html`<span
            data-type=${attribute === "type" ? segment.wine_type : nothing}
            data-status=${attribute === "status" ? segment.wine_type : nothing}
            title=${texts[index]}
            style=${styleMap({ flex: `${segment.width} 0 0` })}
          ></span>`,
      )}
    </div>
    <ul class="legend type-legend" aria-hidden="true">
      ${segments.map(
        (segment) =>
          html`<li
            data-type=${attribute === "type" ? segment.wine_type : nothing}
            data-status=${attribute === "status" ? segment.wine_type : nothing}
          >
            <span class="swatch"></span>${label(segment.wine_type)} ${segment.bottles}
          </li>`,
      )}
    </ul>
  </section>`;
}

/**
 * A short list with bars: the name, the bottles and a bar relative to the
 * first. The number is shown and the meter is `aria-hidden`; a screen reader
 * hears the bottle count in words instead. `tone` picks the bar colour.
 */
export function renderRanking(t, { id, title, items, key = "name", label = (v) => v, tone = "" }) {
  const rows = barList(items, key);
  if (rows.length === 0) return nothing;
  return html`<section class="card panel-card" aria-labelledby=${id}>
    <h2 id=${id}>${title}</h2>
    <ol class="ranking ${tone}">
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

/** Best rated wines with stars, the average with one decimal and the number of ratings. */
export function renderBestRated(t, bestRated) {
  const items = (bestRated ?? []).filter((item) => Number.isFinite(item?.average));
  if (items.length === 0) return nothing;
  return html`<section class="card panel-card" aria-labelledby="best-rated">
    <h2 id="best-rated">${t("stats_best_rated")}</h2>
    <ol class="best">
      ${items.map((item) => {
        const average = t("stats_rating_average", { average: formatDecimal(item.average, t.lang) });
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

/**
 * The additions of a period (B.8.10): bottles bought, given and otherwise
 * received, what was spent, the average price per bought bottle, the top shops
 * and who gave most. `additions` is `history_stats.additions`.
 */
export function renderAdditions(t, additions) {
  const totals = additions?.totals;
  const byType = totals?.by_type ?? {};
  if (!(totals?.bottles > 0)) {
    return html`<section class="additions" aria-labelledby="additions-title">
      <h2 id="additions-title">${t("additions_title")}</h2>
      <p class="empty-period">${t("additions_empty")}</p>
    </section>`;
  }
  const average = additions.average_price_cents;
  const spent = valueText(t, {
    bottles: byType.bought ?? 0,
    unvalued: totals.unpriced ?? 0,
    value_cents: totals.price_cents ?? 0,
  });
  return html`<section class="additions" aria-labelledby="additions-title">
    <h2 id="additions-title">${t("additions_title")}</h2>
    <div class="tiles" role="group" aria-label=${t("additions_tiles")}>
      ${ORIGIN_TYPES.map(
        (type) => html`<div class="tile" data-origin=${type}>
          <span class="term"><span class="swatch"></span>${t(`origin_type_${type}`)}</span>
          <span class="number">${byType[type] ?? 0}</span>
        </div>`,
      )}
      <div class="tile value">
        <span class="term">${t("additions_spent")}</span>
        <span class="number">${spent}</span>
        ${totals.unpriced > 0
          ? html`<span class="sub">${t("additions_unpriced", { count: totals.unpriced })}</span>`
          : nothing}
        ${Number.isInteger(average)
          ? html`<span class="sub"
              >${t("additions_average", { amount: averagePriceText(t, average) })}</span
            >`
          : nothing}
      </div>
    </div>
    <div class="cards">
      ${renderRanking(t, {
        id: "additions-shops",
        title: t("additions_shops"),
        items: additions.top_shops,
        tone: "bought",
      })}
      ${renderRanking(t, {
        id: "additions-givers",
        title: t("additions_givers"),
        items: additions.givers,
        tone: "gift",
      })}
    </div>
  </section>`;
}

/**
 * Bottles per person, once the answer names two different people (F-63, F-64,
 * F-79). Left out for one person, who would only repeat the total.
 */
export function renderWho(t, stats) {
  const byUser = stats?.by_user ?? [];
  const ids = byUser.map((item) => item.user_id).filter((id) => typeof id === "string");
  if (new Set(ids).size < 2) return nothing;
  return renderRanking(t, {
    id: "who",
    title: t("stats_who"),
    items: byUser.map((item) => ({ name: item.user_id ?? UNKNOWN_PERSON, bottles: item.bottles })),
    label: (id) => personName(t, id, stats.users),
    tone: "people",
  });
}

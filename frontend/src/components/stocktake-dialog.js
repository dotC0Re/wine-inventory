// *Stocktake* (spec B.8.14, V-29), from ⋮ for users who may book. Three steps:
// the places with how long ago they were counted, the count list of one place
// (a stepper preset to the stock and ✓, which sends `count` at once), and the
// summary of *Finish*. Nothing is logged; a row can be counted again.
//
// Inputs: the common ones of `DialogContent` plus `session`, the state of a
// running stocktake. The dialog keeps its place, steppers and results there,
// and *Add a wine* and *Details* pass it on as `returnTo`, so closing the add
// dialog or the editor comes back to the same count list. Output: `wi-open`
// {type: "add"|"edit", payload: {location?, returnTo}}.

import { css, html, nothing } from "lit";
import { define } from "../define.js";
import { NO_LOCATION } from "../logic.js";
import {
  ALL_PLACES,
  countRows,
  countSummary,
  countedRow,
  stocktakePlaces,
} from "../stocktake.js";
import { wineLabel } from "../store.js";
import { sinceText } from "../suggest.js";
import { describeWine } from "../text.js";
import { DialogContent } from "./base.js";

/** A new stocktake: no place chosen yet. */
export function newSession() {
  return {
    place: null,
    showEmpty: false,
    startIds: [],
    counts: new Map(),
    results: new Map(),
    changed: new Map(),
    finished: false,
  };
}

const MAX_QUANTITY = 1000;

export class WineInventoryStocktakeDialog extends DialogContent {
  static properties = {
    session: { attribute: false },
    _tick: { state: true },
  };

  static styles = [
    ...DialogContent.styles,
    css`
      .places,
      .rows {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .place {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        width: 100%;
        padding: 10px 12px;
        border: 1px solid var(--wi-divider);
        border-radius: 8px;
        background: var(--wi-card);
        color: inherit;
        font: inherit;
        text-align: start;
        cursor: pointer;
      }

      .place .name {
        font-weight: 500;
      }

      .place .meta,
      .row .meta {
        color: var(--wi-text-2);
        font-size: 0.875rem;
      }

      .place.due .age {
        color: var(--wi-warning, #b26a00);
        font-weight: 500;
      }

      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        padding: 8px 0;
        border-bottom: 1px solid var(--wi-divider);
      }

      .row .about {
        flex: 1 1 12rem;
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .row .name {
        background: none;
        border: 0;
        padding: 0;
        color: inherit;
        font: inherit;
        font-weight: 500;
        text-align: start;
        cursor: pointer;
      }

      .count {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .count .btn {
        width: 44px;
        height: 44px;
        padding: 0;
      }

      .count .step {
        font-size: 1.4rem;
        line-height: 1;
      }

      .show-empty {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        min-height: 44px;
        cursor: pointer;
      }

      .show-empty input {
        flex: none;
        width: 22px;
        min-height: 22px;
        height: 22px;
        margin: 0;
        padding: 0;
        accent-color: var(--wi-primary);
      }

      .row .name,
      .row .meta {
        display: block;
      }

      .count .value {
        min-width: 2.5rem;
        text-align: center;
        font-variant-numeric: tabular-nums;
      }

      .row .done {
        color: var(--wi-success, #2e7d32);
        font-weight: 500;
      }

      .row .changed {
        flex-basis: 100%;
        color: var(--wi-error, #b00020);
        font-size: 0.875rem;
      }

      .toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .summary {
        margin: 0;
        font-size: 1.05rem;
      }
    `,
  ];

  constructor() {
    super();
    this.session = null;
    this._tick = 0;
  }

  willUpdate() {
    this.session ??= newSession();
  }

  firstUpdated() {
    this.focusLater("[data-autofocus]");
  }

  get _wines() {
    return this.data?.wines ?? [];
  }

  /** Re-renders after a change of the session, which Lit cannot see. */
  _touch() {
    this._tick += 1;
  }

  _placeName(place) {
    if (place === ALL_PLACES) return this.t("stocktake_all");
    if (place === NO_LOCATION) return this.t("location_none");
    return place;
  }

  _choose(place) {
    const session = this.session;
    Object.assign(session, newSession(), { place });
    session.startIds = countRows(this._wines, place, {}, this.t.lang).map((wine) => wine.id);
    this._touch();
    this.focusLater(".row .name");
  }

  _back() {
    Object.assign(this.session, newSession());
    this._touch();
    this.focusLater("[data-autofocus]");
  }

  _value(wine) {
    return this.session.counts.get(wine.id) ?? wine.quantity;
  }

  _step(wine, delta) {
    const value = Math.min(MAX_QUANTITY, Math.max(0, this._value(wine) + delta));
    this.session.counts.set(wine.id, value);
    this._touch();
  }

  /**
   * Sends the count of a row. On `count_changed` the row shows the stock now,
   * the stepper moves to it and nothing is booked until ✓ again (B.8.14).
   */
  async _confirm(wine) {
    const session = this.session;
    const quantity = this._value(wine);
    const expected = wine.quantity;
    let result = null;
    await this.send(
      async () => {
        result = await this.store.count(wine.id, quantity, expected);
      },
      (error) => {
        if (error.key !== "count_changed") return false;
        session.changed.set(wine.id, Number(error.placeholders?.quantity));
        session.counts.delete(wine.id);
        this._touch();
        return true;
      },
    );
    if (!result) return;
    const earlier = session.results.get(wine.id);
    session.results.set(wine.id, {
      // A second count of the row keeps the stock the first one started from.
      expected: earlier && countedRow(wine, earlier) ? earlier.expected : expected,
      counted: result.quantity,
      countedAt: result.counted_at,
    });
    session.changed.delete(wine.id);
    session.counts.delete(wine.id);
    this._touch();
  }

  _openOther(type, wineId, payload = {}) {
    this.dispatchEvent(
      new CustomEvent("wi-open", {
        bubbles: true,
        composed: true,
        detail: {
          type,
          wineId,
          payload: { ...payload, returnTo: { type: "stocktake", wineId: null, payload: { session: this.session } } },
        },
      }),
    );
  }

  render() {
    const t = this.t;
    const session = this.session ?? newSession();
    let body;
    if (session.finished) body = this._renderSummary();
    else if (session.place !== null) body = this._renderCount();
    else body = this._renderPlaces();
    return this.renderFrame(t("stocktake_title"), html`${this.renderStatus()}${body}`);
  }

  _renderPlaces() {
    const t = this.t;
    const places = stocktakePlaces(this._wines, Date.now(), t.lang);
    return html`
      <p class="hint">${t("stocktake_intro")}</p>
      <ul class="places">
        ${places.map(
          (status, index) => html`<li>
            <button
              type="button"
              class="place ${status.due ? "due" : ""}"
              ?data-autofocus=${index === 0}
              @click=${() => this._choose(status.place)}
            >
              <span class="name">${this._placeName(status.place)}</span>
              <span class="meta">
                ${status.wines === 0
                  ? t("stocktake_nothing")
                  : html`${t.count("stocktake_wines", status.wines)} ·
                      ${t.count("bottles", status.bottles)} ·
                      <span class="age">${this._ageText(status)}</span>`}
              </span>
            </button>
          </li>`,
        )}
      </ul>
      <div class="actions sticky">
        <button type="button" class="btn" @click=${this.close}>${t("close")}</button>
      </div>
    `;
  }

  _ageText(status) {
    const t = this.t;
    if (!status.complete) return t("stocktake_not_counted");
    return t("stocktake_counted", { since: sinceText(t, status.days) });
  }

  _renderCount() {
    const t = this.t;
    const session = this.session;
    const keep = new Set([...session.startIds, ...session.results.keys()]);
    const rows = countRows(this._wines, session.place, { showEmpty: session.showEmpty, keep }, t.lang);
    return html`
      <div class="toolbar">
        <strong>${this._placeName(session.place)}</strong>
        <label class="show-empty">
          <input
            type="checkbox"
            .checked=${session.showEmpty}
            @change=${(event) => {
              session.showEmpty = event.target.checked;
              this._touch();
            }}
          />
          ${t("stocktake_show_empty")}
        </label>
      </div>
      ${rows.length === 0
        ? html`<p class="none">${t("stocktake_empty_place")}</p>`
        : html`<ul class="rows">
            ${rows.map((wine) => this._renderRow(wine))}
          </ul>`}
      <div class="actions sticky">
        <button type="button" class="btn start" @click=${this._back}>${t("back")}</button>
        <button
          type="button"
          class="btn add-wine"
          ?disabled=${!this.canWrite}
          @click=${() =>
            this._openOther("add", null, {
              location: [ALL_PLACES, NO_LOCATION].includes(session.place) ? null : session.place,
            })}
        >
          ${t("stocktake_add")}
        </button>
        <button
          type="button"
          class="btn primary finish"
          @click=${() => {
            session.finished = true;
            this._touch();
            this.focusLater("[data-autofocus]");
          }}
        >
          ${t("stocktake_finish")}
        </button>
      </div>
    `;
  }

  _renderRow(wine) {
    const t = this.t;
    const session = this.session;
    const label = wineLabel(wine);
    const done = countedRow(wine, session.results.get(wine.id));
    const changed = session.changed.get(wine.id);
    const value = this._value(wine);
    const place = session.place === ALL_PLACES && wine.location ? ` · ${wine.location}` : "";
    return html`<li class="row" data-id=${wine.id}>
      <span class="about">
        <button
          type="button"
          class="name"
          title=${t("scan_details")}
          @click=${() => this._openOther("edit", wine.id)}
        >
          ${wine.name}
        </button>
        <span class="meta">${describeWine(t, wine)}${place} · ${t.count("bottles", wine.quantity)}</span>
      </span>
      ${done
        ? html`<span class="done"
            >${done.expected === done.counted
              ? `${done.counted} ✓`
              : `${done.expected} → ${done.counted} ✓`}</span
          >`
        : nothing}
      <span class="count">
        <button
          type="button"
          class="btn step minus"
          aria-label=${t("quantity_decrease", { wine: label })}
          ?disabled=${!this.canWrite || value <= 0}
          @click=${() => this._step(wine, -1)}
        >
          −
        </button>
        <span class="value" aria-live="polite">${value}</span>
        <button
          type="button"
          class="btn step plus"
          aria-label=${t("quantity_increase", { wine: label })}
          ?disabled=${!this.canWrite || value >= MAX_QUANTITY}
          @click=${() => this._step(wine, 1)}
        >
          +
        </button>
        <button
          type="button"
          class="btn primary confirm"
          aria-label=${t("stocktake_confirm", { wine: label })}
          ?disabled=${!this.canWrite}
          @click=${() => this._confirm(wine)}
        >
          ✓
        </button>
      </span>
      ${Number.isInteger(changed)
        ? html`<span class="changed" role="status">${t("stocktake_changed", { quantity: changed })}</span>`
        : nothing}
    </li>`;
  }

  _renderSummary() {
    const t = this.t;
    const session = this.session;
    const summary = countSummary(session.results, session.startIds);
    return html`
      <p class="summary" role="status">
        ${t("stocktake_summary", { counted: summary.counted, total: summary.total })}
        ${summary.corrected > 0
          ? html` · ${t("stocktake_corrected", {
                corrected: summary.corrected,
                minus: summary.minus,
                plus: summary.plus,
              })}`
          : nothing}
      </p>
      <div class="actions sticky">
        <button type="button" class="btn start" @click=${this._back}>${t("stocktake_other_place")}</button>
        <button type="button" class="btn primary" data-autofocus @click=${this.close}>${t("close")}</button>
      </div>
    `;
  }
}

define("wine-inventory-stocktake-dialog", WineInventoryStocktakeDialog);

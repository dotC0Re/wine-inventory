// The fields of an origin (spec B.8.10): the type as three chips, one text
// field for the shop, the giver or the way, the price for bought bottles,
// the date and a note. Shared by the origin dialog, the quantity dialog, the
// add dialog and the preview of an AI import.
//
// Plain functions that take the host dialog, like `renderReasonFields`: the
// host owns the form (`{type, source, price, day, note}` as text) and the
// errors and gets every change through `onChange(field, value)`. `id` prefixes
// all element ids (each host uses its own, for example "origin" or
// "count-origin"), so that the labels and `aria-describedby` of one form can
// never point into another form that is on screen at the same time.

import { css, html, nothing } from "lit";
import { ORIGIN_TYPES, sourceLabelKey, suggestionsFor } from "../acquisition.js";
import { MAX_NOTE_LENGTH } from "../consumption.js";
import { MIN_DAY, today } from "../dates.js";
import { formatEuros } from "../stats.js";

export const originStyles = css`
  .origin-fields {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .origin-types {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }

  .origin-types legend {
    margin-bottom: 6px;
    padding: 0;
  }

  .type-chip {
    min-width: 0;
    min-height: 44px;
    padding: 0 4px;
    overflow: hidden;
    border: 1px solid var(--wi-divider);
    border-radius: 22px;
    background: var(--wi-card);
    font-size: clamp(0.8125rem, 3.7vw, 1rem);
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .type-chip:focus-visible {
    outline-offset: -2px;
  }

  .type-chip[aria-pressed="true"] {
    border-color: var(--wi-primary);
    box-shadow: inset 0 0 0 1px var(--wi-primary);
    background: color-mix(in srgb, var(--wi-primary) 12%, var(--wi-card));
  }

  .origin-details {
    border-bottom: 0;
  }
`;

/**
 * What the price of a bought entry does to the reference value of the wine
 * (B.8.10, F-116, F-158); empty for the other types. `valueCents` is the
 * value the wine has or will have, null for none.
 */
export function referencePriceHint(t, type, valueCents) {
  if (type !== "bought") return "";
  return Number.isInteger(valueCents)
    ? t("origin_price_keeps", { value: formatEuros(valueCents, t.lang) })
    : t("origin_price_sets");
}

/**
 * @param {import("lit").LitElement & {t: Function, store: object}} host
 * @param {{
 *   id: string,
 *   form: {type: string, source: string, price: string, day: string, note: string},
 *   errors?: Record<string, string>,
 *   disabled?: boolean,
 *   fields?: {price?: boolean, day?: boolean, note?: boolean},
 *   dayLabel?: string,
 *   priceHint?: string,
 *   timeZone?: string,
 *   onChange: (field: string, value: string) => void,
 * }} state
 */
export function renderOriginFields(host, state) {
  const t = host.t;
  const { id, form, errors = {}, disabled = false, fields = {}, onChange } = state;
  const showPrice = fields.price !== false && form.type === "bought";
  const showDay = fields.day !== false;
  const showNote = fields.note !== false;
  // The suggestions depend on the chosen type (F-115); the source text itself is free.
  const names = suggestionsFor(host.store?.sources, form.type);
  const error = (field, text) =>
    text
      ? html`<span class="field-error" id="${id}-${field}-error">${t(text)}</span>`
      : nothing;
  const describedBy = (field, hintId) =>
    errors[field] ? `${id}-${field}-error` : hintId ? `${id}-${hintId}` : nothing;
  return html`
    <div class="origin-fields">
      <fieldset class="origin-types">
        <legend>${t("origin_legend")}</legend>
        ${ORIGIN_TYPES.map(
          (type) => html`<button
            type="button"
            class="type-chip"
            data-type=${type}
            aria-pressed=${form.type === type ? "true" : "false"}
            ?disabled=${disabled}
            @click=${() => onChange("type", type)}
          >
            ${t(`origin_type_${type}`)}
          </button>`,
        )}
      </fieldset>
      <div class="field">
        <label for="${id}-source">${t(sourceLabelKey(form.type))}</label>
        <input
          id="${id}-source"
          type="text"
          autocomplete="off"
          maxlength="100"
          list=${names.length ? `${id}-sources` : nothing}
          aria-invalid=${errors.source ? "true" : "false"}
          aria-describedby=${describedBy("source", "source-hint")}
          ?disabled=${disabled}
          .value=${form.source}
          @input=${(event) => onChange("source", event.target.value)}
        />
        ${names.length
          ? html`<datalist id="${id}-sources">
              ${names.map((name) => html`<option value=${name}></option>`)}
            </datalist>`
          : nothing}
        ${errors.source
          ? error("source", errors.source)
          : html`<span class="hint" id="${id}-source-hint">${t("origin_source_hint")}</span>`}
      </div>
      ${showPrice
        ? html`<div class="field">
            <label for="${id}-price">${t("origin_price")}</label>
            <input
              id="${id}-price"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              aria-invalid=${errors.price ? "true" : "false"}
              aria-describedby=${describedBy("price", state.priceHint ? "price-hint" : "")}
              ?disabled=${disabled}
              .value=${form.price}
              @input=${(event) => onChange("price", event.target.value)}
            />
            ${errors.price
              ? error("price", errors.price)
              : state.priceHint
                ? html`<span class="hint" id="${id}-price-hint">${state.priceHint}</span>`
                : nothing}
          </div>`
        : nothing}
      ${showDay
        ? html`<div class="field">
            <label for="${id}-day">${state.dayLabel ?? t("origin_date")}</label>
            <input
              id="${id}-day"
              type="date"
              min=${MIN_DAY}
              max=${today(state.timeZone)}
              aria-invalid=${errors.day ? "true" : "false"}
              aria-describedby=${describedBy("day", "")}
              ?disabled=${disabled}
              .value=${form.day}
              @input=${(event) => onChange("day", event.target.value)}
            />
            ${error("day", errors.day)}
          </div>`
        : nothing}
      ${showNote
        ? html`<div class="field">
            <label for="${id}-note">${t("origin_note")}</label>
            <input
              id="${id}-note"
              type="text"
              autocomplete="off"
              maxlength=${MAX_NOTE_LENGTH}
              aria-invalid=${errors.note ? "true" : "false"}
              aria-describedby=${describedBy("note", "note-hint")}
              ?disabled=${disabled}
              .value=${form.note}
              @input=${(event) => onChange("note", event.target.value)}
            />
            ${errors.note
              ? error("note", errors.note)
              : html`<span class="hint" id="${id}-note-hint">${t("origin_note_hint")}</span>`}
          </div>`
        : nothing}
    </div>
  `;
}

/**
 * Asks the store for the suggestions once and renders again when they are
 * there. Call from `connectedCallback` of a dialog that shows the fields.
 * A failure shows no suggestions and nothing else (F-115).
 */
export function loadOriginSources(host) {
  host.store?.loadSources().then((sources) => {
    if (sources && host.isConnected) host.requestUpdate();
  });
}

/** The first field with an error, in the order of the form, as a selector. */
export function firstOriginError(id, errors) {
  const order = ["source", "price", "day", "note"];
  const field = order.find((name) => errors[name]);
  return field ? `#${id}-${field}` : "";
}

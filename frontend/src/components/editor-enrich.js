// The "Complete with AI" section of the editor (B.8.4): request, fallback offer,
// the diff of suggestions and its application. The functions take the editor as
// `host` and use its form, its steps and its state; nothing is saved here. The
// decisions without a DOM are pure and live in `../editor-enrich-view.js` and
// `../assist.js`, where the tests reach them.
//
// Flow: the button asks (`askEnrich`, step "enriching"); a failure either
// offers the second AI entity (step "enrich_fallback", only after confirmation
// naming the entity, E-03, F-19) or returns to the form with the error; an answer
// opens the diff (step "enrich"), where the user ticks the fields to take over.
// `applyEnrich` writes them into the form only. A drinking window taken from the
// AI is remembered in `host._aiWindow`, so that Save marks it `ai_estimate`
// (E-07, B.8.4).

import { css, html, nothing } from "lit";
import { applyEnrichment, canEnrich, enrichPayload } from "../assist.js";
import { entityName, fallbackOffer } from "../capture.js";
import { errorText, toInventoryError } from "../errors.js";
import { enrichSelection, suggestionLabels, suggestionText, toggleChosen } from "../editor-enrich-view.js";
import { ICONS, icon } from "../look.js";

export const enrichStyles = css`
  .suggestions {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .suggestion {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    min-height: 44px;
    padding: 10px 12px;
    border: 1px solid var(--wi-divider);
    border-radius: 8px;
    cursor: pointer;
  }

  .suggestion input {
    flex: none;
    width: 24px;
    height: 24px;
    margin: 0;
  }

  .suggestion .about {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .suggestion .label {
    font-weight: 500;
  }

  .rule-of-thumb {
    margin: 0;
    padding: 0 12px;
    color: var(--wi-text-2);
    overflow-wrap: anywhere;
  }

  .rule-of-thumb.differs {
    color: color-mix(in srgb, var(--wi-warning) 70%, var(--wi-text));
  }
`;

/** The entity that answers an attempt, by name; empty when none is set. */
export function enrichEntity(host, attempt) {
  const settings = host.settings;
  const id = attempt === "fallback" ? settings?.ai_fallback_entity : settings?.ai_entity;
  return id ? entityName(host.hass, id) : "";
}

/**
 * Asks the AI for suggestions. `host._request` numbers the asks: "Cancel" and
 * closing the editor raise it, so an answer that arrives later is ignored. The
 * panel cannot abort the server call, only stop waiting for it.
 */
export async function askEnrich(host, attempt) {
  if (!host.canWrite) return;
  const { payload, errors } = enrichPayload(host._form, attempt, host.wineId);
  if (!payload) {
    host.showFieldErrors(errors);
    return;
  }
  host._request += 1;
  const request = host._request;
  host._enrichAttempt = attempt;
  host._enrichFailure = null;
  host._notice = "";
  host._goTo("enriching", ".stop");
  let result;
  try {
    result = await host.store.enrich({ ...payload, language: host.t.lang });
  } catch (raw) {
    if (request !== host._request || !host.isConnected) return;
    const error = toInventoryError(raw);
    if (fallbackOffer(host.settings, { kind: "text", attempt, error })) {
      host._enrichFailure = error;
      host._goTo("enrich_fallback");
      return;
    }
    host._goTo("form", ".enrich");
    host._error = error;
    return;
  }
  if (request !== host._request || !host.isConnected) return;
  const entity = entityName(host.hass, result?.entity_id ?? enrichEntity(host, attempt));
  host._enrich = enrichSelection(host._form, result, entity);
  host._goTo("enrich", host._enrich.rows.length ? ".suggestion input" : "[data-autofocus]");
}

export function stopEnrich(host) {
  host._request += 1;
  host._goTo("form", ".enrich");
}

export function applyEnrich(host) {
  const { rows, chosen, reason } = host._enrich;
  const { form, aiWindow } = applyEnrichment(host._form, rows, chosen);
  host._form = form;
  if (aiWindow) {
    host._aiWindow = aiWindow;
    host._aiReason = reason;
  }
  host._enrich = null;
  host._goTo("form", ".enrich");
  host._notice = host.t("enrich_applied");
}

/** The button in the wine section; left out when no AI entity is set. */
export function renderEnrichButton(host) {
  if (!canEnrich(host.settings, host._form)) return nothing;
  return html`<div>
    <button
      type="button"
      class="btn tinted enrich"
      ?disabled=${!host.canWrite}
      @click=${() => askEnrich(host, "primary")}
    >
      ${icon(ICONS.sparkles)} ${host.t("enrich_button")}
    </button>
  </div>`;
}

/** The waiting step. It names the entity and says what is sent (E-03), and Cancel gets the focus. */
export function renderEnriching(host) {
  const t = host.t;
  const entity = enrichEntity(host, host._enrichAttempt);
  return html`
    <div class="stack">
      <div class="progress" role="status">
        <span class="spinner" aria-hidden="true"></span>
        <p>${t("ai_asking", { entity })}</p>
      </div>
      <p class="secondary">${t("enrich_send_note", { entity })}</p>
      <p class="secondary">${t("ai_asking_cancel")}</p>
      <div class="actions sticky">
        <button type="button" class="btn stop" @click=${() => stopEnrich(host)}>
          ${t("cancel")}
        </button>
      </div>
    </div>
  `;
}

export function renderEnrichFallback(host) {
  const t = host.t;
  return html`
    <div class="stack">
      <p class="notice error" role="alert">${errorText(t, host._enrichFailure)}</p>
      <p>${t("fallback_question_enrich", { entity: enrichEntity(host, "fallback") })}</p>
      <div class="actions sticky">
        <button
          type="button"
          class="btn start"
          data-autofocus
          @click=${() => {
            const failure = host._enrichFailure;
            host._goTo("form", ".enrich");
            host._error = failure;
          }}
        >
          ${t("back")}
        </button>
        <button
          type="button"
          class="btn primary use-fallback"
          ?disabled=${!host.canWrite}
          @click=${() => askEnrich(host, "fallback")}
        >
          ${t("fallback_confirm")}
        </button>
      </div>
    </div>
  `;
}

/** The rule of thumb of the server (B.8.6); plain text, never a row to take over. */
function renderHint(t, hint) {
  return html`<p class="rule-of-thumb ${hint.differs ? "differs" : ""}">
    ${t("enrich_hint", { style: hint.style, from: hint.from, until: hint.until })}
    ${hint.differs ? t("enrich_hint_differs") : nothing}
  </p>`;
}

export function renderEnrich(host) {
  const t = host.t;
  const { rows, chosen, entity, reason, hint } = host._enrich;
  const labels = suggestionLabels(t);
  return html`
    <div class="stack">
      <p class="secondary">${t("enrich_source", { entity })}</p>
      ${rows.length
        ? html`<ul class="suggestions">
            ${rows.map(
              (row) => html`<li>
                <label class="suggestion ${row.field}">
                  <input
                    type="checkbox"
                    .checked=${chosen.has(row.field)}
                    @change=${(event) => {
                      host._enrich = toggleChosen(host._enrich, row.field, event.target.checked);
                    }}
                  />
                  <span class="about">
                    <span class="label">${labels[row.field]}</span>
                    <span>
                      ${t("enrich_suggested")}: ${suggestionText(t, row.field, row.suggested)}
                    </span>
                    <span class="secondary">
                      ${t("enrich_current")}: ${suggestionText(t, row.field, row.current)}
                    </span>
                    ${row.field === "window" && reason
                      ? html`<span class="secondary reason">${reason}</span>`
                      : nothing}
                  </span>
                </label>
                ${row.field === "window" && hint ? renderHint(t, hint) : nothing}
              </li>`,
            )}
          </ul>`
        : html`<p>${t("enrich_nothing_new")}</p>`}
      ${hint && !rows.some((row) => row.field === "window") ? renderHint(t, hint) : nothing}
      <div class="actions sticky">
        <button
          type="button"
          class="btn"
          ?data-autofocus=${rows.length === 0}
          @click=${() => {
            host._enrich = null;
            host._goTo("form", ".enrich");
          }}
        >
          ${t(rows.length ? "cancel" : "back")}
        </button>
        ${rows.length
          ? html`<button
              type="button"
              class="btn primary apply"
              ?disabled=${chosen.size === 0}
              @click=${() => applyEnrich(host)}
            >
              ${t("enrich_apply")}
            </button>`
          : nothing}
      </div>
    </div>
  `;
}

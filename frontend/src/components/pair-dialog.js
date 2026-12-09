// "What goes with …?" (spec B.8.4, V-08): the AI picks up to three wines in
// stock for a dish. Nothing is sent before "Suggest" and nothing is booked
// here; tapping a wine opens its editor. While the AI works the dialog can be
// closed; its answer is then ignored.
//
// Inputs: the common ones, `settings` (AI entities) and `hass` (their names).
// Output: `wi-open` {type: "edit", wineId}, which makes the panel replace this
// dialog with the editor of the chosen wine. `_step` runs input, asking,
// fallback or result. The request is not made with `send()` and the dialog is
// never `_busy`: the AI can take a long time, so closing stays possible, and
// `_request` (raised by Cancel and by leaving) makes a late answer harmless.
// The second AI entity is only used after the user confirmed it by name
// (E-03, F-19).

import { css, html, nothing } from "lit";
import { MAX_DISH_CHARS, dishSendable, pairPayload, pairResults } from "../assist.js";
import { entityName, fallbackOffer, textLength } from "../capture.js";
import { define } from "../define.js";
import { errorText, toInventoryError } from "../errors.js";
import { ICONS, icon } from "../look.js";
import { describeWine } from "../text.js";
import { DialogContent } from "./base.js";

class WineInventoryPairDialog extends DialogContent {
  static properties = {
    settings: { attribute: false },
    hass: { attribute: false },
    _dish: { state: true },
    /** input, asking, fallback or result. */
    _step: { state: true },
    _attempt: { state: true },
    _failure: { state: true },
    /** {entity, dish, suggestions} of the last answer. */
    _answer: { state: true },
  };

  static styles = [
    ...DialogContent.styles,
    css`
      .pairings {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .pairing {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
        width: 100%;
        min-height: 44px;
        padding: 10px 12px;
        border: 1px solid var(--wi-divider);
        border-radius: 8px;
        background: var(--wi-card);
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
        overflow-wrap: anywhere;
      }

      .pairing:hover {
        border-color: color-mix(in srgb, var(--wi-primary) 50%, var(--wi-divider));
      }

      /* Aligned with the text next to the bottle symbol. */
      .pairing .reason {
        padding-inline-start: 44px;
      }

      .dish {
        overflow-wrap: anywhere;
      }
    `,
  ];

  constructor() {
    super();
    this._dish = "";
    this._step = "input";
    this._attempt = "primary";
    this._failure = null;
    this._answer = null;
    /** Counts requests; an answer for an older one is ignored. */
    this._request = 0;
  }

  disconnectedCallback() {
    this._request += 1;
    super.disconnectedCallback();
  }

  _entity(attempt) {
    const settings = this.settings;
    const id = attempt === "fallback" ? settings?.ai_fallback_entity : settings?.ai_entity;
    return id ? entityName(this.hass, id) : "";
  }

  _goTo(step, focus = "[data-autofocus]") {
    this._step = step;
    this.focusLater(focus);
  }

  async _suggest(attempt) {
    if (!this.writable || !dishSendable(this._dish)) return;
    this._request += 1;
    const request = this._request;
    const payload = pairPayload(this._dish, attempt);
    this._attempt = attempt;
    this._error = null;
    this._notice = "";
    this._failure = null;
    this._goTo("asking", ".stop");
    let result;
    try {
      result = await this.store.pair({ ...payload, language: this.t.lang });
    } catch (raw) {
      if (request !== this._request || !this.isConnected) return;
      const error = toInventoryError(raw);
      if (fallbackOffer(this.settings, { kind: "text", attempt, error })) {
        this._failure = error;
        this._goTo("fallback");
        return;
      }
      this._goTo("input");
      this._error = error;
      return;
    }
    if (request !== this._request || !this.isConnected) return;
    this._answer = {
      entity: entityName(this.hass, result?.entity_id ?? ""),
      dish: payload.dish,
      suggestions: Array.isArray(result?.suggestions) ? result.suggestions : [],
    };
    this._goTo("result", ".pairing, [data-autofocus]");
  }

  _stop() {
    this._request += 1;
    this._goTo("input");
  }

  _openWine(wineId) {
    this.dispatchEvent(
      new CustomEvent("wi-open", {
        bubbles: true,
        composed: true,
        detail: { type: "edit", wineId },
      }),
    );
  }

  // -------------------------------------------------------------------------
  // Rendering

  _renderInput() {
    const t = this.t;
    const over = textLength(this._dish.trim()) > MAX_DISH_CHARS;
    return html`
      <form
        class="stack"
        novalidate
        @submit=${(event) => {
          event.preventDefault();
          this._suggest("primary");
        }}
      >
        <p>${t("pair_intro")}</p>
        <div class="field">
          <label for="dish">${t("pair_label")}</label>
          <input
            id="dish"
            type="text"
            autocomplete="off"
            enterkeyhint="send"
            data-autofocus
            placeholder=${t("pair_placeholder")}
            aria-invalid=${over ? "true" : "false"}
            aria-describedby=${over ? "dish-error" : nothing}
            .value=${this._dish}
            @input=${(event) => (this._dish = event.target.value)}
          />
          ${over
            ? html`<span class="field-error" id="dish-error">
                ${t("pair_over_limit", { max: MAX_DISH_CHARS })}
              </span>`
            : nothing}
        </div>
        <p class="secondary">${t("pair_send_note", { entity: this._entity("primary") })}</p>
        ${this.renderStatus()}
        <div class="actions sticky">
          <button type="button" class="btn" @click=${this.close}>${t("cancel")}</button>
          <button
            type="submit"
            class="btn primary suggest"
            ?disabled=${!this.writable || !dishSendable(this._dish)}
          >
            ${icon(ICONS.sparkles)} ${t("pair_suggest")}
          </button>
        </div>
      </form>
    `;
  }

  _renderAsking() {
    const t = this.t;
    return html`
      <div class="stack">
        <div class="progress" role="status">
          <span class="spinner" aria-hidden="true"></span>
          <p>${t("ai_asking", { entity: this._entity(this._attempt) })}</p>
        </div>
        <p class="secondary">${t("ai_asking_cancel")}</p>
        <div class="actions sticky">
          <button type="button" class="btn stop" @click=${this._stop}>${t("cancel")}</button>
        </div>
      </div>
    `;
  }

  _renderFallback() {
    const t = this.t;
    return html`
      <div class="stack">
        <p class="notice error" role="alert">${errorText(t, this._failure)}</p>
        <p>${t("fallback_question_pair", { entity: this._entity("fallback") })}</p>
        <div class="actions sticky">
          <button
            type="button"
            class="btn start"
            data-autofocus
            @click=${() => {
              this._error = this._failure;
              this._goTo("input");
            }}
          >
            ${t("back")}
          </button>
          <button
            type="button"
            class="btn primary use-fallback"
            ?disabled=${!this.writable}
            @click=${() => this._suggest("fallback")}
          >
            ${t("fallback_confirm")}
          </button>
        </div>
      </div>
    `;
  }

  /** Drinking window and its origin, next to the status label. */
  _windowText(wine) {
    const t = this.t;
    if (wine.drink_from === null) return nothing;
    const parts = [`${wine.drink_from}–${wine.drink_until}`];
    if (wine.maturity_source !== "unknown") parts.push(t(`source_${wine.maturity_source}`));
    return html`<span class="meta window">${parts.join(" · ")}</span>`;
  }

  _renderResult() {
    const t = this.t;
    const { entity, dish, suggestions } = this._answer;
    // Looked up on every render, so quantities and status stay current.
    const results = pairResults(suggestions, this.data?.wines);
    return html`
      <div class="stack">
        <p class="secondary dish">${t("pair_result_intro", { entity, dish })}</p>
        ${results.length
          ? html`<ul class="pairings">
                ${results.map(
                  ({ wine, reason }) => html`<li>
                    <button
                      type="button"
                      class="pairing"
                      data-id=${wine.id}
                      @click=${() => this._openWine(wine.id)}
                    >
                      ${this.renderWineLine(wine, {
                        meta: `${describeWine(t, wine)} · ${t.count("bottles", wine.quantity)}`,
                        extra: this._windowText(wine),
                      })}
                      ${reason ? html`<span class="reason">${reason}</span>` : nothing}
                    </button>
                  </li>`,
                )}
              </ul>
              <p class="hint">${t("pair_open_hint")}</p>`
          : html`<p class="none">${t("pair_none")}</p>`}
        <div class="actions sticky">
          <button
            type="button"
            class="btn again"
            ?data-autofocus=${results.length === 0}
            @click=${() => this._goTo("input")}
          >
            ${t("pair_again")}
          </button>
          <button type="button" class="btn primary" @click=${this.close}>${t("close")}</button>
        </div>
      </div>
    `;
  }

  render() {
    const t = this.t;
    const body = {
      input: () => this._renderInput(),
      asking: () => this._renderAsking(),
      fallback: () => this._renderFallback(),
      result: () => this._renderResult(),
    }[this._step]();
    return this.renderFrame(t(this._step === "fallback" ? "fallback_title" : "pair_title"), body);
  }
}

define("wine-inventory-pair-dialog", WineInventoryPairDialog);

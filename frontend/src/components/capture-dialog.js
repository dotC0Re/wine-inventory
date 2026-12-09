// AI capture from pasted text or label photos (spec B.7, B.8.3). Nothing is
// sent before "Analyze" (E-03). While the AI works the dialog can be closed;
// its answer is then ignored. The result opens the import preview.
//
// Inputs: the common ones, `kind` ("text" or "photo"), `settings` and `hass`
// (AI entities and their names). Outputs: `wi-open` {type: "import", payload:
// {items, kind, skipped, entity}} with the answer, or {type: "add"} for
// "add by hand" after `ai_unavailable`. Both replace this dialog in the panel,
// so the preview is a separate dialog and this one is gone (with its photos)
// when it opens.
//
// Photos are only AI input and are never stored (E-04): they live as decoded
// bitmaps and object URLs inside this element and are released in
// `disconnectedCallback` and as soon as the answer is there. Like the pair
// dialog it does not use `send()` and is never `_busy`, so closing stays
// possible while the AI works; `_request` makes a late answer harmless. A
// second AI entity is tried only after the user confirmed it by name
// (E-03, F-19).

import { css, html, nothing } from "lit";
import {
  MAX_TEXT_CHARS,
  analyzePayload,
  entityName,
  fallbackOffer,
  normalizeTurns,
  textLength,
  textSendable,
} from "../capture.js";
import { define } from "../define.js";
import { errorText, toInventoryError } from "../errors.js";
import { ICONS, icon } from "../look.js";
import { PhotoError, decodePhoto, renderPhoto } from "../photo.js";
import { DialogContent } from "./base.js";

const SLOTS = ["front", "back"];

class WineInventoryCaptureDialog extends DialogContent {
  static properties = {
    /** "text" or "photo". */
    kind: { attribute: false },
    settings: { attribute: false },
    hass: { attribute: false },
    _text: { state: true },
    _photos: { state: true },
    /** input, analyzing or fallback. */
    _step: { state: true },
    _attempt: { state: true },
    /** The error after which the fallback is offered. */
    _failure: { state: true },
    /** Set after ai_unavailable without a fallback: capture by hand instead. */
    _manual: { state: true },
  };

  static styles = [
    ...DialogContent.styles,
    css`
      textarea {
        min-height: 12rem;
      }

      .counter {
        align-self: flex-end;
        font-variant-numeric: tabular-nums;
      }

      .counter.over {
        color: var(--wi-error);
      }

      .photo {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px;
        border: 1px solid var(--wi-divider);
        border-radius: 8px;
      }

      .photo img {
        display: block;
        max-width: 100%;
        max-height: 40vh;
        margin: 0 auto;
        border-radius: 4px;
        object-fit: contain;
      }

      .photo .buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .photo .placeholder {
        padding: 16px 0;
        text-align: center;
      }
    `,
  ];

  constructor() {
    super();
    this.kind = "text";
    this._text = "";
    this._photos = { front: null, back: null };
    this._step = "input";
    this._attempt = "primary";
    this._failure = null;
    this._manual = false;
    /** Counts requests; an answer for an older one is ignored. */
    this._request = 0;
  }

  disconnectedCallback() {
    // Closing the dialog drops the photos and any answer still to come.
    this._request += 1;
    for (const slot of SLOTS) this._dropPhoto(slot);
    super.disconnectedCallback();
  }

  _entity(attempt) {
    const id = attempt === "fallback" ? this.settings?.ai_fallback_entity : this.settings?.ai_entity;
    return id ? entityName(this.hass, id) : "";
  }

  // -------------------------------------------------------------------------
  // Photos

  _dropPhoto(slot) {
    const photo = this._photos[slot];
    if (!photo) return;
    if (photo.image) URL.revokeObjectURL(photo.image.url);
    photo.bitmap?.close?.();
    this._photos = { ...this._photos, [slot]: null };
  }

  _pick(slot, camera) {
    this.renderRoot.querySelector(`#${slot}-${camera ? "camera" : "file"}`)?.click();
  }

  async _chosen(slot, event) {
    const input = event.target;
    const file = input.files?.[0];
    // So that choosing the same file again is noticed.
    input.value = "";
    if (!file) return;
    this._dropPhoto(slot);
    this._error = null;
    this._photos = { ...this._photos, [slot]: { busy: true, turns: 0 } };
    try {
      const bitmap = await decodePhoto(file);
      if (!this.isConnected) {
        bitmap.close?.();
        return;
      }
      await this._render(slot, { bitmap, turns: 0 });
    } catch (error) {
      this._photos = {
        ...this._photos,
        [slot]: { error: error instanceof PhotoError ? error.key : "photo_unreadable" },
      };
    }
  }

  /**
   * Renders the bitmap, turned by `turns` quarter turns, into the image that is
   * shown and later sent. The bitmap is kept so that turning renders again from
   * the original instead of compounding losses. If the photo was removed or
   * replaced while this ran, the result is discarded and its URL released.
   */
  async _render(slot, { bitmap, turns }) {
    this._photos = { ...this._photos, [slot]: { bitmap, turns, busy: true } };
    try {
      const image = await renderPhoto(bitmap, turns);
      if (!this.isConnected || this._photos[slot]?.bitmap !== bitmap) {
        URL.revokeObjectURL(image.url);
        return;
      }
      this._photos = { ...this._photos, [slot]: { bitmap, turns, image } };
    } catch (error) {
      bitmap.close?.();
      this._photos = {
        ...this._photos,
        [slot]: { error: error instanceof PhotoError ? error.key : "photo_unreadable" },
      };
    }
  }

  async _turn(slot, by) {
    const photo = this._photos[slot];
    if (!photo?.image || photo.busy) return;
    URL.revokeObjectURL(photo.image.url);
    await this._render(slot, { bitmap: photo.bitmap, turns: normalizeTurns(photo.turns + by) });
  }

  // -------------------------------------------------------------------------
  // Analysis

  get _ready() {
    if (this.kind === "text") return textSendable(this._text);
    return Boolean(this._photos.front?.image) && !this._photos.back?.busy;
  }

  _input() {
    if (this.kind === "text") return { text: this._text };
    const images = SLOTS.map((slot) => this._photos[slot]?.image).filter(Boolean);
    return { images };
  }

  /**
   * Sends the text or the photos to the AI. The three outcomes: a failure that
   * offers the fallback entity, other failures shown on the input step (with a
   * way to go on by hand after `ai_unavailable`), and an answer. An answer
   * without items stays here with a hint; one with items opens the preview.
   */
  async _analyze(attempt) {
    if (!this.writable || !this._ready) return;
    this._request += 1;
    const request = this._request;
    this._step = "analyzing";
    this._attempt = attempt;
    this._error = null;
    this._notice = "";
    this._manual = false;
    this._failure = null;
    let result;
    try {
      result = await this.store.analyze(analyzePayload(this._input(), attempt));
    } catch (raw) {
      if (request !== this._request || !this.isConnected) return;
      const error = toInventoryError(raw);
      if (fallbackOffer(this.settings, { kind: this.kind, attempt, error })) {
        this._failure = error;
        this._step = "fallback";
        this.focusLater("[data-autofocus]");
        return;
      }
      this._step = "input";
      this._error = error;
      this._manual = error.code === "ai_unavailable";
      // Brings the message and the way to go on by hand into view.
      if (this._manual) this.focusLater(".add-manually");
      return;
    }
    if (request !== this._request || !this.isConnected) return;
    const items = Array.isArray(result?.items) ? result.items : [];
    if (items.length === 0) {
      this._step = "input";
      this._notice = this.t(this.kind === "text" ? "analyze_nothing_text" : "analyze_nothing_photo");
      return;
    }
    // The photos are not needed any more; the preview gets only the result.
    for (const slot of SLOTS) this._dropPhoto(slot);
    this.dispatchEvent(
      new CustomEvent("wi-open", {
        bubbles: true,
        composed: true,
        detail: {
          type: "import",
          payload: {
            items,
            kind: this.kind,
            skipped: Number.isInteger(result.skipped) ? result.skipped : 0,
            entity: entityName(this.hass, result.entity_id ?? ""),
          },
        },
      }),
    );
  }

  _stop() {
    this._request += 1;
    this._step = "input";
    this.focusLater(".analyze");
  }

  _openManual() {
    this.dispatchEvent(
      new CustomEvent("wi-open", { bubbles: true, composed: true, detail: { type: "add" } }),
    );
  }

  // -------------------------------------------------------------------------
  // Rendering

  _renderText() {
    const t = this.t;
    const length = textLength(this._text);
    const over = length > MAX_TEXT_CHARS;
    const format = (value) => value.toLocaleString(t.lang === "de" ? "de-DE" : "en-GB");
    return html`
      <p>${t("text_intro")}</p>
      <p class="notice">${t("text_privacy")}</p>
      <div class="field">
        <label for="text">${t("text_label")}</label>
        <textarea
          id="text"
          rows="10"
          data-autofocus
          spellcheck="false"
          aria-invalid=${over ? "true" : "false"}
          aria-describedby="counter"
          .value=${this._text}
          @input=${(event) => {
            this._text = event.target.value;
            this._notice = "";
          }}
        ></textarea>
        <span id="counter" class="hint counter ${over ? "over" : ""}">
          ${t("text_counter", { count: format(length), max: format(MAX_TEXT_CHARS) })}
        </span>
        ${over ? html`<span class="field-error">${t("text_over_limit")}</span>` : nothing}
      </div>
      <p class="secondary">${t("text_send_note", { entity: this._entity("primary") })}</p>
    `;
  }

  _renderSlot(slot) {
    const t = this.t;
    const photo = this._photos[slot];
    const title = t(slot === "front" ? "photo_front" : "photo_back");
    let content;
    if (photo?.image) {
      content = html`
        <img src=${photo.image.url} alt=${title} />
        <div class="buttons">
          <button
            type="button"
            class="btn turn-left"
            aria-label=${t("photo_turn_left")}
            title=${t("photo_turn_left")}
            @click=${() => this._turn(slot, -1)}
          >
            ⟲
          </button>
          <button
            type="button"
            class="btn turn-right"
            aria-label=${t("photo_turn_right")}
            title=${t("photo_turn_right")}
            @click=${() => this._turn(slot, 1)}
          >
            ⟳
          </button>
          <button type="button" class="btn remove" @click=${() => this._dropPhoto(slot)}>
            ${t("photo_remove")}
          </button>
        </div>
      `;
    } else if (photo?.busy) {
      content = html`<p class="placeholder secondary">${t("photo_preparing")}</p>`;
    } else {
      content = html`
        <div class="buttons">
          <button
            type="button"
            class="btn ${slot === "front" ? "primary" : ""} take"
            ?data-autofocus=${slot === "front"}
            @click=${() => this._pick(slot, true)}
          >
            ${icon(ICONS.camera)} ${t("photo_take")}
          </button>
          <button type="button" class="btn choose" @click=${() => this._pick(slot, false)}>
            ${t("photo_choose")}
          </button>
        </div>
        ${photo?.error
          ? html`<span class="field-error" role="alert">${t(photo.error)}</span>`
          : nothing}
      `;
    }
    return html`
      <section class="photo ${slot}" aria-label=${title}>
        <h3>${title}</h3>
        ${content}
        <input
          id="${slot}-camera"
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          @change=${(event) => this._chosen(slot, event)}
        />
        <input
          id="${slot}-file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          hidden
          @change=${(event) => this._chosen(slot, event)}
        />
      </section>
    `;
  }

  _renderPhoto() {
    const t = this.t;
    return html`
      <p>${t("photo_intro")}</p>
      ${this._renderSlot("front")} ${this._renderSlot("back")}
      <p class="secondary">${t("photo_send_note", { entity: this._entity("primary") })}</p>
    `;
  }

  _renderInput() {
    const t = this.t;
    return html`
      <div class="stack">
        ${this.kind === "text" ? this._renderText() : this._renderPhoto()} ${this.renderStatus()}
        ${this._manual
          ? html`<div class="stack manual">
              <p>${t("ai_manual_hint")}</p>
              <div>
                <button type="button" class="btn add-manually" @click=${this._openManual}>
                  ${icon(ICONS.plus)} ${t("ai_manual_button")}
                </button>
              </div>
            </div>`
          : nothing}
        <div class="actions sticky">
          <button type="button" class="btn" @click=${this.close}>${t("cancel")}</button>
          <button
            type="button"
            class="btn primary analyze"
            ?disabled=${!this.writable || !this._ready}
            @click=${() => this._analyze("primary")}
          >
            ${icon(ICONS.sparkles)} ${t("analyze")}
          </button>
        </div>
      </div>
    `;
  }

  _renderAnalyzing() {
    const t = this.t;
    return html`
      <div class="stack">
        <div class="progress" role="status">
          <span class="spinner" aria-hidden="true"></span>
          <p>${t("analyzing", { entity: this._entity(this._attempt) })}</p>
        </div>
        <p class="secondary">${t("analyzing_close")}</p>
        <div class="actions sticky">
          <button type="button" class="btn stop" data-autofocus @click=${this._stop}>
            ${t("cancel")}
          </button>
        </div>
      </div>
    `;
  }

  _renderFallback() {
    const t = this.t;
    const entity = this._entity("fallback");
    return html`
      <div class="stack">
        <p class="notice error" role="alert">${errorText(t, this._failure)}</p>
        <p>
          ${t(this.kind === "text" ? "fallback_question_text" : "fallback_question_photo", {
            entity,
          })}
        </p>
        <div class="actions sticky">
          <button
            type="button"
            class="btn start"
            data-autofocus
            @click=${() => {
              this._step = "input";
              this._error = this._failure;
              this._manual = true;
            }}
          >
            ${t("back")}
          </button>
          <button
            type="button"
            class="btn primary use-fallback"
            ?disabled=${!this.writable}
            @click=${() => this._analyze("fallback")}
          >
            ${t("fallback_confirm")}
          </button>
        </div>
      </div>
    `;
  }

  render() {
    const t = this.t;
    const body = {
      input: () => this._renderInput(),
      analyzing: () => this._renderAnalyzing(),
      fallback: () => this._renderFallback(),
    }[this._step]();
    return this.renderFrame(
      t(this._step === "fallback" ? "fallback_title" : `${this.kind}_title`),
      body,
    );
  }
}

define("wine-inventory-capture-dialog", WineInventoryCaptureDialog);

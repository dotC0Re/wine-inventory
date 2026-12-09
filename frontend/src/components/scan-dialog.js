// Scan to take (spec B.8.14, V-26): one photo of the front label, the AI reads
// it, and the sheet offers the wines found in the stock. Nothing is booked
// without a tap on *Take one* or *Open*.
//
// Inputs: the common ones, `settings` and `hass` (AI entities, their names and
// the temperature unit), and `file`, the photo chosen from the camera button
// of the search field (without it the dialog starts with its own buttons, as
// from the AI menu). Outputs: `wi-open` for the open dialog, the editor or the
// import preview (*Add*), and `wi-list-filter` {query, scope} for *Search*.
//
// Steps: pick, reading, fallback, result. The photo is only AI input and never
// stored (E-04): it lives in this element and is released as soon as the
// answer is there or the dialog closes. Like the photo capture, the dialog is
// never `_busy` while the AI works, so it can be closed; `_request` makes a
// late answer harmless. The second AI entity is tried only after the user
// confirmed it by name (E-03, F-19).

import { css, html, nothing } from "lit";
import { analyzePayload, entityName, fallbackOffer } from "../capture.js";
import { define } from "../define.js";
import { errorText, toInventoryError } from "../errors.js";
import { ICONS, icon } from "../look.js";
import { PhotoError, decodePhoto, renderPhoto } from "../photo.js";
import { scanOutcome, scanQuery } from "../scan.js";
import { describeWine } from "../text.js";
import { DialogContent } from "./base.js";
import { renderTakeSheet, takeSheetStyles } from "./take-sheet.js";

class WineInventoryScanDialog extends DialogContent {
  static properties = {
    settings: { attribute: false },
    hass: { attribute: false },
    /** A photo chosen before the dialog opened, or nothing. */
    file: { attribute: false },
    /** pick, reading, fallback or result. */
    _step: { state: true },
    _attempt: { state: true },
    _failure: { state: true },
    /** The one item of the answer. */
    _item: { state: true },
    _entity: { state: true },
    /** The wine chosen from the list, or null. */
    _wineId: { state: true },
  };

  static styles = [
    ...DialogContent.styles,
    takeSheetStyles,
    css`
      .pick {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .pick .btn {
        flex: 1 1 auto;
      }

      .candidates {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .candidate {
        display: flex;
        flex-direction: column;
        align-items: stretch;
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

      .candidate:hover {
        border-color: color-mix(in srgb, var(--wi-primary) 50%, var(--wi-divider));
      }
    `,
  ];

  constructor() {
    super();
    this.file = null;
    this._step = "pick";
    this._attempt = "primary";
    this._failure = null;
    this._item = null;
    this._entity = "";
    this._wineId = null;
    /** The scaled photo while it is needed: {mimeType, data, url}. */
    this._photo = null;
    this._request = 0;
  }

  connectedCallback() {
    super.connectedCallback();
    if (this.file) {
      const file = this.file;
      this.file = null;
      this._read(file);
    }
  }

  disconnectedCallback() {
    this._request += 1;
    this._dropPhoto();
    super.disconnectedCallback();
  }

  _dropPhoto() {
    if (this._photo) URL.revokeObjectURL(this._photo.url);
    this._photo = null;
  }

  _entityName(attempt) {
    const id = attempt === "fallback" ? this.settings?.ai_fallback_entity : this.settings?.ai_entity;
    return id ? entityName(this.hass, id) : "";
  }

  _pick(camera) {
    this.renderRoot.querySelector(camera ? "#scan-camera" : "#scan-file")?.click();
  }

  _chosen(event) {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (file) this._read(file);
  }

  /** Scales the photo down (F-16, no rotation step) and asks the AI. */
  async _read(file) {
    this._request += 1;
    const request = this._request;
    this._dropPhoto();
    this._error = null;
    this._notice = "";
    this._step = "reading";
    let bitmap;
    try {
      bitmap = await decodePhoto(file);
      const image = await renderPhoto(bitmap, 0);
      if (request !== this._request || !this.isConnected) {
        URL.revokeObjectURL(image.url);
        return;
      }
      this._photo = image;
    } catch (error) {
      if (request !== this._request || !this.isConnected) return;
      this._step = "pick";
      this._notice = this.t(error instanceof PhotoError ? error.key : "photo_unreadable");
      return;
    } finally {
      bitmap?.close?.();
    }
    await this._ask("primary", request);
  }

  async _ask(attempt, request = ++this._request) {
    if (!this._photo || !this.writable) return;
    this._attempt = attempt;
    this._step = "reading";
    this._error = null;
    let result;
    try {
      result = await this.store.analyze(analyzePayload({ images: [this._photo] }, attempt));
    } catch (raw) {
      if (request !== this._request || !this.isConnected) return;
      const error = toInventoryError(raw);
      if (fallbackOffer(this.settings, { kind: "photo", attempt, error })) {
        this._failure = error;
        this._step = "fallback";
        this.focusLater("[data-autofocus]");
        return;
      }
      this._dropPhoto();
      this._step = "pick";
      this._error = error;
      return;
    }
    if (request !== this._request || !this.isConnected) return;
    this._dropPhoto();
    const item = Array.isArray(result?.items) ? result.items[0] : null;
    if (!item) {
      this._step = "pick";
      this._notice = this.t("analyze_nothing_photo");
      return;
    }
    this._item = item;
    this._entity = entityName(this.hass, result.entity_id ?? "");
    this._wineId = null;
    this._step = "result";
    this.focusLater("[data-autofocus]");
  }

  _cancel() {
    this._request += 1;
    this._dropPhoto();
    this._step = "pick";
  }

  _add() {
    this.dispatchEvent(
      new CustomEvent("wi-open", {
        bubbles: true,
        composed: true,
        detail: {
          type: "import",
          payload: { items: [this._item], kind: "photo", skipped: 0, entity: this._entity },
        },
      }),
    );
  }

  _search() {
    this.dispatchEvent(
      new CustomEvent("wi-list-filter", {
        bubbles: true,
        composed: true,
        detail: { query: scanQuery(this._item), scope: "all" },
      }),
    );
    this.close();
  }

  // -------------------------------------------------------------------------
  // Rendering

  _renderPick() {
    const t = this.t;
    return html`
      <div class="stack">
        <p>${t("scan_intro")}</p>
        <div class="pick">
          <button
            type="button"
            class="btn primary camera"
            data-autofocus
            ?disabled=${!this.writable}
            @click=${() => this._pick(true)}
          >
            ${icon(ICONS.camera)} ${t("photo_take")}
          </button>
          <button
            type="button"
            class="btn choose"
            ?disabled=${!this.writable}
            @click=${() => this._pick(false)}
          >
            ${t("photo_choose")}
          </button>
        </div>
        <p class="secondary">${t("scan_send_note", { entity: this._entityName("primary") })}</p>
        ${this.renderStatus()}
        <input
          id="scan-camera"
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          @change=${this._chosen}
        />
        <input
          id="scan-file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          hidden
          @change=${this._chosen}
        />
        <div class="actions sticky">
          <button type="button" class="btn" @click=${this.close}>${t("cancel")}</button>
        </div>
      </div>
    `;
  }

  _renderReading() {
    const t = this.t;
    return html`
      <div class="stack">
        <div class="progress" role="status">
          <span class="spinner" aria-hidden="true"></span>
          <p>${t("scan_reading")}</p>
        </div>
        <div class="actions sticky">
          <button type="button" class="btn stop" @click=${this._cancel}>${t("cancel")}</button>
        </div>
      </div>
    `;
  }

  _renderFallback() {
    const t = this.t;
    return html`
      <div class="stack">
        <p class="notice error" role="alert">${errorText(t, this._failure)}</p>
        <p>${t("fallback_question_photo", { entity: this._entityName("fallback") })}</p>
        <div class="actions sticky">
          <button type="button" class="btn" data-autofocus @click=${this._cancel}>
            ${t("back")}
          </button>
          <button
            type="button"
            class="btn primary use-fallback"
            ?disabled=${!this.writable}
            @click=${() => this._ask("fallback")}
          >
            ${t("fallback_confirm")}
          </button>
        </div>
      </div>
    `;
  }

  _renderList(candidates) {
    const t = this.t;
    return html`
      <p>${t("scan_several")}</p>
      <ul class="candidates">
        ${candidates.map(({ wine, sameVintage }) => {
          const parts = [describeWine(t, wine)];
          if (wine.location) parts.push(wine.location);
          parts.push(t.count("bottles", wine.quantity));
          if (!sameVintage) parts.push(t("scan_other_vintage"));
          return html`<li>
            <button
              type="button"
              class="candidate"
              data-id=${wine.id}
              @click=${() => {
                this._wineId = wine.id;
                this.focusLater("[data-autofocus]");
              }}
            >
              ${this.renderWineLine(wine, { meta: parts.join(" · ") })}
            </button>
          </li>`;
        })}
      </ul>
    `;
  }

  _renderNone() {
    const t = this.t;
    const name = scanQuery(this._item);
    return html`
      <p class="none">${t("scan_not_in_stock")}</p>
      ${name ? html`<p class="secondary">${t("scan_recognized", { name })}</p>` : nothing}
      <div class="take-actions">
        <button
          type="button"
          class="btn primary add"
          data-autofocus
          ?disabled=${!this.writable}
          @click=${this._add}
        >
          ${t("scan_add")}
        </button>
        <button type="button" class="btn search" ?disabled=${!name} @click=${this._search}>
          ${t("scan_search")}
        </button>
      </div>
    `;
  }

  _renderResult() {
    const t = this.t;
    const outcome = scanOutcome(this._item, this.data?.wines);
    let body;
    let back = nothing;
    if (this._wineId) {
      body = renderTakeSheet(this, this._wineId);
      if (outcome.kind === "list") {
        back = html`<button
          type="button"
          class="btn back"
          @click=${() => {
            this._wineId = null;
          }}
        >
          ${t("back")}
        </button>`;
      }
    } else if (outcome.kind === "wine") {
      body = renderTakeSheet(this, outcome.wine.id);
    } else if (outcome.kind === "list") {
      body = this._renderList(outcome.candidates);
    } else {
      body = this._renderNone();
    }
    return html`
      <div class="stack">
        ${body} ${this.renderStatus()}
        <div class="actions sticky">
          ${back}
          <button type="button" class="btn again" @click=${this._cancel}>
            ${t("scan_again")}
          </button>
          <button type="button" class="btn" @click=${this.close}>${t("close")}</button>
        </div>
      </div>
    `;
  }

  render() {
    const t = this.t;
    const body = {
      pick: () => this._renderPick(),
      reading: () => this._renderReading(),
      fallback: () => this._renderFallback(),
      result: () => this._renderResult(),
    }[this._step]();
    return this.renderFrame(t(this._step === "fallback" ? "fallback_title" : "scan_title"), body);
  }
}

define("wine-inventory-scan-dialog", WineInventoryScanDialog);

// Editor for a wine's master data. It never changes the quantity. Everything it
// sends carries the revision the form is based on (spec B.4). "Complete with AI"
// (B.8.4) only fills the form; nothing is saved before Save.

import { css, html, nothing } from "lit";
import {
  applyEnrichment,
  canEnrich,
  enrichPayload,
  enrichRows,
  hintView,
  keepsAiWindow,
  reasonText,
  withWindowSource,
} from "../assist.js";
import { entityName, fallbackOffer } from "../capture.js";
import { entryLine, lastPaid, originSummary, takesBookedValue } from "../acquisition.js";
import { formatEntryDate, summaryText } from "../consumption.js";
import { define } from "../define.js";
import { errorText, toInventoryError } from "../errors.js";
import { centsToInput, localeFor, parseEuro } from "../format.js";
import { ICONS, bottle, icon, openedPill, statusLabel } from "../look.js";
import {
  daysLabel,
  differsOnlyInStock,
  keepingHint,
  openedOf,
  openedSummary,
  recordView,
  stateWord,
  wineOpenView,
} from "../opened.js";
import { formatEuros } from "../stats.js";
import {
  changedFields,
  findDuplicates,
  formFromWine,
  needsWindowQuestion,
  parseForm,
  rebaseForm,
} from "../logic.js";
import {
  clampReserved,
  parseReservation,
  rebaseReservation,
  reservationChanges,
  reservationForm,
  reservedOf,
  reservedSteps,
  showsReservedNote,
  stepReserved,
} from "../reservation.js";
import { wineLabel } from "../store.js";
import { describeVariant, describeWine } from "../text.js";
import "./open-dialog.js";
import "./origin-dialog.js";
import "./reason-dialog.js";
import { WineFormContent } from "./wine-form.js";

class WineInventoryEditorDialog extends WineFormContent {
  static properties = {
    wineId: { attribute: false },
    settings: { attribute: false },
    hass: { attribute: false },
    /** form, window, duplicate, delete, enriching, enrich_fallback or enrich */
    _step: { state: true },
    _gone: { state: true },
    /** The selection of "Complete with AI": rows, chosen fields, entity, reason. */
    _enrich: { state: true },
    _enrichAttempt: { state: true },
    _enrichFailure: { state: true },
    /** The consumption log of this wine, {revision, entries}, or null (B.8.7). */
    _log: { state: true },
    /** The log entry whose reason is being changed, or null. */
    _entry: { state: true },
    /** The acquisition log of this wine, {revision, entries}, or null (B.8.10). */
    _acquisitions: { state: true },
    /** The acquisition entry being changed, or null. */
    _originEntry: { state: true },
    /** Whether the origin dialog records an origin for bottles in stock. */
    _originAdd: { state: true },
    /** The local day; a new day renders the days of the open bottles again. */
    today: { type: String },
    /** The open record being changed, or null (B.8.12). */
    _openedRecord: { state: true },
    /** Whether the open dialog opens a new bottle. */
    _openedAdd: { state: true },
  };

  static styles = [
    ...WineFormContent.styles,
    css`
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

      .consumed summary .summary-text {
        margin-left: 8px;
        font-weight: 400;
        color: var(--wi-text-2);
      }

      .consumed ul {
        display: flex;
        flex-direction: column;
        margin: 0;
        padding: 0 0 8px;
        list-style: none;
      }

      .consumed .entry {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        width: 100%;
        min-height: 44px;
        padding: 8px 4px;
        border: 0;
        border-bottom: 1px solid var(--wi-divider);
        border-radius: 0;
        background: none;
        color: var(--wi-text);
        font: inherit;
        text-align: start;
        cursor: pointer;
      }

      .consumed .entry:hover:not(:disabled) {
        background: color-mix(in srgb, currentColor 6%, transparent);
      }

      .consumed .history-link {
        padding-bottom: 8px;
      }

      .last-paid {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0 8px;
        margin-top: -6px;
        font-size: 0.875rem;
        color: var(--wi-text-2);
      }

      .consumed .entry .note {
        color: var(--wi-text-2);
        overflow-wrap: anywhere;
      }

      /* Open bottles (B.8.12): each record with its own Finished button. */
      .opened-record {
        display: flex;
        align-items: center;
        gap: 8px;
        border-bottom: 1px solid var(--wi-divider);
      }

      .consumed .opened-record .entry {
        flex: 1;
        min-width: 0;
        border-bottom: 0;
      }

      .opened-record .when {
        font-weight: 500;
      }

      .opened-record .finish {
        flex: none;
      }

      .rule-of-thumb.differs {
        color: color-mix(in srgb, var(--wi-warning) 70%, var(--wi-text));
      }

      /* Reserved bottles (B.8.9): label and stepper on one line. */
      .reserved-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px 12px;
      }

      .reserved-stepper {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .reserved-stepper .btn {
        width: 44px;
        height: 44px;
        padding: 0;
        font-size: 1.4rem;
        line-height: 1;
      }

      .reserved-stepper output {
        min-width: 4.5em;
        text-align: center;
        font-variant-numeric: tabular-nums;
      }

      .reserved-stepper output strong {
        font-size: 1.15rem;
      }
    `,
  ];

  constructor() {
    super();
    this._step = "form";
    this._gone = false;
    /** {revision, wine}: what the user is looking at. */
    this._base = null;
    this._baseForm = null;
    /** The reservation of the wine the form is based on (B.8.9). */
    this._baseReservation = null;
    this._windowAnswered = false;
    this._duplicateFields = null;
    this._enrich = null;
    this._enrichAttempt = "primary";
    this._enrichFailure = null;
    this._log = null;
    this._entry = null;
    this._acquisitions = null;
    this._originEntry = null;
    this._originAdd = false;
    this.today = "";
    this._openedRecord = null;
    this._openedAdd = false;
    /** Revision of the list the log was last requested for. */
    this._logFor = null;
    this._logRequest = 0;
    /** The window "Complete with AI" put into the form, {from, until}, or null. */
    this._aiWindow = null;
    this._aiReason = "";
    /** Counts AI requests; an answer for an older one is ignored. */
    this._request = 0;
  }

  disconnectedCallback() {
    // Closing the editor drops an answer still to come.
    this._request += 1;
    this._logRequest += 1;
    super.disconnectedCallback();
  }

  willUpdate() {
    if (!this._base && this.data) {
      const wine = this.data.wines.find((entry) => entry.id === this.wineId);
      if (!wine) {
        this._gone = true;
        return;
      }
      this._base = { revision: this.data.revision, wine };
      this._baseForm = formFromWine(wine, this.t.lang);
      this._baseReservation = reservationForm(wine);
      this._form = { ...this._baseForm, ...this._baseReservation };
    } else if (this._form && this.data) {
      // The stock may fall while the editor is open: never reserve more than it.
      const quantity = this._currentWine?.quantity;
      if (Number.isInteger(quantity) && this._form.reserved > quantity) {
        this._form = { ...this._form, reserved: clampReserved(this._form.reserved, quantity) };
      }
    }
  }

  updated(changed) {
    // Loaded when the editor opens and again whenever the inventory changed.
    if (!this.store || !this.data || this._gone) return;
    const revision = this.data.revision;
    if (this._logFor === null || (changed.has("data") && revision !== this._logFor)) {
      this._loadLog(revision);
    } else if (changed.has("connected") && this.connected && this._log === null) {
      this._loadLog(revision);
    }
  }

  /** The log is a side detail: a failure leaves the section out or as it was. */
  async _loadLog(revision) {
    this._logFor = revision;
    this._logRequest += 1;
    const request = this._logRequest;
    try {
      const [log, acquisitions] = await Promise.all([
        this.store.loadConsumption(this.wineId),
        // Without the command (an older server) the section is left out.
        this.store.loadAcquisitions(this.wineId).catch(() => null),
      ]);
      if (request === this._logRequest && this.isConnected) {
        this._log = log;
        this._acquisitions = acquisitions;
      }
    } catch {
      if (request === this._logRequest) this._logFor = -1;
    }
  }

  /** The wine as it is now, which may be newer than the one being edited. */
  get _currentWine() {
    return this.data?.wines.find((entry) => entry.id === this.wineId);
  }

  get _label() {
    return wineLabel(this._base.wine);
  }

  _goTo(step, focus = "[data-autofocus]") {
    this._step = step;
    this._error = null;
    this.focusLater(focus);
  }

  /** After a conflict: keep the input, take over what others changed. */
  _rebase() {
    // The store is ahead of the `data` property until the next render.
    const wine = this.store.data?.wines.find((entry) => entry.id === this.wineId);
    this._goTo("form", "[type='submit']");
    if (!wine) {
      this._gone = true;
      return;
    }
    const baseForm = formFromWine(wine, this.t.lang);
    const baseReservation = reservationForm(wine);
    this._form = {
      ...rebaseForm(this._baseForm, this._form, baseForm),
      ...rebaseReservation(this._baseReservation, this._form, baseReservation, wine.quantity),
    };
    this._baseForm = baseForm;
    this._baseReservation = baseReservation;
    this._base = { revision: this.store.data.revision, wine };
    this._windowAnswered = false;
    this._notice = this.t("conflict_notice");
  }

  _handleChangeError(error) {
    if (error.code === "conflict" || error.code === "not_found") {
      this._rebase();
      return true;
    }
    return false;
  }

  _parse() {
    const { fields, errors: formErrors } = parseForm(this._form, { baseWine: this._base.wine });
    const quantity = this._currentWine?.quantity ?? this._base.wine.quantity;
    const reservation = parseReservation(this._form, quantity);
    const errors = { ...formErrors, ...reservation.errors };
    if (Object.keys(errors).length) this._goTo("form", "[aria-invalid='true']");
    if (this.showFieldErrors(errors)) return null;
    // A window the AI suggested and the user kept is an AI estimate (B.8.4).
    return { ...withWindowSource(fields, this._aiWindow), ...reservation.fields };
  }

  // -------------------------------------------------------------------------
  // Complete with AI (B.8.4)

  _entity(attempt) {
    const settings = this.settings;
    const id = attempt === "fallback" ? settings?.ai_fallback_entity : settings?.ai_entity;
    return id ? entityName(this.hass, id) : "";
  }

  async _askEnrich(attempt) {
    if (!this.canWrite) return;
    const { payload, errors } = enrichPayload(this._form, attempt, this.wineId);
    if (!payload) {
      this.showFieldErrors(errors);
      return;
    }
    this._request += 1;
    const request = this._request;
    this._enrichAttempt = attempt;
    this._enrichFailure = null;
    this._notice = "";
    this._goTo("enriching", ".stop");
    let result;
    try {
      result = await this.store.enrich({ ...payload, language: this.t.lang });
    } catch (raw) {
      if (request !== this._request || !this.isConnected) return;
      const error = toInventoryError(raw);
      if (fallbackOffer(this.settings, { kind: "text", attempt, error })) {
        this._enrichFailure = error;
        this._goTo("enrich_fallback");
        return;
      }
      this._goTo("form", ".enrich");
      this._error = error;
      return;
    }
    if (request !== this._request || !this.isConnected) return;
    const rows = enrichRows(this._form, result?.suggestions);
    this._enrich = {
      rows,
      chosen: new Set(rows.filter((row) => row.checked).map((row) => row.field)),
      entity: entityName(this.hass, result?.entity_id ?? this._entity(attempt)),
      reason: reasonText(result),
      hint: hintView(result),
    };
    this._goTo("enrich", rows.length ? ".suggestion input" : "[data-autofocus]");
  }

  _stopEnrich() {
    this._request += 1;
    this._goTo("form", ".enrich");
  }

  _toggleSuggestion(field, checked) {
    const chosen = new Set(this._enrich.chosen);
    if (checked) chosen.add(field);
    else chosen.delete(field);
    this._enrich = { ...this._enrich, chosen };
  }

  _applyEnrich() {
    const { rows, chosen, reason } = this._enrich;
    const { form, aiWindow } = applyEnrichment(this._form, rows, chosen);
    this._form = form;
    if (aiWindow) {
      this._aiWindow = aiWindow;
      this._aiReason = reason;
    }
    this._enrich = null;
    this._goTo("form", ".enrich");
    this._notice = this.t("enrich_applied");
  }

  async _submit(event) {
    event.preventDefault();
    if (!this.canWrite) return;
    const fields = this._parse();
    if (!fields) return;
    if (!this._windowAnswered && needsWindowQuestion(this._base.wine, fields)) {
      this._notice = "";
      this._goTo("window");
      return;
    }
    await this._save(fields, false);
  }

  async _save(fields, confirmDuplicate) {
    const changes = {
      ...changedFields(this._base.wine, fields),
      ...reservationChanges(this._base.wine, fields),
    };
    if (Object.keys(changes).length === 0) {
      this.close();
      return;
    }
    const done = await this.send(
      () =>
        this.store.save(this._base.revision, this.wineId, changes, this._label, {
          confirmDuplicate,
        }),
      (error) => {
        if (error.code === "duplicate" && !confirmDuplicate) {
          this._duplicateFields = fields;
          this._goTo("duplicate");
          return true;
        }
        return this._handleChangeError(error);
      },
    );
    if (done) this.close();
  }

  async _answerWindow(answer) {
    this._windowAnswered = true;
    if (answer === "change") {
      this._goTo("form", "#drinkFrom");
      return;
    }
    if (answer === "remove") {
      this._form = { ...this._form, drinkFrom: "", drinkUntil: "" };
    }
    const fields = this._parse();
    if (!fields) return;
    this._goTo("form", "[type='submit']");
    await this._save(fields, false);
  }

  async _delete(withHistory = false) {
    if (!this.canWrite) return;
    const done = await this.send(
      () =>
        this.store.delete(this._base.revision, this.wineId, this._label, { withHistory }),
      (error) => this._handleChangeError(error),
    );
    if (done) this.close();
  }

  _renderWindowQuestion() {
    const t = this.t;
    const { drink_from: from, drink_until: until } = this._base.wine;
    return html`
      <div class="stack">
        <p>${t("window_text", { from, until })}</p>
        ${this.renderStatus()}
        <button
          type="button"
          class="btn primary"
          data-autofocus
          ?disabled=${!this.canWrite}
          @click=${() => this._answerWindow("keep")}
        >
          ${t("window_keep")}
        </button>
        <button type="button" class="btn" @click=${() => this._answerWindow("change")}>
          ${t("window_change")}
        </button>
        <button
          type="button"
          class="btn danger"
          ?disabled=${!this.canWrite}
          @click=${() => this._answerWindow("remove")}
        >
          ${t("window_remove")}
        </button>
        <div class="actions">
          <button type="button" class="btn" @click=${() => this._goTo("form", "[type='submit']")}>
            ${t("back")}
          </button>
        </div>
      </div>
    `;
  }

  _renderDuplicate() {
    const t = this.t;
    const matches = findDuplicates(this.data.wines, this._duplicateFields, this.wineId);
    return html`
      <div class="stack">
        <p>${t("duplicate_save_text")}</p>
        ${this.renderStatus()}
        ${matches.length
          ? html`<ul class="matches">
                ${matches.map(
                  (wine) => html`<li>
                    ${this.renderWineLine(wine, {
                      meta: `${describeVariant(t, wine)} · ${t("similar_stock", {
                        count: wine.quantity,
                      })}`,
                    })}
                    <button type="button" class="btn open" @click=${() => this._open(wine)}>
                      ${t("duplicate_open_existing")}
                    </button>
                  </li>`,
                )}
              </ul>
              <p class="hint">${t("duplicate_open_hint")}</p>`
          : html`<p>${t("duplicate_unlisted")}</p>`}
        <div class="actions sticky">
          <button
            type="button"
            class="btn start"
            data-autofocus
            ?disabled=${this._busy}
            @click=${() => this._goTo("form", "#name")}
          >
            ${t("back")}
          </button>
          <button
            type="button"
            class="btn primary"
            ?disabled=${!this.canWrite}
            @click=${() => this._save(this._duplicateFields, true)}
          >
            ${t("duplicate_save_anyway")}
          </button>
        </div>
      </div>
    `;
  }

  _stepReserved(delta, quantity) {
    this._set("reserved", stepReserved(this._form.reserved, delta, quantity));
  }

  /**
   * Reserved bottles with a note (B.8.9): a stepper from 0 to the stock and
   * the note while at least one bottle is reserved. Left out while the wine
   * has no stock, as there is nothing to reserve.
   */
  _renderReserved(quantity) {
    const t = this.t;
    if (quantity <= 0 && reservedOf(this._base.wine) === 0) return nothing;
    const reserved = clampReserved(this._form.reserved, quantity);
    const steps = reservedSteps(reserved, quantity);
    return this.renderSection(
      "reserved-section",
      t("section_reserved"),
      html`
        <div class="reserved-row">
          <span id="reserved-label">${t("reserved_count")}</span>
          <div class="reserved-stepper" role="group" aria-labelledby="reserved-label">
            <button
              type="button"
              class="btn reserved-minus"
              aria-label=${t("reserved_decrease")}
              ?disabled=${!this.canWrite || !steps.down}
              @click=${() => this._stepReserved(-1, quantity)}
            >
              −
            </button>
            <output aria-live="polite" aria-atomic="true">
              <strong>${reserved}</strong>
              <span class="hint">${t("reserved_of_stock", { quantity })}</span>
            </output>
            <button
              type="button"
              class="btn reserved-plus"
              aria-label=${t("reserved_increase")}
              ?disabled=${!this.canWrite || !steps.up}
              @click=${() => this._stepReserved(1, quantity)}
            >
              +
            </button>
          </div>
        </div>
        ${this._errors.reserved ? this._errorFor("reserved") : nothing}
        ${showsReservedNote(reserved)
          ? this.renderInput("reservedNote", t("reserved_note"), {
              hint: t("reserved_note_hint"),
            })
          : nothing}
        <span class="hint">${t("reserved_hint")}</span>
      `,
    );
  }

  /**
   * After a change of the open bottles: they change the stock and the
   * revision, not what the form edits. The form takes over what the server
   * now has, keeping what the user has typed, so that Save does not report a
   * conflict for the user's own booking.
   */
  _followOpenedChange() {
    const data = this.store.data;
    const wine = data?.wines.find((entry) => entry.id === this.wineId);
    if (!wine) return;
    // Another change of the wine (a cancelled dialog, master data edited
    // elsewhere) stays a conflict at the next Save (B.4).
    if (!differsOnlyInStock(this._base.wine, wine)) return;
    const baseForm = formFromWine(wine, this.t.lang);
    const baseReservation = reservationForm(wine);
    this._form = {
      ...rebaseForm(this._baseForm, this._form, baseForm),
      ...rebaseReservation(this._baseReservation, this._form, baseReservation, wine.quantity),
    };
    this._baseForm = baseForm;
    this._baseReservation = baseReservation;
    this._base = { revision: data.revision, wine };
  }

  async _finishOpened(record) {
    if (!this.canWrite) return;
    const done = await this.send(
      () => this.store.finishOpened(this.store.data.revision, record.id, this._label),
      (error) => {
        // The inventory is reloaded: the list shows what is left; try again.
        if (error.code !== "conflict" && error.key !== "opened_not_found") return false;
        this._notice = this.t("conflict_notice");
        return true;
      },
    );
    if (done) this._followOpenedChange();
  }

  /**
   * The open bottles of this wine (B.8.12): each record with its day count,
   * state, hint, note and "Finished", and "Open a bottle". Collapsed, with a
   * summary; left out for a wine without stock and without a record.
   */
  _renderOpened(quantity) {
    const t = this.t;
    const wine = this._currentWine ?? this._base.wine;
    const view = wineOpenView(wine, this.store.timeZone);
    if (!view && quantity <= 0) return nothing;
    const locale = localeFor(t.lang);
    return html`
      <details class="consumed opened">
        <summary>
          ${t("section_opened")}
          ${view ? html`<span class="summary-text">${openedSummary(t, view)}</span>` : nothing}
        </summary>
        ${view
          ? html`<ul>
              ${view.records.map(({ record }) => {
                const item = recordView(record, this.store.timeZone);
                const date = formatEntryDate(record.opened_at, locale, this.store.timeZone);
                const hint = keepingHint(t, wine.wine_type, record.preservation, record);
                const label = [date, daysLabel(t, item.days), stateWord(t, item.state), hint]
                  .concat(record.note ? [record.note] : [])
                  .join(", ");
                return html`<li class="opened-record" data-id=${record.id}>
                  <button
                    type="button"
                    class="entry"
                    aria-label=${t("opened_record_open", { entry: label })}
                    ?disabled=${!this.canWrite}
                    @click=${() => {
                      this._openedRecord = record;
                    }}
                  >
                    <span class="when">${date} · ${daysLabel(t, item.days)}</span>
                    ${openedPill(stateWord(t, item.state), item.state)}
                    ${hint ? html`<span class="note">${hint}</span>` : nothing}
                    ${record.note ? html`<span class="note">${record.note}</span>` : nothing}
                  </button>
                  <button
                    type="button"
                    class="btn finish"
                    aria-label=${t("opened_finish_label", { entry: label })}
                    ?disabled=${!this.canWrite}
                    @click=${() => this._finishOpened(record)}
                  >
                    ${t("opened_finish")}
                  </button>
                </li>`;
              })}
            </ul>`
          : nothing}
        <div class="history-link">
          <button
            type="button"
            class="btn text add-opened"
            ?disabled=${!this.canWrite}
            @click=${() => {
              this._openedAdd = true;
            }}
          >
            ${icon(ICONS.glass)} ${t("opened_add")}
          </button>
        </div>
      </details>
    `;
  }

  _renderOpenedDialog() {
    if (!this._openedRecord && !this._openedAdd) return nothing;
    return html`<wine-inventory-open-dialog
      .store=${this.store}
      .t=${this.t}
      .data=${this.data}
      .writable=${this.writable}
      .connected=${this.connected}
      .wineId=${this.wineId}
      .entry=${this._openedRecord ?? undefined}
      .today=${this.today}
      @wi-close=${(event) => {
        // Only the open dialog closes, not the editor around it.
        event.stopPropagation();
        this._openedRecord = null;
        this._openedAdd = false;
        this._followOpenedChange();
      }}
    ></wine-inventory-open-dialog>`;
  }

  /** The collapsed list of consumed bottles; only for a wine that has entries. */
  _renderConsumed() {
    const t = this.t;
    const entries = this._log?.entries ?? [];
    if (entries.length === 0) return nothing;
    const locale = localeFor(t.lang);
    return html`
      <details class="consumed">
        <summary>
          ${t("consumption_title")}
          <span class="summary-text">${summaryText(t, entries)}</span>
        </summary>
        <ul>
          ${entries.map((entry) => {
            const text = t("consumption_entry", {
              date: formatEntryDate(entry.at, locale, this.store.timeZone),
              count: entry.count,
              reason: t(`reason_${entry.reason}`),
            });
            return html`<li>
              <button
                type="button"
                class="entry"
                aria-label=${t("consumption_entry_open", {
                  entry: entry.note ? `${text}, ${entry.note}` : text,
                })}
                ?disabled=${!this.canWrite}
                @click=${() => {
                  this._entry = entry;
                }}
              >
                <span>${text}</span>
                ${entry.note ? html`<span class="note">${entry.note}</span>` : nothing}
              </button>
            </li>`;
          })}
        </ul>
        <div class="history-link">
          <button type="button" class="btn text show-history" @click=${this._showInHistory}>
            ${icon(ICONS.search)} ${t("consumption_show_history")}
          </button>
        </div>
      </details>
    `;
  }

  /**
   * A change of the log moves the revision but not the wine. If the wine is
   * unchanged, the form stays based on it, so Save does not report a conflict.
   * `bookedCents` is the price of the entry just saved, if any.
   */
  _followLogChange(bookedCents = null) {
    const data = this.store.data;
    const wine = data?.wines.find((entry) => entry.id === this.wineId);
    if (!wine) return;
    if (JSON.stringify(wine) === JSON.stringify(this._base.wine)) {
      this._base = { revision: data.revision, wine: this._base.wine };
      return;
    }
    // A bought entry with a price gives a wine without a reference value that
    // value (B.8.10): take that over quietly, keeping what was typed. Any
    // other change of the wine is reported as a conflict at the next Save.
    if (!takesBookedValue(this._base.wine, wine, bookedCents)) return;
    const baseForm = formFromWine(wine, this.t.lang);
    this._form = rebaseForm(this._baseForm, this._form, baseForm);
    this._baseForm = baseForm;
    this._base = { revision: data.revision, wine };
  }

  /** "Last paid: …" with a button, when the newest priced purchase differs from the field. */
  _renderLastPaid() {
    const t = this.t;
    const paid = lastPaid(this._acquisitions?.entries);
    if (paid === null) return nothing;
    const current = parseEuro(this._form.value);
    if (!current.error && current.cents === paid) return nothing;
    return html`<div class="last-paid">
      <span>${t("origin_last_paid", { price: formatEuros(paid, t.lang) })}</span>
      <button
        type="button"
        class="btn text use-paid"
        ?disabled=${!this.canWrite}
        @click=${() => this._set("value", centsToInput(paid, t.lang))}
      >
        ${t("origin_use_value")}
      </button>
    </div>`;
  }

  /**
   * The collapsed origin of this wine's bottles (B.8.10): a summary, the
   * entries newest first and "Add origin" while there is stock.
   */
  _renderOrigin(quantity) {
    const t = this.t;
    const entries = this._acquisitions?.entries;
    if (!entries || (entries.length === 0 && quantity <= 0)) return nothing;
    const locale = localeFor(t.lang);
    const price = (cents) => formatEuros(cents, t.lang);
    return html`
      <details class="consumed origin">
        <summary>
          ${t("origin_title")}
          <span class="summary-text">${originSummary(t, entries)}</span>
        </summary>
        ${entries.length
          ? html`<ul>
              ${entries.map((entry) => {
                const text = `${formatEntryDate(entry.at, locale, this.store.timeZone)}: ${entryLine(t, entry, price)}`;
                const label = [text, entry.stock_neutral ? t("origin_afterwards") : "", entry.note]
                  .filter(Boolean)
                  .join(", ");
                return html`<li>
                  <button
                    type="button"
                    class="entry"
                    aria-label=${t("origin_entry_open", { entry: label })}
                    ?disabled=${!this.canWrite}
                    @click=${() => {
                      this._originEntry = entry;
                    }}
                  >
                    <span>${text}</span>
                    ${entry.stock_neutral
                      ? html`<span class="note">${t("origin_afterwards")}</span>`
                      : nothing}
                    ${entry.note ? html`<span class="note">${entry.note}</span>` : nothing}
                  </button>
                </li>`;
              })}
            </ul>`
          : nothing}
        ${quantity > 0
          ? html`<div class="history-link">
              <button
                type="button"
                class="btn text add-origin"
                ?disabled=${!this.canWrite}
                @click=${() => {
                  this._originAdd = true;
                }}
              >
                ${icon(ICONS.plus)} ${t("origin_add")}
              </button>
            </div>`
          : nothing}
      </details>
    `;
  }

  _renderOriginDialog() {
    if (!this._originEntry && !this._originAdd) return nothing;
    return html`<wine-inventory-origin-dialog
      .store=${this.store}
      .t=${this.t}
      .data=${this.data}
      .writable=${this.writable}
      .connected=${this.connected}
      .wineId=${this.wineId}
      .entry=${this._originEntry}
      .adding=${this._originAdd}
      .revision=${this._originAdd ? undefined : this._acquisitions?.revision}
      .deletable=${true}
      @wi-close=${(event) => {
        // Only the origin dialog closes, not the editor around it.
        event.stopPropagation();
        this._originEntry = null;
        this._originAdd = false;
        this._followLogChange(event.detail?.priceCents);
      }}
    ></wine-inventory-origin-dialog>`;
  }

  _renderEntryDialog() {
    if (!this._entry) return nothing;
    return html`<wine-inventory-reason-dialog
      .store=${this.store}
      .t=${this.t}
      .data=${this.data}
      .writable=${this.writable}
      .connected=${this.connected}
      .wineId=${this.wineId}
      .entry=${this._entry}
      .revision=${this._log?.revision}
      .deletable=${true}
      @wi-close=${(event) => {
        // Only the entry dialog closes, not the editor around it.
        event.stopPropagation();
        this._entry = null;
        this._followLogChange();
      }}
    ></wine-inventory-reason-dialog>`;
  }

  /** Leaves the editor for the history view, filtered to this wine (B.8.8). */
  _showInHistory() {
    this.dispatchEvent(
      new CustomEvent("wi-show-history", {
        detail: { wineId: this.wineId, label: this._label },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** Leaves the editor and opens the quantity dialog of another wine. */
  _open(wine) {
    this.dispatchEvent(
      new CustomEvent("wi-open", {
        detail: { type: "quantity", wineId: wine.id },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** Leaves the editor and opens the add dialog for another vintage of this wine. */
  _newVintage() {
    this.dispatchEvent(
      new CustomEvent("wi-open", {
        detail: { type: "add", wineId: this.wineId },
        bubbles: true,
        composed: true,
      }),
    );
  }

  _renderDeleteQuestion() {
    const t = this.t;
    // Entries of both logs keep a wine in the archive (B.8.8, F-102).
    const entries =
      (this._log?.entries.length ?? 0) + (this._acquisitions?.entries.length ?? 0);
    // Open bottles go with the wine and never keep it in the archive (B.8.12).
    const opened = openedOf(this._currentWine ?? this._base.wine).length;
    return html`
      <div class="stack">
        <p>
          ${entries
            ? t.count("delete_text_history", entries, { wine: this._label })
            : t("delete_text", { wine: this._label })}
        </p>
        ${opened ? html`<p>${t.count("delete_text_opened", opened)}</p>` : nothing}
        ${this.renderWineLine(this._currentWine ?? this._base.wine)}
        ${this.renderStatus()}
        <div class="actions sticky">
          <button
            type="button"
            class="btn"
            data-autofocus
            ?disabled=${this._busy}
            @click=${() => this._goTo("form", "[type='submit']")}
          >
            ${t("cancel")}
          </button>
          ${entries
            ? html`
                <button
                  type="button"
                  class="btn primary confirm-archive"
                  ?disabled=${!this.canWrite}
                  @click=${() => this._delete(false)}
                >
                  ${t("delete_archive")}
                </button>
                <button
                  type="button"
                  class="btn danger filled confirm-delete"
                  ?disabled=${!this.canWrite}
                  @click=${() => this._delete(true)}
                >
                  ${t("delete_with_history")}
                </button>
              `
            : html`
                <button
                  type="button"
                  class="btn danger filled confirm-delete"
                  ?disabled=${!this.canWrite}
                  @click=${() => this._delete(false)}
                >
                  ${t("delete_confirm")}
                </button>
              `}
        </div>
      </div>
    `;
  }

  _renderForm() {
    const t = this.t;
    const current = this._currentWine;
    const quantity = current?.quantity ?? this._base.wine.quantity;
    const source = this._base.wine.maturity_source;
    let windowHint =
      source === "unknown"
        ? ""
        : `${t("window_origin", { source: t(`source_${source}`) })}. ${t("window_origin_changed")}`;
    if (keepsAiWindow(this._form, this._aiWindow)) {
      const origin = this._aiReason
        ? t("enrich_window_reason", { reason: this._aiReason })
        : `${t("window_origin", { source: t("source_ai_estimate") })}.`;
      windowHint = `${origin} ${t("window_origin_changed")}`;
    }
    const wine = current ?? this._base.wine;
    return html`
      <form novalidate @submit=${this._submit}>
        <div class="wine-head">
          ${bottle(wine.wine_type)}
          <div class="about">
            <p class="name">${wine.name}</p>
            <p class="meta">${describeWine(t, wine)}</p>
            <p class="meta stock">
              ${t("stock_line", { bottles: t.count("bottles", quantity) })}${reservedOf(wine) > 0
                ? html` · ${t("reserved_label", { count: reservedOf(wine) })}`
                : nothing}
            </p>
            ${statusLabel(wine.status, this.statusText(wine))}
          </div>
        </div>
        ${this.renderSection(
          "identity-section",
          t("section_wine"),
          html`
            ${this.renderInput("name", t("field_name"))}
            ${this.renderInput("producer", t("field_producer"))}
            <div class="columns">
              ${this.renderVintage(this.data.as_of_year)} ${this.renderVintageKind()}
            </div>
            ${canEnrich(this.settings, this._form)
              ? html`<div>
                  <button
                    type="button"
                    class="btn tinted enrich"
                    ?disabled=${!this.canWrite}
                    @click=${() => this._askEnrich("primary")}
                  >
                    ${icon(ICONS.sparkles)} ${t("enrich_button")}
                  </button>
                </div>`
              : nothing}
          `,
        )}
        ${this.renderDetails(windowHint, {
          collapsible: false,
          vintageKind: false,
          valueExtra: this._renderLastPaid(),
        })}
        ${this._renderReserved(quantity)} ${this._renderOpened(quantity)}
        ${this._renderConsumed()}
        ${this._renderOrigin(quantity)}
        <div class="quiet">
          <button
            type="button"
            class="btn text new-vintage"
            ?disabled=${!this.canWrite}
            @click=${this._newVintage}
          >
            ${icon(ICONS.plus)} ${t("new_vintage")}
          </button>
          <button
            type="button"
            class="btn text danger delete"
            aria-describedby=${quantity > 0 ? "delete-hint" : nothing}
            ?disabled=${!this.canWrite || quantity > 0}
            @click=${() => {
              this._notice = "";
              this._goTo("delete");
            }}
          >
            ${t("delete")}
          </button>
          ${quantity > 0
            ? html`<span class="hint" id="delete-hint">${t("delete_only_zero")}</span>`
            : nothing}
        </div>
        ${this.renderStatus()}
        <div class="actions sticky">
          <button type="button" class="btn" ?disabled=${this._busy} @click=${this.close}>
            ${t("cancel")}
          </button>
          <button type="submit" class="btn primary" ?disabled=${!this.canWrite}>
            ${t("save")}
          </button>
        </div>
      </form>
    `;
  }

  _renderEnriching() {
    const t = this.t;
    const entity = this._entity(this._enrichAttempt);
    return html`
      <div class="stack">
        <div class="progress" role="status">
          <span class="spinner" aria-hidden="true"></span>
          <p>${t("ai_asking", { entity })}</p>
        </div>
        <p class="secondary">${t("enrich_send_note", { entity })}</p>
        <p class="secondary">${t("ai_asking_cancel")}</p>
        <div class="actions sticky">
          <button type="button" class="btn stop" @click=${this._stopEnrich}>${t("cancel")}</button>
        </div>
      </div>
    `;
  }

  _renderEnrichFallback() {
    const t = this.t;
    return html`
      <div class="stack">
        <p class="notice error" role="alert">${errorText(t, this._enrichFailure)}</p>
        <p>${t("fallback_question_enrich", { entity: this._entity("fallback") })}</p>
        <div class="actions sticky">
          <button
            type="button"
            class="btn start"
            data-autofocus
            @click=${() => {
              const failure = this._enrichFailure;
              this._goTo("form", ".enrich");
              this._error = failure;
            }}
          >
            ${t("back")}
          </button>
          <button
            type="button"
            class="btn primary use-fallback"
            ?disabled=${!this.canWrite}
            @click=${() => this._askEnrich("fallback")}
          >
            ${t("fallback_confirm")}
          </button>
        </div>
      </div>
    `;
  }

  /** How a row shows a value: type and window in words, empty as "empty". */
  _suggestionText(field, value) {
    const t = this.t;
    if (value === null) return t("enrich_empty_value");
    if (field === "wineType") return t(`type_${value}`);
    if (field === "window") return `${value.from}–${value.until}`;
    return value;
  }

  /** The rule of thumb of the server (B.8.6); plain text, never a row to take over. */
  _renderHint(hint) {
    const t = this.t;
    return html`<p class="rule-of-thumb ${hint.differs ? "differs" : ""}">
      ${t("enrich_hint", { style: hint.style, from: hint.from, until: hint.until })}
      ${hint.differs ? t("enrich_hint_differs") : nothing}
    </p>`;
  }

  _renderEnrich() {
    const t = this.t;
    const { rows, chosen, entity, reason, hint } = this._enrich;
    const labels = {
      producer: t("field_producer"),
      wineType: t("field_type"),
      window: t("field_window"),
      region: t("field_region"),
      grape: t("field_grape"),
    };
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
                      @change=${(event) =>
                        this._toggleSuggestion(row.field, event.target.checked)}
                    />
                    <span class="about">
                      <span class="label">${labels[row.field]}</span>
                      <span>
                        ${t("enrich_suggested")}: ${this._suggestionText(row.field, row.suggested)}
                      </span>
                      <span class="secondary">
                        ${t("enrich_current")}: ${this._suggestionText(row.field, row.current)}
                      </span>
                      ${row.field === "window" && reason
                        ? html`<span class="secondary reason">${reason}</span>`
                        : nothing}
                    </span>
                  </label>
                  ${row.field === "window" && hint ? this._renderHint(hint) : nothing}
                </li>`,
              )}
            </ul>`
          : html`<p>${t("enrich_nothing_new")}</p>`}
        ${hint && !rows.some((row) => row.field === "window") ? this._renderHint(hint) : nothing}
        <div class="actions sticky">
          <button
            type="button"
            class="btn"
            ?data-autofocus=${rows.length === 0}
            @click=${() => {
              this._enrich = null;
              this._goTo("form", ".enrich");
            }}
          >
            ${t(rows.length ? "cancel" : "back")}
          </button>
          ${rows.length
            ? html`<button
                type="button"
                class="btn primary apply"
                ?disabled=${chosen.size === 0}
                @click=${this._applyEnrich}
              >
                ${t("enrich_apply")}
              </button>`
            : nothing}
        </div>
      </div>
    `;
  }

  render() {
    const t = this.t;
    if (this._gone || !this._base) {
      return this.renderFrame(
        t("edit_title"),
        html`<div class="stack">
          <p class="notice error" role="alert">${t("wine_gone")}</p>
          <div class="actions">
            <button type="button" class="btn" @click=${this.close}>${t("close")}</button>
          </div>
        </div>`,
      );
    }
    const [heading, content] = {
      form: () => [t("edit_title"), this._renderForm()],
      window: () => [t("window_title"), this._renderWindowQuestion()],
      duplicate: () => [t("duplicate_title"), this._renderDuplicate()],
      delete: () => [t("delete_title"), this._renderDeleteQuestion()],
      enriching: () => [t("enrich_title"), this._renderEnriching()],
      enrich_fallback: () => [t("fallback_title"), this._renderEnrichFallback()],
      enrich: () => [t("enrich_title"), this._renderEnrich()],
    }[this._step]();
    return html`${this.renderFrame(heading, content)}${this._renderEntryDialog()}${this._renderOriginDialog()}${this._renderOpenedDialog()}`;
  }
}

define("wine-inventory-editor-dialog", WineInventoryEditorDialog);

// Editor for a wine's master data. It never changes the quantity. Everything it
// sends carries the revision the form is based on (spec B.4). "Complete with AI"
// (B.8.4) only fills the form; nothing is saved before Save.
//
// Inputs: the common ones of `DialogContent`, `wineId`, `settings` (AI entity
// setup), `hass` (to list the AI entities) and `today` (the local day, so the
// days of open bottles render again at midnight). Outputs: `wi-close` after a
// save or delete, `wi-show-history` {wineId, label} and `wi-open` {type, wineId}
// (quantity dialog of a duplicate, add dialog for a new vintage); the panel
// closes this editor before it acts on them.
//
// The editor works on its own copy. `_base` ({revision, wine}) is what the user
// looked at when the editor opened, `_baseForm` the form made from it, and
// `_form` the user's input. Every write sends `_base.revision`, so another
// device's change gives `conflict` instead of being overwritten (B.4). The pure
// decisions (open a session, rebase after a conflict, follow the user's own
// booking) live in `editor-session.js`; this class only holds the state.
//
// `_step` selects what the one dialog frame shows: the form or one of the
// follow-up questions (window, duplicate, delete, the AI steps). The sections
// below the form (`editor-opened.js`, `editor-logs.js`, `editor-enrich.js`) are
// plain functions that take the editor as `host` and set its `_...` state; the
// dialogs they ask for are rendered on top of the editor so unsaved input stays
// (F-40). They stop the `wi-close` of those dialogs, which would otherwise
// close the editor too.

import { css, html, nothing } from "lit";
import { keepsAiWindow, withWindowSource } from "../assist.js";
import { define } from "../define.js";
import { followOwnBooking, openSession, rebaseOnConflict } from "../editor-session.js";
import { findDuplicates } from "../identity.js";
import { ICONS, bottle, icon, statusLabel } from "../look.js";
import { openedOf } from "../opened.js";
import {
  clampReserved,
  parseReservation,
  reservationChanges,
  reservedOf,
  reservedSteps,
  showsReservedNote,
  stepReserved,
} from "../reservation.js";
import { wineLabel } from "../store.js";
import { describeVariant, describeWine } from "../text.js";
import { changedFields, needsWindowQuestion, parseForm } from "../wine-form.js";
import {
  enrichStyles,
  renderEnrich,
  renderEnrichButton,
  renderEnriching,
  renderEnrichFallback,
} from "./editor-enrich.js";
import {
  renderConsumed,
  renderEntryDialog,
  renderLastPaid,
  renderOrigin,
  renderOriginDialog,
} from "./editor-logs.js";
import { openedStyles, renderOpened, renderOpenedDialog } from "./editor-opened.js";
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
    /**
     * The consumption log of this wine, {revision, entries}, or null (B.8.7).
     * The log's own revision is what an entry dialog saves against.
     */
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
    enrichStyles,
    openedStyles,
    css`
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
    /** Counts log requests; an answer for an older one, or after closing, is dropped. */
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

  // `willUpdate` because it only derives state before the render: the session is
  // opened once, when the data is first there (`_base` stays until a conflict or
  // a booking of the user moves it). Afterwards the form is only corrected when
  // the stock falls below the reserved count; it is never replaced, so typing
  // survives a reload caused by another device.
  willUpdate() {
    if (!this._base && this.data) {
      const wine = this.data.wines.find((entry) => entry.id === this.wineId);
      if (!wine) {
        this._gone = true;
        return;
      }
      this._takeSession(openSession(wine, this.data.revision, this.t.lang));
    } else if (this._form && this.data) {
      // The stock may fall while the editor is open: never reserve more than it.
      const quantity = this._currentWine?.quantity;
      if (Number.isInteger(quantity) && this._form.reserved > quantity) {
        this._form = { ...this._form, reserved: clampReserved(this._form.reserved, quantity) };
      }
    }
  }

  // `updated`, not `willUpdate`: loading starts a request, a side effect that
  // must not run during the update. The log depends on the list revision, so a
  // change of the inventory (also our own booking) loads it again.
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
      // -1 matches no revision, so the next change of the data tries again.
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

  /** Switches the step and moves the focus into it once rendered; the old error does not follow. */
  _goTo(step, focus = "[data-autofocus]") {
    this._step = step;
    this._error = null;
    this.focusLater(focus);
  }

  /** The editor's session for the pure decisions of `editor-session.js`. */
  get _session() {
    return {
      base: this._base,
      baseForm: this._baseForm,
      baseReservation: this._baseReservation,
      form: this._form,
    };
  }

  /** Takes a session over; null (the base is left alone) changes nothing. */
  _takeSession(session) {
    if (!session) return;
    this._base = session.base;
    this._baseForm = session.baseForm;
    this._baseReservation = session.baseReservation;
    this._form = session.form;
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
    this._takeSession(
      rebaseOnConflict(this._session, wine, this.t.lang, this.store.data.revision),
    );
    this._windowAnswered = false;
    this._notice = this.t("conflict_notice");
  }

  /** `onError` of every write: a conflict (or a wine removed meanwhile) rebases, anything else is shown. */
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

  /**
   * Saves only the changed field groups (F-01), so after a conflict the panel
   * does not overwrite what another device changed in other groups. Nothing
   * changed closes without a request. A `duplicate` answer opens the duplicate
   * step; "Save anyway" repeats with `confirmDuplicate`.
   */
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

  /**
   * The answer to the window question (B.5.3): the identity or the wine type
   * changed while the wine has a window the user left alone, so the user
   * decides whether it still fits.
   * `_windowAnswered` keeps the question from coming twice for one save.
   */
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

  /**
   * Deletes a wine at stock 0. A wine with entries is archived unless
   * `withHistory` asks to delete the history too (E-14, F-45, F-102).
   */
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
    this._takeSession(
      followOwnBooking(this._session, wine, this.t.lang, {
        kind: "opened",
        revision: data.revision,
      }),
    );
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
    // A bought entry with a price gives a wine without a reference value that
    // value (B.8.10); any other change of the wine is a conflict at the next Save.
    this._takeSession(
      followOwnBooking(this._session, wine, this.t.lang, {
        kind: "log",
        bookedCents,
        revision: data.revision,
      }),
    );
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
            ${renderEnrichButton(this)}
          `,
        )}
        ${this.renderDetails(windowHint, {
          collapsible: false,
          vintageKind: false,
          valueExtra: renderLastPaid(this),
        })}
        ${this._renderReserved(quantity)} ${renderOpened(this, quantity)}
        ${renderConsumed(this)}
        ${renderOrigin(this, quantity)}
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
      enriching: () => [t("enrich_title"), renderEnriching(this)],
      enrich_fallback: () => [t("fallback_title"), renderEnrichFallback(this)],
      enrich: () => [t("enrich_title"), renderEnrich(this)],
    }[this._step]();
    return html`${this.renderFrame(heading, content)}${renderEntryDialog(this)}${renderOriginDialog(this)}${renderOpenedDialog(this)}`;
  }
}

define("wine-inventory-editor-dialog", WineInventoryEditorDialog);

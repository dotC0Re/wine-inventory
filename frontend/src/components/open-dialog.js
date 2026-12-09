// Opens a bottle, or changes an open record (spec B.8.12): the day, how the
// bottle is kept, a note and, for a new opening, whether one bottle leaves the
// stock. Opened from the editor, from the label in a row and from the toast.
// A record ends with "Finished", which books nothing.
//
// Inputs: the common ones, `wineId`, `entry` (the record; none means a new
// opening), `revision` and `today`. Output: `wi-close` with `detail.changed`
// set after a request went through. The editor needs that flag: opening or
// finishing a bottle changes the stock and the revision, so it follows its own
// booking, while a cancelled dialog must not hide a change of another device
// (see `editor-opened.js`).
//
// A record has no revision of its own: it is saved against the inventory's
// (`_revision`, taken once like in the other dialogs). After a conflict the
// record is read again from the loaded inventory and the input is dropped.

import { css, html, nothing } from "lit";
import { formatEntryDate } from "../consumption.js";
import { MIN_DAY, today } from "../dates.js";
import { define } from "../define.js";
import { localeFor } from "../format.js";
import { openedPill } from "../look.js";
import {
  MAX_OPENED_NOTE,
  PRESERVATIONS,
  daysLabel,
  emptyOpenedForm,
  fullHint,
  openedChanged,
  openedFromRecord,
  openedOf,
  parseOpenedForm,
  recordView,
  stateWord,
} from "../opened.js";
import { servingText, temperatureUnitOf } from "../serving.js";
import { wineLabel } from "../store.js";
import { DialogContent } from "./base.js";
import { originStyles } from "./origin-fields.js";

class WineInventoryOpenDialog extends DialogContent {
  static properties = {
    wineId: { attribute: false },
    hass: { attribute: false },
    /** The record being changed, or nothing for a new opening. */
    entry: { attribute: false },
    /** Revision the record was shown with; defaults to the current one. */
    revision: { attribute: false },
    /** The local day; a new day renders the days again. */
    today: { type: String },
    _form: { state: true },
    _errors: { state: true },
    _gone: { state: true },
    _fresh: { state: true },
  };

  static styles = [
    ...DialogContent.styles,
    originStyles,
    css`
      .preservation {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .days-line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
      }

      .switch-row {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        min-height: 44px;
        cursor: pointer;
      }

      .switch-row input[role="switch"] {
        position: relative;
        flex: none;
        width: 44px;
        min-height: 24px;
        height: 24px;
        margin: 2px 0 0;
        padding: 0;
        border: 0;
        border-radius: 12px;
        background: color-mix(in srgb, var(--wi-text-2) 45%, transparent);
        appearance: none;
        cursor: pointer;
        transition: background 0.15s;
      }

      .switch-row input[role="switch"]::after {
        content: "";
        position: absolute;
        top: 3px;
        left: 3px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #fff;
        transition: transform 0.15s;
      }

      .switch-row input[role="switch"]:checked {
        background: var(--wi-primary);
      }

      .switch-row input[role="switch"]:checked::after {
        transform: translateX(20px);
      }

      .switch-row input[role="switch"]:disabled {
        opacity: 0.5;
        cursor: default;
      }

      .switch-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
    `,
  ];

  constructor() {
    super();
    this.today = "";
    this._form = null;
    this._original = null;
    this._errors = {};
    this._gone = false;
    this._revision = null;
    /** The record as last read from the inventory after a conflict. */
    this._fresh = null;
  }

  get _adding() {
    return !this.entry;
  }

  get _zone() {
    return this.store?.timeZone;
  }

  /** The wine in the catalog, if it is still there. */
  get _wine() {
    return this.data?.wines.find((wine) => wine.id === this.wineId);
  }

  /** The record being changed, as the inventory has it now, or null. */
  get _record() {
    if (this._adding) return null;
    const id = this.entry.id;
    return this._fresh ?? openedOf(this._wine).find((record) => record.id === id) ?? this.entry;
  }

  willUpdate() {
    if (this._form || !this.data) return;
    const wine = this._wine;
    if (!wine) return;
    if (this._adding) {
      this._form = { ...emptyOpenedForm(today(this._zone)), withdraw: wine.quantity > 0 };
    } else {
      this._form = openedFromRecord(this.entry, this._zone);
      this._original = { ...this._form };
    }
    this._revision = this.revision ?? this.data.revision;
  }

  _change(field, value) {
    this._form = { ...this._form, [field]: value };
    if (this._errors[field]) {
      const { [field]: _removed, ...rest } = this._errors;
      this._errors = rest;
    }
  }

  /**
   * After a conflict: the record is read again from the inventory and shown,
   * and the input is dropped, so that a second save cannot bring back values
   * another device has changed. A record that is gone is reported.
   */
  _onError(error) {
    if (error.key === "opened_not_found") {
      this._gone = true;
      return true;
    }
    if (error.code !== "conflict") return false;
    this._revision = this.store.data.revision;
    if (this._adding) {
      this._notice = this.t("conflict_notice");
      return true;
    }
    const wine = this.store.data.wines.find((item) => item.id === this.wineId);
    const fresh = openedOf(wine).find((record) => record.id === this.entry.id);
    if (!fresh) {
      this._gone = true;
      return true;
    }
    this._fresh = fresh;
    this._form = openedFromRecord(fresh, this._zone);
    this._original = { ...this._form };
    this._errors = {};
    this._notice = this.t("entry_conflict_notice");
    return true;
  }

  async _save(event) {
    event.preventDefault();
    const wine = this._wine;
    if (!this.canWrite || !this._form || !wine) return;
    const { fields, errors } = parseOpenedForm(this._form, {
      timeZone: this._zone,
      unchangedDay: this._adding ? null : this._original.day,
    });
    this._errors = errors;
    if (Object.keys(errors).length) {
      this.focusLater(errors.day ? "#open-day" : "#open-note");
      return;
    }
    if (!this._adding && !openedChanged(this._form, this._original)) {
      this.close();
      return;
    }
    const label = wineLabel(wine);
    const withdraw = this._form.withdraw && wine.quantity > 0;
    const done = await this.send(
      () =>
        this._adding
          ? this.store.open(this.wineId, label, { withdraw, ...fields })
          : this.store.updateOpened(this._revision, this._record.id, fields),
      (failure) => this._onError(failure),
    );
    if (done) this.close({ changed: true });
  }

  async _finish() {
    const wine = this._wine;
    if (!this.canWrite || !wine || this._adding) return;
    const done = await this.send(
      () => this.store.finishOpened(this._revision, this._record.id, wineLabel(wine)),
      (failure) => this._onError(failure),
    );
    if (done) this.close({ changed: true });
  }

  /**
   * The switch "takes one bottle out of the stock" (B.8.12). It is on by
   * default, and off and disabled at stock 0, where there is no bottle to take;
   * the hint says in words what the stock will be, since a switch alone does not.
   */
  _renderSwitch(wine) {
    const t = this.t;
    const canWithdraw = wine.quantity > 0;
    const on = this._form.withdraw && canWithdraw;
    let hint = t("open_withdraw_none");
    if (canWithdraw) {
      hint = on
        ? t("open_withdraw_on", { stock: wine.quantity - 1 })
        : t("open_withdraw_off", { stock: wine.quantity });
    }
    return html`<label class="switch-row">
      <input
        type="checkbox"
        role="switch"
        id="open-withdraw"
        aria-describedby="open-withdraw-hint"
        ?disabled=${!canWithdraw || this._busy}
        .checked=${on}
        @change=${(event) => this._change("withdraw", event.target.checked)}
      />
      <span class="switch-text">
        <span>${t("open_withdraw")}</span>
        <span class="hint" id="open-withdraw-hint">${hint}</span>
      </span>
    </label>`;
  }

  _renderPreservation() {
    const t = this.t;
    return html`<fieldset class="origin-types preservation">
      <legend>${t("open_preservation")}</legend>
      ${PRESERVATIONS.map(
        (kind) => html`<button
          type="button"
          class="type-chip"
          data-preservation=${kind}
          aria-pressed=${this._form.preservation === kind ? "true" : "false"}
          ?disabled=${this._busy}
          @click=${() => this._change("preservation", kind)}
        >
          ${t(`opened_preservation_${kind}`)}
        </button>`,
      )}
    </fieldset>`;
  }

  /** How long the record has been open, with the state; only for a change. */
  _renderDays() {
    const t = this.t;
    const record = this._record;
    if (!record) return nothing;
    const view = recordView(record, this._zone);
    const date = formatEntryDate(record.opened_at, localeFor(t.lang), this._zone);
    return html`<div class="days-line">
      <span>${date} · ${daysLabel(t, view.days)}</span>
      ${openedPill(stateWord(t, view.state), view.state)}
    </div>`;
  }

  render() {
    const t = this.t;
    const title = this._adding ? t("open_title") : t("open_edit_title");
    const wine = this._wine;
    if (this._gone) {
      return this.renderFrame(
        title,
        html`<p class="notice error" role="alert">${t("exc_opened_not_found")}</p>`,
      );
    }
    if (this.data && !wine) {
      return this.renderFrame(title, html`<p class="notice error" role="alert">${t("wine_gone")}</p>`);
    }
    if (!this._form || !wine) return this.renderFrame(title, nothing);
    const form = this._form;
    const hint = fullHint(
      t,
      wine.wine_type,
      form.preservation,
      this._record?.preservation === form.preservation ? this._record : null,
    );
    const serving = servingText(
      t,
      wine,
      this.data?.as_of_year ?? Number(String(this.today ?? "").slice(0, 4)),
      temperatureUnitOf(this.hass),
    );
    return this.renderFrame(
      title,
      html`
        <form class="stack" novalidate @submit=${this._save}>
          ${this.renderWineLine(wine, {
            meta: t("open_stock_line", {
              type: t(`opened_type_${wine.wine_type}`),
              bottles: t.count("bottles", wine.quantity),
            }),
          })}
          ${this._renderDays()} ${this.renderStatus()}
          <div class="field">
            <label for="open-day">${t("open_date")}</label>
            <input
              id="open-day"
              type="date"
              min=${MIN_DAY}
              max=${today(this._zone)}
              aria-invalid=${this._errors.day ? "true" : "false"}
              aria-describedby=${this._errors.day ? "open-day-error" : nothing}
              ?disabled=${this._busy}
              .value=${form.day}
              @input=${(event) => this._change("day", event.target.value)}
            />
            ${this._errors.day
              ? html`<span class="field-error" id="open-day-error">${t(this._errors.day)}</span>`
              : nothing}
          </div>
          ${this._renderPreservation()}
          ${hint ? html`<p class="hint open-hint" aria-live="polite">${hint}</p>` : nothing}
          ${serving ? html`<p class="hint serving-hint">${serving}</p>` : nothing}
          <div class="field">
            <label for="open-note">${t("open_note")}</label>
            <input
              id="open-note"
              type="text"
              autocomplete="off"
              maxlength=${MAX_OPENED_NOTE}
              aria-invalid=${this._errors.note ? "true" : "false"}
              aria-describedby=${this._errors.note ? "open-note-error" : "open-note-hint"}
              ?disabled=${this._busy}
              .value=${form.note}
              @input=${(event) => this._change("note", event.target.value)}
            />
            ${this._errors.note
              ? html`<span class="field-error" id="open-note-error">${t(this._errors.note)}</span>`
              : html`<span class="hint" id="open-note-hint">${t("open_note_hint")}</span>`}
          </div>
          ${this._adding ? this._renderSwitch(wine) : nothing}
          <div class="actions sticky">
            ${this._adding
              ? nothing
              : html`<button
                  type="button"
                  class="btn text start finish-opened"
                  ?disabled=${!this.canWrite}
                  @click=${this._finish}
                >
                  ${t("opened_finish")}
                </button>`}
            <button type="button" class="btn" ?disabled=${this._busy} @click=${this.close}>
              ${t("cancel")}
            </button>
            <button type="submit" class="btn primary" data-autofocus ?disabled=${!this.canWrite}>
              ${this._adding ? t("open_submit") : t("save")}
            </button>
          </div>
        </form>
      `,
    );
  }
}

define("wine-inventory-open-dialog", WineInventoryOpenDialog);

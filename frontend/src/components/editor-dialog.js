// Editor for a wine's master data. It never changes the quantity. Everything it
// sends carries the revision the form is based on (spec B.4).

import { html, nothing } from "lit";
import { define } from "../define.js";
import {
  changedFields,
  findDuplicates,
  formFromWine,
  needsWindowQuestion,
  parseForm,
  rebaseForm,
} from "../logic.js";
import { wineLabel } from "../store.js";
import { describeWine } from "../text.js";
import { WineFormContent } from "./wine-form.js";

class WineInventoryEditorDialog extends WineFormContent {
  static properties = {
    wineId: { attribute: false },
    /** form, window, duplicate or delete */
    _step: { state: true },
    _gone: { state: true },
  };

  constructor() {
    super();
    this._step = "form";
    this._gone = false;
    /** {revision, wine}: what the user is looking at. */
    this._base = null;
    this._baseForm = null;
    this._windowAnswered = false;
    this._duplicateFields = null;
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
      this._form = this._baseForm;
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
    this._form = rebaseForm(this._baseForm, this._form, baseForm);
    this._baseForm = baseForm;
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
    const { fields, errors } = parseForm(this._form, { baseWine: this._base.wine });
    if (Object.keys(errors).length) this._goTo("form", "[aria-invalid='true']");
    return this.showFieldErrors(errors) ? null : fields;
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
    const changes = changedFields(this._base.wine, fields);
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
      this._detailsOpen = true;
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

  async _delete() {
    if (!this.canWrite) return;
    const done = await this.send(
      () => this.store.delete(this._base.revision, this.wineId, this._label),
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
                    <div class="about">
                      ${wine.name}
                      <span class="secondary">
                        ${describeWine(t, wine)} ·
                        ${t("similar_stock", { count: wine.quantity })}
                      </span>
                    </div>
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
    return html`
      <div class="stack">
        <p>${t("delete_text", { wine: this._label })}</p>
        <p class="secondary">${describeWine(t, this._base.wine)}</p>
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
          <button
            type="button"
            class="btn danger filled confirm-delete"
            ?disabled=${!this.canWrite}
            @click=${this._delete}
          >
            ${t("delete_confirm")}
          </button>
        </div>
      </div>
    `;
  }

  _renderForm() {
    const t = this.t;
    const current = this._currentWine;
    const quantity = current?.quantity ?? this._base.wine.quantity;
    const source = this._base.wine.maturity_source;
    const windowHint =
      source === "unknown"
        ? ""
        : `${t("window_origin", { source: t(`source_${source}`) })}. ${t("window_origin_changed")}`;
    return html`
      <form novalidate @submit=${this._submit}>
        <p class="secondary">${t("stock_line", { bottles: t.count("bottles", quantity) })}</p>
        ${this.renderInput("name", t("field_name"))}
        ${this.renderInput("producer", t("field_producer"))}
        ${this.renderVintage(this.data.as_of_year)} ${this.renderDetails(windowHint)}
        <button
          type="button"
          class="btn new-vintage"
          ?disabled=${!this.canWrite}
          @click=${this._newVintage}
        >
          ${t("new_vintage")}
        </button>
        <div class="stack">
          <button
            type="button"
            class="btn danger delete"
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
    }[this._step]();
    return this.renderFrame(heading, content);
  }
}

define("wine-inventory-editor-dialog", WineInventoryEditorDialog);

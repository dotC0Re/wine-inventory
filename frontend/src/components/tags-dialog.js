// Manage tags (spec B.8.12): every tag in use with the number of wines, a
// pencil to rename it everywhere (an existing name merges), a bin to remove it
// from every wine. Both are bulk changes: they check the revision and need the
// permission to book. Archived wines keep their tags and are changed too.
//
// Inputs: the common ones. Output: `wi-close` from *Done*. The list is derived
// from `data.wines` on every render (`usedTags`), never stored, so it follows a
// reload by itself: after a conflict the dialog only drops its local state (the
// row being renamed, the question being asked) and shows the new list. Rename
// and remove send the inventory's revision, since they change many wines at
// once. Tags compare by `tagKey` (case and accents), which is what makes a
// rename onto an existing name a merge, announced beforehand (B.8.12).

import { css, html, nothing } from "lit";
import { define } from "../define.js";
import { localeFor } from "../format.js";
import { ICONS, icon } from "../look.js";
import { parseTag, tagKey, usedTags } from "../tags.js";
import { DialogContent } from "./base.js";

class WineInventoryTagsDialog extends DialogContent {
  static properties = {
    /** The tag being renamed, or null. */
    _renaming: { state: true },
    _value: { state: true },
    _fieldError: { state: true },
    /** The tag asked about before it is removed, or null. */
    _deleting: { state: true },
  };

  static styles = [
    ...DialogContent.styles,
    css`
      ul {
        display: flex;
        flex-direction: column;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      li {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 52px;
        border-bottom: 1px solid var(--wi-divider);
      }

      .tag-name {
        min-width: 0;
        overflow-wrap: anywhere;
        font-weight: 500;
      }

      .tag-count {
        flex: none;
        color: var(--wi-text-2);
        font-size: 0.875rem;
      }

      .spacer {
        flex: 1;
      }

      .rename-field {
        flex: 1;
        min-width: 0;
      }

      .rename-field input {
        min-height: 38px;
      }

      .row-actions {
        display: flex;
        flex: none;
        align-items: center;
      }

      .icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: none;
        color: var(--wi-text-2);
      }

      .icon-btn:hover:not(:disabled) {
        background: color-mix(in srgb, currentColor 10%, transparent);
        color: var(--wi-text);
      }

      .icon-btn.confirm {
        color: var(--wi-primary);
      }

      .icon-btn.remove:hover:not(:disabled) {
        color: var(--wi-error);
      }
    `,
  ];

  constructor() {
    super();
    this._renaming = null;
    this._value = "";
    this._fieldError = "";
    this._deleting = null;
  }

  get _tags() {
    return usedTags(this.data?.wines ?? [], localeFor(this.t.lang));
  }

  _startRename(tag) {
    this._renaming = tag;
    this._value = tag;
    this._fieldError = "";
    this._error = null;
    this._notice = "";
    this.focusLater("#rename-input");
  }

  /** Ends the renaming and gives the focus back to the pencil of that row. */
  _cancelRename() {
    const tag = this._renaming;
    this._renaming = null;
    this._fieldError = "";
    this._error = null;
    this.focusLater(`[data-rename="${CSS.escape(tag ?? "")}"]`);
  }

  /** The tag in use that the new name would merge with, or null. */
  _mergeTarget() {
    const key = tagKey(this._value);
    const own = tagKey(this._renaming ?? "");
    if (key === "" || key === own) return null;
    return this._tags.find((entry) => tagKey(entry.tag) === key) ?? null;
  }

  _onError(error) {
    if (error.code !== "conflict" && error.key !== "tag_not_found") return false;
    // The inventory is reloaded and the list follows it; nothing is lost by trying again.
    this._renaming = null;
    this._deleting = null;
    this._notice = this.t("tags_conflict");
    return true;
  }

  async _rename(event) {
    event?.preventDefault();
    if (!this.canWrite || this._renaming === null) return;
    const { tag, error } = parseTag(this._value);
    if (error || tag === "") {
      this._fieldError = error || "error_name_required";
      this.focusLater("#rename-input");
      return;
    }
    const from = this._renaming;
    if (tag === from) {
      this._cancelRename();
      return;
    }
    const done = await this.send(
      () => this.store.renameTag(this.store.data.revision, from, tag),
      (failure) => this._onError(failure),
    );
    if (done) {
      this._renaming = null;
      this._fieldError = "";
    }
  }

  async _delete() {
    const tag = this._deleting;
    if (!this.canWrite || tag === null) return;
    const done = await this.send(
      () => this.store.deleteTag(this.store.data.revision, tag),
      (failure) => this._onError(failure),
    );
    if (done) this._deleting = null;
  }

  _onRenameKey(event) {
    // Escape ends the renaming, not the dialog: `preventDefault` stops the
    // native dialog from cancelling, `stopPropagation` keeps it from the frame.
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      this._cancelRename();
    }
  }

  _renderRow({ tag, count }) {
    const t = this.t;
    if (this._renaming !== null && tagKey(this._renaming) === tagKey(tag)) {
      const merge = this._mergeTarget();
      return html`<li class="renaming">
        <form class="rename-field field" novalidate @submit=${this._rename}>
          <input
            id="rename-input"
            type="text"
            autocomplete="off"
            aria-label=${t("tags_rename_field", { tag })}
            aria-invalid=${this._fieldError ? "true" : "false"}
            aria-describedby=${this._fieldError ? "rename-error" : merge ? "rename-merge" : nothing}
            ?disabled=${this._busy}
            .value=${this._value}
            @input=${(event) => {
              this._value = event.target.value;
              this._fieldError = "";
            }}
            @keydown=${this._onRenameKey}
          />
          ${this._fieldError
            ? html`<span class="field-error" id="rename-error">${t(this._fieldError)}</span>`
            : merge
              ? html`<span class="hint" id="rename-merge"
                  >${t("tags_merge_hint", { tag: merge.tag })}</span
                >`
              : nothing}
        </form>
        <div class="row-actions">
          <button
            type="button"
            class="icon-btn confirm save-rename"
            aria-label=${t("tags_rename_save")}
            title=${t("tags_rename_save")}
            ?disabled=${!this.canWrite}
            @click=${this._rename}
          >
            ${icon(ICONS.check)}
          </button>
          <button
            type="button"
            class="icon-btn cancel-rename"
            aria-label=${t("tags_rename_cancel")}
            title=${t("tags_rename_cancel")}
            ?disabled=${this._busy}
            @click=${this._cancelRename}
          >
            ${icon(ICONS.close)}
          </button>
        </div>
      </li>`;
    }
    return html`<li data-tag=${tag}>
      <span class="tag-name">${tag}</span>
      <span class="tag-count">${t.count("tags_wines", count)}</span>
      <span class="spacer"></span>
      <div class="row-actions">
        <button
          type="button"
          class="icon-btn rename"
          data-rename=${tag}
          aria-label=${t("tags_rename", { tag })}
          title=${t("tags_rename", { tag })}
          ?disabled=${!this.canWrite}
          @click=${() => this._startRename(tag)}
        >
          ${icon(ICONS.pencil)}
        </button>
        <button
          type="button"
          class="icon-btn remove"
          aria-label=${t("tags_delete", { tag })}
          title=${t("tags_delete", { tag })}
          ?disabled=${!this.canWrite}
          @click=${() => {
            this._renaming = null;
            this._error = null;
            this._notice = "";
            this._deleting = tag;
            this.focusLater("[data-autofocus]");
          }}
        >
          ${icon(ICONS.trash)}
        </button>
      </div>
    </li>`;
  }

  _renderConfirm() {
    const t = this.t;
    const tag = this._deleting;
    const count = this._tags.find((entry) => tagKey(entry.tag) === tagKey(tag))?.count ?? 0;
    return html`
      <div class="stack">
        <p>${t.count("tags_delete_text", count, { tag })}</p>
        ${this.renderStatus()}
        <div class="actions sticky">
          <button
            type="button"
            class="btn"
            data-autofocus
            ?disabled=${this._busy}
            @click=${() => {
              this._deleting = null;
              this._error = null;
            }}
          >
            ${t("cancel")}
          </button>
          <button
            type="button"
            class="btn danger filled confirm-delete-tag"
            ?disabled=${!this.canWrite}
            @click=${this._delete}
          >
            ${t("tags_delete_confirm")}
          </button>
        </div>
      </div>
    `;
  }

  render() {
    const t = this.t;
    if (this._deleting !== null) {
      return this.renderFrame(t("tags_delete_title"), this._renderConfirm());
    }
    const tags = this._tags;
    return this.renderFrame(
      t("tags_manage"),
      html`<div class="stack">
        ${this.renderStatus()}
        ${tags.length
          ? html`<ul>
                ${tags.map((entry) => this._renderRow(entry))}
              </ul>
              <p class="hint">${t("tags_archived_hint")}</p>`
          : html`<p class="secondary">${t("tags_empty")}</p>`}
        <div class="actions sticky">
          <button type="button" class="btn primary" data-autofocus @click=${this.close}>
            ${t("filter_done")}
          </button>
        </div>
      </div>`,
    );
  }
}

define("wine-inventory-tags-dialog", WineInventoryTagsDialog);

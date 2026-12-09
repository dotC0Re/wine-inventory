// The reason choice and the note field of the consumption log (spec B.8.7),
// shared by the quantity dialog and the reason dialog.
//
// A plain function with a state object instead of a component: the host keeps
// the values (`reason`, `note`) and the error, so they live and die with the
// dialog's own state and are sent with its own request. The note limit is the
// same everywhere (F-51); `maxlength` only helps while typing. The rule itself
// (trim, length, no control characters) is `parseNote`, which every caller runs
// before sending.

import { css, html } from "lit";
import { MAX_NOTE_LENGTH, REASONS } from "../consumption.js";

export const reasonStyles = css`
  .reason-fields {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }

  .reason-option {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    font-size: 1rem;
    color: var(--wi-text);
    cursor: pointer;
  }

  .reason-option input {
    flex: none;
    width: 22px;
    min-height: 22px;
    height: 22px;
    margin: 0;
    accent-color: var(--wi-primary);
  }

  .reason-note {
    margin-top: 8px;
  }
`;

/**
 * @param {import("lit").LitElement & {t: Function}} host
 * @param {{
 *   id: string,
 *   legend: string,
 *   reason: string,
 *   note: string,
 *   noteError: string,
 *   disabled?: boolean,
 *   onReason: (reason: string) => void,
 *   onNote: (note: string) => void,
 * }} state
 */
export function renderReasonFields(host, state) {
  const t = host.t;
  const { id, legend, reason, note, noteError, disabled = false } = state;
  return html`
    <fieldset class="reason-fields">
      <legend>${legend}</legend>
      ${REASONS.map(
        (value) => html`<label class="reason-option">
          <input
            type="radio"
            name="${id}-reason"
            value=${value}
            .checked=${reason === value}
            ?disabled=${disabled}
            @change=${() => state.onReason(value)}
          />
          ${t(`reason_${value}`)}
        </label>`,
      )}
      <div class="field reason-note">
        <label for="${id}-note">${t("reason_note")}</label>
        <input
          id="${id}-note"
          type="text"
          autocomplete="off"
          maxlength=${MAX_NOTE_LENGTH}
          aria-invalid=${noteError ? "true" : "false"}
          aria-describedby=${noteError ? `${id}-note-error` : `${id}-note-hint`}
          ?disabled=${disabled}
          .value=${note}
          @input=${(event) => state.onNote(event.target.value)}
        />
        ${noteError
          ? html`<span class="field-error" id="${id}-note-error">${t(noteError)}</span>`
          : html`<span class="hint" id="${id}-note-hint">${t("reason_note_hint")}</span>`}
      </div>
    </fieldset>
  `;
}

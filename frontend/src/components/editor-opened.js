// The open bottles of the editor (B.8.12): the collapsed list with each record,
// its "Finished" button, and the dialog to open a bottle or change a record. The
// functions take the editor as `host`; the pure part builds one record's words.
//
// The host owns `_openedRecord` (the record being changed) and `_openedAdd`
// (a new bottle is being opened). An open bottle changes the stock and the
// revision, so the editor must follow its own booking (`_followOpenedChange`),
// or the next Save would report a conflict; a cancelled dialog books nothing
// and is not followed.

import { css, html, nothing } from "lit";
import { isOpenedConflict, recordLine } from "../editor-opened-view.js";
import { ICONS, icon, openedPill } from "../look.js";
import { openedSummary, wineOpenView } from "../opened.js";
import "./open-dialog.js";

export const openedStyles = css`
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
`;

/**
 * "Finished" on one record: ends it and leaves the stock alone (B.8.12). It
 * saves against the inventory's revision, since the record has none of its own.
 */
export async function finishOpened(host, record) {
  if (!host.canWrite) return;
  const done = await host.send(
    () => host.store.finishOpened(host.store.data.revision, record.id, host._label),
    (error) => {
      // The inventory is reloaded: the list shows what is left; try again.
      if (!isOpenedConflict(error)) return false;
      host._notice = host.t("conflict_notice");
      return true;
    },
  );
  if (done) host._followOpenedChange();
}

/**
 * The open bottles of this wine (B.8.12): each record with its day count,
 * state, hint, note and "Finished", and "Open a bottle". Collapsed, with a
 * summary; left out for a wine without stock and without a record.
 */
export function renderOpened(host, quantity) {
  const t = host.t;
  const wine = host._currentWine ?? host._base.wine;
  const timeZone = host.store.timeZone;
  const view = wineOpenView(wine, timeZone);
  if (!view && quantity <= 0) return nothing;
  return html`
    <details class="consumed opened">
      <summary>
        ${t("section_opened")}
        ${view ? html`<span class="summary-text">${openedSummary(t, view)}</span>` : nothing}
      </summary>
      ${view
        ? html`<ul>
            ${view.records.map(({ record }) => {
              const { item, date, days, state, hint, label } = recordLine(
                t,
                wine,
                record,
                timeZone,
              );
              return html`<li class="opened-record" data-id=${record.id}>
                <button
                  type="button"
                  class="entry"
                  aria-label=${t("opened_record_open", { entry: label })}
                  ?disabled=${!host.canWrite}
                  @click=${() => {
                    host._openedRecord = record;
                  }}
                >
                  <span class="when">${date} · ${days}</span>
                  ${openedPill(state, item.state)}
                  ${hint ? html`<span class="note">${hint}</span>` : nothing}
                  ${record.note ? html`<span class="note">${record.note}</span>` : nothing}
                </button>
                <button
                  type="button"
                  class="btn finish"
                  aria-label=${t("opened_finish_label", { entry: label })}
                  ?disabled=${!host.canWrite}
                  @click=${() => finishOpened(host, record)}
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
          ?disabled=${!host.canWrite}
          @click=${() => {
            host._openedAdd = true;
          }}
        >
          ${icon(ICONS.glass)} ${t("opened_add")}
        </button>
      </div>
    </details>
  `;
}

/**
 * The open dialog on top of the editor. It is the one dialog that reports
 * `detail.changed` in `wi-close` (see `DialogContent.close`).
 */
export function renderOpenedDialog(host) {
  if (!host._openedRecord && !host._openedAdd) return nothing;
  return html`<wine-inventory-open-dialog
    .store=${host.store}
    .t=${host.t}
    .data=${host.data}
    .writable=${host.writable}
    .connected=${host.connected}
    .wineId=${host.wineId}
    .entry=${host._openedRecord ?? undefined}
    .today=${host.today}
    @wi-close=${(event) => {
      // Only the open dialog closes, not the editor around it.
      event.stopPropagation();
      host._openedRecord = null;
      host._openedAdd = false;
      // A cancelled dialog booked nothing; following it would hide a change of
      // another device (B.4).
      if (event.detail?.changed) host._followOpenedChange();
    }}
  ></wine-inventory-open-dialog>`;
}

// The logs of the editor: the consumed bottles (B.8.7), the origin of the
// bottles (B.8.10), "Last paid" next to the value field and the dialogs that
// change an entry. The functions take the editor as `host`; the entry dialogs
// close into `host._followLogChange`, so a booking of the user is not a conflict.

import { html, nothing } from "lit";
import { entryLine, lastPaid, originSummary } from "../acquisition.js";
import { formatEntryDate, summaryText } from "../consumption.js";
import { centsToInput, localeFor, parseEuro } from "../format.js";
import { ICONS, icon } from "../look.js";
import { formatEuros } from "../stats.js";
import "./origin-dialog.js";
import "./reason-dialog.js";

/** The collapsed list of consumed bottles; only for a wine that has entries. */
export function renderConsumed(host) {
  const t = host.t;
  const entries = host._log?.entries ?? [];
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
            date: formatEntryDate(entry.at, locale, host.store.timeZone),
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
              ?disabled=${!host.canWrite}
              @click=${() => {
                host._entry = entry;
              }}
            >
              <span>${text}</span>
              ${entry.note ? html`<span class="note">${entry.note}</span>` : nothing}
            </button>
          </li>`;
        })}
      </ul>
      <div class="history-link">
        <button type="button" class="btn text show-history" @click=${() => host._showInHistory()}>
          ${icon(ICONS.search)} ${t("consumption_show_history")}
        </button>
      </div>
    </details>
  `;
}

/** "Last paid: …" with a button, when the newest priced purchase differs from the field. */
export function renderLastPaid(host) {
  const t = host.t;
  const paid = lastPaid(host._acquisitions?.entries);
  if (paid === null) return nothing;
  const current = parseEuro(host._form.value);
  if (!current.error && current.cents === paid) return nothing;
  return html`<div class="last-paid">
    <span>${t("origin_last_paid", { price: formatEuros(paid, t.lang) })}</span>
    <button
      type="button"
      class="btn text use-paid"
      ?disabled=${!host.canWrite}
      @click=${() => host._set("value", centsToInput(paid, t.lang))}
    >
      ${t("origin_use_value")}
    </button>
  </div>`;
}

/**
 * The collapsed origin of this wine's bottles (B.8.10): a summary, the
 * entries newest first and "Add origin" while there is stock.
 */
export function renderOrigin(host, quantity) {
  const t = host.t;
  const entries = host._acquisitions?.entries;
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
              const text = `${formatEntryDate(entry.at, locale, host.store.timeZone)}: ${entryLine(t, entry, price)}`;
              const label = [text, entry.stock_neutral ? t("origin_afterwards") : "", entry.note]
                .filter(Boolean)
                .join(", ");
              return html`<li>
                <button
                  type="button"
                  class="entry"
                  aria-label=${t("origin_entry_open", { entry: label })}
                  ?disabled=${!host.canWrite}
                  @click=${() => {
                    host._originEntry = entry;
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
              ?disabled=${!host.canWrite}
              @click=${() => {
                host._originAdd = true;
              }}
            >
              ${icon(ICONS.plus)} ${t("origin_add")}
            </button>
          </div>`
        : nothing}
    </details>
  `;
}

export function renderOriginDialog(host) {
  if (!host._originEntry && !host._originAdd) return nothing;
  return html`<wine-inventory-origin-dialog
    .store=${host.store}
    .t=${host.t}
    .data=${host.data}
    .writable=${host.writable}
    .connected=${host.connected}
    .wineId=${host.wineId}
    .entry=${host._originEntry}
    .adding=${host._originAdd}
    .revision=${host._originAdd ? undefined : host._acquisitions?.revision}
    .deletable=${true}
    @wi-close=${(event) => {
      // Only the origin dialog closes, not the editor around it.
      event.stopPropagation();
      host._originEntry = null;
      host._originAdd = false;
      host._followLogChange(event.detail?.priceCents);
    }}
  ></wine-inventory-origin-dialog>`;
}

export function renderEntryDialog(host) {
  if (!host._entry) return nothing;
  return html`<wine-inventory-reason-dialog
    .store=${host.store}
    .t=${host.t}
    .data=${host.data}
    .writable=${host.writable}
    .connected=${host.connected}
    .wineId=${host.wineId}
    .entry=${host._entry}
    .revision=${host._log?.revision}
    .deletable=${true}
    @wi-close=${(event) => {
      // Only the entry dialog closes, not the editor around it.
      event.stopPropagation();
      host._entry = null;
      host._followLogChange();
    }}
  ></wine-inventory-reason-dialog>`;
}


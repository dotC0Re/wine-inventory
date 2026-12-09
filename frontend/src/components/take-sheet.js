// The wine sheet of *Scan to take* (spec B.8.14, V-26), shared by the scan
// dialog and the take dialog that *What shall we open?* opens: one wine with
// place, bottles, status, open bottles and the serving hint, and the buttons
// *Take one*, *Open* and *Details*. Nothing is booked without a tap.
//
// The helpers take the dialog (a `DialogContent`) as `host`, so they use its
// `t`, `data`, `hass`, `store`, `writable` and `send()`.

import { css, html, nothing } from "lit";
import { openedLabel, wineOpenView } from "../opened.js";
import { canTake } from "../scan.js";
import { servingText, temperatureUnitOf } from "../serving.js";
import { wineLabel } from "../store.js";
import { describeWine } from "../text.js";

export const takeSheetStyles = css`
  .take {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border: 1px solid var(--wi-divider);
    border-radius: 8px;
    background: var(--wi-card);
    overflow-wrap: anywhere;
  }

  .take .open-now,
  .take .serving-hint {
    padding-inline-start: 44px;
  }

  .take-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .take-actions .btn {
    flex: 1 1 auto;
  }
`;

/** Asks the panel to replace this dialog with another one for the wine. */
export function openFor(host, type, wineId) {
  host.dispatchEvent(
    new CustomEvent("wi-open", { bubbles: true, composed: true, detail: { type, wineId } }),
  );
}

/**
 * Takes one bottle out as *drunk* (`adjust` −1, B.8.14); the store shows the
 * usual toast with *Undo*, *Reason* and *Mark as open*. The dialog closes on
 * success and shows the error otherwise.
 */
export async function takeOne(host, wine) {
  if (!canTake(wine, host.writable)) return;
  const done = await host.send(() => host.store.adjust(wine.id, -1, wineLabel(wine)));
  if (done) host.close({ changed: true });
}

/** The sheet of one wine; the wine is looked up again on every render. */
export function renderTakeSheet(host, wineId) {
  const t = host.t;
  const wine = host.data?.wines?.find((item) => item.id === wineId);
  if (!wine) return html`<p class="none">${t("scan_wine_gone")}</p>`;
  const place = wine.location ? ` · ${wine.location}` : "";
  const view = wineOpenView(wine, host.store?.timeZone);
  const serving = servingText(t, wine, host.data?.as_of_year, temperatureUnitOf(host.hass));
  return html`
    <div class="take" data-id=${wine.id}>
      ${host.renderWineLine(wine, {
        meta: `${describeWine(t, wine)}${place} · ${t.count("bottles", wine.quantity)}`,
      })}
      ${view ? html`<span class="open-now">${openedLabel(t, view)}</span>` : nothing}
      ${serving ? html`<span class="hint serving-hint">${serving}</span>` : nothing}
    </div>
    <div class="take-actions">
      <button
        type="button"
        class="btn primary take-one"
        data-autofocus
        ?disabled=${!canTake(wine, host.writable) || !host.connected}
        @click=${() => takeOne(host, wine)}
      >
        ${t("scan_take_one")}
      </button>
      <button
        type="button"
        class="btn open-bottle"
        ?disabled=${!host.writable}
        @click=${() => openFor(host, "open", wine.id)}
      >
        ${t("scan_open")}
      </button>
      <button type="button" class="btn details" @click=${() => openFor(host, "edit", wine.id)}>
        ${t("scan_details")}
      </button>
    </div>
  `;
}

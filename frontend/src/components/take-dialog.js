// The wine sheet on its own (spec B.8.14): opened from *What shall we open?*,
// it offers *Take one*, *Open* and *Details* for the chosen wine, as the scan
// does after reading a label.
//
// Inputs: the common ones, `wineId` and `hass` (the temperature unit of the
// serving hint). Outputs: `wi-open` for the open dialog or the editor.

import { html } from "lit";
import { define } from "../define.js";
import { DialogContent } from "./base.js";
import { renderTakeSheet, takeSheetStyles } from "./take-sheet.js";

class WineInventoryTakeDialog extends DialogContent {
  static properties = {
    wineId: { attribute: false },
    hass: { attribute: false },
  };

  static styles = [...DialogContent.styles, takeSheetStyles];

  firstUpdated() {
    this.focusLater("[data-autofocus]");
  }

  render() {
    const t = this.t;
    return this.renderFrame(
      t("take_title"),
      html`<div class="stack">
        ${renderTakeSheet(this, this.wineId)} ${this.renderStatus()}
        <div class="actions sticky">
          <button type="button" class="btn" @click=${this.close}>${t("close")}</button>
        </div>
      </div>`,
    );
  }
}

define("wine-inventory-take-dialog", WineInventoryTakeDialog);

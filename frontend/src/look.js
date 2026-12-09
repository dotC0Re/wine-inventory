// The shared look of panel, dialogs and dashboard card (spec B.6, "Visual
// design"): one colour per wine type, a bottle symbol, status labels and the
// icons. Everything is derived from the Home Assistant theme where it can be;
// the type colours are mid tones that read on light and dark backgrounds.

import { css, html, svg } from "lit";
import { STATE_GLYPHS } from "./opened.js";

/**
 * The brand mark (docs/brand/icon.svg) for the app bar: the cellar arch in the
 * text colour of the bar, the bottle in wine red, lighter in dark mode. It is
 * decoration next to the title and hidden from assistive technology. The lines
 * are a little heavier than in the icon (9 instead of 6.5), so that they hold
 * up at 32 px.
 */
export function brandMark() {
  return svg`<svg class="brand-mark" viewBox="290 44 302 354" aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" stroke-width="9" stroke-linejoin="round" stroke-linecap="round">
      <path d="M357 392H296V195C296 115 361 50 441 50S586 115 586 195V392H525V238C525 203 549 175 584 175M298 175C333 175 357 203 357 238V392"/>
      <path d="M298 256H357M298 325H357M525 256H584M525 325H584"/>
    </g>
    <g class="wine">
      <path d="M427 76H455Q461 76 461 82V88Q461 93 457 94V143C457 158 465 166 480 178 499 194 507 212 507 238V301L499 296V238C499 216 492 200 475 185 462 174 453 164 450 151H432C429 164 420 174 407 185 390 200 383 216 383 238V296L375 301V238C375 212 383 194 402 178 417 166 425 158 425 143V94Q421 93 421 88V82Q421 76 427 76Z"/>
      <path d="M375 308C414 276 468 276 507 308V316C463 289 419 289 375 316Z"/>
      <path d="M375 348C414 318 468 318 507 348V356C463 330 419 330 375 356Z"/>
    </g>
    <path class="wine-low" d="M375 388C414 359 468 359 507 388V394C463 375 419 375 375 394Z"/>
  </svg>`;
}

/** Icon paths, 24 × 24, drawn for this project. */
export const ICONS = {
  menu: "M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z",
  more: "M12 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4z",
  plus: "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z",
  minus: "M5 11h14v2H5z",
  search:
    "M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z",
  filter: "M3 5h18v2H3zm3 6h12v2H6zm4 6h4v2h-4z",
  close:
    "M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6 10.6 12 5 6.4z",
  sparkles:
    "M10 2l1.8 4.9L16.7 9l-4.9 1.8L10 15.7 8.2 10.8 3.3 9l4.9-1.9zm8 10 .9 2.4 2.4.9-2.4.9L18 18.6l-.9-2.4-2.4-.9 2.4-.9zM6 15l.7 1.8 1.8.7-1.8.7L6 20l-.7-1.8-1.8-.7 1.8-.7z",
  text: "M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm1 9v2h10v-2zm0 4v2h10v-2zm0-8v2h6V7z",
  camera:
    "M4 6h3.2l1.8-2h6l1.8 2H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm8 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  download: "M11 4h2v8.2l3.3-3.3 1.4 1.4L12 16l-5.7-5.7 1.4-1.4 3.3 3.3zM5 18h14v2H5z",
  upload: "M11 16h2V7.8l3.3 3.3 1.4-1.4L12 4 6.3 9.7l1.4 1.4L11 7.8zM5 18h14v2H5z",
  // Three sliders: the settings of the integration.
  settings: "M3 6h10v2H3zm14 0h4v2h-4zm-2-2h2v6h-2zM3 16h4v2H3zm8 0h10v2H11zm-2-2h2v6H9z",
  glass: "M6 2h12v6a6 6 0 0 1-5 5.92V20h4v2H7v-2h4v-6.08A6 6 0 0 1 6 8zm2 2v3h8V4z",
  // A wine bottle: neck, shoulders and body; the label is cut out.
  bottle:
    "M10 2h4v4.3c0 .8.4 1.5 1 2A4.6 4.6 0 0 1 17 12v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8a4.6 4.6 0 0 1 2-3.7c.6-.5 1-1.2 1-2zM9 13v5h6v-5z",
  // A tag: a label with a hole at the pointed end.
  tag: "M4 3h7.2a2 2 0 0 1 1.4.6l8 8a2 2 0 0 1 0 2.8l-6.2 6.2a2 2 0 0 1-2.8 0l-8-8A2 2 0 0 1 2 11.2V5a2 2 0 0 1 2-2zm3.5 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z",
  pencil: "M3 17.2V21h3.8L18 9.8 14.2 6zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7z",
  trash: "M9 3h6l1 2h4v2H4V5h4zM6 8h12l-1 13H7z",
  check: "M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z",
  // Sparkling: the bottle with bubbles in the label area.
  bottleSparkling:
    "M10 2h4v4.3c0 .8.4 1.5 1 2A4.6 4.6 0 0 1 17 12v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8a4.6 4.6 0 0 1 2-3.7c.6-.5 1-1.2 1-2zm.5 12a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm3-1.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm-.5 3.8a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6z",
};

/** An inline icon in the current text colour. */
export const icon = (path, label) =>
  html`<svg
    class="wi-icon"
    viewBox="0 0 24 24"
    role=${label ? "img" : "presentation"}
    aria-label=${label ?? ""}
    aria-hidden=${label ? "false" : "true"}
  >
    ${svg`<path fill-rule="evenodd" d=${path}></path>`}
  </svg>`;

/**
 * The bottle symbol of a wine type in its colour, on a soft round tint.
 * `size` is `small` (rows of dialogs, card) or `normal` (list rows).
 */
export const bottle = (wineType, size = "normal") =>
  html`<span class="wi-bottle ${size}" data-type=${wineType ?? "unknown"} aria-hidden="true"
    >${icon(wineType === "sparkling" ? ICONS.bottleSparkling : ICONS.bottle)}</span
  >`;

/**
 * Colours, bottle and status label. Include `lookStyles` in the element's
 * styles after `baseStyles`, so that `--wi-*` theme values exist.
 */
export const lookStyles = css`
  :host {
    --wi-type-red: #b3263e;
    --wi-type-white: #d4a72c;
    --wi-type-rose: #e2708a;
    --wi-type-sparkling: #c9b458;
    --wi-type-dessert: #e08a1e;
    --wi-type-fortified: #9a3f62;
    --wi-type-orange: #e0702a;
    --wi-type-other: #7e8a97;
    --wi-type-unknown: var(--wi-text-2, #727272);
  }

  .wi-icon {
    width: 24px;
    height: 24px;
    flex: none;
    fill: currentColor;
  }

  .wi-bottle {
    --wi-type: var(--wi-type-unknown);
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--wi-type) 16%, transparent);
    color: var(--wi-type);
  }

  .wi-bottle.small {
    width: 32px;
    height: 32px;
  }

  .wi-bottle.small .wi-icon {
    width: 20px;
    height: 20px;
  }

  .wi-bottle[data-type="red"] {
    --wi-type: var(--wi-type-red);
  }
  .wi-bottle[data-type="white"] {
    --wi-type: var(--wi-type-white);
  }
  .wi-bottle[data-type="rose"] {
    --wi-type: var(--wi-type-rose);
  }
  .wi-bottle[data-type="sparkling"] {
    --wi-type: var(--wi-type-sparkling);
  }
  .wi-bottle[data-type="dessert"] {
    --wi-type: var(--wi-type-dessert);
  }
  .wi-bottle[data-type="fortified"] {
    --wi-type: var(--wi-type-fortified);
  }
  .wi-bottle[data-type="orange"] {
    --wi-type: var(--wi-type-orange);
  }
  .wi-bottle[data-type="other"] {
    --wi-type: var(--wi-type-other);
  }
  .wi-bottle[data-type="unknown"] {
    background: transparent;
    box-shadow: inset 0 0 0 1px var(--wi-divider, rgba(0, 0, 0, 0.12));
  }

  /* Status label: tinted with the status colour, text mixed towards the
     theme's text colour so that it stays readable in light and dark mode. */
  .wi-status {
    --wi-state: var(--wi-text-2, #727272);
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    padding: 1px 8px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--wi-state) 16%, transparent);
    color: color-mix(in srgb, var(--wi-state) 70%, var(--wi-text, #212121));
    font-size: 0.8125rem;
    font-weight: 500;
    line-height: 1.5;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .wi-status[data-status="ready"] {
    --wi-state: var(--wi-success, #43a047);
  }
  .wi-status[data-status="due_soon"] {
    --wi-state: var(--wi-warning, #ffa600);
  }
  .wi-status[data-status="past_window"] {
    --wi-state: var(--wi-error, #db4437);
  }
  .wi-status[data-status="too_early"] {
    --wi-state: var(--wi-primary, #03a9f4);
  }
  .wi-open {
    --wi-state: var(--wi-text-2, #727272);
    display: inline-flex;
    align-items: baseline;
    gap: 4px;
    max-width: 100%;
    padding: 1px 8px;
    border-radius: 10px;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wi-state) 55%, transparent);
    color: color-mix(in srgb, var(--wi-state) 70%, var(--wi-text, #212121));
    font-size: 0.8125rem;
    font-weight: 500;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .wi-open[data-state="last_day"] {
    --wi-state: var(--wi-warning, #ffa600);
    background: color-mix(in srgb, var(--wi-state) 16%, transparent);
    box-shadow: none;
  }
  .wi-open[data-state="past"] {
    --wi-state: var(--wi-error, #db4437);
    background: color-mix(in srgb, var(--wi-state) 16%, transparent);
    box-shadow: none;
  }

  .wi-status[data-status="unknown"] {
    background: transparent;
    box-shadow: inset 0 0 0 1px var(--wi-divider, rgba(0, 0, 0, 0.12));
    color: var(--wi-text-2, #727272);
    font-weight: 400;
  }
`;

/**
 * The label of an open bottle: a glyph, the text and a colour by state
 * (fresh is neutral, the last day warns, beyond it is an error). The word is
 * always there; the colour only adds to it (B.6, B.8.12).
 */
export const openedPill = (text, state) =>
  html`<span class="wi-open" data-state=${state}
    ><span class="glyph" aria-hidden="true">${STATE_GLYPHS[state]}</span>${text}</span
  >`;

/** A status label; `text` is the localized status text. */
export const statusLabel = (status, text) =>
  html`<span class="wi-status" data-status=${status}>${text}</span>`;

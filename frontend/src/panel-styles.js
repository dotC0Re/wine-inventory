import { css } from "lit";

export const panelStyles = css`
  :host {
    display: block;
    min-height: 100vh;
    background: var(--wi-bg);
  }

  /* Home Assistant pads the custom panel by the safe area at the top
     (ha-panel-custom). The bar reaches up into that padding, so that the
     inset is counted once both at rest and when the bar sticks while the
     page scrolls. */
  .appbar {
    position: sticky;
    top: 0;
    z-index: 2;
    margin-top: calc(-1 * var(--safe-area-inset-top, 0px));
    padding-top: var(--safe-area-inset-top, 0px);
    border-bottom: 1px solid var(--wi-divider);
    background: var(--app-header-background-color, var(--wi-primary));
    color: var(--app-header-text-color, var(--wi-on-primary));
  }

  .appbar-row {
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: var(--header-height, 56px);
    padding: 4px 8px;
  }

  /* The title wraps rather than being cut off (spec B.6). */
  h1 {
    flex: 1;
    min-width: 0;
    margin: 0 8px;
    font-size: 1.25rem;
    font-weight: 400;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }

  /* The logo stands for the title (docs/brand); the title stays for screen readers. */
  .appbar h1 {
    display: flex;
    align-items: center;
  }

  .brand-logo {
    flex: none;
    width: auto;
    height: 48px;
    max-width: 100%;
  }

  .brand-logo .wine {
    fill: light-dark(#990d35, #ed7893);
  }

  .brand-logo .wine-low {
    fill: light-dark(#aa344e, #d96580);
  }

  .brand-logo .rule {
    stroke: light-dark(#990d35, #ed7893);
  }

  .icon-button {
    position: relative;
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
  }

  .icon-button:not(:disabled):hover {
    background: color-mix(in srgb, currentColor 10%, transparent);
  }

  .appbar :focus-visible {
    outline-color: currentColor;
  }

  /* Header menus (AI and more): a menu button with a popup list. */
  .menu-host {
    position: relative;
    flex: none;
  }

  .menu-button[aria-expanded="true"] {
    background: color-mix(in srgb, currentColor 14%, transparent);
  }

  .menu-popup {
    position: absolute;
    top: calc(100% + 4px);
    right: 0;
    z-index: 4;
    display: flex;
    flex-direction: column;
    min-width: 15rem;
    max-width: calc(100vw - 16px);
    padding: 6px 0;
    border: 1px solid var(--wi-divider);
    border-radius: 8px;
    background: var(--wi-card);
    color: var(--wi-text);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3);
  }

  .menu-item {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 48px;
    padding: 0 16px;
    border: 0;
    background: none;
    text-align: left;
  }

  .menu-item span {
    white-space: nowrap;
  }

  .menu-item .wi-icon {
    color: var(--wi-text-2);
  }

  .menu-item:hover,
  .menu-item:focus {
    background: color-mix(in srgb, var(--wi-primary) 12%, transparent);
  }

  .appbar .menu-popup :focus-visible {
    outline: 2px solid var(--wi-primary);
    outline-offset: -2px;
  }

  main {
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-width: 760px;
    margin: 0 auto;
    /* Room so the message never covers the last row. */
    padding: 12px 12px calc(160px + var(--safe-area-inset-bottom, 0px));
  }

  .card {
    border: 1px solid var(--wi-divider);
    border-radius: var(--wi-radius);
    background: var(--wi-card);
  }

  /* Stock | History (B.8.8): a segmented switch above the tiles. */
  /* Four views (B.8.9 revision): one row also at 375 px, the labels shrink. */
  .view-switch {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0;
    padding: 0;
    border: 1px solid var(--wi-divider);
    border-radius: 22px;
    background: var(--wi-card);
  }

  .view-switch .segment {
    min-width: 0;
    min-height: 44px;
    padding: 0 4px;
    overflow: hidden;
    font-size: clamp(0.75rem, 3.4vw, 0.875rem);
    text-overflow: ellipsis;
    white-space: nowrap;
    border: 0;
    border-radius: 21px;
    background: none;
    color: var(--wi-text-2);
    font-weight: 500;
  }

  .view-switch .segment:focus-visible {
    outline-offset: -2px;
  }

  .view-switch .segment[aria-pressed="true"] {
    background: color-mix(in srgb, var(--wi-primary) 16%, var(--wi-card));
    color: color-mix(in srgb, var(--wi-primary) 75%, var(--wi-text));
  }

  @media (min-width: 560px) {
    .view-switch {
      justify-self: start;
      align-self: flex-start;
      width: 34rem;
      max-width: 100%;
    }
  }

  /* "What shall we open?" (B.8.14): one quiet full-width button below the tiles. */
  .suggest-open {
    justify-content: center;
    width: 100%;
  }

  /* Summary: three tiles; the value tile gets the most room. */
  .summary {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.5fr);
    gap: 8px;
  }

  .tile {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 2px;
    min-width: 0;
    min-height: 68px;
    margin: 0;
    padding: 10px 12px;
    border: 1px solid var(--wi-divider);
    border-radius: var(--wi-radius);
    background: var(--wi-card);
    text-align: left;
    overflow-wrap: anywhere;
  }

  .tile .term {
    font-size: 0.8125rem;
    color: var(--wi-text-2);
  }

  .tile .number {
    font-size: 1.375rem;
    font-weight: 500;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
  }

  .tile.value .number {
    font-size: 1.125rem;
  }

  .tile .sub {
    font-size: 0.8125rem;
    color: var(--wi-text-2);
  }

  .tile.priority:hover {
    border-color: color-mix(in srgb, var(--wi-text) 30%, transparent);
  }

  .tile.priority.attention {
    border-color: color-mix(in srgb, var(--wi-warning) 50%, transparent);
    background: color-mix(in srgb, var(--wi-warning) 14%, var(--wi-card));
  }

  .tile.priority.attention .number {
    color: color-mix(in srgb, var(--wi-warning) 70%, var(--wi-text));
  }

  .tile.priority[aria-pressed="true"] {
    border-color: var(--wi-primary);
    box-shadow: inset 0 0 0 1px var(--wi-primary);
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Search with a leading icon, and the button for the filter sheet. */
  .search-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .search-field {
    position: relative;
    flex: 1;
    min-width: 0;
  }

  .search-field .wi-icon {
    position: absolute;
    top: 50%;
    left: 12px;
    transform: translateY(-50%);
    color: var(--wi-text-2);
    pointer-events: none;
  }

  .search {
    padding-left: 44px;
    border-radius: 22px;
  }

  /* The scan button sits inside the search field, at its end (B.8.14). */
  .search-field .scan {
    position: absolute;
    top: 50%;
    right: 0;
    transform: translateY(-50%);
    color: var(--wi-text-2);
  }

  .search-field:has(.scan) .search {
    padding-right: 44px;
  }

  .search-field .scan .wi-icon {
    position: static;
    transform: none;
  }

  .filter {
    border: 1px solid var(--wi-divider);
    background: var(--wi-card);
  }

  .filter.changed {
    border-color: var(--wi-primary);
    color: var(--wi-primary);
  }

  .filter .dot {
    position: absolute;
    top: 7px;
    right: 7px;
    width: 10px;
    height: 10px;
    border: 2px solid var(--wi-card);
    border-radius: 50%;
    background: var(--wi-primary);
  }

  /* One row of scope chips; scrolls sideways where it does not fit. */
  .chips {
    display: flex;
    gap: 8px;
    margin: 0 -12px;
    padding: 0 12px;
    overflow-x: auto;
    scrollbar-width: none;
    scroll-padding: 0 12px;
  }

  .chips::-webkit-scrollbar {
    display: none;
  }

  .chip {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 8px 0 14px;
    border: 1px solid var(--wi-divider);
    border-radius: 22px;
    background: var(--wi-card);
    font-weight: 500;
    white-space: nowrap;
  }

  .chip:focus-visible {
    outline-offset: -2px;
  }

  .chip-count {
    min-width: 24px;
    padding: 0 7px;
    border-radius: 11px;
    background: color-mix(in srgb, var(--wi-text-2) 16%, transparent);
    color: var(--wi-text-2);
    font-size: 0.8125rem;
    line-height: 22px;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }

  .chip[aria-pressed="true"] {
    border-color: var(--wi-primary);
    box-shadow: inset 0 0 0 1px var(--wi-primary);
    background: color-mix(in srgb, var(--wi-primary) 12%, var(--wi-card));
  }

  .chip[aria-pressed="true"] .chip-count {
    background: var(--wi-primary);
    color: var(--wi-on-primary);
  }

  /* The scope chips of the list share the width by the length of their
     names, so all of them fit on a phone without scrolling: the name above,
     the count below. */
  .chips.scopes {
    gap: 6px;
    margin: 0;
    padding: 0;
    overflow: visible;
  }

  .scopes .chip {
    flex: 1 1 auto;
    flex-direction: column;
    justify-content: center;
    gap: 2px;
    min-width: 0;
    min-height: 52px;
    padding: 4px;
    border-radius: 12px;
    font-size: 0.8125rem;
    line-height: 1.2;
  }

  .scopes .chip > span:first-child {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .scopes .chip-count {
    font-size: 0.75rem;
    line-height: 18px;
  }

  .count {
    margin: 0;
    font-size: 0.8rem;
  }

  .banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .empty {
    margin: 0;
    padding: 32px 12px;
    text-align: center;
  }

  /* Empty stock: an invitation instead of an empty list. */
  .invite {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 40px 16px;
    text-align: center;
  }

  .invite p {
    margin: 0;
    max-width: 28rem;
  }

  .invite .wi-bottle {
    width: 96px;
    height: 96px;
    margin-bottom: 8px;
  }

  .invite .wi-bottle .wi-icon {
    width: 56px;
    height: 56px;
  }

  .invite-title {
    font-size: 1.125rem;
    font-weight: 500;
  }

  .invite-add {
    margin-top: 8px;
  }

  .invite-add .wi-icon {
    width: 20px;
    height: 20px;
  }

  .wines {
    margin: 0;
    padding: 0;
    overflow: hidden;
    list-style: none;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 4px;
    padding-right: 8px;
    /* Skips layout of rows out of view; matters with many wines. */
    content-visibility: auto;
    contain-intrinsic-size: auto 84px;
  }

  .row + .row {
    border-top: 1px solid var(--wi-divider);
  }

  .info {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 12px;
    min-width: 0;
    min-height: 64px;
    padding: 10px 6px 10px 12px;
    border: 0;
    background: none;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .info:focus-visible {
    outline-offset: -2px;
  }

  .info .text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .name {
    font-weight: 500;
  }

  .meta,
  .window {
    font-size: 0.875rem;
    color: var(--wi-text-2);
  }

  /* Reserved bottles (B.8.9): an outlined label, the note as its tooltip. */
  .reserved-label {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    padding: 0 8px;
    border-radius: 10px;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wi-primary) 55%, transparent);
    color: color-mix(in srgb, var(--wi-primary) 65%, var(--wi-text));
    font-size: 0.8125rem;
    line-height: 1.5;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Open bottles (B.8.12): the label sits in the status line and may wrap. */
  .open-label {
    display: inline-flex;
    max-width: 100%;
  }

  .open-label .wi-open {
    white-space: normal;
  }

  /* A wine with an open bottle stays readable at stock 0: only its name dims. */
  .row.out-of-stock.has-open .info {
    opacity: 1;
  }

  .row.out-of-stock.has-open .info .name,
  .row.out-of-stock.has-open .info .meta,
  .row.out-of-stock.has-open .info .wi-bottle {
    opacity: 0.6;
  }

  /* In the scope Open: "Finished" on a line of its own under the row. */
  .row.open-row {
    flex-wrap: wrap;
  }

  .row.open-row .info {
    flex: 1 1 100%;
  }

  .finish-line {
    display: flex;
    flex: 1 1 100%;
    justify-content: flex-end;
    padding: 0 0 8px;
  }

  .open-hint {
    margin: 8px 2px;
    font-size: 0.8rem;
  }

  /* The chosen tags under the search field (B.8.12). */
  .active-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .active-tags .tag-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 0 12px;
    border: 1px solid var(--wi-primary);
    border-radius: 18px;
    background: color-mix(in srgb, var(--wi-primary) 12%, var(--wi-card));
    font-size: 0.9375rem;
    font-weight: 500;
  }

  .active-tags .tag-chip .x {
    color: var(--wi-text-2);
    font-size: 1.1rem;
    line-height: 1;
  }

  .status-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 8px;
    margin-top: 2px;
  }

  .row.out-of-stock .info {
    opacity: 0.6;
  }

  /* Phones: a smaller bottle leaves the text more room beside the stepper. */
  @media (max-width: 420px) {
    .info {
      gap: 10px;
      padding-left: 10px;
    }

    .row .wi-bottle {
      width: 32px;
      height: 32px;
    }

    .row .wi-bottle .wi-icon {
      width: 20px;
      height: 20px;
    }
  }

  .stepper {
    display: flex;
    flex: none;
    align-items: center;
    gap: 2px;
  }

  .stepper .btn {
    width: 44px;
    height: 44px;
    padding: 0;
  }

  .stepper .step {
    font-size: 1.4rem;
    line-height: 1;
  }

  .stepper .quantity {
    width: auto;
    min-width: 48px;
    padding: 0 4px;
    border-color: transparent;
    border-radius: 8px;
    font-size: 1.15rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    text-decoration: underline dotted;
    text-underline-offset: 4px;
  }

  .toast-area {
    position: fixed;
    right: 0;
    bottom: calc(12px + var(--safe-area-inset-bottom, 0px));
    left: var(--wi-panel-left, 0px);
    z-index: 3;
    display: flex;
    justify-content: center;
    padding: 0 12px;
    pointer-events: none;
  }

  .toast {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 4px 8px;
    width: min(560px, 100%);
    padding: 6px 6px 6px 16px;
    border: 1px solid var(--wi-divider);
    border-left: 4px solid var(--wi-primary);
    border-radius: 8px;
    background: var(--wi-card);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
    pointer-events: auto;
  }

  .toast.error {
    border-left-color: var(--wi-error);
  }

  .toast .text {
    /* On a phone the buttons move below the text instead of squeezing it. */
    flex: 1 1 15rem;
    min-width: 0;
    padding: 6px 0;
    overflow-wrap: anywhere;
  }
`;

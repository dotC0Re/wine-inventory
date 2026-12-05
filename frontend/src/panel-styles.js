import { css } from "lit";

export const panelStyles = css`
  :host {
    display: block;
    min-height: 100vh;
    background: var(--wi-bg);
  }

  .appbar {
    position: sticky;
    top: 0;
    z-index: 2;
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

  h1 {
    flex: 1;
    min-width: 0;
    margin: 0 8px;
    overflow: hidden;
    font-size: 1.25rem;
    font-weight: 400;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .icon-button {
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

  .icon-button svg {
    width: 24px;
    height: 24px;
    fill: currentColor;
  }

  .appbar .add {
    flex: none;
    border-color: currentColor;
    background: transparent;
    color: inherit;
  }

  .appbar .capture {
    flex: none;
    padding: 8px 12px;
    border-color: transparent;
    background: transparent;
    color: inherit;
  }

  .appbar .capture svg {
    width: 22px;
    height: 22px;
    fill: currentColor;
  }

  /* Icons only where the app bar is short of room. */
  @media (max-width: 600px) {
    .appbar .capture {
      padding: 0;
    }

    .appbar .capture .label {
      display: none;
    }
  }

  .appbar :focus-visible {
    outline-color: currentColor;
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

  .summary {
    display: grid;
    grid-template-columns: auto auto minmax(0, 1fr);
    margin: 0;
    padding: 4px;
  }

  .summary > * {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 2px;
    min-height: 56px;
    margin: 0;
    padding: 4px 12px;
    border: 0;
    border-radius: 8px;
    background: none;
    text-align: left;
  }

  .summary .term {
    font-size: 0.8rem;
    color: var(--wi-text-2);
  }

  .ai-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .ai-actions .pair svg {
    flex: none;
    width: 20px;
    height: 20px;
    fill: currentColor;
  }

  .summary .number {
    font-size: 1.25rem;
    font-weight: 500;
  }

  .summary .unvalued {
    font-size: 0.8rem;
    color: var(--wi-text-2);
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .chip[aria-pressed="true"] {
    border-color: var(--wi-primary);
    box-shadow: inset 0 0 0 1px var(--wi-primary);
    background: var(--wi-card);
    font-weight: 700;
  }

  .selects {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .selects label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 0.8rem;
    color: var(--wi-text-2);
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
    contain-intrinsic-size: auto 80px;
  }

  .row + .row {
    border-top: 1px solid var(--wi-divider);
  }

  .info {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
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

  .name {
    font-weight: 500;
  }

  .meta,
  .status {
    font-size: 0.875rem;
    color: var(--wi-text-2);
  }

  .status::before {
    content: "";
    display: inline-block;
    width: 9px;
    height: 9px;
    margin-right: 6px;
    border: 2px solid var(--wi-text-2);
    border-radius: 50%;
  }

  .status.ready::before {
    border-color: var(--wi-success);
    background: var(--wi-success);
  }

  .status.due_soon::before {
    border-color: var(--wi-warning);
    background: var(--wi-warning);
  }

  .status.past_window::before {
    border-color: var(--wi-error);
    background: var(--wi-error);
  }

  .row.out-of-stock .info {
    opacity: 0.7;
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

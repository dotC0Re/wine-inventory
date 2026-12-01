// Styles shared by the panel and the dialogs. Colours come from the Home
// Assistant theme; the fallbacks are only for use outside Home Assistant.

import { css } from "lit";

export const baseStyles = css`
  :host {
    --wi-bg: var(--primary-background-color, #fafafa);
    --wi-card: var(--ha-card-background, var(--card-background-color, #fff));
    --wi-text: var(--primary-text-color, #212121);
    --wi-text-2: var(--secondary-text-color, #5f5f5f);
    --wi-primary: var(--primary-color, #03a9f4);
    --wi-on-primary: var(--text-primary-color, #fff);
    --wi-divider: var(--divider-color, rgba(0, 0, 0, 0.12));
    --wi-error: var(--error-color, #db4437);
    --wi-warning: var(--warning-color, #ffa600);
    --wi-success: var(--success-color, #43a047);
    --wi-radius: var(--ha-card-border-radius, 12px);
    font-family: var(--ha-font-family-body, Roboto, system-ui, sans-serif);
    color: var(--wi-text);
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  [hidden] {
    display: none !important;
  }

  button {
    font: inherit;
    color: inherit;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  button:disabled {
    cursor: default;
    opacity: 0.4;
  }

  :focus-visible {
    outline: 2px solid var(--wi-primary);
    outline-offset: 2px;
  }

  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 44px;
    min-width: 44px;
    padding: 8px 16px;
    border: 1px solid var(--wi-divider);
    border-radius: 22px;
    background: var(--wi-card);
    font-weight: 500;
  }

  .btn.primary {
    border-color: var(--wi-primary);
    background: var(--wi-primary);
    color: var(--wi-on-primary);
  }

  .btn.danger {
    border-color: var(--wi-error);
    color: var(--wi-error);
  }

  .btn.danger.filled {
    background: var(--wi-error);
    color: #fff;
  }

  input,
  select,
  textarea {
    width: 100%;
    min-height: 44px;
    padding: 8px 12px;
    border: 1px solid var(--wi-divider);
    border-radius: 8px;
    background: var(--wi-card);
    color: var(--wi-text);
    font: inherit;
    /* At least 16px, otherwise iOS zooms into focused fields. */
    font-size: 16px;
  }

  textarea {
    resize: vertical;
  }

  input[aria-invalid="true"],
  textarea[aria-invalid="true"] {
    border-color: var(--wi-error);
  }

  .notice {
    margin: 0;
    padding: 10px 12px;
    border: 1px solid var(--wi-divider);
    border-left: 4px solid var(--wi-warning);
    border-radius: 8px;
    background: var(--wi-card);
  }

  .notice.error {
    border-left-color: var(--wi-error);
  }

  .secondary {
    color: var(--wi-text-2);
  }
`;

export const formStyles = css`
  form,
  .stack {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin: 0;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  label,
  legend {
    font-size: 0.875rem;
    color: var(--wi-text-2);
  }

  .field-error {
    font-size: 0.875rem;
    color: var(--wi-error);
  }

  .hint {
    font-size: 0.875rem;
    color: var(--wi-text-2);
  }

  .columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: 12px;
  }

  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }

  legend {
    padding: 0 0 4px;
  }

  details {
    border-top: 1px solid var(--wi-divider);
    border-bottom: 1px solid var(--wi-divider);
  }

  summary {
    min-height: 44px;
    padding: 12px 0;
    cursor: pointer;
    font-weight: 500;
  }

  details > .stack {
    padding-bottom: 14px;
  }

  .size-line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  p {
    margin: 0;
    overflow-wrap: anywhere;
  }

  h3 {
    margin: 0;
    font-size: 1rem;
    font-weight: 500;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }

  /* Stays reachable while a long form is scrolled. */
  .actions.sticky {
    position: sticky;
    /* The offset counts from inside the dialog body's padding. */
    bottom: -16px;
    margin: 0 -16px -16px;
    padding: 12px 16px;
    border-top: 1px solid var(--wi-divider);
    background: var(--wi-card);
  }

  .actions .start {
    margin-right: auto;
  }

  .matches {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .matches li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 12px;
    border: 1px solid var(--wi-divider);
    border-radius: 8px;
  }

  .matches .about {
    flex: 1 1 12rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .matches .about span {
    display: block;
    font-size: 0.875rem;
  }
`;

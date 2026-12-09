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

  /* The emphasized action besides the one primary button: tinted, not filled. */
  .btn.tinted {
    border-color: transparent;
    background: color-mix(in srgb, var(--wi-primary) 14%, transparent);
    color: color-mix(in srgb, var(--wi-primary) 75%, var(--wi-text));
  }

  /* Quiet actions: no frame, only the text. */
  .btn.text {
    border-color: transparent;
    background: none;
    color: color-mix(in srgb, var(--wi-primary) 75%, var(--wi-text));
  }

  .btn.text.danger {
    color: var(--wi-error);
  }

  .btn.text:hover:not(:disabled),
  .btn.tinted:hover:not(:disabled) {
    background: color-mix(in srgb, currentColor 10%, transparent);
  }

  /* A square icon-only button. */
  .btn.icon-only {
    width: 44px;
    height: 44px;
    padding: 0;
  }

  .btn .wi-icon {
    width: 20px;
    height: 20px;
    margin-inline-start: -4px;
  }

  .btn.icon-only .wi-icon {
    margin: 0;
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

  /* The serving line (B.8.14) wraps instead of widening the dialog at 375 px. */
  .serving-hint {
    display: block;
    overflow-wrap: anywhere;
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

  /* Stays reachable while a long form is scrolled. The dialog body sets
     --wi-pad; the offset counts from inside its padding. */
  .actions.sticky {
    position: sticky;
    bottom: calc(-1 * var(--wi-pad, 16px));
    margin: 0 calc(-1 * var(--wi-pad, 16px)) calc(-1 * var(--wi-pad, 16px));
    padding: 12px var(--wi-pad, 16px);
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

  .similar-title {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--wi-text-2);
  }

  .matches .wine-line {
    flex: 1 1 12rem;
  }

  /* Sections of a form, each with a small heading. */
  .section {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .section + .section,
  details .section:first-child {
    padding-top: 4px;
  }

  .section-title {
    margin: 0;
    font-size: 0.8125rem;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--wi-text-2);
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* The wine a dialog is about: bottle symbol, name, description, status. */
  .wine-head {
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
  }

  .wine-head .wi-bottle {
    width: 48px;
    height: 48px;
  }

  .wine-head .wi-bottle .wi-icon {
    width: 28px;
    height: 28px;
  }

  .wine-head .about,
  .wine-line .about {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .wine-head .name {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 500;
  }

  .wine-line {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    text-align: start;
  }

  .wine-line .name {
    font-weight: 500;
  }

  .wine-head .meta,
  .wine-line .meta {
    font-size: 0.875rem;
    color: var(--wi-text-2);
  }

  .wine-head .wi-status,
  .wine-line .wi-status {
    margin-top: 2px;
  }

  /* Secondary actions at the end of a form. */
  .quiet {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    margin: 0 -12px;
    padding-top: 8px;
    border-top: 1px solid var(--wi-divider);
  }

  .quiet .hint {
    flex-basis: 100%;
    padding: 0 12px;
  }

  /* Waiting for an AI answer. */
  .progress {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 8px 0;
  }

  .spinner {
    flex: none;
    width: 32px;
    height: 32px;
    border: 3px solid var(--wi-divider);
    border-top-color: var(--wi-primary);
    border-radius: 50%;
    animation: wi-spin 1s linear infinite;
  }

  @keyframes wi-spin {
    to {
      transform: rotate(360deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation-duration: 3s;
    }
  }
`;

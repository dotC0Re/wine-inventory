// Styles of the cellar climate (B.8.13): the block in the Statistics view and
// the banner of the Stock view. Colours come from the Home Assistant theme.

import { css } from "lit";

export const climateStyles = css`
  .climate {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .climate > h2 {
    margin: 4px 2px 0;
    font-size: 0.9375rem;
    font-weight: 500;
  }

  .climate-tiles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .climate-tile.alert {
    border-color: color-mix(in srgb, var(--wi-error) 45%, transparent);
    background: color-mix(in srgb, var(--wi-error) 8%, var(--wi-card));
  }

  .climate-tile .number {
    font-size: 1.625rem;
  }

  .climate-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-top: 4px;
    padding: 1px 8px;
    border-radius: 999px;
    font-size: 0.75rem;
    background: color-mix(in srgb, var(--wi-text-2) 14%, var(--wi-card));
    color: var(--wi-text-2);
  }

  .climate-chip.ok {
    background: color-mix(in srgb, var(--wi-success) 16%, var(--wi-card));
    color: color-mix(in srgb, var(--wi-success) 70%, var(--wi-text));
  }

  .climate-chip.out {
    border: 1px solid color-mix(in srgb, var(--wi-error) 45%, transparent);
    background: color-mix(in srgb, var(--wi-error) 10%, var(--wi-card));
    color: color-mix(in srgb, var(--wi-error) 80%, var(--wi-text));
  }

  .climate-note {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    margin: 0;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 0.8125rem;
    line-height: 1.4;
    background: color-mix(in srgb, var(--wi-text-2) 10%, var(--wi-card));
    color: var(--wi-text-2);
  }

  .climate-note.alert {
    background: color-mix(in srgb, var(--wi-error) 10%, var(--wi-card));
    color: color-mix(in srgb, var(--wi-error) 80%, var(--wi-text));
  }

  .climate-chart {
    gap: 6px;
  }

  .climate-chart .top {
    display: flex;
    align-items: center;
    gap: 8px;
    justify-content: space-between;
  }

  .climate-chart .title {
    font-size: 0.8125rem;
    color: var(--wi-text-2);
  }

  .climate-range {
    display: inline-flex;
    padding: 3px;
    border: 1px solid var(--wi-divider);
    border-radius: 999px;
    background: var(--wi-card);
  }

  .climate-range button {
    min-height: 32px;
    padding: 0 12px;
    border: 0;
    border-radius: 999px;
    background: none;
    font-size: 0.78rem;
    color: var(--wi-text-2);
  }

  .climate-range button[aria-pressed="true"] {
    background: color-mix(in srgb, var(--wi-primary) 16%, var(--wi-card));
    color: color-mix(in srgb, var(--wi-primary) 75%, var(--wi-text));
  }

  .climate-svg {
    display: block;
    width: 100%;
    height: auto;
  }

  .climate-svg .band {
    fill: color-mix(in srgb, var(--wi-success) 18%, transparent);
  }

  .climate-svg .band-line {
    stroke: color-mix(in srgb, var(--wi-success) 60%, transparent);
    stroke-dasharray: 3 3;
  }

  .climate-svg .series {
    fill: none;
    stroke: var(--wi-primary);
    stroke-width: 1.8;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  .climate-svg .spread {
    fill: color-mix(in srgb, var(--wi-primary) 35%, transparent);
  }

  .climate-svg.alert .series {
    stroke: var(--wi-error);
  }

  .climate-svg.alert .spread {
    fill: color-mix(in srgb, var(--wi-error) 35%, transparent);
  }

  .climate-svg text {
    font-size: 10px;
    fill: var(--wi-text-2);
  }

  .climate-empty {
    margin: 0;
    padding: 24px 0;
    text-align: center;
    font-size: 0.875rem;
    color: var(--wi-text-2);
  }

  .climate-extremes {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 2px 8px;
    font-size: 0.75rem;
    color: var(--wi-text-2);
  }

  .climate-switch {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 56px;
    padding: 8px 12px;
    border: 1px solid var(--wi-divider);
    border-radius: var(--wi-radius);
    background: var(--wi-card);
    text-align: left;
  }

  .climate-switch .label {
    flex: 1;
    min-width: 0;
  }

  .climate-switch .sub {
    display: block;
    font-size: 0.75rem;
    color: var(--wi-text-2);
  }

  .climate-switch .track {
    position: relative;
    flex: none;
    width: 40px;
    height: 22px;
    border-radius: 11px;
    background: color-mix(in srgb, var(--wi-text-2) 40%, var(--wi-card));
    transition: background 0.15s;
  }

  .climate-switch .track::after {
    content: "";
    position: absolute;
    top: 3px;
    left: 3px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--wi-card);
    transition: transform 0.15s;
  }

  .climate-switch[aria-checked="true"] .track {
    background: var(--wi-primary);
  }

  .climate-switch[aria-checked="true"] .track::after {
    transform: translateX(18px);
  }

  .climate-hint {
    margin: 0;
    font-size: 0.75rem;
    color: var(--wi-text-2);
  }

  /* Stock view: a thin line above the tiles while the problem is on. */
  .climate-banner {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 40px;
    padding: 8px 12px;
    border: 1px solid color-mix(in srgb, var(--wi-error) 45%, transparent);
    border-radius: 10px;
    background: color-mix(in srgb, var(--wi-error) 10%, var(--wi-card));
    color: color-mix(in srgb, var(--wi-error) 80%, var(--wi-text));
    font-size: 0.84rem;
    text-align: left;
  }

  .climate-banner .text {
    flex: 1;
    min-width: 0;
  }
`;

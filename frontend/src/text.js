// How a wine is described in rows, lists and dialog titles.

import { formatSize } from "./format.js";
import { DEFAULT_SIZE_ML } from "./wine-form.js";

/** Vintage, producer and, unless it is 0.75 l, the bottle size. */
export function describeWine(t, wine) {
  return [
    wine.vintage ?? t("no_vintage"),
    wine.producer,
    wine.bottle_size_ml === DEFAULT_SIZE_ML ? null : formatSize(wine.bottle_size_ml, t.lang),
  ]
    .filter((part) => part !== null && part !== undefined && part !== "")
    .join(" · ");
}

/** As describeWine, plus the storage place (spec B.8.5): rows and duplicate matches. */
export function describeVariant(t, wine) {
  return [describeWine(t, wine), wine.location].filter(Boolean).join(" · ");
}

/** The status as a word; "ready next year" when the window opens next year. */
export function statusText(t, wine, asOfYear) {
  return wine.status === "too_early" && wine.drink_from === asOfYear + 1
    ? t("status_too_early_next")
    : t(`status_${wine.status}`);
}

/** Drinking window and where it comes from; empty without a window. */
export function windowText(t, wine) {
  if (wine.drink_from === null) return "";
  const parts = [`${wine.drink_from}–${wine.drink_until}`];
  if (wine.maturity_source !== "unknown") parts.push(t(`source_${wine.maturity_source}`));
  return parts.join(" · ");
}

/** Status, drinking window and where the window comes from (spec B.5.3). */
export function describeStatus(t, wine, asOfYear) {
  return [statusText(t, wine, asOfYear), windowText(t, wine)].filter(Boolean).join(" · ");
}

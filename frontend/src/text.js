// How a wine is described in rows, lists and dialog titles.

import { formatSize } from "./format.js";
import { DEFAULT_SIZE_ML } from "./logic.js";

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

/** Status, drinking window and where the window comes from (spec B.5.3). */
export function describeStatus(t, wine, asOfYear) {
  const status =
    wine.status === "too_early" && wine.drink_from === asOfYear + 1
      ? t("status_too_early_next")
      : t(`status_${wine.status}`);
  if (wine.drink_from === null) return status;
  const parts = [status, `${wine.drink_from}–${wine.drink_until}`];
  if (wine.maturity_source !== "unknown") parts.push(t(`source_${wine.maturity_source}`));
  return parts.join(" · ");
}

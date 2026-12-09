// Parsing and formatting of user input and values. No DOM access.

/** Largest value (100,000 euros); as `MAX_VALUE_CENTS` in `model.py`. */
export const MAX_VALUE_CENTS = 10_000_000;

/**
 * Strict whole number in [min, max]; null for anything else, including "1e3",
 * "1.5", "-1" and the empty string.
 */
export function parseInteger(text, min, max) {
  const trimmed = String(text ?? "").trim();
  if (!/^\d{1,6}$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= min && value <= max ? value : null;
}

/**
 * Amount in euros with a decimal comma (a dot is accepted too) and at most two
 * decimals. Returns {cents: number|null} or {error: true}. Empty means "no
 * value", which is not the same as zero. Thousands separators are rejected, so
 * "1.000" is never silently read as one euro. Integer arithmetic only.
 */
export function parseEuro(text) {
  const trimmed = String(text ?? "")
    .replace(/€/g, "")
    .trim();
  if (trimmed === "") return { cents: null };
  const match = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(trimmed);
  if (!match) return { error: true };
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return cents <= MAX_VALUE_CENTS ? { cents } : { error: true };
}

/** Cents as editable text, e.g. 1250 -> "12,50" (German) or "12.50". */
export function centsToInput(cents, lang) {
  if (cents === null || cents === undefined) return "";
  const euros = Math.floor(cents / 100);
  const rest = cents % 100;
  if (rest === 0) return String(euros);
  const separator = lang === "de" ? "," : ".";
  return `${euros}${separator}${String(rest).padStart(2, "0")}`;
}

export function localeFor(lang) {
  return lang === "de" ? "de-DE" : "en-GB";
}

/** Rounded euro amount for the summary, e.g. "980 €" or "€980". */
export function formatEurosRounded(cents, lang) {
  return new Intl.NumberFormat(localeFor(lang), {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

/** Bottle size in litres, e.g. 750 -> "0,75 l". */
export function formatSize(ml, lang) {
  const litres = new Intl.NumberFormat(localeFor(lang), {
    maximumFractionDigits: 3,
  }).format(ml / 1000);
  return `${litres} l`;
}

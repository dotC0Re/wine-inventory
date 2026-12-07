// The year in review of the history view and the people who took bottles
// (spec B.8.9, V-13 and V-15). No DOM access, except the remembered state of
// the statistics card, which is read and written through a given storage.

import { localeFor } from "./format.js";

/** Key in localStorage: whether the statistics card is open on this device. */
export const STATS_OPEN_KEY = "wine_inventory.history_stats_open";
/** "All people" as a value of the person choice. */
export const ALL_PEOPLE = null;
/** "Unknown" (entries without a user) as a value of the person choice and of `user_id`. */
export const UNKNOWN_PERSON = "";

/** Whether the card was left open on this device; closed by default and on any error. */
export function readStatsOpen(storage) {
  try {
    return storage?.getItem(STATS_OPEN_KEY) === "1";
  } catch {
    return false;
  }
}

/** Remembers the card's state; a storage that refuses (private mode) is ignored. */
export function writeStatsOpen(storage, open) {
  try {
    if (open) storage?.setItem(STATS_OPEN_KEY, "1");
    else storage?.removeItem(STATS_OPEN_KEY);
  } catch {
    // Remembering is a convenience only.
  }
}

/** Heading of the card: the year in review of a year, or the statistics of all years. */
export function statsTitle(t, year) {
  return Number.isInteger(year) ? t("stats_title_year", { year }) : t("stats_title_all");
}

/** A number with exactly one decimal in the language, e.g. "2.5" or "2,5". */
export function formatDecimal(value, lang) {
  return new Intl.NumberFormat(localeFor(lang), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

/** Euros with cents, e.g. "€18.50" or "18,50 €". */
export function formatEuros(cents, lang) {
  return new Intl.NumberFormat(localeFor(lang), {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/** The average price per bottle, or "–" without valued bottles. */
export function averagePriceText(t, cents) {
  return Number.isInteger(cents) && cents >= 0 ? formatEuros(cents, t.lang) : "–";
}

/**
 * The runway sentence (B.8.9): how long the stock lasts at the pace of the
 * last 12 months, with one decimal; "nothing consumed" without a pace and
 * "the stock is empty" without bottles.
 */
export function runwayText(t, runway) {
  if (!runway || !Number.isFinite(runway.years)) return t("stats_runway_none");
  if (!(runway.bottles > 0)) return t("stats_runway_empty");
  return t("stats_runway", { years: formatDecimal(runway.years, t.lang) });
}

/** What the runway is based on, e.g. "24 bottles in stock, 31 in the last 12 months". */
export function runwayBasis(t, runway) {
  if (!runway || !Number.isInteger(runway.bottles)) return "";
  return t("stats_runway_basis", {
    stock: t.count("bottles", runway.bottles),
    consumed: t.count("bottles", runway.consumed_365 ?? 0),
  });
}

/**
 * The single stacked bar of bottles by type: the server's order (most first),
 * types without bottles left out, each with its share in percent and where it
 * starts. Returns {total, segments: [{wine_type, bottles, start, width}]}.
 */
export function typeBar(byType) {
  const items = (Array.isArray(byType) ? byType : []).filter(
    (item) =>
      typeof item?.wine_type === "string" && Number.isInteger(item.bottles) && item.bottles > 0,
  );
  const total = items.reduce((sum, item) => sum + item.bottles, 0);
  let start = 0;
  const segments = items.map((item) => {
    const width = (item.bottles / total) * 100;
    const segment = { wine_type: item.wine_type, bottles: item.bottles, start, width };
    start += width;
    return segment;
  });
  return { total, segments };
}

/**
 * A short list with bars: each item with its share of the largest, so that the
 * first bar is full. Items without a name or bottles are left out.
 * Returns [{name, bottles, share}] with share in percent.
 */
export function barList(items, key = "name") {
  const valid = (Array.isArray(items) ? items : []).filter(
    (item) => item && Number.isInteger(item.bottles) && item.bottles > 0 && item[key] !== undefined,
  );
  const max = Math.max(1, ...valid.map((item) => item.bottles));
  return valid.map((item) => ({
    name: item[key],
    bottles: item.bottles,
    share: (item.bottles / max) * 100,
  }));
}

/** The stars of an average rating, rounded to whole stars: "★★★★☆" for 4.4. */
export function averageStars(average) {
  if (!Number.isFinite(average)) return "";
  const whole = Math.min(5, Math.max(1, Math.round(average)));
  return "★".repeat(whole) + "☆".repeat(5 - whole);
}

/** The first word of a name ("Alex" for "Alex Muster"); "" without a name. */
export function firstName(name) {
  if (typeof name !== "string") return "";
  return name.trim().split(/\s+/)[0] ?? "";
}

/**
 * Short names for the rows: the first name, or the whole name where two
 * people share a first name. `users` maps IDs to names (null: removed user).
 */
export function shortNames(users) {
  const entries = Object.entries(users ?? {}).filter(([, name]) => typeof name === "string");
  const counts = new Map();
  for (const [, name] of entries) {
    const first = firstName(name).toLocaleLowerCase();
    counts.set(first, (counts.get(first) ?? 0) + 1);
  }
  return Object.fromEntries(
    entries.map(([id, name]) => {
      const first = firstName(name);
      return [id, counts.get(first.toLocaleLowerCase()) > 1 ? name.trim() : first];
    }),
  );
}

/**
 * The people known so far, merged from `users` maps and the user IDs of
 * entries or `by_user`: {users: {id: name|null}, unknown: boolean}. An ID
 * without a name in any map counts as a removed user. Never forgets anyone,
 * so that the choice stays while one person is chosen.
 */
export function mergePeople(known, { users = {}, ids = [] } = {}) {
  const next = { users: { ...(known?.users ?? {}) }, unknown: Boolean(known?.unknown) };
  for (const [id, name] of Object.entries(users ?? {})) {
    if (typeof name === "string" || !(id in next.users)) next.users[id] = name ?? null;
  }
  for (const id of ids ?? []) {
    if (id === null || id === undefined || id === UNKNOWN_PERSON) next.unknown = true;
    else if (!(id in next.users)) next.users[id] = null;
  }
  return next;
}

/** Whether two people with a user appear; entries without one do not count as a person. */
export function showsPeople(known) {
  return Object.keys(known?.users ?? {}).length > 1;
}

/** The name of a person for the choice and the lists. */
export function personName(t, userId, users) {
  if (userId === null || userId === undefined || userId === UNKNOWN_PERSON) {
    return t("history_person_unknown");
  }
  const name = users?.[userId];
  return typeof name === "string" && name.trim() ? name.trim() : t("history_person_removed");
}

/**
 * The entries of the person choice: all people, every known person by name
 * (sorted), and "Unknown" when entries without a user appear. A chosen person
 * stays in the list. Returns [{value, label}] with value ALL_PEOPLE, an ID or
 * UNKNOWN_PERSON.
 */
export function personChoices(t, known, chosen = ALL_PEOPLE, locale = "en-GB") {
  const collator = new Intl.Collator(locale, { sensitivity: "base" });
  const users = { ...(known?.users ?? {}) };
  if (typeof chosen === "string" && chosen !== UNKNOWN_PERSON && !(chosen in users)) {
    users[chosen] = null;
  }
  const people = Object.keys(users)
    .map((id) => ({ value: id, label: personName(t, id, users) }))
    .sort((a, b) => collator.compare(a.label, b.label));
  const choices = [{ value: ALL_PEOPLE, label: t("history_all_people") }, ...people];
  if (known?.unknown || chosen === UNKNOWN_PERSON) {
    choices.push({ value: UNKNOWN_PERSON, label: t("history_person_unknown") });
  }
  return choices;
}

/** The short name shown on a timeline row; "" for an entry without a user. */
export function rowPerson(t, userId, users) {
  if (userId === null || userId === undefined || userId === UNKNOWN_PERSON) return "";
  const short = shortNames(users)[userId];
  return short || t("history_person_removed");
}

// Local days, months and years and time-zone arithmetic. Days, months and
// years are those of Home Assistant's time zone, so that they agree with
// `years` and `months` of the server (F-47). `timeZone` is an IANA name;
// undefined means the browser's own zone. No DOM access.

/** Oldest day the date field accepts (the server refuses earlier times). */
export const MIN_DAY = "1900-01-01";

// Building an Intl.DateTimeFormat is slow, and lists format hundreds of dates.
const partsCache = new Map();

function partsFormat(timeZone) {
  const key = timeZone ?? "";
  if (!partsCache.has(key)) {
    partsCache.set(
      key,
      new Intl.DateTimeFormat("en-US", {
        timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
    );
  }
  return partsCache.get(key);
}

/** Calendar parts of a moment in a time zone: {year, month, day, hour, minute, second}. */
export function zonedParts(moment, timeZone) {
  const date = moment instanceof Date ? moment : new Date(moment);
  const parts = {};
  for (const { type, value } of partsFormat(timeZone).formatToParts(date)) {
    if (type !== "literal") parts[type] = Number(value);
  }
  return parts;
}

export const pad = (value, length = 2) => String(value).padStart(length, "0");

/** "YYYY-MM-DD" of a timestamp in the zone, or "" for an invalid one. */
export function entryDay(at, timeZone) {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return "";
  const { year, month, day } = zonedParts(date, timeZone);
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

/** "YYYY-MM" of a timestamp in the zone, or "". */
export function entryMonth(at, timeZone) {
  return entryDay(at, timeZone).slice(0, 7);
}

/** The local year of a moment (default now) in the zone. */
export function currentYear(timeZone, now = new Date()) {
  return zonedParts(now, timeZone).year;
}

/** Today as "YYYY-MM-DD" in the zone. */
export function today(timeZone, now = new Date()) {
  return entryDay(now, timeZone);
}

/** Whether the text is a real calendar day "YYYY-MM-DD". */
export function isDay(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text ?? ""));
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/**
 * The moment of a wall-clock time in a time zone, in ms. Two passes settle the
 * offset also next to a change of daylight saving time.
 */
function zonedTime(year, month, day, hour, timeZone) {
  const wanted = Date.UTC(year, month - 1, day, hour);
  // Start as if the zone were UTC, then correct by the difference between the
  // wall-clock time the guess shows in the zone and the one wanted.
  let guess = wanted;
  for (let pass = 0; pass < 2; pass += 1) {
    const parts = zonedParts(guess, timeZone);
    const shown = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
    guess += wanted - shown;
  }
  return guess;
}

/**
 * The `at` for a day chosen in the reason dialog (B.8.8): 12:00 local time of
 * that day, or now if that is later than now. ISO 8601 in UTC; null for a day
 * that is not valid, before 1900 or after today (F-47, F-49). The cap at now
 * keeps an entry of today from lying in the future, which the server refuses
 * (`at_in_future`).
 */
export function atForDay(day, timeZone, now = new Date()) {
  if (!isDay(day) || day < MIN_DAY || day > today(timeZone, now)) return null;
  const [year, month, date] = day.split("-").map(Number);
  const noon = zonedTime(year, month, date, 12, timeZone);
  return new Date(Math.min(noon, now.getTime())).toISOString();
}

// The cellar climate (spec B.8.13): status of the tiles, the reduction of the
// recorder's history to what the chart draws, the chart geometry and the texts
// around them. No DOM access; the live values come from `hass.states` and are
// passed in.

import { localeFor } from "./format.js";
import { entryDay, zonedParts } from "./history.js";

export const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

/** The periods of the chart and their length. */
export const RANGES = { "24h": 24 * HOUR_MS, "7d": 7 * 24 * HOUR_MS };
export const RANGE_NAMES = ["24h", "7d"];
export const DEFAULT_RANGE = "24h";
export const RANGE_STORAGE_KEY = "wine_inventory.climate_range";

export const STATUSES = ["in_range", "too_warm", "too_cold", "too_humid", "too_dry", "no_data"];

/** The status word that belongs to a reason of the problem entity. */
export const STATUS_OF_REASON = {
  temperature_high: "too_warm",
  temperature_low: "too_cold",
  humidity_high: "too_humid",
  humidity_low: "too_dry",
  no_data: "no_data",
};

/** Hysteresis of the server's rule: 0.5 K and 2 percentage points (B.8.13). */
const HYSTERESIS = { temperature: 0.5, humidity: 2 };

const NBSP = " ";

// ---------------------------------------------------------------------------
// Configuration and live values

const text = (value) => (typeof value === "string" && value !== "" ? value : null);
const number = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);

/**
 * The answer of `climate`, reduced to what the panel uses: `{configured: false}`
 * for anything that is not a usable configuration (also an older server).
 */
export function plainClimate(result) {
  if (!result || result.configured !== true || !text(result.temperature_entity)) {
    return { configured: false };
  }
  return {
    configured: true,
    temperature_entity: result.temperature_entity,
    humidity_entity: text(result.humidity_entity),
    temperature_min: number(result.temperature_min) ?? 10,
    temperature_max: number(result.temperature_max) ?? 15,
    temperature_unit: result.temperature_unit === "°F" ? "°F" : "°C",
    humidity_min: number(result.humidity_min) ?? 50,
    humidity_max: number(result.humidity_max) ?? 80,
    delay_minutes: number(result.delay_minutes) ?? 30,
    problem_entity: text(result.problem_entity),
    warning_entity: text(result.warning_entity),
  };
}

export function isConfigured(config) {
  return Boolean(config?.configured);
}

/** Converts a temperature between "°C" and "°F"; other units are left alone. */
export function convertTemperature(value, from, to) {
  if (from === to) return value;
  if (from === "°C" && to === "°F") return (value * 9) / 5 + 32;
  if (from === "°F" && to === "°C") return ((value - 32) * 5) / 9;
  return value;
}

/** A sensor state as a number, or null for unavailable, unknown and text. */
export function numericState(state) {
  const raw = state?.state;
  if (typeof raw !== "string" || raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

/** The status of a value against its range; null means no data. */
export function tileStatus(kind, value, min, max) {
  if (!Number.isFinite(value)) return "no_data";
  if (value > max) return kind === "temperature" ? "too_warm" : "too_humid";
  if (value < min) return kind === "temperature" ? "too_cold" : "too_dry";
  return "in_range";
}

function readTile(kind, state, config) {
  const unit = kind === "temperature" ? config.temperature_unit : "%";
  const sensorUnit = state?.attributes?.unit_of_measurement;
  let value = numericState(state);
  if (value !== null && kind === "temperature" && (sensorUnit === "°C" || sensorUnit === "°F")) {
    value = convertTemperature(value, sensorUnit, unit);
  }
  const min = config[`${kind}_min`];
  const max = config[`${kind}_max`];
  return {
    kind,
    entityId: kind === "temperature" ? config.temperature_entity : config.humidity_entity,
    value,
    unit,
    sensorUnit: sensorUnit ?? unit,
    min,
    max,
    status: tileStatus(kind, value, min, max),
  };
}

function momentMs(value) {
  if (typeof value !== "string") return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * The start of the current reason: its item in `active`, else the start of
 * the whole problem (`since`), as an older state carries no `active`.
 */
export function reasonSince(attributes) {
  const item = Array.isArray(attributes?.active)
    ? attributes.active.find((entry) => entry?.reason === attributes.reason)
    : undefined;
  return item?.since ?? attributes?.since;
}

/**
 * The live picture: the two tiles, the problem entity and the warning switch.
 * Values the problem entity carries are in °C and % and come back in the
 * range's unit.
 */
export function liveClimate(hass, config) {
  if (!isConfigured(config)) return null;
  const states = hass?.states ?? {};
  const tiles = {
    temperature: readTile("temperature", states[config.temperature_entity], config),
    humidity: config.humidity_entity
      ? readTile("humidity", states[config.humidity_entity], config)
      : null,
  };
  const entity = config.problem_entity ? states[config.problem_entity] : undefined;
  let problem = null;
  if (entity) {
    const attributes = entity.attributes ?? {};
    const celsius = number(attributes.temperature);
    problem = {
      on: entity.state === "on",
      reason: Object.hasOwn(STATUS_OF_REASON, attributes.reason) ? attributes.reason : null,
      sinceMs: momentMs(reasonSince(attributes)),
      temperature:
        celsius === null ? null : convertTemperature(celsius, "°C", config.temperature_unit),
      humidity: number(attributes.humidity),
    };
  }
  const switchState = config.warning_entity ? states[config.warning_entity]?.state : undefined;
  let warningOn = null;
  if (switchState === "on") warningOn = true;
  else if (switchState === "off") warningOn = false;
  else if (typeof entity?.attributes?.warning === "boolean") warningOn = entity.attributes.warning;
  return { tiles, problem, warningOn, lastChanged: states[config.temperature_entity]?.last_changed };
}

/**
 * What the climate shows of `hass.states`, as a string: the panel renders
 * again only when it changes, not with every one of the many state changes.
 */
export function climateKey(hass, config) {
  if (!isConfigured(config)) return "";
  const states = hass?.states ?? {};
  const ids = [
    config.temperature_entity,
    config.humidity_entity,
    config.problem_entity,
    config.warning_entity,
  ];
  return JSON.stringify(
    ids.map((id) => {
      const state = id ? states[id] : undefined;
      if (!state) return null;
      const { reason, since, temperature, humidity, warning, unit_of_measurement: unit } =
        state.attributes ?? {};
      return [state.state, reason, since, temperature, humidity, warning, unit];
    }),
  );
}

/** Whether a tile has the alert style: the problem concerns its kind, or its data is missing. */
export function tileAlert(tile, problem) {
  if (!tile || !problem?.on) return false;
  if (problem.reason === "no_data") return tile.status === "no_data";
  return problem.reason?.startsWith(`${tile.kind}_`) ?? false;
}

/** The value at which the problem ends (hysteresis), for the hint under the tiles. */
export function endLimit(reason, config) {
  const kind = reason?.startsWith("humidity") ? "humidity" : "temperature";
  const step =
    kind === "temperature"
      ? config.temperature_unit === "°F"
        ? (HYSTERESIS.temperature * 9) / 5
        : HYSTERESIS.temperature
      : HYSTERESIS.humidity;
  if (reason === "temperature_high") return config.temperature_max - step;
  if (reason === "temperature_low") return config.temperature_min + step;
  if (reason === "humidity_high") return config.humidity_max - step;
  if (reason === "humidity_low") return config.humidity_min + step;
  return null;
}

// ---------------------------------------------------------------------------
// Number and time formatting

/** A number with the user's locale and a fixed number of decimals. */
export function formatNumber(value, lang, digits = 1) {
  return new Intl.NumberFormat(localeFor(lang), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/** "12.8 °C" or "64 %" (a no-break space before the unit). */
export function formatValue(kind, value, unit, lang) {
  return `${formatNumber(value, lang, kind === "humidity" ? 0 : 1)}${NBSP}${unit}`;
}

function shortNumber(value, lang) {
  return new Intl.NumberFormat(localeFor(lang), { maximumFractionDigits: 1 }).format(value);
}

/** "10–15 °C" */
export function formatRange(min, max, unit, lang) {
  return `${shortNumber(min, lang)}–${shortNumber(max, lang)}${NBSP}${unit}`;
}

const clockCache = new Map();
function clockFormat(lang, timeZone) {
  const key = `${lang}|${timeZone ?? ""}`;
  if (!clockCache.has(key)) {
    clockCache.set(
      key,
      new Intl.DateTimeFormat(localeFor(lang), {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
    );
  }
  return clockCache.get(key);
}

/** "14:20" in Home Assistant's time zone. */
export function clockText(ms, lang, timeZone) {
  return clockFormat(lang, timeZone).format(new Date(ms));
}

function dayDifference(ms, nowMs, timeZone) {
  const day = (value) => Date.parse(`${entryDay(value, timeZone)}T00:00:00Z`);
  return Math.round((day(nowMs) - day(ms)) / (24 * HOUR_MS));
}

/**
 * A moment as the texts show it: "14:20" today, "yesterday 15:00" and, for
 * older ones, "1 Dec, 15:00".
 */
export function whenText(t, ms, nowMs, timeZone) {
  const time = clockText(ms, t.lang, timeZone);
  const days = dayDifference(ms, nowMs, timeZone);
  if (days <= 0) return time;
  if (days === 1) return t("climate_yesterday", { time });
  const date = new Intl.DateTimeFormat(localeFor(t.lang), {
    timeZone,
    day: "numeric",
    month: "short",
  }).format(new Date(ms));
  return t("climate_dated", { date, time });
}

// ---------------------------------------------------------------------------
// Banner and texts

/** The reason in words, for use inside a sentence ("too warm", "keine Daten"). */
export function reasonWord(t, reason) {
  return Object.hasOwn(STATUS_OF_REASON, reason) ? t(`climate_reason_${reason}`) : "";
}

/**
 * The parts of the banner of the Stock view: the reason, since when and the
 * value that went out of range (none for missing data). Null while the
 * problem is off.
 */
export function bannerParts(live, config) {
  const problem = live?.problem;
  if (!problem?.on || !problem.reason) return null;
  let kind = null;
  if (problem.reason.startsWith("temperature")) kind = "temperature";
  else if (problem.reason.startsWith("humidity")) kind = "humidity";
  const value = kind ? problem[kind] : null;
  return {
    reason: problem.reason,
    sinceMs: problem.sinceMs,
    kind,
    value: value ?? null,
    unit: kind === "humidity" ? "%" : config.temperature_unit,
  };
}

/** "Cellar climate: too warm since 14:20 (16.9 °C)" */
export function bannerText(t, parts, { nowMs, timeZone }) {
  const reason = reasonWord(t, parts.reason);
  const time = parts.sinceMs === null ? null : whenText(t, parts.sinceMs, nowMs, timeZone);
  const value =
    parts.value === null ? null : formatValue(parts.kind, parts.value, parts.unit, t.lang);
  if (time === null) {
    return value === null
      ? t("climate_banner_bare", { reason })
      : t("climate_banner_value", { reason, value });
  }
  return value === null
    ? t("climate_banner_plain", { reason, time })
    : t("climate_banner", { reason, time, value });
}

/** The line "Out of range since 14:20 (too warm)." and the hint when it ends. */
export function sinceTexts(t, problem, config, { nowMs, timeZone }) {
  const time = problem.sinceMs === null ? null : whenText(t, problem.sinceMs, nowMs, timeZone);
  let line;
  if (problem.reason === "no_data") {
    line = time === null ? t("climate_no_data_line") : t("climate_since_no_data", { time });
  } else {
    const reason = reasonWord(t, problem.reason);
    line =
      time === null
        ? t("climate_out_of_range", { reason })
        : t("climate_since_line", { time, reason });
  }
  let hint = null;
  if (problem.reason) {
    const limit = endLimit(problem.reason, config);
    const kind = problem.reason.startsWith("humidity") ? "humidity" : "temperature";
    hint =
      limit === null
        ? t("climate_end_no_data")
        : t(`climate_end_${problem.reason}`, {
            limit: formatValue(kind, limit, kind === "humidity" ? "%" : config.temperature_unit, t.lang),
          });
  }
  return { line, hint };
}

/** What a tile says under its value: the target, or the last value while data is missing. */
export function tileDetail(t, tile, live, config, { nowMs, timeZone }) {
  if (tile.status !== "no_data") {
    return t("climate_target", { range: formatRange(tile.min, tile.max, tile.unit, t.lang) });
  }
  const problem = live.problem;
  const last = problem?.[tile.kind] ?? null;
  if (last === null) return t("climate_target", { range: formatRange(tile.min, tile.max, tile.unit, t.lang) });
  const value = formatValue(tile.kind, last, tile.unit, t.lang);
  const sinceMs = problem.reason === "no_data" ? problem.sinceMs : momentMs(live.lastChanged);
  if (sinceMs === null || sinceMs === undefined) return t("climate_last", { value });
  return t("climate_last_at", { value, time: whenText(t, sinceMs, nowMs, timeZone) });
}

// ---------------------------------------------------------------------------
// The chosen period, remembered per device

export function readRange(storage) {
  try {
    const value = storage?.getItem(RANGE_STORAGE_KEY);
    return RANGE_NAMES.includes(value) ? value : DEFAULT_RANGE;
  } catch {
    return DEFAULT_RANGE;
  }
}

export function writeRange(storage, range) {
  try {
    storage?.setItem(RANGE_STORAGE_KEY, range);
  } catch {
    // Storage may be blocked; the choice is then kept for this visit only.
  }
}

// ---------------------------------------------------------------------------
// History: parsing and reduction

/**
 * The points of one entity from `history/history_during_period` with
 * `minimal_response`: [{t (ms), v (number or null for a gap)}], oldest first.
 * `lu` is the time in seconds; text states such as "unavailable" are gaps.
 * `convert` maps the numbers (a unit change).
 */
export function parseHistory(result, entityId, convert = (value) => value) {
  const entries = result?.[entityId];
  if (!Array.isArray(entries)) return [];
  const points = [];
  for (const entry of entries) {
    const seconds = number(entry?.lu) ?? number(entry?.lc);
    if (seconds === null) continue;
    const raw = typeof entry.s === "string" && entry.s.trim() !== "" ? Number(entry.s) : NaN;
    points.push({ t: Math.round(seconds * 1000), v: Number.isFinite(raw) ? convert(raw) : null });
  }
  return points.sort((a, b) => a.t - b.t);
}

/**
 * Hourly minimum and maximum of a step series. A value holds until the next
 * point, so an hour without a point still has the value that was in effect;
 * an hour without any value (a gap) has no bucket. Returns
 * [{t (start of the hour), min, max}].
 */
export function hourlyBuckets(points, endMs) {
  const buckets = [];
  if (points.length === 0) return buckets;
  const last = endMs ?? points[points.length - 1].t;
  let index = 0;
  let carry = null;
  for (let start = Math.floor(points[0].t / HOUR_MS) * HOUR_MS; start <= last; start += HOUR_MS) {
    let min = null;
    let max = null;
    const take = (value) => {
      if (value === null) return;
      min = min === null ? value : Math.min(min, value);
      max = max === null ? value : Math.max(max, value);
    };
    take(carry);
    while (index < points.length && points[index].t < start + HOUR_MS) {
      carry = points[index].v;
      take(carry);
      index += 1;
    }
    if (min !== null) buckets.push({ t: start, min, max });
  }
  return buckets;
}

/** Smallest and largest of the numbers (null entries ignored); null without any. */
export function minMax(values) {
  let min = null;
  let max = null;
  for (const value of values) {
    if (value === null || value === undefined) continue;
    min = min === null ? value : Math.min(min, value);
    max = max === null ? value : Math.max(max, value);
  }
  return min === null ? null : { min, max };
}

/** At most about `limit` points: per slice only its lowest and highest point stay. */
export function thin(points, limit = 300) {
  if (points.length <= limit) return points;
  const start = points[0].t;
  const width = (points[points.length - 1].t - start) / (limit / 2) || 1;
  const kept = new Set();
  const slices = new Map();
  points.forEach((point, index) => {
    if (point.v === null) {
      kept.add(index);
      return;
    }
    const slice = Math.min(Math.floor((point.t - start) / width), limit);
    const entry = slices.get(slice) ?? { low: index, high: index };
    if (point.v < points[entry.low].v) entry.low = index;
    if (point.v > points[entry.high].v) entry.high = index;
    slices.set(slice, entry);
  });
  for (const { low, high } of slices.values()) {
    kept.add(low);
    kept.add(high);
  }
  kept.add(0);
  kept.add(points.length - 1);
  return [...kept].sort((a, b) => a - b).map((index) => points[index]);
}

/**
 * Cuts the points to a period ending now: what the chart draws, the extremes
 * and from when there is history. For "7d" the points are reduced to hourly
 * minimum and maximum. `from` is where the data really starts; `truncated` is
 * true when that is later than the period asked for (the recorder keeps
 * fewer days, or the sensor is new), with two minutes of tolerance.
 */
export function analyzeSeries(points, range, nowMs) {
  const startMs = nowMs - RANGES[range];
  const numeric = points.filter((point) => point.v !== null);
  const firstMs = numeric.length > 0 ? numeric[0].t : null;
  const empty = { range, startMs, nowMs, points: [], buckets: [], extremes: null, from: null, truncated: false };
  if (firstMs === null) return empty;
  // The value in effect when the period starts is the last one before it.
  let visible = points.filter((point) => point.t >= startMs && point.t <= nowMs);
  const before = points.filter((point) => point.t < startMs).at(-1);
  if (before && before.v !== null && (visible[0]?.t ?? nowMs) > startMs) {
    visible = [{ t: startMs, v: before.v }, ...visible];
  }
  const lastPoint = visible.at(-1);
  if (lastPoint && lastPoint.v !== null && lastPoint.t < nowMs) {
    visible = [...visible, { t: nowMs, v: lastPoint.v }];
  }
  const firstVisible = visible.find((point) => point.v !== null);
  if (!firstVisible) return empty;
  const from = Math.max(startMs, firstVisible.t);
  const buckets = range === "7d" ? hourlyBuckets(visible, nowMs) : [];
  const extremes =
    range === "7d"
      ? minMax(buckets.flatMap((bucket) => [bucket.min, bucket.max]))
      : minMax(visible.map((point) => point.v));
  return {
    range,
    startMs,
    nowMs,
    points: range === "7d" ? [] : thin(visible),
    buckets,
    extremes,
    from,
    truncated: from - startMs > 2 * MINUTE_MS,
  };
}

// ---------------------------------------------------------------------------
// Chart geometry

export const CHART = { width: 330, height: 130, left: 30, right: 6, top: 8, bottom: 20 };

const round = (value) => Math.round(value * 10) / 10;

/**
 * The y axis: always the whole target band and all data, with a margin of a
 * tenth of the span so that a line on the band's edge stays visible.
 */
export function yScale(band, extremes) {
  let low = band.min;
  let high = band.max;
  if (extremes) {
    low = Math.min(low, extremes.min);
    high = Math.max(high, extremes.max);
  }
  const margin = Math.max((high - low) * 0.1, (band.max - band.min) * 0.1, 0.5);
  return { min: low - margin, max: high + margin };
}

function msUntilAligned(ms, timeZone, stepHours) {
  const parts = zonedParts(ms, timeZone);
  const step = stepHours * 60;
  const remainder = (parts.hour * 60 + parts.minute) % step;
  const wait = remainder === 0 && parts.second === 0 ? 0 : step - remainder;
  return wait * MINUTE_MS - parts.second * 1000;
}

function runs(items, isGap) {
  const out = [];
  let current = [];
  for (const item of items) {
    if (isGap(item)) {
      if (current.length) out.push(current);
      current = [];
    } else current.push(item);
  }
  if (current.length) out.push(current);
  return out;
}

/**
 * The chart of an analysed series: the target band, the line (24 hours) or the
 * minimum/maximum area (7 days) as path data, and the labels of both axes.
 * Returns null without data.
 */
export function buildChart(analysis, band, { timeZone, lang }) {
  if (!analysis?.extremes || analysis.from === null) return null;
  const { width, height, left, right, top, bottom } = CHART;
  const scale = yScale(band, analysis.extremes);
  const spanMs = Math.max(analysis.nowMs - analysis.from, 1);
  const plotWidth = width - left - right;
  const x = (ms) => left + (plotWidth * (ms - analysis.from)) / spanMs;
  const y = (value) => top + ((height - top - bottom) * (scale.max - value)) / (scale.max - scale.min);
  const point = (ms, value) => `${round(x(ms))},${round(y(value))}`;

  let line = null;
  let area = null;
  if (analysis.range === "7d") {
    // Buckets are hourly; a missing hour ends a piece.
    const split = [];
    let current = [];
    for (const bucket of analysis.buckets) {
      const previous = current.at(-1);
      if (previous && bucket.t - previous.t > HOUR_MS) {
        split.push(current);
        current = [];
      }
      current.push(bucket);
    }
    if (current.length) split.push(current);
    area = split
      .map((piece) => {
        const centre = (bucket) => Math.min(Math.max(bucket.t + HOUR_MS / 2, analysis.from), analysis.nowMs);
        if (piece.length === 1) {
          const [bucket] = piece;
          const from = Math.max(bucket.t, analysis.from);
          const to = Math.min(bucket.t + HOUR_MS, analysis.nowMs);
          return `M${point(from, bucket.max)}L${point(to, bucket.max)}L${point(to, bucket.min)}L${point(from, bucket.min)}Z`;
        }
        const upper = piece.map((bucket) => point(centre(bucket), bucket.max));
        const lower = piece.map((bucket) => point(centre(bucket), bucket.min)).reverse();
        return `M${upper.join("L")}L${lower.join("L")}Z`;
      })
      .join("");
  } else {
    line = runs(analysis.points, (entry) => entry.v === null)
      .map((piece) =>
        piece.length === 1
          ? `M${point(piece[0].t, piece[0].v)}h0.1`
          : // A reading holds until the next one: draw steps, not slopes.
            `M${piece
              .map((entry, index) =>
                index === 0
                  ? point(entry.t, entry.v)
                  : `${point(entry.t, piece[index - 1].v)}L${point(entry.t, entry.v)}`,
              )
              .join("L")}`,
      )
      .join("");
  }

  const edge = (value) => `${shortNumber(value, lang)}°`;
  const yLabels = [band.min, band.max].map((value) => ({ y: round(y(value)), text: edge(value) }));
  const label = (ms, text) => {
    const at = round(x(ms));
    let anchor = "middle";
    if (at - left < 16) anchor = "start";
    else if (width - right - at < 16) anchor = "end";
    return { x: at, text, anchor };
  };
  const xLabels = [];
  if (analysis.range === "24h") {
    for (let at = analysis.from + msUntilAligned(analysis.from, timeZone, 6); at <= analysis.nowMs; at += 6 * HOUR_MS) {
      xLabels.push(label(at, clockText(at, lang, timeZone)));
    }
  } else {
    const weekday = new Intl.DateTimeFormat(localeFor(lang), { timeZone, weekday: "short" });
    let begin = analysis.from;
    while (begin < analysis.nowMs) {
      const end = Math.min(begin + (begin === analysis.from ? msUntilAligned(begin, timeZone, 24) || 24 * HOUR_MS : 24 * HOUR_MS), analysis.nowMs);
      // A slice shorter than half a day has no room for its name.
      if (end - begin >= 12 * HOUR_MS) {
        xLabels.push({ x: round(x((begin + end) / 2)), text: weekday.format(new Date(begin + (end - begin) / 2)), anchor: "middle" });
      }
      begin = end;
    }
  }

  return {
    width,
    height,
    plot: { left, right: width - right, top, bottom: height - bottom },
    band: { y: round(y(band.max)), height: round(y(band.min) - y(band.max)) },
    yLabels,
    xLabels,
    line,
    area,
    domain: scale,
  };
}

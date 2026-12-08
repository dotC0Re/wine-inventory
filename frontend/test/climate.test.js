import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CHART,
  HOUR_MS,
  RANGE_STORAGE_KEY,
  STATUSES,
  STATUS_OF_REASON,
  analyzeSeries,
  bannerParts,
  bannerText,
  buildChart,
  climateKey,
  convertTemperature,
  endLimit,
  formatRange,
  formatValue,
  hourlyBuckets,
  liveClimate,
  minMax,
  parseHistory,
  plainClimate,
  readRange,
  sinceTexts,
  thin,
  tileAlert,
  tileDetail,
  tileStatus,
  whenText,
  writeRange,
  yScale,
} from "../src/climate.js";
import { STRINGS, translator } from "../src/i18n.js";

const en = translator("en");
const de = translator("de");
const NBSP = " ";

const CONFIG = plainClimate({
  configured: true,
  temperature_entity: "sensor.t",
  humidity_entity: "sensor.h",
  temperature_min: 10,
  temperature_max: 15,
  temperature_unit: "°C",
  humidity_min: 50,
  humidity_max: 80,
  delay_minutes: 30,
  problem_entity: "binary_sensor.p",
  warning_entity: "switch.w",
});

const NOW = Date.UTC(2026, 11, 8, 15, 0, 0);
const CONTEXT = { nowMs: NOW, timeZone: "UTC" };

function hass(overrides = {}) {
  return {
    states: {
      "sensor.t": { state: "12.8", attributes: { unit_of_measurement: "°C" } },
      "sensor.h": { state: "64", attributes: { unit_of_measurement: "%" } },
      "binary_sensor.p": { state: "off", attributes: {} },
      "switch.w": { state: "on", attributes: {} },
      ...overrides,
    },
  };
}

const problem = (reason, extra = {}) => ({
  "binary_sensor.p": {
    state: "on",
    attributes: {
      reason,
      since: "2026-12-08T14:20:00+00:00",
      temperature: 16.9,
      humidity: 58,
      warning: true,
      ...extra,
    },
  },
});

// ---------------------------------------------------------------------------

test("an unconfigured or broken answer means no climate", () => {
  assert.deepEqual(plainClimate(null), { configured: false });
  assert.deepEqual(plainClimate({ configured: false, temperature_entity: null }), {
    configured: false,
  });
  assert.deepEqual(plainClimate({ configured: true, temperature_entity: null }), {
    configured: false,
  });
  assert.equal(CONFIG.configured, true);
  assert.equal(plainClimate({ ...CONFIG, humidity_entity: null }).humidity_entity, null);
  assert.equal(plainClimate({ ...CONFIG, temperature_unit: "K" }).temperature_unit, "°C");
});

test("the status of a value against its range", () => {
  assert.equal(tileStatus("temperature", 12.8, 10, 15), "in_range");
  assert.equal(tileStatus("temperature", 10, 10, 15), "in_range");
  assert.equal(tileStatus("temperature", 15, 10, 15), "in_range");
  assert.equal(tileStatus("temperature", 15.1, 10, 15), "too_warm");
  assert.equal(tileStatus("temperature", 9.9, 10, 15), "too_cold");
  assert.equal(tileStatus("humidity", 81, 50, 80), "too_humid");
  assert.equal(tileStatus("humidity", 49, 50, 80), "too_dry");
  assert.equal(tileStatus("humidity", null, 50, 80), "no_data");
  assert.equal(tileStatus("temperature", Number.NaN, 10, 15), "no_data");
  for (const status of Object.values(STATUS_OF_REASON)) assert.ok(STATUSES.includes(status));
});

test("live values: status, unit conversion and the problem entity", () => {
  const live = liveClimate(hass(), CONFIG);
  assert.equal(live.tiles.temperature.value, 12.8);
  assert.equal(live.tiles.temperature.status, "in_range");
  assert.equal(live.tiles.humidity.status, "in_range");
  assert.equal(live.problem.on, false);
  assert.equal(live.warningOn, true);

  const unavailable = liveClimate(
    hass({ "sensor.t": { state: "unavailable", attributes: {} } }),
    CONFIG,
  );
  assert.equal(unavailable.tiles.temperature.value, null);
  assert.equal(unavailable.tiles.temperature.status, "no_data");

  const warm = liveClimate(hass({ ...problem("temperature_high") }), CONFIG);
  assert.equal(warm.problem.on, true);
  assert.equal(warm.problem.reason, "temperature_high");
  assert.equal(warm.problem.sinceMs, Date.parse("2026-12-08T14:20:00Z"));
  assert.equal(warm.problem.temperature, 16.9);

  // A sensor in °F against a range in °C, and the other way round.
  const fahrenheit = liveClimate(
    hass({ "sensor.t": { state: "55.4", attributes: { unit_of_measurement: "°F" } } }),
    CONFIG,
  );
  assert.ok(Math.abs(fahrenheit.tiles.temperature.value - 13) < 1e-9);
  const imperial = plainClimate({
    ...CONFIG,
    temperature_min: 50,
    temperature_max: 59,
    temperature_unit: "°F",
  });
  const converted = liveClimate(hass(problem("temperature_high")), imperial);
  assert.ok(Math.abs(converted.problem.temperature - 62.42) < 1e-9);
  assert.equal(converted.tiles.temperature.unit, "°F");
  assert.equal(liveClimate(hass(), { configured: false }), null);
});

test("the warning switch falls back to the problem entity's attribute", () => {
  const states = hass();
  delete states.states["switch.w"];
  states.states["binary_sensor.p"] = { state: "off", attributes: { warning: false } };
  assert.equal(liveClimate(states, CONFIG).warningOn, false);
  assert.equal(liveClimate(hass({ "switch.w": { state: "off" } }), CONFIG).warningOn, false);
});

test("the alert style follows the problem entity, and missing data", () => {
  const live = (extra) => liveClimate(hass(extra), CONFIG);
  const warm = live({ ...problem("temperature_high") });
  assert.equal(tileAlert(warm.tiles.temperature, warm.problem), true);
  assert.equal(tileAlert(warm.tiles.humidity, warm.problem), false);
  const dry = live({ ...problem("humidity_low"), "sensor.h": { state: "40", attributes: {} } });
  assert.equal(tileAlert(dry.tiles.humidity, dry.problem), true);
  assert.equal(tileAlert(dry.tiles.temperature, dry.problem), false);
  const gone = live({
    ...problem("no_data"),
    "sensor.t": { state: "unavailable", attributes: {} },
  });
  assert.equal(tileAlert(gone.tiles.temperature, gone.problem), true);
  assert.equal(tileAlert(gone.tiles.humidity, gone.problem), false);
  // Off: no alert, even for a value outside the range (warning off).
  const off = live({ "sensor.t": { state: "17", attributes: {} } });
  assert.equal(off.tiles.temperature.status, "too_warm");
  assert.equal(tileAlert(off.tiles.temperature, off.problem), false);
});

test("the hysteresis: 0.5 K and 2 points", () => {
  assert.equal(endLimit("temperature_high", CONFIG), 14.5);
  assert.equal(endLimit("temperature_low", CONFIG), 10.5);
  assert.equal(endLimit("humidity_high", CONFIG), 78);
  assert.equal(endLimit("humidity_low", CONFIG), 52);
  assert.equal(endLimit("no_data", CONFIG), null);
  const imperial = { ...CONFIG, temperature_max: 59, temperature_unit: "°F" };
  assert.ok(Math.abs(endLimit("temperature_high", imperial) - 58.1) < 1e-9);
  assert.ok(Math.abs(convertTemperature(100, "°C", "°F") - 212) < 1e-9);
  assert.equal(convertTemperature(5, "°C", "°C"), 5);
});

test("numbers are formatted with the user's locale", () => {
  assert.equal(formatValue("temperature", 12.8, "°C", "en"), `12.8${NBSP}°C`);
  assert.equal(formatValue("temperature", 12.8, "°C", "de"), `12,8${NBSP}°C`);
  assert.equal(formatValue("humidity", 63.6, "%", "de"), `64${NBSP}%`);
  assert.equal(formatRange(10, 15, "°C", "de"), `10–15${NBSP}°C`);
  assert.equal(formatRange(10.5, 15, "°C", "de"), `10,5–15${NBSP}°C`);
});

test("moments: today, yesterday and older, in the given time zone", () => {
  assert.equal(whenText(en, Date.parse("2026-12-08T14:20:00Z"), NOW, "UTC"), "14:20");
  assert.equal(whenText(en, Date.parse("2026-12-07T15:00:00Z"), NOW, "UTC"), "yesterday 15:00");
  assert.equal(whenText(de, Date.parse("2026-12-07T15:00:00Z"), NOW, "UTC"), "gestern 15:00");
  assert.equal(whenText(en, Date.parse("2026-12-01T15:00:00Z"), NOW, "UTC"), "1 Dec, 15:00");
  // 23:30 UTC is already the next day in Berlin.
  const late = Date.parse("2026-12-07T23:30:00Z");
  assert.equal(whenText(en, late, NOW, "Europe/Berlin"), "00:30");
});

// ---------------------------------------------------------------------------
// Banner and texts

test("the banner of the Stock view", () => {
  const live = liveClimate(hass(problem("temperature_high")), CONFIG);
  const parts = bannerParts(live, CONFIG);
  assert.deepEqual(
    { reason: parts.reason, kind: parts.kind, value: parts.value },
    { reason: "temperature_high", kind: "temperature", value: 16.9 },
  );
  assert.equal(
    bannerText(en, parts, CONTEXT),
    `Cellar climate: too warm since 14:20 (16.9${NBSP}°C)`,
  );
  assert.equal(
    bannerText(de, parts, CONTEXT),
    `Kellerklima: zu warm seit 14:20 (16,9${NBSP}°C)`,
  );
  const humid = bannerParts(liveClimate(hass(problem("humidity_high")), CONFIG), CONFIG);
  assert.equal(
    bannerText(en, humid, CONTEXT),
    `Cellar climate: too humid since 14:20 (58${NBSP}%)`,
  );
  const gone = bannerParts(liveClimate(hass(problem("no_data")), CONFIG), CONFIG);
  assert.equal(bannerText(en, gone, CONTEXT), "Cellar climate: no data since 14:20");
  assert.equal(
    bannerText(de, gone, { ...CONTEXT, nowMs: NOW + 24 * HOUR_MS }),
    "Kellerklima: keine Daten seit gestern 14:20",
  );
});

test("no banner while the problem is off", () => {
  assert.equal(bannerParts(liveClimate(hass(), CONFIG), CONFIG), null);
  assert.equal(bannerParts(null, CONFIG), null);
  // Warning off: the problem entity stays off.
  const off = hass({ "switch.w": { state: "off" } });
  assert.equal(bannerParts(liveClimate(off, CONFIG), CONFIG), null);
});

test("the line and the hint under the tiles", () => {
  const live = liveClimate(hass(problem("temperature_high")), CONFIG);
  const texts = sinceTexts(en, live.problem, CONFIG, CONTEXT);
  assert.equal(texts.line, "Out of range since 14:20 (too warm).");
  assert.equal(texts.hint, `The warning ends when the temperature is below 14.5${NBSP}°C again.`);
  const gone = liveClimate(hass(problem("no_data")), CONFIG);
  const goneTexts = sinceTexts(de, gone.problem, CONFIG, CONTEXT);
  assert.equal(goneTexts.line, "Keine Daten seit 14:20.");
  assert.match(goneTexts.hint, /Sensor/);
});

test("a tile without data shows the last value and when", () => {
  const states = hass({
    ...problem("no_data", { temperature: 12.6 }),
    "sensor.t": { state: "unavailable", attributes: {} },
  });
  const live = liveClimate(states, CONFIG);
  assert.equal(
    tileDetail(en, live.tiles.temperature, live, CONFIG, CONTEXT),
    `last 12.6${NBSP}°C at 14:20`,
  );
  assert.equal(
    tileDetail(de, live.tiles.humidity, live, CONFIG, CONTEXT),
    `Ziel 50–80${NBSP}%`,
  );
  const fresh = liveClimate(hass(), CONFIG);
  assert.equal(
    tileDetail(en, fresh.tiles.temperature, fresh, CONFIG, CONTEXT),
    `Target 10–15${NBSP}°C`,
  );
  // No last value known: the target instead.
  const unknown = liveClimate(
    hass({ "sensor.t": { state: "unknown", attributes: {} } }),
    CONFIG,
  );
  assert.equal(
    tileDetail(en, unknown.tiles.temperature, unknown, CONFIG, CONTEXT),
    `Target 10–15${NBSP}°C`,
  );
});

test("the status words exist in both languages", () => {
  const words = {
    en: ["In range", "Too warm", "Too cold", "Too humid", "Too dry", "No data"],
    de: ["Im Bereich", "Zu warm", "Zu kalt", "Zu feucht", "Zu trocken", "Keine Daten"],
  };
  for (const lang of ["en", "de"]) {
    assert.deepEqual(
      STATUSES.map((status) => STRINGS[lang][`climate_status_${status}`]),
      words[lang],
    );
  }
});

test("every climate text of English exists in German", () => {
  const keys = Object.keys(STRINGS.en).filter((key) => key.startsWith("climate_"));
  assert.ok(keys.length > 30);
  for (const key of keys) assert.ok(STRINGS.de[key], key);
});

test("the live key changes only with what the climate shows", () => {
  const first = climateKey(hass(), CONFIG);
  const other = hass({ "sensor.unrelated": { state: "1" } });
  other.states["sensor.t"] = {
    state: "12.8",
    attributes: { unit_of_measurement: "°C", friendly_name: "changed" },
    last_updated: "later",
  };
  assert.equal(climateKey(other, CONFIG), first);
  assert.notEqual(climateKey(hass({ "sensor.t": { state: "13.1", attributes: {} } }), CONFIG), first);
  assert.notEqual(climateKey(hass(problem("temperature_high")), CONFIG), first);
  assert.equal(climateKey(hass(), { configured: false }), "");
});

test("the period is remembered per device", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  assert.equal(readRange(storage), "24h");
  writeRange(storage, "7d");
  assert.equal(values.get(RANGE_STORAGE_KEY), "7d");
  assert.equal(readRange(storage), "7d");
  values.set(RANGE_STORAGE_KEY, "30d");
  assert.equal(readRange(storage), "24h");
  const blocked = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
  };
  assert.equal(readRange(blocked), "24h");
  writeRange(blocked, "7d");
  assert.equal(readRange(undefined), "24h");
});

// ---------------------------------------------------------------------------
// History

const at = (hour, minute = 0, day = 8) => Date.UTC(2026, 11, day, hour, minute);
const point = (t, v) => ({ t, v });

test("history of the recorder becomes points, gaps for text states", () => {
  const result = {
    "sensor.t": [
      { lu: 1000.5, s: "12.5" },
      { lu: 2000, s: "unavailable" },
      { lu: 3000, s: "unknown" },
      { lu: 4000, s: "13" },
      { lu: "x", s: "1" },
      { lu: 3500, s: "" },
    ],
  };
  assert.deepEqual(parseHistory(result, "sensor.t"), [
    point(1_000_500, 12.5),
    point(2_000_000, null),
    point(3_000_000, null),
    point(3_500_000, null),
    point(4_000_000, 13),
  ]);
  assert.deepEqual(parseHistory(result, "sensor.other"), []);
  assert.deepEqual(parseHistory(null, "sensor.t"), []);
  assert.deepEqual(parseHistory({ "sensor.t": [{ lu: 10, s: "50" }] }, "sensor.t", (v) => v / 2), [
    point(10_000, 25),
  ]);
});

test("hourly buckets: minimum and maximum, a value holds until the next point", () => {
  const points = [
    point(at(10, 20), 12),
    point(at(10, 40), 13),
    // nothing in hour 11: 13 still holds
    point(at(12, 10), 14),
    point(at(12, 30), null),
    // hour 13 is a gap
    point(at(14, 5), 11),
  ];
  assert.deepEqual(hourlyBuckets(points, at(14, 30)), [
    { t: at(10), min: 12, max: 13 },
    { t: at(11), min: 13, max: 13 },
    { t: at(12), min: 13, max: 14 },
    { t: at(14), min: 11, max: 11 },
  ]);
  assert.deepEqual(hourlyBuckets([], at(14)), []);
});

test("minimum and maximum of a series ignore gaps", () => {
  assert.deepEqual(minMax([12, null, 14.2, 11]), { min: 11, max: 14.2 });
  assert.equal(minMax([null]), null);
  assert.equal(minMax([]), null);
});

test("many points are thinned, keeping the extremes and the gaps", () => {
  const points = Array.from({ length: 2000 }, (_, i) => point(i * 60_000, 12 + Math.sin(i / 50)));
  points[1000] = point(1000 * 60_000, null);
  points[500] = point(500 * 60_000, 30);
  const thinned = thin(points, 200);
  assert.ok(thinned.length <= 420);
  assert.ok(thinned.some((p) => p.v === 30));
  assert.ok(thinned.some((p) => p.v === null));
  assert.equal(thinned[0], points[0]);
  assert.equal(thinned.at(-1), points.at(-1));
  assert.equal(thin(points.slice(0, 10), 200).length, 10);
});

test("24 hours: the value in effect at the start counts, the end is now", () => {
  const points = [
    point(at(10, 0, 7), 11), // before the period
    point(at(18, 0, 7), 12), // inside: 15:00 yesterday to 15:00 today
    point(at(6, 0), 14),
  ];
  const analysis = analyzeSeries(points, "24h", NOW);
  assert.equal(analysis.startMs, at(15, 0, 7));
  assert.deepEqual(analysis.extremes, { min: 11, max: 14 });
  assert.equal(analysis.points[0].t, at(15, 0, 7));
  assert.equal(analysis.points[0].v, 11);
  assert.deepEqual(analysis.points.at(-1), point(NOW, 14));
  assert.equal(analysis.from, at(15, 0, 7));
  assert.equal(analysis.truncated, false);
});

test("history that starts later than asked says from when", () => {
  const points = [point(at(3, 0), 12), point(at(9, 0), 13)];
  const analysis = analyzeSeries(points, "24h", NOW);
  assert.equal(analysis.from, at(3, 0));
  assert.equal(analysis.truncated, true);
  // One minute late is the clock of the browser, not missing history.
  const nearly = analyzeSeries([point(at(15, 1, 7), 12)], "24h", NOW);
  assert.equal(nearly.truncated, false);
  // Three days of a week.
  const week = analyzeSeries([point(at(15, 0, 5), 12)], "7d", NOW);
  assert.equal(week.from, at(15, 0, 5));
  assert.equal(week.truncated, true);
});

test("7 days are reduced to hourly buckets and their extremes", () => {
  const points = [];
  for (let t = NOW - 7 * 24 * HOUR_MS; t <= NOW; t += 600_000) {
    points.push(point(t, 12 + Math.sin(t / 1e7)));
  }
  points.push(point(NOW - 10 * HOUR_MS, 19));
  points.sort((a, b) => a.t - b.t);
  const analysis = analyzeSeries(points, "7d", NOW);
  assert.ok(analysis.buckets.length >= 167 && analysis.buckets.length <= 169);
  assert.equal(analysis.points.length, 0);
  assert.equal(analysis.extremes.max, 19);
  assert.ok(analysis.extremes.min < 11.1);
});

test("no numbers, no series", () => {
  assert.equal(analyzeSeries([], "24h", NOW).extremes, null);
  assert.equal(analyzeSeries([point(at(1), null)], "24h", NOW).extremes, null);
  assert.equal(buildChart(analyzeSeries([], "24h", NOW), { min: 10, max: 15 }, ctx()), null);
});

// ---------------------------------------------------------------------------
// Chart geometry

const ctx = () => ({ timeZone: "UTC", lang: "en" });

test("the y axis always contains the target band, with a margin", () => {
  const calm = yScale({ min: 10, max: 15 }, { min: 12, max: 13 });
  assert.ok(calm.min < 10 && calm.max > 15);
  const warm = yScale({ min: 10, max: 15 }, { min: 12, max: 17 });
  assert.ok(warm.max > 17 && warm.min < 10);
  const cold = yScale({ min: 10, max: 15 }, { min: 6, max: 12 });
  assert.ok(cold.min < 6 && cold.max > 15);
  const none = yScale({ min: 10, max: 15 }, null);
  assert.ok(none.min < 10 && none.max > 15);
});

test("a 24 hour line with the band and labels at multiples of six hours", () => {
  const points = [point(at(15, 0, 7), 12), point(at(3, 0), 13), point(at(12, 0), 16)];
  const analysis = analyzeSeries(points, "24h", NOW);
  const chart = buildChart(analysis, { min: 10, max: 15 }, ctx());
  assert.equal(chart.area, null);
  assert.match(chart.line, /^M[\d.,L-]+$/);
  // Steps: every reading after the first adds a horizontal and a vertical leg.
  assert.equal(chart.line.split("L").length, 2 * analysis.points.length - 1);
  assert.deepEqual(
    chart.xLabels.map((label) => label.text),
    ["18:00", "00:00", "06:00", "12:00"],
  );
  assert.equal(chart.yLabels.length, 2);
  assert.deepEqual(
    chart.yLabels.map((label) => label.text),
    ["10°", "15°"],
  );
  // The band lies inside the plot and above 10 °C lies higher up.
  assert.ok(chart.band.y > CHART.top && chart.band.y + chart.band.height < CHART.height - CHART.bottom);
  assert.ok(chart.yLabels[1].y < chart.yLabels[0].y);
  for (const label of chart.xLabels) assert.ok(label.x > CHART.left && label.x < CHART.width);
  // 16 degrees is above the band's upper edge.
  const top = Math.min(...chart.line.match(/,([\d.]+)/g).map((m) => Number(m.slice(1))));
  assert.ok(top < chart.band.y);
});

test("a gap splits the line, a single point stays visible", () => {
  const points = [
    point(at(16, 0, 7), 12),
    point(at(18, 0, 7), 13),
    point(at(19, 0, 7), null),
    point(at(21, 0, 7), 12),
    point(at(21, 10, 7), null),
    point(at(23, 0, 7), 12.5),
    point(at(23, 30, 7), 12.6),
  ];
  const chart = buildChart(analyzeSeries(points, "24h", NOW), { min: 10, max: 15 }, ctx());
  const pieces = chart.line.split("M").filter(Boolean);
  assert.equal(pieces.length, 3);
  assert.ok(pieces.some((piece) => piece.includes("h0.1")));
});

test("7 days: one area with a piece per stretch, a label per day", () => {
  const points = [];
  for (let t = NOW - 7 * 24 * HOUR_MS; t <= NOW; t += 1_800_000) points.push(point(t, 12 + Math.sin(t / 3e6)));
  // Six hours without data.
  const cut = points.filter((p) => p.t < NOW - 50 * HOUR_MS || p.t > NOW - 44 * HOUR_MS);
  cut.splice(
    cut.findIndex((p) => p.t > NOW - 50 * HOUR_MS),
    0,
    point(NOW - 50 * HOUR_MS + 1, null),
  );
  const chart = buildChart(analyzeSeries(cut, "7d", NOW), { min: 10, max: 15 }, ctx());
  assert.equal(chart.line, null);
  assert.equal(chart.area.split("M").filter(Boolean).length, 2);
  assert.ok(chart.area.endsWith("Z"));
  // 15:00 on the 1st to 15:00 on the 8th: the first slice (9 hours) has no room for its name.
  assert.deepEqual(
    chart.xLabels.map((label) => label.text),
    ["Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue"],
  );
  const german = buildChart(analyzeSeries(cut, "7d", NOW), { min: 10, max: 15 }, {
    timeZone: "UTC",
    lang: "de",
  });
  assert.equal(german.xLabels[0].text.startsWith("Mi"), true);
});

test("the chart scales to where the history starts", () => {
  const points = [point(at(9, 0), 12), point(at(12, 0), 13)];
  const analysis = analyzeSeries(points, "24h", NOW);
  const chart = buildChart(analysis, { min: 10, max: 15 }, ctx());
  const firstX = Number(chart.line.slice(1).split(",")[0]);
  assert.equal(firstX, CHART.left);
});

test("fahrenheit labels use the range's unit", () => {
  const analysis = analyzeSeries([point(at(10), 55)], "24h", NOW);
  const chart = buildChart(analysis, { min: 50, max: 59.5 }, ctx());
  assert.deepEqual(
    chart.yLabels.map((label) => label.text),
    ["50°", "59.5°"],
  );
});

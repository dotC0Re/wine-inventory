// Runs the panel against the in-memory server. Settings can be preset in the
// address, e.g. ?theme=dark&lang=en&bundle (bundle: the built file).

import { MockConnection, MockServer } from "./mock-server.js";
import { manyWines, sampleHistory, sampleWines } from "./sample-wines.js";

const params = new URLSearchParams(location.search);
await import(
  params.has("bundle")
    ? /* @vite-ignore */ "/built/wine-inventory-panel.js"
    : "../src/wine-inventory-panel.js"
);

const year = new Date().getFullYear();
// Home Assistant's time zone; ?tz=America/New_York tries another one.
const timeZone = params.get("tz") ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
const server = new MockServer({ wines: sampleWines(year), year, timeZone });
server.seedHistory(sampleHistory(server.wines));
// A reservation of a wine that is due soon (B.8.9).
server.seedReservation("Château Exemple", 2, "for Christmas");
// Tags and open bottles (B.8.12), for trying the panel by hand.
server.seedTags("Château Exemple", ["for guests", "gift"]);
server.seedTags("Beispielberg Riesling trocken", ["for guests", "barbecue"]);
server.seedOpened("Château Exemple", { days: 5, note: "Dinner with friends" });
server.seedOpened("Beispielberg Riesling trocken", { days: 2 });
const user = { id: "dev", is_admin: true, readOnly: false };
const connection = new MockConnection(server, user);

const settings = {
  language: params.get("lang") ?? "en",
  darkMode: params.get("theme") === "dark",
};

const panel = document.createElement("wine-inventory-panel");
const narrowQuery = matchMedia("(max-width: 870px)");

const states = {
  "ai_task.local_ai": { attributes: { friendly_name: "Local AI" } },
  "ai_task.cloud_ai": { attributes: { friendly_name: "Cloud AI" } },
};

// The cellar climate (B.8.13): fake sensors, problem entity and warning switch.
const CLIMATE = server.climate;
const sinceFor = () => new Date(Date.now() - 100 * 60_000).toISOString();
const CLIMATE_SCENARIOS = {
  ok: { temperature: "12.8", humidity: "64" },
  warm: { temperature: "16.9", humidity: "58", reason: "temperature_high" },
  "cold-dry": { temperature: "8.4", humidity: "41", reason: "temperature_low" },
  "no-data": { temperature: "unavailable", humidity: "63", reason: "no_data" },
  "warning-off": { temperature: "16.9", humidity: "58", warningOff: true },
  "no-history": { temperature: "12.8", humidity: "64", noHistory: true },
  none: null,
};

function setClimate(name) {
  const scenario = CLIMATE_SCENARIOS[name];
  for (const id of [
    CLIMATE.temperature_entity,
    CLIMATE.humidity_entity,
    CLIMATE.problem_entity,
    CLIMATE.warning_entity,
  ]) {
    delete states[id];
  }
  CLIMATE.configured = scenario !== null;
  server.climateTrend = scenario?.reason === "temperature_high" ? "warm" : "calm";
  server.climateHistoryDays = scenario?.noHistory ? null : 10;
  if (scenario) {
    states[CLIMATE.temperature_entity] = {
      state: scenario.temperature,
      attributes: { unit_of_measurement: "°C", device_class: "temperature" },
      last_changed: new Date(Date.now() - 100 * 60_000).toISOString(),
    };
    states[CLIMATE.humidity_entity] = {
      state: scenario.humidity,
      attributes: { unit_of_measurement: "%", device_class: "humidity" },
    };
    const warningOn = !scenario.warningOff;
    states[CLIMATE.warning_entity] = { state: warningOn ? "on" : "off", attributes: {} };
    states[CLIMATE.problem_entity] = {
      state: scenario.reason ? "on" : "off",
      attributes: scenario.reason
        ? {
            reason: scenario.reason,
            since: sinceFor(),
            temperature: scenario.reason === "no_data" ? 12.6 : Number(scenario.temperature),
            humidity: Number(scenario.humidity),
            warning: true,
          }
        : { temperature: 12.8, humidity: 64, warning: warningOn },
    };
  }
  // The panel reads the configuration on load and when the tab returns.
  panel._store?.loadClimate();
  update();
}

// What the integration does with the switch: the problem entity follows it.
server.onClimateWarning = (on) => {
  states[CLIMATE.warning_entity] = { state: on ? "on" : "off", attributes: {} };
  const problem = states[CLIMATE.problem_entity];
  if (problem) {
    const reason = problem.attributes.reason;
    problem.state = on && reason ? "on" : "off";
    problem.attributes = { ...problem.attributes, warning: on };
  }
  update();
};

function makeHass() {
  return {
    states,
    language: settings.language,
    themes: { darkMode: settings.darkMode },
    user,
    dockedSidebar: "docked",
    config: { time_zone: timeZone },
    connected: connection.connected,
    connection,
  };
}

function update() {
  document.documentElement.dataset.theme = settings.darkMode ? "dark" : "light";
  panel.hass = makeHass();
  panel.narrow = narrowQuery.matches;
}

connection.addEventListener("ready", update);
connection.addEventListener("disconnected", update);
narrowQuery.addEventListener("change", update);
update();
document.getElementById("panel").append(panel);

panel.addEventListener("hass-toggle-menu", () => console.log("harness: toggle sidebar"));

const control = (id) => document.getElementById(id);
control("climate").value = params.get("climate") ?? "ok";
control("climate").addEventListener("change", (event) => setClimate(event.target.value));
setClimate(control("climate").value);
control("dark").checked = settings.darkMode;
control("dark").addEventListener("change", (event) => {
  settings.darkMode = event.target.checked;
  update();
});
control("language").value = settings.language;
control("language").addEventListener("change", (event) => {
  settings.language = event.target.value;
  update();
});
control("admin").addEventListener("change", (event) => {
  user.is_admin = event.target.checked;
  update();
});
control("readonly").addEventListener("change", (event) => {
  user.readOnly = event.target.checked;
});
// Who books a withdrawal (B.8.9).
control("person").addEventListener("change", (event) => {
  user.id = event.target.value;
  update();
});
control("offline").addEventListener("change", (event) => {
  if (event.target.checked) connection.disconnect();
  else connection.reconnect();
});
control("other-quantity").addEventListener("click", () => {
  server.otherDevice((wine) => (wine.quantity += 1));
});
control("other-note").addEventListener("click", () => {
  server.otherDevice((wine) => (wine.region = `Changed ${new Date().toLocaleTimeString()}`));
});
control("fail").addEventListener("change", (event) => {
  server.failNext = event.target.value || null;
  event.target.value = "";
});
const AI_SETUPS = {
  both: ["ai_task.local_ai", "ai_task.cloud_ai", true, true],
  primary: ["ai_task.local_ai", null, true, false],
  "no-photo": ["ai_task.local_ai", "ai_task.cloud_ai", false, true],
  "fallback-no-photo": ["ai_task.local_ai", "ai_task.cloud_ai", true, false],
  none: [null, null, false, false],
};
control("ai").addEventListener("change", (event) => {
  const [primary, fallback, photoPrimary, photoFallback] = AI_SETUPS[event.target.value];
  server.ai = {
    ai_entity: primary,
    ai_fallback_entity: fallback,
    photo: { primary: photoPrimary, fallback: photoFallback },
  };
  // The panel reads the settings again on the next visibility change or
  // reconnect; this does it at once.
  panel._store.loadSettings();
});
for (const attempt of ["primary", "fallback"]) {
  control(`${attempt}-down`).addEventListener("change", (event) => {
    if (event.target.checked) server.aiDown.add(attempt);
    else server.aiDown.delete(attempt);
  });
}
control("dataset").addEventListener("change", (event) => {
  const sets = {
    sample: () => sampleWines(year),
    empty: () => [],
    large: () => manyWines(1000, year),
    "big-history": () => sampleWines(year),
  };
  const choice = event.target.value;
  server.reset(sets[choice]());
  if (choice === "sample") {
    server.seedHistory(sampleHistory(server.wines));
    server.seedReservation("Château Exemple", 2, "for Christmas");
  }
  if (choice === "big-history") server.seedHistory(bigHistory(server.wines));
});

/** 20,000 invented entries over ten years, for timing the history view. */
function bigHistory(wines) {
  const now = Date.now();
  const span = 10 * 365 * 86400000;
  const consumption = Array.from({ length: 20000 }, (_, index) => {
    const wine = wines[index % wines.length];
    return {
      id: crypto.randomUUID(),
      wine_id: wine.id,
      at: new Date(now - span + (index * span) / 20000).toISOString(),
      count: 1,
      reason: ["drunk", "drunk", "gifted", "other"][index % 4],
      note: index % 7 === 0 ? `note ${index}` : null,
      value_cents: wine.value_cents,
      rating: index % 3 === 0 ? 1 + (index % 5) : null,
      user_id: index % 5 === 0 ? null : index % 2 ? "dev" : "c0ffee00c0ffee00c0ffee00c0ffee01",
    };
  });
  return { consumption, archive: [] };
}

// For driving the harness from the browser console.
window.harness = { server, connection, user, settings, panel, update };

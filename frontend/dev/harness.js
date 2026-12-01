// Runs the panel against the in-memory server. Settings can be preset in the
// address, e.g. ?theme=dark&lang=en&bundle (bundle: the built file).

import { MockConnection, MockServer } from "./mock-server.js";
import { manyWines, sampleWines } from "./sample-wines.js";

const params = new URLSearchParams(location.search);
await import(
  params.has("bundle")
    ? /* @vite-ignore */ "/built/wine-inventory-panel.js"
    : "../src/wine-inventory-panel.js"
);

const year = new Date().getFullYear();
const server = new MockServer({ wines: sampleWines(year), year });
const user = { id: "dev", is_admin: true, readOnly: false };
const connection = new MockConnection(server, user);

const settings = {
  language: params.get("lang") ?? "de",
  darkMode: params.get("theme") === "dark",
};

const panel = document.createElement("wine-inventory-panel");
const narrowQuery = matchMedia("(max-width: 870px)");

function makeHass() {
  return {
    language: settings.language,
    themes: { darkMode: settings.darkMode },
    user,
    dockedSidebar: "docked",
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
control("offline").addEventListener("change", (event) => {
  if (event.target.checked) connection.disconnect();
  else connection.reconnect();
});
control("other-quantity").addEventListener("click", () => {
  server.otherDevice((wine) => (wine.quantity += 1));
});
control("other-note").addEventListener("click", () => {
  server.otherDevice((wine) => (wine.region = `Geändert ${new Date().toLocaleTimeString()}`));
});
control("fail").addEventListener("change", (event) => {
  server.failNext = event.target.value || null;
  event.target.value = "";
});
control("dataset").addEventListener("change", (event) => {
  const sets = {
    sample: () => sampleWines(year),
    empty: () => [],
    large: () => manyWines(1000, year),
  };
  server.reset(sets[event.target.value]());
});

// For driving the harness from the browser console.
window.harness = { server, connection, user, settings, panel, update };

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/dotC0Re/wine-inventory/main/custom_components/wine_inventory/brand/dark_logo.png">
    <img alt="Wine Inventory" src="https://raw.githubusercontent.com/dotC0Re/wine-inventory/main/custom_components/wine_inventory/brand/logo.png" width="420">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/dotC0Re/wine-inventory/releases"><img alt="Release" src="https://img.shields.io/github/v/release/dotC0Re/wine-inventory"></a>
  <img alt="Home Assistant 2026.10 or newer" src="https://img.shields.io/badge/Home%20Assistant-2026.10%2B-41BDF5">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/github/license/dotC0Re/wine-inventory"></a>
</p>

# Wine Inventory for Home Assistant

Your wine cellar in Home Assistant: what is in stock, where it lies and when
it should be drunk. A panel for the phone and the desktop, local and private,
with optional AI help through Home Assistant's own AI Task.

## What it does

**Keep track of the stock.** One entry per wine, vintage and bottle size, with
its place, tags and reservations. +/− books a bottle in one tap and can be
undone; every bottle out is logged as drunk, gifted or other, every bottle in
with where it came from. A stocktake goes through one place at a time and puts
the stock right.

**Know when to drink.** Every wine has a drinking window and a status: too
early, ready, drink soon or past its window. Sensors, a calendar and
blueprints remind you on your phone, and a dashboard card shows what is due.

**Pick the right bottle.** *What shall we open?* suggests three wines that are
ready, with the reason why. *What goes with …?* finds wines for a dish. Every
wine comes with a serving hint (temperature, decanting, glass), and opened
bottles show how long they keep.

**Add wines quickly.** By hand, or let the AI read a pasted order confirmation
or a label photo; you check everything in a preview before it is saved.
*Complete with AI* suggests region, grape and drinking window. *Scan a bottle*
finds the wine in your hand in the stock.

**Look back.** A history of every bottle in and out, statistics of the stock
and a review of what was drunk, bought and given, with ratings, prices and who
took what.

**Watch the cellar.** With a temperature sensor (and optionally a humidity
sensor) the panel shows the cellar climate and warns when it leaves its range.

The panel is in English and German and follows each user's language, the Home
Assistant theme and dark mode.

## Local and private

The stock lives in Home Assistant's own storage and in its backups; there is no
account and no cloud service. Without an AI Task entity nothing leaves Home
Assistant. With one, data is sent only when you press an AI button, and only
what that function needs; notes, places, values and tags of your stock are
never sent. Details are in
[Privacy](docs/privacy.md).

## Installation

Requires Home Assistant 2026.10 or newer.

1. Open the repository in the Marketplace:

   [![Open in the Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=dotC0Re&repository=wine-inventory&category=integration)

   Or Settings → Marketplace → *Add from link* →
   `https://github.com/dotC0Re/wine-inventory`.
2. Install *Wine Inventory*. On Home Assistant 2026.11 the setup dialog opens
   right away; otherwise restart Home Assistant and add the integration under
   Settings → Devices & services.
3. Open *Wine cellar* (*Weinkeller*) in the sidebar and add your first wine
   with +.
4. Optional: set up the AI and the cellar climate (below), add the dashboard
   card and import the blueprints you want.

If your `/config` folder is managed with Git, exclude
`custom_components/wine_inventory` there.

## Setting up the AI (optional)

1. Set up an AI Task entity in Home Assistant, for example with the Ollama
   integration and a vision model such as `gemma4:26b-a4b-it-qat` (switch
   *think* off in its AI Task settings), or with a cloud service.
2. Settings → Devices & services → *Wine Inventory* → *Configure*: choose the
   AI Task entity and, optionally, a fallback entity for when the first one is
   unavailable. The fallback is never used without asking you first.

The AI functions then appear in the panel's ✦ menu and in the editor. The
integration talks to no AI provider itself and needs no API key.

## Cellar climate (optional)

Settings → Devices & services → *Wine Inventory* → *Configure* → *Cellar
climate*: choose a temperature sensor and, optionally, a humidity sensor. The
default range is 10–15 °C and 50–80 %. See the
[User guide](docs/user-guide.md#cellar-climate) for the options.

## Automations and dashboards

| What | Entity, card or action |
|:--|:--|
| Dashboard card | `custom:wine-inventory-card`, in the card picker |
| Stock sensors | `sensor.wine_inventory_bottles`, `_priority`, `_consumed_this_year` |
| Drinking sensors | `sensor.wine_inventory_ready`, `_due_soon`, `_past_window` |
| Opened bottles | `sensor.wine_inventory_open_bottles`, `_open_overdue` |
| Drinking windows | `calendar.wine_inventory_drinking_windows` |
| Cellar climate | `binary_sensor.wine_inventory_climate_problem`, `switch.wine_inventory_climate_warning` |
| Actions | `wine_inventory.adjust`, `.list`, `.open`, `.finish`, `.suggest` |

Blueprints, each imported on its own:

| Blueprint | Notifies your phone | |
|:--|:--|:--|
| Drinking reminder | once a month with the wines to drink soon or past their window | [![Import](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FdotC0Re%2Fwine-inventory%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fwine_inventory%2Fdrinking_reminder.yaml) |
| Drinking window reminder | on the day a drinking window changes | [![Import](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FdotC0Re%2Fwine-inventory%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fwine_inventory%2Fdrinking_window_calendar.yaml) |
| Open bottle reminder | when an open bottle is past its usual time | [![Import](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FdotC0Re%2Fwine-inventory%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fwine_inventory%2Fopen_bottle_reminder.yaml) |
| Cellar climate alert | when the cellar is too warm, too cold, too dry or too humid | [![Import](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FdotC0Re%2Fwine-inventory%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fwine_inventory%2Fclimate_alert.yaml) |

Examples, attributes, all action fields and the WebSocket commands are in
[Automations and dashboards](docs/automation.md).

## Your data

- Everything is part of every Home Assistant backup.
- The ⋮ menu of the panel exports the whole cellar as JSON; administrators can
  restore it there.
- **Make an export before updating.** Until 1.0.0 an update may convert the
  stored data, and going back to an older version is then not possible. The
  formats are listed in the [User guide](docs/user-guide.md#data-backup-and-updates).

All signed-in users except read-only users can view and book; restore is for
administrators.

## Learn more

- [User guide](docs/user-guide.md): every function of the panel in detail.
- [Automations and dashboards](docs/automation.md): card, sensors, calendar,
  blueprints, actions and WebSocket commands.
- [Privacy](docs/privacy.md): what each AI function sends and what a
  diagnostics file holds.

## Reporting a problem

Open an issue with the *Bug report* template at
<https://github.com/dotC0Re/wine-inventory/issues/new/choose> and attach the
diagnostics file:

1. Settings → Devices & services → Wine Inventory.
2. ⋮ → *Download diagnostics*.
3. Drag the file into the issue.

The file holds counts and settings, never wine data ([what exactly](docs/privacy.md#diagnostics)).
Do not post wine data, tokens or addresses. If the integration does not load,
Home Assistant offers no download; then name the repair text in the issue
instead.

## Development

The behaviour is fixed in the [specification](docs/specification.md); what is
released, planned and not planned is in the [roadmap](docs/roadmap.md).

- Python checks in the dev container or any Python 3.14 environment on Linux or
  WSL: `pip install -r requirements_test.txt`, then `ruff check .`,
  `ruff format --check .` and `pytest`. Home Assistant tests do not run on
  Windows.
- Panel: see [frontend/README.md](frontend/README.md). The built bundle in
  `custom_components/wine_inventory/frontend/` is committed; CI rebuilds it and
  fails if it differs from the sources.
- A separate Home Assistant instance for testing: `docker compose up -d`, then
  <http://localhost:8123>. The integration is mounted from
  `custom_components/wine_inventory`; restart the container after changes.

## License

MIT, see [LICENSE](LICENSE). The brand images are in
[docs/brand](docs/brand/README.md).

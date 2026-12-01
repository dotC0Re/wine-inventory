# Wine Inventory for Home Assistant

A small, local wine inventory for a household: what is in stock, how many
bottles, and when they should be drunk. Stage 1 is entry by hand; AI-assisted
entry from a pasted order confirmation or a label photo through Home Assistant's
AI Task follows in stage 2.

> **Status:** 0.1.1, stage 1 of the specification
> ([docs/spezifikation.md](docs/spezifikation.md), in German). Not yet tested on
> a production system; keep an export of your data.

## Features (stage 1)

- Sidebar panel *Weinkeller* / *Wine cellar* in German and English, usable on a
  phone (Companion app) and on the desktop, with the Home Assistant theme and
  dark mode.
- One entry per wine, vintage and bottle size, with a quantity. Search, filters
  (all, priority, ready to drink, wine type, catalogue including empty entries)
  and sorting by name, vintage or priority.
- +/− per bottle, add or remove several bottles, set the actual quantity, and
  undo your own last booking.
- Drinking window with a computed status (too early, ready, drink soon, past
  the window) and an approximate value of the stock.
- Duplicates are shown, never merged automatically.
- JSON export for everyone, restore for administrators. The previous state is
  kept before every restore.
- Sensors `sensor.wine_inventory_bottles` and `sensor.wine_inventory_priority`,
  and the action `wine_inventory.adjust` for automations and scripts.

## Installation

Settings → Marketplace → *Add from link* →
`https://github.com/dotC0Re/wine-inventory`, open *Wine Inventory* and install
it. On Home Assistant 2026.11 the setup dialog opens right away; otherwise
restart Home Assistant and add the integration under Settings → Devices &
services. The sidebar entry *Weinkeller* (or *Wine cellar*) appears after
setup. Requires Home Assistant 2026.10 or newer.

If your `/config` folder is managed with Git, exclude
`custom_components/wine_inventory` there.

## Permissions

All signed-in users except read-only users can view and book. Restore is
limited to administrators. Every command is checked on the server.

## Data and backup

The stock is stored in Home Assistant's own storage
(`.storage/wine_inventory.data`) and is part of every Home Assistant backup.
Removing the integration keeps the data; adding it again offers to take it
over. If the data file is missing or unreadable, the integration does not start
and shows a repair issue instead of creating an empty stock.

Nothing is sent to external services in stage 1.

## Action `wine_inventory.adjust`

```yaml
action: wine_inventory.adjust
data:
  name: Example Red
  vintage: 2020
  delta: -1
```

Use `wine_id` instead of `name` and `vintage` when the name is not unique.

## Development

- Python checks: open the dev container, or use any Python 3.14 environment on
  Linux or WSL, then `pip install -r requirements_test.txt`, `ruff check .`,
  `ruff format --check .`, `pytest`. Home Assistant tests do not run on Windows.
- Panel: see [frontend/README.md](frontend/README.md). The built bundle in
  `custom_components/wine_inventory/frontend/` is committed; CI rebuilds it and
  fails if it differs from the sources.
- Separate Home Assistant instance: `docker compose up -d`, then
  <http://localhost:8123>. The integration is mounted from
  `custom_components/wine_inventory`; restart the container after changes.

## License

MIT, see [LICENSE](LICENSE).

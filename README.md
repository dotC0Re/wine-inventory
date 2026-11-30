# Wine Inventory for Home Assistant

A small, local wine inventory for a household: what is in stock, how many
bottles, and when they should be drunk. Entry by hand, or with AI from a pasted
order confirmation or a label photo through Home Assistant's AI Task (local
Ollama or a cloud provider of your choice).

> **Status:** early development. Nothing usable yet. The current scope is
> described (in German) in [docs/spezifikation.md](docs/spezifikation.md).

## Planned scope

- Stage 1: sidebar panel, list with search and filters, add/edit wines,
  +/− per bottle, drinking window with status, approximate value, undo,
  JSON export and restore, two sensors and an `adjust` action.
- Stage 2: AI-assisted entry from pasted text or a label photo, with an
  editable preview before anything is saved.

Data stays in Home Assistant (`.storage`, part of every HA backup). Photos are
never stored. Cloud AI is only used after an explicit confirmation.

## Installation

Not yet released. Once it is: Settings → Marketplace → *Add from link* →
`https://github.com/dotC0Re/wine-inventory`.

## Development

- Tests and lint: open the dev container, or use any Python 3.14 environment
  (Linux or WSL), then `pip install -r requirements_test.txt`,
  `ruff check .`, `pytest`.
- Separate Home Assistant instance: `docker compose up -d`, then
  <http://localhost:8123>. The integration is mounted from
  `custom_components/wine_inventory`; restart the container after changes.

## License

MIT, see [LICENSE](LICENSE).

# Panel sources

The sidebar panel `wine-inventory-panel` (Lit, plain JavaScript). It talks to the
integration as fixed in `docs/specification.md`, B.8 and B.8.1.

The dashboard card `wine-inventory-card` (B.8.4) lives in `src/card/` and is a
second bundle with its own build config, `vite.card.config.js`.

```sh
npm ci
npm test        # rules, formats, translations and the connection handling
npm run build   # writes ../custom_components/wine_inventory/frontend/
npm run dev     # harness: http://127.0.0.1:5173/dev/index.html
```

The built bundle is committed, because installing through the Marketplace builds
nothing. Rebuild and commit it with every change to `src/`; CI rebuilds it and
fails if it differs. Versions in `package.json` are pinned for the same reason.

## Dev harness

`dev/` runs the panel against an in-memory server that implements the WebSocket
commands and rejects unknown keys. The bar at the top switches theme, language,
user rights, the connection and the data, makes changes "from another device" and
lets the next command fail with a chosen error code. Add `?bundle` to the address
to load the built file instead of the sources, and `?theme=dark` or `?lang=en` to
preset those. The sample data comes with an invented consumption history of about two
years; `?view=history`, `?view=stats` and `?view=review` open those views (with
`&period=12m`, `&period=2025` or `&period=all` for history and review), `?tz=America/New_York` sets another time
zone for Home Assistant, and the data choice "20,000 history entries" fills the log.
For 0.8.0 (B.8.9) the sample reserves two bottles of *Château Exemple* "for Christmas",
the newer entries name two invented people (and one removed user), and "signed in as"
switches who books a withdrawal. All sample wines are invented. Nothing in `dev/` ends up in the
bundle.

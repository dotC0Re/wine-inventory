# Rules for this repository

* Public repository `dotC0Re/wine-inventory`: Home Assistant integration
  `wine_inventory`, installable through the Marketplace. Never commit personal
  data, wine stocks, purchase texts, tokens or internal addresses.
* `docs/specification.md` is authoritative (specification 0.03, decisions
  in B.11). `docs/roadmap.md` holds what is released, proposed and not
  planned. Build only the scope of the current stage; record deviations
  there with a reason.
* Develop and test only here and in the separate development instance
  (`compose.yaml`), never on the production Home Assistant.
* Language: code, identifiers, commit messages, README, specification and all
  other docs in English; UI in English with German localization
  (`translations/`, `frontend/src/i18n.js`).
* Files UTF-8 without BOM, LF; Python with four spaces, YAML/JSON with two.
* No Python dependencies besides Home Assistant; frontend with Lit only, the
  built bundle lives in the repository.
* Before every commit: `ruff check .`, `ruff format --check .`, `pytest`
  (Linux, WSL or devcontainer; HA tests do not run under Windows).
* Keep commits small, message style `feat: …`, `fix: …`, `docs: …`.
  Keep the version in `manifest.json` and the release tag (SemVer) equal.
* No force-push, no `git reset --hard`, no `git clean`.

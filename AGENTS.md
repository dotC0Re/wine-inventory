# Regeln für dieses Repository

* Öffentliches Repository `dotC0Re/wine-inventory`: Home-Assistant-Integration
  `wine_inventory`, über das Marketplace installierbar. Nie persönliche Daten,
  Weinbestände, Kauftexte, Tokens oder interne Adressen committen.
* Maßgeblich ist `docs/spezifikation.md` (Spezifikation 0.03, Entscheidungen
  E-01 bis E-08). Nur den Umfang der aktuellen Stufe bauen; Abweichungen dort
  begründet eintragen.
* Entwickelt und getestet wird nur hier und in der getrennten
  Entwicklungsinstanz (`compose.yaml`), nie am produktiven Home Assistant.
* Sprache: Code, Bezeichner, Commit-Nachrichten und README englisch;
  Spezifikation deutsch; Oberfläche deutsch und englisch (`translations/`).
* Dateien UTF-8 ohne BOM, LF; Python mit vier, YAML/JSON mit zwei Leerzeichen.
* Keine Python-Abhängigkeiten außer Home Assistant; Frontend nur mit Lit,
  gebautes Bundle liegt im Repository.
* Vor jedem Commit: `ruff check .`, `ruff format --check .`, `pytest`
  (Linux, WSL oder Devcontainer; HA-Tests laufen unter Windows nicht).
* Commits klein, Nachricht im Stil `feat: …`, `fix: …`, `docs: …`.
  Version in `manifest.json` und Release-Tag (SemVer) gleich halten.
* Kein Force-Push, kein `git reset --hard`, kein `git clean`.

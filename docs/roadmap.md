# Roadmap

As of 2026-12-09 · current release **0.13.0**

The one place for what is released, what is proposed and what is not planned. It replaces
the scattered status notes in `specification.md` (header, B.2, B.12) and the order in
`feature-ideas.md` section 4. Decisions (E-xx) and contracts stay in the specification: a
proposal is built only after the client's decision and a contract there (B.2).

## 1 Released

| Release | Date | Content | Decision, ideas |
|:--|:--|:--|:--|
| 0.1.0 – 0.1.3 | 2026-12-01/02 | Stage 1: panel, list, editor, bookings, undo, export and restore, sensors, action `adjust`; *Add as new vintage*, action `list`, drinking reminder blueprint | E-01 to E-08, E-11; V-01, V-03, V-04 |
| 0.2.0 | 2026-12-05 | Stage 2: AI capture from text and label photos (front and back), preview, import | V-06 |
| 0.3.0 | 2026-12-05 | *Complete with AI*, *What goes with …?*, dashboard card | E-07 widened; V-08 |
| 0.4.0 | 2026-12-05 | Visual design, counters in filters and labels | V-02 |
| 0.5.0, 0.5.1 | 2026-12-06 | Storage place; the ⋮ menu | E-09, E-10 |
| 0.6.0 | 2026-12-06 | Local wine knowledge; consumption log with reason and note | E-12, E-13 |
| 0.7.0 | 2026-12-07 | Consumption history with timeline, archive and CSV | E-14 |
| 0.8.0 | 2026-12-08 | Statistics and year in review, reserved with a note, who took a bottle | E-15; V-13, V-14 (was V-10), V-15 |
| 0.9.0 | 2026-12-08 | Acquisition log and origin of bottles | E-16; V-17 widened |
| 0.10.0 | 2026-12-08 | Drinking windows as a calendar, more drinking sensors | E-17; V-18, V-19 |
| 0.11.0 | 2026-12-08 | Tags, opened bottles with how long they have been open | E-18; V-20, V-22 (was V-11) |
| 0.12.0 | 2026-12-08 | Cellar climate with warning, diagnostics download | E-19; V-23, V-24 |
| 0.12.1 | 2026-12-08 | Fixes from the first full review | – |
| 0.12.2 | 2026-12-08 | Server split into domain modules, tolerant match of scanned wines | – |
| 0.12.3 | 2026-12-08 | Fixes from the reliability review, leaner and faster tests | – |
| 0.12.4 | 2026-12-08 | Code cleanup: panel, editor and AI code in smaller modules, shared contract tests for the server and the stand-in server | – |
| 0.12.5 | 2026-12-09 | Fixes and cleanup from the review of 2026-12-09: stored format characters no longer block edits, one upgrade chain for storage and backups, card reconnect | – |
| 0.13.0 | 2026-12-09 | Format 7 is the oldest supported storage and export version; comments throughout the code | E-20 |

## 2 Open proposals

None is decided. Each needs the client's choice, a decision and a contract before it is built.
Value and effort as in `feature-ideas.md` (S = a day or less, M = a few days, L = more).

| No. | Idea | Value | Effort | Note |
|:--|:--|:--|:--|:--|
| V-12 | **Shopping list** as a Home Assistant to-do list: *Buy again* in the editor and the timeline, offered when the last bottle of a well-rated wine is taken; ticked off in the Companion app, filled by voice. | high | M | Lifts the non-goal "wish and shopping lists" (decision needed). The acquisition log (0.9.0) can give it a shop. |
| V-16 | **Assist sentences** (was V-09): "How many bottles of Barolo do I have?", "I drank a bottle of Barolo", "What should I drink soon?", English and German. | high | M | Intent handlers on top of the actions `list` and `adjust`. Whether HA's MCP server then offers them to AI assistants is to be verified. |
| V-21 | **Dishes for a wine:** in the editor, the AI Task suggests three dishes. | low–medium | S | The opposite of *What goes with …?*; a prompt in `advice_rules.py` next to the pairing. |
| V-25 | **CSV import** (was V-05) of a list or another app's export through the import preview. | low for this household | M | Mainly for other users of the integration. |

Suggested order, if the client wants more: V-16, then V-12. V-21 and V-25 only on request.

## 3 Open acceptance tests

Covered by automated tests, but not yet watched in a real setting. None blocks a release; the
client decided to release without them. Details in `specification.md` B.10.

| Area | Open | Since |
|:--|:--|:--|
| Phone | T-24: the Companion app, especially the export download and the phone camera for labels | 0.1.0 |
| AI capture | T-40: trial with 10 real purchase texts and 10 labels (checklist `testing-stage-2.md`); a real cloud provider as fallback; an order text with shop and date | 0.2.0, 0.9.0 |
| Wine knowledge | Unknown wines with a one-sided stock profile; more own cases from an export; administrative regions in the name lists | 0.6.0 |
| History | Loading older entries while scrolling with over 100 entries; restore of a compressed file through the file picker; person choice with several users | 0.7.0, 0.8.0 |
| Card | Retry after a restart on a wall tablet | 0.9.0 |
| Notifications | Real notifications of the blueprints: drinking window on 1 January, open bottle reminder, cellar climate alert including `no_data` after 60 minutes | 0.10.0 – 0.12.3 |
| Climate | The 7-day chart with a week of history; a °F system | 0.12.0 |
| Language | German sensor names and calendar texts in a German instance | 0.10.0, 0.11.0 |

## 4 Technical work

None open. The structure review of 2026-12-08 is done: steps B-1 to B-14 and F-2 in 0.12.2,
the rest in 0.12.4, before the next extensions. All steps are behaviour-neutral.

The review of 2026-12-09 (maintainability, security, reliability) is done as well,
in 0.12.5: its 13 findings are fixed (`specification.md` B.8.13, "Changed in 0.12.5").

| No. | Step | Result |
|:--|:--|:--|
| F-1, F-3 | Date helpers, identity, the form model and tags in their own modules | `dates.js`, `identity.js`, `wine-form.js`, `tags.js` |
| F-4 | Toast state and texts in their own module | `messages.js` |
| F-5 | One connection and retry module for the panel store and the card | `connection.js` |
| F-6 | List, app bar and toast components out of the panel file | `wine-list.js`, `app-bar.js`, `message-bar.js`, `menu.js` |
| F-7 | AI enrichment, opened bottles and logs as editor sections | `editor-enrich.js`, `editor-opened.js`, `editor-logs.js` |
| B-15 | AI prompt and answer code apart from the AI Task calls | `capture.py`, `advice_rules.py` (pure); `ai.py`, `advice.py` keep the calls |
| F-8 | Shared contract cases for the server and the panel's stand-in server | `tests/fixtures/contract/`, run by `pytest` and `npm test` |
| – | Concept documents name the module paths since 0.12.2 | – |

Known limitation, kept on purpose: a climate problem that ends during a restart of Home
Assistant sends no "back in range" (0.12.3; the blueprint says so).

## 5 Not planned

| Idea | Reason |
|:--|:--|
| Shelf plan, rack map, single bottles, several places per variant, NFC per bottle, printed labels | R-02, R-07: much upkeep for 50–100 bottles. An NFC tag on a shelf can open the panel through a `tag_scanned` automation. |
| Barcode | The EAN rarely tells vintages apart; scanners are the most frequent complaint; the label photo works. |
| Market values, value history, critic scores, Vivino or CellarTracker comparison | No free, licensable source; would send stock data out. |
| Storing label photos | Storage and privacy (E-04, P-10); a photo is only AI input. |
| Several cellars as their own level | The storage place covers it. |
| Minimum stock, wish list | Non-goals (B.1); the shopping list (V-12) would be the place for it. |
| Mail account access, a local text parser, offline sync | Non-goals (B.1); there is network in the cellar (E-10). |

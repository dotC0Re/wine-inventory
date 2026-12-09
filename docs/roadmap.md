# Roadmap

As of 2026-12-09 · current release **0.17.1**

The one place for what is released, what is proposed and what is not planned. Decisions
(E-xx) and contracts stay in `specification.md`: a proposal is built only after the client's
decision and a contract there (B.2). `feature-ideas.md` is the record of the market
comparison and of where each idea comes from.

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
| 0.8.0 | 2026-12-08 | Statistics and year in review, reserved with a note, who took a bottle | E-15; V-13, V-14, V-15 |
| 0.9.0 | 2026-12-08 | Acquisition log and origin of bottles | E-16; V-17 |
| 0.10.0 | 2026-12-08 | Drinking windows as a calendar, more drinking sensors | E-17; V-18, V-19 |
| 0.11.0 | 2026-12-08 | Tags, opened bottles with how long they have been open | E-18; V-20, V-22 |
| 0.12.0 | 2026-12-08 | Cellar climate with warning, diagnostics download | E-19; V-23, V-24 |
| 0.12.1 – 0.12.5 | 2026-12-08/09 | Three independent reviews and their fixes; server and panel split into small modules; tolerant match of scanned wines; shared contract tests for the server and the panel's stand-in server; leaner tests | – |
| 0.13.0 | 2026-12-09 | Format 7 is the oldest supported storage and export version; comments throughout the code | E-20 |
| 0.14.0 | 2026-12-09 | *What shall we open?* with the action `suggest`, serving hints | E-21; V-27, V-30 |
| 0.15.0 | 2026-12-09 | *Scan a bottle*: a label photo finds the wine in the stock and offers *Take one*, *Open* and *Details* | E-21; V-26 |
| 0.16.0 | 2026-12-09 | *Stocktake*: count a place and correct the stock without log entries; storage and export format 8 | E-21; V-29 |
| 0.17.0 | 2026-12-09 | New icon and logo (light, dark, @2x), the logo in the panel's app bar, a README for users with a user guide, an automation reference and a privacy page | — |
| 0.17.1 | 2026-12-09 | The filter *Taken* (the wines at 0) in place of *Catalog with zero stock*; the filter chips share one row and fit on a phone without scrolling | — |

## 2 Open proposals

None is decided. Each needs the client's choice, a decision and a contract before it is built.
S = a day or less, M = a few days, L = more. Where an idea comes from: `feature-ideas.md`.

### 2.1 Proposed on 2026-12-09

**Decided on 2026-12-09 (E-21, contract `specification.md` B.8.14, concept `shelf-concept.md`):**
V-27 and V-30 as 0.14.0, V-26 as 0.15.0, V-29 as 0.16.0. V-28 and V-31 stay open.
V-27 and V-30 are released in 0.14.0. V-26 is released in 0.15.0. V-29 is released in 0.16.0.

| No. | Idea | Value | Effort | Note |
|:--|:--|:--|:--|:--|
| V-26 | **Scan to take:** in the cellar, a photo of the label finds the wine in the stock and offers *Take one* or *Open*, with the stock shown. Several matches: a short choice; none: *Add* with the recognized data. | high | M | Uses the AI capture and the wine resolver (`identity.py`, 0.12.5) as they are; no new data. The fastest way to book at the shelf (R-07). Needs an AI Task entity; without one the button is hidden. |
| V-27 | **What shall we open?** A suggestion without a dish: three wines from the drinking windows, priority and the time since the last bottle of the same kind; reserved bottles left out; an occasion tag (for example "for guests") narrows it. Button in the panel and the card, and an action `wine_inventory.suggest` with a response for scripts, Assist and dashboards. | medium–high | S–M | Rules only; the AI may add a one-line reason, as in *What goes with …?*. The action is also the base of "What should I drink soon?" in V-16. |
| V-28 | **Rating reminder:** a blueprint sends, the morning after, a notification for a bottle drunk without a rating, with buttons 1 to 5 that set the rating through a new action. | medium | S–M | Ratings feed *Best rated* and the offer in V-12; today they are only set in the toast or the history, and often forgotten. Companion app actionable notifications. |
| V-29 | **Stocktake:** walk through one storage place and confirm or correct each wine with one tap; the place remembers when it was last checked; the list shows places not checked for a long time. | medium | M | Keeps the stock true without opening each wine. A correction is the existing count correction (`set_quantity`: no log entry, B.8.7). Stores a date per place: a schema change, so before 1.0.0 (E-20). |
| V-30 | **Serving hints:** temperature, whether to decant and for how long, and the glass, from local rules by type, grape and age; shown in the editor and when a bottle is opened. | low–medium | S | Like the keeping hints of opened bottles (0.11.0): local, no AI, English and German. |
| V-31 | **Monthly digest:** a blueprint sends on the 1st: windows opening and ending this month, wines past their window, open bottles, last month's bottles in and out, and the climate. | medium | S | Only existing sensors, the calendar and `history_stats`. Replaces several single reminders for whoever wants fewer messages. |

### 2.2 Still open from the comparison of 2026-12-07

| No. | Idea | Value | Effort | Note |
|:--|:--|:--|:--|:--|
| V-12 | **Shopping list** as a Home Assistant to-do list: *Buy again* in the editor and the timeline, offered when the last bottle of a well-rated wine is taken; ticked off in the Companion app, filled by voice. | high | M | Lifts the non-goal "wish and shopping lists" (decision needed). The acquisition log gives it a shop; V-28 makes the rating offer work. |
| V-16 | **Assist sentences:** "How many bottles of Barolo do I have?", "I drank a bottle of Barolo", "What should I drink soon?", English and German. | high | M | Intent handlers on the actions `list`, `adjust` and V-27's `suggest`; partial names through the resolver's partial mode (0.12.5). Whether HA's MCP server then offers them to AI assistants is to be verified. |
| V-21 | **Dishes for a wine:** in the editor, the AI Task suggests three dishes. | low–medium | S | The opposite of *What goes with …?*; a prompt in `advice_rules.py` next to the pairing. |
| V-25 | **CSV import** of a list or another app's export through the import preview. | low for this household | M | Mainly for other users of the integration. |

### 2.3 Suggested order

1. **Decided (E-21):** 0.14.0 *What shall we open?* and serving hints, 0.15.0 *Scan to take*,
   0.16.0 stocktake with format 8.
2. **V-16** on top of the action `suggest`: voice for the same questions.
3. **V-28, then V-12:** ratings first, so *Buy again* can be offered for well-rated wines.
4. V-31 at any time, as a small addition; V-21 and V-25 only on request.

## 3 Path to 1.0.0

1.0.0 declares the stored format stable (E-20): from then on every migration stays, and the
steps before 1.0.0 may go. Proposed conditions:

- The proposals that change the stored data are built or set aside: V-29 (0.16.0), and V-12 if its
  list is kept by this integration rather than in an existing to-do list of Home Assistant.
- The open acceptance tests of section 4 are watched, at least the phone (T-24) and the AI
  capture with real texts and labels (T-40).
- An independent review just before, with no open finding.
- The test environment runs a Home Assistant release that is supported for a while, and
  `hacs.json` names it as the minimum (section 5).

## 4 Open acceptance tests

Covered by automated tests, but not yet watched in a real setting. None blocks a release; the
client decided to release without them. Details in `specification.md` B.10.

| Area | Open | Since |
|:--|:--|:--|
| Phone | T-24: the Companion app, especially the export download and the phone camera for labels | 0.1.0 |
| AI capture | T-40: trial with 10 real purchase texts and 10 labels (checklist `testing-stage-2.md`); a real cloud provider as fallback; an order text with shop and date | 0.2.0, 0.9.0 |
| Wine knowledge | Unknown wines with a one-sided stock profile; more own cases from an export; administrative regions in the name lists | 0.6.0 |
| History | Loading older entries while scrolling with over 100 entries; restore of a compressed file through the file picker; person choice with several users | 0.7.0, 0.8.0 |
| Card | Retry after a restart on a wall tablet | 0.9.0, 0.12.5 |
| Notifications | Real notifications of the blueprints: drinking window on 1 January, open bottle reminder, cellar climate alert including `no_data` after 60 minutes | 0.10.0 – 0.12.3 |
| Climate | The 7-day chart with a week of history; a °F system | 0.12.0 |
| Language | German sensor names and calendar texts in a German instance | 0.10.0, 0.11.0 |
| Storage | The repair issue for a stored file older than format 7 | 0.13.0 |

## 5 Technical work

The structure reviews of 2026-12-08 and the review of 2026-12-09 are done (0.12.2 to 0.12.5);
the code is commented throughout (0.13.0). Small open points, each done when the code around it
is touched anyway:

| Step | Effort | When |
|:--|:--|:--|
| The value text ("about 367 € (4 without value)") is built in three places (`card-logic.js`, `wine-list.js`, `insights.js`); one function for all three | S | Next change of the value display |
| The editor's log section follows every close of the reason and origin dialogs, the opened section only a change (`detail.changed`); one rule for both | S | Next change of the editor sections |
| The tests run on Home Assistant 2026.10.4, the latest that `pytest-homeassistant-custom-component` (0.13.375) supports; the development instance runs 2026.11.3. Raise the test version and the minimum in `hacs.json` with the next release of that package | S | When the package is released |

Known limitation, kept on purpose: a climate problem that ends during a restart of Home
Assistant sends no "back in range" (0.12.3; the blueprint says so).

## 6 Not planned

| Idea | Reason |
|:--|:--|
| Shelf plan, rack map, single bottles, several places per variant, NFC per bottle, printed labels | R-02, R-07: much upkeep for 50–100 bottles. An NFC tag on a shelf can open the panel through a `tag_scanned` automation. |
| Barcode | The EAN rarely tells vintages apart; scanners are the most frequent complaint; the label photo works (and V-26 uses it for booking). |
| Market values, value history, critic scores, Vivino or CellarTracker comparison | No free, licensable source; would send stock data out. |
| Storing label photos | Storage and privacy (E-04, P-10); a photo is only AI input. |
| Several cellars as their own level | The storage place covers it. |
| Minimum stock, wish list | Non-goals (B.1); the shopping list (V-12) would be the place for it. |
| Mail account access, a local text parser, offline sync | Non-goals (B.1); there is network in the cellar (E-10). |

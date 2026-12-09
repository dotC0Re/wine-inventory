# Feature ideas – second market comparison (2026-12-07)

Status (2026-12-09): V-13 to V-15 and V-17 to V-24 are built (0.8.0 to 0.12.0); V-12, V-16,
V-21 and V-25 are open, and V-26 to V-31 were added on 2026-12-09 (section 3.4). The current status and order are kept in [roadmap.md](roadmap.md); this
document is the record of the comparison. A chosen idea gets a decision (E-xx) and a
contract in the specification before it is built. Numbers continue the proposals of B.12
(V-01 to V-11).

## 1 Basis

Reviewed on 2026-12-07 from product pages, store listings, READMEs and forum threads (none of
the tools was tried):

- **Commercial apps:** CellarTracker, InVintory, VinoCell, Vivino, Wine Cellar Manager (Teck
  Apps), Delectable.
- **Home Assistant projects:** Cellarion and its integration `ha-cellarion`, the wine cellar
  tracker with label scanning from the community forum, Wine Tracker (xenofex7), CellarTracker
  based integrations, Grocy and its integration.
- **Home Assistant patterns:** `todo` and `calendar` entities, Assist sentences and intents,
  repairs, diagnostics, `tag_scanned`.

What users praise: fast entry, drinking guidance ("ready", "drink soon"), a quick undo. What
they complain about: features behind paywalls, wrong drinking windows, duplicates, unreliable
scanners, sluggish operation. Things almost no app offers: a shopping list, low-stock hints,
a year in review, consumption per household member.

## 2 What Wine Inventory already has

Compared with the market, the base is complete: stock per variant with storage place,
drinking window with status and priority, value, AI capture from text and label photo,
*Complete with AI* with local wine knowledge, *What goes with …?*, consumption history with
reason, note, rating, date, timeline, chart and CSV, archive of removed wines, undo, export and
restore, three sensors, two actions, a dashboard card and a reminder blueprint. All local,
without a subscription. Not covered by any other app checked: local AI through Ollama.

## 3 Proposals

Effort: S = a day or less, M = a few days, L = more. Fit: how well it serves R-05 (stock and
drinking maturity) and R-07 (fast on a phone).

### 3.1 Recommended next

| No. | Idea | Seen at | Value | Effort | Note |
|:--|:--|:--|:--|:--|:--|
| V-12 | **Shopping list as a Home Assistant to-do list** `todo.wine_inventory_shopping`: *Buy again* in the editor and the timeline; when the last bottle of a wine rated 4 or 5 stars is taken, the toast offers it. Ticked off in the Companion app, filled by voice through the normal to-do intents. | Grocy (to-do sync); a gap in the wine apps | high | M | Lifts the non-goal "wish and shopping lists" (decision needed). |
| V-13 | **Year in review and statistics** in the history view: bottles and value per year, top regions, grapes and producers, best rated, average price per bottle; *How long does the stock last* at the current rate ("about 2 years"). | InVintory, VinoCell (stats), Cellarion (runway); year in review nowhere | high | S–M | Only reads the existing log and stock. |
| V-14 | **Reserved with a note** (was V-10): "for Christmas", "gift for A.". A reserved bottle is left out of priority hints and *What goes with …?*, and shown with a label. | CellarTracker lists, Cellarion | medium | S | Per variant: "n of m reserved". |
| V-15 | **Who took it:** every entry keeps the Home Assistant user; the history shows and filters by person. | Gap in all apps | medium | S | The user ID is already known at booking. |

### 3.2 Worth doing after that

| No. | Idea | Seen at | Value | Effort | Note |
|:--|:--|:--|:--|:--|:--|
| V-16 | **Assist sentences** (was V-09): "How many bottles of Barolo do I have?", "I drank a bottle of Barolo", "What should I drink soon?", in English and German. | Wonderful Wino (via to-do); Cellarion has none | high | M | Through intent handlers of the integration; Home Assistant's MCP server integration then also makes them available to AI assistants (to be verified). |
| V-17 | **Purchase log:** every addition records date, shop and price per bottle, like the consumption log; the editor shows where and for how much a wine was bought; the AI capture from an order text fills it. | CellarTracker, VinoCell, InVintory (paid) | medium | M | Gives the shopping list (V-12) a shop; extends export format and storage. |
| V-18 | **Drinking windows as a calendar** `calendar.wine_inventory`: events "window opens" and "window ends" per wine; usable in automations with an offset. | Grocy (expiry calendar) | medium | S | Complements the monthly blueprint. |
| V-19 | **More drinking sensors:** bottles at their peak, bottles past the window with the five most urgent as attributes. | Cellarion | medium | S | Feeds dashboards and notifications. |
| V-20 | **Tags** such as "for guests", "special occasion", "gift" as filter chips. | CellarTracker, InVintory, Wine Cellar Manager | medium | M | Only if the storage place and reservation (V-14) are not enough. |
| V-21 | **Cooking for a wine:** in the editor, "What goes with this wine?" asks the AI Task for three dishes. | Vivino, VinoCell, Cellarion | low–medium | S | The opposite direction of V-08. |
| V-22 | **Opened bottle** (was V-11): "opened on" with a hint how long it keeps (sparkling 1–3 days, red 3–5 days, fortified weeks). | Wine Cellar Manager | low | M | M with the display of the open time (E-18). |
| V-23 | **Cellar climate:** choose existing temperature and humidity sensors in the options; the panel and the card show them; a blueprint warns outside a range. | InVintory (Elite only) | low–medium | S | Lifts the non-goal "storage climate" (decision needed). |
| V-24 | **Diagnostics** download without notes, prices and texts. | Cellarion | low | S | Helps with bug reports. |
| V-25 | **CSV import** of a list or of another app's export (CellarTracker, Vivino) through the existing import preview (was V-05). | InVintory, VinoCell, CellarTracker | low for this household | M | Mainly for other users of the integration. |

### 3.3 Still not recommended

| Idea | Reason |
|:--|:--|
| Barcode | The EAN rarely distinguishes vintages; scanners are the most frequent complaint. The label photo already works. |
| Market values, critic scores, Vivino ratings | No free, licensable source; paywalled everywhere; would send stock data out. |
| Rack map, 3D cellar, single bottles, printed bottle labels, NFC per bottle | Contradicts R-02 and R-07; much upkeep for a household of 50–100 bottles. An NFC tag on a shelf that opens the panel at a storage place is possible today with a `tag_scanned` automation. |
| Storing label photos | Storage and privacy (P-10); the photo is only AI input. |
| Several cellars as a separate level | The storage place covers it. |
| Value history | Needs market values (see above). |

### 3.4 Added on 2026-12-09

Not from a new market comparison, but from the use of the released features: what is still
slow or forgotten at the shelf, and what the data collected since 0.6.0 make possible.

| No. | Idea | Seen at | Value | Effort | Note |
|:--|:--|:--|:--|:--|:--|
| V-26 | **Scan to take:** a label photo finds the wine and offers *Take one* or *Open*. | Vivino, InVintory (label scan) | high | M | AI capture and the wine resolver exist. |
| V-27 | **What shall we open?** Three wines from windows, priority and variety, without a dish; action with a response. | CellarTracker (ready to drink) | medium–high | S–M | Base for V-16. |
| V-28 | **Rating reminder** as an actionable notification the morning after. | – (own idea) | medium | S–M | Ratings feed *Best rated* and V-12. |
| V-29 | **Stocktake** per storage place with a "last checked" date. | Grocy (inventory) | medium | M | Changes the stored data: before 1.0.0 (E-20). |
| V-30 | **Serving hints:** temperature, decanting, glass. | – (own idea) | low–medium | S | Local rules like the keeping hints. |
| V-31 | **Monthly digest** blueprint. | – (own idea) | medium | S | Existing sensors, calendar and statistics. |

## 4 Suggested order

Followed from 0.8.0 to 0.12.0 (E-15 to E-19). The order of what is still open is in
[roadmap.md](roadmap.md) section 2.

## 5 Sources

- CellarTracker: support.cellartracker.com, article "What can be tracked"; App Store listing;
  feedback.cellartracker.com.
- InVintory: invintory.com/pricing; App Store listing.
- VinoCell, Vivino, Wine Cellar Manager, Delectable: App Store listings; Vivino reviews on
  Trustpilot.
- Cellarion: github.com/jagduvi1/Cellarion, github.com/jagduvi1/ha-cellarion, forum thread
  "Wine cellar integration for Cellarion".
- Wine cellar tracker with AI label scanning: community.home-assistant.io (thread from the
  author).
- Wine Tracker: xenofex7.github.io/ha-wine-tracker.
- Grocy: github.com/custom-components/grocy.
- Home Assistant: home-assistant.io, custom sentences and `intent_script`.

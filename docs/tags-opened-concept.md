# Tags and opened bottles – concept (draft, 2026-12-08)

Status: proposal for the client, not yet decided. The client chose the scope of 0.11.0 on
2026-12-08: V-20 *Tags* and V-22 *Opened bottle*, the latter explicitly with a display of
how long a bottle has been open (rows V-20 and V-22 of `docs/feature-ideas.md`). After the
client's decisions K-1 to K-13 (section 7) a decision (E-18) and a contract (B.8.12) in the
specification follow, plus a mockup like `docs/mockups/acquisition.html`. This draft
touches no other file.

## 1 Goal

**Tags.** The client wants to mark wines with a few words of their own, such as "for
guests", "special occasion", "gift", "everyday", and to filter the list by them. A tag says
what a wine is *for* or *like*, independent of where it lies and of the bottles reserved.

**Opened bottle.** The client wants to record that a bottle was opened, and to see **how
long it has been open** ("open for 2 days"), with a hint how long such a wine usually keeps
("usually keeps 3–5 days") and a warning when that time is exceeded. A leftover bottle in
the fridge is easy to forget; the cellar list is the place where the household looks.

Both fit R-07 (fast on a phone): a plain tap on + or − stays exactly as it is, and
everything new is optional.

## 2 What exists today (0.9.0)

- **Per wine variant (B.3):** `name`, `producer`, `vintage`, `wine_type` (`red`, `white`,
  `rose`, `sparkling`, `dessert`, `fortified`, `orange`, `other`, `unknown`),
  `bottle_size_ml`, `quantity`, `value_cents`, drinking window, `region`, `grape`, `note`
  (500 characters, one text for everything), `location` (one free text of up to 60
  characters, E-09), `reserved` and `reserved_note` (E-15). No field holds several short
  words.
- **Storage place as the model for a free text with autocomplete (B.8.5):** a `<datalist>`
  with the places in use, a choice in the filter sheet, search matches it, the duplicate key
  ignores it, *Add as new vintage* copies it, the AI never sees it (F-26), the action
  `wine_inventory.list` filters by it. Tags can follow the same path.
- **Reservation (B.8.9):** a count of bottles with a note ("for Christmas"); it lowers the
  priority count and *What goes with …?* and goes back to 0 when the stock falls.
- **Withdrawals (B.8.7, B.8.8):** every − writes a consumption entry (reason `drunk`,
  `gifted`, `other`; date; rating; person). The toast offers *Undo* and *Reason*. Stock 0
  hides a wine from the active list (B.5.1); only the *Catalog* chip and a search show it.
- **Filter and list (B.6):** a row of scope chips (*All*, *Priority*, *Ready*, *Catalog*, with
  counts) and a *Filter and sorting* sheet (wine type, storage place, sorting). `filterWines`
  in `frontend/src/logic.js` applies them; `usedValues` builds the suggestions.
- **Undo (B.5.5, B.8.7, B.8.10):** an in-memory `UndoBook` holds each user's last quantity
  booking; log entries written by it are removed again, and an edit of such an entry moves
  the undo along (`carry_forward`, `end_for_entry`).
- **Storage and export:** `Store` minor version 6, export format 6 (acquisitions); restore
  reads 1 to 6. Texts refuse control characters and format characters (F-134).
- **Sensors:** `sensor.wine_inventory_bottles`, `_priority`, `_consumed_this_year`, all
  updated at midnight (`async_track_time_change`). One blueprint (*drinking reminder*).
- **Nothing for tags or opened bottles.** Today an opened bottle is a withdrawal with a note,
  and its age is not shown anywhere.

## 3 How other tools do it (research 2026-12-08)

### 3.1 Tags, labels, lists

| Tool | What they do | Source |
|:--|:--|:--|
| InVintory | Real tags with a **name and a colour**, created in the settings, on a bottle, on the add form or in a bulk selection. Rename or recolour changes every bottle at once; delete asks to type `DELETE` and, on phones, shows how many bottles lose the tag; bottles stay. **Free plan: up to 10 tags**, paid: unlimited. Tags belong to single bottles. Filter: a *Tags* chip under the search field and a *Tags* row in the filter panel; a tag can be a one-tap quick-filter pill on Home; optional tag pills on every row; bulk tagging; a *Tags* column in the CSV export; imports do not carry tags over. Editors may manage tags, viewers not. | invintory.com help "How to manage tags"; help article "What are tags and how should I use them" (search snippet); blog "Cellar organization framework: tags, sections and naming rules" (title only) |
| CellarTracker | No tags. **Lists** (new mobile app): the default *Wish List* plus unlimited own lists; a wine is saved to a list with a bookmark, with a note per wine and list; examples "Drink Soon", "Long Term Storage", events and occasions. A 2008 forum thread and a feature request ask for tags; a user in the thread tagged through the bottle note. | support.cellartracker.com article "Lists"; forum thread m=19180; feedback.cellartracker.com |
| Wine Cellar Manager (iOS) | The store page names user-defined "categories, attributes, bottle sizes and currencies", not tags. | App Store listing |
| VinoCell, Vivino | No user-defined tags found. VinoCell: a searchable index of 40+ fields, racks. Vivino: the cellar is organised by grape, style, food pairing and drinking window; its "wine lists" are scanned restaurant menus. | App Store listing; vivino.com/app |
| Cellarion (open source, has a HA integration) | No tags: the bottle record has a free *purpose note* instead (`Bottle.js` has no tags field). | github.com/jagduvi1/Cellarion |
| Tessvine, HomeCave | No readable documentation of tags found. | search 2026-12-08 |
| HA wine projects (Wine-Tracker add-on, Wonderful Wino, CellarTracker integrations) | Statistics and consume-by-name; no tags found in what could be read. | community.home-assistant.io; xenofex7.github.io/ha-wine-tracker |

Findings (tags):

1. Where tags exist (InVintory), they are a **registry**: a tag has a name and a colour and
   is managed in one place; **rename and delete everywhere** are core operations, with a
   count shown before deleting.
2. Everybody else leaves the job to a **free note** or to **lists**; the CellarTracker answer
   to the request for tags was the note. That speaks for a small feature.
3. InVintory limits the free plan to 10 tags: even a commercial app treats a small set as
   normal. Typical sets are "gift", "everyday", "special occasion", "guests", "BBQ".
4. Tags there belong to single bottles; this integration has no single bottles (R-02), so a
   tag belongs to the variant.
5. Filtering is by chip and filter panel; tag pills on each row are an option, not default.
6. UX research on autocomplete warns against long suggestion lists (choice paralysis,
   Baymard); with few tags the list is short anyway, and it is capped.

### 3.2 Opened bottles

| Tool | What they do | Source |
|:--|:--|:--|
| Wine Cellar Manager (Teck Apps, iOS) | An *Open bottles* section: "opened bottles with date and fill level", chosen open bottles on the start screen and in a chosen order, glasses poured, widgets; "ideal with wine preservation systems". The closest match to this request. | App Store listing |
| Cellarion | Fields `openedAt`, `preservationMethod` (`coravin`, `inert-gas`, `vacuum`, `sparkling-stopper`, `recorked`), a list `pours` with `at` and `ml`, `openBottleNotifiedAt` (a reminder is sent once) and `openedFromSlot`. A single bottle record is opened; the Home Assistant integration exposes drink windows, maturity alerts and consume-from-dashboard. | `backend/src/models/Bottle.js`; community.home-assistant.io post |
| Sip | Keeps track of wines opened with a preservation system such as Coravin; a release fixed that emptying a preserved bottle did not update the date. | App Store listing (search summary; page not readable) |
| Cellared, "Bottles" | "Track every bottle you opened"; an *Opened* filter; no fill level documented. | App Store listings (search summaries) |
| CellarTracker | Consumption log only; users say the hard part is remembering to mark a bottle as consumed. | search summary of the App Store listing |

Findings (opened bottles):

1. Apps that have it (Wine Cellar Manager, Cellarion) record **a date and the preservation
   method**; one adds the fill level or pours. None of the sources found shows a "keeps
   until" hint by wine type; Cellarion has a one-time reminder.
2. In Cellarion the opened bottle is the *same* record as the bottle in the stock, because
   it has single bottles. Without single bottles (R-02) the question "does the stock still
   count it?" has to be answered on purpose (section 4.4).
3. Fill level and pours are the heavy part of those apps; the client asked for the age, which
   needs only the date. Fill level and pours are not proposed (section 6).

### 3.3 How long an opened wine keeps

| Type | Resealed and chilled | With argon-type gas access (Coravin) | Sources |
|:--|:--|:--|:--|
| Sparkling | 1–3 days with a sparkling stopper; traditional method (Champagne, Cava) a little longer than tank method (Prosecco) | Coravin Sparkling: at least 4 weeks | Wine Folly; Coravin |
| Light white, sweet white, rosé | Wine Folly 5–7 days; Coravin 3–5 days | up to 4 weeks (Pivot+) | Wine Folly; Coravin |
| Full-bodied white | 3–5 days | up to 4 weeks (Pivot+); "months to years" with the Timeless model on cork-sealed bottles | Wine Folly; Coravin |
| Red | 3–5 days; light red 2–4 days; more tannin lasts longer | as above | Wine Folly; Coravin |
| Dessert | not listed separately; sweeter wines last longer (Wine Folly counts sweet white at 5–7 days) | as above | Wine Folly |
| Fortified (port, sherry, Marsala, Madeira) | Wine Folly 28 days; Coravin 1–4 weeks by style; fino and manzanilla only 2–3 days chilled; tawny port up to months; Madeira and Marsala almost indefinitely | up to 4 weeks | Wine Folly; Coravin; search summaries |
| Bag-in-box | 2–3 weeks, not beyond about a month | – | Wine Folly |

Findings (keeping times):

1. The sources agree on the **core**: sparkling 1–3 days, most table wines 3–5 days, fortified
   weeks. They differ at the edges (light white 3–5 or 5–7, light red 2–4); a single rule per
   wine type needs the conservative end.
2. Cooling and resealing matter more than the type; all sources say: reseal at once and
   refrigerate, also reds.
3. **Coravin-style access changes the answer completely, and by the manufacturer's own
   figures:** about four weeks (Pivot+) up to months or years (Timeless, cork-sealed bottles).
   The multi-year claims rest on the company's own blind tests; independent evidence found
   covers 9 days (SAQ) and an opinion piece by Jancis Robinson. The concept therefore uses
   a modest "up to about 4 weeks" and treats it as a hint only.
4. Bag-in-box and fino are exceptions the data model cannot see (no packaging, no sub-type);
   they are left to the user's judgement (section 6).
5. These are rules of thumb; the hint says "usually" and never "spoiled". Wine goes off by
   oxidation or by turning to vinegar; both are slower when cold (Wine Folly).

## 4 Proposed variant

### 4.1 Tags

**Idea.** One more field on the wine variant: `tags`, a short list of free words, with
suggestions from the tags already in use, and **one place to rename or delete a tag
everywhere** (the part InVintory shows is most needed). No registry, no colours.

**Why not storage place or reservation.** The two existing fields answer other questions:

| | Question | Value | Effect |
|:--|:--|:--|:--|
| Storage place | Where does it lie? | one text per variant | physical; one place |
| Reservation | Which bottles are not for drinking now, and why? | a count 0..stock plus a note | lowers priority; disappears at stock 0 |
| **Tag** | What is the wine *for* or *like*? | several words per variant | none; stays with the wine |

The note of V-20 asks for tags "only if storage place and reservation are not enough". The
argument that they are not: (a) both are single-valued, a wine is "everyday" and "good as a
gift" and "BBQ" at once; (b) the reservation vanishes with the bottles and is a count, not
a property of the wine; (c) the note is free text and cannot be filtered; (d) a storage place
used as a tag ("Cellar – gifts") breaks its meaning and the places filter. The honest
counter-argument: with 50–100 bottles, search and the note carry a long way, and
CellarTracker answers the same request with the note. So the feature is kept lean: it must
not grow into a second storage place. The client chose it; the lean form is the proposal.

**Rules.**

| Rule | Proposal |
|:--|:--|
| Where | per wine variant (R-02); the same tags for all bottles of a variant |
| Kind | free text, no predefined list, no colour; suggestions from tags in use (catalog, zero stock included, and archived wines) |
| Count | at most 8 per wine |
| Length | 1–24 characters each, one line, no control or format characters (F-134); German "Für besondere Anlässe" has 21 |
| Comma | refused in a tag: the input commits on Enter or comma, and exports and CSV join with commas |
| Spelling | trimmed, inner whitespace collapsed to one space, case kept as typed; two tags of one wine that compare equal (B.5.2: NFC, lower case, spaces) are one, the first spelling wins |
| Order | stored sorted by the comparison key, so the export is stable; the panel shows them alphabetically |
| In the duplicate key | no (like `location`, B.8.5) |
| Add as new vintage | tags are copied (like the storage place); value, window and note are not |
| AI | never sets or sees tags; `enrich`, `pair`, capture and import never carry them (like F-26, F-74); the preview of an import has no tag field |

**Data.** `tags` joins `STORED_FIELDS` after `location`, in the catalog and the archive;
default `[]`. A wine with tags needs no other change.

**Maintenance.** Two commands, both over all wines of the catalog and the archive in one
revision: `tag_rename` (`from`, `to`; if `to` already exists on a wine the two merge) and
`tag_delete`. Both check the revision (a bulk change is not a booking). The panel offers
them in **Manage tags** (*Tags verwalten*) in the ⋮ menu: every tag with the number of
wines, a pencil to rename, a bin to delete with "Remove “{tag}” from {n} wines? The wines
stay." Bulk tagging of several wines at once (InVintory has it) is not proposed (section 6).

### 4.2 Opened bottle – the model

The central question: what is an open bottle in a model with quantities and no single
bottles (R-02)?

| Variant | What it means | Against the existing logs |
|:--|:--|:--|
| **A. A state inside the stock** | `open_count` 0..quantity on the wine; the open bottle stays in the stock until it is finished; finishing withdraws it (`drunk`) | The stock and value count a half-empty bottle; the priority hint counts it. Every change of the stock (− , actual count, undo, import undo, restore) must keep `open_count` ≤ `quantity`; a − must guess whether it finishes the open one. At stock 0 the wine disappears with its open bottle unless the last bottle is still counted. Consumption statistics count the bottle on the day it was finished. |
| **B. Opening is a withdrawal with a new reason `opened`** | the stock drops; the open bottle is tracked separately | Breaks the three reasons of B.8.7 (chips, colours, CSV, statistics, `history_stats.by_reason`); finishing must not count again, so a second kind of entry follows. Wrong. |
| **C. An independent record, created by opening, optionally with an ordinary withdrawal** (proposed) | an open bottle is a small record `{wine, opened on, how kept, note}`; *Open a bottle* takes **one bottle out of the stock as a normal withdrawal `drunk`** and writes the record in the same booking; the record never touches the stock afterwards | The stock means "bottles in the cellar, closed", which is what priority, value and the card should count. The consumption log is unchanged: the bottle counts on the day it was opened, which suits "bottles per month" and the runway. A bottle poured away gets its reason changed with the existing *Reason* (*other*, "corked"). No invariant between record and stock. |

**Proposal: variant C**, with two flavours of one command:

- **Take it out of the stock** (default): − 1 bottle (reason `drunk`, an entry in the
  consumption log) plus the record. This is what the household does: it takes a bottle from
  the cellar and opens it.
- **Only record it** (a switch): no withdrawal, the stock is unchanged. For a bottle that was
  already booked off with − (the toast offers *Mark as open*, 4.5), and for a bottle that
  **stays on its shelf after access with a Coravin**, where the household may want the
  stock to keep counting it until it is really finished and booked with −. In both cases the
  record is just a timer.

Why C beats A, in one sentence: it keeps the stock and the consumption log exactly as they
are and moves all new logic into one independent list.

**Rule against R-02.** Single bottles are a non-goal (B.1) because tracking each bottle of the
cellar costs upkeep and R-07. An open record concerns only a bottle that has left the stock
(or is in transient use), lives days, carries no identity of the cellar's bottles and has
at most a few entries at a time. This is a recorded deviation in the specification
(R-02 and B.1: "except an open bottle as a short-lived record").

**Several open bottles of one wine:** yes, one record each (a dinner, or one red and one
sparkling of the same producer is two wines anyway); no "only one" rule. At most 50 records
at a time (a limit of state, not of a log: an addition beyond it is refused with
`too_many_opened`, nothing is dropped silently).

### 4.3 Data (`Store` minor version 7, export format 7)

Both new things share one migration and one export format, so that a household updates
once (as 0.9.0 did with its log).

- **Wine field `tags`:** list of 0–8 texts (4.1), in `wines` and `archive`. Migration 1.6 →
  1.7 adds `tags: []` to every wine and archived wine.
- **New top-level key `opened`**, a list of records ordered by `opened_at`, oldest first (like
  the logs, F-41):

| Field | Content |
|:--|:--|
| `id` | UUID v4, assigned by the server |
| `wine_id` | a wine of the catalog (not the archive: see 4.8) |
| `opened_at` | UTC timestamp (ISO 8601); not later than now, not before 1900 (F-42); editable, so that a bottle opened yesterday can be recorded today |
| `preservation` | `standard` (resealed and chilled) or `gas` (Coravin-type or inert gas); default `standard` |
| `note` | `null` or text of 1–160 characters, one line (for example "Anna's birthday"); empty becomes `null` |
| `user_id` | who recorded it, as for withdrawals (B.8.9) |

- **Size.** A record is about 230 bytes; at most 50 are 12 KB. Tags: a typical wine carries
  30–60 bytes; the worst case (8 × 24 characters on 1,000 wines) is about 230 KB, far below
  the logs (section 5).
- **Export format 7** = format 6 plus `tags` in every wine and archived wine and the top-level
  `opened`. Restore accepts 1 to 7 (older formats get `tags: []` and an empty `opened`); a
  `tags` or `opened` key in an older format is refused like the other new fields (F-74); every
  record must be valid, IDs unique and every `wine_id` a wine of the same document.
- **New error keys** (like F-37 and F-135, with the placeholder `log` = `opened` for
  positioned errors): `tags_list_required`, `too_many_tags` (`maximum`), `tag_comma`,
  `opened_fields_missing`, `opened_list_required`, `too_many_opened` (`maximum`),
  `duplicate_opened_id`, `opened_wine_unknown` (both with `position`), `opened_not_found`
  (code `not_found`), `tag_not_found` (code `not_found`). Text length, line and character
  rules reuse the existing keys with the field `tags` or `note`.
- A file with a newer minor version (1.8 and up) stays unreadable (F-25). Going back to 0.10.x
  after the migration is not supported; the release notes say so and advise an export first.

### 4.4 Keeping time and the warning

The server owns one table (`OPEN_KEEPING_DAYS` in `const.py`, next to `WINE_TYPES`), so that
the panel, the card, the sensors and the blueprint agree; each record in a `list` result
carries `keeps_min_days` and `keeps_max_days` for its wine type and `preservation`.

| `wine_type` | `standard` days | `gas` days | Basis |
|:--|:--|:--|:--|
| `sparkling` | 1–3 | up to 28 | Wine Folly, Coravin |
| `white`, `rose` | 3–5 | up to 28 | Coravin (Wine Folly: 5–7 for light whites; the conservative end is taken) |
| `red` | 3–5 | up to 28 | Wine Folly, Coravin |
| `orange` | 3–5 | up to 28 | no source; treated like white; to be confirmed by the client |
| `dessert` | 5–7 | up to 28 | Wine Folly (sweet white) |
| `fortified` | 7–28 | up to 28 | Wine Folly 28 days, Coravin 1–4 weeks |
| `other`, `unknown` | 3–5 | up to 28 | the common core |

"Up to" means `keeps_min_days` is `null`. The table is coarse on purpose: no light and full
red, no fino, no box (section 6).

**Day counting.** Whole local calendar days in Home Assistant's time zone, as F-47 and F-155
do for dates: `days = today − date of opened_at`. Wording: 0 → "opened today" (*heute
geöffnet*), 1 → "open for 1 day" (*seit 1 Tag geöffnet*), n → "open for n days" (*seit n Tagen
geöffnet*). A bottle opened at 23:00 is "open for 1 day" at 00:01; the day, not 24 hours,
matches how people count.

**State of a record** (colour and always a word, as B.6 demands):

| State | When | Label | Colour |
|:--|:--|:--|:--|
| `fresh` | `days` < `keeps_max_days` | "open for 2 days" | neutral |
| `last_day` | `days` = `keeps_max_days` | "open for 5 days – drink today" (*heute austrinken*) | warning |
| `past` | `days` > `keeps_max_days` | "open for 7 days – past its usual time" (*über die übliche Zeit*) | error |

The hint line, shown in the editor and the dialog and as the row's tooltip: "Red wine, resealed
and chilled, usually keeps 3–5 days." (*Rotwein, verschlossen und gekühlt, hält sich meist
3–5 Tage.*), for gas "… with gas access up to about 4 weeks." The text is a rule of thumb
and says so ("Taste before serving.").

The panel computes `days` itself (the server's push comes only with a change of the
revision, and a new day is not a change); it re-renders at local midnight and when the tab
returns to the foreground, the same trigger the Review uses for a new day (F-92). The server
computes the same state for the sensors.

### 4.5 Recording an opened bottle

Plain + and − are unchanged. The ways in, from the quickest:

1. **Toast after −:** "Removed 1 bottle: {wine} (drunk). Stock 5." gets a third button
   *Mark as open* (*Als geöffnet merken*). It creates a record-only entry (the bottle was
   just booked off) with `opened_at` now and the default `preservation`; the toast then
   reads "Marked as open: {wine}." with *Undo* and *Details*. On a 375 px phone the three
   buttons wrap to a second line.
2. **Editor, section *Open bottles* (*Geöffnete Flaschen*):** a button *Open a bottle*
   (*Flasche öffnen*) opens the **open dialog**: `opened_at` (date, default today), two chips
   *Resealed* / *With gas (Coravin)* (*Verschlossen* / *Mit Gas (Coravin)*), a note, and a switch
   *Take one bottle out of the stock* (*Eine Flasche aus dem Bestand nehmen*), on by default, off and
   disabled with a hint when the stock is 0.
3. **Quantity dialog:** no change in 0.11.0 (opening several bottles at once is a party, not a
   leftover; record them one by one).
4. **Action `wine_inventory.open`** (4.7) for automations, an NFC tag at the fridge or Assist
   later (V-16).

**Finishing.** A record ends with *Finished* (*Ausgetrunken*): a button on each record in the
editor, in the open dialog and in the *Open* scope of the list. It deletes the record and
**books nothing**: the bottle left the stock when it was opened (or the user books it with −
as usual in the "only record it" flavour). A confirmation is not asked: a record is easy to
create again with a backdated date. The same button is the way to remove a wrong record.
Rating the bottle when finishing (a link to the consumption entry) is a good follow-up and
is not proposed now (section 6).

**Undo.** Opening is a quantity booking in the sense of B.5.5: *Undo* in the toast removes the
record and puts the bottle back (`UndoEntry` gets `opened_id`; `_writes`, `carry_forward`
and `end_for_entry` treat it like `acquisition_id`). Editing the record moves the undo along,
finishing it ends the undo. Marking as open after a − replaces the undo of that −, as
every booking does (the undo book keeps one booking per user); the toast says what was
undone.

### 4.6 Display

**Tags**

- **Editor (and the add dialog, under *More details*):** a field *Tags* with the chips as
  typed, committed by Enter or comma, removable with ×, a `<datalist>` of the tags in use
  (most used first, at most 8 shown, narrowed while typing). At the eighth tag the field says
  "At most 8 tags".
- **Filter sheet:** a section *Tags* with every tag in use as a toggle chip (most used
  first); several chosen tags mean **all of them** (4.9, K-3). It appears only when at least
  one wine has a tag, like *Storage place*. The dot on the filter button and the chip counts
  follow it. A chosen tag that no longer exists is dropped.
- **Active tags** are shown as removable chips directly under the search field ("for guests ×"),
  so the state is visible without opening the sheet. This is the "filter chips" of V-20.
- **Search** also matches tags (a word of the query may hit a tag), like the storage place.
- **Row:** unchanged (R-07). The tags are in the row's tooltip and in the text read by
  screen readers.
- **Sorting:** none by tags.
- **History, Review, Statistics, card:** unchanged. "Bottles drunk by tag" is not proposed.
- **Manage tags** in the ⋮ menu, see 4.1.

**Opened bottles**

- **Row:** in the status line next to the drinking status and *{n} reserved*, a label with the
  state colour: "Open for 2 days" (*Offen seit 2 Tagen*); with several records "2 open ·
  oldest 4 days". A tap on the label opens the open dialog. The tooltip carries the hint.
- **Scope chip *Open* (*Geöffnet*)** in the row of chips, **only while at least one record exists**,
  with the count of wines. In this scope the rows are sorted by the longest open first (that
  is the one to finish) and show *Finished* directly. In the scope *All*, a wine **with an open
  record is listed even at stock 0**, so the last bottle never disappears while it is on the
  table. This is an exception to B.5.1, recorded as a deviation.
- **Header tiles:** unchanged. The *Bottles* tile counts the closed bottles; a short line
  "{n} open" below the number appears when records exist (like "{n} reserved").
- **Editor:** a section *Open bottles* after *Reserved* and before *Consumed*, collapsed with a
  summary such as "1 open · 2 days" (*1 geöffnet · 2 Tage*), shown only when records exist or the stock
  is above 0. Opened, each record: date, "open for 2 days", the state label, the hint, the
  note, *Finished*; a tap opens the open dialog (edit date, preservation, note).
- **Delete confirmation:** when the wine has records, the text says that they go with it.
- **Card (dashboard):** unchanged in 0.11.0.
- **Dates** use Home Assistant's time zone (F-155).

### 4.7 WebSocket and action changes

Every new command follows the rules of B.8: reading needs a signed-in user, writing follows
the booking permission, bulk changes check the revision, relative bookings (`open`) do not.

| Command | Payload | Result |
|:--|:--|:--|
| `list` | as before; every wine also carries `tags` and `open_bottles` (records of that wine, oldest first, each `{id, opened_at, preservation, note, keeps_min_days, keeps_max_days}`); the summary gets `open_bottles` and `open_overdue` | as before |
| `create`, `save` | optional `tags` (list); `save` replaces the whole list, a missing key keeps it | as before |
| `import` | `tags` anywhere is `unknown_fields` (as F-74) | as before |
| `tag_rename` | `revision`, `from`, `to` | `{revision, changed}`; `tag_not_found` when nobody has `from`; a `to` that exists merges |
| `tag_delete` | `revision`, `tag` | `{revision, changed}` |
| `open` | `wine_id`, optional `withdraw` (default `true`), `preservation`, `note`, `opened_at` | `{revision, opened_id, consumption_id, previous, quantity}`; `consumption_id` is `null` without a withdrawal; refused with `quantity_below_zero` when `withdraw` and the stock is 0 |
| `opened_update` | `revision`, `entry_id`, `preservation`, `note` (missing clears), optional `opened_at` (missing keeps) | `{revision}` |
| `opened_finish` | `revision`, `entry_id` | `{revision}`; the stock is not changed |
| `export`, `restore` | format 7 | as before |

- `open` with a withdrawal runs the same code as `adjust` with −1 (reserved, undo, consumption
  entry, `user_id`), then writes the record under the same lock and revision.
- `delete` of a wine removes its records (4.8). `set_quantity`, `import` and `restore` leave the
  records alone, except that `restore` replaces everything.
- **Actions** (`services.yaml`, `__init__.py`):
  - `wine_inventory.list` gets `tags` (a list of texts; all must match, compared like names)
    and `open` (boolean: only wines with an open bottle); every listed wine carries `tags` and
    `open_bottles`.
  - **New `wine_inventory.open`:** the wine by `name` (and `vintage`, `location`) or `wine_id`
    as `adjust` does, optional `withdraw`, `preservation`, `note`; the same ambiguity errors.
  - **New `wine_inventory.finish`:** the same selection; ends the **oldest** open record of the
    wine (`no_open_bottle` when there is none).
  - `adjust` is unchanged.
- **Sensors:** `sensor.wine_inventory_open_bottles` (the number of records; attribute
  `bottles`: up to 10 items `{wine, days, state}`) and `sensor.wine_inventory_open_overdue`
  (records in state `past`, the number to automate on). Both update on every change and at
  00:00:01 like the existing ones. Without records both are 0.
- **Blueprint** `open_bottle_reminder.yaml` next to `drinking_reminder.yaml`: a daily time
  (default 18:00), a phone, a language (English or German) and "Notify on the last day too"; it
  sends "Bottle open for 5 days: {wine}" only when `open_overdue` is above 0, or, optionally,
  when a record is on its last day. No new event types.
- **AI:** `enrich`, `pair`, capture and the AI import never see tags or open records.

### 4.8 Edge cases

| Case | Behaviour |
|:--|:--|
| Open with withdrawal at stock 0 | refused (`quantity_below_zero`); the panel turns the switch off and says "No bottle in stock: recorded without taking it from the stock" |
| Stock falls to 0 or the wine is hidden | a wine with a record stays in the list *All* and the chip *Open* |
| Delete a wine (stock 0) | allowed; its records go with it, the confirmation says so; the archive rule (B.8.8) is not affected: a record is a state, not history, so it never holds an archived wine |
| Restore | replaces the records with those of the file; format below 7: none |
| Undo of the opening | removes the record, restores the stock, the reserved count and the entry as for − (F-73); after finishing the record the undo is gone |
| Several users | the records are shared; `user_id` is stored and shown only when two people appear (F-63, F-64); two users opening at the same moment are two records; edit and finish use the revision and report `conflict` like entries |
| Change of `wine_type` | the hint and the state follow at once (computed, nothing stored) |
| Tag renamed while an editor is open | the editor sees a conflict at *Save*, as for every revision change; the panel reloads and keeps the typed input (B.4) |
| Rename to a tag that exists | merge; a wine that has both keeps one |
| Tag delete | removes it from the catalog and the archive; the wines stay |
| 9th tag, 25th character, comma | refused with the field `tags` named; the panel checks first |
| Restore with a tag list in the wrong order | sorted, not refused (like F-41); duplicates are refused |
| Archived wine and tags | keep their tags (a copy of the wine) and take part in *Manage tags* |
| `opened_at` in the future | refused (F-42) |
| Open record for the wine of another user at the same time | no conflict, relative booking |
| Clock or time zone change | days are recomputed; negative days cannot occur |

### 4.9 Choices behind the filter

**AND or OR.** Every other filter of the list narrows (type AND place AND scope), so chosen
tags narrow too: "for guests" + "white" shows the wines with both. OR ("for guests" or
"gift") is the rarer wish with a handful of tags; if wanted it is a switch *All of them / Any
of them* in the sheet (K-3).

### 4.10 Stages

| Stage | Content |
|:--|:--|
| D1 | Data layer shared by both: `tags` and `opened` in `inventory.py` (validation, caps, stored/restored checks, error keys), migration 1.6 → 1.7, export and restore format 7, the table `OPEN_KEEPING_DAYS`, server tests |
| T1 | Tags server: `create`/`save`, `tag_rename`, `tag_delete`, the action filter `tags`, `translations`, tests |
| T2 | Tags panel: field in editor and add dialog, suggestions, filter sheet and active chips, search, *Manage tags*, `logic.js`, `i18n.js`, stand-in server |
| O1 | Opened server: `open`, `opened_update`, `opened_finish`, `open_bottles` in `list`, undo, delete rule, actions `open` and `finish`, filter `open`, tests |
| O2 | Opened panel: day counting and states, row label, chip *Open*, toast *Mark as open*, editor section, open dialog, midnight refresh, `i18n.js` |
| O3 | Sensors and blueprint, README and release notes, specification (E-18, B.8.12, deviations), mockup, dev-instance check |

D1 first; then T1/O1 on the server and T2/O2 on the panel can run in parallel once the
contract in B.8.12 is written (the way 0.8.0 and 0.9.0 were built).

**Effort.** Tags: M (about 3 days: D1 share 0.5, T1 0.5, T2 1.5, tests and text 0.5). Opened bottle
with the display: M, not S as V-22 says (about 4 days: O1 1, O2 2, O3 1); the S of the idea list
covered only the date and the hint. Together about 7–8 days of work, 4–5 days elapsed with
the server and panel in parallel. The riskiest parts are the row label and chip at 375 px,
and the day counting around midnight.

## 5 Storage

- **Tags** add 30–60 bytes to a typical wine; the worst case (1,000 wines × 8 tags × 24
  characters) is about 230 KB. R-01 says about 50–100 bottles, so a few KB.
- **Open records** are state, not history: at most 50 × about 230 bytes = 12 KB, and normally
  one or two. They are deleted when finished, so the file does not grow by them.
- Both together stay far below the two logs (30,000 entries, about 7.5 MB, measured in
  `docs/history-concept.md` and `docs/acquisition-concept.md`). Each change still writes the
  whole file (about 0.1 s on a Raspberry Pi at the largest estimate); nothing changes in the
  storage.
- A new minor version 7 and one migration; `from_dict` and `parse_export` already run in an
  executor (F-132).

## 6 Not proposed

| Idea | Reason |
|:--|:--|
| Tag colours, a tag registry with settings | A registry needs its own storage, ID and migration for little gain; neutral chips keep R-07. Can follow as an extra field. |
| Predefined tag list only | Needs a settings screen before the first use; free text with suggestions is how storage place, grape and region already work. |
| Bulk tagging of several wines | A selection mode in the list is a bigger change than the whole feature; *Manage tags* covers clean-up. Later if a household wants it. |
| Tags per bottle | Contradicts R-02; a variant has one set. |
| AI proposes tags | Tags are the household's own words ("for Anna"); the AI never sees storage place and reservation either (F-26). |
| Tags in the duplicate key | An invoice names no tags; imports would stop finding the wine (as with the place, B.8.5). |
| Tag pills on every row | Makes the short row long (R-07); the filter and the active chips do the job. Option for later. |
| Statistics by tag, tags on withdrawals | No question from the client; the history stays about bottles and reasons. |
| Open bottle as a state inside the stock (variant A) | Invariants with every change of the stock and a guess in −; see 4.2. |
| Opening as a new withdrawal reason (variant B) | Breaks the three reasons and the statistics; see 4.2. |
| Fill level, pours, glasses (Wine Cellar Manager, Cellarion) | Heavy to use; the client asked for the age. |
| A per-record "keeps N days" override | Two knobs; the table and the note are enough. Fino, Madeira and bag-in-box are left to the user's judgement and the note. |
| Bag-in-box as a wine type | The model has no packaging; a box is a variant of 3,000 ml and gets the hint of its wine type. |
| Rating the bottle on finishing | Needs a link from the record to the consumption entry (entries can be deleted or dropped by the cap); good follow-up. |
| Open count on the dashboard card | The card stays small; the sensors feed HA dashboards. |
| Push notification by the integration itself | The blueprint plus the sensor use the household's own devices. |
| Temperature-aware hints (fridge sensor) | Out of scope (V-23). |

## 7 Decisions for the client

| No. | Question | Options | Recommendation |
|:--|:--|:--|:--|
| K-1 | Kind of tags | (a) free text per variant with suggestions, (b) a registry with colours, (c) only a fixed list | **(a)** |
| K-2 | Limits | 8 tags per wine, 24 characters, no comma, no global limit | **Yes** |
| K-3 | Filter logic with several tags | (a) all of them, (b) any of them, (c) a switch | **(a)** now; (c) if the client asks |
| K-4 | Where tags show | (a) editor, filter sheet, active chips, search; (b) also pills on rows | **(a)** |
| K-5 | Name | English *Tags*; German *Tags* or *Schlagwörter*. Home Assistant uses "tag" for NFC tags and "label" for its own labels; neither clashes technically, but *Labels* and *Etiketten* (wine label) are best avoided | **Tags** in both languages (short on a phone); *Schlagwörter* if the client prefers German |
| K-6 | Maintenance | *Manage tags* in ⋮ with rename and delete everywhere; no bulk tagging | **Yes** |
| K-7 | Model of an open bottle | (a) independent record, optionally with a normal withdrawal, (b) a state inside the stock, (c) a new withdrawal reason | **(a)**, with the recorded deviation from R-02 |
| K-8 | Default of *Open a bottle* | (a) takes one bottle out of the stock (a `drunk` withdrawal), (b) only records it | **(a)**; (b) by a switch, and by *Mark as open* in the toast after − |
| K-9 | Several open bottles of one wine, and the limit | any number, 50 in all, refused beyond | **Yes** |
| K-10 | Keeping hints | the table of 4.4 (type plus resealed/gas), states *fresh*, *last day*, *past*, no per-record override | **Yes**; the client confirms the numbers, in particular *orange*, *dessert* and *fortified* |
| K-11 | Notifications | (a) sensors `open_bottles` and `open_overdue` plus a blueprint, (b) sensors only, (c) none | **(a)**, built last (O3) and dropped first if time is short |
| K-12 | Where the open bottle shows | row label, scope chip *Open* that also lists wines at stock 0, "{n} open" under the bottles tile, editor section; card unchanged | **Yes** (a recorded exception to B.5.1) |
| K-13 | Release | both in 0.11.0 with one migration (minor 7, format 7), stages D1, T1/T2, O1/O2, O3; the open bottle may be released first (0.11.0) and tags a minor later only if the work grows | **Both together** |

## 8 Sources

- InVintory: invintory.com/help/your-collection/how-to-manage-tags/ (create, colour, rename,
  delete, 10-tag limit of the free plan, bulk, filter, CSV); intercom.help/invintory/en/articles/5160285-what-are-tags-and-how-should-i-use-them
  and invintory.com/blog/cellar-organization-framework-tags-sections-and-naming-rules-that-scale-to-large-collections/
  (search snippets); apps.apple.com/app/id1434754695 (App Store listing).
- CellarTracker: support.cellartracker.com/article/109-lists (Lists);
  support.cellartracker.com/article/32-what-can-be-tracked;
  cellartracker.com/forum/printable.asp?m=19180 (2008 thread on tagging in the bottle note);
  feedback.cellartracker.com/b/dvdklpm9/feature-ideas/new-app (request for tags).
- Wine Cellar Manager (Teck Apps): apps.apple.com/us/app/id1499103092 (open bottles with date and fill level;
  categories and attributes).
- VinoCell: apps.apple.com/app/id521577043; Vivino: vivino.com/app (cellar organisation).
- Sip: apps.apple.com/app/id6444360091 and Cellared: apps.apple.com/gb/app/cellared/id6761025292
  (open bottles with a preservation system; search summaries, the pages could not be read).
- Cellarion: github.com/jagduvi1/Cellarion, `backend/src/models/Bottle.js` (`openedAt`,
  `preservationMethod`, `pours`, `openBottleNotifiedAt`; no tags);
  community.home-assistant.io/t/wine-cellar-integration-for-cellarion/1016879.
- Home Assistant wine projects: community.home-assistant.io/t/wine-tracker-home-assistant-app-add-on/989021;
  xenofex7.github.io/ha-wine-tracker; github.com/EdLeckert/wine-cellar. Tessvine and HomeCave:
  nothing readable on tags or open bottles found.
- Keeping times: winefolly.com/tips/how-long-does-an-open-bottle-of-wine-last/ (by type, box
  wine, fortified 28 days); coravin.com/blogs/community/how-long-does-wine-last-once-opened
  (table with and without Coravin); coravin.com/pages/non-brand-how-long-does-wine-last;
  saq.com/en/testing-out-wine-preservation (tasting after 30 hours, 4 and 9 days);
  jancisrobinson.com/articles/coravin-the-pros-and-cons; wineberserkers.com/t/how-long-coravined-wine-last/128284
  (anecdotes). decanter.com/learn/advice/putting-wine-fridge-ask-decanter-296127/ could not be
  read by the fetch tool and is not used for figures.
- Tag input and suggestions: baymard.com/blog/autocomplete-design (too many suggestions cause
  choice paralysis); skills.sh/thedaviddias/ux-patterns-for-developers/tag-input (the tag input
  pattern: Enter or comma commits, Backspace removes the last tag). No source compared free
  and predefined tags directly; the proposal rests on how this integration's other free-text
  fields work.
- Internal: `docs/specification.md` (R-02, B.3, B.5.1, B.5.5, B.6, B.8.5, B.8.7 to B.8.10,
  F-25, F-26, F-37, F-41, F-42, F-47, F-63, F-64, F-73, F-74, F-92, F-132, F-134, F-135, F-155),
  `docs/feature-ideas.md` (V-20, V-22), `docs/acquisition-concept.md`, `docs/history-concept.md`.

## 9 Tests and acceptance

**Server tests (`pytest`), each seen to fail under the mutation that removes what it guards:**

- Tags: validation (count 8, length 24, comma, control and format characters, duplicates by
  comparison key, first spelling wins, sorted storage), `create` and `save` (missing keeps,
  full list replaces, `null` is `text_required`/`tags_list_required`), `import` and `enrich`
  refuse `tags`, `tag_rename` (merge, unknown tag, revision conflict, archive included),
  `tag_delete`, the action `list` with `tags` (AND) and `open`.
- Opened: `open` with and without withdrawal (stock, reserved clamp, consumption entry, user),
  stock 0, `opened_update` and `opened_finish` (conflict, not found), cap 50 with the refusal,
  `delete` removes records and does not touch the archive rule, `restore` and export
  round trip, the keeping table by type and `gas`, the state at 0, `max`, `max + 1` days, the
  day count across midnight and daylight saving in a non-UTC zone (use the frozen clock of
  the HA tests), the sensors and their midnight update, the actions `open` and `finish`
  (ambiguity, oldest record).
- Undo: of the opening (record removed, stock back), carried along after `opened_update`, ended
  by `opened_finish`.
- Storage: migration 1.5 → 1.7 and 1.6 → 1.7 give `tags: []` and `opened: []`, 1.8 is refused
  (F-25); formats 1 to 6 restore with the defaults; a `tags` key in format 5 is refused.
- Translations: the panel's texts for the new keys exist in both languages (the test of
  F-163/F-124 compares them with `translations/en.json`).

**Panel tests (the stand-in server and a scripted connection, F-166):** `filterWines` with tags
(AND, search, dropped unknown tag), `usedValues` for tags, form validation, the day-count
function with a fixed clock (0, 1, n, the three states, midnight re-render), the *Open* scope
(wines at stock 0 listed, longest-open first), the toast *Mark as open* and its undo, merge
after `tag_rename`, the manage dialog texts in both languages, no horizontal overflow at 375 px.

**Acceptance in the dev instance (`compose.yaml`):**

1. Update 0.9.0 → 0.11.0 with the data of the test stock: no data lost; the export before and after
   restores; the file has `tags` and `opened`.
2. Tags: give three wines "for guests", two "gift"; the suggestions show them; filter by one, by
   two (AND), remove a chip under the search; search by a tag; rename "gift" to "gifts" and see all
   wines change; merge into an existing tag; delete a tag and read the count in the dialog;
   a ninth tag and a comma are refused; German UI texts are right.
3. Open: open a bottle from the editor with the withdrawal (stock −1, an entry in the
   history), then *Undo* (stock back, no record); − and *Mark as open*; backdate a record to
   6 days ago for a red wine and see "past its usual time" and the colour; the same with *With
   gas* shows "up to about 4 weeks"; a sparkling wine at 2 days is on its last day at 3; the *Open*
   chip and its count; the last bottle opened at stock 0 stays in *All*; *Finished* removes it.
4. Day change: set a record to open "yesterday" and check the label at local midnight (change
   the browser clock or wait in the dev instance); the sensors update at 00:00:01.
5. Blueprint: import it, set the time to now, see the notification only when a record is `past`.
6. Actions: call `wine_inventory.open` and `finish` from Developer tools by name; the ambiguity
   message mentions vintage and place.
7. Two browser sessions as two users: both open bottles, both see both records; a
   stale save reports `conflict`.
8. Restore of the old format 6 export and of a 0.11.0 export; a corrupt `opened` list gives a
   readable error in German and English.
9. Phone width 375 px: toast with three buttons, chips row, editor sections, the open dialog.

## 10 Conflicts with the specification

These are not decided; they need an entry in the specification (E-18, B.8.12) once the client agrees:

1. **R-02 and the non-goal "single bottles" (B.1):** an open record is a single bottle; the
   exception "a short-lived record of an open bottle" must be written down (4.2).
2. **B.5.1** (stock 0 hides a wine from the active list): a wine with an open record stays
   listed (4.6).
3. **B.6** (the filter chips *All, Priority, Ready, Catalog*): a fifth chip *Open*; the tag
   filter joins the filter sheet.
4. **B.5.5** (what can be undone) gains the opening; B.3 (the list of fields) gains `tags`;
   B.4's data format and B.8.10's "format 6" give way to format 7.
5. The sentence in B.1 stage 1 "two sensors" is already out of date (three exist); two more come
   with K-11.
6. V-22 is rated effort S and V-20 M in `docs/feature-ideas.md`; with the display of the open time
   V-22 is M. The row of the idea list should be updated when the concept is accepted.

# At the shelf: scan to take, what to open, stocktake, serving hints – concept (draft, 2026-12-09)

Status: decided by the client on 2026-12-09 (E-21) with the recommendations K-1 to K-13. The
binding contract is B.8.14 of the specification, which wins where this draft differs.
Planned as 0.14.0 (V-27, V-30), 0.15.0 (V-26) and 0.16.0 (V-29).

## 1 Goal

The released features cover what is in the cellar and when to drink it. What is still slow
is the moment at the shelf:

- **Which bottle tonight?** Today the answer is the *Priority* filter (one sort order, the same
  wines every evening) or *What goes with …?*, which needs a dish and an AI call.
- **Booking the bottle in hand.** Today: open the panel, search, find the right vintage, tap −.
  With gloves, in a dim cellar, on a phone, that is the slowest step (R-07).
- **Keeping the stock true.** Bottles taken without booking drift the numbers apart. The only
  fix today is the count correction per wine in its quantity dialog.
- **How to serve it.** Temperature, decanting and glass are looked up elsewhere.

The four proposals answer these four moments. Three of them change no stored data; the
stocktake adds one field per wine and is the last schema change planned before 1.0.0 (E-20).

## 2 What exists today (0.13.0)

- **Photo capture** (`analyze` with `images`, B.8.3): one or two label photos, scaled down in
  the browser (`photo.js`, F-16), sent to the AI Task entity, never stored (E-04). A photo is
  one bottle: only the first item counts (F-146). Each item carries `match_wine_id` and
  `match_kind` (`exact`, `similar`) from the wine resolver (`identity.py`, `resolve_wines`).
  `similar` gives a match only when exactly one wine qualifies; with several vintages in stock
  and no vintage read, the result is "new wine". Local Ollama answers in about 8 s per photo
  (spike S-1).
- **Withdrawal:** `adjust` with −1, reason `drunk` by default, toast with *Undo*, *Reason* and
  *Mark as open* (B.8.7, B.8.12). **Open dialog** (`open-dialog.js`, command `open`).
- **Priority** (B.5.3): past window, soon, ready, keep, unknown; within a status by earliest
  end, then name (`priority_sort_key` in `drinking.py`). Reserved bottles are left out of the
  priority counts (B.8.9).
- **Consumption log** (B.8.7): every withdrawal with time, count, reason, rating and user.
- **Count correction** (`set_quantity`, B.5.1): sets the quantity, checks the revision (B.4),
  writes no log entry (B.8.7, B.8.10) and can be undone (B.5.5).
- **Storage place** (`location`, E-09): free text per variant, suggestions from the places in
  use, a filter in the filter sheet.
- **Keeping hints of opened bottles** (B.8.12): a local table by wine type and preservation,
  rules of thumb, "Taste before serving." No AI.
- **Temperature unit:** the climate block already converts between °C and °F by Home
  Assistant's unit (`climate.js`).
- **Storage:** `Store` minor version 7, export format 7, the oldest read (E-20); the upgrade
  chain in `upgrade.py` has no steps yet.

## 3 Scan to take (V-26)

### 3.1 Flow

1. A camera button in the search field of the Stock view (*Scan a bottle*, *Flasche
   scannen*), and the same entry in the AI menu. Shown only when the primary AI entity reads
   photos (`settings.photo.primary`).
2. The phone camera opens (the same file input as *Photo*), one photo of the front label. No
   back label: the front names the wine, and one photo halves the wait.
3. "Looking for this wine …" with *Cancel* while the AI reads the label (about 8 s locally).
4. The result sheet, by what was found:

| Found | Sheet |
|:--|:--|
| One wine in stock | The wine: name, vintage, producer, place, bottles, drinking status, open bottles, serving hint (V-30). Buttons **Take one** (−1, reason *drunk*, the usual toast with *Undo*, *Reason* and *Mark as open*), **Open** (the open dialog), **Details** (the editor). |
| Several wines | A short list, best first: same vintage before other vintages, wines in stock before zero stock. A tap shows the sheet above. |
| Only zero stock or nothing | "Not in your stock." **Add** (the import preview with the recognized wine, as *Photo* does today) and **Search** (the search field filled with the recognized name). |
| Not a label (`not_a_label`) | The existing message, with *Try again*. |

Nothing is booked without a tap: the AI answer is untrusted (B.7), and a single match can
still be the wrong vintage.

### 3.2 Finding the candidates

The scan needs more than the one `match_wine_id` of the capture: with three vintages of the
same wine in stock and no vintage on the photo, the capture says "new wine", but the scan
should offer the three.

- `analyze` with `images` adds `candidates` to its one item: up to 5
  `{wine_id, kind, same_vintage}`. The capture ignores the field; `match_wine_id` and
  `match_kind` stay as they are.
- Kinds, best first: `exact` (duplicate key), `similar` (same words in name and producer, any
  vintage and any bottle size), `partial` (all words of the recognized name in the wine's
  name and producer, the resolver's partial mode of 0.12.5). Within a kind: same vintage
  first, then stock > 0 before zero stock, then the catalog order.
- The archive is never searched: an archived wine is not in the cellar.
- The AI sees nothing new: the matching runs on the server after the answer, as today.

### 3.3 What stays

AI entity, fallback only after confirmation naming the entity (E-03, F-19), the 60 s timeout,
the photo limits (F-16), no storage of photos (E-04), write permission for `analyze`. No
barcode (B.1). No new storage.

## 4 What shall we open? (V-27)

### 4.1 Flow

- A button **What shall we open?** (*Was machen wir auf?*) next to *What goes with …?* below
  the summary, shown when at least one bottle is in stock. Unlike *What goes with …?* it
  needs no AI entity.
- A sheet with three wines, each with vintage, producer, place, bottles, status, serving hint
  and one or two reasons; a tap opens the scan sheet's view of that wine (*Take one*, *Open*,
  *Details*).
- Above them, while a bottle is open and not past its time: "Still open: Riesling Kabinett,
  2 days." (the open bottles first, B.8.12).
- **Narrow it:** chips for the wine type (*Red*, *White*, *Sparkling*, …, only the types in
  stock) and the tags in use (for example "for guests"); a choice narrows at once.
- **Show others:** the next three, without the ones already shown. After all candidates:
  "That is all that is ready."

### 4.2 The rules (local, no AI)

Candidates: wines with at least one bottle that is not reserved, status `past_window`,
`due_soon`, `ready` or `unknown`. `too_early` is never suggested; wines with an open bottle
are not suggested again (the open bottle is shown above instead).

Order, each step breaking the ties of the one before:

1. Status: `past_window`, `due_soon`, `ready`, `unknown` (as B.5.3).
2. **Not recently:** wines of which a bottle was taken as *drunk* in the last 30 days, and
   wines of the same wine type and grape as a bottle drunk in the last 7 days, go to the end of
   their status group.
3. Earliest end of the window; no window last.
4. More free bottles first (a wine with 6 bottles can spare one).
5. Name.

**Variety in the three:** the three come from the order above, but a wine with the same wine
type and grape as one already chosen is skipped as long as other candidates are left.

**Reasons** (codes in the result, words in the panel): "Past its window since 2024", "Window
ends 2026", "Ready since 2021", "No drinking window", "Last opened 5 months ago", "Not opened
yet", "6 bottles left".

### 4.3 Server and action

- WebSocket `suggest` (read permission, as `list`): `count` 1–5 (default 3), optional
  `wine_type`, `tags` (all must match), `location`, `exclude` (up to 50 wine IDs). Result
  `{as_of_year, open, suggestions}`: `open` lists the open bottles in state `fresh` or
  `last_day`; each suggestion is
  `{wine_id, status, drink_from, drink_until, free_bottles, last_drunk_at, reasons}`.
- Action `wine_inventory.suggest` with the same fields and a response
  (`SupportsResponse.ONLY`, as `list`); each suggestion also carries name, producer, vintage
  and place, so a script, a notification or a later Assist sentence (V-16) can read it.
- The rules live in a pure module (`suggest.py`), tested without Home Assistant.
- The card stays as it is (section 7).

## 5 Stocktake (V-29)

### 5.1 Flow

1. ⋮ → **Stocktake** (*Inventur*), for everyone allowed to book.
2. **Choose a place:** each place in use with its wines in stock and when it was last counted
   ("counted 4 months ago", "not fully counted"); *Without place*; *All places*. A place not
   counted for more than 180 days is marked.
3. **Count:** the wines of that place with stock, by name. Each row: name, vintage, producer,
   the expected bottles, a stepper preset to that number and a **✓** button. ✓ saves the row
   at once: unchanged ("6 ✓") or corrected ("6 → 5 ✓"). A switch *Show empty ones too* lists
   the zero stock of that place. *Add a wine* at the end opens the add dialog with the place
   filled in, for a bottle found that is not listed.
4. **Finish:** "11 of 12 counted · 2 corrected (−3 bottles, +1 bottle)". Rows not counted stay
   as they were. Leaving halfway keeps what was saved.

A bottle that turns out to be in another place is moved in its editor (*Details* in the
row); the stocktake does not move bottles.

### 5.2 Data (`Store` minor version 8, export format 8)

- New wine field **`counted_at`**: `null` or a UTC time, set by the server when the wine is
  counted, never by `create`, `save` or an import; after `updated_at` in `STORED_FIELDS`, in
  `wines` and `archive`. Copied by nothing (*Add as new vintage* starts with `null`).
- "Last counted" of a place is computed, never stored: the oldest `counted_at` of its wines in
  stock; `null` (not fully counted) when one of them was never counted. A place that is
  renamed or a wine that moves needs no extra data.
- Upgrade step 7 → 8 in `upgrade.py`: adds `counted_at: null` to every wine and archived wine,
  for storage and restore alike. Restore reads formats 7 and 8; export writes 8. Going back to
  0.13.x after the update is not supported (it refuses minor version 8 with the repair issue,
  the file untouched); the release notes say so and advise an export first.

### 5.3 Command

- WebSocket **`count`** (write permission): `wine_id`, `quantity` (0–1,000), `expected` (the
  quantity the user saw). If the stock is not `expected`, the answer is `conflict` with key
  `count_changed` and placeholder `quantity` (the stock now); the row shows the new number
  and waits for ✓ again. Otherwise it sets the quantity and `counted_at` to now in one change.
  Result `{revision, wine_id, quantity, undo: true}`.
- Why `expected` instead of the revision (B.4): a household books while one person counts; a
  booking of another wine must not stop every row. The check is exactly what matters: the
  number the user confirmed.
- A correction writes no log entry, as `set_quantity` (B.8.7, B.8.10): a stocktake difference
  has no known reason. A reservation above the new stock is clamped as for every booking.
- **Undo** (B.5.5): the user's last count can be undone like `set_quantity`, restoring the
  quantity and the earlier `counted_at`.
- `list` carries `counted_at` per wine; export and restore carry it; the diagnostics add
  the count of wines ever counted, without times.

## 6 Serving hints (V-30)

### 6.1 Where they show

One line in the editor's drinking section, in the scan sheet (V-26), in the suggestions
(V-27) and in the open dialog: "Serve at 16–18 °C · decant about 1 hour · Bordeaux glass".
In °F when Home Assistant uses °F. Marked as a rule of thumb, like the keeping hints.

### 6.2 The table (local, no AI)

The **style** comes from the wine type and, for red and white, from the grape field (a fixed
list of grape names, compared like the duplicate key, B.5.2); the **age** is the local year
minus the vintage, unknown without a vintage.

| Style | Grapes (examples, the full list in the contract) | Temperature | Glass |
|:--|:--|:--|:--|
| Sparkling | – | 6–8 °C; 8–10 °C from 8 years | Tulip or white wine glass |
| White, light | Riesling, Sauvignon Blanc, Silvaner, Müller-Thurgau, Grüner Veltliner, Albariño, Muscadet | 7–10 °C | White wine glass |
| White, full | Chardonnay, Viognier, Weißburgunder, Grauburgunder, Sémillon, Marsanne; or any white from 8 years | 10–13 °C | Large white wine glass |
| White, other | – | 8–11 °C | White wine glass |
| Rosé | – | 8–10 °C | White wine glass |
| Orange | – | 12–14 °C | Large white wine glass |
| Red, light | Pinot Noir, Spätburgunder, Frühburgunder, Gamay, Trollinger, Vernatsch, St. Laurent, Zweigelt | 14–16 °C | Burgundy glass |
| Red, full | Cabernet Sauvignon, Syrah, Nebbiolo, Malbec, Tempranillo, Aglianico, Tannat, Mourvèdre, Primitivo | 16–18 °C | Bordeaux glass |
| Red, other | – | 15–17 °C | Red wine glass |
| Dessert | – | 8–11 °C | Small dessert wine glass |
| Fortified | Fino and Manzanilla (in the name): 7–9 °C | 14–18 °C | Small port or sherry glass |
| Other, unknown | – | no hint | – |

**Decanting:**

| Case | Hint |
|:--|:--|
| Red, full, younger than 8 years | Decant about 1 hour before |
| Red, full or other, 8–14 years | Open about 30 minutes before |
| Red, 15 years or older; fortified with "vintage port" in the name | Decant shortly before serving and leave the sediment |
| Everything else | none |

The numbers are rules of thumb. Checked on 2026-12-09 against three sources (section 10):
they agree on the order (sparkling coldest, then whites, light reds, full reds) and differ by
2–4 K at the edges. Light whites (7–10 °C), full reds (16–18 °C) and sparkling (6–8 °C, within
6–10 °C) match; full whites (10–13 °C) are at the cool end (Jancis Robinson: 12–16 °C); light
reds (14–16 °C) follow Liebherr (about 14 °C, Spätburgunder 16 °C), Jancis Robinson serves them
cooler (10–12 °C). A second check the same day covered the rest: Fino 4–10 °C depending on the
source (7–9 °C kept), Sauternes and other sweet wines 6–11 °C (8–11 °C kept), ruby and vintage
port 15–18 °C (the fortified row raised to 15–18 °C), tawny 13–16 °C (a row of its own in the
contract). The client confirms or changes the numbers (section 8).

### 6.3 Where it is computed

In the panel only (`frontend/src/serving.js`, pure, tested with `npm test`): nothing is
stored, nothing goes to the server or the AI, and `list` does not grow. If V-16 later wants
to say it aloud, the table moves to the server then.

## 7 Not proposed

| Idea | Reason |
|:--|:--|
| Booking straight from a single scan match | The AI answer is untrusted (B.7); a wrong vintage would book silently. |
| Scanning several bottles in one photo for the stocktake | A photo is one bottle (F-146); counting by hand is faster for 5–20 bottles per place. |
| An AI reason for *What shall we open?* | Costs an AI call and 10 s for a sentence the rules can say; *What goes with …?* stays the AI path. |
| The suggestion on the dashboard card | The card is read-only and small; a script with the action `suggest` can put it on any dashboard or in a notification. Possible later. |
| A consumption entry for a stocktake difference | The reason is unknown; the statistics would count bottles as drunk that may have been given away or never existed. |
| A notification "place not counted for 6 months" | Low urgency; the mark in the place list is enough. |
| Serving temperatures from the cellar climate ("take it out 20 minutes before") | Depends on room and bottle; a guess dressed as a number. |

## 8 Decisions for the client

| No. | Question | Options | Recommendation |
|:--|:--|:--|:--|
| K-1 | Entry of the scan | (a) camera button in the search field and an entry in the AI menu, (b) only the AI menu | **(a)** |
| K-2 | Photos per scan | (a) front label only, (b) front and optional back as in *Photo* | **(a)** |
| K-3 | Candidates | `candidates` (up to 5) in the `analyze` answer for photos, any vintage and bottle size, same vintage and stock first; archive never | **Yes** |
| K-4 | Booking from the scan | (a) always a tap on *Take one* or *Open*, (b) book at once on one exact match | **(a)** |
| K-5 | Suggestion rules | the order and the variety rule of 4.2, without AI | **Yes** |
| K-6 | Where the suggestion shows | (a) panel and action `suggest`, (b) also the card | **(a)** |
| K-7 | Data of the stocktake | (a) `counted_at` per wine, the place's date computed, (b) a stored date per place | **(a)** |
| K-8 | Check of a count | (a) `expected` quantity per wine, (b) the revision as `set_quantity` | **(a)** |
| K-9 | A lower count | (a) correction only, no log entry, (b) a withdrawal with reason *other* and the note "Stocktake" | **(a)** |
| K-10 | Mark of a place not counted | after 180 days, only in the stocktake's place list | **Yes** |
| K-11 | Serving table | the table and decanting rules of 6.2; the client confirms or changes the numbers | **Yes**; fortified, Fino and dessert checked against a source before the contract |
| K-12 | Where serving hints are computed | (a) in the panel, (b) on the server with the values in `list` | **(a)** |
| K-13 | Releases | (a) 0.14.0 *What shall we open?* and serving hints (no AI, no storage), 0.15.0 scan to take, 0.16.0 stocktake with format 8; (b) all four in one release | **(a)**: each small, the schema change alone |

## 9 Tests and acceptance

**Server (`pytest`):** `candidates` (exact, similar across vintages and sizes, partial, order,
limit 5, archive left out, stock before zero stock, the capture's `match_wine_id` unchanged);
`suggest` (each rule step alone with a frozen clock, the variety rule, reserved and
`too_early` left out, open bottles, `exclude`, filters, the action's response); `count`
(unchanged, corrected, `count_changed`, reservation clamp, no log entry, undo of quantity and
`counted_at`, permissions); the upgrade step 7 → 8 for storage and restore, format 8 round
trip, minor version 9 refused (F-25).

**Panel (`npm test`, the stand-in server, shared contract cases):** the scan sheet for one,
several and no candidates; the suggestion sheet with chips and *Show others*; the stocktake
rows, the conflict on a changed stock and the summary; the serving table for every style
and age bound, °C and °F; German texts; no horizontal overflow at 375 px.

**Development instance:**

1. Scan a printed label of a wine in stock with three vintages: three candidates, same vintage
   first; *Take one* books −1 with the toast; *Undo* puts it back.
2. Scan a label not in stock: *Add* opens the import preview, *Search* fills the search field.
3. *What shall we open?* with a wine drunk yesterday: it is not among the first three; a tag
   chip narrows; an open bottle shows above.
4. The action `wine_inventory.suggest` from Developer tools returns three wines with names.
5. Stocktake of one place in two browsers: the second user books a bottle of a wine in that
   place before its row is confirmed; the row shows `count_changed` with the new number.
6. Update 0.15.0 → 0.16.0 with the test stock: `counted_at` is `null` everywhere, the export is
   format 8 and restores; a format 7 export restores too.
7. Serving hints of a young Barolo, an old Bordeaux, a Riesling Kabinett, a Champagne and a Fino
   in German and English, and in a °F instance.

## 10 Sources

- Serving temperatures: vinetur.com/en/20261105110477/not-icy-not-lukewarm-the-quick-guide-to-serving-wine-better.html
  (light whites 7–10 °C, full whites 10–13 °C, light reds 13–15 °C, medium and full reds
  15–18 °C); jancisrobinson.com/learn/drinking-wine/how-to-serve-wine (light aromatic whites
  8–12 °C, full whites 12–16 °C, light reds 10–12 °C, above about 20 °C aromas suffer);
  liebherr.com/en-gb/fridges-freezers/freshmag/wine/wine-drinking-temperature-8279066 (light
  reds about 14 °C, Spätburgunder 16 °C, structured reds 18 °C, dry whites and Champagne 8 °C);
  winefolly.com/tutorial/white-red-wine-temperature/ (reds 15–20 °C). Read as search
  summaries on 2026-12-09.
- Fortified and sweet wines: thedrinksbusiness.com/?p=727892 (Fino 4–7 °C);
  decanter.com/learn/serve-fortified-wines-sweet-wines-449410/;
  thewinesociety.com/discover/wine-basics/serve-store-taste/does-serving-temperature-matter
  (Sauternes 8–10 °C); winewithseth.com/winewiki/serving-temperature-by-wine-type/ and
  invintory.com/blog/wine-serving-temperature-guide-by-style/ (Fino 7–9 °C, vintage and ruby
  port 15–18 °C, tawny 13–16 °C, Sauternes 6–11 °C). Read as search summaries on 2026-12-09.
- Internal: `docs/specification.md` (B.3 to B.6, B.7, B.8.3, B.8.7, B.8.9, B.8.10, B.8.12,
  E-03, E-04, E-07, E-20, F-16, F-19, F-25, F-146), `docs/roadmap.md` (V-26 to V-30),
  `identity.py`, `ai.py`, `drinking.py`, `model.py`.

## 11 Conflicts with the specification

To be written into the specification with E-21 once the client agrees:

1. **B.4** (corrections send the revision): `count` checks the expected quantity instead (5.3).
2. **B.3** gains `counted_at`; B.8.12's format 7 gives way to format 8, the first step after
   E-20.
3. **B.6** (header and buttons): a camera button in the search field, a second button below the
   summary, *Stocktake* in ⋮.
4. **B.8.3** (`analyze`): `candidates` for photos.
5. **E-07** ("no local rule engine") was about drinking windows; the suggestion rules and the
   serving table are local rules too, but they store nothing and set no field. The decision
   should say so.

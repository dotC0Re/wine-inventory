# Consumption history – concept (draft, 2026-12-07)

Status: decided by the client on 2026-12-07 with the recommendations H-1 to H-5 (E-14).
The binding contract is B.8.8 in the specification; this document keeps the research and
the measurement.

## 1 Goal

The client wants a history: wines that were drunk, gifted or otherwise used up must be
findable separately from the stock, also long after they left it, ideally as a timeline.
The history is meant to be kept. That raises the question whether the current storage
(one `Store` file, B.4) is sufficient and from how many entries it reaches its limits.

## 2 What the consumption log already does (0.6.0, B.8.7)

- Every withdrawal writes an entry `{id, wine_id, at, count, reason, note}`.
- The editor lists the entries of one wine; there is no view across all wines.
- Gaps for a history:
  1. **Deleting a wine deletes its entries.** A wine at 0 stays in the catalog, but once
     the user tidies up the catalog, its history is gone.
  2. **No value at the time of withdrawal.** Statistics such as "value drunk in 2026"
     would use today's value of the wine, which may change or be removed.
  3. **The date is the booking time.** A bottle booked a day late cannot be dated back.
  4. **At 5,000 entries the oldest is dropped silently.** Fine for a log, wrong for an
     archive the client wants to keep.
  5. **`consumption` always sends the whole log.** Fine for one wine in the editor, too
     much for a timeline of many years on a phone.

## 3 How other cellar apps do it (research 2026-12-07)

| App | What they do | Source |
|:--|:--|:--|
| CellarTracker | A separate "consumed" record per removed bottle, editable afterwards (date, size). Clearing the current stock keeps the history; "remove without adding to consumption history" exists for mistakes. Users asked for the consumption date in the report, which was missing. | support.cellartracker.com, article "Clearing out your cellar"; feedback.cellartracker.com |
| InVintory | *Past Bottles*: a permanent archive of every removed bottle with reason (consumed, gifted, other), tasting notes and the bottle's details, the same search and filters as the stock, CSV export, "year in review" insights. A separate activity feed logs every movement. *Delete* removes for good, *Consume* keeps the history. | invintory.com blog "Past Bottles"; help.invintory.com (partly from search snippets) |
| Cellarion (open source, has a HA integration) | The bottle record itself changes status (`drank`, `gifted`, `sold`, `other`) with `consumedAt` (editable, back-dating), `consumedLoggedAt`, `consumedNote` and a rating after drinking; undo within 2 days. History refers to the wine definition, no copy. | github.com/jagduvi1/Cellarion, `backend/src/models/Bottle.js` |
| Vivino, VinoCell, HomeCave | No usable documentation found. | – |

Patterns worth taking over:

- History is an archive, not a side effect: deleting from the stock must not delete it.
- One reason list with a filter on it (we have *drunk*, *gifted*, *other*).
- Two times: when it was booked, and when it happened (editable).
- The same search and filters as the stock; a view by time.
- Optional rating and note after drinking (later stage).

To avoid: history lost together with catalog data; no date in the history; mistakes that
leave "phantom" entries (we have undo and *Delete entry*).

## 4 Proposed variant

### 4.1 Data (`Store` minor version 4)

- **Archive instead of delete.** A new top-level list `archive` holds wines removed from
  the catalog that still have entries (same fields as a wine, quantity 0). Deleting a wine
  with entries moves it there ("remove from the catalog, keep the history"); the
  confirmation offers "delete including history" as the second choice. A wine without
  entries is deleted as today. When its last entry is deleted, an archived wine goes too.
  Archived wines are not in `list`, the summary, the sensors, the duplicate check or the
  AI context. Every `wine_id` of the log points to a wine or an archived wine.
- **Value per entry.** Entry field `value_cents` (per bottle, copied from the wine at the
  withdrawal; `null` if unknown). The migration fills it from the current value.
- **Editable date.** `consumption_update` accepts `at` (not in the future); the log stays
  sorted by `at`. The booking time is not kept separately; undo is unaffected.
- **Higher cap, no silent loss.** At most 20,000 entries (section 5). From 18,000 a repair
  issue advises an export; at the cap the oldest entry is still dropped so a withdrawal
  never fails.
- Export format 4: as 3 plus `archive`. Restore reads 1 to 4.

Why an archive and not a copy of the wine in every entry (the research suggestion): a copy
would double the size of every entry, and a corrected name would not reach the history. The
archive keeps one record per wine and changes nothing while the wine is in the catalog.

### 4.2 Server

| Command | Payload | Result |
|:--|:--|:--|
| `history` | optional `year`, `reason`, `query` (wine name, producer, note), `before` (cursor), `limit` (default 100, at most 500) | `{revision, entries, next, totals}`: entries newest first, each with a short wine block (`name`, `producer`, `vintage`, `vintage_kind`, `wine_type`, `bottle_size_ml`, `archived`); `next` is the cursor for older entries; `totals` per reason (bottles, value) for the whole filtered set |
| `consumption_update` | as before, plus optional `at` | `{revision}` |
| `delete` | as before, plus optional `with_history` | as before; without it a wine with entries is archived |

`consumption {wine_id}` for the editor stays as it is. Reading `history` needs a signed-in
user, like `consumption`.

### 4.3 Panel

- **Switch in the header: *Stock | History* (*Bestand | Historie*).** The history is its own
  view with its own list, not a fifth chip; the URL keeps the view (`?view=history`) so the
  Companion app can link to it.
- **Top:** tiles for the chosen year: bottles drunk, gifted, other, and the value. Below a
  search field (wine, producer, note), chips *All / Drunk / Gifted / Other* and a year
  choice.
- **Timeline:** grouped by month with a sticky header ("December 2026 · 5 bottles"); each
  row shows the day, the bottle symbol in the type colour, wine and vintage, count, reason
  and note; an archived wine is marked "no longer in the catalog". Older months load when
  scrolling (`next`).
- **Tap an entry:** the reason dialog as today, plus the date; *Go to wine* when it is still
  in the catalog; *Delete entry*.
- The editor keeps its *Consumed* section and gets a link to the history filtered to this
  wine.

### 4.4 Stages

1. **H1 – data and server:** archive, `value_cents`, editable date, cap 20,000 with
   repair issue, `history`, export 4. Small and testable on its own.
2. **H2 – history view:** switch, tiles, search, filters, timeline with paging, date in the
   reason dialog.
3. **H3 – extras, only if wanted:** rating after drinking (1–5), bottles per month as a
   small chart above the timeline, CSV export of the history, a sensor "bottles drunk this
   year".

## 5 Is the storage sufficient?

### 5.1 How it works today

All data (wines and log) are one JSON file in `.storage`, written by Home Assistant's
`Store`. Every change copies the stock, serializes the whole file in the event loop
(orjson, indented) and writes it atomically with fsync in a worker thread. A start reads
the file in a worker thread and validates every wine and entry in the event loop. The file
is part of every Home Assistant backup.

### 5.2 Measurement

`scripts/bench/storage.py`, 200 wines, synthetic entries (every fourth with a note), test
container on a desktop PC (x86, Docker on Windows), Home Assistant 2026.10. Times in ms,
best of three:

| Entries | File KiB | Copy | Serialize | Write + fsync | Parse | Validate | Full `consumption` answer | RAM MiB |
|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| 0 | 139 | 0.0 | 0.1 | 8.1 | 0.4 | 2.6 | 0.0 ms, 0 KiB | 0.1 |
| 1,000 | 386 | 0.2 | 0.2 | 6.9 | 1.0 | 8.0 | 0.2 ms, 175 KiB | 0.4 |
| 5,000 | 1,375 | 1.0 | 0.9 | 8.8 | 3.6 | 26.3 | 0.9 ms, 874 KiB | 1.5 |
| 10,000 | 2,610 | 2.5 | 1.5 | 8.9 | 6.6 | 47.7 | 1.9 ms, 1,749 KiB | 2.8 |
| 20,000 | 5,082 | 5.2 | 3.0 | 9.9 | 13.5 | 94.7 | 4.2 ms, 3,498 KiB | 5.5 |
| 50,000 | 12,496 | 19.6 | 7.5 | 12.0 | 36.6 | 230.4 | 12.2 ms, 8,744 KiB | 13.5 |
| 100,000 | 24,854 | 28.6 | 17.9 | 25.1 | 93.4 | 526.0 | 27.8 ms, 17,489 KiB | 26.8 |
| 250,000 | 61,927 | 242.9 | 43.4 | 39.0 | 214.8 | 1330.4 | 93.9 ms, 43,722 KiB | 66.9 |
| 500,000 | 123,715 | 456.2 | 86.3 | 69.1 | 445.8 | 2652.5 | 152.2 ms, 87,443 KiB | 133.8 |

- One entry costs about 250 bytes in the file and about 280 bytes of RAM.
- Work in the event loop per change = copy + serialize; per start = validate.
- Writing happens in a worker thread and blocks nothing; on an SD card the fsync can take
  longer than measured here.

### 5.3 Where the limits are

The production hardware was not measured (it needs the client's sign-in). For a Raspberry
Pi 4 or a similar small board, Python runs about 5 to 10 times slower than on the test PC;
the estimates use factor 8.

| Entries | Change in the event loop (Pi, estimate) | Start validation (Pi, estimate) | Full `consumption` answer | Rating |
|:--|:--|:--|:--|:--|
| 5,000 (today's cap) | about 20 ms | about 0.2 s | about 0.9 MB | no problem |
| 10,000 | about 30 ms | about 0.4 s | about 1.7 MB | no problem; full answer too big for a phone, hence paging |
| 20,000 (proposed cap) | about 65 ms | about 0.8 s | about 3.5 MB | still acceptable |
| 50,000 | about 0.2 s | about 2 s | about 9 MB | each booking blocks Home Assistant noticeably |
| 100,000 and more | 0.4 s and more | 4 s and more | 17 MB and more | not usable |

A household books one entry per minus, so entries ≈ bottles. At 100 to 300 bottles a year,
20,000 entries last 65 to 200 years; even today's 5,000 last 17 to 50 years. **The storage
is sufficient for the history.** What has to change is not the technique but the behaviour:
no silent loss (cap and archive), and paging for the timeline.

### 5.4 Alternatives considered

- **SQLite file next to the Store** (`sqlite3` is in the standard library): scales to
  millions of rows with queries, but stock and log would live in two files that can drift
  apart, and an open database in a backup needs care. Not needed below about 20,000
  entries; to be revisited only if the cap is ever reached.
- **Second `Store` key for the history only:** the stock file stays small, but a withdrawal
  would write two files that are not atomic together. The gain at household scale is a few
  milliseconds.
- **Home Assistant recorder or logbook:** purged after 10 days by default, not editable,
  not meant as an archive.

## 6 Decisions for the client

| No. | Question | Recommendation |
|:--|:--|:--|
| H-1 | Deleting a wine with history: archive it, or delete everything? | Archive by default, "delete including history" as a second choice |
| H-2 | Editable date for an entry (book later, date back)? | Yes |
| H-3 | Where does the history live in the panel? | Switch *Stock / History* in the header |
| H-4 | Rating and longer tasting note after drinking? | Later (H3), not now |
| H-5 | Cap: 20,000 with a warning from 18,000? | Yes |

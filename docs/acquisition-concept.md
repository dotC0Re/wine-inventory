# Purchase log and provenance – concept (draft, 2026-12-08)

Status: decided by the client on 2026-12-08 with K-1 to K-7 (E-16); the binding contract is B.8.10 of the specification, which also records the deviations (F-97). Mockup: `docs/mockups/acquisition.html`. It extends V-17 of
`docs/feature-ideas.md`: not only purchases are recorded, but every way a bottle came into
the cellar, including who gave it. A decision (E-16) and a contract in the specification
follow once the client agrees.

## 1 Goal

The client wants to know where bottles come from:

- **Bought:** when, where (shop, winery, online shop) and for how much per bottle.
- **Received as a gift:** when and from whom ("from Anna for my birthday").
- **Other ways:** inherited, won, brought back from a trip, from a wine club.

This must be possible for new bottles and, afterwards, for bottles already in stock.

## 2 What exists today (0.8.0)

- **Adding bottles:** + in the list, *Add* in the quantity dialog, the quantity when
  creating a wine, and the import of the AI capture. None of them records anything except
  the new stock; the toast says "Added 1 bottle: … Stock 3." with *Undo*.
- **Value:** each wine has one reference value per bottle (`value_cents`, *Reference value
  per bottle*). The AI capture fills it from the price in an order text. It is used for the
  value of the stock and is copied into every withdrawal (B.8.8).
- **Withdrawals** already have a log with reason, note, date, rating and person (B.8.7 to
  B.8.9). The acquisition side has nothing comparable.
- **Actual count** (*Set the actual quantity*) is a correction and is not logged; it stays
  that way.

## 3 How other cellar apps do it (research 2026-12-08)

| App | What they do | Source |
|:--|:--|:--|
| CellarTracker | A *purchase* is the record of when a wine was added, optionally with store, price (per purchase in its own currency) and a private note; the history lists all purchases, the *Pending delivery* report those not yet arrived, received with *Accept delivery*. **Gifts are a workaround:** a purchase with price 0, store "Gift", and the giver's name in the private note; purchases at 0 are left out of the average price. | support.cellartracker.com, article "Managing purchases"; forum threads |
| InVintory | *Deliveries*: ordered bottles stay outside the collection (count, value, analytics) until *Mark delivered*, also partly; expected date with a reminder. Purchase price per bottle. | invintory.com blog and help center (from search snippets) |
| Cellarion (open source, has a HA integration) | Fields on the bottle record: `purchaseDate`, `purchaseLocation` (text), `purchaseUrl`, `price` with currency; plus a free *purpose note* whose code comment names "Gift from Anna" as an example. No log: one purchase per record. | github.com/jagduvi1/Cellarion, `backend/src/models/Bottle.js` |
| VinoCell | Statistics by purchases and "providers"; provider details are kept. Details not documented. | App Store listing |
| ViNotes, CellarLog, My wines cellar | Purchase price per wine; no field for where a bottle came from. | App Store listings |

Findings:

1. Every app that takes purchases seriously keeps them **per purchase**, not per wine:
   the same wine is bought several times at different prices.
2. **No app checked has a real field for gifts.** CellarTracker's official advice is a
   0-price purchase with the giver in a note; others offer only a free text. A proper
   *received from* is a gap.
3. Pending deliveries are a feature for collectors who buy en primeur; for a household of
   50–100 bottles they are rare.
4. Purchase price and value are kept apart in CellarTracker (purchase price vs. valuation).

## 4 Proposed variant

### 4.1 Idea: an acquisition log next to the consumption log

The counterpart of the consumption log. Every addition of bottles writes an **acquisition
entry**; withdrawals stay as they are. Both logs refer to the wine, not to single bottles
(R-02: one entry per wine, vintage and bottle size).

Why a log and not fields on the wine (like Cellarion): one wine entry often holds bottles
of several origins (6 bought in 2024, 2 more in 2026 at another price, 1 from Anna). Fields
on the wine would keep only the last one. A log also fits everything the history already
does (archive, export, timeline, statistics).

What it deliberately does **not** do: link a withdrawal to an acquisition (which bottle was
the one from Anna). That needs single bottles, which R-02 excludes. A gift that should stay
recognisable when drinking becomes its own variant, like a second storage place: *create
as a separate variant* in the duplicate dialog, with a note.

### 4.2 Data (`Store` minor version 6)

New list `acquisitions` next to `consumption`, entries sorted by time:

| Field | Content |
|:--|:--|
| `id`, `wine_id` | as for consumption |
| `at` | date of the acquisition (editable, may lie in the past like a withdrawal) |
| `count` | bottles, 1–999 |
| `source_type` | `bought`, `gift` (received as a gift) or `other`; not to be confused with the withdrawal reason `gifted` (*Verschenkt*), which keeps its own colour |
| `source` | text 1–100 characters or `null`: the shop, winery or online shop for `bought`, the person for `gift`, a free word for `other` ("inherited", "trip to Piedmont") |
| `price_cents` | price per bottle actually paid, only for `bought`, or `null` |
| `note` | text up to 500 characters or `null` ("for my birthday", "order 4711") |
| `stock_neutral` | `true` for an entry recorded afterwards for bottles already in stock (4.3); `false` otherwise |
| `user_id` | who booked it, as for withdrawals |

- The wine's reference value stays what it is: the value of the stock. Rule: when a
  `bought` entry has a price and the wine has **no** reference value yet, the reference
  value takes that price. Otherwise the editor shows the last price paid next to the
  reference value with *Use as reference value*; it never changes on its own.
- Migration 1.5 → 1.6: an empty `acquisitions` list. Nothing is invented for the existing
  stock.
- Export format 6 with the log; restore takes formats 1 to 6.
- Cap 10,000 entries (see 5); the repair issue for a nearly full log covers both logs.
- Deleting a wine with history archives it as today when it has entries in either log;
  *Delete with history* removes both.

### 4.3 Recording

The rule from R-07 holds: + stays one tap. Details are offered, never demanded.

- **+ in the list:** books 1 bottle as an entry `bought` without source, price or note. The
  toast offers *Undo* and *Origin* (*Herkunft*), like *Reason* after −. *Origin* opens the
  origin dialog.
- **Origin dialog** (also used for editing an entry): type as three chips *Bought* /
  *Gift* / *Other* (*Gekauft* / *Geschenkt* / *Anderweitig*, the client's choice of
  2026-12-08), then one field that changes its label with the type (*Shop or
  winery* / *From whom* / *How*), with suggestions from earlier entries (like the storage
  place); *Price per bottle* only for *Bought*; date; note; *Delete entry*.
- **Quantity dialog** (*Change stock*): below *Reason when removing bottles* a collapsed
  section *Origin when adding bottles* with the same fields; *Addition* uses it.
- **Create a wine** with a quantity: an *Origin* section, collapsed, defaults *Bought*.
- **AI capture:** an order text usually names the shop and the order date. The extraction
  gets two more fields, `shop` and `order_date`; the preview shows them once for the whole
  import and as an entry per wine, with the price per bottle it already reads. A label
  photo gives no origin; the preview offers the same fields to fill in.
- **Undo** of an addition removes its entry; undo of an import removes the entries of the
  import.
- **Recording afterwards** for bottles already in stock: in the editor's *Origin* section,
  *Add origin* creates an entry with `stock_neutral: true`; the stock does not change. Its
  count may be at most the current stock. This is how the client records today's cellar,
  for example "2 bottles from Anna, Christmas 2025".
- The action `wine_inventory.adjust` takes optional `source_type`, `source`, `price` and
  `note` for a positive `delta`.

### 4.4 Showing

- **Editor:** a section *Origin* (*Herkunft*) under *Consumed*, collapsed with a summary
  "6 bought · 1 gift", opened a list like "12.03.2026 · 6 × bought · Wine shop · €12.90"
  and "24.12.2025 · 1 × from Anna · for my birthday". Tap opens the origin dialog.
- **List row:** nothing new, to keep the row short. Search finds a wine also by the source
  of its entries ("Anna", the shop).
- **History view:** a choice *Withdrawals | Additions* (*Entnahmen | Zugänge*, the words the
  quantity dialog already uses) above the timeline. *Additions* shows the acquisitions with
  the same period, search, chips by type, person and CSV export. Default stays
  *Withdrawals*.
- **Review:** a second block *Additions*: bottles bought, gifts and other; money spent
  (sum of `count × price_cents` over priced entries, with "n without price"); average price
  paid per bottle; top shops; *Gift from* (*Geschenkt von*) with the givers.
- **Statistics (stock):** no origin of the current stock: without single bottles it cannot
  be said which of the bought bottles are still there.

### 4.5 Stages

| Stage | Content |
|:--|:--|
| A1 | Data, migration, export/restore, entries on +, quantity dialog, create and action, undo, archive; commands `acquisition_update`, `acquisition_delete`, `acquisitions` (per wine); tests |
| A2 | Panel: toast *Origin*, origin dialog, sections in quantity and create dialogs, editor section with *Add origin*, reference-value rule and *Use as reference value* |
| A3 | AI capture with shop and order date; history view *Additions* with CSV; review block *Additions*; search by source |

A1 and A2 together are the smallest useful release; A3 can follow or come with it.

## 5 Storage

An acquisition entry has about the size of a withdrawal entry (about 250 bytes, measured
in `docs/history-concept.md`). A household adds bottles in batches: about 30–80 entries a
year. 10,000 entries are about 2.5 MB and more than a century. Even with both logs full
(30,000 entries, about 7.5 MB) the estimate for a Raspberry Pi lies between the measured
20,000 and 50,000 entries: about 0.1 s per change and about 1.2 s at start, still
acceptable, and reached only after decades. No change of the storage is needed.

## 6 Not proposed

| Idea | Reason |
|:--|:--|
| Pending deliveries (ordered, not arrived) | Rare in a household; an addition is booked when the bottles arrive. Can follow later as a type `ordered` that does not count in the stock. |
| Link withdrawals to acquisitions (FIFO, single bottles) | Contradicts R-02; a separate variant covers the gift that should stay recognisable. |
| Givers as Home Assistant persons or contacts | Givers are rarely users of the Home Assistant; free text with suggestions is enough. |
| Currencies other than euro | As for the reference value (B.4). |
| Tax, shipping, invoice upload | Paperwork, not cellar keeping; the note takes an order number. |
| Market value from the purchase price | No source of market values (V-17 note). |

## 7 Decisions for the client

| No. | Question | Recommendation |
|:--|:--|:--|
| K-1 | Acquisition log per addition instead of fields on the wine | Yes |
| K-2 | + stays one tap and books *Bought* without details; *Origin* in the toast | Yes |
| K-3 | Received gifts as type `gift` (*Geschenkt*) with the giver as free text | Yes; the labels *Gekauft*, *Geschenkt*, *Anderweitig* were chosen by the client on 2026-12-08 |
| K-4 | Origin can be recorded afterwards for bottles already in stock, without changing the stock | Yes |
| K-5 | Price paid sets the reference value only when it is empty; otherwise *Use as reference value* | Yes |
| K-6 | No pending deliveries for now | Yes |
| K-7 | Scope of the next release: A1 to A3 together as 0.9.0, before the "Home Assistant native" package | Yes; the shopping list (V-12) then gets shops from this log |

## 8 Sources

- CellarTracker: support.cellartracker.com, article "Managing purchases" (gift advice,
  0-price purchases, currencies, pending delivery); forum threads on wineberserkers.com.
- InVintory: invintory.com blog "How to track wine deliveries"; help.invintory.com
  "How to track wine deliveries" (search snippets).
- Cellarion: github.com/jagduvi1/Cellarion, `backend/src/models/Bottle.js`.
- VinoCell, ViNotes, CellarLog, My wines cellar: App Store listings.

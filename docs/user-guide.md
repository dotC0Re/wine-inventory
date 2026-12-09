# User guide

How Wine Inventory works in detail. For a short overview, see the
[README](../README.md); for sensors, actions and blueprints, see
[Automations and dashboards](automation.md); for what is sent where, see
[Privacy](privacy.md).

- [The panel](#the-panel)
- [Booking bottles](#booking-bottles)
- [Places, duplicates and vintages](#places-duplicates-and-vintages)
- [Tags](#tags)
- [Opened bottles](#opened-bottles)
- [What shall we open?](#what-shall-we-open)
- [Scan a bottle](#scan-a-bottle)
- [Serving hints](#serving-hints)
- [Stocktake](#stocktake)
- [Adding wines with AI](#adding-wines-with-ai)
- [Complete with AI and What goes with …?](#complete-with-ai-and-what-goes-with-)
- [Cellar climate](#cellar-climate)
- [Permissions](#permissions)
- [Data, backup and updates](#data-backup-and-updates)

## The panel

The sidebar entry *Wine cellar* (*Weinkeller* in German) opens the panel. It
is in English with a German localization that follows each user's language,
works on a phone (Companion app) and on the desktop, and follows the Home
Assistant theme and dark mode.

There is one entry per wine, vintage and bottle size, with a quantity. The
switch at the top has four views:

- **Stock:** the wines with search, filters (all, priority, open, ready to
  drink, wine type, place, tags, the catalogue including empty entries) and
  sorting by name, vintage or priority. Every wine has a drinking window with a
  computed status (too early, ready, drink soon, past the window); the summary
  shows the bottles, the priority bottles and an approximate value.
- **History:** everything that left the stock, or with *Additions* everything
  that came in, as a timeline by month for a period (the last 12 months, a year
  or all time), with search, filters by reason and person, and a CSV export.
  Each entry keeps the value per bottle; its date, note and a rating of 1–5
  stars can be changed later. The history keeps up to 20,000 entries; a repair
  issue warns from 18,000 on.
- **Statistics:** the current stock by maturity, wine type, region, vintage and
  storage place, the reservations, how long the stock lasts at the pace of the
  last 12 months, and the cellar climate when it is set up.
- **Review:** what was consumed in a period: bottles by reason and month, value
  and average price per bottle, wine types, top regions, grapes and producers,
  the best rated wines and who took how many; and what was bought, what it
  cost, the top shops and who gave what.

The ⋮ menu holds *Stocktake*, *Manage tags*, the JSON export and, for
administrators, restore and the integration's settings.

## Booking bottles

- **+/−** books one bottle; the quantity button adds or removes several or sets
  the actual quantity. Your own last booking can be undone from the message
  that follows it.
- **Removals** are logged with their date and a reason: *Drunk* (the default
  for −), *Gifted* or *Other*, with an optional note such as "for Anna". Change
  the reason from the message after −, in the dialog for several bottles, or
  later in the editor under *Consumed*. Setting the actual quantity is not
  logged.
- **Additions** record where the bottles came from: *Bought* (shop or winery
  and the price per bottle), *Gift* (from whom) or *Other* (for example
  "inherited"), with a date and a note. + stays one tap and books *Bought*; the
  message afterwards offers *Origin* to fill in the details. The origin of
  bottles already in stock can be recorded later in the editor (*Add origin*)
  without changing the stock. A purchase price fills an empty reference value.
- **Who:** every booking remembers the Home Assistant user who made it (an
  automation without a user stays *unknown*); the history can be filtered by
  person.
- **Reservations:** bottles of a wine can be reserved, with a note such as "for
  Christmas". Reserved bottles do not count as priority and are not offered for
  a dish or as a suggestion. Removing bottles needs no step before: the
  reservation shrinks only when the stock falls below it, and undo brings it
  back.
- **Deleting** a wine with history only removes it from the catalogue and keeps
  its entries; *Delete with history* removes both.

## Places, duplicates and vintages

- Every entry may have a storage place (for example *Cellar* or *Fridge*). The
  same wine in two places is two entries: create the second one through the
  duplicate dialog with *create as a separate variant*.
- Duplicates are shown, never merged automatically.
- *Add as new vintage* in the editor creates the next vintage of a wine with its
  details and tags already filled in.

## Tags

A wine can carry up to 8 tags: free words of up to 24 characters, without a
comma, for example *Christmas* or *gift idea*. Add them in the editor or in the
add dialog under *More details* (Enter or a comma ends a tag; tags already in
use are suggested). Two tags that differ only in case or spacing are one tag.

- The filter sheet has a section *Tags*. Choosing several narrows the list: a
  wine must have all of them. Chosen tags show as chips under the search field,
  and the search also matches tags.
- *Manage tags* in the ⋮ menu renames a tag (into an existing name, it merges)
  or deletes it everywhere, in the catalogue and in the archive.
- Tags are never sent to the AI and are never set by it.

## Opened bottles

An opened bottle is a short-lived record, not a state of the stock: it says
that a bottle is open and since when, so you see how long it has been open.

- **Open a bottle** takes one bottle out of the stock as *Drunk* and records
  since when it is open. Switch off *Take one bottle out of the stock* to record
  only, for example for a bottle kept with a Coravin. At stock 0 the switch is
  off and disabled. Opening can be undone like a removal.
- **Mark as open** in the message after − records the bottle you just took out.
- **Finished** ends the record and books nothing. Several bottles of a wine may
  be open at once; the editor lists them under *Open bottles*, and the scope
  *Open* shows only wines with an open bottle, longest open first.
- Deleting a wine removes its records. A wine with an open bottle stays in the
  list at stock 0 until the record is finished. At most 50 records are kept.

The panel shows "open for n days" in whole local days, with a state in words
and colour:

| State | When | Shown as |
|:--|:--|:--|
| `fresh` | below the usual time | open for 2 days |
| `last_day` | on the last day of the usual time | drink today |
| `past` | beyond the usual time | past its usual time |

The usual keeping time is a rule of thumb for the wine type; taste before
serving.

| Wine type | Resealed and chilled | With gas (Coravin, inert gas) |
|:--|:--|:--|
| Sparkling | 1–3 days | up to 28 days |
| White, rosé, red, orange (and other) | 3–5 days | up to 28 days |
| Dessert | 5–7 days | up to 28 days |
| Fortified | 7–28 days | up to 28 days |

## What shall we open?

The button *What shall we open?* below the summary suggests three wines from
your stock, without AI and without a dish:

- Only wines with a bottle that is not reserved and that are not too young;
  wines past their window come first, then those to drink soon, then ready
  ones, then wines without a window.
- A wine opened in the last 30 days, or of the same type and grape as a bottle
  drunk in the last week, moves to the end of its group. Then the earliest end
  of the window, then the wine with more bottles to spare.
- The three differ: two wines of the same type and grape, or the same wine in
  two places, are not suggested together while others are left.
- Each wine says why ("Window ends 2026", "Last opened 5 months ago").
- Chips narrow by wine type and tags (for example "for guests"); *Show others*
  shows the next ones. Open bottles that still keep are listed first.

A tap on a wine opens its sheet with *Take one*, *Open* and *Details*.

## Scan a bottle

With an AI entity that reads photos, a camera button in the search field (and
*Scan a bottle* in the AI menu) opens the phone camera. Take a photo of the
front label; the AI reads it and the wine is looked up in your stock:

- **One match:** the wine with its place, bottles, status and serving hint, and
  *Take one* (one bottle out as *Drunk*, with the usual *Undo*), *Open* and
  *Details*.
- **Several matches** (other vintages, places or sizes): a short list, the same
  vintage first.
- **No match in stock:** *Add* opens the import preview with what was read,
  *Search* fills the search field with the recognized name.

Nothing is booked without a tap. The photo goes to the AI only and is not
stored, as for *Photo*.

## Serving hints

The editor, the open dialog, the wine sheet and the suggestions show a serving
hint: the temperature, whether to decant and the glass, for example "Serve at
16–18 °C · decant about 1 hour · Bordeaux glass". It is a rule of thumb from
the wine type, the grape and the age; in °F when Home Assistant uses °F. Other
and unknown types get no hint. Nothing is stored or sent anywhere.

## Stocktake

⋮ → *Stocktake* lists every place with its wines and bottles in stock and how
long ago it was counted; a place not counted for more than 180 days, or with a
wine never counted, is marked.

- Choose a place, count its bottles and confirm each wine with ✓: the stepper
  starts at the stock, and the stock is corrected at once. The row shows "6 ✓"
  or "6 → 5 ✓"; a row can be counted again. *Show empty ones too* adds the
  wines without bottles.
- If someone booked the wine in the meantime, the row shows the stock now and
  waits for a new count.
- *Add a wine* opens the add dialog with the place filled in, a tap on a name
  opens the editor, and both come back to the count list.
- *Finish* shows how many wines were counted and corrected.

A count writes nothing into the consumption or acquisition log; it is recorded
as the time of the last count on the wine.

## Adding wines with AI

*From text* and *Photo* appear in the AI menu once an AI Task entity is chosen
in the integration's options.

- **From text:** paste an order confirmation, invoice or web page (copied text,
  no PDF). Nothing is sent before you press *Analyze*. The shop and the order
  date are read too.
- **Photo:** front label, optionally the back label. The photos are scaled down
  in the browser and used for this one request only.
- **Preview:** every suggestion is editable. Fields the AI could not read are
  marked, known wines are offered as an addition, and nothing is stored before
  *Import*. The import is one change that you can undo. A wine is also
  recognized when the label reads a little differently (accents, upper case,
  "Weingut", no vintage read); the preview then asks you to check it.

### Setting up the AI

1. Set up an AI Task entity in Home Assistant, for example with the **Ollama**
   integration and a vision model such as `gemma4:26b-a4b-it-qat`. In the AI
   Task settings of the Ollama entry, switch *think* off: with thinking on, a
   label takes 30–70 s instead of a few seconds and is read worse.
2. Settings → Devices & services → *Wine Inventory* → *Configure*: choose the
   *AI Task entity* and, optionally, a *fallback* entity (typically a cloud
   service) for when the computer running Ollama is off.
3. The fallback is never used on its own: after a failed request the panel
   asks first and names the entity.

The integration talks to no AI provider itself, needs no API key and has no
extra dependencies.

## Complete with AI and What goes with …?

Both use the same AI Task entity and fallback as *From text* and *Photo*.

- **Complete with AI:** a button in the editor of every wine. The AI suggests
  producer (only when empty), wine type, region, grape and a drinking window
  with a short reason. You tick per field what to take over; empty fields are
  ticked, fields that already have a value are not. Nothing is saved before
  *Save*; a window taken over is marked as *AI estimate*. The suggestions come
  from the model's own knowledge, not from a web search, and can be wrong.
- **What goes with …?:** describe a dish, and the AI picks up to three wines
  from your stock, preferring wines that should be drunk soon. Suggestions
  only; nothing is booked.

What each of them sends is listed in [Privacy](privacy.md).

### Wine knowledge for Complete with AI

*Complete with AI* gives the model some local knowledge as context. The model
still answers and you still pick per field; nothing is filled in by a rule.

- **Your own entries:** up to 10 wines in your stock with the same name or
  producer.
- **Stock profile:** from 5 entries with a known country on, the up to three
  most common countries of your stock. For a wine the model does not know, it
  may suggest the dominant country alone, never a grape or producer; otherwise
  it leaves producer, region and grape empty rather than guess.
- **Rules of thumb:** a style table written for this project (typical drinking
  windows in years after the vintage). It also shows a hint under the window
  when the suggestion differs a lot from the rule.
- **Names:** lists of grapes, regions and wineries from Wikidata (CC0) make the
  spelling of suggested grapes and regions consistent and give the panel
  suggestions. Parts of an answer in a non-Latin script are removed.
- **Private local databases (optional):** if the file
  `<config>/wine_inventory/knowledge.sqlite` exists, up to 5 matching wine
  records and appellations from it are added as context. The file is built on
  your computer from datasets you download yourself (script
  `scripts/knowledge/build_local_db.py`), is opened read-only, and is for
  private use only: it is never part of this repository, and the licences of
  the datasets apply. Without the file nothing changes; a broken file is
  skipped with one warning.

## Cellar climate

The integration reads an existing temperature sensor and, optionally, a
humidity sensor of your cellar. It shows them in the Statistics view (current
values, range, minimum and maximum, a chart for 24 hours or 7 days), as a
banner in the Stock view while something is out of range, and as a line on the
card ("Cellar 12.8 °C · 64 %"), and warns through a problem entity.

**Set up:** Settings → Devices & services → Wine Inventory → *Configure* →
*Cellar climate*. Choose the temperature sensor (device class temperature) and
optionally the humidity sensor (device class humidity). The climate is off
while no temperature sensor is chosen.

| Option | Default |
|:--|:--|
| Temperature range | 10–15 °C (in Home Assistant's unit, stored in °C; at least 1 K wide) |
| Humidity range | 50–80 % (at least 4 points wide) |
| Delay before the problem starts | 30 minutes (0–240) |
| Hysteresis (fixed) | 0.5 K and 2 percentage points back inside |
| No data | after 60 minutes (fixed) |

- A value must stay outside the range for the delay before the problem starts,
  and it ends only when the value is back inside by the hysteresis. A sensor
  that is unavailable or unknown counts as the problem "no data" after 60
  minutes.
- Switching the climate on or off reloads the integration once, which discards
  the undo entries; all other changes apply at once.
- With several probes, combine them in a `min_max` helper and choose that
  helper.
- The warning switch (also in the panel) silences the problem while the cellar
  is aired: the problem entity stays off and the Stock banner is hidden;
  values, ranges and the chart stay visible, marked "Warning off".
- If a chosen sensor no longer exists, a repair issue *A sensor of the cellar
  climate is missing* appears; choose the sensor again or clear the temperature
  sensor. A cellar that is too warm never raises a repair issue: that is what
  the problem entity and the blueprint are for.

It never controls a device, stores no measurements of its own (the chart uses
Home Assistant's history) and has one climate for the whole cellar, not one per
place. The entities and the alert blueprint are described in
[Automations and dashboards](automation.md#cellar-climate).

## Permissions

All signed-in users except read-only users can view and book. Restore is
limited to administrators. Every command is checked on the server.

## Data, backup and updates

- The stock is stored in Home Assistant's own storage
  (`.storage/wine_inventory.data`) and is part of every Home Assistant backup.
- Removing the integration keeps the data; adding it again offers to take it
  over. If the data file is missing or unreadable, the integration does not
  start and shows a repair issue instead of creating an empty stock.
- The JSON export in the ⋮ menu holds everything: the wines with place, tags,
  reservations and the time of the last count, the consumption log (with the
  value per bottle, the rating and the user ID of every entry), the acquisition
  log, the opened bottles and the archive of wines removed from the catalogue.
  User IDs are those of your Home Assistant; names are looked up when the
  history is shown or exported as CSV. Restore keeps the previous state before
  it replaces the stock.

**Updating:** until 1.0.0 a release may update the stored data on its first
start, and going back to an older version afterwards is not supported. Make an
export before updating.

| Format | Written by | Read by |
|:--|:--|:--|
| 8 | 0.16.0 and later | 0.16.0 and later |
| 7 | 0.11.0 to 0.15.x | 0.11.0 and later |
| 6 and older | before 0.11.0 | 0.12.5 and earlier |

An export or stored data older than format 7 is refused (the stored data with a
repair issue); restore it with release 0.12.5, which updates it, and export
again. Data of format 8 is refused by 0.15.x and earlier.

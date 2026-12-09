<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/dotC0Re/wine-inventory/main/custom_components/wine_inventory/brand/dark_logo.png">
    <img alt="Wine Inventory" src="https://raw.githubusercontent.com/dotC0Re/wine-inventory/main/custom_components/wine_inventory/brand/logo.png" width="420">
  </picture>
</p>

# Wine Inventory for Home Assistant

A small, local wine inventory for a household: what is in stock, how many
bottles, and when they should be drunk. Wines are entered by hand, or with
AI help from a pasted order confirmation or a label photo through Home
Assistant's AI Task.

> **Status:** 0.16.0 is the current release (stage 3 with Complete with AI and
> its local wine knowledge, What goes with …?, a dashboard card, the visual
> design, a storage place per entry, a consumption history with timeline,
> statistics, a review, reservations, who took a bottle, where bottles came
> from, the drinking windows as a calendar and sensors, tags and opened
> bottles, the cellar climate, a diagnostics download, What shall we open?,
> serving hints, scanning a bottle and a stocktake;
> test checklist for the AI capture of stage 2 in
> [docs/testing-stage-2.md](docs/testing-stage-2.md)).
> Specification: [docs/specification.md](docs/specification.md). Young
> software; keep an export of your data.

## Features (stage 1)

- Sidebar panel *Wine cellar* (*Weinkeller* in German), in English with a
  German localization that follows each user's language, usable on a phone
  (Companion app) and on the desktop, with the Home Assistant theme and dark
  mode.
- One entry per wine, vintage and bottle size, with a quantity. Search, filters
  (all, priority, ready to drink, wine type, catalogue including empty entries)
  and sorting by name, vintage or priority.
- +/− per bottle, add or remove several bottles, set the actual quantity, and
  undo your own last booking.
- Drinking window with a computed status (too early, ready, drink soon, past
  the window) and an approximate value of the stock.
- Every removal is logged with its date and a reason: *Drunk* (the default for
  −), *Gifted* or *Other*, with an optional note such as "for Anna". Change the
  reason from the message after −, in the dialog for several bottles, or later
  in the editor under *Consumed*. Setting the actual quantity is not logged.
- The switch *Stock | History | Statistics | Review* has four views.
- *History*: everything that left the stock as a timeline by month, for a period
  (the last 12 months, a year or all time), with search, filters by reason and
  person, and a CSV export. Each entry keeps the value per bottle; its date,
  note and a rating of
  1–5 stars can be changed later. Deleting a wine with history only removes it
  from the catalog and keeps its entries (*Delete with history* removes both).
  The history keeps up to 20,000 entries; a repair issue warns from 18,000 on.
- *Statistics*: the current stock by maturity, wine type, region, vintage and
  storage place, the reservations, and how long the stock lasts at the pace of
  the last 12 months.
- *Review*: what was consumed in a period: bottles by reason and month, value
  and average price per bottle, wine types, top regions, grapes and producers,
  the best rated wines and who took how many.
- Every addition records where the bottles came from: *Bought* (shop or
  winery and the price per bottle), *Gift* (from whom) or *Other* (for example
  "inherited"), with a date and a note. + stays one tap and books *Bought*;
  the message afterwards offers *Origin* to fill in the details. The origin of
  bottles already in stock can be recorded later in the editor (*Add origin*)
  without changing the stock. A purchase price fills an empty reference value.
  The history switches between *Withdrawals* and *Additions*, and the review
  shows what was bought, what it cost, the top shops and who gave what. The AI
  capture also reads the shop and the order date from an order text.
- Every removal remembers the Home Assistant user who booked it (an automation
  without a user stays *unknown*); the history can be filtered by person.
- Bottles of a wine can be reserved, with a note such as "for Christmas".
  Reserved bottles do not count as priority and are not offered for a dish.
  Removing bottles needs no step before: the reservation shrinks only when the
  stock falls below it, and undo brings it back.
- An optional storage place per entry (for example *Cellar* or *Fridge*). The
  same wine in two places is two entries: create the second one through the
  duplicate dialog with *create as a separate variant*.
- Duplicates are shown, never merged automatically. *Add as new vintage* in the
  editor creates the next vintage of a wine with its details already filled in.
- JSON export for everyone, restore for administrators, both in the ⋮ menu of
  the panel. The previous state is kept before every restore.
- Sensors `sensor.wine_inventory_bottles`, `sensor.wine_inventory_priority`
  (bottles to drink soon that are not reserved) and
  `sensor.wine_inventory_consumed_this_year` (bottles consumed this year, with the
  attributes `drunk`, `gifted` and `other`), and the actions `wine_inventory.adjust` and `wine_inventory.list` for
  automations, scripts and notifications.
- Drinking sensors per status (*ready*, *drink soon*, *past window*) and a
  calendar `calendar.wine_inventory_drinking_windows` with the days the drinking
  status of your wines changes (see below).
- Blueprints for a monthly drinking reminder and for a reminder on the day a
  drinking window changes, both on your phone.
- Tags: free words per wine (for example *Christmas* or *gift idea*) to filter
  the stock by; they are never sent to the AI (see *Tags*).
- Opened bottles: record that a bottle is open and since when, see for how many
  days, and get a reminder when it is past its usual time (see *Opened
  bottles*). Sensors and a blueprint for it.

## Tags

A wine can carry up to 8 tags: free words of up to 24 characters, without a
comma. Add them in the editor or in the add dialog under *More details*
(Enter or a comma ends a tag; tags already in use are suggested). Two tags that
differ only in case or spacing are one tag.

- The filter sheet has a section *Tags*. Choosing several narrows the list:
  a wine must have all of them. Chosen tags show as chips under the search
  field, and the search also matches tags.
- *Manage tags* in the ⋮ menu renames a tag (into an existing name, it merges)
  or deletes it everywhere, in the catalogue and in the archive.
- *Add as new vintage* copies the tags. Tags are never sent to the AI and are
  never set by it.

## Opened bottles

An opened bottle is a short-lived record, not a state of the stock: it says
that a bottle is open and since when, so you see how long it has been open.

- **Open a bottle** takes one bottle out of the stock as *Drunk* and records
  since when it is open. Switch off *Take one bottle out of the stock* to
  record only, for example for a bottle kept with a Coravin. At stock 0 the
  switch is off and disabled. Opening can be undone like a removal.
- **Mark as open** in the message after − records the bottle you just took out.
- **Finished** ends the record and books nothing. Several bottles of a wine may
  be open at once; the editor lists them under *Open bottles*, and the scope
  *Open* shows only wines with an open bottle, longest open first.
- Deleting a wine removes its records. A wine with an open bottle stays in the
  list at stock 0 until the record is finished.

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

At most 50 records are kept.

### Sensors for opened bottles

| Entity | State | Attributes |
|:--|:--|:--|
| `sensor.wine_inventory_open_bottles` | Number of open bottles | `bottles` |
| `sensor.wine_inventory_open_overdue` | Open bottles in state `past` | none |

`bottles` lists up to 10 open bottles, each with `wine`, `days` and `state`
(`fresh`, `last_day` or `past`). It is not recorded in the history. Both
sensors refresh on every change and daily at 00:00:01; without records they
are 0.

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

### Scan a bottle

With an AI entity that reads photos, a camera button in the search field (and
*Scan a bottle* in the AI menu) opens the phone camera. Take a photo of the
front label; the AI reads it and the wine is looked up in your stock:

- one match: the wine with its place, bottles, status and serving hint, and
  *Take one* (one bottle out as *Drunk*, with the usual *Undo*), *Open* and
  *Details*;
- several matches (other vintages, places or sizes): a short list, the same
  vintage first;
- no match in stock: *Add* opens the import preview with what was read,
  *Search* fills the search field with the recognized name.

Nothing is booked without a tap. The photo goes to the AI only and is not
stored, as for *Photo*. A tap on a wine in *What shall we open?* opens the same
sheet.

### Serving hints

The editor, the open dialog and the suggestions show a serving hint: the
temperature, whether to decant and the glass, for example "Serve at 16–18 °C ·
decant about 1 hour · Bordeaux glass". It is a rule of thumb from the wine
type, the grape and the age; in °F when Home Assistant uses °F. Other and
unknown types get no hint. Nothing is stored or sent anywhere.

### Stocktake

⋮ → *Stocktake* lists every place with its wines and bottles in stock and how
long ago it was counted; a place not counted for more than 180 days, or with a
wine never counted, is marked. Choose a place, count its bottles and confirm
each wine with ✓: the stepper starts at the stock, and the stock is corrected at
once. The row shows "6 ✓" or "6 → 5 ✓"; a row can be counted again. If someone
booked the wine in the meantime, the row shows the stock now and waits for a
new count. *Add a wine* opens the add dialog with the place filled in, a tap on
a name opens the editor, and both come back to the count list. *Finish* shows
how many wines were counted and corrected.

A count writes nothing into the consumption or acquisition log. It is recorded
as `counted_at` on the wine. The command is `wine_inventory/count`
(`wine_id`, `quantity`, `expected`): when the stock is no longer `expected`, it
fails with `count_changed` and changes nothing.

## AI capture (stage 2)

*From text* and *Photo* appear in the panel once an AI Task entity is chosen in
the integration's options.

- **From text:** paste an order confirmation, invoice or web page (copied text,
  no PDF). Nothing is sent before you press *Analyze*.
- **Photo:** front label, optionally the back label. The photos are scaled down
  in the browser and used for this one request only.
- **Preview:** every suggestion is editable. Fields the AI could not read are
  marked, known wines are offered as an addition, and nothing is stored before
  *Import*. The import is one change that you can undo. A wine is also
  recognized when the label reads a little differently (accents, upper case,
  "Weingut", no vintage read); the preview then asks you to check it.

### Setup

1. Set up an AI Task entity in Home Assistant, for example with the **Ollama**
   integration and a vision model such as `gemma4:26b-a4b-it-qat`. In the AI
   Task settings of the Ollama entry, switch *think* off: with thinking on, a
   label takes 30–70 s instead of a few seconds and is read worse.
2. Settings → Devices & services → *Wine Inventory* → configure: choose the
   *AI Task entity* and, optionally, a *fallback* entity (typically a cloud
   service) for when the computer running Ollama is off.
3. The fallback is never used on its own: after a failed request the panel
   asks first and names the entity.

The integration talks to no AI provider itself, needs no API key and has no
extra dependencies.

## AI advice (stage 3)

Both use the same AI Task entity and fallback as AI capture.

- **Complete with AI:** a button in the editor of every wine. The AI suggests
  producer (only when empty), wine type, region, grape and a drinking window
  with a short reason. You tick per field what to take over; empty fields are
  ticked, fields that already have a value are not. Nothing is saved before
  *Save*; a window taken over is marked as *AI estimate*. The suggestions come
  from the model's own knowledge, not from a web search, and can be wrong.
  Besides the wine's known name, producer, vintage, type, size, region and
  grape, the knowledge described below is sent as context; never note, storage
  place, value or quantity. See [Privacy](#privacy).
- **What goes with …?:** describe a dish, and the AI picks up to three wines
  from your stock, preferring wines that should be drunk soon. It sends the
  dish and, for up to 300 wines in stock that have at least one bottle that is
  not reserved, name, producer, vintage, type, region, grape and status
  (see [Privacy](#privacy)). Suggestions only; nothing is
  booked.

### Wine knowledge for Complete with AI

*Complete with AI* gives the model some local knowledge as context. The model
still answers and you still pick per field; nothing is filled in by a rule.

- **Your own entries:** up to 10 wines in your stock with the same name or
  producer (known values of name, producer, vintage, type, region, grape,
  drinking window and its source; never note, value, quantity, place or ID).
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

## Dashboard card

The integration loads the card *Wine Inventory* on every dashboard by itself;
no resource has to be added. Add it from the card picker, or in YAML:

```yaml
type: custom:wine-inventory-card
title: Wine cellar # optional
max_items: 3 # 0–10 wines to drink soon
show_climate: true # cellar climate line, only when the climate is configured
```

It shows bottles, priority bottles and value, and the wines to drink soon. A
tap opens the panel. With the cellar climate configured, a line such as
"Cellar 12.8 °C · 64 %" turns to the attention colour while the climate is
out of range; `show_climate: false` hides it.

## Installation

Settings → Marketplace → *Add from link* →
`https://github.com/dotC0Re/wine-inventory`, open *Wine Inventory* and install
it. On Home Assistant 2026.11 the setup dialog opens right away; otherwise
restart Home Assistant and add the integration under Settings → Devices &
services. The sidebar entry *Weinkeller* (or *Wine cellar*) appears after
setup. Requires Home Assistant 2026.10 or newer.

If your `/config` folder is managed with Git, exclude
`custom_components/wine_inventory` there.

## Permissions

All signed-in users except read-only users can view and book. Restore is
limited to administrators. Every command is checked on the server.

## Data and backup

The stock is stored in Home Assistant's own storage
(`.storage/wine_inventory.data`) and is part of every Home Assistant backup.
Removing the integration keeps the data; adding it again offers to take it
over. If the data file is missing or unreadable, the integration does not start
and shows a repair issue instead of creating an empty stock.

Exports use format 8, which includes the storage place, the tags, the
reservations, the time of the last count, the consumption log (with the value
per bottle, the rating and the user ID of every entry), the acquisition log
(where bottles came from: shop or winery, giver, price per bottle), the opened
bottles and the archive of wines removed from the catalog. Format 8 is written
since 0.16.0; format 7 (since 0.11.0) is still read and is the oldest format
that can be restored. An export from an earlier version is refused; restore it
with release 0.12.5 and export again. The same holds for the stored data: it
must have been updated by 0.11.0 or later, otherwise the integration does not
start and shows a repair issue. Until 1.0.0 a release may update the stored
data on its first start, and going back to an older version afterwards is not
supported: 0.16.0 updates the stored data to version 8, which 0.15.x and
earlier refuse. Make an export before updating.

User IDs in an export are those of your Home Assistant. Names are not part of
it; they are looked up when the history is shown or exported as CSV.

A large export (a log of 20,000 entries has about 5 MB) is more than a Home
Assistant WebSocket message may carry, so `wine_inventory/restore` also takes
`json_gzip` instead of `json`: the export text, gzip-compressed and
base64-encoded. Exactly one of the two is required, and the decompressed text
may have at most 64 MiB.

## WebSocket commands for the history

Every signed-in user may read them. All three take a period: either `year`, or
`start` and `end` as local days `YYYY-MM-DD` (both included, either may be left
out). Without them they cover everything.

- `wine_inventory/history`: the consumption history, newest first, filtered by
  period, `reason`, `wine_id`, `query` and `user_id` (an empty text lists the
  removals without a user), with totals and the names of the users.
- `wine_inventory/history_csv`: the same selection as a CSV file for
  spreadsheets (English or German separators and headers, UTF-8 with BOM).
- `wine_inventory/history_stats`: the statistics of a period with the bottles
  per month, how long the stock lasts, and the additions (bought, gifts,
  spending, top shops, givers).

`history` and `history_csv` list the additions instead of the removals with
`direction: in`; they then filter by `source_type` (`bought`, `gift`, `other`)
instead of `reason`, and the search also looks at the shop or giver.

## WebSocket commands for tags and opened bottles

Reading needs a signed-in user; writing follows the booking permission. Changes
that replace stored data check the `revision` of the last `list`; `open` is a
relative booking and needs none.

- `wine_inventory/tag_rename` (`revision`, `from`, `to`): renames a tag in the
  catalogue and the archive; an existing `to` merges. Result: `revision`,
  `changed`. `tag_not_found` when nobody has `from`.
- `wine_inventory/tag_delete` (`revision`, `tag`): removes a tag everywhere.
- `wine_inventory/open` (`wine_id`, optional `withdraw` (default `true`),
  `preservation` (`standard` or `gas`), `note`, `opened_at`): records an opened
  bottle and, with `withdraw`, books one bottle as *drunk*. Result: `revision`,
  `opened_id`, `consumption_id` (`null` without a withdrawal), `previous`,
  `quantity`. Refused with `quantity_below_zero` when it withdraws at stock 0.
- `wine_inventory/opened_update` (`revision`, `entry_id`, `preservation`,
  `note`, optional `opened_at`): changes a record.
- `wine_inventory/opened_finish` (`revision`, `entry_id`): ends a record; the
  stock is not changed.

`list` also returns `tags` and `open_bottles` per wine, and `create` and `save`
take `tags`.

## Action `wine_inventory.adjust`

```yaml
action: wine_inventory.adjust
data:
  name: Example Red
  vintage: 2020
  delta: -1
```

`vintage` and `location` (the storage place; an empty text means "without a
place") narrow the name down. Use `wine_id` instead when the name is still not
unique. A removal is logged as *drunk* unless you give `reason` (`drunk`,
`gifted` or `other`) and optionally a `note`; both are only allowed with a
negative `delta`. An addition (positive `delta`) is logged as bought unless
you give `source_type` (`bought`, `gift` or `other`); `source` (shop, winery or
giver), `price` (euros per bottle, only for bought) and `origin_note` are
optional. The booking is recorded for the user who runs the action, if there
is one.

## Action `wine_inventory.list`

Returns the wines in priority order. All filters are optional; by default only
wines in stock are listed.

```yaml
action: wine_inventory.list
data:
  status: [due_soon, past_window]
  wine_type: [red]
  location: Cellar # an empty text lists the wines without a storage place
  tags: [Christmas] # all of the tags must match
  open: false # true lists only wines with an open bottle
response_variable: cellar
```

The response has `as_of_year`, `bottles` (sum over the listed wines) and
`wines`, each with all stored fields (including `reserved`, `reserved_note`,
`tags` and `open_bottles`) plus `status`.

## Action `wine_inventory.open`

Records an opened bottle and, by default, takes one bottle out of the stock as
*drunk*. The wine is selected like in `adjust` (`wine_id`, or `name` with
`vintage` and `location`).

```yaml
action: wine_inventory.open
data:
  name: Example Red
  vintage: 2020
  preservation: gas # standard (default) or gas
  withdraw: false # only record it, leave the stock alone
  note: Coravin, glass 2
```

`withdraw` defaults to `true`; it is refused at stock 0. `note` is optional.
The booking is recorded for the user who runs the action, if there is one.

## Action `wine_inventory.finish`

Ends the oldest open record of a wine and books nothing. The wine is selected
like in `adjust`; a wine without an open bottle gives the error
`no_open_bottle`.

```yaml
action: wine_inventory.finish
data:
  name: Example Red
  vintage: 2020
```

## Action `wine_inventory.suggest`

Returns the suggestions of *What shall we open?* for scripts, notifications or
dashboards; changes nothing. All fields are optional.

```yaml
action: wine_inventory.suggest
data:
  count: 3 # 1 to 5
  wine_type: red
  tags: [for guests] # all must match
  location: Cellar # empty text: wines without a place
response_variable: suggestion
```

The response holds `as_of_year`, `open` (open bottles that still keep, with
the wine's `name`) and `suggestions`, each with `wine_id`, `name`, `producer`,
`vintage`, `vintage_kind`, `wine_type`, `location`, `status`, `drink_from`,
`drink_until`, `free_bottles`, `last_drunk_at` and `reasons` (codes such as
`due_soon` with `drink_until`, or `last_drunk` with `days`).

## Drinking sensors

Three sensors count the unreserved bottles per drinking status. They refresh on
every change and daily at 00:00:01.

| Entity | State | Attributes |
|:--|:--|:--|
| `sensor.wine_inventory_ready` | Bottles ready to drink | `wines` |
| `sensor.wine_inventory_due_soon` | Bottles to drink soon | `wines`, `most_urgent` |
| `sensor.wine_inventory_past_window` | Bottles past their window | `wines`, `most_urgent` |

- `wines` is the number of wines counted.
- `most_urgent` lists up to five wines in priority order, each with `name`,
  `producer`, `vintage`, `bottles`, `drink_until` and `wine_id`. It holds no
  prices, notes or places and is not recorded in the history.
- `due_soon` + `past_window` always equals `sensor.wine_inventory_priority`.
  Reserved bottles do not count in any of them.

Example Markdown card with the most urgent wines:

```yaml
type: markdown
title: Drink soon
content: >-
  {% for wine in state_attr('sensor.wine_inventory_due_soon', 'most_urgent') or [] %}
  - {{ wine.name }}{{ ' ' ~ wine.vintage if wine.vintage }} ({{ wine.bottles }}×), until {{ wine.drink_until }}
  {% endfor %}
```

## Calendar: drinking windows

`calendar.wine_inventory_drinking_windows` shows when the drinking status of
your wines changes. It is read-only and computed from the stock.

- All-day events on 1 January of the year of the change: *ready* in the first
  year of the window, *drink soon* in the year before it ends, *past window* in
  the year after it.
- One event per kind and year. The summary has counts only, for example
  "Drink soon: 3 wines (7 bottles)"; the description lists the wines with
  vintage, producer and bottles (at most 20 lines).
- Only unreserved bottles count. The text never contains prices, notes or
  places.
- Home Assistant's calendar trigger reads calendars up to 15 minutes late.

Show it with the native calendar card:

```yaml
type: calendar
entities:
  - calendar.wine_inventory_drinking_windows
```

## Blueprint: drinking window reminder (calendar)

Sends a notification to a phone on the day a drinking window changes (needs
Wine Inventory 0.10.0 or newer). Title and message are the summary and the
description of the calendar event. Inputs: phone, calendar, which kinds to
notify (default *drink soon* and *past window*) and an offset (default
`+18:00:00`, 18:00 on the day; `-168:00:00` fires a week before).

[![Import the blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FdotC0Re%2Fwine-inventory%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fwine_inventory%2Fdrinking_window_calendar.yaml)

Or import
`https://github.com/dotC0Re/wine-inventory/blob/main/blueprints/automation/wine_inventory/drinking_window_calendar.yaml`.

Which one? The monthly reminder below says "everything pending, once a month";
the calendar blueprint says "on the day it happens". They do not conflict.

## Blueprint: drinking reminder

Once a month, sends a notification to a phone with the Companion app listing
the wines to drink soon or past their window; nothing is sent when there are
none. Reserved bottles do not count: a wine whose bottles are all reserved is
left out, and the count and the list show only the unreserved bottles, as the
sensors and the calendar do. The Marketplace installs only the integration, so import the blueprint
separately:

[![Import the blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FdotC0Re%2Fwine-inventory%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fwine_inventory%2Fdrinking_reminder.yaml)

Or in Home Assistant: Settings → Automations & scenes → Blueprints → *Import
blueprint*, with
`https://github.com/dotC0Re/wine-inventory/blob/main/blueprints/automation/wine_inventory/drinking_reminder.yaml`.

## Blueprint: open bottle reminder

Needs Wine Inventory 0.11.0 or newer. Once a day (18:00 by default), sends a
notification to a phone with the Companion app naming the open bottles that are
past their usual time, for example "Bottle open for 31 days: Tawny Port 10 Jahre
– past its usual time". With *Notify on the last day too* it also names the
bottles that should be drunk today. Nothing is sent when there are none. It
reads `sensor.wine_inventory_open_overdue` and the `bottles` attribute of
`sensor.wine_inventory_open_bottles`. Import it separately:

[![Import the blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FdotC0Re%2Fwine-inventory%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fwine_inventory%2Fopen_bottle_reminder.yaml)

Or in Home Assistant: Settings → Automations & scenes → Blueprints → *Import
blueprint*, with
`https://github.com/dotC0Re/wine-inventory/blob/main/blueprints/automation/wine_inventory/open_bottle_reminder.yaml`.

## Cellar climate

Needs Wine Inventory 0.12.0 or newer. The integration reads an existing
temperature sensor and, optionally, a humidity sensor of your cellar, shows
them in the panel's Statistics view (current values, range, minimum and
maximum, a chart for 24 hours or 7 days), as a banner in the Stock view while
something is out of range, and as a line on the card ("Cellar 12.8 °C · 64 %",
`show_climate`), and warns through a problem entity.

**Set up:** Settings → Devices & services → Wine Inventory → Configure →
*Cellar climate*. Choose the temperature sensor (device class temperature)
and optionally the humidity sensor (device class humidity). The climate is
off while no temperature sensor is chosen.

| Option | Default |
|:--|:--|
| Temperature range | 10–15 °C (in Home Assistant's unit, stored in °C; at least 1 K wide) |
| Humidity range | 50–80 % (at least 4 points wide) |
| Delay before the problem starts | 30 minutes (0–240) |
| Hysteresis (fixed) | 0.5 K and 2 percentage points back inside |
| No data | after 60 minutes (fixed) |

A value must stay outside the range for the delay before the problem starts,
and it ends only when the value is back inside by the hysteresis. A sensor
that is unavailable or unknown counts as the problem "no data" after 60
minutes. Switching the climate on or off reloads the integration once, which
discards the undo entries; all other changes apply at once. With several
probes, combine them in a `min_max` helper and choose that helper.

**Entities** (only while the climate is configured):

- `binary_sensor.wine_inventory_climate_problem`, device class `problem`.
  Attributes: `reason` (`temperature_high`, `temperature_low`,
  `humidity_high`, `humidity_low`, `no_data`), `since`, `temperature`,
  `humidity` (last valid values in °C and %), `warning`, and `active` (every
  active reason with its own `since`, for example when it is both too warm and
  too humid).
- `switch.wine_inventory_climate_warning`, on by default. When it is off, the
  problem entity stays off (so no automation and no blueprint fires) and the
  Stock banner is hidden; values, ranges and the chart stay visible, marked
  "Warning off". The panel has the same switch. Useful while the cellar is
  aired.

If a chosen sensor no longer exists, a repair issue *A sensor of the cellar
climate is missing* appears; choose the sensor again or clear the temperature
sensor. A cellar that is too warm never raises a repair issue: that is what the
problem entity and the blueprint are for.

The panel uses two WebSocket commands:

- `wine_inventory/climate` (reading, like `list`): `configured`, the chosen
  `temperature_entity` and `humidity_entity`, the ranges `temperature_min`,
  `temperature_max` in `temperature_unit` (Home Assistant's unit),
  `humidity_min`, `humidity_max`, `delay_minutes`, and the entity IDs
  `problem_entity` and `warning_entity`.
- `wine_inventory/climate_warning` (`on`: true or false; booking permission):
  switches the warning switch. `not_found` while the climate is not set up.

What it never does: control any device, store its own measurements (the chart
uses Home Assistant's history), or handle a climate per place.

## Blueprint: cellar climate alert

Needs Wine Inventory 0.12.0 or newer. Sends a notification to a phone with the
Companion app when the cellar climate goes out of range, for example "Too warm
(18.2 °C, 61 %) since 14:20", and optionally when it is back in range. It
reacts to `binary_sensor.wine_inventory_climate_problem`. Import it separately:

[![Import the blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FdotC0Re%2Fwine-inventory%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fwine_inventory%2Fclimate_alert.yaml)

Or in Home Assistant: Settings → Automations & scenes → Blueprints → *Import
blueprint*, with
`https://github.com/dotC0Re/wine-inventory/blob/main/blueprints/automation/wine_inventory/climate_alert.yaml`.

Inputs: the problem entity (default as above), the phone, *Notify when back in
range* (default on), *Repeat every N hours while the problem lasts* (default
0, no repeat), and the language of the notification (English or German).

The time in the notification is the start of the current reason. A problem
that is already present when Home Assistant starts is reported if it began
after the last notification. A problem that ends during a restart sends no
"back in range".

The repeat does not depend on a running script, so it survives a restart or a
reload of Home Assistant. Every ten minutes the automation checks whether the
problem entity is still on and whether the last notification is at least the
chosen number of hours ago; it stops as soon as the problem ends. Because of
the ten-minute check, a repeat can come up to ten minutes late. Turning the
warning switch off sends no recovery notification.

## Development

- Python checks: open the dev container, or use any Python 3.14 environment on
  Linux or WSL, then `pip install -r requirements_test.txt`, `ruff check .`,
  `ruff format --check .`, `pytest`. Home Assistant tests do not run on Windows.
- Panel: see [frontend/README.md](frontend/README.md). The built bundle in
  `custom_components/wine_inventory/frontend/` is committed; CI rebuilds it and
  fails if it differs from the sources.
- Separate Home Assistant instance: `docker compose up -d`, then
  <http://localhost:8123>. The integration is mounted from
  `custom_components/wine_inventory`; restart the container after changes.
- What is released, proposed and not planned: [docs/roadmap.md](docs/roadmap.md).

## Privacy

Without an AI Task entity, nothing leaves Home Assistant. Each AI function
sends data to the chosen AI Task entity (and to the fallback entity if you
accept it after a failed request) only after you press its button. With a
cloud entity the data leaves your network. The integration stores and logs
neither the texts, photos and answers nor the prompts; logs carry exception
types only.

- **AI capture** (*From text*, *Photo*): the text you pasted, or the photos,
  exactly as you provide them; remove address and customer number from a text
  first. Nothing from your stock is added. Photos are scaled down in the
  browser, held in memory during the request and never written to disk.
- **Complete with AI:** the known values of the wine in the editor (name,
  producer, vintage or "non-vintage", type, size, region, grape) plus the
  knowledge blocks (the WebSocket command can leave single blocks out): up to 10 *other own
  entries* with the same name or producer (name, producer, vintage, type,
  region, grape, drinking window and its source); the *stock countries*, up to
  three with the number of entries and their share, once at least 5 entries
  have a known country; the style rules of thumb and a known producer name
  from the bundled lists; and up to 5 wine records and appellations from the
  optional local database file (source, producer, name, vintage, country,
  region, appellation, grape, type, drinking window and pairing of a wine
  record; name, country, grapes and types of an appellation). Never note, storage place, value,
  quantity, ID or tags.
- **What goes with …?:** your dish text (up to 500 characters) and, for up to
  300 wines that have at least one bottle that is not reserved, a reference,
  name, producer, vintage, type, region, grape and status. Never quantity,
  note, place or value.
- **Diagnostics:** only when you download the file; see
  [Reporting a problem](#reporting-a-problem) for what it holds.

Two things are outside the integration:

- With debug logging for `homeassistant.components.websocket_api` switched on,
  Home Assistant itself logs every incoming message, pasted texts and dishes
  included.
- The `ai_task` integration keeps the request in its in-memory chat log for a
  short time.

## Reporting a problem

Open an issue with the *Bug report* template at
<https://github.com/dotC0Re/wine-inventory/issues/new/choose> and attach the
diagnostics file:

1. Settings → Devices & services → Wine Inventory.
2. Click ⋮ → *Download diagnostics*.
3. Drag the file into the issue.

The file holds only what a bug report needs: the versions of the integration
and Home Assistant, the data format and the stored size, counts (wines,
bottles, log entries, and how many wines have a place, a value or a drinking
window), the limits, which options are set (yes or no), the platform, state and
photo support of the AI Task entities, the cellar climate settings as numbers
and states, the active repair issue IDs, the integration's entities, the last 10
error codes since the start and the load and save times.

It never holds names, producers, regions, grapes, notes, places, sources,
values, prices, ratings, user IDs, entry IDs or times, AI texts or photos.
Entity IDs are redacted. A new field stays out of the file until it is added to
an allowlist in `diagnostics.py`; a test with sentinel values checks this.

Do not post wine data, tokens or addresses, and no debug logs of
`homeassistant.components.websocket_api`: they contain purchase texts. If the
integration does not load, Home Assistant offers no download; then name the
repair text in the issue instead.

## License

MIT, see [LICENSE](LICENSE).

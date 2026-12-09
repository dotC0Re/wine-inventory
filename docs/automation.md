# Automations and dashboards

The entities, actions, blueprints and WebSocket commands of Wine Inventory.
For the panel itself, see the [User guide](user-guide.md).

- [Dashboard card](#dashboard-card)
- [Sensors](#sensors)
- [Calendar: drinking windows](#calendar-drinking-windows)
- [Cellar climate](#cellar-climate)
- [Blueprints](#blueprints)
- [Actions](#actions)
- [WebSocket commands](#websocket-commands)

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
"Cellar 12.8 °C · 64 %" turns to the attention colour while the climate is out
of range; `show_climate: false` hides it.

## Sensors

| Entity | State | Attributes |
|:--|:--|:--|
| `sensor.wine_inventory_bottles` | Bottles in stock | |
| `sensor.wine_inventory_priority` | Bottles to drink soon or past their window that are not reserved | |
| `sensor.wine_inventory_consumed_this_year` | Bottles consumed this year | `drunk`, `gifted`, `other` |
| `sensor.wine_inventory_ready` | Unreserved bottles ready to drink | `wines` |
| `sensor.wine_inventory_due_soon` | Unreserved bottles to drink soon | `wines`, `most_urgent` |
| `sensor.wine_inventory_past_window` | Unreserved bottles past their window | `wines`, `most_urgent` |
| `sensor.wine_inventory_open_bottles` | Open bottles | `bottles` |
| `sensor.wine_inventory_open_overdue` | Open bottles past their usual time | |

- `wines` is the number of wines counted.
- `most_urgent` lists up to five wines in priority order, each with `name`,
  `producer`, `vintage`, `bottles`, `drink_until` and `wine_id`.
- `bottles` lists up to 10 open bottles, each with `wine`, `days` and `state`
  (`fresh`, `last_day` or `past`).
- `due_soon` + `past_window` always equals `sensor.wine_inventory_priority`.
  Reserved bottles do not count in any of them.
- All sensors refresh on every change and daily at 00:00:01. Their attributes
  hold no prices, notes or places, and the lists are not recorded in the
  history.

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
- One event per kind and year. The summary has counts only, for example "Drink
  soon: 3 wines (7 bottles)"; the description lists the wines with vintage,
  producer and bottles (at most 20 lines).
- Only unreserved bottles count. The text never contains prices, notes or
  places.
- Home Assistant's calendar trigger reads calendars up to 15 minutes late.

```yaml
type: calendar
entities:
  - calendar.wine_inventory_drinking_windows
```

## Cellar climate

These entities exist only while the cellar climate is configured (see the
[User guide](user-guide.md#cellar-climate)).

- `binary_sensor.wine_inventory_climate_problem`, device class `problem`.
  Attributes: `reason` (`temperature_high`, `temperature_low`,
  `humidity_high`, `humidity_low`, `no_data`), `since`, `temperature`,
  `humidity` (last valid values in °C and %), `warning`, and `active` (every
  active reason with its own `since`, for example when it is both too warm and
  too humid).
- `switch.wine_inventory_climate_warning`, on by default. While it is off, the
  problem entity stays off, so no automation and no blueprint fires.

## Blueprints

The Marketplace installs only the integration; import each blueprint you want
with its button, or in Home Assistant under Settings → Automations & scenes →
Blueprints → *Import blueprint* with the link given. All of them notify a phone
with the Companion app.

| Blueprint | What it does | Import |
|:--|:--|:--|
| Drinking reminder | Once a month, the wines to drink soon or past their window | [![Import](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FdotC0Re%2Fwine-inventory%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fwine_inventory%2Fdrinking_reminder.yaml) |
| Drinking window reminder | On the day a drinking window changes, from the calendar | [![Import](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FdotC0Re%2Fwine-inventory%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fwine_inventory%2Fdrinking_window_calendar.yaml) |
| Open bottle reminder | Once a day, the open bottles past their usual time | [![Import](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FdotC0Re%2Fwine-inventory%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fwine_inventory%2Fopen_bottle_reminder.yaml) |
| Cellar climate alert | When the cellar climate goes out of range, and back | [![Import](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FdotC0Re%2Fwine-inventory%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fwine_inventory%2Fclimate_alert.yaml) |

The links for *Import blueprint*:

- `https://github.com/dotC0Re/wine-inventory/blob/main/blueprints/automation/wine_inventory/drinking_reminder.yaml`
- `https://github.com/dotC0Re/wine-inventory/blob/main/blueprints/automation/wine_inventory/drinking_window_calendar.yaml`
- `https://github.com/dotC0Re/wine-inventory/blob/main/blueprints/automation/wine_inventory/open_bottle_reminder.yaml`
- `https://github.com/dotC0Re/wine-inventory/blob/main/blueprints/automation/wine_inventory/climate_alert.yaml`

### Drinking reminder

Once a month, lists the wines to drink soon or past their window; nothing is
sent when there are none. Reserved bottles do not count: a wine whose bottles
are all reserved is left out, and the count and the list show only the
unreserved bottles, as the sensors and the calendar do.

### Drinking window reminder

Notifies on the day a drinking window changes. Title and message are the
summary and the description of the calendar event. Inputs: phone, calendar,
which kinds to notify (default *drink soon* and *past window*) and an offset
(default `+18:00:00`, 18:00 on the day; `-168:00:00` fires a week before).

Which one? The monthly reminder says "everything pending, once a month"; the
calendar blueprint says "on the day it happens". They do not conflict.

### Open bottle reminder

Once a day (18:00 by default), names the open bottles that are past their usual
time, for example "Bottle open for 31 days: Tawny Port 10 Jahre – past its
usual time". With *Notify on the last day too* it also names the bottles that
should be drunk today. Nothing is sent when there are none. It reads
`sensor.wine_inventory_open_overdue` and the `bottles` attribute of
`sensor.wine_inventory_open_bottles`.

### Cellar climate alert

Notifies when the cellar climate goes out of range, for example "Too warm
(18.2 °C, 61 %) since 14:20", and optionally when it is back in range. It reacts
to `binary_sensor.wine_inventory_climate_problem`.

Inputs: the problem entity (default as above), the phone, *Notify when back in
range* (default on), *Repeat every N hours while the problem lasts* (default 0,
no repeat), and the language of the notification (English or German).

- The time in the notification is the start of the current reason. A problem
  that is already present when Home Assistant starts is reported if it began
  after the last notification. A problem that ends during a restart sends no
  "back in range".
- The repeat does not depend on a running script, so it survives a restart or
  a reload of Home Assistant. Every ten minutes the automation checks whether
  the problem entity is still on and whether the last notification is at least
  the chosen number of hours ago; it stops as soon as the problem ends. A
  repeat can therefore come up to ten minutes late.
- Turning the warning switch off sends no recovery notification.

## Actions

### `wine_inventory.adjust`

Books bottles in or out.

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
negative `delta`. An addition (positive `delta`) is logged as bought unless you
give `source_type` (`bought`, `gift` or `other`); `source` (shop, winery or
giver), `price` (euros per bottle, only for bought) and `origin_note` are
optional. The booking is recorded for the user who runs the action, if there is
one.

### `wine_inventory.list`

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
`tags`, `counted_at` and `open_bottles`) plus `status`.

### `wine_inventory.open`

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

### `wine_inventory.finish`

Ends the oldest open record of a wine and books nothing. The wine is selected
like in `adjust`; a wine without an open bottle gives the error
`no_open_bottle`.

```yaml
action: wine_inventory.finish
data:
  name: Example Red
  vintage: 2020
```

### `wine_inventory.suggest`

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

The response holds `as_of_year`, `open` (open bottles that still keep, with the
wine's `name`) and `suggestions`, each with `wine_id`, `name`, `producer`,
`vintage`, `vintage_kind`, `wine_type`, `location`, `status`, `drink_from`,
`drink_until`, `free_bottles`, `last_drunk_at` and `reasons` (codes such as
`due_soon` with `drink_until`, or `last_drunk` with `days`).

## WebSocket commands

The panel talks to Home Assistant through WebSocket commands of the type
`wine_inventory/…`. Reading needs a signed-in user; writing follows the booking
permission. Changes that replace stored data check the `revision` of the last
`list`; relative bookings such as `adjust` and `open` need none. The full
contract is in the [specification](specification.md).

**History.** Every signed-in user may read them. All three take a period:
either `year`, or `start` and `end` as local days `YYYY-MM-DD` (both included,
either may be left out). Without them they cover everything.

- `history`: the consumption history, newest first, filtered by period,
  `reason`, `wine_id`, `query` and `user_id` (an empty text lists the removals
  without a user), with totals and the names of the users.
- `history_csv`: the same selection as a CSV file for spreadsheets (English or
  German separators and headers, UTF-8 with BOM).
- `history_stats`: the statistics of a period with the bottles per month, how
  long the stock lasts, and the additions (bought, gifts, spending, top shops,
  givers).

`history` and `history_csv` list the additions instead of the removals with
`direction: in`; they then filter by `source_type` (`bought`, `gift`, `other`)
instead of `reason`, and the search also looks at the shop or giver.

**Tags and opened bottles.**

- `tag_rename` (`revision`, `from`, `to`): renames a tag in the catalogue and
  the archive; an existing `to` merges. Result: `revision`, `changed`.
  `tag_not_found` when nobody has `from`.
- `tag_delete` (`revision`, `tag`): removes a tag everywhere.
- `open` (`wine_id`, optional `withdraw` (default `true`), `preservation`
  (`standard` or `gas`), `note`, `opened_at`): records an opened bottle and,
  with `withdraw`, books one bottle as *drunk*. Result: `revision`,
  `opened_id`, `consumption_id` (`null` without a withdrawal), `previous`,
  `quantity`. Refused with `quantity_below_zero` when it withdraws at stock 0.
- `opened_update` (`revision`, `entry_id`, `preservation`, `note`, optional
  `opened_at`): changes a record.
- `opened_finish` (`revision`, `entry_id`): ends a record; the stock is not
  changed.

`list` also returns `tags`, `counted_at` and `open_bottles` per wine, and
`create` and `save` take `tags`.

**Stocktake.** `count` (`wine_id`, `quantity`, `expected`) sets the counted
stock and the time of the count. It checks `expected` instead of the revision:
when the stock is no longer `expected`, it fails with `count_changed` (with the
stock now) and changes nothing. A count writes no log entry and can be undone.

**Cellar climate.**

- `climate` (reading, like `list`): `configured`, the chosen
  `temperature_entity` and `humidity_entity`, the ranges `temperature_min`,
  `temperature_max` in `temperature_unit` (Home Assistant's unit),
  `humidity_min`, `humidity_max`, `delay_minutes`, and the entity IDs
  `problem_entity` and `warning_entity`.
- `climate_warning` (`on`: true or false; booking permission): switches the
  warning switch. `not_found` while the climate is not set up.

**Restore.** A large export (a log of 20,000 entries has about 5 MB) is more
than a Home Assistant WebSocket message may carry, so `restore` also takes
`json_gzip` instead of `json`: the export text, gzip-compressed and
base64-encoded. Exactly one of the two is required, and the decompressed text
may have at most 64 MiB.

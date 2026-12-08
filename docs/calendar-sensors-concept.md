# Drinking windows as a calendar and more drinking sensors – concept (draft, 2026-12-08)

Status: proposal for the client, K-1 to K-9 open. It builds V-18 and V-19 of
`docs/feature-ideas.md` as release 0.10.0. A decision (E-17) and a contract in the
specification (B.8.11) follow once the client agrees. It records two points where the
proposal departs from the specification as written (section 7, "Conflicts").

## 1 Goal

The panel and the card show *what* should be drunk. The client wants Home Assistant itself to
say *when* something changes, so that automations and dashboards need no template tricks:

- **Calendar:** a read-only calendar `calendar.wine_inventory_drinking_windows` that shows
  when wines become ready, become due soon and leave their window. Automations use the
  normal calendar trigger with an offset ("at 18:00 on the day a window ends", "a week
  before").
- **Sensors:** bottle counts per drinking status, so that a dashboard or a notification can
  show "5 bottles to drink soon, 2 past the window" and the five most urgent wines, without
  calling the action `wine_inventory.list`.

Nothing here changes how wines are stored or booked.

## 2 What exists today (0.9.0)

- **Window data:** each wine has `drink_from` and `drink_until`, whole years (1900 to
  2200), both set or both empty, and `maturity_source` (`manual`, `source_text`,
  `ai_estimate`, `unknown`). There is no day, no month and no peak year (B.3).
- **Status (B.5.3, `drinking_status()` in `inventory.py`)**, computed for the HA local year
  *y*, first matching row wins: no window `unknown`; *y* < `drink_from` `too_early`;
  *y* > `drink_until` `past_window`; `drink_until` ≤ *y* + 1 `due_soon`; otherwise `ready`.
  There is **no stored or computed "peak"**. The status is guidance, not an expiry date.
- **Status changes only on 1 January.** So the three transitions of a wine are fixed by its
  years: `ready` from 1 January of `drink_from`, `due_soon` from 1 January of
  `drink_until` − 1 (or of `drink_from` for a short window), `past_window` from 1 January of
  `drink_until` + 1.
- **Sensors (`sensor.py`, B.8):** `sensor.wine_inventory_bottles`,
  `sensor.wine_inventory_priority` (bottles with `due_soon` or `past_window`, reserved
  bottles left out, B.8.9) and `sensor.wine_inventory_consumed_this_year`. All have
  `state_class` measurement, no unit, a translated name, the one device
  "Wine Inventory", and are refreshed after every change (dispatcher `SIGNAL_CHANGED`) and at
  00:00:01 every day. The specification says "No attributes with lists" (B.8); the only
  attributes are the numbers of the consumed sensor.
- **Action `wine_inventory.list` (V-03):** returns wines with `status`, filterable by status,
  type, stock and place, plus `bottles`; it is what the monthly blueprint uses.
- **Blueprint V-04** `blueprints/automation/wine_inventory/drinking_reminder.yaml`: on a
  chosen day of the month at a chosen time, a phone notification listing the wines with
  `past_window` and `due_soon`, only if there are any. It polls; it does not know about
  the moment a status changes.
- **Reservations (B.8.9):** a wine may have `reserved` bottles; they are not counted as
  priority and are excluded from *What goes with …?*. The reservation note may contain names
  of people (F-81) and is never sent anywhere beyond the panel.
- **Archived wines** (history, B.8.8) are outside the catalog and have no stock.
- **Dashboard card (B.8.4, `frontend/src/card/`):** reads `wine_inventory/list` over the
  WebSocket and shows the priority wines (`due_soon`, `past_window`) in priority order, up to
  `max_items`. It does not use the sensors.
- **Platforms:** `PLATFORMS = [Platform.SENSOR]`; the manifest has `iot_class: calculated`,
  `integration_type: service`; no calendar yet.

## 3 How other tools do it (research 2026-12-08)

| Tool | What they do | Source |
|:--|:--|:--|
| CellarTracker | *Ready to Drink* report ranks the cellar by an index from the drinking window; a wine past the end of its window gets a 100-point penalty so that it comes first (can be turned off). The separate *Drinkability Alert* (community based) labels a wine "Drink Now" when more than 85 % of the bottles held by the community are consumed. No calendar, no push. Users on the forum say the alerts tend to flag wines too early. | support.cellartracker.com articles 28, 103, 104; wineberserkers.com thread |
| InVintory | *Ready to Drink* section on the home screen: bottles currently in their ideal window; a *Drink Soon* tag marks the most urgent; bottles move in and out as windows open and close; the article describes no alerts or reminders; upcoming windows only in analytics. Premium. | invintory.com blog "ready to drink wine collection feature" |
| Cellarion (open source, with a Home Assistant integration) | Five sensors: *Bottles at peak* (attribute: ready list with name, vintage, drink-to year, ID), *Bottles declining* (attribute: up to 10 urgent bottles), *not ready*, *early window*, *late window* (numbers only). Bottle states `not-ready, early, peak, late, declining` from a window of `drink-from`, `peak` and `drink-to` years; the bundled card shows five bottles per list. No calendar. | github.com/jagduvi1/ha-cellarion |
| Grocy (HA integration, custom) | Binary sensors *expired / expiring / overdue / missing products*, disabled by default; the list of products is an attribute (`expiring_products`). One fork adds an optional calendar entity built from Grocy's dated items. | github.com/custom-components/grocy; github.com/kerozoli/grocy; github.com/WegoW/grocy |
| Waste collection (Twente Milieu core integration, HACS "Waste Collection Schedule", Garbage Collection) | A `calendar` entity of all-day events plus a sensor for the next date. Users remind themselves with the calendar trigger, `event: start` and a negative offset ("17:00 the day before"). Known pain: the trigger re-reads the calendar only every 15 minutes, so tests right after an edit fail. | home-assistant.io/integrations/twentemilieu; github.com/mampfes (waste collection schedule); community thread 557886 |
| VinoCell, Vivino, Wine Cellar Manager, HomeCave, Tessvine, Mealie | **Not checked in detail for this concept**; the earlier market comparison (`feature-ideas.md`, B.12) lists "drink soon" views for them. No calendar feed was found in any of them. | – |

Home Assistant rules that shape the design (developer documentation):

- **Calendar entity:** read-only by default; needs only the property `event` (the current or
  next event, state `on` while one is running) and `async_get_events(hass, start_date,
  end_date)`, which the panel, the action `calendar.get_events` and the calendar trigger all
  use. An all-day event uses `date` values, `start` inclusive and `end` exclusive; start and
  end must both be dates or both datetimes. The trigger takes `event: start` or `end` and an
  `offset`, reads the calendar every 15 minutes, and exposes `trigger.calendar_event`
  (summary, start, description …); automations should use mode `queued` or `parallel` so that
  events starting together are not lost.
- **Sensors:** avoid `extra_state_attributes` for values that change often, because each
  change is written to the database; use `state_class` measurement for a value read now; use
  a translation key for the name.
- **Recorder:** attributes above 16,384 bytes are not stored (a warning is logged); an entity
  excludes attributes from the database with `_unrecorded_attributes`.

Findings:

1. **Peak is a data field in Cellarion** (a third year), not a computation. Here there is
   none, and the status model already has the useful states. Inventing a peak from a
   two-year range would be arbitrary.
2. **The useful sensor set is a partition of bottles by status**, with the urgent wines as
   an attribute list. Cellarion proves the pattern works in a dashboard.
3. **No wine tool offers a calendar.** The model to copy is waste collection: all-day events,
   a trigger with an offset, one reminder per date, not per item.
4. **Year-only windows put every event on 1 January.** One event per wine would pile 20 or
   more entries on the same day. Waste collection solves the same thing by one event per
   date and kind.
5. Lists as attributes are common (Grocy, Cellarion) and acceptable when short, capped and
   excluded from the recorder.

## 4 Proposed variant

### 4.1 Idea

Both features are views of the one status rule that exists. Nothing new is stored, nothing is
migrated, the export format stays 6. The calendar lists the **moments at which a status
changes**; the sensors count the **bottles in each status now**. They therefore always agree
with the panel, the card, the priority sensor and the monthly blueprint.

### 4.2 Calendar: events and data

**Entity:** `calendar.wine_inventory_drinking_windows` ("Drinking windows" / "Trinkfenster"),
unique ID `wine_inventory_drinking_windows`, translation key, `has_entity_name`, the existing
device. Read-only: no create, update or delete flag; the calendar panel shows no edit
buttons. Computed on demand from the stock; nothing is stored.

**Which events.** A wine produces an event in each year in which its status changes, naming
the new status. That gives three kinds:

| Kind | Day (all day) | Meaning | Summary (English) |
|:--|:--|:--|:--|
| `ready` | 1 January of `drink_from` | Window opens | "Ready to drink: 2 wines (6 bottles)" |
| `due_soon` | 1 January of `drink_until` − 1 (not before `drink_from`) | Last two years of the window start | "Drink soon: 3 wines (7 bottles)" |
| `past_window` | 1 January of `drink_until` + 1 | Window is over | "Window over: 1 wine (2 bottles)" |

- **Same-day collapse (generic rule):** for each wine take the candidate years
  `drink_from`, `drink_until` − 1 and `drink_until` + 1, compute `drinking_status()` for the
  year and for the year before, and emit an event only where they differ. A window of
  2026–2027 therefore has no `ready` event (it is `due_soon` already in 2026), a window of
  2026–2026 likewise. This reuses `drinking_status()` so the calendar cannot drift from the
  rule.
- **Year-only windows → dates:** the status changes at the turn of the year, so the event is
  the single all-day date 1 January of that year (`start` = that date, `end` = the next day,
  exclusive). The panel never shows a more exact date than the data has. The description says
  "Window 2026–2030" and "last year of the window: 2029".
- **All-day, single day**, not multi-day spans: a span over a year would cover the whole
  calendar view and would not give the trigger a meaningful `start`. The trigger fires on
  the day the status changes, like the sensors, which change at 00:00:01 that day.
- **Grouped per kind and year**, not one event per wine: all events of one kind in one year
  share one day, so a single event with the list of wines in its description is one entry in
  the calendar and one trigger and one notification. Per wine would be, for a 100-bottle
  cellar, 20 to 40 identical-looking entries on 1 January.
- **Stable `uid`:** `<kind>-<year>` (for example `due_soon-2027`), so that the kind can be
  selected in a template condition (`trigger.calendar_event.uid`, to be verified in the dev
  instance that the trigger passes it on; otherwise match the start of the summary).
- **Which wines:** only wines in the catalog with `quantity` − `reserved` ≥ 1. Stock 0 and
  archived wines make no events (nothing to drink); a wine with only reserved bottles
  makes none, because B.8.9 takes reserved bottles out of the priority. The count in the
  summary is of unreserved bottles. A wine regains its events as soon as a bottle is back
  or a reservation is lifted.
- **Past events:** the same rule applies for past years, listing wines that are in stock now
  ("Window over 2024: 1 wine") so that the calendar view shows what is overdue; no history
  of wines that are gone.
- **Range handling:** `async_get_events(start, end)` builds the year → kind → wines map once
  (one pass over the wines, about 100 to 1,000) and returns the events whose day lies in
  the range, sorted by start. Years outside 1900 to 2200 are never produced.
- **`event` property:** the running event (the day itself) or the next one after today, or
  `None`. The entity calls `async_write_ha_state()` on `SIGNAL_CHANGED` and at the turn of the
  day, like the sensors, so the state and the next event stay current. The calendar trigger
  reads the calendar itself; its delay of up to 15 minutes after a change is Home Assistant's
  and is documented in the README.

**Text (summary and description).**

- Summary as in the table, counts only. Description: one line per wine
  "Name Vintage – Producer (2×)", most urgent first (earliest `drink_until`, then name, the
  existing `priority_sort_key`), at most 20 lines, then "… and 4 more wines". A line for a
  `ready` event carries "until 2030", for the others nothing more.
- **Privacy:** only name, producer, vintage and the number of unreserved bottles. **Never**
  the reference value, prices, origin, notes, storage place, rating, the reservation note or
  the persons. The calendar is readable by every Home Assistant user and can be forwarded by
  other integrations or voice assistants. The `location` field of the event stays empty.
- **Language:** the integration has no per-user language on the server side. The strings (six
  summary templates) come from a small table in English and German; German when
  `hass.config.language` starts with `de`, else English, the rule the panel title uses
  (B.8.1). Entity names are in `translations/en.json` and `de.json`. The blueprint of 4.5 uses
  the event text as it is, so it needs no language input.

### 4.3 Sensors

All new sensors extend the existing `WineInventorySensor` (state class measurement, no unit
like the existing three, refreshed on `SIGNAL_CHANGED` and daily at 00:00:01), unique ID and
entity ID `sensor.wine_inventory_<key>`, translated names, same device. The state is the
number of **unreserved bottles**, as the priority sensor counts them.

| Entity | English name | German name | State | Attributes |
|:--|:--|:--|:--|:--|
| `sensor.wine_inventory_ready` | Ready to drink | Trinkreif | bottles with status `ready` | `wines` (number of wines) |
| `sensor.wine_inventory_due_soon` | Drink soon | Bald trinken | bottles with `due_soon` | `wines`, `most_urgent` |
| `sensor.wine_inventory_past_window` | Past window | Fenster überschritten | bottles with `past_window` | `wines`, `most_urgent` |

- **A partition, not a "peak":** `ready` is exactly what the panel filter "Ready" shows (F-08)
  and what the status table calls `ready`. The three statuses do not overlap, so
  `due_soon + past_window` equals the existing `sensor.wine_inventory_priority`; a unit test
  holds that identity. "Peak" is not defined (see K-2): with year-only windows there is no
  honest peak; the `due_soon` sensor is the practical "now is the time".
- **`most_urgent`:** a list of at most **five** entries in priority order (`priority_sort_key`):

  | Field | Content |
  |:--|:--|
  | `name`, `producer` | text, cut at 60 characters; `producer` may be `null` |
  | `vintage` | integer or `null` |
  | `bottles` | unreserved bottles of this variant |
  | `drink_until` | integer |
  | `wine_id` | for scripts that then call `wine_inventory.adjust` or `list` |

  No value, price, note, place or reservation note. About 120 bytes per entry, so under
  1 KB in all, far below the recorder's 16,384-byte limit.
- **Recorder:** `_unrecorded_attributes = frozenset({"most_urgent"})` on the two sensors, so
  the list never reaches the database; the state and the small number `wines` are recorded
  like the existing attributes. The sensors change only on a booking, an edit or on 1 January:
  a few state rows a week, no continuous load. This stays within the reason for "few entities"
  in B.8. `state_class` measurement means long-term statistics for the three counts (a
  small, useful curve of the cellar's maturity); that is the same as the existing sensors.
- **Entity category:** none (they are primary values, not diagnostics); no entity is disabled
  by default (three more entities, as the client asked for dashboards).
- **Existing sensors do not change**: `bottles`, `priority`, `consumed_this_year` keep their
  state, name and attributes, so existing dashboards and automations work.
- **Computation:** a new function `drinking_overview(wines, year)` next to `summarize()`
  returns the counts and the lists; `summarize()` and therefore the `list` command, the
  action and the card contract are **not** extended. Each sensor reads it through
  `WineInventory`; a one-entry cache keyed on `(revision, year)` avoids computing the status
  of all wines five times per change (not needed at 100 wines, cheap at 1,000).

### 4.4 Panel and card

- **Panel:** no change. The status, the sorting and the "starts next year" hint are there
  already; the calendar and the sensors are Home Assistant's own views.
- **Dashboard card:** no change in 0.10.0. It already lists the priority wines from the
  WebSocket and does not need the sensors. The README gets two copy-paste examples: an
  entities/Markdown card using `most_urgent`, and the native calendar card showing
  `calendar.wine_inventory_drinking_windows`.
- The only user-visible additions are therefore three sensors, one calendar and a blueprint.

### 4.5 Automations

- **Calendar trigger (the point of V-18):** `trigger: calendar`, `event: start`, `entity_id:
  calendar.wine_inventory_drinking_windows`, `offset: "+18:00:00"` fires at 18:00 on the day
  of a status change; a negative offset such as `"-168:00:00"` fires a week earlier. Mode
  `queued` or `parallel`, because a `ready` and a `due_soon` event can fall on the same day.
  The notification text can be `trigger.calendar_event.summary` and `.description`.
- **Blueprint "Drinking window reminder (calendar)"** next to the monthly one
  (`blueprints/automation/wine_inventory/drinking_window_calendar.yaml`): inputs phone, the
  calendar (default the entity above), which kinds (checkboxes `ready`, `due_soon`,
  `past_window`, default the last two), the offset (default `+18:00:00`), mode `queued`.
  Message = the event's summary and description. It does not call `wine_inventory.list`.
- **Relation to V-04:** the monthly blueprint stays as it is. It answers "remind me monthly of
  everything pending", the calendar blueprint "tell me the day it happens". The two do not
  conflict; the README says which to choose. Doing the monthly job on the sensors would
  change a released blueprint and is not proposed.
- **A window changes** (edit, AI estimate confirmed, restore): nothing is stored, so the
  calendar and sensors follow at once; the entity writes its state on `SIGNAL_CHANGED`. An
  automation waiting on an old event is re-evaluated at the trigger's next read (up to 15
  minutes), which is Home Assistant's behaviour and the same for every calendar.

### 4.6 Edge cases

| Case | Behaviour |
|:--|:--|
| No window (`unknown`) | No events; counted in no new sensor (as today in `unknown`). |
| Window already past on entry | A `past_window` event in the past year; no future event. |
| `too_early` wine | One future `ready` event (and `due_soon`, `past_window` later). |
| Window of one or two years | Only `due_soon` and `past_window` events (same-day collapse). |
| Wine reaches 0 bottles, is archived or deleted | Its events disappear at once; they return if bottles are added again. |
| All bottles of a wine reserved | No events, not in the sensors (B.8.9); partly reserved: only the unreserved bottles count. |
| New year | Sensors change at 00:00:01 (as `priority` does today); the calendar `event` moves on at the same time. |
| Two kinds on the same day | Two events; sorted by kind order `past_window`, `due_soon`, `ready` (most urgent first). |
| Names with line breaks or very long | Cut and flattened to one line (as for entry notes). |
| Many wines in one event | Description capped at 20 lines plus "… and n more". |
| Read-only HA user | Can read the calendar and sensors; Home Assistant has no per-entity read control here, which is why 4.2 keeps notes, prices and places out. |

### 4.7 Stages

| Stage | Content |
|:--|:--|
| C1 | Pure logic: `drinking_overview()`, transitions and grouped events, text tables en/de; unit tests |
| C2 | Three sensors, `_unrecorded_attributes`, translations; tests |
| C3 | `calendar.py`, platform in `PLATFORMS`, entity, `async_get_events`, `event`, translations; tests |
| C4 | Blueprint, README (examples, 15-minute note), specification B.8.11 and E-17, version 0.10.0, dev-instance evidence |

C1 and C2 form a small release alone; C3 is the larger half. Estimate (S per V-18 and V-19,
but together a little more): about **1.5 to 2 working days** including the specification text
and the dev-instance run: C1 0.5, C2 0.25, C3 0.5, C4 0.5 to 0.75.

### 4.8 Tests to add

- `tests/test_drinking_overview.py`: partition identity (`ready + due_soon + past_window` plus
  `too_early` and `unknown` equal the stock); `due_soon + past_window` equals
  `summary["priority_bottles"]`; reserved bottles left out, a fully reserved wine absent;
  stock 0 absent; ordering and the cap of five; field names exactly as in 4.3 (no value, note,
  place or reservation note leaks).
- `tests/test_calendar_events.py`: each window length (1, 2, 3, 10 years) gives the expected
  kinds and days; same-day collapse; all-day dates with exclusive end; range filtering at the
  edges (a range ending on 1 January, spanning years, empty); events outside 1900 to 2200
  absent; stable `uid`; description capped at 20; German and English text; nothing but
  name, producer, vintage and count in the text.
- `tests/test_calendar_entity.py` (HA test harness like `test_sensor_consumed.py`): the entity
  is created and read-only, `event` with a frozen clock (on the day: the running event; before:
  the next; after the last: `None`), state change after `adjust` and after `save` of a
  window, day rollover, `calendar.get_events` returns the same events, unload removes it.
- `tests/test_sensor_drinking.py`: three sensors with names and translations in both
  languages, `most_urgent` not in recorded attributes (the class attribute), refresh on change
  and at the daily tick, the three older sensors unchanged.
- `tests/test_blueprint.py`: the new blueprint parses, its inputs and the `calendar` trigger
  with an `offset` input are present.
- Existing translation and spec-consistency tests keep passing; `ruff check .`,
  `ruff format --check .`, `pytest`.

### 4.9 Acceptance in the dev instance

1. After the update the three sensors and the calendar exist, with English and German names.
2. With the test stock (sample windows from the fixtures): the counts equal the panel
   filters *Ready* and *Priority*; the sum of two sensors equals `sensor.wine_inventory_priority`.
3. The Home Assistant calendar view shows the events on 1 January of the right years; the
   description lists the wines; no price, note or place appears.
4. `calendar.get_events` for a range returns the same events; opening it in the calendar
   panel shows no edit buttons.
5. Changing a window or a reservation in the panel changes the calendar and the sensors
   within a second (not counting the trigger's 15-minute read).
6. A test automation with the calendar trigger and an offset fires on a freshly created event
   within the documented delay (set the helper date by moving the test window to the current
   year, or shift the clock in the dev instance); mode `queued`.
7. `most_urgent` is visible in the sensor attributes, absent from the history graph and the
   database attributes of the states (checked in the dev instance's `states` data).
8. Storage and export untouched: export format still 6, restore of a 0.9.0 export works.

## 5 Storage and performance

- **Storage:** none. No new field, no migration (`Store` minor version stays 6), export format
  6, restore takes 1 to 6 as before.
- **Calendar:** one pass over the wines per call and a small dictionary of years; for 1,000
  wines microseconds to a few milliseconds. The calendar is called by the frontend per view and
  by the trigger every 15 minutes.
- **Sensors:** state writes on a booking and daily; `most_urgent` about 120 bytes per entry,
  five entries, never recorded. Long-term statistics for three more counts: three rows per
  hour of five-minute statistics compaction, negligible.
- **Event count:** at most three kinds per year over the span of all windows, a few dozen
  events over the whole range.

## 6 Not proposed

| Idea | Reason |
|:--|:--|
| A "peak" status or sensor | The data holds no peak; a rule such as "the middle third" or "the last year" would be an invented number that the panel would not show. `ready` and `due_soon` already express "now". A peak year per wine could be an optional field later. |
| One event per wine | Piles identical entries on 1 January and gives one notification per wine; grouped events give one per kind and year. |
| Multi-day events spanning the window | Cover the whole view and give the trigger no useful moment. |
| Writable calendar (create, drag or delete events) | The window belongs to the wine; an edit in the calendar would have to change the wine. Edit in the panel. |
| Exact days (an anniversary, "window ends 30 June") | Windows are years; showing a day would claim precision the data does not have. |
| A calendar of consumption or acquisitions | Not asked; the history views and the CSV export cover it. |
| An iCalendar feed or URL | Would expose wine names outside Home Assistant. |
| A sensor per wine or a binary sensor "something is due" | Many entities; the counts and the calendar cover it. A template binary sensor on the count is one line for users. |
| A timestamp or date sensor "next change" | The calendar's `event` property and `calendar.get_events` give it. |
| Own notifications from the integration | The blueprint and the user's own automations do that (V-04 style); the integration sends nothing. |
| Changing `summary` / `list` | Contract unchanged; new function instead. |
| Replacing the monthly blueprint by the calendar | Released and different in purpose (see 4.5). |
| Events for `too_early` ("not yet") or for `unknown` windows | Nothing happens on those dates. |
| Prices, values, origin, notes, places or reservation notes in event text or attributes | Privacy (4.2). |
| Card change | The card already shows the priority wines; examples in the README are enough. |

## 7 Decisions for the client

| No. | Question | Recommendation |
|:--|:--|:--|
| K-1 | Which calendar events? (a) V-18 as written: window opens, window ends. (b) The three status changes `ready`, `due_soon`, `past_window`, grouped per kind and year. (c) One event per wine. | (b). The same days as the sensors change, matches the status rule, one reminder per day and kind; (a) loses the useful "last two years" moment, (c) is noisy. |
| K-2 | What is "peak" for the sensors? (a) No peak; sensors per status `ready`, `due_soon`, `past_window`. (b) `ready` plus `due_soon` as "in window". (c) Invent a peak (middle third or last year). (d) Add an optional peak year to the wine later. | (a), (d) only if you want it later. (b) would overlap `due_soon` and the priority sensor; (c) is an invented number. |
| K-3 | Do the new sensors count reserved bottles? | No, unreserved only, as `priority` (B.8.9); the identity `due_soon + past_window = priority` stays true. |
| K-4 | List attribute `most_urgent` (five wines with the fields in 4.3) on `due_soon` and `past_window`, excluded from the recorder; this departs from "No attributes with lists" in B.8. | Yes; cap five, no private fields; amend B.8 with a ruling (F-number) in B.8.11. |
| K-5 | What may the calendar text contain? | Name, producer, vintage, unreserved bottle count, window years; never values, prices, origin, notes, places, ratings or reservation notes. Stock 0, archived and fully reserved wines make no events. |
| K-6 | A second blueprint "Drinking window reminder (calendar)" with the calendar trigger, the kinds and an offset; the monthly one stays. | Yes. |
| K-7 | Entity IDs and names: `calendar.wine_inventory_drinking_windows` (V-18 says `calendar.wine_inventory`), sensors `ready`, `due_soon`, `past_window`; German names "Trinkreif", "Bald trinken", "Fenster überschritten". | Yes; the longer calendar ID says what it holds and leaves room for other calendars. |
| K-8 | Panel and card change in this release? | No; README examples only. |
| K-9 | Scope and release: V-18 and V-19 together as 0.10.0 in four stages C1 to C4, decision E-17, contract B.8.11; manifest version and tag 0.10.0. | Yes. |

### Conflicts and notes on the specification

- **B.8, entities:** "No attributes with lists" conflicts with `most_urgent` (K-4). Needs a
  ruling in B.8.11.
- **B.8, entities** also reasons from the recorder load ("few"); three more sensors and a
  calendar are justified in 5.
- **`feature-ideas.md` V-18** names `calendar.wine_inventory` and "events window opens / window
  ends per wine"; this concept proposes a different ID and grouped status-change events (K-1,
  K-7). **V-19** says "bottles at their peak", which has no data behind it (K-2).
- **`feature-ideas.md` section 4** still lists V-18 and V-19 under 0.9.0 "Home Assistant
  native"; 0.9.0 became the acquisition log (E-16). Update the order when this is decided.
- B.1 non-goals do not exclude any of this; the calendar is not a storage-climate, shopping
  or price feature.

## 8 Sources

- Home Assistant developer documentation, calendar entity (`event`, `async_get_events`,
  all-day dates, read-only):
  https://contributors.home-assistant.io/core/entities/calendar/
  (old address https://developers.home-assistant.io/docs/core/entity/calendar/ redirects)
- Home Assistant user documentation, calendar integration (calendar trigger, offset,
  15-minute read, `calendar.get_events`): https://www.home-assistant.io/integrations/calendar/
- Home Assistant developer documentation, sensor entity (state class, attributes, entity
  category, translation key): https://contributors.home-assistant.io/core/entities/sensor/
- Excluding state attributes from recording (`_unrecorded_attributes`):
  https://developers.home-assistant.io/blog/2023/09/20/excluding-state-attributes-from-recording
  and the follow-up for `MATCH_ALL`:
  https://developers.home-assistant.io/blog/2024/06/22/excluding-state-attributes-from-recording-match-all
- The recorder limit of 16,384 bytes per attribute set, as seen in user reports (the
  official page was not found): https://community.home-assistant.io/t/a-lot-of-warnings-for-roborock/544606
- CellarTracker, Ready to Drink report: https://support.cellartracker.com/article/28-ready-to-drink-report;
  Drinkability Alert FAQ: https://support.cellartracker.com/article/103-whats-poppin-report;
  how it is created: https://support.cellartracker.com/article/104-how-drinkability-alert-is-created;
  forum: https://www.wineberserkers.com/t/wine-ready-to-drink-aka-the-ct-drinkability-report/142299
- InVintory, Ready to Drink: https://invintory.com/blog/ready-to-drink-wine-collection-feature
- Cellarion Home Assistant integration: https://github.com/jagduvi1/ha-cellarion
- Grocy for Home Assistant: https://github.com/custom-components/grocy,
  https://github.com/kerozoli/grocy, https://github.com/WegoW/grocy;
  forum: https://community.home-assistant.io/t/grocy-custom-component-and-card-s/218978
- Waste collection calendars: https://www.home-assistant.io/integrations/twentemilieu/,
  https://github.com/mampfes/hacs_waste_collection_schedule,
  https://github.com/bruxy70/Garbage-Collection; reminder with the calendar trigger and
  offset: https://community.home-assistant.io/t/notification-garbage-collection-calendar-day-before-doesn-t-work/557886
- This repository: `docs/specification.md` (B.3, B.5.3, B.8, B.8.9, B.8.4), `docs/feature-ideas.md`
  (V-18, V-19), `docs/acquisition-concept.md`, `custom_components/wine_inventory/sensor.py`,
  `inventory.py` (`drinking_status`, `summarize`, `priority_sort_key`),
  `blueprints/automation/wine_inventory/drinking_reminder.yaml`.
- Not researched (no source): VinoCell, Vivino, Wine Cellar Manager, HomeCave, Tessvine,
  Mealie.

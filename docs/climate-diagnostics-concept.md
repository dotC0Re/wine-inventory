# Cellar climate and diagnostics – concept (draft, 2026-12-08)

Status: decided by the client on 2026-12-08 (E-19) with the recommendations K-1 to K-13 and two
changes: the climate warning can be switched on and off (K-4), and the chart offers 24 hours
and 7 days from the start (K-10). The binding contract is B.8.13 of the specification, which
wins where this draft differs. Planned as 0.12.0.

## 1 Goal

**Cellar climate (V-23).** The client already measures the cellar with temperature and
humidity sensors in Home Assistant. Wine Inventory should:

- let the client **choose** those sensors in the options (no new hardware, no new data
  source),
- **show** them where the wine is looked at: current values, the last 24 hours and whether
  the cellar is inside the recommended range,
- **warn** when the climate stays outside the range, through an entity and a blueprint,
  like the drinking reminder (V-04).

It does not control anything (no heating, cooling or humidifier) and does not keep its own
measurements: the Home Assistant recorder already does.

**Diagnostics (V-24).** A person who reports a problem on GitHub can download one file from
Home Assistant (*Download diagnostics*) that shows versions, sizes and settings, but **no
wine data**: no names, notes, prices, sources, texts or user IDs. The file is safe to
attach to a public issue.

## 2 What exists today (0.9.0)

- **Options flow** (`config_flow.py`): one form *AI capture* with two `ai_task`
  `EntitySelector`s (`ai_entity`, `ai_fallback_entity`). It replaces the whole options dict
  on save. F-20: options apply on the next command **without a reload**, because a reload
  discards the undo entries (`UndoBook` in `undo.py` is in memory).
- **Entities** (`sensor.py`): three sensors on one service device "Wine Inventory"
  (`sensor.wine_inventory_bottles`, `_priority`, `_consumed_this_year`), `entity_id` fixed by
  the code, names from `translations/` (`entity.sensor.*`). Only `Platform.SENSOR`.
- **Repair issues** (`__init__.py`): `data_unavailable`, `consumption_log_nearly_full`,
  `acquisition_log_nearly_full` with `translation_key` in `translations/{en,de}.json`
  (`issues`).
- **Storage place:** `location`, free text up to 60 characters per wine (B.8.5, E-09).
  Suggestions come from the places in use; nothing else knows what a place is.
- **Panel views:** *Stock*, *History*, *Statistics*, *Review* (`wine-inventory-panel.js`,
  `components/stats-view.js`, `stock-stats.js`). **Card** (`frontend/src/card/`): three
  tiles and the wines to drink soon; `max_items`, `title`.
- **Blueprint:** `blueprints/automation/wine_inventory/drinking_reminder.yaml`
  (`mobile_app` notify, language en/de), checked by `tests/test_blueprint.py`.
- **Diagnostics:** none. There is no `diagnostics.py`, no bug-report section in the README
  and no issue template. `manifest.json` has no `quality_scale`, so the Gold rule
  `diagnostics` is not binding, but it is the pattern to follow.
- **Privacy rules:** the integration never logs text or image data (B.8.3 privacy notes);
  AI calls see only what B.7 lists; `enrich`, `pair` and the AI never see the place or the
  logs; exports contain the user ID but no names.
- **Dev instance:** `compose.yaml`, HA 2026.11.3, `.dev/config` (ignored by Git), the
  integration mounted read-only.

## 3 How other tools do it (research 2026-12-08)

### 3.1 Climate

| Tool | What they do | Source |
|:--|:--|:--|
| InVintory | Elite (and Enterprise) tier only. Two Bluetooth sensor models (Govee) are recognised; a sensor is added **inside a storage**, so the climate belongs to a storage, not to the whole collection. The phone or tablet is the bridge and must be in range with the app open. The storage shows current readings and a chart, temperature and humidity badges sit on its card, and alerts fire when readings leave thresholds. A sensor first paired in the Govee app stops being visible. A blog "playbook" tells what to do after an alert. | invintory.com help "How to connect a sensor", blog "Temperature and Humidity Monitoring Playbook" |
| SensorPush (HA integrations `sensorpush`, `sensorpush_cloud`) | Hardware vendor app with its own thresholds and alerts; the HA integrations only expose temperature, humidity and pressure entities. Cloud variant needs the vendor's gateway. Alerts therefore live in the vendor's app, not in HA. | home-assistant.io integration pages; wineberserkers forum thread "Wine Cellar Monitoring" |
| eSommelier | Cellar-management software with a USB temperature and humidity sensor; no phone alert found in what was reviewed. | vintagecellars.com product page |
| EuroCave Connect | For its own connected cabinets: real-time temperature, alerts on anomalies such as an open door or unstable temperature. Tied to the cabinet, not to the wines. | eurocave.com |
| Vinotemp | No current app found; an old kit used a third-party app (La Crosse Alerts). | search results, 2015 press release |
| CellarTracker | No climate feature found in what was reviewed (not researched in depth). | – |
| Cellarion (open source) and its HA integration `ha-cellarion` | No climate sensors; its sensors are bottle counts, value and drink-window states. It does have a diagnostics download (token and account redacted) and a `quality_scale.yaml`. | github.com/jagduvi1/ha-cellarion |
| Home Assistant patterns | `threshold` helper: `upper`, `lower`, `hysteresis`, output is a `binary_sensor`; `min_max` helper: min, max, mean of several sensors, all must share one unit; `history_stats`: time spent in a state (for "hours too warm"); `binary_sensor` device class `problem` (on = problem); entity selector with `filter: {domain, device_class}` and `multiple`; sensors report in the native unit and HA converts temperature to the unit system; repairs for things the user must act on. | home-assistant.io integration and blueprint-selector pages; contributors.home-assistant.io (sensor entity, repairs) |

**Recommended ranges** (sources disagree in detail; they agree on "cool and steady"):

| Source | Temperature | Humidity | Stability |
|:--|:--|:--|:--|
| Wikipedia, *Wine cellar* | about 13 °C ideal; 10–14 °C normal ageing; 7–18 °C acceptable if changes are gradual | experts disagree; low humidity can dry natural corks | gradual changes tolerated, large swings (about 14 °C or more) harmful |
| Wine Folly | 12–15 °C (55–59 °F) | 55–75 % | – |
| Decanter (Institute of Masters of Wine, classic cellar) | 11–13 °C | – | – |
| Which? | – | 50–80 %, 70 % as the sweet spot | – |
| Wine Spectator | – | – | consistency matters; minor swings are no reason to worry |

Findings:

1. **The market has the feature, but behind a paywall or a vendor app** (InVintory Elite,
   SensorPush app). Nothing found reuses the sensors a Home Assistant user already has.
   Using them is the natural advantage of an HA integration.
2. **A climate belongs to a storage, not to a wine.** InVintory attaches sensors to a
   storage. In Wine Inventory the "storage" is the free text `location`, which is fragile
   as a key (see K-1).
3. **Alerts are threshold-plus-delay everywhere.** HA's own `threshold` helper has
   hysteresis but no delay; a delay is done with `for:` in an automation. Both are needed
   to avoid flapping at a door opening or a sensor that jitters at the limit.
4. **Helpers do not fit the case alone.** A user can build "temperature outside 10–15 °C"
   with `threshold` plus an automation, but not "the panel shows it" and not "the card
   shows it". That, plus sensible defaults for wine, is the value.
5. **Numbers:** a sensible default is 10–15 °C and 50–80 % (the union of the sources'
   usual ranges, so the default rarely cries wolf). Daily fluctuation is a separate and
   softer matter: seasonal drift in a passive cellar is normal.
6. **For diagnostics**, HA's rule says: include what helps debug (configuration, received
   data), never passwords, tokens, coordinates, names or addresses; use
   `async_redact_data`; check the output by hand because API data often holds more than
   expected; test with snapshots.

### 3.2 Diagnostics

| Source | Finding |
|:--|:--|
| HA developer docs, *Diagnostics* | `diagnostics.py` with `async_get_config_entry_diagnostics(hass, entry)` and/or `async_get_device_diagnostics(hass, entry, device)`. `async_redact_data(data, keys)` replaces the values of the named keys with `**REDACTED**`, also in nested dicts and lists, and leaves `None` and empty strings alone. Repair-issue data is redacted through `ISSUE_KEYS_TO_REDACT`; other issue fields such as `issue_id` never are. For registry entries use `device_entry_as_dict` / `entity_entry_as_dict`. No size limit is stated. |
| HA quality scale, rule `diagnostics` (Gold) | Required for Gold; pylint flags a missing function; 100 % coverage of `diagnostics.py`, usually with snapshot tests (`get_diagnostics_for_config_entry`); not required if there is no useful data. |
| What HA adds itself | The downloaded file is wrapped by the `diagnostics` component with system information (HA version, installation type), the integration manifest and setup times, with the integration's part under `data`. The exact wrapper keys must be checked once in the dev instance (not read in the docs above), so the integration does not repeat them. |
| Cellarion for HA | Offers the download, with token and account redacted; content not documented. |

Findings: (1) Core integrations redact by **key list** because their data is foreign and
large. Here the data is the household's own, so the safer pattern is an **allowlist**: build
the file only from numbers, booleans and fixed words, and use `async_redact_data` only as a
second line for the few free values left (entity IDs). (2) The test is the real safety:
HA's snapshot tests catch changes, but they do not know which fields are private; a test
with sentinel values (4.8) does.

## 4 Proposed variant

### 4.1 Cellar climate

#### 4.1.1 What changes in the specification

- **B.1 non-goals** list "storage climate" (line "…market prices, storage climate, mail
  account access…"). V-23 lifts exactly this, in a **limited form**: reading existing
  sensors, showing them and warning. What stays a non-goal and is written next to it:
  controlling climate devices, storing own measurements, a climate per wine or per bottle,
  climate-based drinking-window estimates.
- B.8.13 (new contract) and E-19 (decision), F-numbers continuing after those of 0.10.0 and 0.11.0.
- B.9 repository layout: add `climate.py`, `binary_sensor.py`, `diagnostics.py`, the blueprint
  `climate_alert.yaml`; `iot_class` stays `calculated`.
- B.8.1/B.8.9: the panel gets a ws command `climate` and a block in the Statistics view.
- F-20 ("options apply without reload") gets an exception, see 4.1.2.

#### 4.1.2 Configuration (options flow)

The options flow becomes a **menu** with two steps, *AI capture* (as today) and *Cellar
climate* (*Kellerklima*). Each step **merges** into the existing options instead of
replacing them (today's `async_create_entry(data=options)` would drop the other group).
`tests/test_config_flow.py` and the strings get adapted.

Fields of *Cellar climate*:

| Option key | Selector | Default | Rule |
|:--|:--|:--|:--|
| `climate_temperature_entity` | `EntitySelector(domain=sensor, device_class=temperature)` | none | the group is off while empty |
| `climate_humidity_entity` | `EntitySelector(domain=sensor, device_class=humidity)` | none | optional; only with a temperature sensor |
| `climate_temperature_min`, `_max` | `NumberSelector` (box) in the user's unit | 10 / 15 °C | stored in **°C**; shown and entered in HA's temperature unit and converted with `TemperatureConverter`; min < max; plausible 0–30 °C |
| `climate_humidity_min`, `_max` | `NumberSelector` in % | 50 / 80 % | 0–100, min < max |
| `climate_delay_minutes` | `NumberSelector` | 30 | 0–240; how long a value must stay outside before it counts |

- One sensor per kind. A user with several probes makes a `min_max` helper (mean or max;
  all inputs must share a unit) and picks the helper. The selector's `multiple` is not used.
- The `device_class` filter keeps the list short. A DIY sensor without a device class (or an
  `input_number`) does not show up; a `template` sensor with a device class works (also in
  the dev instance, 4.9).
- Errors: `climate_range_invalid` (min not below max), `climate_humidity_without_temperature`,
  `climate_value_out_of_bounds`; German texts in `translations/de.json`.
- **Renamed entities:** HA's own helpers keep references that survive a rename (registry
  ID instead of the entity ID, resolved with the entity registry helpers). To verify in
  the HA source before building; fallback is the repair issue in 4.1.6.
- **Reload:** adding the `binary_sensor` entity needs a platform setup, so changing the
  group **from empty to set or back** reloads the entry (an update listener that compares
  "configured yes/no" before and after). Changes of sensors, ranges and delay re-read the
  options live, like the AI options, without a reload. A reload discards the undo entries
  once, when the climate is first set up; the options text says so. See K-9.

#### 4.1.3 What the integration computes

A small pure class in `climate.py` (no HA imports, like `inventory.py` and `drinking.py`) holds the rule; a
thin monitor in `binary_sensor.py` feeds it states.

- **Reading:** the state of the configured entities through `async_track_state_change_event`
  (no polling). The value is read together with the entity's `unit_of_measurement`
  attribute and converted to °C with `TemperatureConverter` (°C, °F and K); other units are
  `no_data`. A reading outside −30…60 °C or 0…100 % is treated as a sensor error (`no_data`).
- **Out of range:** a value below min or above max, for temperature and humidity separately.
- **Delay:** a value must be outside for `climate_delay_minutes` before the entity turns on
  (`async_call_later`; a value that returns inside cancels the wait).
- **Hysteresis:** it turns off again only when the value is back inside by **0.5 K** or
  **2 percentage points**. Fixed, not an option (the same idea as the `threshold` helper,
  without a form field the household has to understand).
- **Unavailable or unknown sensor:** counts as `no_data` after **60 minutes**; the entity is
  on with the reason `no_data`, because a dead battery must not look like "all fine" (K-7).
  A short gap (a Bluetooth sensor that reports every few minutes) is ignored.
- **No daily-swing alarm** in 0.12.0 (K-6): the panel shows the 24-hour minimum and maximum.

#### 4.1.4 Entities

One new platform `binary_sensor`, only when the climate is configured:

- `binary_sensor.wine_inventory_climate_problem`, device class `problem` (on = outside the
  range or no data), translation key `climate_problem`; EN "Climate out of range", DE
  "Klima außerhalb des Bereichs". On the existing service device.
- Attributes: `reason` (`temperature_high`, `temperature_low`, `humidity_high`,
  `humidity_low`, `no_data`; the first applicable), `since` (ISO time the problem began),
  `temperature` and `humidity` (last valid values in °C and %, or `null`). Numbers and
  fixed words only.
- State restored with `RestoreEntity` (`since` and on/off), so a restart during a problem
  does not make a second "off to on" and a second notification.
- **No mirror sensors.** The integration does not duplicate the user's temperature
  entity: it would double the recorder data.

#### 4.1.5 Showing: panel and card

All three read the **live state** from `hass.states` (reactive, no polling) and the
configuration from a new command `wine_inventory/climate` (same permission as `list`: all
signed-in users except read-only users). The command returns: `configured`, the entity IDs,
the ranges in the user's unit with the unit, the delay, and the entity ID of the binary
sensor. Fetched when the panel or the card loads; options changes show on the next load.

| Place | Shows |
|:--|:--|
| **Statistics view**, new block *Cellar climate* (*Kellerklima*) at the top, only when configured | Two tiles: temperature and humidity now, each with the range ("10–15 °C") and a status colour (in range, outside, no data); under them "Last 24 hours: 11.8 to 13.9 °C" (min–max) and a **small SVG line chart** of the 24 hours with the target band shaded; a line "Out of range since 14:20" when the entity is on. No chart library (Lit and plain SVG, like the history view). |
| **Stock view** | A thin banner above the list **only while the problem is on**: "Cellar climate: too warm since 14:20" (*Kellerklima: zu warm seit 14:20*); tap opens the Statistics view. Nothing when everything is fine, to keep R-07. |
| **Card** | Optional line under the tiles `Cellar 12.8 °C · 64 %` (*Keller*), attention colour while the problem is on. Config `show_climate` (default `true`, shown only when configured). |

- **24-hour history** comes from Home Assistant's WebSocket API of the history
  integration (`history/history_during_period` once, with `minimal_response`; a live
  `history/stream` is not needed for a chart that refreshes when the view opens and when
  the state changes). The recorder keeps 10 days by default (`purge_keep_days`), so 24 h
  (and later 7 d) is always there. `recorder/statistics_during_period` is **not** used:
  it only exists for sensors with a `state_class`, which template and DIY sensors often
  lack. The exact command and parameter names are taken from the HA frontend source
  (they are not in the developer docs) and checked in the dev instance.
- No recorder or no history: the block shows the current values and "No history
  available"; nothing breaks.
- **Units:** the sensor state is already shown in the unit HA chose for that entity (system
  unit or the user's per-entity override). The value is displayed with the entity's own
  unit; the range from the command is converted for display to the same unit with a
  small tested helper. The user never sees a unit different from the sensor's own.
- Labels, EN / DE: *Cellar climate* / *Kellerklima*, *Temperature* / *Temperatur*,
  *Humidity* / *Luftfeuchtigkeit*, *Last 24 hours* / *Letzte 24 Stunden*, *In range* /
  *Im Bereich*, *Too warm* / *Zu warm*, *Too cold* / *Zu kalt*, *Too humid* / *Zu feucht*,
  *Too dry* / *Zu trocken*, *No data* / *Keine Daten*, *since {time}* / *seit {time}*.

#### 4.1.6 Warnings: entity, blueprint, repair

| Mechanism | Proposal |
|:--|:--|
| `binary_sensor` `problem` | **Yes**, the base: every HA user can use it in automations, dashboards and notifications without our blueprint; history shows how long it was on. |
| Blueprint `climate_alert.yaml` | **Yes**, like V-04: trigger `binary_sensor` `from: off to: on` (not from `unavailable`, so a restart does not repeat it). Inputs: the entity (filtered to `integration: wine_inventory`, `device_class: problem`), the phone (`mobile_app`), notify on recovery (default off), repeat while still outside every N hours (default off), language en/de. The message names the reason, the values and since when. Needs 0.12.0. |
| Repair issue | **Only for a configuration problem**: `climate_entity_missing` (warning, not fixable, `translation_placeholders` with the role "temperature" or "humidity"; no entity ID in the text) while a configured entity no longer exists in the registry or state machine. A cellar that is too warm is a physical event, not something to "fix" in Settings → Repairs; an ignored repair also stays hidden until it is deleted and created again. |

#### 4.1.7 Data and storage

- The integration stores **nothing new**: no `Store` change, no minor version, no export
  change, no restore change. The configuration sits in the config entry's options (part of
  every HA backup). Measurements stay in the recorder under the household's own recorder
  settings.
- Climate values are never part of the export, the AI requests (`analyze`, `enrich`,
  `pair`), the card feed beyond what the user's own `hass` already shows, or the diagnostics
  values (4.8 lists what the file says about the climate).

#### 4.1.8 Privacy

Entity states are visible to every HA user in the frontend, so showing them in the panel
adds no exposure. Entity IDs sometimes name rooms or people ("sensor.max_keller"), so they
are redacted in diagnostics and written into no log. A blueprint notification travels
through the Companion app as the drinking reminder already does. The README privacy text
gets one sentence.

### 4.2 Diagnostics

#### 4.2.1 Mechanism

`custom_components/wine_inventory/diagnostics.py` with
`async_get_config_entry_diagnostics(hass, entry)`. No device diagnostics: the single
service device has nothing the config entry does not have. Whether the device page then
offers no download button is checked in the dev instance. Where to click: *Settings →
Devices & services → Wine Inventory → ⋮ → Download diagnostics*.

#### 4.2.2 Content (the `data` part)

Everything is built from explicit accessors that return numbers, booleans, `null` and fixed
words, never from the stored objects.

| Group | Content |
|:--|:--|
| `integration` | `version` (from the manifest), `store_minor_version` expected by the code and the one **found in the file** (`STORAGE_VERSION` 1, minor 6 today), `export_format` 6, `loaded` yes/no |
| `counts` | `wines`, `wines_with_stock`, `bottles`, `archived_wines`, `consumption_entries`, `acquisition_entries`, `reserved_wines`, `wines_with_location` and `distinct_locations` (numbers only, no place names), `wines_with_value` (no money), `wines_with_drinking_window`; the limits `MAX_WINES`, `MAX_CONSUMPTION`, `MAX_ACQUISITIONS` next to the counts; `revision` |
| `size` | the serialized size of the stored data in bytes (computed when the file is requested) |
| `config` | `entry.data` keys (today `create_empty` yes/no), the option keys that are set, as yes/no |
| `ai` | per entity (`primary`, `fallback`): `configured`, the **platform** of the entity from the entity registry (for example `ollama` or `openai`; this is what a bug report needs), `state` class (`available` / `unavailable` / `missing`), `supports_photo`. Entity IDs redacted. |
| `climate` | `configured`, `humidity_configured`, ranges and delay (numbers), `problem` yes/no, `reason` (fixed word), for each sensor: `state_kind` (`numeric` / `unknown` / `unavailable` / `missing`) and its unit. No entity IDs, no values history. |
| `knowledge` | counts of loaded grape and region entries, `local_database_present` yes/no |
| `issues` | the `issue_id`s of this integration that are active (no placeholders) |
| `entities` | the integration's entity registry entries through `entity_entry_as_dict` |
| `recent_errors` | the last 10 failed commands since start: time, command name, **error code** (`InventoryError.code` such as `conflict`, `storage_error`, `name_ambiguous`, or an exception class name), nothing else. **No message text**: messages such as `name_not_found` quote what the user typed. In memory only; lost at restart. |
| `timings_ms` | storage load, knowledge load, the check of the loaded data (setup); for the last 20 saves: median and maximum of the save duration. Measured in `_async_commit` and the setup, a few lines each. |

Expected size: below 4 KB, independent of the stock (counts only). The test checks "below
10 KB with a full 20,000-entry log".

#### 4.2.3 Redacted versus omitted

| Handling | What |
|:--|:--|
| **Omitted** (the code path never reads them) | wine `name`, `producer`, `region`, `grape`, `note`, `reserved_note`, `location` text, every acquisition `source` and `note`, every consumption `note`, ratings, `value_cents` and `price_cents` and any sum of them, every `user_id` (also HA user names), wine and entry UUIDs, timestamps of entries, any AI prompt, answer, text or photo, the purchase texts, the order dates, the contents of the knowledge files beyond counts |
| **Redacted** with `async_redact_data` (the key stays, the value reads `**REDACTED**`) | `ai_entity`, `ai_fallback_entity` and the climate entity options wherever they appear in `config` or `entities` (`entity_id`, `unique_id`), `translation_placeholders`/`data` of issues through `ISSUE_KEYS_TO_REDACT` (empty today) |
| **Kept** | versions, counts, limits, yes/no flags, error codes, durations, units, platform names |

The rule for the future: **a new field is private until someone adds it to the allowlist.**

#### 4.2.4 README and issue template

- README: a section *Reporting a problem* before *Development*: where to click, what the file
  holds and does not hold (one short list), "attach it to the GitHub issue", "do not post
  debug logs of `homeassistant.components.websocket_api`: they contain purchase texts"
  (B.8.3 privacy notes), the HA and integration versions.
- `.github/ISSUE_TEMPLATE/bug_report.yml` (optional, K-11): fields version, what happened,
  diagnostics file attached (checkbox), and a warning not to paste wine data.

### 4.3 Stages

| Stage | Content | Effort |
|:--|:--|:--|
| D1 | `Inventory.diagnostic_counts()` (pure, numbers only), error ring buffer and save timings in `WineInventory` (`runtime.py`), `diagnostics.py`, privacy test, README section, issue template | S (about 1 day) |
| C1 | Options menu and climate step, constants, `climate.py` (rule and delay logic), `binary_sensor.py` with restore, update listener, repair issue, ws command `climate`, strings en/de, tests | M (about 2 days) |
| C2 | Panel: Statistics block with tiles, 24 h chart, banner in Stock; card line; i18n; helper for units; frontend tests; rebuilt bundles | M (about 1.5 days) |
| C3 | Blueprint `climate_alert.yaml` and test, README section and import badge | S (about 0.5 day) |
| S | Specification (B.8.13, E-19, F-rulings, B.1/B.9, B.10 evidence), feature-ideas status, release 0.12.0 | S (about 0.5 day) |

About 5.5 days. Order: D1 (independent, smallest release value fastest), C1, C3, C2, S. D1
and the climate package can ship separately if a release is wanted earlier. Each stage is
one or more small commits (`feat:`, `fix:`, `docs:`), the version in `manifest.json` moves
to 0.12.0 only with the release tag.

### 4.4 Tests

**Diagnostics**

- **No private field leaks (the key test).** Build a stock in which **every text and number
  field carries a unique sentinel** (name, producer, region, grape, note, reserved note,
  location, acquisition source and note, consumption note, a user ID, prices 12345678,
  values) and set both AI options to entities named with a sentinel. Serialize the result
  with `json.dumps` and assert that **no sentinel appears**, neither as key nor as value.
- **New fields must be classified.** A test iterates `STORED_FIELDS` and the entry field
  lists and requires each name to be in one of two sets in the test module, `PRIVATE` or
  `DIAGNOSTIC`. A new field makes the test fail until someone decides.
- **Shape test.** Every leaf is `int`, `bool`, `None`, a fixed word or the version string;
  the key set equals a snapshot (the test file holds the expected key tree, not values of
  the household).
- **Size and content**: below 10 KB with 20,000 entries in each log; `recent_errors` hold
  codes and no messages (force a `name_not_found` for a sentinel name and check); redaction
  of entity IDs; the file loads with a loaded and an unloaded entry; the timings exist.
- Also (HA's rule): 100 % line coverage of `diagnostics.py`.

**Climate**

- `climate.py` as a table-driven unit test without HA: inside, outside high, outside low,
  delay not yet over, back inside with and without hysteresis, flapping at the limit,
  `unknown`, `unavailable` for 59 and 61 minutes, °F and K input, implausible value,
  humidity without temperature, temperature only.
- HA tests with `async_fire_time_changed` for the delay and the restore of `since`.
- Options flow: menu, merge of both groups, `climate_range_invalid`, clearing a sensor,
  °F system with conversion, reload only on configured/unconfigured flip, undo kept
  otherwise.
- `climate` ws command: permission, content, no entity configured.
- Blueprint: schema, the trigger `from/to`, rendering of the message in both languages
  (like `tests/test_blueprint.py`).
- Frontend: the unit helper, the chart path from a state list, status words, banner
  visibility, the card line.
- Hassfest in CI must still pass (new platform, translations for entity, options, errors,
  issues).

### 4.5 Edge cases

| Case | Behaviour |
|:--|:--|
| Sensor reports `unknown` or `unavailable` | Ignored for 60 minutes, then `no_data` (on); returns to off when a plausible value is back inside the range |
| Sensor in °F or K | Converted; the user sees the sensor's own unit |
| System unit changes after setup | Stored ranges are °C, so they stay correct; the form shows the new unit |
| Entity removed or renamed | Repair issue `climate_entity_missing` (and the registry-ID approach if it works); the entity is on with `no_data` |
| Humidity sensor only | Not possible (temperature is required) |
| Home Assistant restarts during a problem | `RestoreEntity` keeps on/off and `since`; no second notification |
| Door opened for 5 minutes | The 30-minute delay swallows it |
| Cellar is simply too warm in summer | The entity is on for weeks; the blueprint's repeat option is off by default; the user can widen the range or turn the group off |
| No recorder | Current values only |
| Panel opened by a read-only user | Sees the block; no write is involved |
| Two config entries | Not possible (`single_config_entry`) |
| Many sensors | One helper per kind (`min_max`) |
| Climate group switched off | Entity removed by the reload; the recorder keeps its history under HA's rules |

### 4.6 Edge cases of diagnostics

| Case | Behaviour |
|:--|:--|
| Data file unreadable (the repair state) | The integration is not set up, so HA offers no download; the README says what to attach instead (the repair text and the log line without data) |
| Entry loaded but stock empty | Counts are zero |
| Very large log | Only counts; the byte size is computed on request, not kept |
| Concurrent change during the download | Counts come from one `Inventory` snapshot (`self._stock` is replaced, never mutated) |
| New field added later | Fails the classification test until classified |

### 4.7 Dev instance: simulating sensors

The development Home Assistant (`compose.yaml`) has no sensors. The client creates helpers in
the UI (Settings → Devices & services → Helpers), nothing in the repository:

1. Two `input_number` helpers `sim_cellar_temperature` (0–30, step 0.1) and
   `sim_cellar_humidity` (0–100, step 1) as the "sliders".
2. Two **template sensors** (the `input_number` itself has no device class and would not
   appear in the selector): temperature (`device class temperature`, unit °C, state
   `{{ states('input_number.sim_cellar_temperature') }}`, state class measurement) and
   humidity (device class humidity, unit %).
3. In the options of Wine Inventory choose both, ranges as default.
4. A third template sensor in **°F** (state is the °C value times 1.8 plus 32) for the unit
   test; a fourth with a `{{ none }}`-style condition (availability template) to
   simulate `unavailable`.

### 4.8 Acceptance in the dev instance (B.10 evidence)

| No. | Check |
|:--|:--|
| A-1 | Options: menu shows *AI capture* and *Cellar climate*; saving climate keeps the AI options (and vice versa); a range with min above max is refused with the German text in German |
| A-2 | After configuring, the binary sensor exists on the service device with EN and DE names; the panel shows the block, the card shows its line |
| A-3 | Slider 12 °C: in range; 18 °C: after 30 minutes (set the delay to 1 for the test) the entity is on, banner in Stock, card in the attention colour; back to 13 °C: off after hysteresis |
| A-4 | 15.2 °C right after 15.0: no flapping; 14.4 °C turns it off |
| A-5 | Make the template sensor unavailable: on with `no_data` after the wait (use a short test wait or a time travel in the unit test and show the real wait once) |
| A-6 | °F system unit and the °F sensor show consistent values and ranges |
| A-7 | Restart the container during a problem: the entity returns on, `since` kept, the blueprint automation does not fire a second time |
| A-8 | Delete the template sensor: repair issue appears, and disappears when fixed |
| A-9 | The blueprint imports from the repository file, a test notification arrives (or the automation trace shows the action) in both languages |
| A-10 | Download diagnostics: open the file, check the groups of 4.2.2, search it for a known wine name, note, source and the user's name: none present; size shown |
| A-11 | A forced error (restore of a broken file) appears in `recent_errors` with its code and without text |
| A-12 | Export and restore of the stock unchanged (format 7 after 0.11.0); no change to `.storage/wine_inventory.data` after enabling the climate |

## 5 Storage

Nothing is added to the integration's `Store`. The climate configuration is 7 small values in
the config entry options. Measurements stay in the recorder: a temperature sensor with one
reading every five minutes is about 105,000 states a year, which the household's recorder
settings already budget for; the panel reads 24 hours of them (about 290 points) once per
opening. Diagnostics are computed on request, nothing is kept except 10 error codes and 20
timings in memory.

## 6 Not proposed

| Idea | Reason |
|:--|:--|
| Controlling cooling, heating or humidifier | A non-goal; the integration reads, it does not act. Users automate with the entity. |
| Climate per storage place now | Free text is a fragile key (rename, spelling); see K-1; the options keep room for it. |
| Own measurement storage, own history | The recorder does it, with HA's purge rules and backups. |
| Mirror sensors for the temperature | Doubles the data; the user already has the entity. |
| A door contact sensor | Door openings are covered by the delay; a door sensor is the user's own automation. |
| Daily-swing alarm | Needs 24 hours of history on the server (recorder dependency) and the sources treat gradual change as acceptable; panel shows min–max instead (K-6). |
| Climate in the AI, in the drinking-window estimate or per wine | Speculative, and the AI never sees storage data. |
| Statistics from `recorder/statistics_during_period` | Only for sensors with a `state_class`; history works for all. |
| Long-term charts (30 days, a year) | The recorder purges after 10 days by default; a long chart needs long-term statistics, which the template sensor lacks. Possible later with `state_class` sensors. |
| Repair issue for "too warm" | A physical event, not a setup problem; use the entity and the blueprint. |
| Device diagnostics | The single service device has nothing the config entry lacks. |
| Include entity names or values history in diagnostics | Might name rooms or people; not needed for bugs. |
| Mandatory diagnostics upload or telemetry | Never; the file is only downloaded by the user. |
| Claiming a quality-scale tier | Not asked; the diagnostics rule is followed anyway. |

## 7 Decisions for the client

| No. | Question | Options | Recommendation |
|:--|:--|:--|:--|
| K-1 | One climate or one per storage place? | (a) one cellar climate; (b) up to 3 zones, each matched to a storage place by its text; (c) zones chosen from the places in use | **(a)** for 0.12.0. The place is free text, a renamed or misspelled place would silently lose its sensor. If a second zone (wine fridge) is wanted, do (c) as a follow-up with a place-picker. The options keys are prefixed `climate_` so a list form can follow with a config-entry migration. |
| K-2 | Which sensors? | (a) temperature required, humidity optional; (b) temperature only; (c) plus a door contact | **(a)** |
| K-3 | Default ranges | (a) 10–15 °C, 50–80 %; (b) 11–14 °C, 55–75 % (narrower); (c) none, user must enter | **(a)**, configurable; sources in section 3 |
| K-4 | How to warn | (a) `binary_sensor` problem + blueprint, repair only for a missing entity; (b) blueprint only; (c) also a repair issue for out of range | **(a)** |
| K-5 | Delay and hysteresis | (a) delay option default 30 min, fixed hysteresis 0.5 K / 2 %; (b) fixed delay too; (c) hysteresis also an option | **(a)** |
| K-6 | Daily-swing warning | (a) show 24 h min–max only; (b) warn above N K per 24 h | **(a)**; sources call gradual change fine and (b) needs a recorder query on the server |
| K-7 | Sensor unavailable | (a) after 60 min the problem entity turns on with reason `no_data`; (b) a second entity; (c) ignore | **(a)** |
| K-8 | Where to show it | (a) Statistics block + banner in Stock when out of range + optional card line; (b) Statistics only; (c) card only | **(a)** |
| K-9 | Entity when not configured / reload | (a) entity only when configured, reload when the group is switched on or off (undo entries lost once); (b) entity always exists, `unavailable` until configured, no reload | **(a)**; (b) leaves an unavailable entity on every installation. Needs an exception to F-20. |
| K-10 | Chart range | (a) 24 h; (b) 24 h and 7 d toggle | **(a)**; (b) is cheap to add later |
| K-11 | GitHub issue template for bugs | (a) yes, with a diagnostics checkbox; (b) README section only | **(a)** |
| K-12 | Diagnostics approach | (a) allowlist of counts, entity IDs redacted, last error codes (no messages) and timings; (b) key-list redaction of the stored data | **(a)**; (b) is the HA default for foreign data but too easy to leak with free text |
| K-13 | Scope and order of 0.12.0 | (a) D1 first, then climate C1–C3, one release; (b) two releases | **(a)** |

## 8 Sources

Researched on 2026-12-08. Pages that could not be read in full are marked.

**Climate and tools**

- InVintory, help "How to connect a sensor" (Govee sensors, Elite/Enterprise, sensors per
  storage, Bluetooth via phone): <https://invintory.com/help/devices-integrations/how-to-connect-a-sensor/>
  (earlier address help.invintory.com/en/articles/9868552; the redirect was not followed,
  facts from the search summary)
- InVintory blog, "Temperature and Humidity Monitoring Playbook": <https://invintory.com/blog/temperature-and-humidity-monitoring-playbook-what-to-do-when-you-get-an-alert/> (search summary)
- Home Assistant, SensorPush and SensorPush Cloud: <https://www.home-assistant.io/integrations/sensorpush/>,
  <https://www.home-assistant.io/integrations/sensorpush_cloud/> (search summaries)
- Wineberserkers forum, "Wine Cellar Monitoring": <https://www.wineberserkers.com/t/wine-cellar-monitoring/286239>
- eSommelier sensor: <https://vintagecellars.com/esommelier-temperature-humidity-sensor.html> (search summary)
- EuroCave Connect: <https://www.eurocave.com/en/eurocave-connect-application> (search summary)
- Cellarion for HA: <https://github.com/jagduvi1/ha-cellarion>
- Wine storage ranges: Wikipedia "Wine cellar" <https://en.wikipedia.org/wiki/Wine_cellar>;
  Wine Folly <https://winefolly.com/tutorial/wine-storage-temperature/>; Which?
  <https://www.which.co.uk/news/2020/06/five-top-tips-for-storing-wine-at-home/>; Wine Spectator
  <https://www.winespectator.com/articles/how-to-store-wine-temperature-humidity-coolers-and-more>;
  Decanter <https://www.decanter.com/features/keeping-cool-249131/> (the Decanter pages were
  read from search summaries only)

**Home Assistant patterns**

- Selectors (entity `filter`, `multiple`, number `unit_of_measurement`): <https://www.home-assistant.io/docs/blueprint/selectors/>
- `threshold` helper: <https://www.home-assistant.io/integrations/threshold/>
- `min_max` helper: <https://www.home-assistant.io/integrations/min_max/>
- `history_stats`: <https://www.home-assistant.io/integrations/history_stats/>
- `binary_sensor` device classes: <https://www.home-assistant.io/integrations/binary_sensor/>
- `recorder` (`purge_keep_days` default 10): <https://www.home-assistant.io/integrations/recorder/>
- Sensor entity (native unit, temperature conversion): <https://contributors.home-assistant.io/core/entities/sensor/>
- Repairs: <https://contributors.home-assistant.io/core/integrations/repairs/>
- WebSocket API (the `history/*` and `recorder/*` commands are **not documented there**;
  take names and parameters from the HA frontend source, `src/data/history.ts`, and verify
  in the dev instance): <https://contributors.home-assistant.io/core/internals/websocket-api/>

**Diagnostics**

- Diagnostics platform: <https://contributors.home-assistant.io/core/integrations/diagnostics/>
- Quality scale rule `diagnostics`: <https://contributors.home-assistant.io/core/quality-scale/diagnostics/>
- Cellarion for HA (diagnostics download with token and account redacted): <https://github.com/jagduvi1/ha-cellarion>

**Repository**

- `docs/specification.md` (B.1, B.3, B.4, B.8.3 privacy notes, B.8.5, B.8.9, B.9, E-09,
  F-20), `docs/feature-ideas.md` (V-23, V-24), `docs/acquisition-concept.md` (model),
  `custom_components/wine_inventory/` (`config_flow.py`, `sensor.py`, `__init__.py`, `runtime.py`, `drinking.py`,
  `storage.py`), `blueprints/automation/wine_inventory/drinking_reminder.yaml`,
  `.github/workflows/validate.yml`.

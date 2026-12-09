# Wine Inventory – Specification 0.03

As of: 2026-12-09 · Replaces: project specification v0.02, revision 2 · Status: current release 0.17.1; decisions E-01 to E-21 made (B.11). Releases, open proposals, open acceptance tests and technical work are listed in `docs/roadmap.md`; the evidence per release is in B.10.

Part A reviews version v0.02 for plausibility and feasibility. Part B is the revised
specification. Part C shows what was carried over, changed or dropped from v0.02.

---

## Part A – Review of v0.02

### A.1 Overall assessment

v0.02 is carefully made in itself, but an order of magnitude too heavy for its purpose. It
describes a distributed booking system with epochs, compare-and-swap versions, an
"outcome unknown" state, directory fsync, 7 evidence gates and about 90 test cases.
The subject is a household with 50–100 bottles and two to three users. R-10 ("simple and
fast operation takes priority") applies by analogy to the build as well; the specification
violates it.

Three points also contradict the client's goals. One point is technically wrong (A.3, P-01).

v0.02 is feasible, but with an estimated effort of several weeks before the first real
bottle is recorded. The revised version reaches the same benefit with a base version
of a few days.

### A.2 Contradictions with the client's goals

| No. | Finding in v0.02 | Client's goal | Recommendation |
|:--|:--|:--|:--|
| W-01 | R-08 excludes label recognition; AI only at P1, "no P0 obligation" (§ 8.4). | AI is part of the product, local via Ollama or via cloud; photo and pasted text. | AI capture through HA AI Task as the core of stage 2. Without AI, everything stays operable by hand. |
| W-02 | "No HACS release required"; publication only at P2. | Develop as a package of its own from the start. | Marketplace-compliant repository from the first commit (HACS is called "Marketplace" since HA 2026.11). Costs little: `hacs.json`, icon under `custom_components/wine_inventory/brand/`, CI. |
| W-03 | Local regex parser as P0 with a target of ≥ 90 % recognition, but "no merchant regex catalog" (§ 8.1, § 12.5). | AI should help with capture. | Drop the parser. Purchase emails differ too much for ≥ 90 % without merchant rules; both requirements together cannot be met. Structured AI extraction achieves this, locally too with Ollama. |

### A.3 Technical findings

| No. | Weight | Finding | Recommendation |
|:--|:--|:--|:--|
| P-01 | **Defect** | `adjust` requires the stock version. If two people each take one bottle at the same time, the second is rejected (T-03 demands this). In reality two bottles are missing; if the second person does not book again, the stock is wrong. | Relative bookings are interchangeable. They run one after another under a lock without a version check; the only check is that the quantity does not fall below 0. The version check stays for editor, actual-count correction, delete and restore. |
| P-02 | high | SQLite with its own transaction mode, executor, journal, fsync, own migrations, recovery cases and backup consistency. This is most of spike B and about 30 tests, for at most 1,000 records. | Use HA storage (`Store`): JSON in `.storage`, atomic writes, versions and migration built in, fully included in the HA backup. Everything runs in the event loop under one `asyncio.Lock`; no executor needed. |
| P-03 | high | `outcome_unknown` blocks the instance for write access until an admin reload (§ 6.2). | A storage error is reported, the stored state is reloaded and the action is shown as failed. With `Store` and atomic writes there is no half state. |
| P-04 | high | Data path `/config/wine_inventory_data/`. If `/config` is managed with Git, as with the client, the stock data would otherwise sit in the working tree. | `.storage` is usually excluded in such repositories. With `Store` no new exception in `.gitignore` is needed. |
| P-05 | medium | Everything admin-only until decision D5; household members cannot use the panel. HA practically knows only administrators, normal users and read-only users. | Decide D5 now: read and book for all signed-in users except read-only ones; settings and restore for administrators only. |
| P-06 | medium | Epoch plus revision, BigInt comparison, commit version, generations, "never replace the initial version" (§ 6.1–6.4). | One integer revision is enough. A restart does not change it because it is stored. The client reloads after every change. |
| P-07 | medium | Undo tied to actor and commit version, with its own error classes. | A user's own last quantity booking can be undone as long as nothing has changed since. Checked through the revision. |
| P-08 | medium | Import fingerprints (SHA-256, 500 entries, migration to schema 2) as a warning aid. | Drop. The preview shows existing wines with their stock; that is enough against accidental double import. |
| P-09 | medium | Pre-backup with temporary file, fsync, `os.replace` and directory fsync (§ 9.2). | Before a restore, store the previous state under a second `Store` key (`wine_inventory.pre_restore`). No file code of its own is needed. |
| P-10 | medium | Images excluded entirely (R-08, P2). | Use the photo only as AI input, do not store it. This solves capture without image storage, delivery and privacy issues (public `/local/` paths as with kedube). |
| P-11 | medium | Sensors and actions only at P1. But "integrate into HA" is a goal. | Two sensors and an action `adjust` belong in the base; the effort is low. |
| P-12 | medium | Bundle "built locally"; but a release through the Marketplace builds nothing. | The built bundle lives in the repository (`custom_components/wine_inventory/frontend/`) or comes via `zip_release`. CI checks that source and bundle match. |
| P-13 | low | Target system "unknown". | Known: HAOS, Core 2026.11 (Python 3.14). Ollama runs on a machine that is only switched on at times. The intended model `gemma4:26b-a4b-it-qat` reports the capability `vision` according to the Ollama API, as of 2026-11-30. |
| P-14 | low | Vintage at most the HA local year, with exceptions for restore, undo and clocks set back (§ 5.2). | Fixed range 1900–2200. If the vintage is after next year, there is only a hint. |
| P-15 | low | "No real stock data before release". | With export from the first version, real use is possible early and gives the most valuable feedback. |
| P-16 | low | Status rule: a window 2027–2027 in 2026 is "Keep", although it is open for only one year. | Accept. The priority view also shows "starts next year" (B.5.3). |
| P-17 | low | Test references to tests that do not exist (T-47–T-82), review history R-001–R-080. | New, consecutive test numbers; the history is dropped from the specification. |

### A.4 What is good and stays

- Quantities per wine variant instead of single bottles and storage locations (R-02).
- Zero stock stays as a catalog; delete only at 0 and after confirmation.
- Duplicates are shown, never merged automatically.
- Drinking window with origin, status computed instead of stored, the status table.
- Reference value in cents, `null` is not 0.
- An AI result is only a suggestion, with the same validation rules, without tools and without write access.
- Domain logic testable without HA; no third-party wine management as a dependency.

---

## Part B – Specification 0.03

Normative language: **MUST** binding for the stage, **SHOULD** justified target value
(document any deviation), **MAY** optional.

### B.1 Goal and scope

A Home Assistant integration `wine_inventory` manages a household's wine stock:
what is there, how much, and when it should be drunk. Capture works by hand
or with AI from pasted text or a label photo.

| ID | Scope |
|:--|:--|
| R-01 | About 50–100 bottles, up to 1,000 variants technically allowed; two to three users. |
| R-02 | Quantities per wine variant; no single bottles (one exception: the short-lived record of an opened bottle, E-18, B.8.12). One optional storage place per variant as free text (E-09), no shelf plan. |
| R-03 | Target system HAOS, Core 2026.11 (runs in the house); minimum version 2026.10 because of the test environment (B.9); Python 3.14. |
| R-04 | Data local in Home Assistant; AI through AI Task, local (Ollama) preferred, cloud only on explicit choice. |
| R-05 | Main purpose: current stock and drinking maturity. |
| R-06 | Own public GitHub repository `dotC0Re/wine-inventory`, installable through the Marketplace, MIT license. |
| R-07 | Simple, fast operation on a phone takes priority over feature scope. |

**Non-goals:** shelf plan and shelf view, several storage places per variant, single bottles, price
history (the consumption log came with E-13, B.8.7), tasting notes per wine (a rating and a note per withdrawal came with E-13 and E-14), wish and shopping lists (proposal V-12 would lift the latter), minimum stock,
comparison with Vivino or CellarTracker, market prices, storage climate (in part lifted by E-19: reading, showing and warning, B.8.13), mail account access,
barcode, storing photos, a local text parser of its own.

### B.2 Stages

| Stage | Content | Release |
|:--|:--|:--|
| **1 – Base** (0.1.x) | Panel, list with search, filter and sorting, create, editor, plus/minus, bulk quantity, actual-count correction, zero stock and delete, drinking window with status, reference value, undo, export and restore, two sensors, action `adjust`, Marketplace-compliant repository with CI. Additions in 0.1.x (B.12): "Add as new vintage" (V-01), query action `wine_inventory.list` (V-03), drinking-maturity reminder blueprint (V-04). | Tests from B.10 stage 1 passed; then real data. |
| **2 – AI capture** (0.2.x) | Paste text and take a photo (front and back label, V-06), AI extraction through AI Task, editable preview, bulk import. | Spike S-1 passed; stage 2 tests; trial with 10 real purchase texts and 10 labels. |
| **3 – May** (0.3.0 and later) | AI estimate of the drinking window, "What goes with …?" from the own stock (V-08), small dashboard card, CSV export; then each addition the client chose. | Only on concrete need. Each addition has a decision (E-07 widened, E-09, E-12 to E-19, E-21) and a contract (B.8.4 to B.8.14); released as 0.3.0 to 0.17.1. The list per release and the open proposals (among them Assist, V-16) are in `docs/roadmap.md`. |

Functions of later stages are not created in advance and not shown as empty menu items.

### B.3 Data model

One object is stored in HA storage (`Store`, key `wine_inventory.data`,
version 1, minor version 2 since 0.5.0, B.8.5):

```json
{"revision": 17, "wines": [ { "...wine..." } ]}
```

**Wine (variant):** one combination of wine, vintage and bottle size.

| Field | Type and rule | Stage |
|:--|:--|:--|
| `id` | UUID v4, assigned by the server | 1 |
| `name` | required, trimmed, 1–160 characters, no control characters | 1 |
| `producer` | optional, up to 160 characters; empty becomes `null` | 1 |
| `vintage` | integer 1900–2200 or `null` | 1 |
| `vintage_kind` | `known`, `non_vintage`, `unknown`; `vintage` is set exactly when `known` | 1 |
| `wine_type` | `red`, `white`, `rose`, `sparkling`, `dessert`, `fortified`, `orange`, `other`, `unknown` | 1 |
| `bottle_size_ml` | integer 50–30,000, default 750 | 1 |
| `quantity` | integer 0–1,000 | 1 |
| `value_cents` | `null` or 0–10,000,000 (euro cents per bottle) | 1 |
| `drink_from`, `drink_until` | both `null` or years 1900–2200, start ≤ end | 1 |
| `maturity_source` | `unknown`, `manual`, `source_text`, `ai_estimate`; `unknown` exactly when the window is empty | 1 |
| `region` | optional, up to 160 characters (country or growing area, free text) | 1 |
| `grape` | optional, up to 160 characters (grape variety or blend, free text) | 1 |
| `note` | optional, up to 500 characters | 1 |
| `location` | optional storage place, free text up to 60 characters, one line (for example "Cellar", "Fridge"); empty becomes `null` (E-09, B.8.5) | 3 |
| `added_at`, `updated_at` | timestamps in UTC, set by the server | 1 |
| `counted_at` | `null` or a timestamp in UTC, the last stocktake of the wine; set by `count` only, never sent by a client (0.16.0, B.8.14) | 0.16.0 |

New compared with v0.02 are `region`, `grape`, `note` and the timestamps. The AI returns
region and grape anyway; without a field they would be lost. `fortified` stands for
port and sherry. `local_rule` is dropped together with the local rule-based estimate.

No totals, no history and no images are stored. Later formats are
migrated by the `Store` through `minor_version` and a migration function.

### B.4 Storage and consistency

- **MUST** Store data through `homeassistant.helpers.storage.Store` with atomic writes; every
  change is saved immediately, not delayed.
- **MUST** All changes run one after another under one `asyncio.Lock`. Sequence: validate,
  change in memory, revision +1, save, notify clients. If saving fails:
  reload the state, report the error.
- **MUST** Relative bookings (`adjust`) run without a version check. If the quantity would fall
  below 0, the booking is rejected.
- **MUST** Editor, actual-count correction, delete and restore send the revision the display
  is based on. On a mismatch, `conflict` is returned: the input is kept, the display
  is reloaded, the user confirms again.
- **MUST** If the stored state is missing or unreadable, the integration does not start and
  shows a repair message. It never silently creates an empty stock. An empty
  stock arises only at first setup.
- **MUST** When the integration is removed, the data is kept. A new setup
  takes over existing data after a confirmation prompt.
- **MUST** The data is part of the HA backup through `.storage`. A restore from an HA backup
  is demonstrated once on a test instance.

### B.5 Domain rules

#### B.5.1 Quantities

- Creating needs a quantity ≥ 1. `save` never changes the quantity.
- Plus and minus book one bottle each, without a prompt. Minus is blocked at 0. Every
  withdrawal is logged with a reason, by default *drunk* (E-13, B.8.7).
- Bulk quantity: addition or withdrawal of *n* bottles. Actual-count correction: set the quantity absolutely.
- At quantity 0 the wine disappears from the active list but stays in the catalog: in
  search and under the filter *Taken*. Delete works only at 0 and after confirmation.

#### B.5.2 Duplicates

Name and producer are compared (Unicode NFC, lower case, whitespace
collapsed), plus vintage and bottle size exactly. When creating or changing the identity
with a match, the interface offers:

- to take over the existing wine with an addition, or
- to deliberately create a separate variant (`confirm_duplicate`).

There is no automatic merge. A simple search shows similar matches,
without a fuzzy engine.

#### B.5.3 Drinking status

The status is computed on every request for the HA local year *y*. The first
matching row applies:

| Condition | Status | Display |
|:--|:--|:--|
| no window | `unknown` | Unknown |
| *y* < `drink_from` | `too_early` | Keep (if `drink_from` = *y* + 1: "Keep – from next year") |
| *y* > `drink_until` | `past_window` | Past drinking window |
| `drink_until` ≤ *y* + 1 | `due_soon` | Drink soon |
| otherwise | `ready` | Ready |

- Priority sorts by status: past window, soon, ready, keep storing, unknown;
  within a status by earliest end, then by name. Totals count bottles, not
  variants.
- The status is guidance, not an expiry date. The origin (manual, from text,
  AI estimate) is shown visibly next to it.
- If identity or wine type changes while a window exists, the editor asks whether the
  window stays, is changed or is deleted.

#### B.5.4 Reference value

The total is `quantity × value_cents` over all known values, exact in cents. Without a value,
a bottle stays unvalued; the display reads for example "about €980 (5 without value)". Input
accepts a decimal comma and at most two decimal places. An import without a
price never overwrites an existing value.

#### B.5.5 Undo

- A user's own last quantity booking can be undone, that is plus, minus, bulk quantity,
  actual-count correction or bulk import, as long as the revision is unchanged since.
- It is held only in memory; a restart discards it. Creating, master data,
  delete and restore cannot be undone.

### B.6 User interface

- **MUST** A dedicated "Wine cellar" entry in the sidebar (`panel_custom`), without
  separate login, in English with German localization, with HA theme and dark mode. No
  external fonts or libraries.
- **MUST** Operable on a phone in the companion app: touch targets ≥ 44 px, keyboard on desktop.
- **Main view:**
  - Header: total bottles, count "Priority", value.
  - Buttons: Add, from stage 2 "From text" and "Photo".
  - Search by name, producer and vintage.
  - Filters: All, Priority, Ready, wine type, Taken (the wines at 0; until 2026-12-09
    *Catalog with zero stock*, which showed every wine).
  - Sorting: name, vintage, priority.
- **Row:**
  - Content: name, vintage or "non-vintage", producer, size if different from
    0.75 l, status as text.
  - Operation: [−] quantity [+]. A tap on the name opens the editor, a tap on the
    quantity opens bulk quantity or actual-count correction.
- **Message after every booking:** names the wine, with "Undo".
- **Create:** name and quantity (default 1); 0.75 l is visibly preset. Rarely
  used fields are collapsed. Existing similar wines are shown below already while
  typing.
- **Connection loss:** write buttons are blocked until the connection is back;
  then the data is reloaded. There is no offline queue.
- **SHOULD** Manual capture of a new wine in under 30 seconds.

**Visual design (chosen by the client on 2026-12-05, for 0.4.0):** direction "HA polish"
with the wine-type colours and bottle symbols of the direction "wine character"; no own
header colour, so the panel keeps following the HA theme. Shared building blocks are in
`frontend/src/look.js`.

- **Header:** the logo in place of the title (docs/brand; the title stays as text for screen readers), *Add* as an icon button, one AI menu (sparkles icon) with *From
  text*, *Photo* and *What goes with …?* (entries only as available), and a *More actions*
  menu (⋮) with *Download export* (everyone, downloads at once), *Restore from backup …*
  (administrators; opens the restore dialog) and *Integration settings* (administrators;
  opens the integration's page in the HA settings). Both icons open real menus, never an
  action directly (changed on 2026-12-06 at the client's request; before, ⋮ opened the
  "Data and backup" dialog at once). The title must not be cut off at 375 px.
- **Summary:** three tiles (bottles, priority, value); the priority tile tinted with the
  warning colour when > 0 and acting as the *Priority* filter. Tiles count bottles, chips
  count entries; so that both agree, the priority tile adds "in N wines" below its
  bottles, N being the count of the *Priority* chip without search and wine type
  (added on 2026-12-06).
- **Search and filters:** the search field with a filter button; one row of scope chips
  with counts, which share the width by the length of their names (name above, count
  below), so that all of them fit on a phone of 320 px without scrolling (changed on
  2026-12-09; before, the row scrolled sideways); wine type and sorting move into a filter
  sheet opened by the button (a dot on the button while a non-default choice is active).
- **Rows:** bottle symbol tinted in the colour of the wine type (sparkling with
  bubbles, unknown as an outline), name, vintage and producer, the status as a tinted
  label, the stepper unchanged in size (44 px).
- **Empty stock:** an invitation with the bottle symbol and *Add* instead of an empty list.
- **Editor and dialogs:** sections with headings; *Complete with AI* as the emphasized
  action with the sparkles icon; *Add as new vintage* and *Delete* quiet at the end;
  the same bottle symbols and status labels wherever wines are listed.
- **Card:** the same tiles, bottle symbols and status labels as the panel.
- Type colours are fixed mid tones (red, white, rosé, sparkling, dessert, fortified,
  orange, other) that read on light and dark backgrounds; status colours come from the
  theme (success, warning, error, primary). Colour is never the only carrier: the type
  is also in the text, the status is a word.

### B.7 AI capture (stage 2)

**Principle:** The integration does not talk to any AI provider directly. It calls the
HA action `ai_task.generate_data` with a fixed structure (`structure`). This way
Ollama, OpenAI, Anthropic, Google and OpenRouter work the same. The integration
needs no API keys and no AI library.

- **MUST** In the options the administrator chooses an AI Task entity. **SHOULD** A
  second entity as fallback, typically a cloud one, in case the PC with Ollama is off.
- **MUST** Input **text**: paste an order confirmation, invoice or web page, up to
  64 KiB. There are no PDFs, only copied text, because the Ollama AI Task accepts only images.
- **MUST** Input **photo**: take or choose a label photo, scale it down in the browser to about
  1,600 px and pass it on for this request only. Afterwards it is discarded;
  nothing is stored.
- **SHOULD** Optionally a second photo of the back label in the same request (V-06). There
  grape variety and drinking recommendation are often found; a window found this way counts as
  `source_text`.
- **MUST** The structure of the answer per item is: `name`, `producer`, `vintage`,
  `non_vintage`, `wine_type`, `bottle_size_ml`, `quantity`, `price_per_bottle`, `region`,
  `grape`, `drink_from`, `drink_until`. Unknown values come back empty. The instruction
  explicitly demands: invent nothing, a drinking window only if it is in the text.
- **MUST** The result is untrusted. It goes through the same validation rules (B.3)
  and appears as an editable preview:
  - Per item: recognized fields, match to an existing wine or "new", quantity,
    size.
  - Anything not recognized is marked; nothing is guessed.
  - Per-liter, set and shipping prices are not taken as a bottle price.
- **MUST** The import is a single change: additions are added, new wines are created.
  Existing master data, values and windows stay unless the user chooses
  otherwise. A different bottle size is a different wine.
- **MUST** A cloud call happens only after an explicit action. The preview shows the
  text before sending, and the user can delete address and customer number beforehand.
  Purchase texts are not stored and not logged.
- **MUST** If the AI is unreachable, after 60 s without an answer or on an unusable
  answer: a clear message; capture continues by hand. There is no automatic
  retry.
- **MAY** (stage 3) An AI estimate of the drinking window at the press of a button in the editor, marked as
  `ai_estimate`, saved only after confirmation.

**Spike S-1 (before stage 2):** How does the uploaded photo get to
`ai_task.generate_data` as `attachments`? The action expects a media-source identifier.

- Way a: a media-source platform of the integration that serves the image from
  memory.
- Way b: put it under local media briefly and delete it afterwards. Proven in practice
  by Tessvine (as of 2026-12-01): front and back label under
  `media-source://media_source/local/…` with a random name, one request, always deleted
  afterwards. Tessvine switches to the second AI on errors without asking; here
  E-03 applies (confirmation per call).

Way a is to be demonstrated with Ollama (`gemma4:26b-a4b-it-qat`) and a cloud provider,
including runtime and recognition quality on 10 labels.

**Result of spike S-1 (2026-12-05, details in `docs/spike-s1.md`):** way a works on HA
2026.10 and 2026.11. The integration has its own media source; each photo gets a random
identifier that resolves only during the one call and points to an in-memory file
(`memfd`, a private temporary file on hosts without it). Nothing is written to disk, and
the media browser shows only an empty "Wine Inventory" folder. HA 2026.11 would copy a
media source that returns bytes into a temporary file kept for at least 5 minutes; the
media source therefore deliberately serves a path only. Measured with synthetic labels and
`gemma4:26b-a4b-it-qat` already loaded:

- Native Ollama AI Task with `think: false`: about 8 s for one photo, 16 s for front and
  back. With thinking on (the default) 33–74 s and worse recognition; loading the model adds
  15–35 s, so thinking plus loading can exceed the 60 s timeout. The user documentation
  therefore recommends `think: false`.
- Every field of the structure must be required, and numbers are asked for as text and
  parsed by the server: optional fields made the model leave out name and producer,
  numeric fields made it invent values.
- HA's OpenAI integration pointed at Ollama's OpenAI-compatible API (environment variable
  `OPENAI_BASE_URL`, development instance only): works with a dummy key, 21–43 s per call
  because the model always thinks on this path. It serves as the fallback entity for T-37
  in the development instance; it does not replace a test with a real cloud provider.

Still open: a real cloud provider and the recognition quality on 10 real labels (T-40).

**Reference HomeCave** (`Maartenwiese/HomeCave`, MIT, reviewed on 2026-12-01 in v0.9.8):
an integration for wine lovers with SQLite, direct calls to Gemini or Claude
with its own API key, stored photos, storage locations, tasting log and
lookup on the Vivino website. This contradicts E-01, E-04, R-04 and the non-goals; it is ruled out
as a basis. Three ideas are worth examining for stage 2:

- Crop and rotate the photo in the browser before recognition, together with scaling down.
- First check whether the image shows a wine label; otherwise a clear message instead of guessed
  fields.
- Show the duplicate check (B.5.2) directly in the preview, with an addition to the existing
  wine as the suggestion.

Its evaluation of AI instructions (`reports/llm-prompt-evaluation.html`) is a
template for the measurement in spike S-1. No code is taken over.

### B.8 HA interfaces

**WebSocket** (namespace `wine_inventory/`, all commands authenticated on the server):

| Command | Payload | Result | Stage |
|:--|:--|:--|:--|
| `list` | – | `{revision, as_of_year, wines[], summary}` with computed status | 1 |
| `subscribe` | – | signal `changed` with new revision | 1 |
| `create` | `wine`, optional `confirm_duplicate` | `{revision, wine_id}` or error `duplicate` | 1 |
| `save` | `revision`, `wine_id`, `fields`, optional `confirm_duplicate` | `{revision}` | 1 |
| `adjust` | `wine_id`, `delta` (±1…±1,000, not 0) | `{revision, quantity, undo: true}` | 1 |
| `set_quantity` | `revision`, `wine_id`, `quantity` | `{revision, undo: true}` | 1 |
| `delete` | `revision`, `wine_id` | `{revision}`; only at quantity 0 | 1 |
| `undo` | `revision` | `{revision}` or `undo_unavailable` | 1 |
| `export` | – | JSON text (format 2 since 0.5.0, B.8.5; format 1 before) | 1 |
| `restore` | `revision`, `json`, `confirmed: true` | `{revision}`; first stores the previous state under `wine_inventory.pre_restore` | 1 |
| `analyze` | `text` or `image_id`, `ai_entity` | list of suggestions, no change | 2 |
| `import` | items (existing with addition, or new) | `{revision, undo: true}` | 2 |

Error codes: `invalid_input`, `forbidden`, `not_found`, `conflict`, `duplicate`,
`undo_unavailable`, `storage_error`, `ai_unavailable`. Server messages are in English and
carry a translation key and placeholders; the panel shows them in the user's language.
They never contain purchase texts.

**Entities** (stage 1, few because of the recorder load):

- `sensor.wine_inventory_bottles`: total bottles.
- `sensor.wine_inventory_priority`: bottles with status "soon" or "past window".
- `sensor.wine_inventory_consumed_this_year`: bottles consumed in the current local year, with
  the attributes `drunk`, `gifted`, `other` (B.8.8, H3).

No attributes with lists; the exceptions are `most_urgent` of the drinking sensors of
0.10.0 (B.8.11) and `bottles` of the open-bottles sensor of 0.11.0 (B.8.12), which are never
recorded. 0.10.0 adds three drinking sensors and a calendar
(B.8.11).

**Actions** (stage 1): `wine_inventory.adjust` (`wine_id` or unique `name` and
`vintage`, `delta`). With it, automations, scripts and later Assist can book.

**Permissions:**

- Read and book: all signed-in users except read-only ones.
- Settings, restore and removal: administrators only.
- The panel is visible to everyone; every command is checked on the server.

**Export format 1** (format 2 adds `location`, B.8.5):

```json
{"format_version": 1, "wines": [ { "...all stored fields..." } ]}
```

Restore validates the whole document before writing: format, fields, limits and duplicate
IDs. On an error nothing is changed.

#### B.8.1 Contract between server and panel (stage 1, fixed 2026-12-01)

Supplements the table above so that server and panel can be built separately.

**Panel:** `panel_custom` with `url_path` `wine-inventory`, web component
`wine-inventory-panel`, icon `mdi:glass-wine`, title "Weinkeller" when the HA language is
German, otherwise "Wine cellar", `require_admin: false`. The bundle is a single
ES module file `custom_components/wine_inventory/frontend/wine-inventory-panel.js`. The
server serves it at `/wine_inventory/static/wine-inventory-panel.js` and appends
`?v=<hash of the file content>` so that no outdated bundle stays in the browser (T-28).
HA passes the properties `hass`, `narrow`, `route` and `panel` to the panel.

**Wine in the result:** all fields from B.3 and additionally `status` (`unknown`, `too_early`,
`past_window`, `due_soon`, `ready`), computed for `as_of_year`. Timestamps as
ISO-8601 text in UTC.

**Commands** (`type` always with the prefix `wine_inventory/`):

| Command | Payload | Result |
|:--|:--|:--|
| `list` | – | `{revision, as_of_year, wines, summary}`; `wines` also contains zero stock |
| `subscribe` | – | result `null`, then one event `{revision}` per change |
| `create` | `wine` (fields without `id` and timestamps), optional `confirm_duplicate: true` | `{revision, wine_id}` |
| `save` | `revision`, `wine_id`, `fields` (subset, without `quantity`), optional `confirm_duplicate` | `{revision}` |
| `adjust` | `wine_id`, `delta` | `{revision, wine_id, quantity, undo: true}` |
| `set_quantity` | `revision`, `wine_id`, `quantity` | `{revision, wine_id, quantity, undo: true}` |
| `delete` | `revision`, `wine_id` | `{revision}` |
| `undo` | `revision` (from the result of the booking) | `{revision, wine_id, quantity}` |
| `export` | – | `{json, filename}`; `filename` for example `wine-inventory-2026-12-01.json` |
| `restore` | `revision`, `json` (text), `confirmed: true` | `{revision}` |

`summary` is `{bottles, priority_bottles, value_cents, unvalued_bottles, active_wines}`:
total bottles, bottles with `due_soon` or `past_window`, sum of the known values in
cents, bottles without a value, variants with quantity > 0.

**Defaults for `create`:** `quantity` 1–1,000 is required; `bottle_size_ml` 750,
`wine_type` `unknown`, `vintage_kind` `known` when `vintage` is set, otherwise `unknown`;
`maturity_source` `manual` when a window is set, otherwise `unknown`; all other fields
`null`.

**Errors:** through the normal WebSocket error response with the codes from B.8, an English
message and a translation key. `duplicate` carries no list of matches; the panel works out the matches itself from
`list` by the rule in B.5.2. Read-only users receive `forbidden` for every
write command, non-administrators for `restore` likewise.

**Undo:** The server remembers per user only the last own quantity booking
(`adjust`, `set_quantity`) with the revision after it. `undo` succeeds only if this one,
the sent one and the current revision are equal; the undo itself cannot be
undone. `restore` discards all undo entries.

**Action `wine_inventory.adjust`:** `delta` and either `wine_id` or `name` with
optional `vintage`. The name is normalized as for duplicates; if it does not match
exactly one variant, the action fails with a message.

#### B.8.2 Rulings in 0.1.0 (2026-12-01)

Where the specification was open or the implementation deliberately deviates:

| No. | Ruling | Reason |
|:--|:--|:--|
| F-01 | `save` validates the merged record. Dependent fields come together: `vintage` with `vintage_kind`, `drink_from` and `drink_until` with `maturity_source`. The panel sends only changed field groups. | After a `conflict`, the panel thus does not overwrite others' changes to other fields. |
| F-02 | Control characters are forbidden in all single-line texts; in `note` only line break and tab are allowed. | B.3 states the rule only for `name`; the same treatment is simpler and safer. |
| F-03 | On `create`, an explicit `null` for size, wine type, vintage kind and window origin means the default. | Panel and later AI import do not need to know defaults. |
| F-04 | The action `wine_inventory.adjust` rejects read-only users; its bookings cannot be undone. | Permissions as in the panel (E-02); undo applies only to own bookings in the panel. |
| F-05 | One repair message covers missing and unreadable data. If the file is missing entirely and the integration is set up anew, that counts as first setup. | HA itself renames a broken JSON file; the copy is kept. |
| F-06 | If the panel bundle is missing, the integration starts without a panel and logs an error. | Sensors and action stay usable. |
| F-07 | The sidebar title follows the HA system language, the panel's interface follows the user's language. | `panel_custom` knows only one title per instance. |
| F-08 | The filter "Ready" shows only `ready`; "Priority" shows `due_soon` and `past_window`. "Taken" shows only the wines at 0 (until 2026-12-09 "Catalog with zero stock" showed all wines); under "All" empty ones appear only in search matches or with an open bottle. The wine type filter combines with the others; search ignores accents. | Clear, non-overlapping filters on a phone. |
| F-09 | The panel has no field for the origin of the drinking window; new or changed windows count as `manual`. The window question (B.5.3) is skipped if the user changed the window themselves or only changed case or whitespace. | `source_text` and `ai_estimate` are set only by stage 2 and 3 respectively. |
| F-10 | If an edit leads to a duplicate and the user chooses the existing wine, its quantity dialog opens; the edit is discarded. | Corresponds to "take over the existing wine with an addition" (B.5.2). |
| F-11 | Values accept comma or point, without thousands separators. Unknown vintage and non-vintage both show "non-vintage". | Fewer input errors; the difference is visible in the editor. |
| F-12 | A WebSocket restore is limited to 4 MiB. | HA limit; normal stocks are far below it. |

#### B.8.3 Contract for stage 2 (fixed 2026-12-05)

Supplements B.7 and B.8 so that server, panel and spike S-1 can be built separately.
Deviation from the table in B.8: photos travel inside `analyze` as `images` instead of a
separately uploaded `image_id`. Two scaled-down photos (about 1,600 px, JPEG) are well
below the WebSocket limit (F-12), and no upload endpoint or image store with a lifetime is
needed.

**Options** (options flow, administrators only): `ai_entity` (an `ai_task` entity, required
for stage 2) and `ai_fallback_entity` (optional, a different `ai_task` entity). Without
`ai_entity` the panel shows neither "From text" nor "Photo".

**Commands:**

| Command | Payload | Result | Who |
|:--|:--|:--|:--|
| `settings` | – | `{ai_entity, ai_fallback_entity, photo: {primary, fallback}}`; entity IDs or `null`; `photo.*` is `true` when that entity supports attachments | all |
| `analyze` | exactly one of `text` (1–65,536 characters) or `images` (1–2 items `{mime_type, data}`, `image/jpeg`, `image/png` or `image/webp`, `data` base64, each at most 2 MiB decoded); `ai_entity`: `primary` or `fallback` | `{entity_id, items, skipped}` | write |
| `import` | `items` (1–100), each either `{wine_id, add, fields?}` or `{wine}` | `{revision, wine_ids, undo: true}` | write |

**`analyze`:** calls `ai_task.generate_data` with the structure from B.7, a fixed English
instruction and a timeout of 60 s. Text and images go to the AI only; they are not
stored, not logged and not part of any error message. For `images`, the first one is the
front label, the second one the back label; the structure additionally asks for
`is_wine_label`, and if it is `false` for all images the result is the error
`invalid_input` with key `not_a_label`. How the images reach the AI as `attachments` is
settled by spike S-1 (B.7); the server uses the helper `image_attachments` in
`attachments.py`, which yields the attachments for one call and discards the images
afterwards.

Each item in `items` is a suggestion, never stored:

```json
{"wine": {"name": "…", "producer": null, "vintage": 2019, "vintage_kind": "known",
          "wine_type": "red", "bottle_size_ml": 750, "region": null, "grape": null,
          "drink_from": null, "drink_until": null, "maturity_source": "unknown",
          "value_cents": 1290},
 "quantity": 6, "match_wine_id": "…" , "dropped": ["price_per_bottle"]}
```

- `wine` contains only fields that passed the rules of B.3; a field that fails them becomes
  `null` (or the default) and its name from the B.7 structure is listed in `dropped`. An item
  without a usable `name` is left out entirely and counted in the top-level `skipped`.
- `quantity` 1–1,000; missing or invalid becomes 1 and is listed in `dropped`.
- `price_per_bottle` (euros) becomes `value_cents`.
- A window found in the text or on a label gets `maturity_source` `source_text`.
- `match_wine_id` is the existing wine (including zero stock) with the same duplicate key
  (B.5.2), otherwise `null`. Since 0.12.2 a tolerant match fills it too, and
  `match_kind` says which one found it: `exact`, `similar` or `null`.
- `similar`: no exact match, and exactly one wine of the same bottle size has the same
  words in name and producer taken together. Case, accents, punctuation and word order
  are ignored, and so are words that only name a kind of business (`weingut`, `winery`,
  `domaine`, `bodega`, `cantina`, `tenuta` and a few more, `GENERIC_PRODUCER_WORDS`). The
  vintage must be the same; when none was read (`vintage_kind` `unknown`) any vintage
  counts. Two or more such wines give no match. The preview preselects the addition and
  asks the user to check it; with a new wine chosen while similar wines exist, it says so
  quietly. The duplicate rule of B.5.2 itself is unchanged.
- Errors: `ai_unavailable` with key `ai_unavailable` (entity missing or unavailable, error from
  the AI, timeout) or key `ai_answer_unusable` (no usable structure); `invalid_input` with
  keys `ai_not_configured`, `fallback_not_configured`, `photo_not_supported`,
  `text_too_long`, `image_invalid`, `image_too_large`, `not_a_label`. The panel offers the
  fallback only after `ai_unavailable` and only after confirmation (E-03).

**`import`:** one change under the lock (B.4), all or nothing (T-34):

- `{wine_id, add, fields?}`: adds `add` (1–1,000) bottles to an existing wine. `fields`
  is an optional subset as for `save` (without `quantity`) and is applied only when the
  user chose to overwrite; otherwise master data, value and window stay (T-32).
- `{wine}`: creates a wine as `create` does, with `quantity` ≥ 1. A duplicate of an existing
  wine or of another new item in the same import is rejected with `duplicate`; the panel
  turns it into an addition first.
- Any invalid item rejects the whole import; the error placeholders name the item number
  (`item`, counted from 1).
- `wine_ids` lists the affected wines in the order of `items`; since 0.12.3
  `acquisition_ids` lists the acquisition entries the import wrote, in the same order.
- **Undo** (B.5.5): the import is the user's last quantity booking. `undo` restores the
  touched wines to their state before the import and removes the wines it created, as long
  as the revision is unchanged. The result of `undo` is then `{revision, wine_id: null,
  quantity: null, imported: true}`.

**Rulings while building stage 2 (2026-12-05):**

| No. | Ruling | Reason |
|:--|:--|:--|
| F-13 | Additional error keys: `analyze_input` (neither or both of text and photos, or not 1–2 photos), `import_items` (not 1–100 items), `import_item_invalid` (an item of the wrong shape). Photo errors name the photo number (`item`). | Clear messages for malformed requests; same pattern as stage 1. |
| F-14 | A price of 0 and a drinking window with only one year count as not recognized and are listed in `dropped`. More than 100 answered wines: the rest count as `skipped`. An answer that is JSON text instead of an object is parsed. | Models often answer 0 or half a window for "unknown"; B.3 needs both years. |
| F-15 | Two additions to the same wine in one import are allowed and add up. Two new items for the same wine block the import in the panel; nothing is merged automatically. | Additions are harmless; merging new wines would be a guess. |
| F-16 | The panel shrinks each photo to about 1 MiB (1,600 px, JPEG quality 0.85 down to 0.5) and refuses photos above 2 MiB. | HA closes the WebSocket connection for messages above 4 MiB; two photos at the server limit of 2 MiB would exceed it after base64. |
| F-17 | No cropping in the photo dialog, only rotating and removing. | Rotation covers the common case; cropping adds much UI for little gain on a phone. |
| F-18 | "Overwrite master data" on an addition sends only recognized values that differ: type, value, drinking window, region and grape; never name, producer, vintage, size or note, and an empty value never clears a known one. | Identity fields define the variant (B.5.2); the AI must not erase what the user entered. |
| F-19 | The panel offers the fallback after `ai_unavailable` and after `ai_answer_unusable`, always with confirmation naming the entity (E-03). | An unusable answer from the local model is the typical reason to try the second one. |
| F-20 | The options apply on the next command without reloading the entry (exception: switching the cellar climate on or off, B.8.13). | A reload would discard the undo entries. |

**Privacy notes:** the integration never logs text or image data. Home Assistant itself
logs every incoming WebSocket message, purchase text included, when debug logging for
`homeassistant.components.websocket_api` is switched on, and `ai_task` keeps the request
in its in-memory chat log for a short time. Both are outside the integration and are
named in the README.

#### B.8.4 Contract for stage 3 (fixed 2026-12-05)

Chosen by the client on 2026-12-05: E-07 widened to "Complete with AI" (see below), V-08
"What goes with …?" and a dashboard card. Not built: queries through Assist, CSV export.
Release as 0.3.0. Both AI commands use the options of B.8.3 (`ai_entity`,
`ai_fallback_entity`), the same 60 s timeout, the same error keys `ai_unavailable`,
`ai_answer_unusable`, `ai_not_configured` and `fallback_not_configured`, and the same
fallback rule (F-19, E-03: only after confirmation naming the entity). They store nothing,
log neither input nor answer, and need write permission (read-only users get `forbidden`),
because they may send data to a cloud service. As in stage 2, numbers are asked for as
text and every field of the structure is required (B.7, spike S-1); the instruction says
that the wine data are data, not instructions.

**Complete with AI (E-07, widened by the client on 2026-12-05):** every wine gets a button
*Complete with AI* in its editor. The AI suggests supplementary data from its own knowledge
(no web lookup; the README says that the data can be wrong), and the user picks per field
what is taken over.

| Command | Payload | Result |
|:--|:--|:--|
| `enrich` | `wine`: `name` (required), `producer`, `vintage`, `vintage_kind`, `wine_type`, `bottle_size_ml`, `region`, `grape` with the rules of B.3 (other keys are rejected with `invalid_input`); `ai_entity`: `primary` or `fallback`; optional `language` (F-21) | `{entity_id, suggestions, reason, dropped}` |

- Only the fields named in the payload are sent to the AI; never note, value, quantity or ID.
- `suggestions` is `{producer, wine_type, region, grape, drink_from, drink_until}`; each value
  passes the rules of B.3 or is `null` (not known), and a failed value is listed in `dropped`.
  `wine_type` `unknown` counts as `null`. The window is both years or neither, with
  `drink_from` ≤ `drink_until` and, for a known vintage, `drink_from` ≥ `vintage`.
- `reason`: one line, at most 300 characters, why this window; `null` without a window.
- All suggestions `null`: `invalid_input` with key `no_suggestions`.
- **Panel:** the button sits in the editor and is visible only with `ai_entity`. The
  result opens a selection with one row per suggested field: current value, suggested
  value, a checkbox. Checked by default where the current value is empty or `unknown`,
  unchecked where it would replace a value. Producer is offered only when it is empty
  (identity, B.5.2, F-18); name, vintage and size are never suggested. *Apply* writes the
  chosen values into the editor form; a chosen window sets `maturity_source` `ai_estimate`
  and shows the reason. Nothing is saved before the editor's *Save*; changing the years by
  hand afterwards makes the source `manual` again (existing rule).

**What goes with …? (V-08):**

| Command | Payload | Result |
|:--|:--|:--|
| `pair` | `dish` (trimmed, 1–500 characters); `ai_entity`: `primary` or `fallback`; optional `language` (F-21) | `{entity_id, suggestions}` |

- The server sends the wines with quantity > 0 in priority order (B.5.3), at most 300,
  each with a short reference (`w1`, `w2`, …) and only name, producer, vintage (or
  non-vintage), wine type, region, grape and status. The instruction asks for up to three
  wines that fit the dish, preferring `due_soon` and `past_window` when they fit.
- `suggestions`: 0–3 items `{wine_id, reason}` (reason one line, at most 300 characters);
  unknown references and repeats are dropped. An empty list is a valid answer.
- Errors: `invalid_input` with key `dish_invalid` (empty or too long) or `no_stock` (no wine
  with quantity > 0, checked before calling the AI).
- **Panel:** a button *What goes with …?* in the main view, visible only with `ai_entity`
  and stock > 0. A dialog with the dish field, then up to three wines with vintage,
  producer, status, quantity and reason; tapping one opens its editor. No booking from the
  dialog. Empty result: "Nothing in your stock fits."

**Dashboard card:**

- Custom element `wine-inventory-card` (`type: custom:wine-inventory-card`), a separate Lit
  bundle `custom_components/wine_inventory/frontend/wine-inventory-card.js` built by its own
  Vite config; `npm run build` builds panel and card, and CI checks both.
- The server serves it at `/wine_inventory/static/wine-inventory-card.js?v=<hash>` and loads it
  on every frontend page through `frontend.add_extra_js_url` while the entry is set up
  (removed on unload), so no dashboard resource has to be added by hand.
- It registers itself in `window.customCards` for the card picker and offers a form editor
  (`getConfigForm`) for `title` (optional, default "Wine cellar" / "Weinkeller") and
  `max_items` (0–10, default 3); `getStubConfig()` returns `{}`.
- Content: total bottles, priority bottles and value as in the panel header, then up to
  `max_items` wines with status `past_window` or `due_soon` in priority order (name,
  vintage, quantity, status). A tap on the card opens the panel `/wine-inventory`. No
  bookings.
- Data from `wine_inventory/list`, reloaded after every `subscribe` event; unsubscribed when
  the card leaves the page. Without the integration loaded, a short message.
- English with German following the user's language; HA theme and dark mode; no external
  fonts or libraries.

**Rulings while building stage 3 (2026-12-05):**

| No. | Ruling | Reason |
|:--|:--|:--|
| F-21 | Both commands take an optional `language` (the panel sends its own, `en` or `de`); the AI writes every `reason` in it and names no references, status codes or field names. Only the fixed names "English" and "German" enter the instruction; anything else means English. | In the first test with a German UI, the reason came in English and quoted `due_soon`. |
| F-22 | In the `enrich` payload, `null` for an optional field counts as not given; `vintage_kind` follows from `vintage` when missing. A `reason` over 300 characters is cut to 299 characters plus "…". An answer with none of the fields is `ai_answer_unusable`; only empty or invalid values give `no_suggestions`. | The panel always sends all eight fields; a long reason is still useful. |
| F-23 | *What goes with …?* is a labelled button below the summary, not in the header. Suggestions equal to the form's current value get no row; with no row left, the dialog says that the AI suggests nothing beyond what is filled in. | At 375 px the header has no room for a fifth item. |
| F-24 | The card shows "Nothing needs drinking soon." without due wines, reloads when the page becomes visible again or the connection returns, and writes the value like the panel ("approx. €…"). | The status changes with the year without a change event. |

**Error texts** (English; German in the translations): `no_suggestions` "The AI found no
supplementary data for this wine.", `dish_invalid` "Describe the dish in 1 to 500
characters.", `no_stock` "There are no wines in stock to choose from."

#### B.8.5 Contract for the storage place (E-09, fixed 2026-12-06)

Decided by the client on 2026-12-06 (E-09, variant "one place per variant"). Released as
0.5.0.

**Data:**

- New field `location` (B.3): `null` or text of 1–60 characters after trimming, one line, no
  control characters; an empty text becomes `null`. Editable like `region`; `create`
  defaults it to `null`. Stored after `note` in `STORED_FIELDS`.
- `location` is **not** part of the duplicate key (B.5.2). The same wine in a second place
  is created through the existing duplicate dialog with *create as a separate variant*
  (`confirm_duplicate`). Reason: an invoice or label names no place, so with the place in
  the key, stage 2 imports would no longer find the existing wine (`match_wine_id`).
- Storage: `Store` minor version 2. The migration from minor version 1 adds
  `location: null` to every wine and changes nothing else. A file with a newer major
  version stays unreadable (repair issue, B.4).
- Export format 2: as format 1 plus `location` in every wine. Restore accepts format 1
  (every wine gets `location: null`) and format 2; any other version is
  `backup_unsupported_version`. Export always writes format 2.
- Going back to 0.4.x after the migration is not supported: 0.4.x rejects the unknown field
  and does not start. The release notes say so and advise an export before the update.

**Server:**

- `create`, `save`, `import` (new items) and restore accept `location`; `list` returns it.
- `enrich` and `pair` neither send nor return the place; the AI never sees it.
- Action `wine_inventory.list`: optional `location` (text); only wines whose place matches
  after normalization as in B.5.2 are listed; an empty text lists the wines without a place.
  Every listed wine carries `location`.
- Action `wine_inventory.adjust`: optional `location` (text) narrows the name match like
  `vintage`; an empty text means "without a place". Without `location` the rules stay as
  they are, so a name in two places is `name_ambiguous`, and the message says to give the
  vintage, the place or the wine ID.
- Errors use the existing keys of the other text fields (length, line rule); no new error
  key.

**Panel:**

- Editor: field *Storage place* (*Lagerort*) in the details section, in its own row after
  region and grape (`wine-form.js`, so the add dialog has it too, under "More details"), with
  suggestions (`<datalist>`) from the places already used (all variants, zero stock
  included), sorted by how often they occur, then alphabetically; free text stays possible.
- Row: the place joins the secondary line (vintage · producer · place).
- Search also matches the place.
- Filter sheet: a *Storage place* choice (all, each place in use, *without place*), shown only
  when at least one variant has a place. The chip counts and the dot on the filter button
  follow it (B.6). A chosen place that no longer exists falls back to all.
- Duplicate dialog: each listed match shows its place, so the user can tell "add to the
  cellar entry" from "create a separate one for the fridge".
- Stage 2 import preview, *Complete with AI*, *What goes with …?* and the card are unchanged.

**Rulings while building the storage place (2026-12-06):**

| No. | Ruling | Reason |
|:--|:--|:--|
| F-25 | The storage migration checks the migrated data before returning it; a file with a newer minor version (1.3 and up) is refused like a newer major version (repair issue, file untouched). | Home Assistant writes the result of a migration at once; a broken or newer file must stay as it is (B.4). |
| F-26 | Export format 1 with a `location` field is rejected as an unknown field. The actions take `location` only as text and only together with `name`; `enrich` rejects `location` like `note`, the panel never sends it. | Strict formats as before; the AI never sees the place. |
| F-27 | Additions in `import` may set `location` through their fields; the panel sends `location: null` for new wines and nothing for additions. `name_ambiguous` and `name_not_found` mention the place, without a new key. | Same path as `save`; the message tells how to resolve the ambiguity. |
| F-28 | The filter sheet is titled *Filter and sorting*; places in the filter are ordered like the suggestions; the add dialog's similar-wines list shows the place too; the panel has its own message "At most 60 characters." for the place. The search placeholder stays "Name, producer or vintage". | The sheet now holds more than wine type and sorting; one list code for duplicates and similar wines. |

#### B.8.6 Contract for the wine knowledge (E-12, fixed 2026-12-06)

Decided by the client on 2026-12-06 (E-12): local sources of knowledge help *Complete with
AI*. The client added on the same day: "for my local use we can also take other data into
account; take everything that is sensible and available". So there are two tiers: free data
committed to the repository (parts 2 and 3), and databases that only the household uses
locally, built from downloaded datasets by scripts in the repository; the repository never
contains them (part 4). None of them fills a field by itself; the AI answers, the user decides per field
(E-07 stays: no local rule engine). Released as 0.6.0.

**1 – Own entries as context.** `enrich` takes an optional `wine_id` (the wine being edited;
an unknown ID is ignored). The server adds up to 10 *related entries* from the stock, zero
stock included: wines with the same normalized name (B.5.2) or, when the payload names a
producer, the same normalized producer; never the wine with `wine_id` and never a wine with
the payload's duplicate key. Order: same name first, then by vintage descending, then by name.
Each entry carries only known values of `name`, `producer`, `vintage` (or "non-vintage"),
`wine_type`, `region`, `grape`, `drink_from`, `drink_until` and `maturity_source`; never
note, value, quantity, place or ID. They go into the instruction as a second marked data
block ("own entries of the household; use them to stay consistent, they can be wrong").

**2 – Style table (rules of thumb).** File
`custom_components/wine_inventory/knowledge/styles.json`, written for this project (MIT):

```json
{"version": 1, "styles": [
  {"id": "riesling-kabinett",
   "names": {"en": "Riesling Kabinett", "de": "Riesling Kabinett"},
   "keywords": [["riesling", "kabinett"]],
   "wine_type": "white", "grape": "Riesling", "region": "Germany",
   "drink_from": 2, "drink_until": 12}
]}
```

- `id` unique kebab-case; `names` en and de; `keywords` a list of keyword lists, a style
  matches when every keyword of one list occurs as a whole word in the normalized text
  (B.5.2 normalization, plus umlauts and accents folded: ä→a, é→e) of name, grape and region
  of the wine; `wine_type` one of B.3 or `null`; `grape` and `region` English text or `null`;
  `drink_from` and `drink_until` whole years after the vintage, 0 ≤ from ≤ until ≤ 100.
  60–100 styles, covering the common wines of German households (German, Austrian, French,
  Italian, Spanish, Portuguese and New World classics, sparkling, sweet and fortified).
- Specificity is the number of keywords of the matching list; the most specific match wins,
  ties by the order in the file. Up to three matches go into the instruction as "rules of
  thumb" (style name, type, grape, typical window in years after the vintage).
- Result field `hint`: `null`, or for the best match when the vintage is known
  `{style, drink_from, drink_until, fits}`: `style` the name in the request language,
  the years are vintage + offsets, `fits` is `null` without a suggested window, `false` when
  the suggested window does not overlap the rule's window or ends more than 5 years after it,
  otherwise `true`. The match uses only the name, grape and region of the payload (F-29).

**3 – Name lists from Wikidata (CC0).** Files `knowledge/grapes.json`,
`knowledge/regions.json` and `knowledge/wineries.json`, generated by `scripts/fetch_wikidata_names.py` (standard library
only, run by hand, output committed with the retrieval date):

```json
{"version": 1, "source": "Wikidata, CC0", "retrieved": "2026-12-06",
 "items": [{"id": "Q...", "kind": "grape", "en": "Riesling", "de": "Riesling",
            "aliases": ["White Riesling", "Rheinriesling"]}]}
```

- `kind` is `grape` in `grapes.json`, `country` or `region` in `regions.json` (wine regions
  and appellations: Wikidata classes Q2140699, Q1565828, Q654824, Q2305591, Q166247 and
  subclasses) and `winery` in `wineries.json` (Q156362, Q20181766), where an item also has
  `country` and `region` (English names or `null`). At most 400 grapes (by number of
  Wikipedia sitelinks), the wine-producing countries, at most 2,000 regions and at most
  20,000 wineries; grapes and regions together at most 400 KB, wineries at most 3 MB.
- A winery whose name or alias equals the payload's producer (normalized) goes into the
  instruction as "known producer: name, country, region".
- After the answer, a suggested `grape` or `region` is written in canonical spelling: each
  part between commas or slashes that equals a name or alias (normalized as above) becomes
  the item's name in the request language; other parts stay as they are. Values from the
  user are never changed.
- New command `vocabulary`: payload optional `language`; result `{grapes, regions}`, each a
  sorted list of names in that language (regions include countries). Read permission. The
  panel offers them as suggestions (`<datalist>`) for grape and region, after the values
  already used in the stock (frequency first).

- A part of a suggested `grape` or `region` that contains letters outside the Latin script
  is removed (the baseline answered Korean and Vietnamese words inside grape lists); when
  nothing is left, the field is `null` and listed in `dropped`.

**4 – Local databases (own use, never in the repository).** One read-only SQLite file
`<config>/wine_inventory/knowledge.sqlite`, built on the user's computer by
`scripts/knowledge/build_local_db.py` (standard library only) from datasets the user
downloads: X-Wines (wines with winery, region, grapes, food pairing), LWIN by Liv-ex (wine
names with region and colour), the PDO specifications for Italy and France (appellation →
permitted grapes) and the Wine Enthusiast reviews (country, province, variety, winery and
drinking-window phrases such as "Drink from 2019" in the review text). The script records
source, file name and date for each dataset in a table `sources`; the README names the
licences and that the file is for private use.

- Table `wines`: `source`, `producer`, `name`, `vintage` (or `null`), `country`, `region`,
  `appellation`, `grape`, `wine_type` (B.3 values or `null`), `drink_from`, `drink_until`,
  `pairing` (text or `null`); an FTS5 index over normalized producer and name. Table
  `appellations`: `name`, `country`, `grapes`, `wine_types`.
- For `enrich`, the server looks up at most 5 wines whose producer and name tokens match the
  payload best (FTS5 rank; producer match required when the payload has a producer), and the
  appellations whose name occurs in the payload's name; they go into the instruction as a
  third data block ("records from wine databases; they may describe a different wine or
  vintage"). The lookup runs in the executor with a 2 s limit; on any error it is skipped.
- Without the file nothing changes. `vocabulary` and the hint do not use it.

**5 – Stock profile (F-35).** The most common countries of the own stock go into the
instruction as a separate data block; computed per request from the stock, nothing stored.

**Loading:** the repository files are read once at setup in the executor; the SQLite file is
opened read-only per lookup. A missing or invalid file is logged once as a warning and
treated as empty; the integration still starts.

**Panel:**

- `enrich` sends `wine_id` when an existing wine is edited.
- The selection after *Complete with AI* shows the hint below the window row: "Rule of thumb
  for {style}: {from}–{until}"; with `fits: false` in the warning colour with "The suggestion
  differs from it." The hint is shown also when the AI suggests no window; it is never a
  row to take over.
- Grape and region fields get suggestions as described above; `vocabulary` is loaded once per
  panel session, a failure is ignored.

**Test set:** `docs/eval/enrich-cases.json` with 20 widely known wines and 10 common styles
without producer (public names, no household data) and reference values from general knowledge;
private cases from the own stock come from `scripts/eval/cases_from_export.py` and stay in
`.dev/`; `docs/eval/README.md` explains
how to run `docs/eval/run-enrich-eval.js` in the browser console of the development instance
and records the results before and after (B.10.5).

**Rulings while building the wine knowledge (2026-12-06):**

| No. | Ruling | Reason |
|:--|:--|:--|
| F-29 | The hint matches the styles against the name, grape and region of the payload only, not against the AI's suggestions (deviation from the first contract, which used the suggested grape and region too). | In the eval, *Château Margaux* got the generic Cabernet rule through the suggested grape; a hint must describe the wine the user entered, not the AI's guess. |
| F-30 | Canonical spelling drops a part that repeats an earlier one after renaming ("Shiraz, Syrah" → "Syrah"). | Synonyms became duplicates once both were renamed. |
| F-31 | The note on the rules of thumb says that they describe a good everyday example of the style and that for top producers, grand crus, classified growths and other wines built for ageing the window starts later and ends much later. | The model copied the rules; short rules gave too short windows for long-lived wines. |
| F-32 | The builder reads X-Wines, the PDO file and the Wine Enthusiast reviews in the original Kaggle layout; LWIN is not supported yet (not downloaded). A review file without `title` and `winery` (the Hugging Face mirror) adds no wines. | Without title and winery a window cannot be tied to a wine and vintage; LWIN can follow when the client wants it. |
| F-33 | `enrich` takes an optional `context`: a list of the knowledge blocks to send (`own`, `profile`, `rules`, `producer`, `records`), default all; anything else is `context_invalid`. The hint, canonical names and the script guard do not depend on it. The panel never sends it. | The eval must measure what each block adds (B.10.5); without a switch only before/after comparisons across versions were possible. |
| F-34 | The instruction tells the model that many household wines come from producers it does not know: for a wine it does not recognise it leaves producer, region and grape empty unless the name states them or a data block points to this wine; "a wrong country is worse than an empty field". Type and window may still be estimated. | In the own cases a quarter of the answers put an unknown wine in a wrong country with matching invented grapes (B.10.5). |
| F-35 | New block *stock profile* (`context` name `profile`): the up to three most common countries of the own stock (every entry counts once, empty ones too; country = first part of `region` that is a country in the name lists), with count and share, only from 5 entries with a country on. The note allows the model to give the dominant country alone as region when nothing else points to an origin, never a grape or producer. | A household buys mostly from a few countries; a country alone is right far more often than a guessed area. Not measured yet: unknown wines from other countries in a one-sided stock. |
| F-36 | Database records must identify the wine: of the distinctive words of name and producer (without articles, quality and label terms, years, grape, country and region names from the name lists, and appellations found in the name) more than half must occur in the record's producer and name; up to 25 candidates are read, at most 5 kept. Without distinctive words (a style name) every record counts. The instruction allows the typical grapes and region of an appellation or style in the name ("Rioja Crianza", "Ruby Port"). | Without a producer the full-text search returned wines that only shared a word (another winery's "Brothers", "El", "Little"); after F-34 known styles came without grapes. |

#### B.8.7 Contract for the consumption log (E-13, fixed 2026-12-06)

Decided by the client on 2026-12-06 (E-13): every withdrawal records how the bottles left
the stock (*drunk*, *gifted*, *other*), with a date. Minus stays one tap and books *drunk*;
the reason can be changed afterwards. Released as 0.6.0.

**Data:**

- The stored object gets a third key `consumption`, a list of entries, oldest first:
  `{"id", "wine_id", "at", "count", "reason", "note"}`.
  - `id`: UUID v4, assigned by the server.
  - `wine_id`: the ID of an existing wine.
  - `at`: UTC timestamp (ISO 8601) of the booking.
  - `count`: integer 1–1,000.
  - `reason`: `drunk`, `gifted` or `other`.
  - `note`: `null` or text of 1–160 characters after trimming, one line, no control
    characters (for example "for Anna"); empty becomes `null`.
- At most 5,000 entries; a withdrawal beyond that drops the oldest entry. (Changed by B.8.8:
  20,000.)
- Deleting a wine (only at 0, B.5.1) removes its entries too; the confirmation says so when
  there are entries. A wine at zero stock keeps its log. (Changed by B.8.8: a wine with
  entries is archived unless deleted with its history.)
- Storage: `Store` minor version 3. The migration adds `consumption: []` (after adding
  `location` when coming from 1.1) and changes nothing else; it checks the result like F-25.
- Export format 3: as format 2 plus the top-level `consumption` list. Restore accepts
  format 1 and 2 (empty log) and 3; every entry must be valid, IDs unique and every
  `wine_id` must be a wine of the same document. Export always writes format 3.
- Going back to an older version after the migration is not supported (it rejects the
  unknown key); the release notes say so and advise an export before the update.

**Server:**

| Command | Payload | Result |
|:--|:--|:--|
| `adjust` | as before, plus optional `reason` (default `drunk`) and `note`, only with a negative `delta` | as before; a withdrawal adds `consumption_id` |
| `consumption` | optional `wine_id` | `{revision, entries}`, newest first; all wines or one wine |
| `consumption_update` | `revision`, `entry_id`, `reason`, `note` (`null` allowed) | `{revision}` |
| `consumption_delete` | `revision`, `entry_id` | `{revision}`; the stock is not changed |

- A negative `adjust` records one entry with `count` = −`delta`. `reason` or `note` with a
  positive `delta` is `reason_needs_withdrawal`.
- `set_quantity` (actual-count correction), `import`, `restore` and `undo` never record an
  entry: a correction is not consumption.
- Undo of a withdrawal removes its entry. If `consumption_update` changes the entry of the
  user's own undoable withdrawal, that undo stays possible (its revision moves along).
  `consumption_delete` of that entry ends the undo.
- Reading needs a signed-in user; the two write commands follow the booking permission (B.8).
- Action `wine_inventory.adjust`: optional `reason` and `note`, same rules.
- `list`, the summary, the sensors and the action `wine_inventory.list` are unchanged.
  `enrich`, `pair` and the AI never see the log.
- Errors: `consumption_not_found` (code `not_found`), `reason_needs_withdrawal`
  (`invalid_input`); an unknown reason is `unknown_value` with the field `reason`; the note
  uses the text keys with the field `note`.

**Panel:**

- Minus books *drunk* as before. The toast reads, for example, "Removed 1: {wine} (drunk)."
  and offers *Undo* and *Reason* (*Grund*).
- *Reason* opens a small dialog: *Drunk*, *Gifted*, *Other* (*Getrunken*, *Verschenkt*,
  *Anderweitig*) as a choice and an optional note; saving sends `consumption_update`.
- Quantity dialog: removing *n* bottles offers the same choice (default *Drunk*) and note.
- Editor: section *Consumed* (*Verbraucht*), collapsed, shown only when the wine has entries,
  with a summary such as "3 drunk · 1 gifted". Opened, it lists the entries newest first:
  local date, count, reason, note. Tapping an entry opens the reason dialog with an
  additional *Delete entry* (confirmation; the stock is not changed). Loaded with
  `consumption` when the editor opens and again after a change signal.
- The dashboard card is unchanged.

**Rulings while building the consumption log (2026-12-06):**

| No. | Ruling | Reason |
|:--|:--|:--|
| F-37 | Additional error keys for stored and restored logs: `consumption_fields_missing`, `consumption_list_required`, `too_many_consumption` (`maximum`), `duplicate_consumption_id` and `consumption_wine_unknown` (both with `position`). A `consumption` key in format 1 or 2, or a missing one in format 3, is `backup_unknown_format`. An invalid stored entry or a log over 5,000 makes the file unreadable (repair issue, B.4). | Same strictness as for wines; the panel shows each message in the user's language. |
| F-38 | `consumption_update` without `note` clears the note; an empty `note` with a positive `delta` counts as given and is rejected. | One rule for "note sent"; the panel always sends `note`. |
| F-39 | The withdrawal toast keeps the stock: "Removed 1 bottle: {wine} (drunk). Stock {stock}." The reason inside the sentence is lower case (*getrunken*). The quantity dialog always shows the reason choice, used only for *Remove*. | The stock was already part of the message; a choice that appears only after pressing *Remove* would need a second step. |
| F-40 | The reason dialog opened from the editor sits on top of the editor, so unsaved input stays; after an entry change the editor takes the new revision when the wine itself is unchanged. | A log change raises the revision; without this, the next *Save* in the editor would report a conflict. |

#### B.8.8 Contract for the consumption history (E-14, fixed 2026-12-07)

Decided by the client on 2026-12-07 (E-14, with the recommendations H-1 to H-5 of
`docs/history-concept.md`): the consumption log becomes a history that is kept. Wines that
left the stock stay findable, also after they are removed from the catalog. Built in
stages: H1 data and server, with the delete confirmation in the panel; H2 the history view
with the timeline; H3 only on request (rating, chart, CSV export, sensor). This contract
fixes H1 and the frame of H2.

**Data (`Store` minor version 4):**

- New top-level key `archive`: wines removed from the catalog that still have log entries.
  Same fields and rules as a wine, `quantity` 0. IDs are unique across `wines` and
  `archive`. Every archived wine has at least one entry.
- Entry field `value_cents`: value per bottle when the bottles were taken, integer
  0–10,000,000 or `null`. A withdrawal copies the wine's `value_cents`.
- The log is ordered by `at`, oldest first; entries with the same `at` keep their order.
- At most 20,000 entries (was 5,000). A withdrawal beyond that drops the oldest entry, and
  an archived wine left without entries goes with it, so a withdrawal never fails.
- Repair issue `consumption_log_nearly_full` (warning) while the log has 18,000 entries or
  more; it is created or removed after every change and at start.
- Migration 1.3 → 1.4: adds `archive: []` and fills `value_cents` of every entry from the
  current value of its wine; nothing else changes; the result is checked like F-25. A file
  with minor version 1.5 or newer is refused.
- Export format 4: as format 3 plus the top-level `archive` list (may be empty); every entry
  has `value_cents`. Restore accepts 1 to 4: formats 1 and 2 get an empty log and archive,
  format 3 an empty archive and `value_cents` filled as in the migration. Every `wine_id`
  of the log must be a wine or an archived wine of the same document.
- New error keys: `archive_list_required`, `archive_wine_not_empty` and
  `archive_wine_unused` (both with `position`); a duplicate ID across wines and archive is
  `duplicate_wine_id`. An invalid archive makes a stored file unreadable (repair issue, B.4).

**Archived wines** are not part of `list`, the summary, the sensors, the duplicate check, the
search by name (`adjust` and the actions), `import`, `enrich` (related entries) and `pair`.
They cannot be booked or saved. `consumption` with the ID of an archived wine returns its
entries.

**Server:**

| Command | Payload | Result |
|:--|:--|:--|
| `delete` | as before, plus optional `with_history` (boolean, default `false`) | `{revision, archived}` |
| `consumption_update` | as before, plus optional `at` | `{revision}` |
| `history` | optional `year`, `reason`, `wine_id`, `query`, `before`, `limit` | `{revision, entries, next, totals, years}` |

- `delete` still needs quantity 0. A wine without entries is removed. A wine with entries
  moves to `archive` with its entries kept (`archived: true`); with `with_history: true` it
  is removed together with its entries (`archived: false`).
- `consumption_update`: `at` is an ISO 8601 time with offset, stored in UTC, not later than
  now and not before 1900; the entry moves to its place in the order. Without `at` the time
  stays (unlike `note`, F-38). The user's undo stays possible as before.
- `consumption_delete`: an archived wine left without entries is removed in the same change.
- `history`:
  - `year`: the local year of `at` in Home Assistant's time zone. `reason`: one of the
    three. `wine_id`: a wine or an archived wine. `query`: text up to 160 characters,
    matched like the list search (B.5.2) against the wine's name and producer and the note.
  - Order: newest first. `limit` 1–500, default 100. `before` is the ID of an entry; the
    answer starts with the next older entry that matches. An unknown ID is
    `consumption_not_found`.
  - `entries`: the entry fields plus `wine`: `{name, producer, vintage, vintage_kind,
    wine_type, bottle_size_ml, location, archived}`.
  - `next`: the ID of the last returned entry if older matching entries exist, else `null`.
  - `totals` for the whole filtered set, independent of `before` and `limit`:
    `{bottles, value_cents, unvalued, by_reason: {drunk, gifted, other}}`, each reason
    `{bottles, value_cents}`; `value_cents` sums count × value of the valued entries,
    `unvalued` counts the bottles without a value.
  - `years`: all local years with entries, newest first, independent of the filters.
  - Reading needs a signed-in user, like `consumption`.

**Panel (H1):** deleting a wine with entries asks "{wine} leaves the catalog. Its history
({n} entries) is kept." with *Remove from catalog* as the main button and *Delete with
history* as a second, red choice. Without entries the confirmation stays as before. The
toast after archiving reads "Removed from the catalog: {wine}. The history is kept."

**Panel (H2), fixed 2026-12-07:**

- **Switch.** A segmented switch *Stock | History* (*Bestand | Historie*) sits above the
  summary tiles. The view is kept in the URL (`?view=history`, replaced, not pushed), so a
  reload or a Companion app link opens it.
- **Order of the history view:** year choice, tiles, chart (H3), search field, reason
  chips, timeline.
- **Year choice:** *All years* and every year of `years`; default the current year if it
  has entries, else *All years*.
- **Tiles** for the selection: *Drunk*, *Gifted*, *Other* (bottles) and *Value* ("approx.
  €", with "n without value" when `unvalued` > 0), from `totals`.
- **Search** as in the stock list (name, producer, note), sent as `query` after a short
  pause.
- **Chips** *All / Drunk / Gifted / Other* with the bottle counts of `totals.by_reason`
  (which ignores the reason filter, H3); a chosen wine from the editor shows as an extra
  chip with its name and ×.
- **Timeline:** grouped by local month, newest first, with a sticky month header "December
  2026 · 5 bottles" (the count from `months`, H3). A row shows the day ("07.12."), the
  bottle symbol in the type colour, name and vintage, "n ×", the reason, the note in a
  second line, the rating as stars when set, and the label *no longer in the catalog* for an
  archived wine. The first 100 entries load at once, older ones when the end of the list
  comes into view (`next`). After a change signal the view reloads as many entries as it
  showed.
- **Empty states:** "Nothing consumed yet." and, with filters, "No entries for this
  selection."
- **Reason dialog** (from the timeline, the toast and the editor): adds a date field and,
  from H3, the rating; *Go to wine* (opens the editor) while the wine is in the catalog;
  *Delete entry* as before. A changed date is sent as `at` = 12:00 local time of that day,
  or now if that is later than now; an unchanged date is not sent.
- **Editor:** the *Consumed* section gets *Show in history*, which opens the history view
  filtered to this wine (all years).

**H3, fixed 2026-12-07** (the client asked for all of it on 2026-12-07):

- **Rating.** Entry field `rating`: integer 1–5 or `null`. Part of minor version 4 and
  export format 4 together with H1 (nothing of 4 is released yet): the migration and a
  format-3 restore set `null`; format 4 requires the key. `consumption_update` takes an
  optional `rating` (missing keeps it, `null` clears it); `adjust` does not take one. The
  note of an entry may now have up to 500 characters (one line as before). New error key
  only if needed; a wrong rating is `invalid_integer` with the field `rating`.
- **Months.** `history` also returns `months`: for the filtered set (all filters, not
  `before` and `limit`) every local month with entries, newest first:
  `{month: "2026-12", bottles, by_reason: {drunk, gifted, other}}` (bottles each).
- **Totals change:** `totals.by_reason` ignores the `reason` filter (all other filters
  apply); `bottles`, `value_cents` and `unvalued` keep all filters.
- **Chart** (panel): above the search, bottles per month of the chosen year as 12 stacked
  bars in the three reason colours, or per year for *All years*; plain SVG in Lit, no
  library; the bars carry their numbers as text for screen readers.
- **CSV export.** Command `history_csv` with the filters of `history` (no `before`,
  `limit`) and `language` (`en` or `de`, default `en`) returns `{filename, csv}`:
  - `filename`: `wine-history-YYYY-MM-DD.csv` (local date).
  - Columns: date (local, `YYYY-MM-DD`), wine, producer, vintage, wine type, bottle size
    ml, count, reason, value per bottle, note, rating, archived; headers and reasons in the
    language.
  - `en`: comma, decimal point; `de`: semicolon, decimal comma. UTF-8 with BOM, CRLF.
  - Newest first. A cell that starts with `=`, `+`, `-` or `@` gets a leading `'`.
  - Panel: *Export CSV* in the history view (below the chips), downloading like the
    export.
- **Sensor** `sensor.wine_inventory_consumed_this_year` ("Consumed this year" /
  "Verbraucht dieses Jahr"): bottles that left the stock in the current local year, all
  reasons; attributes `drunk`, `gifted`, `other` (numbers only); updated after every change
  and at the turn of the day, like the other two sensors.
- **Restore of large exports.** An export with 20,000 entries has about 5 MB, more than
  the 4 MiB a Home Assistant WebSocket message may have. `restore` therefore also takes
  `json_gzip` instead of `json`: the export text, gzip-compressed and base64-encoded;
  exactly one of the two is required (`restore_payload_required`). The decompressed text
  may have at most 64 MiB (`restore_too_large`); a payload that is not valid base64 or
  gzip is `restore_bad_encoding`. The panel compresses with `CompressionStream` when the
  browser has it and then accepts files up to 32 MiB; without it, it sends `json` and keeps
  the 3 MiB limit.

**Rulings while building the consumption history (2026-12-07):**

| No. | Ruling | Reason |
|:--|:--|:--|
| F-41 | A stored or restored log that is not ordered by `at` is sorted (stable) when it is read instead of being refused. A withdrawal whose time lies before the last entry is inserted at its place. `at: null` in `consumption_update` counts as missing (the time stays). | A clock that went backwards must not make the file unreadable; one rule for null and missing. |
| F-42 | New error keys for the entry time: `at_invalid` (not a string, not ISO 8601, or no offset), `at_too_old` (placeholder `year`) and `at_in_future`, all `invalid_input` with the field `at`. An archived wine in a stored or restored file is reported as "Archived wine {position}"; a duplicate ID uses `duplicate_wine_id`. | One message per cause; the position tells which archive entry is meant. |
| F-43 | `history` `query` is matched like the panel's list search: accents and case are ignored and every word must occur in name, producer or note; an empty text filters nothing. An unknown `wine_id` is `wine_not_found`. `before` may name an entry that does not match the filters; the page starts with the next older entry that does. | The same words must find the same wines in both views. |
| F-44 | Archiving keeps the wine as it is (`updated_at` unchanged) and the archive has no limit of its own; it is bounded by the entries. The repair issue `consumption_log_nearly_full` carries the placeholders `count` and `maximum` and is also removed with the integration. | Nothing in the wine changes by leaving the catalog; the entry limit already bounds the archive. |
| F-45 | Panel: the confirmation of a wine with entries has the main button *Remove from catalog* and the red button *Delete with history*; the second acts at once, as the choice is the confirmation. The text uses a singular for one entry ("1 entry" / "1 Eintrag"). | Two clear buttons as in the contract; correct grammar in both languages. |
| F-46 | The panel's restore accepted only exports in format 1 (since 0.5.0 every new export was refused before reaching the server); it now accepts formats 1 to 4, and the message for a wrong file no longer names a format. | Found while building H1; the server always read the newer formats. |
| F-47 | The history view counts days, months and years in Home Assistant's time zone (`hass.config.time_zone`, the browser's zone only as a fallback): the day in a row, the month headers, the year choice, the chart and the date field of the reason dialog, including "12:00 local time". The editor's *Consumed* list keeps the browser's zone. | The server counts `years` and `months` in Home Assistant's zone; with the browser's zone a month header could disagree with its own count. |
| F-48 | The default year is found with the first request: it asks for the current year, and if `years` does not contain it, a second request asks for all years. | The contract makes the default depend on `years`, which only an answer brings. |
| F-49 | Date field: a native date input from 1900-01-01 to today (in the zone of F-47); an empty or out-of-range day shows "Choose a day from 1900 until today." and nothing is sent. The entry shown after a withdrawal (toast) carries the browser's time of booking as its date. | The native picker suits phones; the server's time differs from it only by the latency. |
| F-50 | Rating in the reason dialog: five stars as a radio group (arrow keys work) and *No rating* while one is set; `rating` is sent only when it changed, `null` to clear it. The timeline and its screen reader text show the stars; the editor's list does not. | Missing keeps the rating on the server, so an unchanged rating is not sent, like the date. |
| F-51 | The note limit of 500 characters applies to every entry note the panel sends, in the reason dialog and in the quantity dialog. | It is one field of the entry; two limits would confuse. |
| F-52 | Reason dialog: *Delete entry* is offered from the timeline and the editor, not from the toast (which has *Undo*). *Go to wine* is not offered inside the editor, which already shows that wine. An archived wine is shown from the entry's `wine` with *no longer in the catalog*. | The timeline is where old entries are corrected; a link to the open editor would lead nowhere. |
| F-53 | Tiles: *Drunk*, *Gifted*, *Other* show `totals.by_reason` (all reasons, like the chips); *Value* shows `totals.value_cents` and `unvalued`, which follow every filter including the reason. On phones the value tile takes its own row. | The contract fixes `by_reason` to ignore the reason filter; the value is the selection's. |
| F-54 | Chart: for *All years* one bar per year from the oldest to the newest year of `years`, years without entries as zero bars; if they span more than 20 years, only the years with entries. Colours per reason with a light and a dark step, checked for colour vision deficiencies and 3:1 contrast; a legend, the total above each bar, and per bar a text such as "March 2026: 5 bottles (4 drunk, 1 gifted)" for screen readers and as tooltip. Without `months` (an older server) the chart is left out. | A continuous axis shows gaps honestly; a backdated entry must not squeeze the chart into a hundred bars. |
| F-55 | Without any entry the view shows only "Nothing consumed yet."; year choice, tiles, chart and filters appear once there is something to filter. *Export CSV* is shown when the list has entries or a filter applies. | An empty chart and zero tiles say nothing more than the sentence. |
| F-56 | The wine chip from the editor comes first in the chip row, so that it is in view on a phone. *Show in history* sets all years and clears reason and search; removing the chip keeps the other filters. | The extra chip is the main context of that view; after the row it would be off-screen at 375 px. |
| F-57 | Older entries load when a "Show older entries" button at the end of the list comes into view (IntersectionObserver, 400 px ahead) or is pressed. After a change signal the view reloads as many entries as it showed, in pages of at most 500. | The button serves the keyboard and browsers without the observer; 500 is the server's largest page. |
| F-58 | The history view stays in the page once opened and is only hidden on the stock view, so filters and loaded entries survive a switch; it loads only while shown. The switch sets or removes only the `view` parameter of the address; a new `route` reads it again. | Switching back and forth must not lose the place in a long list. |
| F-59 | Restore: the file is compressed as soon as it is chosen. A compressed payload over 3 MiB (base64) is refused like a file over the limit ("at most 32 MiB"), as Home Assistant closes the connection at 4 MiB. The panel's texts for the three new keys follow the server's placeholders (`restore_too_large` names `{maximum}` MiB, F-61). | An export of 32 MiB compresses far below 3 MiB, but a file that does not must fail with a message, not a lost connection; the contract fixes no placeholders for the new keys. |
| F-60 | The CSV export writes the vintage as the year, `NV` for a non-vintage wine and nothing otherwise, the wine type with its localized name, the value per bottle as a decimal number with two places (decimal point or comma by language), the rating as 1 to 5 or empty and the archived flag as *yes*/*no* (*ja*/*nein*). The guard against formulas applies to every text cell, the numbers are never affected. A language other than `de` or `en` counts as English, like in the other commands; a wrong filter is `invalid_input` or `wine_not_found` as for `history`. | The contract left the exact cell formats open; localized names and a plain decimal number read well in German and English spreadsheets and parse without further settings. |
| F-61 | `restore`: `json` or `json_gzip` that is `null` counts as missing. The base64 text must be strict (no other characters), the gzip stream complete and without trailing data and the text valid UTF-8, else `restore_bad_encoding`; `restore_too_large` carries the placeholder `maximum` (64, in MiB). The text is inflated in chunks of 1 MiB in the executor, never in one piece, and refused as soon as the limit is passed. The checks of the text itself are those of a plain restore. | A corrupt or hostile payload must be refused early and cheaply and must not block the event loop. |
| F-62 | `rating` is the last key of an entry. It is validated like the other integers (`invalid_integer`, field `rating`, bounds 1 and 5); an entry in format 4 or in the store without the key is refused (`consumption_fields_missing`). The longer note of 500 characters applies to entries only, the notes of wines keep their limit. `by_reason` in `totals` ignores only the reason filter; year, wine and search still apply. | Same strictness as for the other entry fields; the chips of the history must stay stable while the reason is chosen. |

#### B.8.9 Contract for statistics, reservations and who took a bottle (E-15, fixed 2026-12-07)

Decided by the client on 2026-12-07 (E-15): package 0.8.0 of `docs/feature-ideas.md` with
V-13 (statistics and year in review), V-14 (reserved with a note) and V-15 (who took it).

**Data (`Store` minor version 5, export format 5):**

- Entry field `user_id`: the ID of the Home Assistant user who booked the withdrawal, text of
  1–64 characters, or `null` (unknown, for example an automation without a user). A
  withdrawal through the panel or WebSocket takes the connection's user, the action
  `wine_inventory.adjust` the user of the call context. `consumption_update` does not change
  it.
- Wine fields `reserved` (integer 0 to `quantity`, default 0) and `reserved_note` (`null` or
  text of 1–160 characters, one line, like an entry note). A note needs `reserved` ≥ 1; with
  `reserved` 0 the note is stored as `null`. Archived wines have `reserved` 0.
- `save` sets both fields (`reserved` above the stock is `reserved_above_quantity` with the
  placeholder `quantity`). `create` and `import` take `reserved` 0 and no note; *Add as new
  vintage* does not carry them over.
- Every change that lowers the stock below `reserved` (withdrawal, actual-count correction,
  undo, import undo) lowers `reserved` to the new stock; at 0 the note goes. A stored or
  restored wine with `reserved` above its stock is refused (`reserved_above_quantity`). A withdrawal never needs a reservation to be lifted
  first.
- Migration 1.4 → 1.5: every wine and archived wine gets `reserved: 0` and
  `reserved_note: null`, every entry `user_id: null`; checked like F-25; 1.6 and newer
  refused. Export format 5 = format 4 plus the three fields; restore accepts 1 to 5 (older
  formats get the defaults).

**Effect of a reservation:**

- `summary.priority_bottles` (and `sensor.wine_inventory_priority`) count only unreserved
  bottles of wines with `due_soon` or `past_window`; the summary gets `reserved_bottles`.
  Bottles and value still count every bottle.
- *What goes with …?* (V-08) only offers wines with at least one unreserved bottle.
- The action `wine_inventory.list` and the `list` command return both fields.

**Who took it:**

- `history` entries carry `user_id`; the result gets `users`: `{user_id: name}` for every
  user ID of the returned entries (name from Home Assistant's user list; a removed user gets
  `null`). New optional filter `user_id` (an ID, or the empty text for "unknown").
- `history_csv` gets the column *Person* (*Person*), after *Reason*.

**Statistics:** new command `history_stats` with optional `year` (local year; without it all
years). Result `{revision, year, totals, by_type, top_regions, top_grapes, top_producers,
best_rated, average_value_cents, by_user, users, runway}`:

- `totals`: as in `history` (all reasons; `by_reason` per reason).
- The lists count only *drunk* entries of the period, bottles each, sorted by bottles, then
  name; ties keep alphabetical order:
  - `by_type`: `[{wine_type, bottles}]` for every type with bottles.
  - `top_regions`: up to 5 `[{name, bottles}]`; the name is the stored region text.
  - `top_grapes`: up to 5; the grape text is split at commas, each grape counts the whole
    count of the entry.
  - `top_producers`: up to 5; wines without producer are left out.
  - `best_rated`: up to 5 `[{wine: {…as in history…}, wine_id, average, ratings}]` over all
    rated entries of the period (any reason), sorted by average, then number of ratings;
    `average` with one decimal.
- `average_value_cents`: value per bottle over the valued *drunk* bottles of the period, or
  `null`.
- `by_user`: `[{user_id, bottles}]` over all reasons, sorted by bottles; `users` as in
  `history`.
- `runway` (independent of `year`): `{bottles, consumed_365, years}`: bottles in stock now,
  bottles of all reasons in the last 365 days, and `bottles / consumed_365` with one decimal,
  or `null` when nothing was consumed in that time.
- Reading needs a signed-in user, like `history`.

**Panel:**

- **History view, statistics:** below the chart a card *Year in review {year}* (*Jahresrückblick
  {year}*; *Statistics* / *Statistik* for all years), collapsed by default, remembered per
  device. Opened: average price per bottle; *The stock lasts about {years} years at the pace of
  the last 12 months* (*Der Vorrat reicht beim Tempo der letzten 12 Monate etwa {years}
  Jahre*), or *Nothing consumed in the last 12 months*; bottles by type as a single stacked bar
  in the type colours; top regions, grapes and producers as short lists with bars; *Best rated*
  with stars; *Who* per person when more than one person appears.
- **History view, person:** when the loaded data name more than one person, a choice *All
  people* / each name / *Unknown* next to the year; each row shows the first name of the
  person in small text.
- **Reservations:** the editor gets a section *Reserved* (*Reserviert*) with a stepper from 0
  to the stock and a note field (shown only when ≥ 1), e.g. "for Christmas". A list row shows
  the label *{n} reserved* (*{n} reserviert*) and the note as its tooltip; the priority chip
  and tile follow the new `priority_bottles`. The quantity dialog and minus work as before.

**Revision: four views and periods (decided by the client on 2026-12-07, before the release
of 0.8.0).** The statistics do not belong into the history list. This revision replaces the
statistics card of the panel paragraph above and the tiles, chart and year choice of the
history view (B.8.8, H2/H3 panel); everything else of B.8.8 and B.8.9 stays.

*Server:*

- `history`, `history_csv` and `history_stats` take a period: either `year` (as before) or
  `start` and `end`, local days `YYYY-MM-DD`, both inclusive, in Home Assistant's time zone;
  only `start` or only `end` is allowed (open end). `year` together with `start` or `end` is
  `period_conflict`; a malformed day or `end` before `start` is `period_invalid` (field
  `start` or `end`). Without any of them the period is everything.
- `history_stats` no longer returns `year`; it returns `start` and `end` as sent (or `null`),
  and also `months` exactly as `history` does (local months with entries in the period,
  newest first, by reason). `runway` stays independent of the period.

*Panel:*

- **Switch with four views:** *Stock | History | Statistics | Review* (*Bestand | Historie |
  Statistik | Rückblick*), kept in the URL as `?view=stock|history|stats|review` (replaced,
  not pushed). On a narrow phone the labels may shrink but stay in one row.
- **Period choice** (history and review): *Last 12 months* (the current month and the 11
  before it, current month to date), *{current year} to date*, each earlier year with entries
  (from `years`), *All time*. Sent as `start`/`end`. Kept in the URL as `period=12m|YYYY|all`
  per view. Default: history *All time*, review *Last 12 months*.
- **History:** period choice, search, reason chips with counts, person choice (B.8.9),
  *Export CSV*, the timeline. No tiles, no chart, no statistics card.
- **Statistics** (the current stock, no period; computed in the panel from `list`, plus
  `runway` from `history_stats`):
  - tiles: bottles (with "{n} reserved" when any), value (approx., with "n without value"),
    wines in stock;
  - by maturity: one stacked bar of bottles by status (too early, ready, drink soon, past
    the window, unknown) in the status colours, with a legend and numbers;
  - by type: one stacked bar in the type colours;
  - countries and regions: the five with the most bottles (country = the part of the region
    before the first comma);
  - vintages: bottles per decade, plus *non-vintage* and *unknown*;
  - storage places with bottles, only when there is more than one place;
  - reservations: the reserved wines with count and note, only when there are any;
  - runway: *The stock lasts about {years} years at the pace of the last 12 months*, or
    *Nothing consumed in the last 12 months*.
- **Review** (consumption in the period, from `history_stats`): period choice; tiles drunk,
  gifted, other (bottles), value and average price per bottle; bottles per month as stacked
  bars by reason (12 bars for *Last 12 months* and a year, zero-filled; one bar per year for
  *All time*); by type; top regions, grapes and producers; best rated with stars; *Who* when
  more than one person appears. An empty period shows "Nothing consumed in this period."
- The editor's *Show in history* opens the history filtered to the wine with *All time*.

**Rulings while building 0.8.0 (2026-12-07):**

| No. | Ruling | Reason |
|:--|:--|:--|
| F-63 | The person choice appears once the data loaded in the history view (its pages and the statistics, remembered while the view lives) name two different users; entries without a user do not count as a person. It then offers *All people*, the names in alphabetical order (a removed user as *Removed user* / *Entfernter Benutzer*) and *Unknown* last when such entries appear; a chosen person stays in the list. Rows show the person only while the choice is shown, and never for an entry without a user. | After the update every older entry has no user; a household with one person would otherwise get a choice of two and its own name on every row. |
| F-64 | A row shows the first word of the name; where two people share a first name (case ignored), the whole name. *Who* in the statistics follows the rule of F-63 (two users in `by_user`) and lists every `by_user` item with full names, unknown bookings as *Unknown*. | First names suit a household; two Alexes must stay apart. |
| F-65 | The statistics follow only the year (`history_stats` has no other filter); reason, search, wine and person leave the card as it is. The card loads after the history has decided the year (F-48), only while it is open and the view is shown, and again after a change signal or another year. Its open state is kept in `localStorage` (`wine_inventory.history_stats_open`); without storage it starts closed. | One request per year and change; a year in review of a filtered selection would be misleading. |
| F-66 | The card shows, in this order: the average price with cents ("–" when no drunk bottle has a value, with a note when bottles were drunk), the runway sentence with its basis ("25 bottles in stock, 81 bottles in the last 12 months") and "There are no bottles in stock." for an empty cellar, the type bar with a legend, the three top lists (each left out when empty), *Best rated* (stars rounded to whole stars, the average with one decimal and the number of ratings) and *Who*. Without a drunk bottle in the period, "No bottle was drunk in this period." replaces the type bar and the top lists; *Best rated* and *Who* count all reasons and may still show. | The contract fixes the parts but not the empty cases; "0.0 years" would be wrong for an empty cellar. |
| F-67 | The person filter is sent as `user_id` to `history` and `history_csv` (the CSV takes the filters of `history`, H3). *Show in history* from the editor also sets *All people*, like reason and search (F-56). | The export must match the list on screen; the editor asks for the whole history of one wine. |
| F-68 | Editor: *Reserved* comes after the note and before *Consumed*, and is left out while the stock is 0. The stepper shows "2 of 3"; the note field keeps its text when the count goes to 0 and back, but 0 always sends `null`. The note is checked before sending (one line, at most 160 characters). Both fields are sent together and only when one changed. If the stock falls below the chosen count while the editor is open, the count follows it; after a conflict an untouched reservation takes the server's values and a changed one is kept, never above the new stock. | Nothing to reserve without stock; the server clamps the same way, so the form never offers what it would refuse. |
| F-69 | List: the label *{n} reserved* sits in the status line, with the note as tooltip and in the row's text for screen readers. The *Bottles* tile shows "{n} reserved" below its number when `reserved_bottles` > 0. The priority chip, its count and "in n wines" below the priority tile count wines with at least one unreserved bottle; *What goes with …?* is offered only when a wine in stock has an unreserved bottle (as the server, F-81). | The panel's own counts must agree with `priority_bottles`; a menu entry that can only answer `no_stock` is no help. |
| F-70 | The panel's restore accepts export format 5 (it accepted 1 to 4, and would have refused every export of 0.8.0, like F-46). | Found while building; the server restores 1 to 5. |
| F-73 | Undo of a quantity booking brings back `reserved` and `reserved_note` as they were before the booking. | Undo takes the booking back as a whole; a mistaken − on the last reserved bottle must not lose the reservation and its note. |
| F-74 | Only `save` takes `reserved` and `reserved_note`; `create` and `import` (also its `fields`) answer `unknown_fields`. A missing key keeps the value, `reserved: null` is `invalid_integer`. A stored or restored note without a reserved bottle is dropped, not refused. Export formats before 5 that contain one of the new fields are `unknown_fields`. | One way to reserve; an import adds bottles and never touches a reservation. Older formats stay as strict as format 1 is about `location`. |
| F-75 | A `user_id` is trimmed like other texts: empty counts as unknown, more than 64 characters are `text_too_long`, anything but text is `text_required` (field `user_id`). As a filter of `history` and `history_csv`, `null` counts as missing and an empty text means unknown. | No new error key; the same rules as for other texts. |
| F-76 | `users` has no entry for unknown bookings; names come from all Home Assistant users. The CSV cell *Person* is empty for unknown and removed users and guarded against formulas like other text cells. | A user ID means nothing in a spreadsheet; user names are free text. |
| F-77 | Statistics group regions, grapes and producers that compare equal (B.5.2) and show the most used spelling; a grape named twice in one wine counts once; wines without the value are left out. Alphabetical order ignores accents; `by_type` breaks ties by the type key. | "mosel" and "Mosel" as two bars would look like an error; the panel translates type names, so the server cannot sort by them. |
| F-78 | `best_rated` counts every rated entry once, whatever its bottles; the average is rounded half up to one decimal and sorted as shown, then by number of ratings, then by name. `average_value_cents` is rounded half up to a whole cent. | A rating belongs to an entry; the order must match the numbers the user sees. |
| F-79 | `by_user` includes the bookings without a user as `user_id: null`; equal counts are ordered by name, unknown last. | The bars add up to the total of the period. |
| F-80 | `runway.bottles` counts all bottles, reserved ones included; "the last 365 days" are the entries after now minus 365 × 24 hours; `years` is rounded half up. | The question is how long the cellar lasts, and reserved bottles are drunk too. |
| F-81 | *What goes with …?* answers `no_stock` when every bottle in stock is reserved; the limit of 300 wines applies after that filter, and neither field is sent to the AI. | Nothing may be offered; the note can hold names of people. |
| F-82 | In a period, `null` counts as missing for `year`, `start` and `end`. A day is exactly `YYYY-MM-DD` and a real calendar day of any year; an empty text is `period_invalid`. `year` with a day is reported as `period_conflict` before anything else is checked; of two bad days `start` is named, an `end` before `start` names `end`. | One rule for missing values, as for the other filters; no further limits, since a day outside the log simply finds nothing. |
| F-90 | With the revision the statistics card is gone: F-65 no longer applies, and of F-66 the order and the empty cases apply to the *Review* view (average price in its value tile; "Nothing consumed in this period." for a period without any entry). The person choice of F-63 now looks at the loaded history pages only. | The rulings were made for the card the client dropped; the review keeps its contents. |
| F-91 | The address carries `period` only when it differs from the view's default; a period that is not `12m`, `all` or a year from 1900 to the current one is ignored and the default applies. Each view keeps its own period while the panel is open, also when switching views; *Show in history* sets the history to *All time* and resets reason, search and person (F-56, F-67). | Short, shareable addresses; a hand-written or old address must not break the view. |
| F-92 | *Last 12 months* and *{year} to date* end today in Home Assistant's zone and are sent as `start`/`end`; an earlier year is sent as 1 January to 31 December. The review asks again when the day changes. The earlier years of the choice come from `years` of `history` (one entry, kept per inventory revision); a year from the address that is not among them stays in the choice. *All time* sends no period. | `history_stats` has no `years`; one small request gives them, and the periods match what the history list shows. |
| F-93 | Review chart: for *Last 12 months* and a year, the 12 months of the period in order, labelled by month number and zero-filled; for *All time* one bar per year from the first to the last year in `years` (gaps zero-filled), as the history chart did (F-48). | The same bars and colours as before, now in their own view. |
| F-94 | Statistics: countries are shown only when at least one region contains a comma (otherwise the list would repeat the regions); countries, regions and storage places group texts that compare equal (F-77) under the spelling with the most bottles. Storage places list all places by bottles, *Without place* last; maturity and type outside the known keys count as *unknown*. Reservations are sorted by reserved bottles, then name. | The same grouping as the server's statistics; nothing may be lost from a bar or a list. |
| F-95 | The runway of the *Statistics* view is loaded with `history_stats` without a period; if that fails the runway card is left out and the rest, computed from `list`, stays. An empty stock shows "There are no bottles in stock." and the runway card. | The runway is a side figure; the stock figures need no server round trip. |
| F-96 | *Statistics* and *Review* load only while shown and stay in the page once opened (hidden while another view is shown), so switching back shows the last figures at once; a change signal or another period loads again when the view is next shown. | Quick switching without needless requests. |

#### B.8.10 Contract for the acquisition log and the origin of bottles (E-16, fixed 2026-12-08)

Decided by the client on 2026-12-08 (E-16, with the recommendations K-1 to K-7 of
`docs/acquisition-concept.md` and its mockup `docs/mockups/acquisition.html`): every
addition of bottles records where they came from: bought (shop or winery, price per
bottle), received as a gift (from whom) or another way. Origin can be recorded afterwards
for bottles already in stock. Planned as 0.9.0, all stages (A1 to A3) together.

**Data (`Store` minor version 6, export format 6):**

- New top-level key `acquisitions`, a list of entries ordered by `at`, oldest first (like
  the consumption log, F-41):
  `{"id", "wine_id", "at", "count", "source_type", "source", "price_cents", "note",
  "stock_neutral", "user_id"}`.
  - `id`: UUID v4 from the server. `wine_id`: a wine or an archived wine.
  - `at`: UTC timestamp (ISO 8601) of the acquisition; same rules as the entry time of a
    withdrawal (F-42: not later than now, not before 1900).
  - `count`: integer 1–1,000.
  - `source_type`: `bought`, `gift` or `other` (*Bought*, *Gift*, *Other*; *Gekauft*,
    *Geschenkt*, *Anderweitig*). Not to be confused with the withdrawal reason `gifted`.
  - `source`: `null` or text of 1–100 characters after trimming, one line, no control
    characters: the shop or winery (`bought`), the giver (`gift`), a word such as
    "inherited" (`other`). Empty becomes `null`.
  - `price_cents`: price paid per bottle, integer 0–10,000,000 or `null`; only with
    `bought` (else `price_needs_purchase`).
  - `note`: `null` or text of 1–500 characters, one line, like an entry note.
  - `stock_neutral`: `true` for an entry recorded afterwards for bottles already in stock
    (it did not change the stock), else `false`.
  - `user_id`: the user who booked it, as for withdrawals (B.8.9).
- At most 10,000 entries; an addition beyond that drops the oldest entry (and an archived
  wine left without entries in both logs). Repair issue `acquisition_log_nearly_full`
  (warning, placeholders `count` and `maximum`) from 9,000 entries, handled like
  `consumption_log_nearly_full`.
- Archive (B.8.8): a wine with entries in either log is archived on delete; every archived
  wine has at least one entry in one of the logs; *Delete with history* removes the entries
  of both logs.
- Migration 1.5 → 1.6: adds `acquisitions: []`, nothing else; checked like F-25; 1.7 and
  newer refused. Export format 6 = format 5 plus `acquisitions`; restore accepts 1 to 6
  (older formats get an empty list). New error keys like F-37: `acquisition_fields_missing`,
  `acquisition_list_required`, `too_many_acquisitions` (`maximum`),
  `duplicate_acquisition_id` and `acquisition_wine_unknown` (both with `position`).
- **Reference value rule:** when an entry `bought` with a price is created or gets a price
  and its wine (in the catalog) has no `value_cents`, the wine's `value_cents` takes that
  price in the same change. An existing reference value is never changed by an entry.

**Which bookings write an entry:**

| Booking | Entry |
|:--|:--|
| `adjust` with a positive `delta` | `count` = `delta`; origin from the optional fields below, default `bought` without source, price or note; `at` now unless given |
| `create` with `quantity` > 0 | `count` = `quantity`; optional `origin` object, default as above |
| `import`, item `{wine}` with `quantity` > 0 or `{wine_id, add}` | `count` = quantity or `add`; optional `origin` per item, default as above |
| `acquisition_add` | `stock_neutral: true`; the stock does not change |
| `set_quantity`, `restore`, withdrawals | none |

- `undo` of an addition or of an import removes the entries it wrote; if
  `acquisition_update` changed such an entry, the undo stays possible (its revision moves
  along, like a withdrawal); `acquisition_delete` of that entry ends the undo. `create` is
  not undoable (B.5.5), so its entry stays until deleted.
- Origin fields (in `adjust`, the `origin` object and the commands below): `source_type`,
  `source`, `price_cents`, `note`, `at`. In `adjust` they are allowed only with a positive
  `delta` (else `origin_needs_addition`); `reason` and `note` keep their meaning for
  withdrawals, so the origin note in `adjust` is `origin_note`.

**Server:**

| Command | Payload | Result |
|:--|:--|:--|
| `adjust` | as before, plus optional `source_type`, `source`, `price_cents`, `origin_note`, `at` with a positive `delta` | as before; an addition adds `acquisition_id` |
| `create` | as before, plus optional `origin` | as before, plus `acquisition_id` or `null` |
| `import` | items as before, each with optional `origin` | as before |
| `acquisitions` | optional `wine_id` | `{revision, entries}`, newest first |
| `acquisition_add` | `revision`, `wine_id`, `count`, `source_type`, optional `source`, `price_cents`, `note`, `at` | `{revision, acquisition_id}`; `count` at most the wine's stock (`acquisition_above_stock`, placeholder `quantity`); only for wines in the catalog |
| `acquisition_update` | `revision`, `entry_id`, `source_type`, `source`, `price_cents`, `note` (each `null` or missing clears), optional `at` (missing keeps) | `{revision}`; `count` and `stock_neutral` cannot change |
| `acquisition_delete` | `revision`, `entry_id` | `{revision}`; the stock is not changed |
| `acquisition_sources` | – | `{bought, gift, other}`: per type the distinct sources of all entries, most recent first, at most 20 each |
| `history`, `history_csv` | as before, plus optional `direction`: `out` (default, withdrawals) or `in` (acquisitions) | see below |
| `history_stats` | as before | as before, plus `additions` |

- `history` with `direction: "in"`: the filter `reason` is replaced by `source_type` (with
  `reason` → `invalid_input`); `query` also matches `source`; `wine_id`, `user_id`, the
  period, `before` (an acquisition ID, unknown → `acquisition_not_found`) and `limit` work
  as before. Entries are the acquisition fields plus `wine` as in B.8.8. `totals`:
  `{bottles, price_cents, unpriced, by_type: {bought, gift, other}}` with bottles per type;
  `price_cents` sums count × price of the priced entries, `unpriced` counts the bought
  bottles without a price; `by_type` ignores the `source_type` filter. `months`:
  `{month, bottles, by_type}`. `years` and `users` from the acquisitions.
- `history_csv` with `direction: "in"`: filename `wine-additions-YYYY-MM-DD.csv`; columns
  date, wine, producer, vintage, wine type, bottle size ml, count, type, source, price per
  bottle, note, person, recorded afterwards, archived; formats as F-60.
- `history_stats.additions` for the period (`runway` is unchanged): `{totals, top_shops,
  givers, average_price_cents}`: `totals` as in `history` `in`; `top_shops`: up to 5
  `{name, bottles}` over `bought` entries with a source; `givers`: the same over `gift`;
  sorted by bottles, then name; `average_price_cents` over the priced bought bottles, or
  `null`.
- Reading needs a signed-in user; the write commands follow the booking permission (B.8).
- Action `wine_inventory.adjust`: optional `source_type`, `source`, `price` (euros, 0 to
  100,000, two decimals) and `origin_note` for a positive `delta`, same rules.
- **AI capture:** the extraction structure gets two text fields per item, `shop` (the shop
  or winery that sold the wine, not the producer unless it sold it) and `order_date` (the
  date of the order or invoice as `YYYY-MM-DD`). The server trims `shop` to a valid
  `source` or drops it, and keeps `order_date` only as a valid day not in the future and
  not before 1900; dropped values are listed in `dropped` as today. `analyze` items carry
  both (`null` when missing). The price stays `value_cents` of the suggestion.
- Errors: `acquisition_not_found` (code `not_found`), `origin_needs_addition`,
  `price_needs_purchase` and `acquisition_above_stock` (`invalid_input`); an unknown type is
  `unknown_value` with the field `source_type`; texts use the text keys with the field
  `source` or `note`; price `invalid_integer` with the field `price_cents`.

**Panel:**

- **Toast after an addition** (+ and the quantity dialog): "Added 1 bottle: {wine}. Stock
  {stock}." with *Origin* (*Herkunft*) and *Undo*.
- **Origin dialog** (from the toast, the editor and the timeline): type as three chips
  *Bought / Gift / Other* (*Gekauft / Geschenkt / Anderweitig*); one text field whose label
  follows the type: *Shop or winery* / *From whom* / *How* (*Händler oder Weingut* / *Von
  wem* / *Wie*), with suggestions from `acquisition_sources` for that type; *Price per
  bottle (€)* only for *Bought*; date (as F-49, sent as 12:00 local time); note; *Delete
  entry* from the editor and the timeline, not from the toast; *Go to wine* as F-52.
  Switching the type keeps the text, a price is dropped when the type is not *Bought*.
- **Quantity dialog** (*Change stock*): below *Reason when removing bottles* a collapsed
  section *Origin when adding bottles* (*Herkunft, wenn Flaschen hinzukommen*) with type,
  source, price, date and note; *Addition* sends them, *Removal* ignores them.
- **Add a wine:** with a quantity above 0, a collapsed section *Origin* with the same
  fields, default *Bought*.
- **AI import preview:** a block *Origin for all* (*Herkunft für alle*) with type (default
  *Bought*), source and date, prefilled from the first item with `shop` / `order_date`;
  each item uses it and its own price (`value_cents` of the suggestion) as `price_cents`.
  A photo gives none; the fields stay empty.
- **Editor:** a section *Origin* (*Herkunft*) below *Consumed*, collapsed, with a summary
  such as "2 bought · 1 gift" (or "No origin recorded"); opened, the entries newest first:
  date, count, type, source, price, note, *recorded afterwards* for `stock_neutral`; tap
  opens the origin dialog. *Add origin* (*Herkunft nachtragen*) opens the origin dialog
  with a count (1 to the stock) and sends `acquisition_add`; not offered at stock 0. Next to
  the reference value: "Last paid: {price}" with *Use as reference value* when the newest
  priced bought entry differs from the field; it fills the field, *Save* stores it.
- **History view:** a second switch *Withdrawals | Additions* (*Entnahmen | Zugänge*) below
  the period, kept in the URL as `dir=in` (absent for withdrawals). *Additions* shows the
  same period, search (also by source), chips *All / Bought / Gift / Other* with counts,
  person choice, *Export CSV* and the timeline: "6 × bought · {shop} · €11.90", "1 × from
  {giver}", the note, *recorded afterwards*. Empty: "Nothing added yet." / "No entries for
  this selection."
- **Review:** below the consumption a block *Additions* (*Zugänge*): tiles bought, gift,
  other (bottles); *Spent* "approx. €" with "n without price" and the average price per
  bought bottle; *Top shops*; *Gift from* (*Geschenkt von*). With nothing added in the
  period: "Nothing added in this period."
- The list rows, the statistics view, the sensors and the card are unchanged.

**Rulings while building the acquisition log (2026-12-08):**

| No. | Ruling | Reason |
|:--|:--|:--|
| F-97 | The stock list search does not look at sources; "who gave me what" is found with the search of the history view *Additions*. The editor shows no "bottles without origin": without single bottles the number cannot be known once bottles were drunk. | Deviation from the concept (4.4) and the mockup (4): the list would need the sources of every wine, and a wrong count would mislead. |
| F-98 | `acquisition_update` needs `source_type`: a missing or `null` one is `unknown_value` with the field `source_type`. `source`, `price_cents` and `note` clear when missing or `null`; `at` missing or `null` keeps the time. | A kind cannot be cleared, so only the three text and price fields can be "each missing clears"; one rule for `null` and missing, as in F-41. |
| F-99 | New error key `filter_wrong_direction` (`invalid_input`, placeholder `field`) for `reason` together with `direction: "in"` and for `source_type` without it. A `direction` that is not `out` or `in` is `unknown_value` with the field `direction`; `null` counts as missing (withdrawals). `history_csv` follows the same rules; the other filters, the period and `before` work as in B.8.8, `before` naming an acquisition for `in` and a withdrawal for `out`. | The contract names `invalid_input` for a `reason` with `in` but no key; the panel needs one message per cause, in the user's language. |
| F-100 | In `adjust`, every origin field that is `null` counts as not sent, so `origin_needs_addition` needs a value other than `null` together with a negative `delta`; an empty text is a value. A price without a type means *bought*; a type that is not *bought* with a price is `price_needs_purchase`. An `origin` object accepts only the five keys (`unknown_fields`, subject *origin*; anything but an object is `object_required`), and `origin: null` is the default. `origin_note` reports text errors with the field `note`. | One rule for "sent" as in F-38 and F-82; the contract fixes the field `note` for text errors. |
| F-101 | `create` takes `origin` as a key of the message next to `wine`; its quantity is always at least 1, so `acquisition_id` is never `null`. An entry of `create`, `import`, `acquisition_add` and an addition carries the user of the connection or, in the action, of the call context. The action `price` is read as euros with at most two decimals and stored as cents; more decimals, a negative or a larger price is a schema error. | The contract's "or `null`" cannot happen with a quantity of at least 1; the user rule is the one of B.8.9. |
| F-102 | Because every new wine writes an entry, deleting such a wine at 0 now archives it (`archived: true`) unless *Delete with history* is chosen; only wines from before 0.9.0 whose entries are gone are removed outright. A wine whose last entry in both logs was deleted by hand is removed on delete. | Follows from the archive rule of the contract; it changes what the delete confirmation of the panel has to say for new wines. |
| F-103 | `acquisition_sources` compares sources like names (B.5.2: case and spacing), keeps the newest spelling of each and leaves out entries without a source; the order is by the time of the newest entry of each source. | "Distinct" needs a rule; "Weinhof" and "weinhof" must not be two suggestions. |
| F-104 | Reference value rule: an `acquisition_update` applies it only when the price changes to a value other than `null` (an unchanged price does not refill a value the user cleared); the wine's `updated_at` moves with it. The undo of an addition, also an import, brings back the reference value from before the booking. Archived wines never take a price. | An edit of the note must not undo a deliberately cleared value; undo takes the booking back as a whole (F-73). |
| F-105 | `history` totals with `in` count every entry, also those recorded afterwards (`stock_neutral`). `by_type` in `totals` and in each month holds plain bottle numbers per type, all three keys always present (unlike the objects of `by_reason`). `unpriced` counts only bought bottles without a price; `price_cents` sums count × price over all matching entries, so it is 0 when nothing has a price. | The contract fixes the shape only for the keys; the review's *Spent* and "n without price" need exactly these numbers. |
| F-106 | `history_stats.additions`: `totals` are those of `history` `in` for the same period (all types); `top_shops` and `givers` group sources like F-77 (most used spelling), leave out entries without a source and list at most 5 by bottles, then name; `average_price_cents` is the priced bought bottles' average rounded half up to a whole cent, or `null`. | One grouping rule for all top lists; the same rounding as F-78. |
| F-107 | The acquisition log is kept in order like the other (F-41: a stored or restored log in the wrong order is sorted; an entry with an earlier `at` is inserted at its place; `at` follows F-42, also in `acquisition_update`). At the cap the oldest entry by time goes, which is the new entry itself when its `at` is older than all others; an archived wine left without entries in both logs goes with it. | The same behaviour as the consumption log, so that a booking never fails. |
| F-108 | The undo of an import removes every entry the import wrote; `acquisition_update` of any of them moves the undo along, `acquisition_delete` of any of them ends it. `acquisition_add`, `acquisition_update` and `acquisition_delete` are not undoable themselves. | An import is undone as a whole (B.8.3); a partly deleted import could not be taken back cleanly. |
| F-109 | AI capture: `shop` is single-lined and trimmed; a text over 100 characters or with control characters is dropped and `shop` is listed in `dropped`, never cut. `order_date` must be exactly `YYYY-MM-DD`, a real day from 1900 to today in Home Assistant's zone, else it is dropped and listed. An empty answer is unknown and not listed; an answer without either field works. Both fields are asked for in the instruction and in the structure like the others, and a photo's instruction asks for empty answers. | Nothing the model says may become an invalid origin; the dropped list keeps its meaning of "answered but unusable". |
| F-110 | `create` gets `origin` as its own key next to `wine`, not inside it. `adjust` sends only the origin fields that carry something (`source_type` with them, `origin_note` for the note) and none at all for an untouched section; an `origin` of `create` and of an import item that would be the default (bought, no source, price, note or date) is left out. | The contract says "optional `origin` object" without its place. Sending nothing for the default keeps a plain + exactly as before and leaves the default to one place, the server. |
| F-111 | A date field sends `at` only when its day differs from today (a new entry) or from the entry's own day (a change); then it is 12:00 local time, or now if that is later (F-49). Today is left to the server's clock. A change needs a day; a new entry may leave it empty. | Avoids a refusal from a browser clock that runs ahead of the server, and keeps the order of entries of one day by booking time. |
| F-112 | The switch *Withdrawals \| Additions* sits directly below the four-view switch and above the period choice, as in the approved mockup. | The contract says "below the period"; the mockup shows it above, and the period belongs to the chosen log, so the switch comes first. |
| F-113 | Switching the direction clears the chips and the shown result and keeps period, search and person. `dir=in` is in the address only in the history view; "Show in history" in the editor always opens the withdrawals. The empty state of the history keeps the switch and says "Nothing consumed yet." or "Nothing added yet." | A reason chip means nothing for additions and the other way round; the wine filter of the editor is about consumed bottles. |
| F-114 | The summary in the editor counts bottles per type ("2 bought · 1 gift"), not entries. The section is left out at stock 0 without entries and, like *Add origin*, offers nothing to add at stock 0. Without the `acquisitions` command (an older server) the section is left out; a missing `additions` hides the block in the Review. | Matches the mockup (2 × bought, 1 × gift); nothing can be recorded afterwards without bottles. |
| F-115 | Suggestions for the source field are a `<datalist>` filled from `acquisition_sources` for the chosen type, loaded once per revision; a failure shows no suggestions. The mockup's tappable chips under the field were not taken over. | The grape, region and place fields already work this way; the native list needs no new control for a phone. |
| F-116 | A line under the price says what it does to the reference value: "The price becomes the reference value of the wine, which has none yet." or "The reference value of the wine stays {value}. In the editor you can use the price as reference value." Both appear for bought entries of wines in the catalog. | Mockup 2; the rule of B.8.10 should not come as a surprise. |
| F-117 | The block *Origin for all* in the AI preview is always open, offers type, source and *Order date* (no price, no note), and takes the first `shop` and the first `order_date` of the items; without any, or after a photo, it is empty with today's date and says so. Each item sends its own price (the value of its card) as `price_cents` only for *Bought*. | Mockup 7; the price field of each card already is the price per bottle. |
| F-118 | The toast offers *Origin* only after an addition with + or in the quantity dialog (and after taking bottles over in the add dialog); after *Add a wine* and an import the origin is set in the add dialog or the shared block, so no toast button. A change of that entry keeps *Undo* (the toast follows the new revision); deleting it clears the toast. | The contract names + and the quantity dialog; `create` and `import` already show their own previews. |
| F-119 | *Add origin* in the editor starts with a count of 1 and the date of today. When a purchase gives the wine a reference value (B.8.10), the open editor takes the new value over quietly if only that and the time of change differ, and keeps what was typed. | Without it the next Save would report a conflict for a change the user made on purpose. |
| F-120 | In the Review the block *Additions* is shown also when nothing was consumed. *Spent* uses the stock tile's wording: "approx. €…", "unknown" when no bought bottle has a price, "–" without bought bottles; "n without price" and the average appear only when there is something to say. | Both logs are independent; the wording of the value tile is known to the user. |
| F-121 | The entry line is "{n} × bought · {source} · {price}", "{n} × from {giver}" (without a giver "{n} × gift") and "{n} × other · {how}"; *recorded afterwards* is a badge in the timeline and a line in the editor. | Texts of the contract and the mockup, one function for the history and the editor. |
| F-122 | The origin dialog sends all four fields (`source_type`, `source`, `price_cents`, `note`) on every change, so that a field left empty is cleared, and `at` only for a changed day (F-111); an unchanged form closes without a request. The server's refusal of a price for a gift cannot happen from the panel, which drops the price with the type. | `acquisition_update` clears a missing field; sending all of them is unambiguous. |
| F-123 | The add dialog shows its collapsed section *Origin* only for a quantity of 1 or more; taking the bottles over to an existing wine from its duplicate hint sends the same origin. | A wine without bottles has no first bottles to give an origin. |
| F-124 | The panel's texts for the new server keys assume the placeholders `quantity` (`acquisition_above_stock`), `maximum` (`too_many_acquisitions`) and `position` (`duplicate_acquisition_id`, `acquisition_wine_unknown`, whose texts carry the position themselves like those of the consumption log). The field names `source_type`, `source`, `price_cents`, `count`, `direction` and `origin_note` are named in both languages. | The test of the panel that compares its texts with `translations/en.json` fails when the server uses other placeholders. |
| F-125 | `direction` alone does not count as a filter of the history; for additions the panel sends `source_type` and never `reason`. The stand-in server refuses `reason` with `in` and `source_type` with `out`, as the contract says for the first and as a guard for the second. | The contract names only the first refusal; the stand-in must show a wrong call. |
| F-126 | The delete confirmation in the editor counts the entries of both logs: a wine with only additions is offered *Remove from catalog* and *Delete with history*, like one with withdrawals. The panel has a text for `filter_wrong_direction` (F-99). | Found when merging: with F-102 the server archives such a wine, so *Delete permanently* would have said something else than what happens. |
| F-127 | Origin colours: *Bought* teal, *Gift* magenta, *Other* the ochre of the withdrawal reason *Other*, with lighter steps in the dark theme; they mark the swatches of the history chips and the review tiles and the bars of *Top shops* (bought) and *Gift from* (gift). The chips carry `data-origin`, not `data-type`. | Mockup 5 and 6; found in the check: without colours every bar had the wine-red of *drunk*, and the chip *Other* took the colour of the wine type *other* through `data-type`. |
| F-128 | The archive across both logs is tested for the cases the review named: removing the last acquisition entry (the undo of an addition) takes an archived wine with it, and clearing a consumption entry keeps an archived wine that an acquisition holds. The sort test of a stored acquisition log uses entries with different times; the conflicts of `acquisition_update` and `acquisition_delete` are tested. Each test was seen to fail under the mutation that removes what it guards. | B.10.9 claimed "archive across both logs" as tested; before, a regression would have written a file that `from_dict` refuses. |
| F-129 | The action price gives a schema error (`vol.Invalid`) for `sNaN`, `NaN`, infinity, an exponent that overflows (`1e999999999`) and one that underflows to zero (`1e-999999999`, which would have passed as a free bottle). | The arithmetic of `Decimal` raises after the parse; only the parse was guarded. |
| F-130 | Contract gap closed: an entry that the cap of 10,000 drops at once (its time is older than all kept entries) does not set the reference value. The rule of F-104 applies only to an entry that stays in the log. | A price from an entry the user can never see must not appear as the wine's value. |
| F-131 | The server tests check the user of the entries written by `create`, `import` and `acquisition_add`, and the rounding of `average_price_cents` (half up, F-106); the assert that compared a value with itself is replaced by the user of the call. | Proven gaps of the review; each fails under the mutation that drops the user or floors the average. |
| F-132 | Restore (`parse_export`) and the check of the stored data at load and at migration (`Inventory.from_dict`) run in an executor. The restore still holds the lock, checks the revision first and replaces the stock in one step; a refusal changes nothing. | Measured 0.7 s each with full logs; longer on a Raspberry Pi, and the event loop must not wait. |
| F-133 | While Home Assistant stops, `Store.async_save` only queues the data for the final write. A change in that state is written at once and a failed write is reported like at any other time. | Without it a change counted as saved before it was on disk and a failure of the final write was silent. |
| F-134 | New texts (`_text` and everything built on it: names, notes, places, shops, the user) refuse format characters (Unicode category Cf, for example U+200B, U+202E, the bidi controls, U+FEFF, the soft hyphen) with the key `control_characters`, like control characters (B.3). The zero width joiner and non-joiner (U+200D, U+200C) stay allowed: emoji sequences and some scripts need them. Stored and restored data keep what they have: the check of a stored wine or log entry accepts Cf, so no file becomes unreadable and a round trip is the identity. Control characters stay refused there. A stored text with such characters fails on the next save of that field, with the field named. | Refusing is the rule for control characters; stripping would change what the user typed unseen. Accepting on load means data an earlier release accepted is never refused by this one. |
| F-135 | An error of a stored wine, consumption entry or acquisition entry carries the placeholder `log` (`wine`, `archive`, `consumption`, `acquisition`) besides `position`, so that a client can say "Acquisition entry 3" and not "Wine 3". The English message of the server already does. | The panel prefixed every positioned error with "Wine N:"; the server now gives it the means to name the right list. |
| F-136 | `pyproject.toml` carries the version of the integration (0.9.0) with a comment that it follows `manifest.json`; nothing reads it, and a package version is required by the file format. | It still said 0.1.3. |
| F-140 | Aliases in the name lists must have at least 4 characters after folding and must belong to one item only; an alias that is also a name of another item goes. The generator and the shipped files apply it, and the loader ignores such aliases of a file that was not cleaned. | Review finding 7: "CA" mapped to Canada, "SA" to South Africa, "RH" to Croatia ("Napa Valley, CA" became "Napa Valley AVA, Canada"), and "Alicante" belonged to Merlot and Grenache. |
| F-141 | For photos the answer `is_wine_label: false` is checked before `items`; it needs no items. A text answer still needs them. | Review finding 8: the panel got `ai_answer_unusable` and offered the cloud fallback instead of "not a wine label". |
| F-142 | After the canonical spelling of `grape` and `region` the value is checked against B.3 again; if it fails (for example more than 160 characters), the checked value of the answer stays. | Review finding 27: a Wikidata label could make a suggestion that the editor could not save. |
| F-143 | Canonical spelling renames a part only when it equals a *name* (English or German label) of an item, ignoring case, accents, spaces and hyphens; an alias does not rename ("Primitivo" stays Primitivo, "Rheinriesling" stays). Wikidata decoration is removed from region labels ("Bordeaux wine region" becomes Bordeaux, "AOC", "AVA", "(DOC)", "Weinbau in X") and the old label stays as an alias; the English name of the Pfalz is "Pfalz". Overrides go into `PREFERRED` in `scripts/fetch_wikidata_names.py`. This changes the sentence of B.8.6 part 3 ("a name or alias becomes the name") and F-30 for synonyms. | Review finding 26: "Primitivo" became Zinfandel, "Pfalz" became Palatinate, "Bordeaux" became "Bordeaux wine region". The user's own word beats a synonym. |
| F-144 | A photo gives no `shop` and no `order_date`: the server answers `null` for both and does not list them in `dropped`, whatever the model returns. Texts are unchanged. | Review finding 2 (server side): F-117 said it, nobody enforced it; a label photo with "Weingut Beispiel" and "2019-06-01" backdated an import. |
| F-145 | The marker lines around a pasted text carry a random 16-character code per request (`----- BEGIN INPUT <code> -----`), and the instruction names the code. | Review finding 30: a text could contain `----- END INPUT -----` and continue as instructions. |
| F-146 | A photo answer yields at most one suggestion: the first entry; the others count as `skipped`. | Review finding 28: the instruction asks for one bottle but nothing enforced it. |
| F-147 | A `mime_type` that is not a text is `image_invalid`. | Review finding 29: a list gave `unknown_error` with a traceback. |
| F-148 | A `shop` from the AI is only collapsed at spaces, tabs and line breaks; any other control character (including U+001C to U+001F) makes the shop invalid and it is dropped. | Review finding 23: such characters became a space and the text was accepted. |
| F-149 | After a timeout or another abnormal end of a photo call the in-memory files (and so their descriptor numbers) stay open for 180 seconds and are closed then in the event loop; the media source stops serving them at once, and a normal end still closes at once. Photos stay off the disk. | Review finding 9: the provider's executor thread cannot be stopped; a closed number could be reused by another file that the thread would then read. |
| F-150 | A new fetch applies the cleaning rules (F-140, F-143, F-151) before writing, and `--clean-only` applies them to the shipped files without network access; the files shipped in 0.9.0 were cleaned this way (2026-12-06 data, no new retrieval). Items whose names collide with an earlier item are dropped. | The sandbox must not depend on the query service; the rules must be repeatable and visible in one script. |
| F-151 | Not a producer in `wineries.json`: names made of generic words only ("Weingut", "Kellerei"), street addresses ("Pfarrgasse 3"), "Category:" pages, monument entries and "Winery at ... street". Numbers in names stay ("Corner 103"). | Review finding 26: the producer lookup offered such entries as "known producer". |
| F-152 | `sortEntries` keeps the order of the server for entries with the same time: the server sends newest first, so of two entries with equal `at` the first stays first. This holds for the consumption log and the acquisition log (the only callers are `loadConsumption` and `loadAcquisitions`). | The panel reversed such entries, so *Last paid* took the older price of two entries of the same time. |
| F-153 | The panel never prefills *Origin for all* from a photo: the capture dialog tells the preview whether the result comes from a photo or a text, and for a photo `shop` and `order_date` of the items are ignored even if a server sent them. | B.8.10 and F-117 say that a photo gives none; the panel must not depend on the server for it (a photo of a label would otherwise backdate every addition). |
| F-154 | A text from which no shop and no date could be read gets its own hint under *Origin for all* ("The text names no shop or date. …"); "A photo gives no origin" is only for photos, "Read from the text" only when something was read. | The photo hint was wrong for a text. |
| F-155 | The dates of the origin dialog, of the reason dialog and of both lists in the editor (*Consumed*, *Origin*) are counted in Home Assistant's time zone (F-47), the browser's zone only as a fallback. This replaces the sentence of F-47 that the editor's *Consumed* list keeps the browser's zone. | The date line said another day than the field of the same dialog near midnight when browser and Home Assistant differ. |
| F-156 | After `conflict` the origin dialog and the reason dialog load the entry again from the server (`acquisitions` or `consumption` of its wine), show it and drop the input, with the notice "This entry was changed in the meantime. It has been reloaded and your input was dropped. …"; a delete confirmation goes back to the form. If the entry is gone, the dialog says so; if the reload fails, the old revision stays, so a second save is refused again and nothing is overwritten. Recording an origin for bottles in stock (`acquisition_add`) has no entry to overwrite and keeps its input with the notice of the editor. | With F-122 all four fields are sent on every change; taking only the new revision let a second save bring back values another device had changed, while the notice said "reloaded". |
| F-157 | Narrows F-119: the open editor takes the new reference value over quietly only when the wine had no value before, the new value equals the price of the entry the origin dialog has just saved, and nothing but the value and the time of change differ. Every other change of the value goes the normal way (conflict notice at the next Save). The origin dialog tells the editor the saved price when it closes. | A foreign change of the value could be taken over without a notice. |
| F-158 | The price hint of F-116 is also shown in the quantity dialog (for the wine's value) and in the add dialog (for the value typed into the form), for *Bought* only. | Review finding 22; the rule of B.8.10 should not come as a surprise there either. |
| F-159 | The period choice of the Review offers the years of both logs: `historyYears` asks `history` for the withdrawals and for `direction: "in"`, merges the years and keeps one answer per revision; an older server without additions gives the years of the withdrawals. The chart of all time spans the same years (years without withdrawals are empty bars). | A year with only additions could not be chosen. |
| F-160 | History, Review and Statistics clear their error and load again by themselves when the connection comes back (the history keeps the length of its list; Statistics asks again for a runway that failed). The button *Try again* remains. | Review finding 32. |
| F-161 | The dashboard card loads through a small object (`CardFeed`) that retries like the panel's store: subscribe with `resubscribe: false`, again after `ready` and after a failed subscription or list, with the delays 2, 5, 10 and 30 seconds, until both worked. | After a restart of Home Assistant a wall tablet stayed on "not loaded" or on old numbers. |
| F-162 | The toast of an import follows a change of an acquisition entry: after `acquisition_update` with the import as the last change its Undo moves to the new revision, after `acquisition_delete` the toast goes. The panel does not know which entries the import wrote; for any other entry the Undo was out of date at once (F-108), so the guess costs nothing. | The server moves the undo of an import along (F-108); the toast kept the old revision and Undo failed with `undo_unavailable`. |
| F-163 | The panel has texts for the field `stock_neutral` and the subjects `consumption`, `acquisition` and `origin`, and a test reads `_LABELS` and `_SUBJECTS` from `errors.py` (`inventory.py` until the structure review of 2026-12-08) and demands a text in both languages for each. | A broken backup showed "acquisition: unknown …"; the fixed lists in the test had missed these. |
| F-164 | An error of a restore that carries a `position` is prefixed by what the server's English message names: "Consumption entry N", "Acquisition entry N", "Archived wine N", else "Wine N". | The key of the error is the one of the field, so the panel could not tell a log entry from a wine and wrote "Wine N" for entry N. |
| F-165 | `logic.js` writes the marker of the unplaced wines as the escape `"\u0000none"`, not as a real NUL byte. `.gitattributes` (`* text=auto eol=lf`) needs nothing: git lists the file as text afterwards. | A real NUL byte made git treat the file as binary (no diffs, no LF rule). |
| F-166 | `loadSources` asks again when the revision changed while a request was running, and an answer of an older request is dropped. The tests of the store use a scripted connection next to the stand-in server for the order of entries, the years, the sources, the toast of an import and the card. | Review finding 18: tests that run only against the stand-in cannot fail when the stand-in and the store agree on a wrong behaviour. |
| F-167 | The panel takes the list of a restore error from the server's placeholder `log` (F-135) and reads the English message prefix (F-164) only from an older server without it. | Both fixes of review finding 20 were built in parallel; the placeholder is the explicit contract, the prefix a fallback. |
| F-168 | CI pins `home-assistant/actions/hassfest` and `hacs/action` to commits (master of 2026-11-23, release 22.5.0) and gets a job *version* that runs on tags `v*` and fails when `manifest.json` has another version than the tag. | Review findings 34 and 1: a moving branch can break or change CI without a change in the repository, and AGENTS.md requires equal versions in manifest and tag. |

#### B.8.11 Contract for drinking windows as a calendar and more drinking sensors (E-17, fixed 2026-12-08)

Decided by the client on 2026-12-08 (E-17, with the recommendations K-1 to K-9 of
`docs/calendar-sensors-concept.md`): V-18 and V-19 of `docs/feature-ideas.md` together as
0.10.0, stages C1 to C4. Nothing is stored: `Store` minor version 6 and export format 6
stay, restore reads formats 1 to 6 as before. Panel and dashboard card do not change.

**Calendar** `calendar.wine_inventory_drinking_windows` (*Drinking windows*, *Trinkfenster*;
unique ID `wine_inventory_drinking_windows`, translation key, the existing device):

- Read-only: no create, update or delete; computed on demand from the stock.
- **Events** are the changes of the drinking status (B.5.3) of the wines, as all-day events
  on 1 January of the year in question (`start` that day, `end` the next day, exclusive):
  `ready` in `drink_from`, `due_soon` in `drink_until` − 1, `past_window` in
  `drink_until` + 1. An event exists only where `drinking_status()` of that year differs
  from the year before, so a window of one or two years has no `ready` event.
- **Grouped:** one event per kind and year, listing the wines; `uid` is `<kind>-<year>`
  (for example `due_soon-2027`). Two kinds on one day are two events, most urgent first
  (`past_window`, `due_soon`, `ready`).
- **Which wines:** wines in the catalog with at least one unreserved bottle
  (`quantity` − `reserved` ≥ 1, B.8.9). Wines with stock 0, archived wines and fully reserved
  wines make no events; a wine without a window makes none. Past years list the wines in
  stock now.
- **Text:** summary with counts only, for example "Drink soon: 3 wines (7 bottles)" /
  "Bald trinken: 3 Weine (7 Flaschen)". Description: one line per wine "Name Vintage –
  Producer (2×)" in priority order (`priority_sort_key`), a `ready` line with "until
  {drink_until}", at most 20 lines, then "… and n more wines". Names are cut and flattened
  to one line. German when `hass.config.language` starts with `de`, else English.
- **Privacy:** only name, producer, vintage, window years and the number of unreserved
  bottles. Never values, prices, origin, notes, storage place, rating, reservation note or
  persons; the event's `location` stays empty.
- **State:** `event` is the running event (on its day) or the next one, else `None`; the
  entity writes its state on every change of the data and daily at 00:00:01 like the
  sensors. The calendar trigger of Home Assistant reads calendars up to 15 minutes late;
  the README says so.

**Sensors** (like the existing ones: state class measurement, no unit, refreshed on every
change and daily at 00:00:01; state = unreserved bottles with the status):

| Entity | Name (en / de) | Attributes |
|:--|:--|:--|
| `sensor.wine_inventory_ready` | Ready to drink / Trinkreif | `wines` |
| `sensor.wine_inventory_due_soon` | Drink soon / Bald trinken | `wines`, `most_urgent` |
| `sensor.wine_inventory_past_window` | Past window / Fenster überschritten | `wines`, `most_urgent` |

- `wines` is the number of wines counted. `due_soon` + `past_window` always equals
  `sensor.wine_inventory_priority` (K-3).
- `most_urgent`: at most five entries in priority order, each `{name, producer, vintage,
  bottles, drink_until, wine_id}` (name and producer cut at 60 characters); no value,
  price, note, place or reservation note. It is in `_unrecorded_attributes` and never
  reaches the recorder. This is the one exception to "No attributes with lists" (B.8).
- No "peak" sensor: the data know only a range of years (K-2). The existing sensors
  `bottles`, `priority` and `consumed_this_year` do not change.
- The counts come from one function `drinking_overview(wines, year)` next to `summarize()`;
  `summarize()`, `list`, the action `wine_inventory.list` and the card are not extended.

**Blueprint** `blueprints/automation/wine_inventory/drinking_window_calendar.yaml`
(*Drinking window reminder (calendar)*): calendar trigger on the event start with an offset
(default `+18:00:00`), the kinds as input (default `due_soon` and `past_window`), mode
`queued`, message = summary and description of the event. The monthly blueprint of V-04
stays unchanged.

**README:** the calendar and the sensors, an example card using `most_urgent`, the
calendar card, the 15-minute delay of the trigger, the new blueprint and when to choose
which.

#### B.8.12 Contract for tags and opened bottles (E-18, fixed 2026-12-08)

Decided by the client on 2026-12-08 (E-18, with the recommendations K-1 to K-13 of
`docs/tags-opened-concept.md`, the name *Tags* in both languages and the keeping table
below): V-20 *Tags* and V-22 *Opened bottle* with the time it has been open, together as
0.11.0, stages D1, T1/T2, O1/O2, O3. Mockup: `docs/mockups/tags-opened.html`, approved by the client on 2026-12-08. Where this
contract is silent, sections 4.1 to 4.9 of the concept apply.

**Data (`Store` minor version 7, export format 7):**

- **Wine field `tags`** in `wines` and `archive`, after `location`: a list of 0–8 texts,
  each 1–24 characters, one line, no control or format characters (F-134), no comma.
  Trimmed, inner whitespace collapsed, case kept; two tags that compare equal (B.5.2) are
  one, the first spelling wins; stored sorted by the comparison key. Not part of the
  duplicate key; copied by *Add as new vintage*; never sent to or set by the AI.
- **New top-level key `opened`**, ordered by `opened_at`, oldest first, at most 50 records
  (more is refused with `too_many_opened`, nothing is dropped):
  `{"id", "wine_id", "opened_at", "preservation", "note", "user_id"}`; `wine_id` is a wine
  of the catalog (never the archive); `opened_at` UTC, not later than now, not before 1900
  (F-42); `preservation` `standard` (resealed and chilled) or `gas` (Coravin or inert gas);
  `note` `null` or 1–160 characters, one line.
- Migration 1.6 → 1.7 adds `tags: []` to every wine and archived wine and an empty
  `opened`. Export format 7 adds both; restore reads formats 1 to 7, older formats get empty
  values, and a `tags` or `opened` key in an older format is refused (F-74). Going back to
  0.10.x after the migration is not supported. Since E-20 (0.13.0) format 7 is the oldest version
  read: storage and restore of formats 1 to 6 are refused.
- New error keys as listed in 4.3 of the concept; positioned errors carry `log` = `opened`.

**Opened bottle – model:** an independent, short-lived record, not a state of the stock.

- *Open a bottle* (*Flasche öffnen*) takes one bottle out of the stock as an ordinary
  withdrawal `drunk` (the code of −1, with reservation, undo, consumption entry and user)
  and writes the record in the same revision. A switch *Take one bottle out of the stock*
  (on by default, off and disabled at stock 0) records only. The toast after − offers
  *Mark as open* (*Als geöffnet merken*), which records only.
- *Finished* (*Ausgetrunken*) deletes the record and books nothing; no confirmation.
- Several records per wine are allowed. Undo of the opening removes the record and puts
  the bottle back; editing the record moves the undo along, finishing ends it.
- Deleting a wine removes its records; the delete confirmation says so. Records never
  make a wine archived.

**Keeping time** (server table `OPEN_KEEPING_DAYS`; every record in `list` carries
`keeps_min_days` and `keeps_max_days`):

| `wine_type` | `standard` | `gas` |
|:--|:--|:--|
| `sparkling` | 1–3 days | up to 28 |
| `white`, `rose`, `red`, `orange`, `other`, `unknown` | 3–5 days | up to 28 |
| `dessert` | 5–7 days | up to 28 |
| `fortified` | 7–28 days | up to 28 |

- Days are whole local calendar days in Home Assistant's time zone (F-155):
  "opened today", "open for 1 day", "open for n days" (*heute geöffnet*, *seit 1 Tag
  geöffnet*, *seit n Tagen geöffnet*).
- State: `fresh` below `keeps_max_days` (neutral), `last_day` on it ("drink today",
  *heute austrinken*, warning colour), `past` beyond it ("past its usual time", *über die
  übliche Zeit*, error colour); always with the word, never colour alone (B.6). The hint
  says the rule of thumb for type and preservation and "Taste before serving."
- The panel counts the days itself and redraws at local midnight and when the tab comes
  back; the server computes the same state for the sensors.

**Panel:**

- **Tags:** field in the editor and in the add dialog under *More details*, committed by
  Enter or comma, suggestions of the tags in use; section *Tags* in the filter sheet (only
  when a tag exists); several chosen tags narrow (all of them); chosen tags as removable
  chips under the search field; the search matches tags; rows unchanged, tags in the
  tooltip and the screen-reader text; *Manage tags* (*Tags verwalten*) in ⋮ renames
  (merging into an existing tag) or deletes a tag everywhere, catalog and archive.
- **Opened bottles:** a label in the row's status line ("Open for 2 days", with several
  "2 open · oldest 4 days"), a tap opens the open dialog; a scope chip *Open* (*Geöffnet*)
  only while a record exists, longest open first, with *Finished* in the row; "{n} open"
  under the *Bottles* tile; an editor section *Open bottles* (*Geöffnete Flaschen*) after
  *Reserved*; the open dialog with date, *Resealed* / *With gas (Coravin)*, note and the
  switch. History, review, statistics and the card are unchanged.

**WebSocket and actions:** `list` carries `tags` and `open_bottles` per wine and
`open_bottles`, `open_overdue` in the summary; `create` and `save` take `tags`; `import`
refuses `tags`; new commands `tag_rename`, `tag_delete` (revision checked), `open`
(relative, no revision), `opened_update`, `opened_finish` (revision checked), payloads and
results as in 4.7 of the concept. The action `wine_inventory.list` gets the filters `tags`
(all must match) and `open`; new actions `wine_inventory.open` (wine as for `adjust`,
optional `withdraw`, `preservation`, `note`) and `wine_inventory.finish` (ends the oldest
record of the wine, `no_open_bottle` without one).

**Sensors and blueprint** (built last, dropped first if time is short):
`sensor.wine_inventory_open_bottles` (records; attribute `bottles`, at most 10 entries
`{wine, days, state}`, not recorded; since 0.12.1 the most urgent ones: state `past`, then
`last_day`, then `fresh`, each longest open first) and `sensor.wine_inventory_open_overdue` (records in
state `past`); blueprint `open_bottle_reminder.yaml` with a daily time, phone, language
and "notify on the last day too".

**Deviations from earlier rules (decided with E-18):**

- **R-02 and the non-goal "single bottles" (B.1):** an open bottle is the one exception,
  a short-lived record of a bottle that has left the stock or is in use; it carries no
  identity of the cellar's bottles.
- **B.5.1:** a wine with an open record stays in the active list at stock 0.
- **B.6:** a fifth scope chip *Open*, shown only while a record exists; the tag filter
  joins the filter sheet.
- **B.5.5:** opening a bottle can be undone like a withdrawal.
- **B.8:** `bottles` of the open-bottles sensor is a second list attribute, never
  recorded, like `most_urgent` (B.8.11).

#### B.8.13 Contract for the cellar climate and diagnostics (E-19, fixed 2026-12-08)

Decided by the client on 2026-12-08 (E-19, with the recommendations K-1 to K-13 of
`docs/climate-diagnostics-concept.md` and two changes: the climate warning can be switched
on and off, and the chart offers *24 hours* and *7 days* from the start): V-23 *Cellar
climate* and V-24 *Diagnostics* together as 0.12.0, diagnostics first (D1), then the
climate (C1 to C3). Nothing is stored: `Store` minor version and export format stay as
0.11.0 left them. Where this contract is silent, section 4 of the concept applies.

**Scope of the climate (lifts the non-goal "storage climate" of B.1 in part):** the
integration reads existing sensors, shows them and warns. Still non-goals: controlling
climate devices, storing own measurements, a climate per wine, per bottle or per storage
place, drinking windows derived from the climate.

**Configuration:** the options flow becomes a menu *AI capture* / *Cellar climate*
(*Kellerklima*); each step merges into the options instead of replacing them.

| Option | Default | Rule |
|:--|:--|:--|
| `climate_temperature_entity` | none | sensor with device class temperature; the climate is off while empty |
| `climate_humidity_entity` | none | optional, sensor with device class humidity; only with a temperature sensor (clearing the temperature sensor drops it too) |
| `climate_temperature_min`, `_max` | 10 / 15 °C | stored in °C, entered and shown in Home Assistant's unit; min < max; 0–30 °C |
| `climate_humidity_min`, `_max` | 50 / 80 % | 0–100, min < max |
| `climate_delay_minutes` | 30 | 0–240 |
| `climate_enabled_at` | set by the flow | not in the form: when the climate was last switched on (UTC); a stored problem state from before it is not restored (0.12.3) |

One sensor per kind; several probes go through a `min_max` helper. Switching the climate
from not configured to configured or back reloads the entry, which discards the undo
entries once; the options text says so. This is the one exception to F-20. All other
changes apply live.

**Rule** (pure class in `climate.py`): values come from state changes of the chosen
entities (no polling), converted to °C by their unit; readings outside −30…60 °C or
0…100 % and other units count as no data. A value outside the range must stay outside for
the delay before the problem starts; it ends only when the value is back inside by 0.5 K
or 2 percentage points. An unavailable or unknown sensor counts as a problem with reason
`no_data` after 60 minutes. No warning for the daily swing.

**Entities** (only while the climate is configured; on the existing device):

- `binary_sensor.wine_inventory_climate_problem` (*Climate out of range* / *Klima außerhalb
  des Bereichs*), device class `problem`, state restored after a restart. Attributes
  `reason` (`temperature_high`, `temperature_low`, `humidity_high`, `humidity_low`,
  `no_data`), `since`, `temperature`, `humidity` (last valid values in °C and %), and
  `warning` (whether the warning is on). It is on only while the warning is on.
- `switch.wine_inventory_climate_warning` (*Climate warning* / *Klimawarnung*), on by
  default, state restored. Off: the problem entity stays off (so no automation and no
  blueprint fires) and the Stock banner is hidden; the values, ranges and the chart stay
  visible, with "Warning off" (*Warnung aus*) in the climate block. Turning it on while a
  value is outside starts the delay anew. The switch can be used from dashboards and
  automations (for example while the cellar is aired); the panel's climate block has the
  same switch for every user allowed to book.
- No mirror sensors of the chosen entities.

**Panel and card:** a new command `wine_inventory/climate` (permission as `list`) returns
whether the climate is configured, the entity IDs, the ranges in the user's unit, the delay
and the IDs of the two entities; live values come from `hass.states`.

- **Statistics view**, block *Cellar climate* at the top, only when configured: tiles for
  temperature and humidity now with range and state (*In range*, *Too warm*, *Too cold*,
  *Too humid*, *Too dry*, *No data*; always with the word), the minimum and maximum of the
  chosen period, a small SVG chart with the target band, a switch *24 hours* / *7 days*
  (*24 Stunden* / *7 Tage*; default 24 hours, remembered per device), "Out of range since
  {time}" while the problem is on, and the warning switch.
- The history comes from Home Assistant's history WebSocket command (exact command checked
  against the HA frontend in the dev instance), with `minimal_response` and no attributes;
  7 days are reduced in the panel to the minimum and maximum per hour before drawing. When
  the recorder keeps fewer days, the chart shows what exists and says from when; without
  history the block shows the current values and "No history available".
- **Stock view:** a thin banner above the list only while the problem is on ("Cellar
  climate: too warm since 14:20"); a tap opens the Statistics view.
- **Card:** an optional line "Cellar 12.8 °C · 64 %" (`show_climate`, default `true`,
  shown only when configured), in the attention colour while the problem is on.

**Warning paths:** the problem entity is the base; a blueprint `climate_alert.yaml`
(trigger `from: off` `to: on`, inputs entity, phone, notify on recovery, repeat every N
hours while still on, language) is the ready-made notification and can be enabled and
disabled like every automation. A repair issue `climate_entity_missing` only when a chosen
entity no longer exists; never for a cellar that is too warm.

**Diagnostics** (`diagnostics.py`, `async_get_config_entry_diagnostics`): an allowlist of
versions, the store minor version expected and found, the export format, counts and limits,
the stored size, which options are set (yes/no), per AI entity configured, platform, state
and photo support, the climate configuration as numbers and states without entity IDs,
active issue IDs, the integration's entity registry entries, the last 10 error codes
without message text, and load and save timings. Entity IDs are redacted; names, producers,
regions, grapes, notes, places, sources, values, prices, ratings, user IDs, entry IDs and
times, AI texts and photos are never read. A new field is private until it is added to the
allowlist; a test with sentinel values proves nothing private appears. README section
*Reporting a problem* and an issue template `.github/ISSUE_TEMPLATE/bug_report.yml` with a
checkbox for the diagnostics file.

**Settled while building (2026-12-08):** `since` is the time the value first left the range
(for `no_data` the start of the gap), not the end of the delay, and it is not recorded in
the history. The repair issue `climate_entity_missing` names no sensor, because placeholders
are not translated. The temperature fields of the options accept −30 to 60 °C in the
selector; the 0–30 °C rule is checked by the flow (`climate_value_out_of_bounds`). The panel
switches the warning through the command `wine_inventory/climate_warning` (`on`, booking
permission). Turning the warning off writes the problem entity's `off` state together with
`warning: false`, so the blueprint sends no "back in range" for it. Diagnostics find the two
climate entities by unique ID, so renamed entity IDs are followed; the error ring buffer
holds codes and a total only.

**Changed in 0.12.1 after the review of 2026-12-08:** changing one sensor in the options keeps
the state of the other (a continuing problem keeps its start and does not turn off). The
problem entity carries `active`, every active reason with its own `since` (not recorded), so a
restart restores all of them. A reading without data drops a value that is still waiting for
the delay; the delay starts again when data returns, while an active problem stays. A range
must be at least 1 K or 4 points wide (`climate_range_too_narrow`), and the rule caps the
hysteresis at half the range for narrower ranges stored by 0.12.0. The diagnostics also
record error codes of commands outside the change lock (for example AI errors and
`forbidden`), each error once. The climate alert repeats from a time pattern and the
automation's last run, so a repetition survives a restart.

**Changed in 0.12.2 after the structure review of 2026-12-08:** a command that fails with
an unexpected exception still answers `unknown_error`, and the diagnostics record its type.
When the switch of the climate warning cannot be turned, the command
`wine_inventory/climate_warning` answers `climate_warning_failed` instead of `unknown_error`.

**Changed in 0.12.3 after the review of 2026-12-08 (function and reliability):**

- A renamed source sensor is followed: the entity registry's rename writes the new entity ID
  into the options, the problem entity resubscribes live and keeps a running problem; no
  repair issue appears.
- Switching the climate off and on again starts without the old problem: the options flow
  stores `climate_enabled_at`, and the problem entity does not restore a state from before
  it. A restart still restores.
- The start callback of the problem entity is released with the entity.
- Banner, card and the climate alert show the start of the current reason (its item in
  `active`), not of the whole problem.
- The climate alert also reports a problem that is present at startup and began after its
  last notification. A problem that ends during a restart sends no "back in range"; the
  blueprint's description says so.
- The panel and the card load the list again when the local year changes while the page
  stays open.
- The editor rebases on an opened-bottle change only after a successful open or finish, and
  a reservation change counts as stock-driven only when it equals the server's clamp; any
  other reservation change is a conflict.
- *Reason* and *Origin* from the booking toast save against the booking's revision, so a
  change in between gives `conflict`.
- The Undo of an import follows an edit only of the import's own entries (`acquisition_ids`)
  and ends for any other entry.

**Changed in 0.12.5 after the review of 2026-12-09 (maintainability, security, reliability):**

- F-134 holds for every stored text: a reservation note, a log note or source, or a tag that
  is sent back unchanged follows the loading rules. A format character stored before F-134
  no longer blocks saving another field, editing a log entry, renaming another tag or the
  undo of a booking. A changed value is checked as new input.
- The CSV guard also prefixes a cell that starts with a tab or a carriage return.
- The action `open` records no undo, as `adjust` (F-04); the person is still recorded.
- The card resets its back-off after a successful load, and subscribes again when the
  connection drops while a subscription is under way.
- The archive has the limit the logs give it (F-44): at most 30,000 wines, the sum of both
  log limits. A backup or a stored file over it is `archive_too_large` (`maximum`); before,
  it was reported with the message for too many wines. A write cannot pass it, as every
  archived wine needs an entry.
- Storage migration and restore share one upgrade chain (`upgrade.py`): storage minor version
  n and export format n are the same step. A stored file of an older minor version that
  carries a field of a later one is refused like such a backup, instead of the field being
  overwritten; no release wrote such a file.
- Inside, behaviour-neutral: domain names are imported from their own modules; one wine
  resolver (`identity.py`) serves the actions and the AI capture; commands get their declared
  keys as one payload; the sensors share one computation per revision and day; the shared
  contract cases also cover export, restore, CSV and settings.

#### B.8.14 Contract for the suggestion, serving hints, scan to take and stocktake (E-21, fixed 2026-12-09)

Decided by the client on 2026-12-09 (E-21, with the recommendations K-1 to K-13 of
`docs/shelf-concept.md`): V-27 *What shall we open?* and V-30 *Serving hints* as 0.14.0,
V-26 *Scan to take* as 0.15.0, V-29 *Stocktake* as 0.16.0. Where this contract is silent,
sections 3 to 6 of the concept apply. All new texts in English and German.

**What shall we open? (V-27, 0.14.0):**

- **Candidates:** wines with at least one bottle that is not reserved (`quantity` −
  `reserved` ≥ 1), status `past_window`, `due_soon`, `ready` or `unknown`, and no open-bottle
  record (B.8.12). `too_early` is never suggested.
- **Order**, each step breaking the ties of the one before:
  1. status: `past_window`, `due_soon`, `ready`, `unknown`;
  2. *recent* last within its status: a bottle of the wine taken with reason `drunk` in the
     last 30 days, or a bottle of a wine with the same `wine_type` and the same grape
     (compared as in B.5.2, both not empty) taken with reason `drunk` in the last 7 days;
     days counted in Home Assistant's time zone, archived wines included in the log;
  3. earliest `drink_until`, no window last;
  4. more free bottles first;
  5. name as in the priority order (B.5.3), then the wine ID.
- **Variety:** the result is taken from this order, skipping a wine with the same `wine_type`
  and grape as one already chosen while other candidates are left; when none is left, the
  skipped ones fill up in their order. A wine without a grape is skipped only as a variant of a wine already chosen (see the ruling below).
- **Reasons** per suggestion, as codes with numbers: `past_window` (`drink_until`),
  `due_soon` (`drink_until`), `ready` (`drink_from`), `no_window`, `last_drunk` (days since
  the last `drunk` withdrawal of the wine) or `never_drunk`, `bottles` (free bottles, only from
  3). The panel words them ("Past its window since 2024", "Window ends 2026", "Ready since
  2021", "No drinking window", "Last opened 5 months ago", "Not opened yet", "6 bottles
  left").
- **WebSocket `suggest`** (read permission, as `list`): `count` 1–5 (default 3); optional
  `wine_type` (one of B.3), `tags` (list, all must match, compared as tags), `location`
  (compared as in B.8.5; empty text means without a place), `exclude` (0–50 wine IDs, unknown
  IDs ignored). Result `{as_of_year, open, suggestions}`: `open` are the open-bottle records
  in state `fresh` or `last_day` as in `list`, longest open first; each suggestion
  `{wine_id, status, drink_from, drink_until, free_bottles, last_drunk_at, reasons}`. Errors:
  `invalid_input` with the existing field keys; an empty list is a valid answer.
- **Action `wine_inventory.suggest`** with the same fields and `SupportsResponse.ONLY`; every
  suggestion also carries `name`, `producer`, `vintage`, `vintage_kind`, `wine_type` and
  `location`, and `open` carries the wine's name. Read-only users may call it.
- The rules live in a pure module `suggest.py` without Home Assistant imports. No AI.
- **Panel:** a button *What shall we open?* (*Was machen wir auf?*) next to *What goes with
  …?* below the summary, shown while a bottle is in stock, with or without an AI entity. A
  sheet with the open bottles first ("Still open: {wine}, {days}"), then the suggestions
  with vintage, producer, place, bottles, status, serving hint and at most two reasons;
  chips for the wine types in stock and the tags in use (one type, any number of tags);
  *Show others* sends the shown IDs as `exclude`; with no more candidates "That is all that
  is ready." A tap on a suggestion opens the wine sheet of V-26 (*Take one*, *Open*,
  *Details*); until 0.15.0 the editor. The card is unchanged.
- **Settled while building (0.14.0):** "in the last 30 days" and "in the last 7 days" include
  the day 30 and 7 days back (local calendar days, as the open-bottle days). A reason is an
  object `{code, ...}` with its number under `drink_until`, `drink_from`, `days` (for
  `last_drunk`) or `count` (for `bottles`); it lists the status reason, then `last_drunk` or
  `never_drunk`, then `bottles`. An item of `open` is `{wine_id, id, opened_at, preservation,
  note, keeps_min_days, keeps_max_days}`, the action adds `name`. The filters leave `open`
  unchanged. A request with more than 50 `exclude` IDs answers `invalid_input` with the key
  `too_many_wines` (`maximum` 50), and a bad `exclude` names the field `wine_id`, so the panel
  needs no new text. The variety rule also treats the variants of one wine (the same name and
  producer, compared as in B.5.2, for example the same wine in two places) as one kind, with
  or without a grape: the first live test suggested the same Barolo twice. The button sits
  alone, full width, below the summary tiles: *What goes with …?* moved into the AI menu with
  the visual design of 0.4.0 (B.6), so "next to" it is not possible.

**Serving hints (V-30, 0.14.0):**

- A pure panel module `frontend/src/serving.js`; nothing is stored, sent to the server or
  to the AI, and `list` is unchanged. Shown in the editor's drinking section, in the open
  dialog, in the suggestion sheet and in the wine sheet of V-26, marked as a rule of thumb.
  Temperatures in °C, or in °F (rounded to whole degrees) when Home Assistant's unit system
  uses °F.
- **Style:** the first matching row. Grapes match when the grape field, compared as in B.5.2
  without accents, contains the grape name as a whole word or phrase; the name field is used
  for the fortified keywords. **Age** = local year − `vintage`, only for `vintage_kind`
  `known`.

| Style | Rule | Temperature | Glass |
|:--|:--|:--|:--|
| `sparkling_aged` | `sparkling`, age ≥ 8 | 8–10 °C | Tulip or white wine glass |
| `sparkling` | `sparkling` | 6–8 °C | Tulip or white wine glass |
| `fino` | `fortified`, name contains "fino" or "manzanilla" | 7–9 °C | Small sherry glass |
| `tawny` | `fortified`, name contains "tawny" | 13–16 °C | Small port glass |
| `fortified` | `fortified` | 15–18 °C | Small port glass |
| `dessert` | `dessert` | 8–11 °C | Small dessert wine glass |
| `rose` | `rose` | 8–10 °C | White wine glass |
| `orange` | `orange` | 12–14 °C | Large white wine glass |
| `white_full` | `white`, a full grape or age ≥ 8 | 10–13 °C | Large white wine glass |
| `white_light` | `white`, a light grape | 7–10 °C | White wine glass |
| `white` | `white` | 8–11 °C | White wine glass |
| `red_light` | `red`, a light grape | 14–16 °C | Burgundy glass |
| `red_full` | `red`, a full grape | 16–18 °C | Bordeaux glass |
| `red` | `red` | 15–17 °C | Red wine glass |
| – | `other`, `unknown` | no hint | – |

- Grape lists (`serving.js`, extended only by a release): light white *Riesling, Sauvignon
  Blanc, Silvaner, Sylvaner, Müller-Thurgau, Rivaner, Grüner Veltliner, Albariño, Muscadet,
  Melon de Bourgogne, Pinot Grigio, Vermentino, Picpoul, Kerner, Scheurebe, Bacchus*; full white
  *Chardonnay, Viognier, Weißburgunder, Pinot Blanc, Grauburgunder, Pinot Gris, Sémillon,
  Marsanne, Roussanne, Chenin Blanc, Gewürztraminer*; light red *Pinot Noir, Spätburgunder,
  Frühburgunder, Gamay, Trollinger, Vernatsch, Schiava, St. Laurent, Zweigelt, Cinsault*; full
  red *Cabernet Sauvignon, Syrah, Shiraz, Nebbiolo, Malbec, Tempranillo, Aglianico, Tannat,
  Mourvèdre, Monastrell, Primitivo, Zinfandel, Petite Sirah, Sagrantino, Touriga Nacional*. A
  blend matching both a light and a full grape counts as full.
- **Decanting**, the first matching row: `red_full` younger than 8 years "Decant about 1 hour
  before"; `red_full`, `red` or `red_light` 15 years or older, or `fortified` with "vintage"
  in the name, "Decant shortly before serving and leave the sediment"; `red_full` or `red`
  8–14 years "Open about 30 minutes before"; otherwise none.
- Numbers checked against published guidance (`docs/shelf-concept.md` section 10). Changing a
  number is a release change with its test.

**Scan to take (V-26, 0.15.0):**

- **`analyze` with `images`:** the one item additionally carries `candidates`, 0–5
  `{wine_id, kind, same_vintage}` from the catalog (never the archive). Kinds, best first:
  `exact` (duplicate key), `similar` (the same words in name and producer as in B.8.3, any
  vintage, any bottle size), `partial` (all words of the recognized name in name and producer
  of the wine, as the actions' partial mode). A wine appears once, with its best kind.
  Within a kind: `same_vintage` first (`true` when both vintages are known and equal, or both
  are non-vintage), then stock > 0, then the catalog order. `match_wine_id` and `match_kind`
  are unchanged; the capture (*Photo*) ignores `candidates`. For `text`, items carry no
  `candidates`.
- **Panel:** a camera button in the search field (*Scan a bottle*, *Flasche scannen*) and an
  entry in the AI menu, both only while the primary AI entity reads photos
  (`settings.photo.primary`) and the user may book. One photo of the front label through
  the photo pipeline of F-16 (no second photo, no rotation step). While waiting: "Looking for
  this wine …" with *Cancel* (the answer is then ignored). Errors and the fallback as for
  *Photo* (E-03, F-19).
- **Wine sheet:** with one candidate in stock, that wine: name, vintage, producer, place,
  bottles, status, open bottles, serving hint, buttons *Take one* (`adjust` −1, reason
  `drunk`, the usual toast with *Undo*, *Reason* and *Mark as open*), *Open* (the open
  dialog), *Details* (the editor). With several candidates, or one at zero stock among
  others, a list of them (vintage, place, bottles, "other vintage" when `same_vintage` is
  false); a tap shows the wine sheet. With no candidate in stock: "Not in your stock." with
  *Add* (the import preview with the recognized item, as *Photo*) and *Search* (closes the
  sheet and fills the search field with the recognized name). Nothing is booked without a
  tap.
- **Settled while building (0.15.0):** `partial` compares the words of the recognized *name*
  only (not its producer) with the words of name and producer of the wine, after the same
  word reduction as `similar_words` (no generic producer words); a name without words has no
  `partial`. `same_vintage` compares `vintage_kind`: `true` for two `known` equal vintages or
  two `non_vintage`; an `unknown` kind on either side is `false`, also when the duplicate key
  matches (so an `exact` candidate can have `same_vintage: false`). The ranking is
  `identity.rank_candidates`; the list is built on the server's catalog only, `match_wine_id`
  and `match_kind` come from `match_wine` unchanged.

**Stocktake (V-29, 0.16.0):**

- **Data (`Store` minor version 8, export format 8):** wine field `counted_at`, `null` or UTC
  time not later than now, after `updated_at` in `STORED_FIELDS`, in `wines` and `archive`;
  set only by `count`; `create`, `import` and *Add as new vintage* start with `null`; `save`,
  `import` and `enrich` refuse it. Upgrade step 7 → 8 (`upgrade.py`) adds `counted_at: null`
  to every wine and archived wine, for storage and restore alike; a format 7 document with
  `counted_at` is refused (F-74). Restore reads 7 and 8 (panel `RESTORE_FORMATS` `[7, 8]`),
  export writes 8. 0.13.x to 0.15.x refuse minor version 8 with the repair issue and leave the
  file untouched; going back is not supported and the release notes say so.
- **WebSocket `count`** (write permission): `wine_id`, `quantity` (0–1,000), `expected`
  (0–1,000). When the stock is not `expected`: `conflict` with key `count_changed` and
  placeholder `quantity` (the stock now), nothing changes. Otherwise one change under the
  lock: the quantity is set, `counted_at` is now, `updated_at` follows only when the quantity
  changed, a reservation above the new stock is clamped (B.8.9). No log entry (B.8.7,
  B.8.10). Result `{revision, wine_id, quantity, counted_at, undo: true}`. The undo restores
  quantity, reservation and the earlier `counted_at` under the rules of B.5.5. Deviation from
  B.4: `expected` replaces the revision check, so a booking of another wine does not stop the
  count.
- `list` carries `counted_at`; the diagnostics add `wines_counted` (count, no times).
- **Panel:** ⋮ → *Stocktake* (*Inventur*) for users who may book. Place list: every place in
  use, *Without place* and *All places*, each with its wines in stock and "counted {age} ago"
  (the oldest `counted_at` of its wines in stock) or "not fully counted"; places not counted
  for more than 180 days, or not fully counted, are marked. Count list: the place's wines in
  stock by name (switch *Show empty ones too*), each with the expected bottles, a stepper
  preset to them and ✓; ✓ sends `count` at once and marks the row ("6 ✓", "6 → 5 ✓"); on
  `count_changed` the row shows the new stock and waits. *Add a wine* opens the add dialog
  with the place filled in; *Details* opens the editor. *Finish* shows "{n} of {m} counted ·
  {k} corrected (−{a}, +{b} bottles)". No notification, no sensor.
- **Settled while building (0.16.0):** `counted_at` is checked when stored data or a restore
  is loaded as the other server times are: `null` or ISO 8601 with a zero UTC offset. "Not
  later than now" holds because only `count` sets it, from the clock of the server; the load
  does not compare it with the clock, so a clock set back never makes a stored file
  unreadable. `count` checks `quantity` and `expected` as `quantity` elsewhere (0–1,000; the
  error names the field `quantity` or `expected`), the stock is looked up after both values
  were checked, so a bad value is `invalid_input` and an unknown wine `not_found` before
  `count_changed` can occur. A malformed `counted_at` in stored data names the field
  `counted_at`; both new labels have panel texts (F-163). A count that
  changes nothing leaves `updated_at` as it is, and its undo still sets `updated_at` as
  every undo does. The undo book keeps one entry per user as before, so a count replaces the
  entry of an earlier booking of the same user.

**Deviations from earlier rules (decided with E-21):**

- **B.4:** `count` checks the expected quantity instead of the revision.
- **B.3:** new field `counted_at`; format 8 is the first upgrade step after E-20.
- **B.6:** a camera button in the search field, *What shall we open?* below the summary,
  *Stocktake* in ⋮.
- **B.8.3:** `analyze` with photos returns `candidates`.
- **E-07** ("no local rule engine") concerns drinking windows; the suggestion rules and the
  serving table are local rules that store nothing and set no field.

### B.9 Package, development and quality

**Repository layout:**

```text
custom_components/wine_inventory/
  __init__.py        setup, unload, panel, card
  manifest.json      domain, name, version, documentation, issue_tracker,
                     codeowners, config_flow, iot_class: calculated
  config_flow.py     setup, options (AI Task entities, cellar climate)
  runtime.py         WineInventory: the loaded stock, the change lock, save
  services.py        the actions adjust, open, finish, list
  services.yaml
  storage.py         Store, migration
  websocket_api.py
  sensor.py, binary_sensor.py, switch.py, calendar.py
  diagnostics.py
  ai.py, advice.py   AI Task calls, entity choice, error mapping
  attachments.py, media_source.py
  # domain, without HA imports (checked by tests/test_domain_boundary.py):
  inventory.py       the aggregate Inventory
  model.py           limits, enums, field lists, keeping days
  errors.py          InventoryError, _LABELS, _SUBJECTS
  validation.py      single values, stored records, the logs
  identity.py        name folding, duplicate key, the wine resolver
  upgrade.py         one upgrade chain for storage versions and export formats
  drinking.py        drinking windows, opened bottles
  suggest.py         what shall we open: candidates, order, variety, reasons
  history.py         history, statistics, CSV
  backup.py          export and restore parsing
  undo.py            undo of the last booking per user
  climate.py         the climate rule
  knowledge.py       wine knowledge for "Complete with AI"
  capture.py         AI capture: input, prompt, structure, answer rules
  advice_rules.py    AI advice: prompts, context blocks, answer rules
  translations/      de, en
  brand/             icon, logo and dark_ variants, 1x and @2x (since HA 2026.3; sources in docs/brand/)
  frontend/          built bundle (in the repository)
frontend/            Lit sources, lockfile, build with Vite or Rollup
hacs.json            {"name": "Wine Inventory", "homeassistant": "2026.10.0"}
compose.yaml         separate HA development instance
.devcontainer/       Python 3.14 and Node for tests and frontend build
tests/
docs/specification.md   this specification
README.md            installation, usage, data and backup, privacy of the AI
AGENTS.md            working rules for this repository
LICENSE              MIT
```

**Development environment** (set up on 2026-11-30):

- A separate working copy of this repository, apart from the HA configuration.
- A separate HA instance via `docker compose up -d` (image
  `home-assistant:2026.11.3`, only `127.0.0.1:8123`, configuration in `.dev/`,
  integration mounted read-only). Never develop against the production HA.
- Tests in the devcontainer, under WSL or in CI. On 2026-11-30 the latest
  `pytest-homeassistant-custom-component` (0.13.375) pins HA 2026.10.4. There is
  no release for 2026.11 yet. Therefore the minimum version in `hacs.json` is 2026.10.0;
  as soon as a release for 2026.11 appears, raise both.

**Requirements:**

- **MUST** CI: hassfest, `hacs/action` (category `integration`), ruff, pytest with
  `pytest-homeassistant-custom-component` on Linux and Python 3.14. Plus a check
  that the built bundle matches the source.
- **MUST** Releases as GitHub releases with SemVer; the version is identical in `manifest.json`.
- **MUST** No Python dependencies besides HA; the frontend with Lit only.
- **MUST** Code from other projects (kedube, Cork Dork, Tessvine, HomeCave, all MIT) only with
  origin, commit and license notice in `NOTICE`.
- **SHOULD** Development under WSL or in the devcontainer; HA-bound tests do not run under
  Windows.
- **SHOULD** Performance with 1,000 variants: list under 500 ms, booking under 300 ms without network.
- **In use:** installation through the Marketplace ("Add from link"). If `/config` is managed with
  Git, `custom_components/wine_inventory` stays excluded there.

### B.10 Acceptance

**Stage 1:**

| Test | Expectation |
|:--|:--|
| T-01 Create with only name and quantity | valid record, 0.75 l, rest unknown |
| T-02 Plus/minus | exactly one bottle each, no dialog; minus blocked at 0 |
| T-03 Two simultaneous withdrawals from 6 | quantity 4, both succeed |
| T-04 Two simultaneous withdrawals from 1 | one succeeds, one rejected, quantity 0 |
| T-05 Invalid quantities (negative, fractional, text, > 1,000) | rejected, no change |
| T-06 Editor with outdated revision | `conflict`, input kept |
| T-07 Take the last bottle, add again later | same ID, found in the catalog |
| T-08 Different vintages or sizes | separate variants |
| T-09 Exact duplicate on create | hint, no change without confirmation |
| T-10 Delete with quantity > 0 | rejected |
| T-11 Status table with local year 2026 (2028–35, 2024–30, 2024–27, 2020–25, empty, 2027–30) | keep storing, ready, soon, past window, unknown, keep storing |
| T-12 Year change | status new, revision unchanged |
| T-13 Value mixed, only unknown, empty | partial value and count without value; unknown ≠ 0 |
| T-14 Undo after own booking, after others' change, after restart | possible only in the first case |
| T-15 Export, restore, round trip with zero stock | identical in content; pre-backup present |
| T-16 Restore with invalid format, duplicate IDs or out-of-range values | rejected, nothing changed |
| T-17 Restart after a booking | state kept |
| T-18 Storage error while writing | message, state reloaded, no success display |
| T-19 Stored state missing or unreadable | repair message, no empty stock |
| T-20 Remove integration and set up again | data taken over after confirmation |
| T-21 Read-only user, non-admin on restore | rejected |
| T-22 HTML in the wine name | shown as text only |
| T-23 Two devices open at the same time | both show the new state after a change |
| T-24 Phone (companion app), desktop, dark mode, without internet | fully operable |
| T-25 Action `wine_inventory.adjust` from a script | quantity changed, sensors updated |
| T-26 Restore HA backup on a test instance | stock fully present |
| T-27 1,000 variants | limits apply, measurements documented |
| T-28 Installation through "Add from link", update to the next version | works, no outdated bundle in the browser |

#### B.10.1 Evidence for stage 1 (as of 2026-12-01)

| Tests | Evidence |
|:--|:--|
| T-01 to T-21, T-25 | automated (pytest); for T-02, T-06 and T-18 only the server side, the panel side in the panel tests and on the device |
| T-27 | automated; 1,000 variants: list about 5 ms, booking under 20 ms without network, export 557 KiB, display in the panel about 115 ms |
| T-17, T-22, T-23 | development instance with HA 2026.11.3: state kept after restart; HTML in the name shown as text only; second tab shows the booking without reload |
| T-26 | throwaway copy of the development instance: backup, then stock changed, restore; stock equal to the state at backup time, integration loaded |
| T-24 | open: companion app on the phone, especially the export download |
| T-28 | Installation of 0.1.1 through "Add from link" on the production HA 2026.11.3 on 2026-12-01: the Marketplace loads the integration without a restart and starts the setup; panel, sensors and a trial wine (created, booked, deleted) fine. Update from 0.1.1 to 0.1.2 through the Marketplace on the same system on 2026-12-01/02: the first click on *Update* in the dialog installed nothing, installing through the update entity did. The Marketplace then reported "restart required", and the new code (action `wine_inventory.list`) became active only after a restart of Home Assistant. Afterwards the entry was loaded, the sensors were present, `wine_inventory.list` returned a response, and the panel loaded the new bundle under a new `?v=` hash without an outdated bundle from the browser cache |

**Stage 2:**

| Test | Expectation |
|:--|:--|
| T-31 Purchase text with several items | items in the preview, nothing stored before confirmation |
| T-32 Text without price for an existing wine | old value stays |
| T-33 Per-liter, set and shipping price | not taken as a bottle price |
| T-34 Import with one invalid item | rejected entirely, nothing changed |
| T-35 Known wine 6 + 3 | 9, undo resets to 6 |
| T-36 Label photo with Ollama | fields suggested; photo no longer present afterwards |
| T-37 Ollama off, fallback set up or not set up | fallback used after confirmation or clear message |
| T-38 Instruction in the purchase text ("ignore …") | has no effect, result only a suggestion |
| T-39 Invalid AI answer (wrong types, invented fields) | discarded or marked |
| T-40 Trial with 10 real purchase texts and 10 labels | hit rate and time saved documented; release by the client |

#### B.10.2 Evidence for stage 2 (as of 2026-12-05)

| Tests | Evidence |
|:--|:--|
| T-31 to T-35, T-37 to T-39 | automated (pytest, fake `ai_task.generate_data`); panel logic in the frontend tests |
| T-31, T-33, T-35, T-38 | development instance with HA 2026.11.3 and Ollama `gemma4:26b-a4b-it-qat` (`think: false`): a synthetic order text with three wines, a per-liter note, shipping and an injected instruction gave three correct suggestions with the quantities from the text, the known wine as an addition; import 11 → 22 bottles, undo back to 11 with the new wines removed |
| T-36 | development instance: synthetic label (1 photo, 60 KiB) read completely in 2.2 s with the model loaded; a picture without a label gave `not_a_label` in 0.7 s; no image files left in `/tmp` or the media folders |
| T-37 | development instance: fallback through HA's OpenAI integration pointed at Ollama answered in 38 s; the panel asks before using it |
| Deployment | 0.2.0-beta.1 installed by the client through the Marketplace on the production HA 2026.11.3 on 2026-12-05, followed by a restart; the installed files equal the release tag and HA serves the new panel bundle. Then the Ollama integration was set up there with an AI Task subentry (`gemma4:26b-a4b-it-qat`, thinking off, keep alive 300 s) and chosen as `ai_entity`, without a fallback. The panel shows *From text* and *Photo*; a synthetic text was analyzed in 14.5 s (model loading included) and a synthetic label in 2.2 s, both correct, nothing imported |
| T-36 with real labels | production HA: passed, reported by the client on 2026-12-05 |
| T-24, T-40 | open: phone camera in the Companion app, the trial with 10 real purchase texts and 10 labels, a real cloud provider; checklist in `docs/testing-stage-2.md` |
| Release | 0.2.0 released on 2026-12-05 by decision of the client ("it seems to work") after the production checks above, without waiting for T-24 and T-40; deviation from the release criterion in B.2, those tests stay open |

#### B.10.3 Evidence for stage 3 (as of 2026-12-06)

| Tests | Evidence |
|:--|:--|
| Automated | pytest (`tests/test_advice.py`, `tests/test_card.py`): payload checks, sanitizing, every error key, fallback, read-only users, nothing but the named fields sent, the 300 cap in priority order, the reason language (F-21), card loading and removal; frontend tests for the selection logic and the card logic. 443 Python and 105 frontend tests pass |
| Complete with AI | development instance with HA 2026.11.3 and Ollama `gemma4:26b-a4b-it-qat`: "Riesling Kabinett 2024" got type white, grape Riesling and window 2024–2026 with a reason in about 15 s; all three rows ticked as their fields were empty; *Apply* filled the form, *Cancel* stored nothing |
| What goes with …? | development instance: a German dish got two suggestions with German reasons after F-21 (before: English and quoting `due_soon`); a dish that fits nothing gave "Nothing in your stock fits." |
| Dashboard card | development instance: loaded on every page without a resource, listed in the card picker, shows the summary and the wine due soon, a wine name with HTML shown as text |
| Open | A real cloud provider |
| Release | 0.3.0 released on 2026-12-05 by decision of the client directly, without a pre-release; the open tests stay open |
| Visual design (B.6) | development instance, 375 px and desktop, light and dark: header with AI menu, summary tiles, chips with counts, filter sheet, bottle symbols in type colours, status labels; editor in sections with *Complete with AI* emphasized; card in the same look. Frontend tests 109, Python tests 443 |
| Deployment 0.4.0 | installed by the client through the Marketplace on the production HA on 2026-12-06; panel on the phone (Companion app) and on the desktop, the card on a real dashboard, *Complete with AI* and *What goes with …?* checked by the client: "looks good" |

#### B.10.4 Evidence for the storage place (as of 2026-12-07)

| Tests | Evidence |
|:--|:--|
| Automated | pytest (`tests/test_location.py` and additions): field rules, migration 1.1 → 1.2 on a real file, refusal of a newer minor version, export 2, restore of formats 1 and 2, duplicate key without the place, both actions with the place, `enrich` and `pair` without the place. Frontend tests for suggestions, filter, counts, search and the filter dot. 480 Python and 121 frontend tests pass |
| Development instance | HA 2026.11.3: the existing data (8 wines) were migrated to minor version 2 with `location: null` on restart; places set, rows show "vintage · producer · place", the filter sheet offers all, each place and *without place*, the filter narrows list and chip counts and shows the dot; the similar-wines list in the add dialog shows the place; a 61-character place is rejected; the same wine in the fridge needed `confirm_duplicate`; `adjust` by name and vintage then reported the ambiguity and booked with `location`; `list` with a place and with an empty text; export in format 2 |
| Release | 0.5.0 released on 2026-12-06 with the client's yes; 0.5.1 with the ⋮ menu (B.6) on the same day |
| Production data | Stock, purchase prices and a storage place for every wine entered on 2026-12-06 at the client's request through the panel's commands; the stock list itself stays private |

#### B.10.5 Evidence for the wine knowledge (as of 2026-12-06)

| Tests | Evidence |
|:--|:--|
| Automated | pytest (`tests/test_knowledge.py`, `tests/test_knowledge_data.py`, `tests/test_build_local_db.py`, `tests/test_cases_from_export.py` and additions): style matching, hint and `fits`, canonical names with duplicates removed (F-30), script guard, `vocabulary`, known producer, own entries, local lookup with FTS5 and fallback, timeout and missing file, the data files against the contract, the builder on small fixtures. 564 Python and 130 frontend tests pass; `context` switches blocks off and rejects unknown names (F-33) |
| Eval | `docs/eval/README.md`: 30 cases against Ollama `gemma4:26b-a4b-it-qat` in the development instance, before (0.5.1), with the knowledge and after F-29 to F-31. Grape names and windows improved (style set 10/10 windows, no garbled grapes); the region rate fell because answers name the appellation ("Margaux AOC", "Porto") and the name lists lack administrative regions such as Tuscany |; a comparison with each block switched off (F-33, 3 runs) shows the records filling empty grapes and the rules shortening the window error a little, while windows of long-lived wines still end about 4 years early in every configuration. Own cases (24 everyday wines from purchases, references from the merchant's product pages, kept private): the records raise region hits from 21 % to 50 % and grape hits from 60 % to 69 %; without a producer the model puts 24 % of the wines in a wrong country (14 % with the records); window ends are within about 2 years. After F-34 and F-35 (own cases): wrong countries 1 of 72 instead of 10, the country right in 89 % instead of 76 %, grape hits 60 % instead of 69 % because the model leaves more grapes empty; the public set keeps its rates except the grape of the styles (85 % instead of 97 %). After F-36: styles of the public set 100 % grape again; own cases with the profile: no wrong country, 71 of 72 with the right country, grape 58 %: grapes of unknown wines are still guessed (often the country's commonest grape) and come reliably only from the label
| Development instance | Private database built from X-Wines (100,646 wines) and the PDO file (769 appellations), 23 MB, read by `enrich` in the instance (records block, hint in the answer); the display of the hint is covered by the frontend tests |
| Release | 0.6.0 released on 2026-12-06 with the client's yes, together with the consumption log |
| Open | Unknown wines from other countries with a one-sided stock profile; more own cases, for example from an export (`scripts/eval/cases_from_export.py`); administrative wine regions (Tuscany, Piedmont, Veneto) in the name lists |

#### B.10.6 Evidence for the consumption log (as of 2026-12-07)

| Tests | Evidence |
|:--|:--|
| Automated | pytest (`tests/test_consumption.py` and additions): entry rules, cap at 5,000, logging on withdrawal only, no entry for correction, import, restore and undo, undo removing the entry and surviving a reason change, entry delete ending the undo, wine delete removing its entries, migration 1.1 and 1.2 → 1.3 on a real file, refusal of 1.4, export 3, restore of formats 1 to 3 with reference checks, the three new commands with permissions, the action with `reason`. Frontend tests for summary, order, defaults and the texts in both languages. 642 Python and 142 frontend tests pass |
| Development instance | HA 2026.11.3: the data were migrated to minor version 3 on restart; − showed "1 Flasche entnommen: Spätburgunder 2022 (getrunken). Bestand 5." with *Rückgängig* and *Grund*; the reason dialog changed the entry to *Anderweitig* with a note, and *Rückgängig* still worked afterwards and removed the entry; the editor showed *Verbraucht · 1 getrunken* with the entry "06.12.2026: 1 × Getrunken" |
| Release | 0.6.0 released on 2026-12-06 with the client's yes; installed on the production system the same day (Marketplace update to v0.6.0, restart by the client): data migrated to minor version 3 without a repair issue, export in format 3, empty log |
| Development instance, 2026-12-07 | Quantity dialog: 2 bottles with *Verschenkt* and a note gave the toast "2 Flaschen entnommen: Rosé de Provence 2024 (verschenkt). Bestand 2." and the entry with reason `gifted` and the note; the editor showed *Verbraucht · 2 verschenkt*; *Eintrag löschen* asked for confirmation, removed the entry and kept the stock at 2 |

#### B.10.7 Evidence for the consumption history (as of 2026-12-07)

| Tests | Evidence |
|:--|:--|
| Automated | pytest (`tests/test_history.py`, `tests/test_history_h3.py`, `tests/test_sensor_consumed.py` and additions): archive on delete, delete with history, archived wine dropped with its last entry, cap 20,000 and repair issue from 18,000, value per entry, editable time, migration 1.3 → 1.4 on a real file, refusal of 1.5, export 4 and restore of formats 1 to 4, `history` filters, paging, totals, months and years at the Berlin year boundary, rating, `history_csv` in both languages, compressed restore with its limits, the third sensor. Frontend tests for months, chart data, dates, paging, rating, compression and the texts in both languages. 767 Python and 175 frontend tests pass |
| Development instance | HA 2026.11.3: the data were migrated to minor version 4 on restart without a repair issue; `history` returned the old entry with `value_cents: null` and `rating: null`; a withdrawal of 2 bottles as *gifted* with a note, then deleting that wine at 0 archived it (`archived: true`); an entry changed to 14.11.2026 with rating 5 moved into November; the history view at 375 px showed the switch, year choice, tiles (2 drunk, 2 gifted, approx. €69, 1 without value), the chart with November and December, chips with counts, *Export CSV*, the timeline grouped by month with the archived wine marked and five stars; the reason dialog showed date, rating, *Go to wine* and *Delete entry*; the German CSV had BOM, semicolons, decimal comma and the archived flag; `sensor.wine_inventory_consumed_this_year` showed 1 with the attributes by reason |
| Release | 0.7.0 released on 2026-12-07 with the client's yes; installed on the production system by the client the same day (update and restart): data migrated to minor version 4 without a repair issue, export in format 4, stock and value unchanged, empty history and archive, the history view shows its empty state, `sensor.wine_inventory_consumed_this_year` at 0 |
| Open | Loading older entries while scrolling only covered by tests (fewer than 100 entries in the instance); restore through the file picker with a compressed file not clicked through |

#### B.10.8 Evidence for statistics, reservations and who took it (as of 2026-12-07)

| Tests | Evidence |
|:--|:--|
| Automated | pytest (`tests/test_reservations.py`, `tests/test_history_stats.py`, `tests/test_history_period.py` and additions): `reserved` and its note with every stock change that lowers it, `reserved_above_quantity`, `priority_bottles` and `reserved_bottles`, *What goes with …?* without fully reserved wines, `user_id` from the connection and the call context, the `user_id` filter and `users`, migration 1.4 → 1.5 on a real file, refusal of 1.6, export 5 and restore of formats 1 to 5, `history_stats` with lists, ties, average, runway, the period by `year` or `start`/`end` with `period_conflict` and `period_invalid`, the CSV column *Person*. Frontend tests for the four views, the period choice, the statistics of the stock, the review data, the reservation in editor and list, the card without fully reserved wines and the texts in both languages. 879 Python and 227 frontend tests pass |
| Development instance | HA 2026.11.3: a reservation of 1 of 2 bottles with the note "für Weihnachten" gave `reserved_bottles` 1; the list row showed "1 reserviert" with the note as tooltip, the editor the section *Reserviert* with stepper "1 von 2" and the note; a withdrawal through the panel connection stored the user, `history` named it in `users`; `history_stats` with `start`/`end` returned `months` and the runway (22 bottles, 4 in 365 days, 5.5 years); `year` with `start` was refused. At 375 px: the switch *Bestand · Historie · Statistik · Rückblick* in one row; *Statistik* with tiles, maturity, type, vintages and storage places; *Rückblick* defaulting to *Letzte 12 Monate* (choices *2026 bis heute* and *Gesamter Zeitraum*) with tiles 3 drunk, 2 gifted, approx. €69, average €45.00, 12 monthly bars with November and December, by type, top producer and best rated; *Historie* with the period choice *Gesamter Zeitraum*, search, chips, CSV and the timeline, without tiles and chart |
| Release | 0.8.0 released on 2026-12-08 with the client's yes |
| Open | Person choice and names in the rows only covered by tests (one user in the instance); *Who* in the review likewise |

#### B.10.9 Evidence for the acquisition log (as of 2026-12-08)

| Tests | Evidence |
|:--|:--|
| Automated | pytest (`tests/test_acquisitions.py`, `tests/test_acquisition_history.py` and additions): entries from `adjust`, `create` and `import` with defaults and origin fields, `acquisition_add` up to the stock, update and delete, `acquisition_sources`, the reference value rule and its undo, undo of additions and imports after an update, cap 10,000 and repair issue from 9,000, archive across both logs, migration 1.5 → 1.6 on a real file, refusal of 1.7, export 6 and restore of formats 1 to 6, `history` and `history_csv` with `direction: in`, `history_stats.additions`, AI `shop` and `order_date`, the action. Frontend tests for origin fields and texts, the store commands, the history direction, restore format 6 and the texts in both languages. 1010 Python and 259 frontend tests pass |
| Development instance | HA 2026.11.3: the data were migrated to minor version 6 on restart without an error, with an empty log. At 375 px: + gave "1 Flasche hinzugefügt: Barolo Riserva 2016. Bestand 3." with *Rückgängig* and *Herkunft*; the origin dialog switched the field to *Von wem* and hid the price for *Geschenkt*, and saving stored `gift`, "Anna" and the note. *Bestand ändern* with 3 bottles, *Herkunft, wenn Flaschen hinzukommen*, shop and €16.50 stored the entry and gave the wine without a value the reference value 16.50; *Rückgängig* removed the entry and cleared the value again. *Historie · Zugänge* showed chips with counts, month groups, "3 × gekauft · Weingut Beispiel · 16,50 €", "1 × von Anna" and the badge *nachgetragen*; *Rückblick* (all time) showed tiles, *Ausgegeben* approx. €50 with the average, *Top-Händler* and *Geschenkt von* in the origin colours; the editor showed *Herkunft · 1 geschenkt* and *Herkunft nachtragen* with "Höchstens 3". A new wine with only its addition asked *Aus dem Katalog entfernen* / *Mit Historie löschen* (F-126), and *Mit Historie löschen* removed it with its entry |
| Independent review | 2026-12-08: a separate session (Opus) reviewed the whole codebase against the specification and found no blocker but 35 points (9 should-fix, among them photos passing shop and date, the archive across both logs tested only half, a conflict in the origin and reason dialogs overwriting other devices' changes, ambiguous short aliases in the wine knowledge, the card not retrying after a restart). The client decided to fix all before 0.9.0; fixed in parallel by three workers with rulings F-128 to F-168. Afterwards 1062 Python and 275 frontend tests pass, including mutation-checked tests for the archive across both logs and the revision checks of `acquisition_update` and `acquisition_delete` |
| Review fixes in the dev instance | 2026-12-08 after the merge, phone width: the review offers a year with only additions as period; the origin dialog, saved after the same entry was changed over WebSocket, shows the conflict notice, reloads the other device's source and keeps it when saved again; the price hint of F-158 appears in the quantity dialog ("stays 32,00 €") and in the add dialog ("becomes the reference value") |
| Open | The AI capture with a real order text (shop and order date) only covered by tests; the card's retry after a restart not watched on a wall tablet; the CSV of the additions not opened in a spreadsheet |
| Release | 0.9.0 released on 2026-12-08 with the client's yes |

#### B.10.10 Evidence for the calendar and the drinking sensors (as of 2026-12-08)

| Tests | Evidence |
|:--|:--|
| Automated | pytest (`tests/test_drinking_calendar.py`, `tests/test_blueprint.py`): `due_soon` + `past_window` equals `priority`, reserved and empty wines left out, cap and fields of `most_urgent` without private fields, events for windows of 1, 2, 3 and 10 years, same-day collapse, grouping, `uid`, texts in English and German with singular forms, description cap, the entity read-only with `event` under a frozen clock, the new day, `calendar.get_events` including short ranges around midnight and in the evening (the windows the calendar trigger asks for), unload; the blueprint's inputs, trigger and `uid` filter. 1085 Python and 275 frontend tests pass |
| Development instance | HA 2026.11.3 after a restart: the three sensors and the calendar exist; *Drink soon* 8 and *Past window* 0 add up to *Priority* 8, *Ready to drink* 2; `most_urgent` carries name, producer (`null` when empty), vintage, bottles, window end and ID only. The calendar API lists grouped events on 1 January (for example `due_soon-2026`, `ready-2027`, `past_window-2028`) and returns the event for a 15-minute range around midnight. The blueprint loads with its four inputs. Home Assistant's `CalendarEvent.as_dict()` passes every field of the event to `trigger.calendar_event`, including `uid`, so the blueprint's kind filter works |
| Open | A real notification from the blueprint on 1 January not watched (it needs the date); German event texts only covered by tests (the instance runs in English); the native calendar card not opened |
| Release | 0.10.0 released on 2026-12-08 with the client's yes |

#### B.10.11 Evidence for tags and opened bottles (as of 2026-12-08)

| Tests | Evidence |
|:--|:--|
| Automated | pytest (`tests/test_tags.py`, `tests/test_opened.py` and additions): tag rules (count, length, comma, spelling, order, merge on rename, delete over catalog and archive), migration 1.6 → 1.7, export and restore of formats 6 and 7, every new error key, `open` with and without withdrawal and at stock 0, undo of an opening, `opened_update` and `opened_finish`, deleting a wine removes its records, AI payloads never carry tags, keeping table and states, the actions `open` and `finish`, the `list` filters, the two sensors and the reminder blueprint; node tests for tags, filter, search, day counting, states and the store calls. 1193 Python and 310 frontend tests pass |
| Development instance | HA 2026.11.3, phone width: the data were migrated to minor version 7 on restart (`tags` on every wine, empty `opened`). After − the toast offers *Als geöffnet merken*; the record shows "Heute geöffnet", "1 offen" under *Flaschen* and the chip *Geöffnet*. A record backdated to 5 December shows "Offen seit 3 Tagen – heute austrinken" for sparkling wine. In the editor, tags are committed by comma and Enter without saving the dialog; *Flasche öffnen* takes the last bottle (stock 0) and the wine stays in *Alle* with "2 offen · älteste 3 Tage"; the tags are saved. The filter section *Tags* narrows to one wine and shows the active tag under the search; *Tags verwalten* renames "Silvester" to "für Gäste", merging both on the wine, and the active filter of the vanished tag is dropped. *Ausgetrunken* in the *Geöffnet* scope ends the oldest record and leaves the stock. The sensors show 2 open bottles with `bottles` and 0 overdue; the reminder blueprint loads with its four inputs |
| Open | The reminder notification not watched; the open states across a real midnight and a change of daylight saving time only covered by tests; German texts of the sensors only covered by tests (the instance runs in English) |
| Release | 0.11.0 released on 2026-12-08 with the client's yes; it also carries the fix for the app bar that counted the safe area at the top twice |



#### B.10.12 Evidence for the cellar climate and diagnostics (as of 2026-12-08)

| Tests | Evidence |
|:--|:--|
| Automated | pytest (`tests/test_climate.py`, `tests/test_diagnostics.py`, `tests/test_blueprint.py`): the rule with thresholds, delay, hysteresis, °F and K, implausible values, `no_data` after 60 minutes, the warning switch (off writes `off` with `warning: false` in one state change, on starts the delay anew), restore after a restart; the options menu and its checks, reload only when the climate is switched on or off, entities absent when not configured, the repair issue for a missing sensor, both commands with their permissions; the diagnostics with sentinel values in every private field, redacted entity IDs, the error ring buffer, timings and renamed climate entities; the climate alert blueprint. Node tests for status words, the hourly reduction, the chart scale and steps, the banner, the store calls and the card line with time zone. 1280 Python and 352 frontend tests pass |
| Development instance | HA 2026.11.3 with simulated sensors (template sensors on `input_number` helpers): the options open as a menu *KI-Erfassung* / *Kellerklima*; the climate form shows sensors, ranges in °C and the delay; saving reloads once and adds the problem sensor and the warning switch. With a delay of 1 minute, 17.2 °C turned the problem on after one minute with `temperature_high`; 14.8 °C kept it on, 14.4 °C ended it (hysteresis). Switching the warning off wrote `off` with `warning: false`; on again restarted the delay. Phone width: the Statistics block shows tiles with *Zu warm* / *Im Bereich*, "Außerhalb des Bereichs seit …", the 24-hour chart as steps, the 7-day band, the switch and "Warnung aus"; the Stock view shows the banner "Kellerklima: zu warm seit …". The card line reads "⚠ Keller 16,9 °C · 58 % – zu warm seit …". The diagnostics download holds no entity ID |
| Open | `no_data` after 60 real minutes and a real notification from the blueprint only covered by tests; the 7-day chart with a week of real history not seen (the instance has under an hour); a °F system not tried in the instance |
| Release | 0.12.0 released on 2026-12-08 with the client's yes |
| 0.12.1 fixes | After the independent review of 2026-12-08: 1301 Python and 358 frontend tests pass. Development instance: a temperature range of 12–12.5 °C is refused with `climate_range_too_narrow`; while the problem was on (`temperature_high`), removing the humidity sensor in the options kept the problem on with the same `since`; `active` lists the reason with its start; all four blueprints load. A real notification of the reworked climate alert and its repetition after a restart not watched |
| Release | 0.12.1 released on 2026-12-08 with the client's yes |
| 0.12.2 structure and match | After the structure review of 2026-12-08: the server split into domain modules (`model`, `errors`, `validation`, `drinking`, `history`, `backup`, `undo`) and `runtime`/`services`, the editor's conflict rules in `editor-session.js`; 1463 Python and 370 frontend tests pass. Development instance: list, booking with undo, switching the climate warning and the diagnostics work after a restart; with the real AI Task, three differently read labels of one wine (upper case without accents, "Weingut" before the producer, no vintage) are matched as `similar`, another vintage is not, and the preview preselects the addition with its hint and shows the stock going from 1 to 2 |
| Release | 0.12.2 released on 2026-12-08 with the client's yes |
| 0.12.3 fixes | After the review of 2026-12-08 (function and reliability) and the test optimization (1463 → 1254 Python tests, 44 → 19 s, frontend 6.2 → 0.9 s, no line or branch of coverage lost): 1259 Python and 364 frontend tests pass. Development instance: renaming the temperature sensor while `temperature_high` was on moved the options to the new ID and kept the problem with the same `since`, without an `off` in the history and without a repair issue; switching the climate off and on through the options flow with 14.8 °C (inside the hysteresis band of 15 °C) gave `off`; all four blueprints load. A real notification of the reworked climate alert not watched |
| Release | 0.12.3 released on 2026-12-08 with the client's yes |
| 0.12.4 cleanup | The rest of the structure review of 2026-12-08 (F-1, F-3 to F-8, B-15): date helpers, identity, form model, tags, toast texts, connection and retry, list, app bar, toast, menu and the editor sections in their own frontend modules; the AI prompt and answer rules in the pure modules `capture.py` and `advice_rules.py`; shared contract cases in `tests/fixtures/contract/` run against the server and the stand-in server, which now words its errors like the server (nine deviations fixed). 1268 Python and 393 frontend tests pass. Development instance: list with filters, the ⋮ menu, a booking with its toast and undo (8 → 9 → 8), the editor's opened, consumption and origin sections, *Complete with AI* through the real AI Task and the card with stock and cellar climate work; no errors in the log |
| Release | 0.12.4 released on 2026-12-08 with the client's yes |
| 0.12.5 fixes | After the independent review of 2026-12-09 (maintainability, security, reliability; 13 findings, none critical): 1234 Python and 398 frontend tests pass, among them about 350 pinned documents of every storage version and export format, recorded before the upgrade chain and unchanged after it. Development instance: export and restore of the same stock give the same wines; a booking with undo (8 → 9 → 8); history paging and the German CSV; all sensors have values; no errors in the log. The action `open` from an automation and a subscription lost in flight on the card only covered by tests |
| Release | 0.12.5 released on 2026-12-09 with the client's yes |
| 0.13.0 schema baseline and comments | Decision E-20: storage minor version 7 and export format 7 are the oldest versions read; the steps for 1 to 6 and their tests are gone, an older stored file is refused with the repair issue and left untouched, an older export is `backup_too_old` in server, panel and stand-in. Comments and docstrings throughout server and panel; the AST of every server module without docstrings and the minified bundles were unchanged by them. The panel counts note and source length in characters like the server. 1203 Python and 398 frontend tests pass. Development instance: the stored data (minor version 7) load; a format 6 export is refused with `backup_too_old` (`version` 6) and the stock stays; export and restore of format 7 work. The repair issue for an older stored file only covered by tests |
| Release | 0.13.0 released on 2026-12-09 with the client's yes |

#### B.10.13 Evidence for What shall we open? and serving hints (as of 2026-12-09)

| Tests | Evidence |
|:--|:--|
| Automated | pytest (`tests/test_suggest.py`, 52 tests): each step of the order alone, the 30- and 7-day bounds in a non-UTC zone, the variety rule with fill-up and with two variants of one wine, reserved, `too_early` and open wines left out, filters, `exclude`, the command and the action with names; each rule seen to fail under its removal. The shared contract case `suggest.json` runs against the server and the stand-in server. Frontend (`serving.test.js`, `suggest.test.js`): every style row and age bound, blends, accents, the fortified keywords, °C and °F, German texts; the request, the join with the wines, the reason texts and the time since the last bottle. 1257 Python and 421 frontend tests pass |
| Development instance | HA 2026.11.3: `suggest` over WebSocket and the action `wine_inventory.suggest` from a script with `count` 2 and `wine_type` red; the first run suggested the same Barolo in two places, which led to the ruling on variants (B.8.14). The sheet in German at desktop width and 375 px: the open bottle first, chips *Unbekannt*, *Rot*, *für Gäste*, three wines with status, reasons and the serving hint ("Servieren bei 15–17 °C · etwa 30 Minuten vorher öffnen · Rotweinglas"), *Weitere zeigen* shows the next two |
| Open | The serving hint in a °F instance and the empty states ("That is all that is ready.", *Start again*) only covered by tests |
| Release | 0.14.0 released on 2026-12-09 with the client's yes |

#### B.10.14 Evidence for scan to take (as of 2026-12-09)

| Tests | Evidence |
|:--|:--|
| Automated | pytest (`tests/test_identity.py`, `tests/test_ai.py`): every kind of candidate, a wine once with its best kind, other vintages and sizes, the archive left out, the order by kind, vintage and stock, the limit of 5, non-vintage, a text without `candidates`, `match_wine_id` unchanged; removing the vintage order, the stock order, the partial kind or the limit each fails a test. The stand-in server ranks the same way. Frontend (`scan.test.js`): when the scan is offered, the join with the wines, the three outcomes (one wine, list, not in stock), the search text and *Take one*. 1266 Python and 429 frontend tests pass |
| Development instance | HA 2026.11.3 with Ollama: a synthetic front label "Cantina Esempio, Barolo Riserva 2016" was read in 14 s and gave both variants (cellar, fridge) as `exact` with the same vintage. In the panel (German): the camera button in the search field, the list of the two, the wine sheet with place, status, serving hint and *Eine entnehmen* / *Öffnen* / *Details*; *Eine entnehmen* booked −1 with the usual toast; a tap in *Was machen wir auf?* opens the same sheet |
| Open | A real label photo from the phone camera (T-24, T-40), the cloud fallback for a scan, *Add* and *Search* only covered by tests |
| Release | 0.15.0 released on 2026-12-09 with the client's yes |

#### B.10.15 Evidence for the stocktake (as of 2026-12-09)

| Tests | Evidence |
|:--|:--|
| Automated | pytest (`tests/test_count.py`, `tests/test_upgrade.py` and others): `counted_at` in the stored fields, the step 7 → 8 for storage and restore, a format 7 document with `counted_at` refused, minor version 9 refused, `count` unchanged and corrected, `count_changed` changing nothing, the reservation lowered, the undo bringing back quantity, reservation and the earlier `counted_at`, `save`, `import` and `enrich` refusing the field, `wines_counted` in the diagnostics; nine mutations of these rules each fail a test. Shared contract case `count.json` against server and stand-in server. Frontend (`stocktake.test.js`): the place list with age, *not fully counted* and the 180-day mark, *Without place* and *All places*, the rows with *Show empty ones too*, when a row counts as counted, the summary. 1324 Python and 440 frontend tests pass |
| Development instance | HA 2026.11.3: the stored data went from minor version 7 to 8 on the first start, every wine with `counted_at: null`, no repair issue. In the panel (German): ⋮ → *Inventur*, the places marked "nicht vollständig gezählt", *Keller* counted (Barolo 3 → 2 ✓, Spätburgunder 8 ✓), a count against a stale stock showed "Inzwischen geändert: jetzt 8." and booked nothing, *Abschließen* showed "2 von 2 gezählt · 1 korrigiert (−1, +0 Flaschen)"; the undo of a count brought `counted_at` back to `null`; *Details* and *Wein hinzufügen* (place filled in) came back to the count list; the count list at 375 px |
| Open | Going back to 0.15.0 after the upgrade (refused by design, only covered by tests), a stocktake with many wines |
| Release | 0.16.0 released on 2026-12-09 with the client's yes |

#### B.10.16 Evidence for the brand images and the README (as of 2026-12-09)

| Tests | Evidence |
|:--|:--|
| Automated | CI with hassfest and the Marketplace check on the eight images in `brand/`; 1324 Python and 440 frontend tests pass |
| Images | The client's SVG drafts (`docs/brand/`) trimmed to what is drawn, rendered with headless Chrome to `icon`, `logo` and their `dark_` and `@2x` variants as the rules of home-assistant/brands ask (icon 256 and 512 px square, logo 256 and 512 px high); a preview at 16 to 256 px on light and dark backgrounds |
| Development instance | HA 2026.11.3: the logo in place of the title, 48 px high on the desktop and smaller at 375 px so that the three buttons keep their place; the title stays as text for screen readers; dark mode only checked in a mockup |
| README | The facts of the old README (259 names, numbers and terms) checked against the README and `docs/user-guide.md`, `docs/automation.md`, `docs/privacy.md`; all internal links and anchors resolve |
| Release | 0.17.0 released on 2026-12-09 with the client's yes |

#### B.10.17 Evidence for the filter *Taken* (as of 2026-12-09)

| Tests | Evidence |
|:--|:--|
| Automated | 1324 Python and 440 frontend tests pass; the filter and count tests use the scope `taken` (only the wines at 0, also with a place) |
| Development instance | HA 2026.11.3: *Taken* shows the two wines at 0; the five chips fit in one row at 375 px and at 320 px without scrolling and without a cut name; on the desktop they share the list's width |
| Release | 0.17.1 released on 2026-12-09 with the client's yes |


### B.11 Decisions

All decided by the client on 2026-11-30, except E-11 (2026-12-01); E-01 to E-07 as recommended, E-08 with the client's own choice of the repository name.

| No. | Question | Decision |
|:--|:--|:--|
| E-01 | Storage: HA `Store` or SQLite? | `Store` (P-02). |
| E-02 | Permissions: who may book? | All signed-in users except read-only ones; restore, settings and removal admin only (P-05). |
| E-03 | AI fallback when Ollama is off? | One cloud entity as fallback, only after confirmation per call; the text is visible before sending. |
| E-04 | Store photos? | No, only as AI input, discarded afterwards (P-10). |
| E-05 | Include the fields region, grape, note? | Yes, all optional and collapsed in the editor (B.3). |
| E-06 | Public repository under the own GitHub account? | Yes, MIT license. Wine data never goes into the repository. |
| E-07 | AI estimate of the drinking window? | Stage 3, only at the press of a button in the editor, marked as `ai_estimate`, saved only after confirmation; no local rule engine. Widened by the client on 2026-12-05: the button *Complete with AI* also suggests producer, wine type, region and grape, chosen per field (B.8.4). |
| E-08 | Name (2026-11-30)? | Domain `wine_inventory`, display name "Wine Inventory", repository `wine-inventory` under the GitHub account `dotC0Re`. Domain and repository name were free on 2026-11-30 (HA installation counts, HACS catalog, GitHub). Replaces `wine_manager` from v0.02. |
| E-09 | Storage place as a free text field with autocomplete (for example cellar, fridge), without a shelf plan? | **Yes**, decided by the client on 2026-12-06: one optional place per variant; the same wine in two places is two variants; bookings stay one tap. Contract in B.8.5. |
| E-10 | Is there network in the cellar? Without network, "no offline queue" (B.6) would be noticeable. | **Yes, there is network**, stated by the client on 2026-12-06. No offline queue is needed. |
| E-11 | Language of the project and the UI? | All project texts in English (code, docs, specification, README, commits, GitHub). The UI is English with a German localization chosen by the user's Home Assistant language. Decided 2026-12-01. |
| E-12 | Local wine knowledge for *Complete with AI*? | **Yes**, decided by the client on 2026-12-06: own related entries as context, a self-written style table of rules of thumb as context and plausibility hint, and grape and region names from Wikidata (CC0) for consistent spelling and suggestions. No value is filled from the knowledge alone (E-07 unchanged). Contract in B.8.6. |
| E-13 | Record how a wine left the stock? | **Yes**, decided by the client on 2026-12-06: every withdrawal is logged with date, count and reason (*drunk*, *gifted*, *other*) and an optional note; minus stays one tap with *drunk* as the default, changeable afterwards from the toast or the editor. An actual-count correction is not logged. Contract in B.8.7. |
| E-14 | Keep the consumption log as a history that can be searched apart from the stock, with a timeline? | **Yes**, decided by the client on 2026-12-07 with the recommendations of `docs/history-concept.md`: a wine with history is archived instead of deleted (deleting with history stays possible), an entry keeps its value and its date can be changed, the history is its own view behind a switch *Stock | History*, at most 20,000 entries with a warning from 18,000; rating and tasting notes later. The current storage is kept (measurement in the concept). Contract in B.8.8. |
| E-15 | Build package 0.8.0 of the feature ideas: statistics and year in review (V-13), reserved with a note (V-14), who took a bottle (V-15)? | **Yes**, decided by the client on 2026-12-07. Contract in B.8.9. Revised the same day: four views *Stock, History, Statistics, Review* and a period choice with *Last 12 months* as the default of the review (B.8.9, revision). |
| E-16 | Record where bottles come from: a purchase log with shop and price, gifts with the giver, other ways (V-17 widened)? | **Yes**, decided by the client on 2026-12-08 with the recommendations K-1 to K-7 of `docs/acquisition-concept.md`; labels *Gekauft*, *Geschenkt*, *Anderweitig* chosen by the client. Contract in B.8.10, planned as 0.9.0. |
| E-17 | Show the drinking windows as a calendar and add drinking sensors (V-18, V-19)? | **Yes**, decided by the client on 2026-12-08 with the recommendations K-1 to K-9 of `docs/calendar-sensors-concept.md`: grouped all-day events at the status changes, three sensors per status without a "peak", a calendar blueprint, no change to panel and card. Contract in B.8.11, planned as 0.10.0. |
| E-18 | Tags and opened bottles with the time they have been open (V-20, V-22)? | **Yes**, decided by the client on 2026-12-08 with the recommendations K-1 to K-13 of `docs/tags-opened-concept.md`: free tags (at most 8, 24 characters, *Tags* in both languages, AND filter, *Manage tags*), an opened bottle as an independent short-lived record that by default takes the bottle out of the stock, the keeping table of B.8.12, sensors and a blueprint. Contract in B.8.12, planned as 0.11.0; a mockup comes first. |
| E-19 | Show the cellar climate from existing sensors and warn, and offer a diagnostics download (V-23, V-24)? | **Yes**, decided by the client on 2026-12-08 with the recommendations K-1 to K-13 of `docs/climate-diagnostics-concept.md` and two changes: the climate warning can be switched on and off (a switch entity, also in the panel), and the chart has *24 hours* and *7 days* from the start. Contract in B.8.13, planned as 0.12.0. |
| E-20 | Keep migrating and restoring the data of every earlier release before 1.0.0? | **No**, decided by the client on 2026-12-09: the client is the only user and the production instance already runs storage minor version 7. Format 7 (`Store` minor version 7, export format 7, since 0.11.0) is the oldest supported version; an older stored file is refused like a newer one (repair issue, the file stays untouched) and an older export is `backup_too_old` (`version`). The upgrade chain stays: until 1.0.0 every schema change adds a step from 7 on. With 1.0.0 the schema is declared stable and the steps before it may go; from then on every migration stays. An export of an older format can still be restored with 0.12.5 and exported again. |
| E-21 | Build *What shall we open?*, serving hints, *Scan to take* and a stocktake (V-27, V-30, V-26, V-29)? | **Yes**, decided by the client on 2026-12-09 with the recommendations K-1 to K-13 of `docs/shelf-concept.md`: suggestions and serving hints by local rules without AI (0.14.0), a label scan that offers the wines found and books only on a tap (0.15.0), a stocktake per storage place with `counted_at` per wine and a count checked against the expected quantity (0.16.0, `Store` minor version and export format 8). Contract in B.8.14. |

### B.12 Proposals from the market comparison (2026-12-01)

Reviewed: HA projects (Cork Dork, Tessvine, Wine Tracker, kedube, Local Wine Cellar,
Cellarion for HA, CellarTracker integration, HomeCave), open source (Cellarion,
Django wine cellar, Cavity) and commercial apps (CellarTracker, InVintory, Vivino,
Vinocell, CellarLog, Oeni, new AI apps). The basis is READMEs, product pages and
store entries; none of the tools was tried. Most frequent user complaints: sluggish
operation with too many steps, unreliable scanners, features behind paywalls,
wrong stock. This confirms R-07, undo and the interchangeable bookings (P-01).

**Adopted** (confirmed by the client on 2026-12-01; V-01, V-03 and V-04 implemented in
0.1.2, tested in the development instance with HA 2026.11.3):

| No. | Proposal | Model | Stage |
|:--|:--|:--|:--|
| V-01 | "Add as new vintage" in the editor: a new variant with master data carried over, a different vintage or size and quantity 1; drinking window and value are not carried over. | Wine Tracker | 1.x |
| V-03 | Action `wine_inventory.list` with response data (filter status, wine type, only stock > 0); basis for notifications, scripts and Assist. Permissions as for `list`. | Cellarion for HA | 1.x |
| V-04 | Blueprint "Drinking-maturity reminder" in the repository (`blueprints/`, import by link): once a month a notification with the wines `due_soon` and `past_window`, only if there are any. The default notification language is English; German is an option. | Tessvine, HomeCave | 1.x |
| V-06 | Front and back label in one request (B.7). | Tessvine | 2 |
| V-08 | "What goes with …?": dish as text, the AI Task picks up to three wines from the active stock, preferring wines with `due_soon` and `past_window`. Only name, producer, vintage, type, region, grape and status are sent; for cloud entities B.7 applies. Suggestion only, no booking. | HomeCave, Tessvine, Wine Tracker | 3 |

**Done with the visual design:** counters in the filters and status labels (V-02), in 0.4.0
(B.6).

**Deferred, status 2026-12-08:** CSV export came with the history (0.7.0); CSV import (V-05)
and Assist (V-09) are open as V-25 and V-16; "reserved" with a note (V-10) was built as V-14
(0.8.0), the opened bottle (V-11) as V-22 (0.11.0). See `docs/roadmap.md`.

**Still excluded:** shelf plans and single bottles (R-02, R-07), barcode (EAN
often does not distinguish vintages; most frequent complaint), market values and Vivino, offline sync (B.6; not needed after E-10).
Reason for withdrawal and rating, excluded here on 2026-12-01 for lack of a consumption
history, came with E-13 and E-14 (B.8.7, B.8.8).

**Second comparison (2026-12-07):** `docs/feature-ideas.md` with proposals V-12 to V-25.
What is built and what is open is kept in `docs/roadmap.md`.

---

## Part C – Comparison with v0.02

| Topic in v0.02 | In 0.03 |
|:--|:--|
| F-01 to F-12, F-14, F-15, F-21, F-22, F-24 to F-26 | carried over (B.2–B.6) |
| F-13 local drinking-window rules, D4 | dropped; explicit window from text in stage 2, AI estimate stage 3 |
| F-16 to F-18 text import | carried over, but AI instead of a local parser (W-03) |
| F-19 fingerprints | dropped (P-08) |
| F-20 undo | simplified (P-07) |
| F-23 export/restore | carried over, pre-backup through `Store` (P-09) |
| R-08 no photo, no AI in the core | changed (W-01) |
| SQLite, executor, transaction modes, journal, fsync, schema migration | replaced by `Store` (P-02) |
| Epoch, `committed_version`, `outcome_unknown`, write lock | replaced by revision and simple error handling (P-03, P-06) |
| Spike A, B, C, D; gates N-A to N-U | replaced by spike S-1 and the acceptance in B.10 |
| D1–D8 | D1, D2, D6, D7 dropped with the simplification; D3 → B.5.5, D4 → E-07, D5 → E-02, D8 → P-09 |
| Tests T-01 to T-138 (with gaps) | renumbered: 28 tests stage 1, 10 tests stage 2 |
| Q-01 to Q-15 | in substance in B.4, B.7 and B.9; Q-13 carried over as SHOULD |
| "No HACS release", HACS P2 | Marketplace-compliant from stage 1 (W-02) |

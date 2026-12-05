# Spike S-1: label photos as AI Task attachments

As of: 2026-12-05 · Specification: B.7 (AI capture), B.8.3 (stage 2 contract) ·
Result: **way a works**, implemented in `attachments.py` and `media_source.py`

## Question

`ai_task.generate_data` takes `attachments` as media-source identifiers
(`{media_content_id, media_content_type}`). The panel sends one or two label photos
inside `analyze` (B.8.3); they exist only in memory. How do they reach the AI, and how
are they discarded afterwards?

## How `ai_task` resolves attachments

Read in the Home Assistant source of 2026.10.4 (test image) and 2026.11.3 (development
instance), `homeassistant/components/ai_task/task.py`, `_resolve_attachments`.

**2026.10:**

1. `media-source://camera/…` and `media-source://image/…` are special cases: the
   snapshot is fetched as bytes and written to a temporary file.
2. Every other media source is resolved with `media_source.async_resolve_media`. The
   result must carry a local file (`PlayMedia.path`); otherwise the call fails with
   "Only local attachments are currently supported". The URL is not used.

**2026.11** adds a new first step:

1. `media_source.async_get_media_image` asks the source for the image as bytes
   (`MediaSource.async_get_media_image`, default `None`). If it returns bytes,
   `ai_task` writes them to a temporary file of its own (`tempfile`, usually `/tmp`)
   and deletes that file only when the chat session is cleaned up. That happens at the
   earliest 5 minutes later (`CONVERSATION_TIMEOUT`). The cleanup is cancelled when
   Home Assistant stops, so the file can outlive a restart.
2. Otherwise it falls back to `async_resolve_media` and `PlayMedia.path`, as in 2026.10.

So `ai_task` always hands the providers a **path**. The providers read it themselves:
Ollama in an executor job (`_read_images`), OpenAI and Google with
`path.exists()` and `path.read_bytes()`. The MIME type comes from
`media_content_type`. Permission checks (`ai_task/permissions.py`) apply only to the
`camera` and `image` sources.

## Chosen way: a), media source with an in-memory file

`custom_components/wine_inventory/media_source.py` is a media-source platform of the
integration. `image_attachments(hass, images)` (`attachments.py`) does this per call:

- Each image goes into an anonymous in-memory file (`os.memfd_create`). Its path is
  `/proc/self/fd/<n>`, which works as a normal file path inside the Home Assistant
  process. Nothing is written to disk.
- Each image gets a random identifier (`secrets.token_urlsafe(32)`, 256 bits):
  `media-source://wine_inventory/<identifier>`. The media source resolves it to
  `PlayMedia(path=…)` only while the `async with` block runs.
- When the block ends (normally, on an error or on cancellation, for example the 60 s
  timeout), the identifiers are removed and the in-memory files are closed. The memory is
  freed, and the identifiers and paths no longer resolve.
- The media source does **not** implement `async_get_media_image`. Otherwise 2026.11
  would prefer it and write the photo to `/tmp` for at least 5 minutes, which breaks B.7
  ("discarded afterwards; nothing is stored").
- Media players get nothing (`target_media_player` set → `Unresolvable`), and there is
  no HTTP view. The media browser shows an empty "Wine Inventory" folder: Home Assistant
  lists every media-source platform at the root, and the integration cannot hide it.
- Hosts without `memfd` (not Linux; Home Assistant supports Linux only) fall back to a
  private temporary file (`tempfile.mkstemp`), deleted when the block ends. That is way
  b without local media.

Way a works on 2026.10 and on 2026.11 with the same code, so the minimum version in
`hacs.json` (2026.10.0) can stay. Way b (Tessvine: a file under local media, deleted
afterwards) was not needed. It would write the photo to disk, show it in the media
browser while it exists, and depend on a configured media directory.

**Known limit:** after the block a closed descriptor number can be reused by another
file. A provider that read the path again *after* the call could read a different file.
No provider does this; the chat log keeps the path only as metadata. Opening the path
inside the block is the only use.

**Tests** (`tests/test_attachments.py`, 8 cases): images reachable and correct inside
the block (also read twice); gone after the block, after an exception and after a
cancellation; identifiers random and at least 43 characters; no file written (in-memory
paths, `mkstemp` blocked, temporary directory unchanged); the fallback temporary file is
deleted; media players and browsing get nothing.

## End-to-end proof in the development instance

Development instance from `compose.yaml` (Home Assistant 2026.11.3), with the integration
mounted from the spike branch. A test-only probe component (not part of the repository)
called the real service `ai_task.generate_data` with attachments from
`image_attachments`. It measured the wall time of the whole block and checked after each
call that no identifier was left, the in-memory files were closed and no new file had
appeared in `/tmp`. All three checks passed in every run.

Labels: two synthetic JPEGs, 1,200 × 1,600 px, drawn with Pillow (fictional wine "Clos du
Pixel" 2019, "Domaine des Essais", Pays d'Oc, 750 ml; back label: red wine, "Merlot 60 %,
Syrah 40 %", "Best enjoyed from 2024 until 2030"), about 150 and 190 KB. A third image
with no label (sky, sun, grass) checks `is_wine_label`. The front label alone has no
wine type, grape or drinking window.

The instruction asked for the B.7 fields plus `is_wine_label`, "invent nothing", and a
drinking window only if it is on the label.

### Ollama AI Task (native Ollama integration)

Ollama 0.40.19 on the PC (AMD GPU, 20 GiB VRAM, model fully on the GPU), reached as
`http://host.docker.internal:11434`. Model `gemma4:26b-a4b-it-qat`.

Settings of the AI Task subentry that matter:

- **`think: false` must be set explicitly.** Without the option, HA sends no `think`, and
  gemma4 thinks by default: 750–1,600 output tokens per call, 33–59 s once loaded,
  instead of under 100 tokens.
- `num_ctx` 8,192 (default) is enough: one image is about 990 prompt tokens, two are
  about 1,820.
- `keep_alive` 300 s for the development instance. The default `-1` keeps 15 GB in VRAM
  forever.

Runtimes (wall time of `image_attachments` plus the service call; model loaded unless
noted):

| Structure | 1 image (front) | 2 images (front + back) | No label |
|:--|:--|:--|:--|
| thinking on (default), fields optional | 33–74 s; 89 s with model load | 33–59 s | 15 s |
| `think: false`, fields optional | 6.5–7.5 s | 13.0–13.7 s | 7.0 s |
| `think: false`, all fields required | 8.0–8.5 s; 23 s with model load | 15.2–16.0 s | 7.7 s |
| `think: false`, all required, numbers as text | 7.9–8.5 s | 16.1–16.3 s | 7.5 s |

The thinking runs shared the GPU with another client's requests, which forced model
reloads (about 30 s each), so their spread is large. Model loading alone is
15–35 s.

What was recognized:

- **Fields optional** (HA's default when `required` is not set): Ollama's JSON schema
  lists only required fields, and the model left out most keys. In every run name,
  producer, vintage and region were **missing**. Grape and window came from the back
  label when it was there. From the front label alone it **invented** a drinking window
  (2019–2029, 2021–2029, …) and once returned the nonsense number 2026914800000000.
- **All fields required:** all fields were recognized and stable: name, producer, vintage
  2019, 750 ml, Pays d'Oc. With the back label it also found red, "Merlot 60 %, Syrah 40 %"
  and 2024–2030. The forced numbers, however, made the model invent values: a window
  from the front label alone (2024–2029, 2021–2029, 2026–2031); for the non-label image
  `is_wine_label: false` with vintage 2026, window 2026–2026 and size 0. Once "red" came
  from the front label alone.
- **All required, numbers as text:** the best native result. Name, producer, vintage
  "2019", Pays d'Oc in every run; with the back label also red, the grapes and window
  "2024"–"2030". From the front label alone the window stayed **empty** (nothing invented).
  The non-label image gave `is_wine_label: false` and only empty strings (`non_vintage`, a
  boolean, came back `true`). Weak spots: the wine type from the front label alone was
  guessed ("red" twice, "other" once), and `bottle_size_ml` came back as "750 ml" or once as
  a stray ":" or ",". The server has to parse the digits and validate them (B.3) anyway.

### OpenAI AI Task pointed at the local Ollama (cloud code path)

The OpenAI integration (`openai_conversation`) has no base-URL option, but the openai SDK
reads the environment variable `OPENAI_BASE_URL`. `compose.yaml` now sets it to
`http://host.docker.internal:11434/v1` (development only). So the cloud code path runs
against Ollama's OpenAI-compatible API without a real key.

Setup:

- Config flow with the dummy key `dummy-local-ollama`: **accepted**. Validation only
  calls `models.list`, and Ollama's `/v1/models` checks no key. The entry comes with the
  default subentries (conversation, AI Task, evaluation, STT, TTS) for OpenAI model
  names that Ollama does not have. They fail if used; leave them unused or delete them.
- A second AI Task subentry with "recommended" off and model `gemma4:26b-a4b-it-qat`:
  **accepted** (free text, not checked against the list). Defaults otherwise:
  `max_tokens` 3,000, `temperature` 1.0, `top_p` 1.0, `store_responses` false. The model
  step offered `code_interpreter`, `service_tier`, `web_search`, `image_model`; all off
  or default.
- Entity: `ai_task.openai_via_ollama_ai_task`.

Request: the integration uses the Responses API (`POST /v1/responses`) with
`stream: true`, `text.format` `json_schema` with `strict: true`, the images as
`input_image` data URLs, and `store: false`, `service_tier: auto`,
`max_output_tokens`, `temperature`, `top_p`, `safety_identifier`, `prompt_cache_key`,
`prompt_cache_retention: 24h`. Ollama **accepted all of them**: no request was rejected.
`store`, `service_tier` and the prompt-cache fields have no visible effect. HA sends
`reasoning` only for OpenAI reasoning model names (`o…`, `gpt-5…`, `gpt-6…`), so
for gemma4 it is never sent and the model **thinks by default** (800–1,800 output
tokens). There is no option in the subentry to turn that off. No tools were sent, since
the task has no LLM API.

Ollama loads the model for `/v1` with its global context length (65,536 here) and for
the native API with `num_ctx` 8,192. Switching between the two entities therefore
reloads the model (15–40 s).

| Via | 1 image (front) | 2 images (front + back) | No label |
|:--|:--|:--|:--|
| OpenAI integration → Ollama `/v1` | 20.7–42.6 s; 50.2 s with model load | 34.0–38.0 s | 18.3 s |

Recognized: the best result of all variants. The strict schema makes every field
required and nullable. Front label: name "Clos du Pixel", producer "DOMAINE DES ESSAIS",
vintage 2019, 750 ml, Pays d'Oc, wine type, grape and window **null** (nothing
invented). Front + back: additionally red, "Merlot 60 %, Syrah 40 %", 2024–2030. No label:
`is_wine_label: false`, all fields null. The three repeats were identical except for the
spelling of the producer.

This entity can serve as the **fallback entity for T-37** in the development instance
(stop Ollama's native entity, or point the primary entity at a stopped server), and it
exercises the cloud code path (OpenAI integration, Responses API, strict schema, data URLs)
without a real key. It does **not** replace the test with a real cloud provider.

## Consequences for stage 2 (for the server and the specification)

- The server uses `image_attachments` as it is; no further code is needed for the photo
  path.
- **Structure:** mark every field `required: true`. Optional fields let the native Ollama
  entity drop most of the answer. Recommendation: ask for numbers (`vintage`,
  `bottle_size_ml`, `price_per_bottle`, `drink_from`, `drink_until`, `quantity`) as
  **text** ("digits only, empty if not on the label"), parse them on the server and treat
  an empty or unparsable value as unknown (`dropped`). Required number fields make the
  model invent numbers (windows, vintage 2026, size 0); optional fields make it drop name
  and producer. With "all required, numbers as text", native Ollama was as good as the
  strict OpenAI path on these labels and 2–5 times faster. Booleans (`is_wine_label`,
  `non_vintage`) stay booleans.
- The 60 s timeout (B.8.3) holds for native Ollama with `think: false` once the model is
  loaded. A cold model load (15–35 s) plus thinking can exceed it; the OpenAI path to
  Ollama with thinking needs 20–43 s. The user documentation should name
  `think: false` and a `keep_alive` that keeps the model loaded.
- The panel should not offer a photo when the entity lacks attachments; both entities
  here support them (`SUPPORT_ATTACHMENTS`).

## Open points

- **Cloud provider:** a real cloud entity (OpenAI, Anthropic, Google or OpenRouter) is
  still to be tested with the same probe. The user decides on a cloud key.
- **10 real labels:** recognition quality on real, photographed labels (curved, glare,
  decorative fonts) is still open, for Ollama and a cloud provider. The synthetic labels
  here are easy.
- HA versions after 2026.11: if `ai_task` ever stops falling back to `PlayMedia.path`,
  or starts copying from `path`, way a needs another look. The tests on the test image
  cover the media-source side only; `ai_task` itself cannot be set up there (`hassil`
  missing).

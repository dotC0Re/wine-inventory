# Privacy

Wine Inventory keeps your stock in Home Assistant. This page lists what leaves
it, when, and what a diagnostics file holds.

## The AI functions

Without an AI Task entity, nothing leaves Home Assistant. Each AI function sends
data to the chosen AI Task entity (and to the fallback entity if you accept it
after a failed request) only after you press its button. With a cloud entity
the data leaves your network. The integration stores and logs neither the
texts, photos and answers nor the prompts; logs carry exception types only.

- **From text and Photo:** the text you pasted, or the photos, exactly as you
  provide them; remove address and customer number from a text first. Nothing
  from your stock is added. Photos are scaled down in the browser, held in
  memory during the request and never written to disk.
- **Scan a bottle:** one photo of the front label, as for *Photo*. Finding the
  wine in your stock happens in Home Assistant afterwards; nothing from your
  stock is sent.
- **Complete with AI:** the known values of the wine in the editor (name,
  producer, vintage or "non-vintage", type, size, region, grape) plus the
  knowledge blocks (the WebSocket command can leave single blocks out):
  - up to 10 *other own entries* with the same name or producer (name,
    producer, vintage, type, region, grape, drinking window and its source);
  - the *stock countries*, up to three with the number of entries and their
    share, once at least 5 entries have a known country;
  - the style rules of thumb and a known producer name from the bundled lists;
  - up to 5 wine records and appellations from the optional local database file
    (source, producer, name, vintage, country, region, appellation, grape, type,
    drinking window and pairing of a wine record; name, country, grapes and
    types of an appellation).

  Never note, storage place, value, quantity, ID or tags.
- **What goes with …?:** your dish text (up to 500 characters) and, for up to
  300 wines that have at least one bottle that is not reserved, a reference,
  name, producer, vintage, type, region, grape and status. Never quantity,
  note, place or value.

*What shall we open?*, the serving hints and the stocktake use no AI and send
nothing.

Two things are outside the integration:

- With debug logging for `homeassistant.components.websocket_api` switched on,
  Home Assistant itself logs every incoming message, pasted texts and dishes
  included.
- The `ai_task` integration keeps the request in its in-memory chat log for a
  short time.

## Diagnostics

A diagnostics file is made only when you download it (Settings → Devices &
services → Wine Inventory → ⋮ → *Download diagnostics*). It holds only what a
bug report needs: the versions of the integration and Home Assistant, the data
format and the stored size, counts (wines, bottles, log entries, and how many
wines have a place, a value, a drinking window or a count), the limits, which
options are set (yes or no), the platform, state and photo support of the AI
Task entities, the cellar climate settings as numbers and states, the active
repair issue IDs, the integration's entities, the last 10 error codes since the
start and the load and save times.

It never holds names, producers, regions, grapes, notes, places, sources,
values, prices, ratings, user IDs, entry IDs or times, AI texts or photos.
Entity IDs are redacted. A new field stays out of the file until it is added to
an allowlist in `diagnostics.py`; a test with sentinel values checks this.

When you report a problem, do not post wine data, tokens or addresses, and no
debug logs of `homeassistant.components.websocket_api`: they contain purchase
texts.

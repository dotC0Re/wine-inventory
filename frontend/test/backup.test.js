// Restore of large exports (B.8.8): gzip and base64 in the browser, the
// limits, and the restore through the store against the in-memory server.

import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { gunzipSync } from "node:zlib";
import {
  MAX_COMPRESSED_FILE_BYTES,
  MAX_PAYLOAD_BYTES,
  MAX_RESTORE_BYTES,
  canCompress,
  gzipBase64,
  inspectExport,
  restoreFileLimit,
  restorePayload,
  toBase64,
} from "../src/backup.js";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import { errorText, toInventoryError } from "../src/errors.js";
import { STRINGS, translator } from "../src/i18n.js";
import { InventoryStore } from "../src/store.js";

globalThis.document = Object.assign(new EventTarget(), { visibilityState: "visible" });

test("base64 matches Node's, also for long and odd-sized input", () => {
  for (const length of [0, 1, 2, 3, 100, 0x8000 + 7, 200001]) {
    const bytes = Uint8Array.from({ length }, (_, index) => (index * 31 + 7) % 256);
    assert.equal(toBase64(bytes), Buffer.from(bytes).toString("base64"), String(length));
  }
});

test("gzip and base64 give back the same text, umlauts included", async () => {
  const text = JSON.stringify({ format_version: 4, wines: [{ name: "Spätburgunder Größe" }] });
  const encoded = await gzipBase64(text);
  assert.match(encoded, /^[A-Za-z0-9+/]+={0,2}$/);
  assert.equal(gunzipSync(Buffer.from(encoded, "base64")).toString("utf8"), text);
});

test("the file limit is 32 MiB with compression and 3 MiB without", () => {
  assert.equal(canCompress(), true);
  assert.equal(restoreFileLimit(true), 32 * 1024 * 1024);
  assert.equal(restoreFileLimit(false), 3 * 1024 * 1024);
  assert.equal(MAX_COMPRESSED_FILE_BYTES, 32 * 1024 * 1024);
  assert.equal(MAX_RESTORE_BYTES, 3 * 1024 * 1024);
});

test("the payload is json_gzip when compressing, json otherwise; too large is null", async () => {
  const text = JSON.stringify({ format_version: 4, wines: [] });
  const gzip = await restorePayload(text, true);
  assert.deepEqual(Object.keys(gzip), ["json_gzip"]);
  assert.deepEqual(await restorePayload(text, false), { json: text });
  const big = "x".repeat(MAX_RESTORE_BYTES + 1);
  assert.equal(await restorePayload(big, false), null);
  // Repetitive text compresses far below the payload limit.
  const compressed = await restorePayload(big, true);
  assert.ok(compressed.json_gzip.length < MAX_PAYLOAD_BYTES);
});

test("exports of formats 1 to 7 are recognised", () => {
  for (const version of [1, 2, 3, 4, 5, 6, 7]) {
    assert.deepEqual(inspectExport(JSON.stringify({ format_version: version, wines: [] })), {
      wines: 0,
      bottles: 0,
    });
  }
  assert.equal(inspectExport(JSON.stringify({ format_version: 8, wines: [] })), null);
});

test("the new restore errors have texts in both languages", () => {
  for (const lang of ["de", "en"]) {
    const t = translator(lang);
    for (const key of ["restore_payload_required", "restore_too_large", "restore_bad_encoding"]) {
      const error = toInventoryError({ code: "invalid_input", message: "x", translation_key: key });
      assert.equal(errorText(t, error), STRINGS[lang][`exc_${key}`], `${lang} ${key}`);
    }
    assert.equal(
      t("restore_too_large", { max: 32 }),
      lang === "de"
        ? "Die Datei ist zu groß (höchstens 32 MiB)."
        : "The file is too large (at most 32 MiB).",
    );
  }
});

test("a compressed export is restored through the store, history included", async () => {
  const server = new MockServer({ wines: [{ name: "Test", quantity: 3 }], year: 2026 });
  const connection = new MockConnection(server, { id: "me", is_admin: true }, { latency: 2 });
  const store = new InventoryStore(() => {});
  store.setHass({ connection });
  store.attach();
  await sleep(40);
  try {
    const wine = store.data.wines[0];
    await store.adjust(wine.id, -1, "Test", { reason: "gifted" });
    const { json } = await store.export();
    assert.equal(JSON.parse(json).format_version, 7);
    await store.adjust(wine.id, -2, "Test");
    const payload = await restorePayload(json, true);
    await store.restore(store.data.revision, payload);
    const restore = server.log.filter((message) => message.type === "wine_inventory/restore");
    assert.ok("json_gzip" in restore.at(-1));
    assert.ok(!("json" in restore.at(-1)));
    assert.equal(store.data.wines[0].quantity, 2);
    const { entries } = await store.history({});
    assert.deepEqual(
      entries.map((item) => item.reason),
      ["gifted"],
    );
    // A broken payload is refused with its own key.
    await assert.rejects(
      store.restore(store.data.revision, { json_gzip: "bm90IGd6aXA=" }),
      (error) => error.key === "restore_bad_encoding",
    );
  } finally {
    store.detach();
  }
});

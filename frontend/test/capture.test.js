import assert from "node:assert/strict";
import { test } from "node:test";
import {
  IMAGE_TARGET_BYTES,
  MAX_TEXT_CHARS,
  analyzePayload,
  base64Bytes,
  captureModes,
  drawTransform,
  entityName,
  fallbackOffer,
  nextQuality,
  normalizeTurns,
  scaledSize,
  textLength,
  textSendable,
} from "../src/capture.js";
import { InventoryError } from "../src/errors.js";

test("the capture buttons follow the settings", () => {
  assert.deepEqual(captureModes(null), { text: false, photo: false });
  assert.deepEqual(captureModes({ ai_entity: null, photo: { primary: true } }), {
    text: false,
    photo: false,
  });
  assert.deepEqual(captureModes({ ai_entity: "ai_task.a", photo: { primary: false } }), {
    text: true,
    photo: false,
  });
  assert.deepEqual(captureModes({ ai_entity: "ai_task.a", photo: { primary: true } }), {
    text: true,
    photo: true,
  });
});

test("text length counts characters as the server does", () => {
  assert.equal(textLength("Wein"), 4);
  assert.equal(textLength("🍷🍷"), 2);
  assert.equal(textSendable("   \n"), false);
  assert.equal(textSendable("a".repeat(MAX_TEXT_CHARS)), true);
  assert.equal(textSendable("a".repeat(MAX_TEXT_CHARS + 1)), false);
  // 65,536 emoji are 131,072 UTF-16 units but still within the limit.
  assert.equal(textSendable("🍷".repeat(MAX_TEXT_CHARS)), true);
});

test("photos are scaled to 1600 px on the long edge, never enlarged", () => {
  assert.deepEqual(scaledSize(4000, 3000), { width: 1600, height: 1200 });
  assert.deepEqual(scaledSize(3000, 4000), { width: 1200, height: 1600 });
  assert.deepEqual(scaledSize(800, 600), { width: 800, height: 600 });
  assert.deepEqual(scaledSize(4032, 3024), { width: 1600, height: 1200 });
  assert.deepEqual(scaledSize(10000, 3), { width: 1600, height: 1 });
});

test("a quarter turn swaps width and height", () => {
  assert.deepEqual(scaledSize(4000, 3000, 1), { width: 1200, height: 1600 });
  assert.deepEqual(scaledSize(4000, 3000, 2), { width: 1600, height: 1200 });
  assert.deepEqual(scaledSize(4000, 3000, -1), { width: 1200, height: 1600 });
  assert.equal(normalizeTurns(-1), 3);
  assert.equal(normalizeTurns(5), 1);
});

test("turning maps the image exactly onto the canvas", () => {
  const apply = ({ x, y, angle }, [px, py]) => [
    Math.round(x + px * Math.cos(angle) - py * Math.sin(angle)),
    Math.round(y + px * Math.sin(angle) + py * Math.cos(angle)),
  ];
  const [w, h] = [1600, 1200];
  for (const turns of [0, 1, 2, 3]) {
    const canvas = scaledSize(w, h, turns);
    const corners = [
      [0, 0],
      [w, 0],
      [0, h],
      [w, h],
    ].map((corner) => apply(drawTransform(w, h, turns), corner));
    const xs = corners.map(([x]) => x).sort((a, b) => a - b);
    const ys = corners.map(([, y]) => y).sort((a, b) => a - b);
    assert.deepEqual([xs[0], xs[3], ys[0], ys[3]], [0, canvas.width, 0, canvas.height], `${turns}`);
  }
  // Turned right, the top left corner of the photo ends up top right.
  assert.deepEqual(apply(drawTransform(w, h, 1), [0, 0]), [h, 0]);
});

test("base64 sizes and the steps down in quality", () => {
  assert.equal(base64Bytes(""), 0);
  assert.equal(base64Bytes(Buffer.from("abc").toString("base64")), 3);
  assert.equal(base64Bytes(Buffer.from("abcd").toString("base64")), 4);
  assert.equal(base64Bytes(Buffer.from("abcde").toString("base64")), 5);
  assert.equal(nextQuality(IMAGE_TARGET_BYTES, 0.85), null);
  assert.equal(nextQuality(IMAGE_TARGET_BYTES + 1, 0.85), 0.75);
  assert.equal(nextQuality(IMAGE_TARGET_BYTES + 1, 0.65), 0.5);
  assert.equal(nextQuality(IMAGE_TARGET_BYTES + 1, 0.5), null);
});

test("the fallback is offered only after ai_unavailable of the primary entity", () => {
  const settings = {
    ai_entity: "ai_task.local",
    ai_fallback_entity: "ai_task.cloud",
    photo: { primary: true, fallback: false },
  };
  const down = new InventoryError("ai_unavailable");
  const offer = (over) => fallbackOffer(settings, { kind: "text", attempt: "primary", error: down, ...over });
  assert.equal(offer({}), "ai_task.cloud");
  assert.equal(offer({ error: new InventoryError("ai_unavailable", "", { key: "ai_answer_unusable" }) }), "ai_task.cloud");
  assert.equal(offer({ attempt: "fallback" }), null);
  assert.equal(offer({ error: new InventoryError("invalid_input") }), null);
  assert.equal(offer({ kind: "photo" }), null, "the fallback cannot read photos");
  assert.equal(
    fallbackOffer({ ...settings, photo: { primary: true, fallback: true } }, { kind: "photo", attempt: "primary", error: down }),
    "ai_task.cloud",
  );
  assert.equal(
    fallbackOffer({ ...settings, ai_fallback_entity: null }, { kind: "text", attempt: "primary", error: down }),
    null,
  );
});

test("the analyze payload carries text or images and the entity choice", () => {
  assert.deepEqual(analyzePayload({ text: "6 x Riesling" }, "primary"), {
    text: "6 x Riesling",
    ai_entity: "primary",
  });
  assert.deepEqual(
    analyzePayload({ images: [{ mimeType: "image/jpeg", data: "AAAA", url: "blob:x" }] }, "fallback"),
    { images: [{ mime_type: "image/jpeg", data: "AAAA" }], ai_entity: "fallback" },
  );
});

test("an entity is named by its friendly name and ID", () => {
  const hass = { states: { "ai_task.cloud": { attributes: { friendly_name: "Cloud AI" } } } };
  assert.equal(entityName(hass, "ai_task.cloud"), "Cloud AI (ai_task.cloud)");
  assert.equal(entityName(hass, "ai_task.other"), "ai_task.other");
  assert.equal(entityName(undefined, "ai_task.other"), "ai_task.other");
});

// The shared contract cases (tests/fixtures/contract/*.json) against the stand-in
// server. The same files run against the real server in tests/test_contract.py;
// the format is described there.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { afterEach, beforeEach, test } from "node:test";
import { MockConnection, MockServer } from "../dev/mock-server.js";
import { startClock, stopClock, wait } from "./clock.js";

beforeEach(startClock);
afterEach(stopClock);

const DIR = new URL("../../tests/fixtures/contract/", import.meta.url);
const REFERENCE = "\\$\\{(\\w+)(?:([+-])(\\d+))?\\}";

/** Replace `${name}` references in a request or an expectation. */
function resolve(value, names) {
  if (Array.isArray(value)) return value.map((item) => resolve(item, names));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, resolve(item, names)]),
    );
  }
  if (typeof value !== "string") return value;
  const lookup = (name, sign, amount) => {
    const found = names[name];
    return sign ? found + Number(amount) * (sign === "+" ? 1 : -1) : found;
  };
  const whole = value.match(new RegExp(`^${REFERENCE}$`));
  if (whole) return lookup(whole[1], whole[2], whole[3]);
  return value.replace(new RegExp(REFERENCE, "g"), (_all, name, sign, amount) =>
    String(lookup(name, sign, amount)),
  );
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const TIMESTAMP = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:\d\d)$/;
const PLACEHOLDERS = {
  "<uuid>": (value) => typeof value === "string" && UUID.test(value),
  "<timestamp>": (value) =>
    typeof value === "string" && TIMESTAMP.test(value) && !Number.isNaN(Date.parse(value)),
  "<int>": Number.isInteger,
  "<number>": (value) => typeof value === "number",
  "<bool>": (value) => typeof value === "boolean",
  "<string>": (value) => typeof value === "string",
  "<list>": Array.isArray,
  "<any>": () => true,
};

/** Where the answer differs from the expectation, as a subset; null if it does not. */
function mismatch(expected, actual, path = "") {
  if (typeof expected === "string" && expected in PLACEHOLDERS) {
    return PLACEHOLDERS[expected](actual)
      ? null
      : `${path}: ${JSON.stringify(actual)} is not ${expected}`;
  }
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual) || actual.length !== expected.length) {
      return `${path}: ${JSON.stringify(actual)} is not a list of ${expected.length}`;
    }
    for (const [index, item] of expected.entries()) {
      const found = mismatch(item, actual[index], `${path}[${index}]`);
      if (found) return found;
    }
    return null;
  }
  if (expected && typeof expected === "object") {
    if (!actual || typeof actual !== "object" || Array.isArray(actual)) {
      return `${path}: ${JSON.stringify(actual)} is not an object`;
    }
    for (const [key, item] of Object.entries(expected)) {
      if (!(key in actual)) return `${path}.${key}: missing`;
      const found = mismatch(item, actual[key], `${path}.${key}`);
      if (found) return found;
    }
    return null;
  }
  return expected === actual
    ? null
    : `${path}: ${JSON.stringify(actual)} !== ${JSON.stringify(expected)}`;
}

const dig = (answer, path) => path.split(".").reduce((node, part) => node[part], answer);

const files = readdirSync(DIR)
  .filter((name) => name.endsWith(".json"))
  .sort();

test("there are contract cases", () => assert.ok(files.length > 0));

for (const file of files) {
  test(`the stand-in answers as the contract says: ${file}`, async () => {
    const server = new MockServer({ year: 2026 });
    const connection = new MockConnection(server, { id: "me", is_admin: true }, { latency: 0 });
    const events = [];
    const names = {};
    const { steps } = JSON.parse(readFileSync(new URL(file, DIR), "utf8"));
    for (const [index, step] of steps.entries()) {
      const { type, ...request } = resolve(step.send, names);
      const message = { type: `wine_inventory/${type}`, ...request };
      const where = `${file} step ${index + 1} (${type})`;
      const expect = step.expect ?? {};
      let answer;
      let error;
      try {
        if (type === "subscribe") {
          await connection.subscribeMessage((event) => events.push(event), message);
        } else {
          answer = await connection.sendMessagePromise(message);
        }
      } catch (failure) {
        error = failure;
      }
      await wait(5);
      if (expect.error) {
        assert.ok(error, `${where}: expected an error, got ${JSON.stringify(answer)}`);
        const actual = {
          code: error.code,
          translation_key: error.translation_key,
          translation_placeholders: error.translation_placeholders,
        };
        const found = mismatch(resolve(expect.error, names), actual);
        assert.equal(found, null, `${where}: ${found} (${JSON.stringify(error)})`);
      } else {
        assert.ok(!error, `${where}: ${JSON.stringify(error)}`);
        if ("result" in expect) {
          const found = mismatch(resolve(expect.result, names), answer);
          assert.equal(found, null, `${where}: ${found} (${JSON.stringify(answer)})`);
        }
        for (const [key, parts] of Object.entries(expect.result_contains ?? {})) {
          for (const part of parts) {
            assert.ok(answer[key].includes(part), `${where}: ${key} lacks ${JSON.stringify(part)}`);
          }
        }
        if (Number.isInteger(answer?.revision)) names.revision = answer.revision;
      }
      if (step.event) {
        assert.ok(events.length > 0, `${where}: no event`);
        const found = mismatch(resolve(step.event, names), events.at(-1));
        assert.equal(found, null, `${where}: ${found}`);
      }
      for (const [name, path] of Object.entries(step.bind ?? {})) names[name] = dig(answer, path);
    }
  });
}

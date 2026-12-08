// Tests for the menu keys of menu.js.

import assert from "node:assert/strict";
import { test } from "node:test";
import { menuKey } from "../src/menu.js";

const button = { classList: { contains: (name) => name === "menu-button" } };
const item = { classList: { contains: () => false } };
const items = ["a", "b", "c"];

test("on the menu button the arrows open the popup, Escape closes it", () => {
  assert.deepEqual(menuKey({ key: "ArrowDown", target: button }, items, -1, { open: false }), {
    prevent: true,
    open: "first",
  });
  assert.deepEqual(menuKey({ key: "ArrowUp", target: button }, items, -1, { open: false }), {
    prevent: true,
    open: "last",
  });
  assert.deepEqual(menuKey({ key: "ArrowDown", target: button }, items, -1, { open: true }), {
    prevent: true,
  });
  assert.deepEqual(menuKey({ key: "Escape", target: button }, items, -1, { open: true }), {
    prevent: true,
    close: { refocus: true },
  });
  assert.equal(menuKey({ key: "Escape", target: button }, items, -1, { open: false }), null);
  assert.equal(menuKey({ key: "a", target: button }, items, -1), null);
});

test("in the popup the arrows wrap and Home and End jump", () => {
  const key = (name, index) => menuKey({ key: name, target: item }, items, index);
  assert.deepEqual(key("ArrowDown", 0), { prevent: true, focus: 1 });
  assert.deepEqual(key("ArrowDown", 2), { prevent: true, focus: 0 });
  assert.deepEqual(key("ArrowUp", 0), { prevent: true, focus: 2 });
  assert.deepEqual(key("Home", 2), { prevent: true, focus: 0 });
  assert.deepEqual(key("End", 0), { prevent: true, focus: 2 });
});

test("in the popup Escape refocuses the button and Tab only closes", () => {
  const key = (name, index) => menuKey({ key: name, target: item }, items, index);
  assert.deepEqual(key("Escape", 1), { prevent: true, close: { refocus: true } });
  assert.deepEqual(key("Tab", 1), { prevent: false, close: { refocus: false } });
  assert.equal(key("x", 1), null);
});

test("a target that is no entry is ignored", () => {
  assert.equal(menuKey({ key: "ArrowDown", target: item }, items, -1), null);
});

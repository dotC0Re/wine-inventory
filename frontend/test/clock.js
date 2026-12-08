// A virtual clock for the tests that talk to the stand-in server.
//
// The server answers through setTimeout, and every real timer costs about
// 15 ms on Windows. Fake timers that advance one millisecond per turn of the
// event loop keep the same order and the same delays, only without waiting.

import { mock } from "node:test";

let running = false;

function advance() {
  if (!running) return;
  mock.timers.tick(1);
  setImmediate(advance);
}

/** Replace setTimeout with the virtual clock until stopClock(). */
export function startClock() {
  mock.timers.enable({ apis: ["setTimeout"] });
  running = true;
  setImmediate(advance);
}

/** Restore the real timers. */
export function stopClock() {
  running = false;
  mock.timers.reset();
}

/** Wait this many milliseconds of virtual time. */
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

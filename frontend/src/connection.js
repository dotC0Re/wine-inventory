// What the panel's store and the dashboard card share about the connection to
// Home Assistant: the command prefix, the subscription, the retry delays and
// the counter that drops answers of an ended session. No DOM access and no
// imports, so the card bundle takes only these few lines.

export const PREFIX = "wine_inventory/";
export const RETRY_DELAYS_MS = [2000, 5000, 10000, 30000];

/** Sends a command of the integration and resolves with its result. */
export function sendCommand(connection, command, payload = {}) {
  return connection.sendMessagePromise({ type: PREFIX + command, ...payload });
}

/**
 * Subscribes to the change events (B.8.1). Resubscribing is done by the
 * caller, after `ready`: after a restart of Home Assistant the integration may
 * not be ready yet, and that needs a retry. Resolves with the unsubscribe
 * function.
 */
export function subscribeChanges(connection, onEvent) {
  return connection.subscribeMessage(onEvent, { type: `${PREFIX}subscribe` }, { resubscribe: false });
}

/** Calls `unsubscribe` and ignores a failure: the connection is gone, and the subscription with it. */
export function release(unsubscribe) {
  Promise.resolve()
    .then(unsubscribe)
    .catch(() => {});
}

/**
 * Counts sessions; an answer that belongs to an older one is stale. A caller
 * reads `id` before it awaits and compares with `isCurrent` afterwards: if the
 * connection was lost or the panel detached meanwhile, the answer is ignored
 * rather than written into state that belongs to the new session.
 */
export class Session {
  constructor() {
    this.id = 0;
  }

  /** Ends the current session and starts the next one. */
  next() {
    this.id += 1;
  }

  isCurrent(id) {
    return id === this.id;
  }
}

/**
 * One pending retry with growing delays; the last delay repeats. The back-off
 * tops out at 30 s, so a server that is still starting is not hammered but is
 * found again soon after it is up.
 */
export class Retry {
  constructor(delays = RETRY_DELAYS_MS) {
    this._delays = delays;
    this._timer = null;
    this._count = 0;
  }

  /** Whether a retry is waiting. */
  get armed() {
    return this._timer !== null;
  }

  /** Runs `run` after the next delay; does nothing while a retry is waiting. */
  schedule(run) {
    if (this._timer) return;
    const delay = this._delays[Math.min(this._count, this._delays.length - 1)];
    this._count += 1;
    this._timer = setTimeout(() => {
      this._timer = null;
      run();
    }, delay);
  }

  /** Drops a waiting retry. */
  cancel() {
    clearTimeout(this._timer);
    this._timer = null;
  }

  /** The next retry starts with the shortest delay again. */
  reset() {
    this._count = 0;
  }
}

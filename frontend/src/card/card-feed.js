// What the dashboard card loads and how it keeps it up to date: the `list`
// result, a subscription for changes and a retry like the panel's store
// (F-161). No DOM access, so it can be tested without a browser.

import { today } from "../history.js";
import { nextDayDelay } from "../opened.js";
import { loadErrorKey } from "./card-logic.js";

const PREFIX = "wine_inventory/";
const DEFAULT_RETRY_DELAYS_MS = [2000, 5000, 10000, 30000];

export class CardFeed {
  /**
   * @param {{
   *   onData: (data: object) => void,
   *   onError: (key: string) => void,
   *   onReady?: () => void,
   *   retryDelays?: number[],
   *   getTimeZone?: () => (string | undefined),
   * }} handlers `onError` gets "not_loaded" or "load_failed"; `onReady` is
   *   called when the connection is back, before the data is loaded again;
   *   `getTimeZone` gives Home Assistant's time zone for the midnight timer
   */
  constructor({
    onData,
    onError,
    onReady = () => {},
    retryDelays = DEFAULT_RETRY_DELAYS_MS,
    getTimeZone = () => undefined,
  }) {
    this._getTimeZone = getTimeZone;
    this._day = "";
    this._dayTimer = null;
    this._onData = onData;
    this._onConnectionReady = onReady;
    this._onError = onError;
    this._retryDelays = retryDelays;
    this._connection = null;
    this._session = 0;
    this._loads = 0;
    this._unsubscribe = null;
    this._subscribing = false;
    this._retryTimer = null;
    this._retries = 0;
    this._onReady = () => {
      // The server forgot the subscription with the connection, and changes made
      // meanwhile sent no event: subscribe again and load.
      this._retries = 0;
      this._onConnectionReady();
      this._connect(this._session);
    };
    this._onDisconnected = () => {
      this._unsubscribe = null;
    };
  }

  get connection() {
    return this._connection;
  }

  start(connection) {
    this.stop();
    if (!connection) return;
    this._connection = connection;
    connection.addEventListener("ready", this._onReady);
    connection.addEventListener("disconnected", this._onDisconnected);
    this._connect(this._session);
    this._day = today(this._getTimeZone());
    this._armDayTimer();
  }

  /**
   * The server computes the statuses per local year and a new year sends no
   * event: at midnight the card loads again.
   */
  _armDayTimer() {
    clearTimeout(this._dayTimer);
    const session = this._session;
    this._dayTimer = setTimeout(() => {
      if (session !== this._session) return;
      const day = today(this._getTimeZone());
      if (day !== this._day) {
        this._day = day;
        this._load(session);
      }
      this._armDayTimer();
    }, nextDayDelay(this._getTimeZone()));
    this._dayTimer.unref?.();
  }

  stop() {
    clearTimeout(this._dayTimer);
    this._dayTimer = null;
    this._session += 1;
    if (this._unsubscribe) this._release(this._unsubscribe);
    this._unsubscribe = null;
    this._subscribing = false;
    clearTimeout(this._retryTimer);
    this._retryTimer = null;
    this._connection?.removeEventListener("ready", this._onReady);
    this._connection?.removeEventListener("disconnected", this._onDisconnected);
    this._connection = null;
  }

  /** Loads again, e.g. when the page becomes visible (a new year changes the status). */
  reload() {
    return this._load(this._session);
  }

  _connect(session) {
    this._subscribe(session);
    return this._load(session);
  }

  _release(unsubscribe) {
    Promise.resolve()
      .then(unsubscribe)
      .catch(() => {
        // The connection is gone, and the subscription with it.
      });
  }

  async _subscribe(session) {
    const connection = this._connection;
    if (!connection || this._unsubscribe || this._subscribing) return;
    this._subscribing = true;
    try {
      // Resubscribing is done here: after a restart of Home Assistant the
      // integration may not be ready yet, and that needs a retry.
      const unsubscribe = await connection.subscribeMessage(
        () => this._load(session),
        { type: `${PREFIX}subscribe` },
        { resubscribe: false },
      );
      if (session === this._session) this._unsubscribe = unsubscribe;
      else this._release(unsubscribe);
    } catch {
      if (session === this._session) this._scheduleRetry(session);
    } finally {
      if (session === this._session) this._subscribing = false;
    }
  }

  async _load(session) {
    if (session !== this._session || !this._connection) return;
    const load = ++this._loads;
    try {
      const data = await this._connection.sendMessagePromise({ type: `${PREFIX}list` });
      if (session !== this._session || load !== this._loads) return;
      if (this._unsubscribe) this._retries = 0;
      this._onData(data);
      // A subscription that failed meanwhile is tried again.
      if (!this._unsubscribe && !this._subscribing) this._scheduleRetry(session);
    } catch (error) {
      if (session !== this._session || load !== this._loads) return;
      this._onError(loadErrorKey(error));
      this._scheduleRetry(session);
    }
  }

  _scheduleRetry(session) {
    if (this._retryTimer || session !== this._session) return;
    const delay = this._retryDelays[Math.min(this._retries, this._retryDelays.length - 1)];
    this._retries += 1;
    this._retryTimer = setTimeout(() => {
      this._retryTimer = null;
      this._connect(session);
    }, delay);
  }
}

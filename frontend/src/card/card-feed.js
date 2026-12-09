// What the dashboard card loads and how it keeps it up to date: the `list`
// result, a subscription for changes and a retry like the panel's store
// (F-161). No DOM access, so it can be tested without a browser.
//
// Three guards keep late answers out, and each one covers a different race:
// the session (the card was stopped or got a new connection), the load counter
// (a newer `list` is on its way) and the attempt counter (a subscription that
// belongs to a dropped socket). Change one only together with its tests.

import { RETRY_DELAYS_MS, Retry, Session, release, sendCommand, subscribeChanges } from "../connection.js";
import { today } from "../dates.js";
import { nextDayDelay } from "../opened.js";
import { loadErrorKey } from "./card-logic.js";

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
    retryDelays = RETRY_DELAYS_MS,
    getTimeZone = () => undefined,
  }) {
    this._getTimeZone = getTimeZone;
    this._day = "";
    this._dayTimer = null;
    this._onData = onData;
    this._onConnectionReady = onReady;
    this._onError = onError;
    this._connection = null;
    // Ended by `stop()`, so every answer still in flight is recognised as stale.
    this._session = new Session();
    // Number of the newest `list` request; an older answer must not overwrite a newer one.
    this._loads = 0;
    this._unsubscribe = null;
    this._subscribing = false;
    // Counts subscription attempts: a socket that drops while `subscribe` is in
    // flight leaves that promise open, so a late answer must not count.
    this._attempt = 0;
    this._retry = new Retry(retryDelays);
    this._onReady = () => {
      // The server forgot the subscription with the connection, and changes made
      // meanwhile sent no event: subscribe again and load.
      this._retry.reset();
      this._onConnectionReady();
      this._connect(this._session.id);
    };
    this._onDisconnected = () => {
      this._unsubscribe = null;
      this._subscribing = false;
      this._attempt += 1;
    };
  }

  get connection() {
    return this._connection;
  }

  /**
   * Starts (or restarts) the feed on a connection. Calling it again first stops
   * the old feed, so the card can follow a new `hass.connection`. Without a
   * connection the feed stays stopped.
   */
  start(connection) {
    this.stop();
    if (!connection) return;
    this._connection = connection;
    connection.addEventListener("ready", this._onReady);
    connection.addEventListener("disconnected", this._onDisconnected);
    this._connect(this._session.id);
    this._day = today(this._getTimeZone());
    this._armDayTimer();
  }

  /**
   * The server computes the statuses per local year and a new year sends no
   * event: at midnight the card loads again. The timer re-arms itself after
   * every run, and `unref` keeps a Node test process from waiting for it.
   */
  _armDayTimer() {
    clearTimeout(this._dayTimer);
    const session = this._session.id;
    this._dayTimer = setTimeout(() => {
      if (!this._session.isCurrent(session)) return;
      const day = today(this._getTimeZone());
      if (day !== this._day) {
        this._day = day;
        this._load(session);
      }
      this._armDayTimer();
    }, nextDayDelay(this._getTimeZone()));
    this._dayTimer.unref?.();
  }

  /** Ends the session, so answers still in flight are dropped, and releases everything held. */
  stop() {
    clearTimeout(this._dayTimer);
    this._dayTimer = null;
    this._session.next();
    if (this._unsubscribe) release(this._unsubscribe);
    this._unsubscribe = null;
    this._subscribing = false;
    this._retry.cancel();
    this._connection?.removeEventListener("ready", this._onReady);
    this._connection?.removeEventListener("disconnected", this._onDisconnected);
    this._connection = null;
  }

  /** Loads again, e.g. when the page becomes visible (a new year changes the status). */
  reload() {
    return this._load(this._session.id);
  }

  _connect(session) {
    this._subscribe(session);
    return this._load(session);
  }

  /**
   * Subscribes once; `_subscribing` and `_unsubscribe` stop a second request.
   * A failure (the integration may not be ready after a restart of Home
   * Assistant) schedules a retry instead of resubscribing automatically.
   */
  async _subscribe(session) {
    const connection = this._connection;
    if (!connection || this._unsubscribe || this._subscribing) return;
    this._subscribing = true;
    const attempt = ++this._attempt;
    const current = () => this._session.isCurrent(session) && attempt === this._attempt;
    try {
      const unsubscribe = await subscribeChanges(connection, () => this._load(session));
      if (current()) this._unsubscribe = unsubscribe;
      else release(unsubscribe);
    } catch {
      if (current()) this._scheduleRetry(session);
    } finally {
      if (current()) this._subscribing = false;
    }
  }

  async _load(session) {
    if (!this._session.isCurrent(session) || !this._connection) return;
    const load = ++this._loads;
    try {
      const data = await sendCommand(this._connection, "list");
      if (!this._session.isCurrent(session) || load !== this._loads) return;
      // Only a working subscription proves the connection, so only then the delays start over.
      if (this._unsubscribe) this._retry.reset();
      this._onData(data);
      // A subscription that failed meanwhile is tried again.
      if (!this._unsubscribe && !this._subscribing) this._scheduleRetry(session);
    } catch (error) {
      if (!this._session.isCurrent(session) || load !== this._loads) return;
      this._onError(loadErrorKey(error));
      this._scheduleRetry(session);
    }
  }

  _scheduleRetry(session) {
    if (!this._session.isCurrent(session)) return;
    this._retry.schedule(() => this._connect(session));
  }
}

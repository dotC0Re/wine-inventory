// State shared by the panel and its dialogs: connection, inventory and the
// message shown after a change. Speaks the contract of spec B.8.1.
//
// There is no offline queue: while the connection is down, nothing is sent.

import { adjustFields, entryFields, originObject, plainSources } from "./acquisition.js";
import { plainClimate } from "./climate.js";
import { DEFAULT_REASON, sortEntries } from "./consumption.js";
import { InventoryError, toInventoryError, toLoadError } from "./errors.js";
import { today } from "./history.js";
import { nextDayDelay } from "./opened.js";

const PREFIX = "wine_inventory/";
const RETRY_DELAYS_MS = [2000, 5000, 10000, 30000];
const MESSAGE_MS = 10000;

/** `users` of `history` and `history_stats` (B.8.9): ID to name or null; the rest is dropped. */
function plainUsers(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(([, name]) => name === null || typeof name === "string"),
  );
}

export class InventoryStore {
  /** @param {() => void} onChange called after every state change */
  constructor(onChange) {
    this._onChange = onChange;

    /** Result of the last successful `list`, or null. */
    this.data = null;
    this.connected = false;
    /** True until a load has succeeded for the current connection. */
    this.stale = true;
    this.loadError = null;
    this.message = null;
    /** AI settings of stage 2 (B.8.3), or null while unknown or unavailable. */
    this.settings = null;
    /** Names for grape and region suggestions (B.8.6), or null until loaded. */
    this.vocabulary = null;
    /** The cellar climate's configuration (B.8.13), or null until it is loaded. */
    this.climate = null;

    this._hass = null;
    this._connection = null;
    this._active = false;
    this._session = 0;
    /** Counts lost connections; each one takes its subscriptions with it. */
    this._disconnects = 0;
    this._unsubscribe = null;
    this._subscribing = null;
    this._loading = null;
    this._loadAgain = false;
    this._retryTimer = null;
    this._retries = 0;
    this._messageTimer = null;
    this._messageId = 0;
    this._messageHeld = false;
    this._pending = new Map();
    this._vocabularyLoading = null;
    /** Sources for the suggestions of the origin fields (B.8.10), or null until loaded. */
    this.sources = null;
    this._sourcesFor = null;
    this._sourcesLoading = null;
    this._sourcesLoadingFor = null;

    this._onReady = () => {
      this._syncConnected(true);
    };
    this._onDisconnected = () => {
      this._syncConnected(false);
    };
    /** The local day (B.8.12), "" until attached; it moves at midnight and when the tab returns. */
    this.today = "";
    this._dayTimer = null;
    this._onVisibility = () => {
      if (document.visibilityState === "visible") this._tickDay();
      // Also picks up a new year, which changes the status but no revision.
      // The settings may have been changed in the options meanwhile.
      if (document.visibilityState === "visible" && this.connected) {
        this.refresh().then(() => Promise.all([this.loadSettings(), this.loadClimate()]));
      }
    };
  }

  /**
   * Home Assistant's time zone, in which the server counts days, months and
   * years of the history (F-47); undefined for the browser's own.
   */
  get timeZone() {
    const zone = this._hass?.config?.time_zone;
    return typeof zone === "string" && zone ? zone : undefined;
  }

  /** Whether write buttons may be used. */
  get writable() {
    return this.connected && !this.stale && this.data !== null;
  }

  // -------------------------------------------------------------------------
  // Lifecycle

  setHass(hass) {
    this._hass = hass;
    if (hass?.connection !== this._connection) {
      const wasActive = this._active;
      if (wasActive) this.detach();
      this._connection = hass?.connection ?? null;
      if (wasActive) this.attach();
      return;
    }
    if (this._active) this._syncConnected();
  }

  attach() {
    this._active = true;
    if (!this._connection) return;
    this._connection.addEventListener("ready", this._onReady);
    this._connection.addEventListener("disconnected", this._onDisconnected);
    document.addEventListener("visibilitychange", this._onVisibility);
    this.connected = false;
    this.stale = true;
    this._tickDay();
    this._syncConnected();
  }

  detach() {
    this._active = false;
    this._connection?.removeEventListener("ready", this._onReady);
    this._connection?.removeEventListener("disconnected", this._onDisconnected);
    document.removeEventListener("visibilitychange", this._onVisibility);
    clearTimeout(this._dayTimer);
    this._dayTimer = null;
    this._endSession({ unsubscribe: this.connected });
    this.connected = false;
    this.stale = true;
    this.clearMessage();
  }

  /**
   * Looks at the clock: opened bottles count whole local days, and a new day
   * is no change of the revision (like the Review's new day, F-92). Renders
   * again when the day has moved and sets the timer for the next midnight.
   */
  _tickDay() {
    clearTimeout(this._dayTimer);
    this._dayTimer = null;
    if (!this._active) return;
    const day = today(this.timeZone);
    if (day !== this.today) {
      const yearChanged = this.today !== "" && day.slice(0, 4) !== this.today.slice(0, 4);
      this.today = day;
      this._onChange();
      // The server computes the statuses per local year, and a new year sends
      // no event.
      if (yearChanged && this.connected) this.refresh();
    }
    this._dayTimer = setTimeout(() => this._tickDay(), nextDayDelay(this.timeZone));
    this._dayTimer.unref?.();
  }

  _syncConnected(fromEvent) {
    const connected =
      fromEvent ?? (this._connection.connected !== false && this._hass?.connected !== false);
    if (connected === this.connected) return;
    this.connected = connected;
    this.stale = true;
    if (connected) {
      this._retries = 0;
      this._start();
    } else {
      // The server forgot the subscription along with the connection.
      this._disconnects += 1;
      this._endSession({ unsubscribe: false });
    }
    this._onChange();
  }

  _endSession({ unsubscribe }) {
    this._session += 1;
    if (unsubscribe && this._unsubscribe) this._release(this._unsubscribe);
    this._unsubscribe = null;
    this._subscribing = null;
    this._loading = null;
    this._loadAgain = false;
    clearTimeout(this._retryTimer);
    this._retryTimer = null;
  }

  _release(unsubscribe) {
    Promise.resolve()
      .then(unsubscribe)
      .catch(() => {});
  }

  /** Subscribes first, so no change between the two calls is missed. */
  async _start() {
    const session = this._session;
    await this._subscribe();
    if (session !== this._session) return;
    await this.refresh();
    // Side by side: neither waits for the other.
    if (session === this._session) await Promise.all([this.loadSettings(), this.loadClimate()]);
  }

  /**
   * Loads the cellar climate's configuration (B.8.13): the entity IDs and
   * ranges; the live values come from `hass.states`. A failure, or a server
   * that does not know the command, means no climate block.
   */
  async loadClimate() {
    const session = this._session;
    let climate;
    try {
      climate = plainClimate(await this._send("climate"));
    } catch {
      climate = { configured: false };
    }
    if (session !== this._session) return;
    if (JSON.stringify(climate) === JSON.stringify(this.climate)) return;
    this.climate = climate;
    this._onChange();
  }

  /** Switches the climate warning on or off (needs booking permission); returns `on`. */
  async setClimateWarning(on) {
    const result = await this._send("climate_warning", { on: Boolean(on) });
    return result?.on === true;
  }

  /**
   * The recorder's history of the entities since `startMs`, as Home Assistant
   * answers: `{entity_id: [{lu, s}]}` (`minimal_response`, no attributes, every
   * change). The history integration is Home Assistant's own, so the command
   * has no prefix and a failure only means "no history".
   */
  async climateHistory(entityIds, startMs) {
    if (!this.connected) throw new InventoryError("offline");
    try {
      const result = await this._connection.sendMessagePromise({
        type: "history/history_during_period",
        start_time: new Date(startMs).toISOString(),
        entity_ids: entityIds,
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
      return result && typeof result === "object" ? result : {};
    } catch (error) {
      throw toInventoryError(error);
    }
  }

  /**
   * Loads the AI settings. Without them, or if the server does not know the
   * command, the panel offers no AI capture; manual capture is unaffected.
   */
  async loadSettings() {
    const session = this._session;
    let settings = null;
    try {
      settings = await this._send("settings");
    } catch {
      settings = null;
    }
    if (session !== this._session) return;
    if (JSON.stringify(settings) === JSON.stringify(this.settings)) return;
    this.settings = settings;
    this._onChange();
  }

  /**
   * Loads the grape and region names once per panel session (B.8.6) and
   * returns them, or null. A failure is ignored; the next call tries again.
   */
  loadVocabulary(language) {
    if (this.vocabulary) return Promise.resolve(this.vocabulary);
    if (this._vocabularyLoading) return this._vocabularyLoading;
    const request = this._send("vocabulary", { language })
      .then((result) => {
        const names = (list) =>
          Array.isArray(list) ? list.filter((name) => typeof name === "string") : [];
        this.vocabulary = { grapes: names(result?.grapes), regions: names(result?.regions) };
        return this.vocabulary;
      })
      .catch(() => null)
      .finally(() => {
        if (this._vocabularyLoading === request) this._vocabularyLoading = null;
      });
    this._vocabularyLoading = request;
    return request;
  }

  /**
   * Loads the sources of the acquisition log once per revision (B.8.10) and
   * returns them as {bought, gift, other}, or null. A failure is ignored.
   */
  loadSources() {
    const revision = this.data?.revision ?? null;
    if (this.sources && this._sourcesFor === revision) return Promise.resolve(this.sources);
    if (this._sourcesLoading && this._sourcesLoadingFor === revision) return this._sourcesLoading;
    this._sourcesLoadingFor = revision;
    const request = this._send("acquisition_sources")
      .then((result) => {
        // A request for a newer revision has started since: its answer counts.
        if (this._sourcesLoading !== request) return this.sources;
        this.sources = plainSources(result);
        this._sourcesFor = revision;
        return this.sources;
      })
      .catch(() => this.sources)
      .finally(() => {
        if (this._sourcesLoading === request) this._sourcesLoading = null;
      });
    this._sourcesLoading = request;
    return request;
  }

  _subscribe() {
    if (this._unsubscribe) return Promise.resolve();
    if (this._subscribing) return this._subscribing;
    const session = this._session;
    const disconnects = this._disconnects;
    const run = async () => {
      try {
        // Resubscribing is done here: after a restart of Home Assistant the
        // integration may not be ready yet, and that needs a retry.
        const unsubscribe = await this._connection.subscribeMessage(
          (event) => {
            if (session === this._session) this._onEvent(event);
          },
          { type: `${PREFIX}subscribe` },
          { resubscribe: false },
        );
        if (session === this._session) this._unsubscribe = unsubscribe;
        // The panel went away meanwhile, on a connection that still exists.
        else if (disconnects === this._disconnects) this._release(unsubscribe);
      } catch (error) {
        if (session !== this._session) return;
        this.loadError = toLoadError(error);
        this._scheduleRetry();
        this._onChange();
      } finally {
        if (session === this._session) this._subscribing = null;
      }
    };
    this._subscribing = run();
    return this._subscribing;
  }

  _onEvent(event) {
    if (event?.revision !== this.data?.revision) this.refresh();
  }

  _scheduleRetry() {
    if (this._retryTimer || !this.connected) return;
    const delay = RETRY_DELAYS_MS[Math.min(this._retries, RETRY_DELAYS_MS.length - 1)];
    this._retries += 1;
    this._retryTimer = setTimeout(() => {
      this._retryTimer = null;
      this._start();
    }, delay);
  }

  retry() {
    clearTimeout(this._retryTimer);
    this._retryTimer = null;
    this._retries = 0;
    this._start();
  }

  /**
   * Reloads the list. The returned promise resolves once a load that started
   * after this call has finished; it never rejects.
   */
  refresh() {
    if (!this.connected) return Promise.resolve();
    if (this._loading) {
      this._loadAgain = true;
      return this._loading;
    }
    const session = this._session;
    const run = async () => {
      do {
        this._loadAgain = false;
        try {
          const data = await this._send("list");
          if (session !== this._session) return;
          this.data = data;
          this.loadError = null;
          this.stale = false;
          if (this._unsubscribe) this._retries = 0;
        } catch (error) {
          if (session !== this._session) return;
          this.loadError = toLoadError(error);
          this._scheduleRetry();
        }
        this._onChange();
      } while (this._loadAgain);
      // Cleared in the same step as the last check, so no request gets lost.
      this._loading = null;
    };
    this._loading = run();
    return this._loading;
  }

  // -------------------------------------------------------------------------
  // Commands

  async _send(command, payload = {}) {
    if (!this.connected) throw new InventoryError("offline");
    try {
      return await this._connection.sendMessagePromise({ type: PREFIX + command, ...payload });
    } catch (error) {
      throw toInventoryError(error);
    }
  }

  /**
   * Sends a change and reloads before returning, also after a rejection, so a
   * conflict is shown against the current state.
   */
  async _change(command, payload) {
    try {
      const result = await this._send(command, payload);
      await this.refresh();
      return result;
    } catch (error) {
      if (error.code !== "offline" && error.code !== "connection_lost") await this.refresh();
      throw error;
    }
  }

  /** Bottles being removed from a wine whose result is not here yet. */
  pendingRemovals(wineId) {
    return this._pending.get(wineId) ?? 0;
  }

  /**
   * Relative booking. `label` names the wine in the message. A withdrawal may
   * carry a `reason` (drunk, gifted, other) and a `note` for the consumption
   * log (B.8.7); without them the server books "drunk". An addition may carry
   * an `origin` as parseOrigin gives it (B.8.10); without it the server books
   * "bought" without source and price.
   */
  async adjust(wineId, delta, label, { reason, note, origin } = {}) {
    const removal = delta < 0 ? -delta : 0;
    if (removal) {
      this._pending.set(wineId, this.pendingRemovals(wineId) + removal);
      this._onChange();
    }
    try {
      const payload = { wine_id: wineId, delta };
      if (removal && reason !== undefined) payload.reason = reason;
      if (removal && note !== undefined) payload.note = note;
      if (delta > 0 && origin) Object.assign(payload, adjustFields(origin));
      const result = await this._change("adjust", payload);
      const extra = {};
      if (removal && result?.consumption_id) {
        extra.wineId = wineId;
        extra.consumption = {
          id: result.consumption_id,
          // The server's time differs by the latency at most; the day is what counts.
          at: new Date().toISOString(),
          count: removal,
          reason: reason ?? DEFAULT_REASON,
          note: note ?? null,
          rating: null,
        };
      } else if (delta > 0 && result?.acquisition_id) {
        extra.wineId = wineId;
        extra.acquisition = {
          id: result.acquisition_id,
          at: origin?.at ?? new Date().toISOString(),
          count: delta,
          source_type: origin?.source_type ?? "bought",
          source: origin?.source ?? null,
          price_cents: origin?.price_cents ?? null,
          note: origin?.note ?? null,
          stock_neutral: false,
        };
      }
      this._showBooking(
        { key: delta > 0 ? "toast_added" : "toast_removed", count: Math.abs(delta) },
        result,
        label,
        extra,
      );
      return result;
    } finally {
      if (removal) {
        const left = this.pendingRemovals(wineId) - removal;
        if (left > 0) this._pending.set(wineId, left);
        else this._pending.delete(wineId);
        this._onChange();
      }
    }
  }

  /** The consumption log of one wine, newest first: {revision, entries}. */
  async loadConsumption(wineId) {
    const result = await this._send("consumption", { wine_id: wineId });
    return {
      revision: result?.revision,
      entries: sortEntries(Array.isArray(result?.entries) ? result.entries : []),
    };
  }

  /** The acquisition log of one wine, newest first: {revision, entries} (B.8.10). */
  async loadAcquisitions(wineId) {
    const result = await this._send("acquisitions", { wine_id: wineId });
    return {
      revision: result?.revision,
      entries: sortEntries(Array.isArray(result?.entries) ? result.entries : []),
    };
  }

  /**
   * One page of the history (B.8.8): `filters` as built by historyFilters,
   * `before` the ID of the last entry shown, `limit` the page size.
   */
  async history(filters, { before, limit } = {}) {
    const payload = { ...filters };
    if (before) payload.before = before;
    if (limit !== undefined) payload.limit = limit;
    const result = await this._send("history", payload);
    return {
      revision: result?.revision,
      entries: Array.isArray(result?.entries) ? result.entries : [],
      next: typeof result?.next === "string" ? result.next : null,
      totals: result?.totals ?? null,
      years: Array.isArray(result?.years) ? result.years : [],
      months: Array.isArray(result?.months) ? result.months : null,
      users: plainUsers(result?.users),
    };
  }

  /**
   * The consumption of a period (B.8.9 revision): `range` is {start, end}
   * as periodRange builds it, {} for all time. Lists the server leaves out
   * come back empty; `runway`, `months` and the average may be null.
   */
  async historyStats(range = {}) {
    const payload = {};
    if (range?.start) payload.start = range.start;
    if (range?.end) payload.end = range.end;
    const result = await this._send("history_stats", payload);
    const list = (value) => (Array.isArray(value) ? value : []);
    return {
      revision: result?.revision,
      start: typeof result?.start === "string" ? result.start : null,
      end: typeof result?.end === "string" ? result.end : null,
      months: Array.isArray(result?.months) ? result.months : null,
      totals: result?.totals ?? null,
      by_type: list(result?.by_type),
      top_regions: list(result?.top_regions),
      top_grapes: list(result?.top_grapes),
      top_producers: list(result?.top_producers),
      best_rated: list(result?.best_rated),
      average_value_cents: Number.isInteger(result?.average_value_cents)
        ? result.average_value_cents
        : null,
      by_user: list(result?.by_user),
      users: plainUsers(result?.users),
      runway: result?.runway ?? null,
      additions: result?.additions ?? null,
    };
  }

  /**
   * The local years with entries of either log (B.8.8 `years`, B.8.10),
   * newest first, for the period choice of the Review: the years of the
   * withdrawals and those of the additions (F-159). Two small `history`
   * requests per revision; without the additions (an older server) the years
   * of the withdrawals alone.
   */
  async historyYears() {
    const revision = this.data?.revision;
    if (this._years && this._years.revision === revision) return this._years.years;
    const [out, added] = await Promise.all([
      this.history({}, { limit: 1 }),
      this.history({ direction: "in" }, { limit: 1 }).catch(() => ({ years: [] })),
    ]);
    const years = [...new Set([...out.years, ...added.years])]
      .filter(Number.isInteger)
      .sort((a, b) => b - a);
    this._years = { revision, years };
    return years;
  }

  /** The filtered history as CSV (H3): {filename, csv}. Changes nothing. */
  async historyCsv(filters, language) {
    return this._send("history_csv", { ...filters, language: language === "de" ? "de" : "en" });
  }

  /**
   * Changes reason and note of a log entry, and its time (`at`) and rating
   * when given (B.8.8). If the toast still shows the withdrawal of that entry,
   * it follows along and keeps its Undo, which the server moves to the new
   * revision.
   */
  async updateConsumption(revision, entryId, reason, note, { at, rating } = {}) {
    const payload = { revision, entry_id: entryId, reason, note };
    if (at !== undefined) payload.at = at;
    if (rating !== undefined) payload.rating = rating;
    const result = await this._change("consumption_update", payload);
    const message = this.message;
    if (message?.consumption?.id === entryId && message.undoRevision !== undefined) {
      this.message = {
        ...message,
        undoRevision: result.revision,
        consumption: {
          ...message.consumption,
          reason,
          note,
          ...(at !== undefined ? { at } : {}),
          ...(rating !== undefined ? { rating } : {}),
        },
        params: { ...message.params, reason },
      };
      this._onChange();
    }
    return result;
  }

  /** Removes a log entry; the stock stays as it is. Ends the undo of its withdrawal. */
  async deleteConsumption(revision, entryId) {
    const result = await this._change("consumption_delete", { revision, entry_id: entryId });
    if (this.message?.consumption?.id === entryId) this.clearMessage();
    return result;
  }

  /**
   * Changes an entry of the acquisition log (B.8.10): `origin` as parseOrigin
   * gives it; source, price and note clear when null, `at` stays when missing.
   * If the toast still shows the addition of that entry, it follows along and
   * keeps its Undo, which the server moves to the new revision.
   */
  async updateAcquisition(revision, entryId, origin) {
    const before = this.data?.revision;
    const result = await this._change("acquisition_update", {
      revision,
      entry_id: entryId,
      ...entryFields(origin),
    });
    const message = this.message;
    if (message?.acquisition?.id === entryId && message.undoRevision !== undefined) {
      this.message = {
        ...message,
        undoRevision: result.revision,
        acquisition: { ...message.acquisition, ...entryFields(origin) },
      };
      this._onChange();
    } else if (
      isImportMessage(message) &&
      message.undoRevision === before &&
      message.acquisitionIds?.includes(entryId)
    ) {
      // The server moves the undo of an import along for an entry of the
      // import itself (F-108).
      this.message = { ...message, undoRevision: result.revision };
      this._onChange();
    } else if (isImportMessage(message)) {
      // Any other entry leaves the Undo out of date at once (F-162, review
      // 0122 M-8); an older server sends no IDs, so the Undo ends as well.
      this.clearMessage();
    }
    return result;
  }

  /** Removes an entry of the acquisition log; the stock stays. Ends the undo of its addition. */
  async deleteAcquisition(revision, entryId) {
    const result = await this._change("acquisition_delete", { revision, entry_id: entryId });
    // The undo of an import ends with any of its entries (F-108, F-162).
    if (this.message?.acquisition?.id === entryId || isImportMessage(this.message)) {
      this.clearMessage();
    }
    return result;
  }

  /**
   * Records the origin of `count` bottles already in stock (B.8.10); the stock
   * does not change. `origin` as parseOrigin gives it.
   */
  async addAcquisition(revision, wineId, count, origin, label) {
    const result = await this._change("acquisition_add", {
      revision,
      wine_id: wineId,
      count,
      ...entryFields(origin),
    });
    this.showMessage({ key: "toast_origin_recorded", params: { wine: label } });
    return result;
  }

  /**
   * Opens a bottle (B.8.12): by default one bottle leaves the stock as an
   * ordinary withdrawal "drunk" and the record is written in the same revision;
   * `withdraw: false` records only ("Mark as open"). `fields` as
   * parseOpenedForm gives them: `preservation`, `note`, `opened_at`. Offers
   * Undo, which removes the record and puts a withdrawn bottle back.
   */
  async open(wineId, label, { withdraw = true, ...fields } = {}) {
    const result = await this._change("open", { wine_id: wineId, withdraw, ...fields });
    const extra = { wineId, opened: { id: result?.opened_id ?? null } };
    if (withdraw && result?.consumption_id) {
      extra.consumption = {
        id: result.consumption_id,
        at: new Date().toISOString(),
        count: 1,
        reason: DEFAULT_REASON,
        note: null,
        rating: null,
      };
    }
    this._showBooking({ key: withdraw ? "toast_opened" : "toast_marked_open" }, result, label, extra);
    return result;
  }

  /**
   * Changes an open record (B.8.12): `fields` as parseOpenedForm gives them;
   * a missing `note` clears it, a missing `opened_at` keeps the day. If the
   * toast still shows the opening, it follows along and keeps its Undo, which
   * the server moves to the new revision.
   */
  async updateOpened(revision, entryId, fields) {
    const result = await this._change("opened_update", {
      revision,
      entry_id: entryId,
      ...fields,
    });
    const message = this.message;
    if (message?.opened?.id === entryId && message.undoRevision !== undefined) {
      this.message = { ...message, undoRevision: result.revision };
      this._onChange();
    }
    return result;
  }

  /** Ends an open record; the stock stays (B.8.12). Ends the undo of its opening. */
  async finishOpened(revision, entryId, label) {
    const result = await this._change("opened_finish", { revision, entry_id: entryId });
    if (this.message?.opened?.id === entryId) this.clearMessage();
    this.showMessage({ key: "toast_finished", params: { wine: label } });
    return result;
  }

  /** Renames a tag on every wine, catalog and archive; an existing name merges (B.8.12). */
  async renameTag(revision, from, to) {
    const result = await this._change("tag_rename", { revision, from, to });
    this.showMessage({ key: "toast_tag_renamed", params: { from, to } });
    return result;
  }

  /** Removes a tag from every wine, catalog and archive; the wines stay (B.8.12). */
  async deleteTag(revision, tag) {
    const result = await this._change("tag_delete", { revision, tag });
    this.showMessage({ key: "toast_tag_deleted", params: { tag } });
    return result;
  }

  async setQuantity(revision, wineId, quantity, label) {
    const result = await this._change("set_quantity", { revision, wine_id: wineId, quantity });
    this._showBooking({ key: "toast_set" }, result, label);
    return result;
  }

  async create(wine, { confirmDuplicate = false, origin = null } = {}) {
    const object = originObject(origin);
    const result = await this._change("create", {
      wine,
      ...(object ? { origin: object } : {}),
      ...(confirmDuplicate ? { confirm_duplicate: true } : {}),
    });
    this.showMessage({
      key: "toast_created",
      params: { wine: wineLabel(wine) },
      bottles: wine.quantity,
    });
    return result;
  }

  async save(revision, wineId, fields, label, { confirmDuplicate = false } = {}) {
    const result = await this._change("save", {
      revision,
      wine_id: wineId,
      fields,
      ...(confirmDuplicate ? { confirm_duplicate: true } : {}),
    });
    this.showMessage({ key: "toast_saved", params: { wine: label } });
    return result;
  }

  /**
   * Deletes an empty wine. A wine with a history is moved out of the catalog and
   * keeps its entries (`archived`), unless `withHistory` removes them too (B.8.8).
   */
  async delete(revision, wineId, label, { withHistory = false } = {}) {
    const result = await this._change("delete", {
      revision,
      wine_id: wineId,
      ...(withHistory ? { with_history: true } : {}),
    });
    this.showMessage({
      key: result.archived ? "toast_archived" : "toast_deleted",
      params: { wine: label },
    });
    return result;
  }

  /**
   * Asks the AI for suggestions (B.8.3). Changes nothing; the result is only a
   * suggestion for the preview. `payload` holds `text` or `images` and
   * `ai_entity`.
   */
  async analyze(payload) {
    return this._send("analyze", payload);
  }

  /**
   * Asks the AI for supplementary data of one wine (B.8.4). Changes nothing;
   * the editor offers the suggestions for its form.
   */
  async enrich(payload) {
    return this._send("enrich", payload);
  }

  /** Asks the AI which wines in stock go with a dish (B.8.4). Changes nothing. */
  async pair(payload) {
    return this._send("pair", payload);
  }

  /** Imports the confirmed items in one change; offers undo like a booking. */
  async importItems(items, bottles) {
    const result = await this._change("import", { items });
    this._showBooking({ key: "toast_imported", count: items.length }, result, undefined, {
      bottles,
      // The entries the import wrote: only an edit of one of them keeps its
      // Undo (F-108). A server before 0.12.3 does not send them.
      acquisitionIds: Array.isArray(result?.acquisition_ids) ? result.acquisition_ids : null,
    });
    return result;
  }

  async undo(booking) {
    this.clearMessage();
    try {
      const result = await this._change("undo", { revision: booking.undoRevision });
      if (result?.imported) {
        this.showMessage({ key: "toast_import_undone" });
        return;
      }
      this.showMessage({
        key: "toast_undone",
        params: { wine: booking.params.wine, stock: result.quantity },
      });
    } catch (error) {
      this.showError(error, booking.params.wine);
    }
  }

  async export() {
    return this._send("export");
  }

  /**
   * Replaces the inventory. `payload` is `{json}` or `{json_gzip}` (B.8.8); a
   * string is sent as `json`.
   */
  async restore(revision, payload) {
    const content = typeof payload === "string" ? { json: payload } : payload;
    const result = await this._change("restore", { revision, ...content, confirmed: true });
    this.showMessage({ key: "toast_restored" });
    return result;
  }

  // -------------------------------------------------------------------------
  // Message after a change

  _showBooking({ key, count }, result, label, extra = {}) {
    // Results of quick taps must not replace the newest booking with an older one.
    if (this.message?.undoRevision > result.revision) return;
    this.showMessage({
      key,
      count,
      params: {
        wine: label,
        stock: result.quantity,
        ...(key === "toast_removed"
          ? { reason: extra.consumption?.reason ?? DEFAULT_REASON }
          : {}),
      },
      undoRevision: result.revision,
      ...extra,
    });
  }

  showError(error, wine) {
    this.showMessage({ error: toInventoryError(error), params: { wine } });
  }

  showMessage(message) {
    this._messageId += 1;
    this.message = { id: this._messageId, ...message };
    this._messageHeld = false;
    this._armMessageTimer();
    this._onChange();
  }

  clearMessage() {
    clearTimeout(this._messageTimer);
    if (this.message === null) return;
    this.message = null;
    this._onChange();
  }

  /** Keeps the message while the pointer or the keyboard focus is on it. */
  holdMessage(held) {
    this._messageHeld = held;
    this._armMessageTimer();
  }

  _armMessageTimer() {
    clearTimeout(this._messageTimer);
    if (this.message && !this._messageHeld) {
      this._messageTimer = setTimeout(() => this.clearMessage(), MESSAGE_MS);
    }
  }
}

/** Whether the message is the toast of an import that still offers Undo. */
function isImportMessage(message) {
  return message?.key === "toast_imported" && message.undoRevision !== undefined;
}

/**
 * What the Reason and Origin dialogs open with from a toast: the entry built at
 * booking time and the revision of that booking, so that any change since gives
 * `conflict` and the dialog reloads the entry (B.4).
 */
export function toastEntryPayload(message, field) {
  return { entry: message[field], revision: message.undoRevision };
}

/** Short name of a wine for messages and button labels. */
export function wineLabel(wine) {
  return wine.vintage ? `${wine.name} ${wine.vintage}` : wine.name;
}

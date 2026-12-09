// The preview of an AI result and the payload of `import` (spec B.7, B.8.3).
// Each suggestion becomes an entry: an editable form plus the choice between
// adding to an existing wine and creating a new one. No DOM access.

import { emptyOrigin, originObject } from "./acquisition.js";
import { isDay, today } from "./dates.js";
import { findDuplicates, findSimilar, identityKey } from "./identity.js";
import { emptyForm, formFromWine, parseForm } from "./wine-form.js";

// Both as in `model.py` (`MAX_IMPORT_ITEMS`, `MAX_QUANTITY`); the server
// refuses an import above them as a whole, so the preview checks first.
export const MAX_IMPORT_ITEMS = 100;
const MAX_QUANTITY = 1000;

/** A suggested wine with every stored field, defaults where it has none. */
export function completeWine(wine) {
  return {
    name: "",
    producer: null,
    vintage: null,
    vintage_kind: "unknown",
    wine_type: "unknown",
    bottle_size_ml: 750,
    value_cents: null,
    drink_from: null,
    drink_until: null,
    maturity_source: "unknown",
    region: null,
    grape: null,
    note: null,
    location: null,
    ...wine,
  };
}

/**
 * The origin block of the preview (B.8.10): {form, read}. The form is filled
 * from the first item with a `shop` and the first with an `order_date`;
 * `read` says that the text named at least one. A photo names none, whatever a
 * server sent (`kind` "photo", F-153), and the fields stay empty (the day is
 * today).
 */
export function importOriginDefaults(items, timeZone, now = new Date(), kind = "text") {
  const list = kind === "photo" ? [] : Array.isArray(items) ? items : [];
  const shop = list.find((item) => typeof item?.shop === "string" && item.shop.trim() !== "")?.shop;
  const date = list.find(
    (item) => typeof item?.order_date === "string" && isDay(item.order_date),
  )?.order_date;
  const form = emptyOrigin(date ?? today(timeZone, now));
  if (shop) form.source = shop.trim();
  return { form, read: Boolean(shop || date) };
}

/**
 * The `origin` of one import item: the shared type, source and date with the
 * item's own price (its `value_cents`), only for bought bottles. Null when it
 * would be the default, so that nothing is sent (B.8.10).
 */
export function itemOrigin(shared, priceCents) {
  if (!shared) return null;
  const price = shared.source_type === "bought" && Number.isInteger(priceCents) ? priceCents : null;
  return originObject({ ...shared, price_cents: price });
}

/** Field names of the AI structure (B.7) and the form field that shows each. */
const DROPPED_FIELDS = {
  name: "name",
  producer: "producer",
  vintage: "vintage",
  non_vintage: "vintageKind",
  vintage_kind: "vintageKind",
  wine_type: "wineType",
  bottle_size_ml: "size",
  quantity: "quantity",
  price_per_bottle: "value",
  value_cents: "value",
  region: "region",
  grape: "grape",
  drink_from: "drinkFrom",
  drink_until: "drinkUntil",
};

/** Form fields to mark as "not recognised" for the names in `dropped`. */
export function droppedFormFields(dropped) {
  const fields = new Set();
  for (const name of Array.isArray(dropped) ? dropped : []) {
    const field = DROPPED_FIELDS[name];
    if (field) fields.add(field);
  }
  return fields;
}

/**
 * One entry of the preview. An item with a match is preselected as an addition
 * to that wine (B.7, HomeCave idea), otherwise as a new wine.
 */
export function entryFromItem(item, key, wines, lang) {
  const base = completeWine(item.wine);
  const quantity = Number.isInteger(item.quantity) ? item.quantity : 1;
  const target = wines.find((wine) => wine.id === item.match_wine_id) ?? null;
  return {
    key,
    base,
    form: { ...emptyForm(), ...formFromWine(base, lang), quantity: String(quantity) },
    dropped: droppedFormFields(item.dropped),
    mode: target ? "add" : "new",
    targetId: target?.id ?? null,
    // A tolerant match (accents, "Weingut", no vintage read) is only a guess:
    // the preview asks the user to check it. Older servers send no kind.
    similarId: target && item.match_kind === "similar" ? target.id : null,
    overwrite: false,
  };
}

/**
 * The hint under "Where the bottles go": the preselected wine is only similar,
 * or a new wine is chosen while similar wines exist. Null for none.
 */
export function choiceHint(entry, candidates) {
  if (entry.mode === "add") {
    return entry.similarId && entry.similarId === entry.targetId ? "import_similar_match" : null;
  }
  return candidates.length ? "import_similar_exists" : null;
}

/** Validates the form of an entry; see parseForm. */
export function parseEntry(entry) {
  return parseForm(entry.form, { withQuantity: true, baseWine: entry.base });
}

/**
 * Wines an entry can be added to: the chosen one, exact duplicates by the rule
 * of B.5.2, then similar wines from the search of the add dialog.
 */
export function targetCandidates(entry, wines, limit = 8) {
  const { fields } = parseEntry(entry);
  const result = [];
  const add = (wine) => {
    if (wine && !result.includes(wine)) result.push(wine);
  };
  add(wines.find((wine) => wine.id === entry.targetId));
  if (fields.bottle_size_ml !== null) {
    for (const wine of findDuplicates(wines, fields)) add(wine);
  }
  const similar = findSimilar(
    wines,
    { name: entry.form.name, producer: entry.form.producer, vintage: fields.vintage },
    limit,
  );
  for (const wine of similar) add(wine);
  return result.slice(0, limit);
}

/**
 * Master data that an addition with "overwrite" switched on sends along. Only
 * recognised values that differ: an unknown value never replaces a known one
 * (B.5.4), and the identity (name, producer, vintage, size) stays, so that
 * the wine remains the one the bottles are added to.
 */
export function overwriteFields(target, fields) {
  const result = {};
  if (fields.wine_type !== "unknown" && fields.wine_type !== target.wine_type) {
    result.wine_type = fields.wine_type;
  }
  if (fields.value_cents !== null && fields.value_cents !== target.value_cents) {
    result.value_cents = fields.value_cents;
  }
  if (
    fields.drink_from !== null &&
    (fields.drink_from !== target.drink_from || fields.drink_until !== target.drink_until)
  ) {
    result.drink_from = fields.drink_from;
    result.drink_until = fields.drink_until;
    result.maturity_source = fields.maturity_source;
  }
  for (const key of ["region", "grape"]) {
    if (fields[key] !== null && fields[key] !== target[key]) result[key] = fields[key];
  }
  return result;
}

/**
 * Turns new entries that match an existing wine into additions to it, since
 * `import` rejects such a duplicate. Returns the entries and the keys changed.
 */
export function resolveDuplicates(entries, wines) {
  const changed = [];
  const result = entries.map((entry) => {
    if (entry.mode !== "new") return entry;
    const { fields, errors } = parseEntry(entry);
    if (errors.name || errors.vintage || errors.customSize) return entry;
    const [match] = findDuplicates(wines, fields);
    if (!match) return entry;
    changed.push(entry.key);
    return { ...entry, mode: "add", targetId: match.id, overwrite: false };
  });
  return { entries: result, changed };
}

/**
 * Builds the payload of `import` from the entries. Returns {items, keys,
 * problems}: `keys` gives the entry of each item, so that the item number in a
 * server error (counted from 1) can be traced back; `problems` maps entry keys
 * to {fields, entry} with message keys. Nothing is sent while there are any.
 * `origin` is the shared origin as parseOrigin gives it, or null (B.8.10).
 */
export function buildImport(entries, wines, origin = null) {
  const items = [];
  const keys = [];
  const problems = new Map();
  const newKeys = new Map();
  const added = new Map();
  const problem = (key, fields, entryError = null) => {
    if (Object.keys(fields).length || entryError) problems.set(key, { fields, entry: entryError });
  };

  entries.forEach((entry, index) => {
    const { fields, quantity, errors } = parseEntry(entry);
    if (entry.mode === "add") {
      const target = wines.find((wine) => wine.id === entry.targetId);
      const quantityError = errors.quantity ? { quantity: errors.quantity } : {};
      if (!target) {
        problem(entry.key, quantityError, { key: "import_target_missing" });
        return;
      }
      const total = (added.get(target.id) ?? target.quantity) + (quantity ?? 0);
      added.set(target.id, total);
      if (entry.overwrite && Object.keys(errors).length) {
        problem(entry.key, errors);
        return;
      }
      // The price is also the purchase price of the addition (B.8.10).
      if (origin?.source_type === "bought" && errors.value) {
        problem(entry.key, { ...quantityError, value: errors.value });
        return;
      }
      if (errors.quantity) {
        problem(entry.key, quantityError);
        return;
      }
      if (total > MAX_QUANTITY) {
        problem(entry.key, {}, { key: "import_too_many", params: { maximum: MAX_QUANTITY } });
        return;
      }
      const changes = entry.overwrite ? overwriteFields(target, fields) : {};
      const addedOrigin = itemOrigin(origin, fields?.value_cents);
      items.push({
        wine_id: target.id,
        add: quantity,
        ...(Object.keys(changes).length ? { fields: changes } : {}),
        ...(addedOrigin ? { origin: addedOrigin } : {}),
      });
      keys.push(entry.key);
      return;
    }

    if (Object.keys(errors).length) {
      problem(entry.key, errors);
      return;
    }
    if (findDuplicates(wines, fields).length) {
      problem(entry.key, {}, { key: "import_exists" });
      return;
    }
    const identity = identityKey(fields);
    if (newKeys.has(identity)) {
      problem(entry.key, {}, { key: "import_twice", params: { item: newKeys.get(identity) } });
      return;
    }
    newKeys.set(identity, index + 1);
    const created = itemOrigin(origin, fields.value_cents);
    // `import` takes no tags (B.8.12): an AI import never carries them.
    const { tags: _tags, ...wine } = fields;
    items.push({ wine: { ...wine, quantity }, ...(created ? { origin: created } : {}) });
    keys.push(entry.key);
  });

  if (items.length > MAX_IMPORT_ITEMS && problems.size === 0) {
    problems.set(null, {
      fields: {},
      entry: { key: "import_too_large", params: { maximum: MAX_IMPORT_ITEMS } },
    });
  }
  return { items, keys, problems };
}

/** Bottles an import adds, for the message after it. */
export function importedBottles(items) {
  return items.reduce((sum, item) => sum + (item.add ?? item.wine?.quantity ?? 0), 0);
}

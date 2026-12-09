// Scan to take (spec B.8.14, V-26): the pure part. The server reads the label
// and ranks the candidates (`analyze` with one photo, `candidates`); here they
// are joined with the current wines and turned into what the sheet shows.
// No Lit, no DOM.

/** Whether the scan can be offered: the primary AI reads photos (B.8.14). */
export function canScan(settings) {
  return settings?.photo?.primary === true && Boolean(settings?.ai_entity);
}

/**
 * The candidates of the one item joined with the current wines, in the
 * server's order; a wine that is gone since is left out.
 */
export function scanCandidates(item, wines) {
  const byId = new Map((wines ?? []).map((wine) => [wine.id, wine]));
  return (Array.isArray(item?.candidates) ? item.candidates : [])
    .map((candidate) => ({
      wine: byId.get(candidate.wine_id),
      kind: candidate.kind,
      sameVintage: candidate.same_vintage === true,
    }))
    .filter((candidate) => candidate.wine);
}

/**
 * What the sheet shows for an answer (B.8.14):
 * - `{kind: "wine", wine}` for one candidate, in stock, and no other;
 * - `{kind: "list", candidates}` for several candidates with at least one in stock;
 * - `{kind: "none"}` when no candidate is in stock.
 */
export function scanOutcome(item, wines) {
  const candidates = scanCandidates(item, wines);
  const inStock = candidates.filter(({ wine }) => wine.quantity > 0);
  if (inStock.length === 0) return { kind: "none" };
  if (candidates.length === 1) return { kind: "wine", wine: candidates[0].wine };
  return { kind: "list", candidates };
}

/** The recognized name for *Search*: the name, else the producer, else "". */
export function scanQuery(item) {
  const wine = item?.wine ?? {};
  return String(wine.name ?? wine.producer ?? "").trim();
}

/** Whether *Take one* can book: a bottle in stock and a connection to book with. */
export function canTake(wine, writable) {
  return Boolean(writable) && (wine?.quantity ?? 0) > 0;
}

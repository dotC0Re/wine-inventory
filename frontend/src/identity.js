// Wine identity and search folding: the comparison of names, producers and
// vintages used for duplicates (spec B.5.2) and for searching. No DOM access.

/**
 * Normalisation for duplicate detection (spec B.5.2). The detour through upper
 * case matches the server's case folding, so that "ß" equals "ss".
 *
 * Parity: must give the same key as `normalize_text` in `identity.py`
 * (`casefold`). The server decides a duplicate; if the two differ, the panel
 * would miss a duplicate or ask about one the server accepts.
 */
export function normalizeIdentity(text) {
  return String(text ?? "")
    .normalize("NFC")
    .toLowerCase()
    .toUpperCase()
    .toLowerCase()
    .replace(/ς/g, "σ")
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();
}

/** Lenient folding for searching: also ignores accents ("chateau" finds "Château"). */
export function foldSearch(text) {
  return normalizeIdentity(String(text ?? "").normalize("NFD").replace(/\p{M}/gu, ""));
}

/** What makes two entries the same variant (B.5.2); as `duplicate_key` in `identity.py`. */
export function identityKey(wine) {
  return JSON.stringify([
    normalizeIdentity(wine.name),
    normalizeIdentity(wine.producer),
    wine.vintage ?? null,
    wine.bottle_size_ml,
  ]);
}

/**
 * The wines the candidate duplicates. `duplicate` carries no list (B.8.1), so
 * the panel works the matches out itself by the rule of B.5.2.
 */
export function findDuplicates(wines, candidate, excludeId = null) {
  const key = identityKey(candidate);
  return wines.filter((wine) => wine.id !== excludeId && identityKey(wine) === key);
}

/** Every word of the query must occur in name, producer, vintage, storage place or tags. */
export function matchesSearch(wine, query) {
  const words = foldSearch(query).split(" ").filter(Boolean);
  if (words.length === 0) return true;
  const haystack = foldSearch(
    `${wine.name} ${wine.producer ?? ""} ${wine.vintage ?? ""} ${wine.location ?? ""} ${(wine.tags ?? []).join(" ")}`,
  );
  return words.every((word) => haystack.includes(word));
}

/**
 * Existing wines resembling what is being typed into the add dialog. A plain
 * substring search over name and producer, deliberately not a fuzzy engine.
 * A typed vintage ranks matching wines first but hides none.
 */
export function findSimilar(wines, { name, producer, vintage }, limit = 5) {
  const typedName = foldSearch(name);
  if (typedName.length < 2) return [];
  const words = typedName.split(" ");
  const typedProducer = foldSearch(producer);
  const score = (wine) => {
    const haystack = foldSearch(`${wine.name} ${wine.producer ?? ""}`);
    const wineName = foldSearch(wine.name);
    const nameHit =
      words.every((word) => haystack.includes(word)) ||
      (wineName.length >= 4 && typedName.includes(wineName));
    if (!nameHit) return 0;
    let points = 1;
    if (wineName === typedName) points += 4;
    if (typedProducer && foldSearch(wine.producer).includes(typedProducer)) points += 2;
    if (vintage !== null && vintage !== undefined && wine.vintage === vintage) points += 1;
    return points;
  };
  return wines
    .map((wine) => ({ wine, points: score(wine) }))
    .filter((entry) => entry.points > 0)
    .sort((a, b) => b.points - a.points || a.wine.name.localeCompare(b.wine.name))
    .slice(0, limit)
    .map((entry) => entry.wine);
}

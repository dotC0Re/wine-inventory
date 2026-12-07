// Invented wines for the dev harness. No real inventory data belongs here.

export function sampleWines(year) {
  return [
    {
      name: "Beispielberg Riesling trocken",
      producer: "Weingut Mustermann",
      vintage: year - 2,
      wine_type: "white",
      quantity: 6,
      value_cents: 1250,
      drink_from: year - 1,
      drink_until: year + 4,
      region: "Musterland",
      grape: "Riesling",
      location: "Fridge",
    },
    {
      name: "Château Exemple",
      producer: "Domaine Fictif",
      vintage: year - 9,
      wine_type: "red",
      quantity: 3,
      value_cents: 3400,
      drink_from: year - 4,
      drink_until: year + 1,
      maturity_source: "source_text",
      location: "Cellar",
    },
    {
      name: "Rosso Inventato",
      producer: "Cantina Immaginaria",
      vintage: year - 11,
      wine_type: "red",
      quantity: 2,
      drink_from: year - 8,
      drink_until: year - 1,
      maturity_source: "ai_estimate",
    },
    {
      name: "Lagerwunder Reserva",
      producer: "Bodega Ficticia",
      vintage: year - 3,
      wine_type: "red",
      quantity: 4,
      value_cents: 2190,
      drink_from: year + 1,
      drink_until: year + 9,
    },
    {
      name: "Spätfüllung Cuvée",
      producer: "Weingut Mustermann",
      vintage: year - 1,
      wine_type: "red",
      quantity: 5,
      value_cents: 980,
      drink_from: year + 3,
      drink_until: year + 8,
    },
    {
      name: "Crémant Imaginaire Brut",
      vintage_kind: "non_vintage",
      wine_type: "sparkling",
      quantity: 2,
      value_cents: 1490,
    },
    {
      name: "Dessertwein Probe mit einem außergewöhnlich langen Namen, der sicher umbrechen muss",
      producer: "Erzeugergemeinschaft Donaudampfschifffahrtsgesellschaftskellerei",
      vintage: year - 6,
      wine_type: "dessert",
      bottle_size_ml: 375,
      quantity: 1,
      value_cents: 0,
    },
    {
      name: "<img src=x onerror=\"alert('xss')\"> <b>HTML</b> im Namen",
      producer: "<script>alert(1)</script>",
      quantity: 1,
    },
    {
      name: "Leergetrunken Blanc",
      producer: "Domaine Fictif",
      vintage: year - 4,
      wine_type: "white",
      quantity: 0,
      value_cents: 800,
      drink_from: year - 3,
      drink_until: year,
    },
    {
      name: "Magnum Muster",
      producer: "Weingut Mustermann",
      vintage: year - 5,
      wine_type: "rose",
      bottle_size_ml: 1500,
      quantity: 1,
    },
  ];
}

/**
 * What the stand-in AI suggests (spec B.8.3, `items` before matching): one
 * wine of the sample stock, one new wine with a price that did not pass the
 * rules, one with a drinking window from the text.
 */
export function sampleSuggestions(year) {
  const wine = (fields) => ({
    producer: null,
    vintage: null,
    vintage_kind: "unknown",
    wine_type: "unknown",
    bottle_size_ml: 750,
    region: null,
    grape: null,
    drink_from: null,
    drink_until: null,
    maturity_source: "unknown",
    value_cents: null,
    ...fields,
  });
  return [
    {
      wine: wine({
        name: "Beispielberg Riesling trocken",
        producer: "Weingut Mustermann",
        vintage: year - 2,
        vintage_kind: "known",
        wine_type: "white",
        value_cents: 1290,
      }),
      quantity: 6,
      dropped: [],
    },
    {
      wine: wine({
        name: "Erfundener Grauburgunder",
        producer: "Weingut Beispiel",
        vintage: year - 1,
        vintage_kind: "known",
        wine_type: "white",
        grape: "Pinot Gris",
      }),
      quantity: 3,
      dropped: ["price_per_bottle"],
    },
    {
      wine: wine({
        name: "Rosso Inventato Riserva",
        producer: "Cantina Immaginaria",
        vintage_kind: "non_vintage",
        wine_type: "red",
        region: "Toscana inventata",
        drink_from: year,
        drink_until: year + 6,
        maturity_source: "source_text",
        value_cents: 2450,
      }),
      quantity: 1,
      dropped: ["quantity", "bottle_size_ml"],
    },
  ];
}

export function manyWines(count, year) {
  const base = sampleWines(year);
  return Array.from({ length: count }, (_, index) => {
    const wine = base[index % base.length];
    return { ...wine, name: `${wine.name.slice(0, 120)} #${index + 1}` };
  });
}

/** The same invented sequence on every load (a small linear congruential generator). */
function sequence(seed) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

const SAMPLE_NOTES = ["for Anna", "birthday dinner", "with the neighbours", "corked", null, null, null];

/** Invented people for `user_id` (B.8.9): two users of the mock server and one removed user. */
const SAMPLE_PEOPLE = ["dev", "c0ffee00c0ffee00c0ffee00c0ffee01"];
const REMOVED_PERSON = "deadbeefdeadbeefdeadbeefdeadbeef";

/**
 * An invented consumption history for the dev harness (B.8.8): about two
 * years of entries for the given wines (as stored, with IDs), plus one wine
 * that has left the catalog. Entries older than about eight months have no
 * person, as if booked before 0.8.0; newer ones are split between two people,
 * one by a removed user (B.8.9). Returns {consumption, archive}, oldest first.
 */
export function sampleHistory(wines, now = new Date()) {
  const random = sequence(7);
  // A second sequence, so that the entries stay as they were before people existed.
  const who = sequence(11);
  let removedUsed = false;
  const archived = {
    id: "00000000-0000-4000-8000-00000000a001",
    name: "Altes Beispiel Grauburgunder",
    producer: "Weingut Vergangen",
    vintage: now.getFullYear() - 6,
    vintage_kind: "known",
    wine_type: "white",
    bottle_size_ml: 750,
    quantity: 0,
    value_cents: 1100,
    drink_from: null,
    drink_until: null,
    maturity_source: "unknown",
    region: null,
    grape: null,
    note: null,
    location: null,
    added_at: new Date(now.getTime() - 900 * 86400000).toISOString(),
    updated_at: new Date(now.getTime() - 400 * 86400000).toISOString(),
  };
  const candidates = [...wines, archived];
  const consumption = [];
  // From about 22 months ago until yesterday, every few days.
  for (let days = 670; days > 0; days -= 2 + Math.floor(random() * 9)) {
    const wine = candidates[Math.floor(random() * candidates.length)];
    const roll = random();
    const reason = roll < 0.72 ? "drunk" : roll < 0.9 ? "gifted" : "other";
    const at = new Date(now.getTime() - days * 86400000 + Math.floor(random() * 36000000));
    consumption.push({
      id: crypto.randomUUID(),
      wine_id: wine.id,
      at: at.toISOString(),
      count: random() < 0.85 ? 1 : 2 + Math.floor(random() * 3),
      reason,
      note: SAMPLE_NOTES[Math.floor(random() * SAMPLE_NOTES.length)],
      value_cents: wine.value_cents,
      rating: reason === "drunk" && random() < 0.5 ? 1 + Math.floor(random() * 5) : null,
      user_id: personFor(days),
    });
  }
  consumption.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  return { consumption, archive: [archived] };

  function personFor(days) {
    if (days > 240) return null;
    if (!removedUsed && days < 200) {
      removedUsed = true;
      return REMOVED_PERSON;
    }
    const roll = who();
    if (roll < 0.08) return null;
    return SAMPLE_PEOPLE[roll < 0.62 ? 0 : 1];
  }
}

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

# Wine Inventory – Spezifikation 0.03

Stand: 2026-12-01 · Ersetzt: Projektspezifikation v0.02, Revision 2 · Status: Entscheidungen E-01 bis E-08 getroffen (2026-11-30); Stufe 1 als 0.1.0 umgesetzt (2026-12-01), am 2026-12-01 produktiv installiert; Abnahme T-24 und Update-Teil von T-28 offen (B.10.1); offen bleibt Spike S-1 vor Stufe 2

Teil A prüft die Fassung v0.02 auf Plausibilität und Umsetzbarkeit. Teil B ist die
überarbeitete Spezifikation. Teil C zeigt, was aus v0.02 übernommen, geändert oder
gestrichen wurde.

---

## Teil A – Prüfbericht zu v0.02

### A.1 Gesamturteil

v0.02 ist in sich sorgfältig, aber für den Zweck um eine Größenordnung zu schwer. Sie
beschreibt ein verteiltes Buchungssystem mit Epochen, Vergleich-und-Tausch-Versionen,
Zustand „Ausgang unbekannt“, Verzeichnis-fsync, 7 Nachweisgates und rund 90 Testfällen.
Der Gegenstand ist ein Haushalt mit 50–100 Flaschen und zwei bis drei Nutzern. R-10
(„einfache und schnelle Bedienung hat Vorrang“) gilt sinngemäß auch für den Bau; die
Spezifikation verletzt ihn.

Drei Punkte widersprechen außerdem den Zielen des Auftraggebers. Ein Punkt ist fachlich
falsch (A.3, P-01).

Umsetzbar ist v0.02, aber mit geschätzt mehreren Wochen Aufwand, bevor die erste echte
Flasche erfasst wird. Die überarbeitete Fassung erreicht denselben Nutzen mit einer
Basisversion von wenigen Tagen.

### A.2 Widersprüche zu den Zielen des Auftraggebers

| Nr. | Befund in v0.02 | Ziel des Auftraggebers | Empfehlung |
|:--|:--|:--|:--|
| W-01 | R-08 schließt Etikettenerkennung aus; KI erst P1, „kein P0-Zwang“ (§ 8.4). | KI ist Bestandteil, lokal über Ollama oder per Cloud; Foto und eingefügter Text. | KI-Erfassung über HA AI Task als Kern der Stufe 2. Ohne KI bleibt alles manuell bedienbar. |
| W-02 | „Kein HACS-Release erforderlich“; Veröffentlichung erst P2. | Von Anfang an als eigenes Paket entwickeln. | Repository ab dem ersten Commit Marketplace-konform (seit HA 2026.11 heißt HACS „Marketplace“). Kostet wenig: `hacs.json`, Icon unter `custom_components/wine_inventory/brand/`, CI. |
| W-03 | Lokaler Regex-Parser als P0 mit Ziel ≥ 90 % Erkennung, aber „kein Händler-Regex-Katalog“ (§ 8.1, § 12.5). | KI soll beim Erfassen helfen. | Parser streichen. Kauf-E-Mails sind zu verschieden für ≥ 90 % ohne Händlerregeln; beide Vorgaben zusammen sind nicht erfüllbar. Strukturierte KI-Extraktion leistet das, mit Ollama auch lokal. |

### A.3 Fachliche und technische Befunde

| Nr. | Gewicht | Befund | Empfehlung |
|:--|:--|:--|:--|
| P-01 | **Fehler** | `adjust` verlangt die Bestandsversion. Entnehmen zwei Personen gleichzeitig je eine Flasche, wird die zweite abgelehnt (T-03 fordert das). Real fehlen zwei Flaschen; bucht die zweite Person nicht erneut, ist der Bestand falsch. | Relative Buchungen sind vertauschbar. Sie laufen ohne Versionsprüfung nacheinander unter einer Sperre; geprüft wird nur, dass die Menge nicht unter 0 fällt. Die Versionsprüfung bleibt für Editor, Ist-Korrektur, Löschen und Restore. |
| P-02 | hoch | SQLite mit eigenem Transaktionsmodus, Executor, Journal, fsync, eigenen Migrationen, Recovery-Fällen und Backup-Konsistenz. Das ist der Großteil von Spike B und etwa 30 Tests, bei höchstens 1.000 Datensätzen. | HA-Speicher (`Store`) verwenden: JSON in `.storage`, atomares Schreiben, Versionen und Migration eingebaut, vollständig im HA-Backup. Alles läuft im Eventloop unter einer `asyncio.Lock`; ein Executor ist nicht nötig. |
| P-03 | hoch | `outcome_unknown` sperrt die Instanz für Schreibzugriffe bis zu einem Admin-Reload (§ 6.2). | Ein Speicherfehler wird gemeldet, der Speicherstand neu geladen und die Aktion als fehlgeschlagen gezeigt. Mit `Store` und atomarem Schreiben gibt es keinen halben Zustand. |
| P-04 | hoch | Datenpfad `/config/wine_inventory_data/`. Wird `/config` per Git verwaltet, wie beim Auftraggeber, liegen die Bestandsdaten sonst im Arbeitsbaum. | `.storage` ist in solchen Repositories üblicherweise ausgeschlossen. Mit `Store` entfällt eine neue Ausnahme in `.gitignore`. |
| P-05 | mittel | Bis zur Entscheidung D5 alles Admin-only; Haushaltsmitglieder können das Panel nicht nutzen. HA kennt praktisch nur Administratoren, normale Benutzer und schreibgeschützte Benutzer. | D5 jetzt entscheiden: Lesen und Buchen für alle angemeldeten Benutzer außer schreibgeschützten, Einstellungen und Restore nur für Administratoren. |
| P-06 | mittel | Epoche plus Revision, BigInt-Vergleich, Commit-Version, Generationen, „Ausgangsversion nie ersetzen“ (§ 6.1–6.4). | Eine ganzzahlige Revision genügt. Ein Neustart ändert sie nicht, weil sie gespeichert ist. Der Client lädt nach jeder Änderung neu. |
| P-07 | mittel | Undo an Akteur und Commit-Version gebunden, mit eigenen Fehlerklassen. | Eine eigene letzte Mengenbuchung ist rücknehmbar, solange seither nichts geändert wurde. Prüfung über die Revision. |
| P-08 | mittel | Import-Fingerprints (SHA-256, 500 Einträge, Migration auf Schema 2) als Warnhilfe. | Streichen. Die Vorschau zeigt vorhandene Weine mit ihrem Bestand; das genügt gegen versehentlichen Doppelimport. |
| P-09 | mittel | Vorsicherung mit temporärer Datei, fsync, `os.replace` und Verzeichnis-fsync (§ 9.2). | Vor dem Restore den bisherigen Stand in einem zweiten `Store`-Schlüssel ablegen (`wine_inventory.pre_restore`). Dafür ist kein eigener Dateicode nötig. |
| P-10 | mittel | Bilder ganz ausgeschlossen (R-08, P2). | Foto nur als Eingabe für die KI, nicht speichern. Das löst die Erfassung, ohne Bildablage, Auslieferung und Datenschutzfragen (öffentliche `/local/`-Pfade wie bei kedube). |
| P-11 | mittel | Sensoren und Aktionen erst P1. „In HA einbinden“ ist aber Ziel. | Zwei Sensoren und eine Aktion `adjust` gehören in die Basis; der Aufwand ist gering. |
| P-12 | mittel | Bundle „lokal gebaut“; ein Release über den Marketplace baut aber nichts. | Das gebaute Bundle liegt im Repository (`custom_components/wine_inventory/frontend/`) oder kommt per `zip_release`. Die CI prüft, ob Quelle und Bundle übereinstimmen. |
| P-13 | gering | Zielsystem „unbekannt“. | Bekannt: HAOS, Core 2026.11 (Python 3.14). Ollama läuft auf einem Rechner, der nur zeitweise eingeschaltet ist. Das vorgesehene Modell `gemma4:26b-a4b-it-qat` meldet laut Ollama-API die Fähigkeit `vision`, Stand 2026-11-30. |
| P-14 | gering | Jahrgang höchstens HA-Lokaljahr, mit Ausnahmen für Restore, Undo und zurückgestellte Uhren (§ 5.2). | Feste Grenze 1900–2200. Liegt der Jahrgang nach dem nächsten Jahr, gibt es nur einen Hinweis. |
| P-15 | gering | „Keine echten Bestandsdaten vor Freigabe“. | Mit Export ab der ersten Version ist echte Nutzung früh möglich und liefert die wertvollste Rückmeldung. |
| P-16 | gering | Statusregel: Ein Fenster 2027–2027 ist im Jahr 2026 „Noch lagern“, obwohl es nur ein Jahr offen ist. | Hinnehmen. Die Prioritätsansicht zeigt außerdem „beginnt nächstes Jahr“ (B.5.3). |
| P-17 | gering | Testbezüge auf nicht vorhandene Tests (T-47–T-82), Review-Historie R-001–R-080. | Neue, durchgehende Testnummern; die Historie entfällt aus der Spezifikation. |

### A.4 Was gut ist und bleibt

- Mengen je Weinvariante statt Einzelflaschen und Lagerplätzen (R-02).
- Nullbestände bleiben als Katalog; Löschen nur bei 0 und nach Bestätigung.
- Dubletten werden angezeigt, nie automatisch zusammengeführt.
- Trinkfenster mit Herkunft, Status berechnet statt gespeichert, die Statustabelle.
- Richtwert in Cent, `null` ungleich 0.
- KI-Ergebnis ist nur Vorschlag, mit denselben Prüfregeln, ohne Werkzeuge und ohne Schreibzugriff.
- Fachlogik ohne HA testbar; keine Dritt-Weinverwaltung als Abhängigkeit.

---

## Teil B – Spezifikation 0.03

Normative Sprache: **MUSS** verbindlich für die Stufe, **SOLL** begründeter Zielwert
(Abweichung dokumentieren), **KANN** optional.

### B.1 Ziel und Rahmen

Eine Home-Assistant-Integration `wine_inventory` führt den Weinbestand eines Haushalts:
was da ist, wie viel und wann es getrunken werden sollte. Die Erfassung geht von Hand
oder mit KI aus eingefügtem Text oder einem Etikettfoto.

| ID | Rahmen |
|:--|:--|
| R-01 | Etwa 50–100 Flaschen, bis 1.000 Varianten technisch zulässig; zwei bis drei Nutzer. |
| R-02 | Mengen je Weinvariante; keine Einzelflaschen und keine Lagerplätze. |
| R-03 | Zielsystem HAOS, Core 2026.11 (läuft im Haus); Mindestversion 2026.10 wegen der Testumgebung (B.9); Python 3.14. |
| R-04 | Daten lokal in Home Assistant; KI über AI Task, lokal (Ollama) bevorzugt, Cloud nur auf ausdrückliche Wahl. |
| R-05 | Hauptzweck: aktueller Bestand und Trinkreife. |
| R-06 | Eigenes öffentliches GitHub-Repository `dotC0Re/wine-inventory`, über den Marketplace installierbar, Lizenz MIT. |
| R-07 | Einfache, schnelle Bedienung am Handy hat Vorrang vor Funktionsumfang. |

**Nicht-Ziele:** Lagerplätze und Regalansicht, Einzelflaschen, Verbrauchs- oder Preis-
historie, Bewertungen und Verkostungsnotizen, Wunsch- und Einkaufslisten, Mindestbestand,
Abgleich mit Vivino oder CellarTracker, Marktpreise, Lagerklima, Mail-Konto-Zugriff,
Barcode, Speichern von Fotos, eigener lokaler Textparser.

### B.2 Stufen

| Stufe | Inhalt | Freigabe |
|:--|:--|:--|
| **1 – Basis** (0.1.x) | Panel, Liste mit Suche, Filter und Sortierung, Neuanlage, Editor, Plus/Minus, Mehrmenge, Ist-Korrektur, Nullbestand und Löschen, Trinkfenster mit Status, Richtwert, Undo, Export und Restore, zwei Sensoren, Aktion `adjust`, Marketplace-konformes Repository mit CI. Nachträge 0.1.x (B.12): „Als neuen Jahrgang anlegen“ (V-01), Abfrage-Aktion `wine_inventory.list` (V-03), Blueprint Trinkreife-Erinnerung (V-04). | Tests aus B.10 Stufe 1 bestanden; danach echte Daten. |
| **2 – KI-Erfassung** (0.2.x) | Text einfügen und Foto aufnehmen (Vorder- und Rückenetikett, V-06), KI-Extraktion über AI Task, bearbeitbare Vorschau, Sammelübernahme. | Spike S-1 bestanden; Tests Stufe 2; Probe mit 10 echten Kauftexten und 10 Etiketten. |
| **3 – Kann** | KI-Schätzung des Trinkfensters, „Was passt zu …?“ aus dem eigenen Bestand (V-08), Abfragen über Assist, kleine Dashboard-Karte, CSV-Export. | Nur bei konkretem Bedarf. |

Funktionen späterer Stufen werden nicht vorab angelegt und nicht als leere Menüpunkte gezeigt.

### B.3 Datenmodell

Gespeichert wird ein Objekt im HA-Speicher (`Store`, Schlüssel `wine_inventory.data`,
Version 1):

```json
{"revision": 17, "wines": [ { "...Wein..." } ]}
```

**Wein (Variante):** eine Kombination aus Wein, Jahrgang und Flaschengröße.

| Feld | Typ und Regel | Stufe |
|:--|:--|:--|
| `id` | UUID v4, vom Server vergeben | 1 |
| `name` | Pflicht, getrimmt, 1–160 Zeichen, keine Steuerzeichen | 1 |
| `producer` | optional, bis 160 Zeichen; leer wird `null` | 1 |
| `vintage` | ganze Zahl 1900–2200 oder `null` | 1 |
| `vintage_kind` | `known`, `non_vintage`, `unknown`; `vintage` genau bei `known` gesetzt | 1 |
| `wine_type` | `red`, `white`, `rose`, `sparkling`, `dessert`, `fortified`, `orange`, `other`, `unknown` | 1 |
| `bottle_size_ml` | ganze Zahl 50–30.000, Vorgabe 750 | 1 |
| `quantity` | ganze Zahl 0–1.000 | 1 |
| `value_cents` | `null` oder 0–10.000.000 (Euro-Cent je Flasche) | 1 |
| `drink_from`, `drink_until` | beide `null` oder Jahre 1900–2200, Beginn ≤ Ende | 1 |
| `maturity_source` | `unknown`, `manual`, `source_text`, `ai_estimate`; `unknown` genau bei leerem Fenster | 1 |
| `region` | optional, bis 160 Zeichen (Land oder Anbaugebiet, frei) | 1 |
| `grape` | optional, bis 160 Zeichen (Rebsorte oder Cuvée, frei) | 1 |
| `note` | optional, bis 500 Zeichen | 1 |
| `added_at`, `updated_at` | Zeitstempel UTC, vom Server gesetzt | 1 |

Gegenüber v0.02 neu sind `region`, `grape`, `note` und die Zeitstempel. Region und
Rebsorte liefert die KI ohnehin mit; ohne Feld gingen sie verloren. `fortified` steht für
Port und Sherry. `local_rule` entfällt mit der lokalen Regelschätzung.

Gespeichert werden keine Summen, keine Historie und keine Bilder. Spätere Formate
migriert der `Store` über `minor_version` und eine Migrationsfunktion.

### B.4 Speicherung und Konsistenz

- **MUSS** Daten über `homeassistant.helpers.storage.Store` mit atomarem Schreiben; jede
  Änderung wird sofort gespeichert, nicht verzögert.
- **MUSS** Alle Änderungen laufen nacheinander unter einer `asyncio.Lock`. Ablauf: prüfen,
  im Speicher ändern, Revision +1, speichern, Clients benachrichtigen. Schlägt das
  Speichern fehl: Stand neu laden, Fehler melden.
- **MUSS** Relative Buchungen (`adjust`) ohne Versionsprüfung. Fiele die Menge unter 0,
  wird abgelehnt.
- **MUSS** Editor, Ist-Korrektur, Löschen und Restore senden die Revision, auf der die
  Anzeige beruht. Bei Abweichung kommt `conflict`: Eingaben bleiben erhalten, die Anzeige
  wird neu geladen, der Nutzer bestätigt erneut.
- **MUSS** Fehlt der Speicherstand oder ist er unlesbar, startet die Integration nicht und
  zeigt eine Reparaturmeldung. Sie legt dann nie still einen leeren Bestand an. Ein leerer
  Bestand entsteht nur bei der Ersteinrichtung.
- **MUSS** Beim Entfernen der Integration bleiben die Daten erhalten. Eine Neueinrichtung
  übernimmt vorhandene Daten nach Rückfrage.
- **MUSS** Die Daten stecken im HA-Backup über `.storage`. Ein Restore aus einem HA-Backup
  wird einmal auf einer Testinstanz nachgewiesen.

### B.5 Fachregeln

#### B.5.1 Mengen

- Neuanlage braucht eine Menge ≥ 1. `save` ändert nie die Menge.
- Plus und Minus buchen je eine Flasche, ohne Rückfrage. Minus ist bei 0 gesperrt.
- Mehrmenge: Zugang oder Entnahme von *n* Flaschen. Ist-Korrektur: Menge absolut setzen.
- Bei Menge 0 verschwindet der Wein aus der aktiven Liste, bleibt aber im Katalog und in
  der Suche. Löschen geht nur bei 0 und nach Bestätigung.

#### B.5.2 Dubletten

Verglichen werden Name und Erzeuger (Unicode NFC, Kleinschreibung, Leerraum
zusammengefasst), außerdem Jahrgang und Flaschengröße exakt. Bei Neuanlage oder
Identitätsänderung mit Treffer bietet die Oberfläche an:

- den vorhandenen Wein mit Zugang zu übernehmen, oder
- bewusst eine getrennte Variante anzulegen (`confirm_duplicate`).

Es gibt keine automatische Zusammenführung. Ähnliche Treffer zeigt eine einfache Suche,
ohne Fuzzy-Engine.

#### B.5.3 Trinkstatus

Der Status wird bei jedem Abruf für das Lokaljahr *y* von HA berechnet. Die erste
zutreffende Zeile gilt:

| Bedingung | Status | Anzeige |
|:--|:--|:--|
| kein Fenster | `unknown` | Unbekannt |
| *y* < `drink_from` | `too_early` | Noch lagern (bei `drink_from` = *y* + 1: „ab nächstem Jahr“) |
| *y* > `drink_until` | `past_window` | Trinkfenster überschritten |
| `drink_until` ≤ *y* + 1 | `due_soon` | Bald trinken |
| sonst | `ready` | Trinkreif |

- Die Priorität sortiert nach Status: überschritten, bald, reif, noch lagern, unbekannt;
  innerhalb des Status nach frühestem Ende, dann nach Name. Summen zählen Flaschen, nicht
  Varianten.
- Der Status ist Orientierung, kein Verfallsdatum. Die Herkunft (manuell, aus Text,
  KI-Schätzung) steht sichtbar daneben.
- Ändert sich Identität oder Weinart bei vorhandenem Fenster, fragt der Editor, ob das
  Fenster bleibt, geändert oder gelöscht wird.

#### B.5.4 Richtwert

Die Summe ist `quantity × value_cents` über alle bekannten Werte, exakt in Cent. Ohne Wert
bleibt eine Flasche unbewertet; die Anzeige lautet etwa „ca. 980 € (5 ohne Wert)“. Die
Eingabe nimmt deutsches Komma und höchstens zwei Nachkommastellen an. Ein Import ohne
Preis überschreibt einen vorhandenen Wert nie.

#### B.5.5 Undo

- Rücknehmbar ist die eigene letzte Mengenbuchung, also Plus, Minus, Mehrmenge,
  Ist-Korrektur oder Sammelübernahme, solange die Revision seither unverändert ist.
- Gehalten wird es nur im Arbeitsspeicher; ein Neustart verwirft es. Neuanlage,
  Stammdaten, Löschen und Restore sind nicht rücknehmbar.

### B.6 Oberfläche

- **MUSS** Ein eigener Eintrag „Weinkeller“ in der Seitenleiste (`panel_custom`), ohne
  eigene Anmeldung, auf Deutsch und Englisch, mit HA-Theme und Dunkelmodus. Keine
  externen Schriften oder Bibliotheken.
- **MUSS** Bedienbar am Handy in der Companion-App: Touch-Ziele ≥ 44 px, Tastatur am Desktop.
- **Hauptansicht:**
  - Kopf: Flaschen gesamt, Anzahl „Priorität“, Wert.
  - Schaltflächen: Hinzufügen, ab Stufe 2 „Aus Text“ und „Foto“.
  - Suche über Name, Erzeuger und Jahrgang.
  - Filter: Alle, Priorität, Trinkreif, Weinart, Katalog mit Nullbeständen.
  - Sortierung: Name, Jahrgang, Priorität.
- **Zeile:**
  - Inhalt: Name, Jahrgang oder „ohne Jahrgang“, Erzeuger, Größe bei Abweichung von
    0,75 l, Status als Text.
  - Bedienung: [−] Menge [+]. Ein Tipp auf den Namen öffnet den Editor, ein Tipp auf die
    Menge die Mehrmenge oder Ist-Korrektur.
- **Meldung nach jeder Buchung:** nennt den Wein, mit „Rückgängig“.
- **Neuanlage:** Name und Menge (Vorgabe 1); 0,75 l ist sichtbar vorgegeben. Selten
  genutzte Felder sind eingeklappt. Vorhandene ähnliche Weine stehen schon während der
  Eingabe darunter.
- **Verbindungsverlust:** Schreibschaltflächen sind gesperrt, bis die Verbindung steht;
  danach wird neu geladen. Es gibt keine Offline-Warteschlange.
- **SOLL** Neuerfassung von Hand in unter 30 Sekunden.

### B.7 KI-Erfassung (Stufe 2)

**Grundsatz:** Die Integration spricht keinen KI-Anbieter direkt an. Sie ruft die
HA-Aktion `ai_task.generate_data` mit einer festen Struktur (`structure`) auf. So
funktionieren Ollama, OpenAI, Anthropic, Google und OpenRouter gleich. Die Integration
braucht keine API-Schlüssel und keine KI-Bibliothek.

- **MUSS** In den Optionen wählt der Administrator eine AI-Task-Entität. **SOLL** Eine
  zweite Entität als Rückfall, typisch eine Cloud, falls der PC mit Ollama aus ist.
- **MUSS** Eingabe **Text**: Bestellbestätigung, Rechnung oder Webseite einfügen, bis
  64 KiB. PDFs gibt es nicht, nur kopierten Text, denn der AI Task von Ollama nimmt nur Bilder.
- **MUSS** Eingabe **Foto**: ein Etikettfoto aufnehmen oder wählen, im Browser auf etwa
  1.600 px verkleinern und nur für diese Anfrage übergeben. Danach wird es verworfen,
  nichts wird gespeichert.
- **SOLL** Optional ein zweites Foto vom Rückenetikett in derselben Anfrage (V-06). Dort
  stehen oft Rebsorte und Trinkempfehlung; ein so gefundenes Fenster gilt als
  `source_text`.
- **MUSS** Die Struktur der Antwort ist je Position: `name`, `producer`, `vintage`,
  `non_vintage`, `wine_type`, `bottle_size_ml`, `quantity`, `price_per_bottle`, `region`,
  `grape`, `drink_from`, `drink_until`. Unbekanntes kommt als leer zurück. Die Anweisung
  verlangt ausdrücklich: nichts erfinden, Trinkfenster nur, wenn es im Text steht.
- **MUSS** Das Ergebnis ist unvertrauenswürdig. Es läuft durch dieselben Prüfregeln (B.3)
  und erscheint als bearbeitbare Vorschau:
  - Je Position: erkannte Felder, Zuordnung zu einem vorhandenen Wein oder „neu“, Menge,
    Größe.
  - Nicht Erkanntes wird markiert, nichts wird geraten.
  - Liter-, Set- und Versandpreise werden nicht als Flaschenpreis übernommen.
- **MUSS** Die Übernahme ist eine einzige Änderung: Zugänge addieren, Neuanlagen anlegen.
  Vorhandene Stammdaten, Werte und Fenster bleiben, solange der Nutzer nichts anderes
  wählt. Eine abweichende Flaschengröße ist ein anderer Wein.
- **MUSS** Ein Cloud-Aufruf geht nur nach ausdrücklicher Aktion. Die Vorschau zeigt den
  Text vor dem Senden, und der Nutzer kann Anschrift und Kundennummer vorher löschen.
  Kauftexte werden nicht gespeichert und nicht protokolliert.
- **MUSS** Ist die KI nicht erreichbar, nach 60 s ohne Antwort oder bei unbrauchbarer
  Antwort: klare Meldung, die Erfassung geht von Hand weiter. Es gibt keine automatische
  Wiederholung.
- **KANN** (Stufe 3) Eine KI-Schätzung des Trinkfensters auf Knopfdruck im Editor, als
  `ai_estimate` gekennzeichnet, nur nach Bestätigung gespeichert.

**Spike S-1 (vor Stufe 2):** Wie kommt das hochgeladene Foto als `attachments` zu
`ai_task.generate_data`? Die Aktion erwartet eine Media-Source-Kennung.

- Weg a: eine eigene Media-Source-Plattform der Integration, die das Bild aus dem
  Arbeitsspeicher liefert.
- Weg b: kurzzeitig unter lokalen Medien ablegen und danach löschen. In der Praxis belegt
  durch Tessvine (Stand 2026-12-01): Vorder- und Rückenetikett unter
  `media-source://media_source/local/…` mit zufälligem Namen, eine Anfrage, Löschen in
  jedem Fall danach. Tessvine wechselt bei Fehlern ohne Rückfrage zur zweiten KI; hier
  gilt E-03 (Rückfrage je Aufruf).

Nachzuweisen ist Weg a mit Ollama (`gemma4:26b-a4b-it-qat`) und einem Cloud-Anbieter,
einschließlich Laufzeit und Erkennungsgüte bei 10 Etiketten.

**Referenz HomeCave** (`Maartenwiese/HomeCave`, MIT, gesichtet am 2026-12-01 in v0.9.8):
eine Integration für Weinliebhaber mit SQLite, direkten Aufrufen von Gemini oder Claude
über eigenen API-Schlüssel, gespeicherten Fotos, Lagerplätzen, Verkostungsprotokoll und
Abfrage der Vivino-Website. Das widerspricht E-01, E-04, R-04 und den Nicht-Zielen; als
Grundlage scheidet sie aus. Für Stufe 2 zu prüfen sind drei Ideen:

- Foto vor der Erkennung im Browser zuschneiden und drehen, zusammen mit dem Verkleinern.
- Erst prüfen, ob das Bild ein Weinetikett zeigt; sonst klare Meldung statt geratener
  Felder.
- Den Dublettenabgleich (B.5.2) direkt in der Vorschau zeigen, mit Zugang zum vorhandenen
  Wein als Vorschlag.

Die dortige Auswertung von KI-Anweisungen (`reports/llm-prompt-evaluation.html`) ist eine
Vorlage für die Messung in Spike S-1. Code wird nicht übernommen.

### B.8 HA-Schnittstellen

**WebSocket** (Namensraum `wine_inventory/`, alle Befehle serverseitig authentifiziert):

| Befehl | Nutzlast | Ergebnis | Stufe |
|:--|:--|:--|:--|
| `list` | – | `{revision, as_of_year, wines[], summary}` mit berechnetem Status | 1 |
| `subscribe` | – | Signal `changed` mit neuer Revision | 1 |
| `create` | `wine`, optional `confirm_duplicate` | `{revision, wine_id}` oder Fehler `duplicate` | 1 |
| `save` | `revision`, `wine_id`, `fields`, optional `confirm_duplicate` | `{revision}` | 1 |
| `adjust` | `wine_id`, `delta` (±1…±1.000, nicht 0) | `{revision, quantity, undo: true}` | 1 |
| `set_quantity` | `revision`, `wine_id`, `quantity` | `{revision, undo: true}` | 1 |
| `delete` | `revision`, `wine_id` | `{revision}`; nur bei Menge 0 | 1 |
| `undo` | `revision` | `{revision}` oder `undo_unavailable` | 1 |
| `export` | – | JSON-Text (Format 1) | 1 |
| `restore` | `revision`, `json`, `confirmed: true` | `{revision}`; vorher Stand nach `wine_inventory.pre_restore` | 1 |
| `analyze` | `text` oder `image_id`, `ai_entity` | Vorschlagsliste, keine Änderung | 2 |
| `import` | Positionen (vorhanden mit Zugang oder neu) | `{revision, undo: true}` | 2 |

Fehlercodes: `invalid_input`, `forbidden`, `not_found`, `conflict`, `duplicate`,
`undo_unavailable`, `storage_error`, `ai_unavailable`. Die Meldungen sind auf Deutsch und
enthalten nie Kauftexte.

**Entitäten** (Stufe 1, wenige wegen der Recorder-Last):

- `sensor.wine_inventory_bottles`: Flaschen gesamt.
- `sensor.wine_inventory_priority`: Flaschen mit Status „bald“ oder „überschritten“.

Keine Attribute mit Listen.

**Aktionen** (Stufe 1): `wine_inventory.adjust` (`wine_id` oder eindeutiger `name` und
`vintage`, `delta`). Damit können Automationen, Skripte und später Assist buchen.

**Rechte:**

- Lesen und Buchen: alle angemeldeten Benutzer außer schreibgeschützten.
- Einstellungen, Restore und Entfernen: nur Administratoren.
- Das Panel ist für alle sichtbar; geprüft wird jeder Befehl auf dem Server.

**Export-Format 1:**

```json
{"format_version": 1, "wines": [ { "...alle gespeicherten Felder..." } ]}
```

Restore prüft das ganze Dokument vor dem Schreiben: Format, Felder, Grenzen und doppelte
IDs. Bei einem Fehler wird nichts geändert.

#### B.8.1 Vertrag zwischen Server und Panel (Stufe 1, festgelegt 2026-12-01)

Ergänzt die Tabelle oben, damit Server und Panel getrennt gebaut werden können.

**Panel:** `panel_custom` mit `url_path` `wine-inventory`, Web-Komponente
`wine-inventory-panel`, Symbol `mdi:glass-wine`, Titel „Weinkeller“ bei deutscher
HA-Sprache, sonst „Wine cellar“, `require_admin: false`. Das Bundle ist eine einzelne
ES-Moduldatei `custom_components/wine_inventory/frontend/wine-inventory-panel.js`. Der
Server liefert sie unter `/wine_inventory/static/wine-inventory-panel.js` aus und hängt
`?v=<Hash des Dateiinhalts>` an, damit kein veraltetes Bundle im Browser bleibt (T-28).
Das Panel erhält von HA die Eigenschaften `hass`, `narrow`, `route` und `panel`.

**Wein im Ergebnis:** alle Felder aus B.3 und zusätzlich `status` (`unknown`, `too_early`,
`past_window`, `due_soon`, `ready`), berechnet für `as_of_year`. Zeitstempel als
ISO-8601-Text in UTC.

**Befehle** (`type` jeweils mit Präfix `wine_inventory/`):

| Befehl | Nutzlast | Ergebnis |
|:--|:--|:--|
| `list` | – | `{revision, as_of_year, wines, summary}`; `wines` enthält auch Nullbestände |
| `subscribe` | – | Ergebnis `null`, danach je Änderung ein Ereignis `{revision}` |
| `create` | `wine` (Felder ohne `id` und Zeitstempel), optional `confirm_duplicate: true` | `{revision, wine_id}` |
| `save` | `revision`, `wine_id`, `fields` (Teilmenge, ohne `quantity`), optional `confirm_duplicate` | `{revision}` |
| `adjust` | `wine_id`, `delta` | `{revision, wine_id, quantity, undo: true}` |
| `set_quantity` | `revision`, `wine_id`, `quantity` | `{revision, wine_id, quantity, undo: true}` |
| `delete` | `revision`, `wine_id` | `{revision}` |
| `undo` | `revision` (aus dem Ergebnis der Buchung) | `{revision, wine_id, quantity}` |
| `export` | – | `{json, filename}`; `filename` etwa `wine-inventory-2026-12-01.json` |
| `restore` | `revision`, `json` (Text), `confirmed: true` | `{revision}` |

`summary` ist `{bottles, priority_bottles, value_cents, unvalued_bottles, active_wines}`:
Flaschen gesamt, Flaschen mit `due_soon` oder `past_window`, Summe der bekannten Werte in
Cent, Flaschen ohne Wert, Varianten mit Menge > 0.

**Vorgaben bei `create`:** `quantity` 1–1.000 ist Pflicht; `bottle_size_ml` 750,
`wine_type` `unknown`, `vintage_kind` `known` bei gesetztem `vintage`, sonst `unknown`;
`maturity_source` `manual` bei gesetztem Fenster, sonst `unknown`; alle anderen Felder
`null`.

**Fehler:** über die normale WebSocket-Fehlerantwort mit den Codes aus B.8 und deutscher
Meldung. `duplicate` trägt keine Trefferliste; das Panel ermittelt die Treffer selbst aus
`list` nach der Regel in B.5.2. Schreibgeschützte Benutzer erhalten bei jedem
schreibenden Befehl `forbidden`, Nicht-Administratoren bei `restore` ebenso.

**Undo:** Der Server merkt sich je Benutzer nur die letzte eigene Mengenbuchung
(`adjust`, `set_quantity`) mit der Revision danach. `undo` gelingt nur, wenn diese,
die gesendete und die aktuelle Revision gleich sind; das Undo selbst ist nicht
rücknehmbar. `restore` verwirft alle Undo-Einträge.

**Aktion `wine_inventory.adjust`:** `delta` und entweder `wine_id` oder `name` mit
optionalem `vintage`. Der Name wird wie bei Dubletten normalisiert; trifft er nicht
genau eine Variante, schlägt die Aktion mit einer Meldung fehl.

#### B.8.2 Festlegungen in 0.1.0 (2026-12-01)

Wo die Spezifikation offen war oder die Umsetzung bewusst abweicht:

| Nr. | Festlegung | Grund |
|:--|:--|:--|
| F-01 | `save` prüft den zusammengeführten Datensatz. Abhängige Felder kommen gemeinsam: `vintage` mit `vintage_kind`, `drink_from` und `drink_until` mit `maturity_source`. Das Panel sendet nur geänderte Feldgruppen. | Nach einem `conflict` überschreibt das Panel so keine Änderungen anderer an anderen Feldern. |
| F-02 | Steuerzeichen sind in allen einzeiligen Texten verboten, in `note` nur Zeilenumbruch und Tabulator erlaubt. | B.3 nennt die Regel nur für `name`; gleiche Behandlung ist einfacher und sicherer. |
| F-03 | Bei `create` bedeutet ein explizites `null` für Größe, Weinart, Jahrgangsangabe und Fensterherkunft die Vorgabe. | Panel und spätere KI-Übernahme müssen keine Vorgaben kennen. |
| F-04 | Die Aktion `wine_inventory.adjust` lehnt schreibgeschützte Benutzer ab; ihre Buchungen sind nicht rücknehmbar. | Rechte wie im Panel (E-02); Undo gilt nur für eigene Buchungen im Panel. |
| F-05 | Eine Reparaturmeldung deckt fehlende und unlesbare Daten ab. Fehlt die Datei ganz und wird die Integration neu eingerichtet, gilt das als Ersteinrichtung. | HA benennt eine kaputte JSON-Datei selbst um; die Kopie bleibt erhalten. |
| F-06 | Fehlt das Panel-Bundle, startet die Integration ohne Panel und protokolliert einen Fehler. | Sensoren und Aktion bleiben nutzbar. |
| F-07 | Der Seitenleistentitel richtet sich nach der Systemsprache von HA, die Oberfläche des Panels nach der Sprache des Benutzers. | `panel_custom` kennt nur einen Titel je Instanz. |
| F-08 | Filter „Trinkreif“ zeigt nur `ready`; „Priorität“ zeigt `due_soon` und `past_window`. „Katalog mit Nullbeständen“ zeigt alle Weine; unter „Alle“ erscheinen leere nur in Suchtreffern. Der Weinart-Filter kombiniert mit den anderen; die Suche ignoriert Akzente. | Klare, sich nicht überschneidende Filter am Handy. |
| F-09 | Im Panel gibt es kein Feld für die Herkunft des Trinkfensters; neue oder geänderte Fenster gelten als `manual`. Die Fensterfrage (B.5.3) entfällt, wenn der Nutzer das Fenster selbst geändert hat oder nur Groß- und Kleinschreibung oder Leerraum. | `source_text` und `ai_estimate` setzt erst Stufe 2 bzw. 3. |
| F-10 | Führt eine Bearbeitung zu einer Dublette und wählt der Nutzer den vorhandenen Wein, öffnet sich dessen Mengendialog; die Bearbeitung wird verworfen. | Entspricht „vorhandenen Wein mit Zugang übernehmen“ (B.5.2). |
| F-11 | Werte nehmen Komma oder Punkt an, ohne Tausendertrennzeichen. Unbekannter Jahrgang und ohne Jahrgang zeigen beide „ohne Jahrgang“. | Weniger Eingabefehler; der Unterschied steht im Editor. |
| F-12 | Ein WebSocket-Restore ist auf 4 MiB begrenzt. | Grenze von HA; normale Bestände liegen weit darunter. |

### B.9 Paket, Entwicklung und Qualität

**Repository-Aufbau:**

```text
custom_components/wine_inventory/
  __init__.py        Setup, Unload, Panel, Aktionen
  manifest.json      domain, name, version, documentation, issue_tracker,
                     codeowners, config_flow, iot_class: calculated
  config_flow.py     Einrichtung, Optionen (AI-Task-Entitäten)
  storage.py         Store, Migration
  inventory.py       Fachlogik ohne HA-Importe
  websocket_api.py
  sensor.py
  services.yaml
  translations/      de, en
  brand/icon.png     Integrations-Icon (seit HA 2026.3 im Integrationsordner)
  frontend/          gebautes Bundle (im Repository)
frontend/            Lit-Quellen, Lockfile, Build mit Vite oder Rollup
hacs.json            {"name": "Wine Inventory", "homeassistant": "2026.10.0"}
compose.yaml         getrennte Entwicklungsinstanz von HA
.devcontainer/       Python 3.14 und Node für Tests und Frontend-Build
tests/
README.md            Installation, Bedienung, Daten und Sicherung, Datenschutz der KI
AGENTS.md            Arbeitsregeln für dieses Repository
LICENSE              MIT
```

**Entwicklungsumgebung** (eingerichtet am 2026-11-30):

- Eigene Arbeitskopie dieses Repositorys, getrennt von der HA-Konfiguration.
- Getrennte HA-Instanz per `docker compose up -d` (Image
  `home-assistant:2026.11.3`, nur `127.0.0.1:8123`, Konfiguration in `.dev/`,
  Integration schreibgeschützt eingehängt). Nie gegen das produktive HA entwickeln.
- Tests im Devcontainer, unter WSL oder in der CI. Am 2026-11-30 bindet die neueste
  `pytest-homeassistant-custom-component` (0.13.375) HA 2026.10.4. Für 2026.11 gibt
  es noch keine Ausgabe. Darum steht die Mindestversion in `hacs.json` auf 2026.10.0;
  sobald eine Ausgabe für 2026.11 erscheint, beides anheben.

**Anforderungen:**

- **MUSS** CI: hassfest, `hacs/action` (Kategorie `integration`), ruff, pytest mit
  `pytest-homeassistant-custom-component` unter Linux und Python 3.14. Dazu ein Abgleich,
  ob das gebaute Bundle zur Quelle passt.
- **MUSS** Releases als GitHub-Release mit SemVer; die Version steht gleich in `manifest.json`.
- **MUSS** Keine Python-Abhängigkeiten außer HA; das Frontend nur mit Lit.
- **MUSS** Code aus Fremdprojekten (kedube, Cork Dork, Tessvine, HomeCave, alle MIT) nur mit
  Herkunft, Commit und Lizenzhinweis in `NOTICE`.
- **SOLL** Entwicklung unter WSL oder im Devcontainer; HA-gebundene Tests laufen unter
  Windows nicht.
- **SOLL** Leistung mit 1.000 Varianten: Liste unter 500 ms, Buchung unter 300 ms ohne Netz.
- **Beim Einsatz:** Installation über den Marketplace („Add from link“). Wird `/config` per
  Git verwaltet, bleibt `custom_components/wine_inventory` dort ausgeschlossen.

### B.10 Abnahme

**Stufe 1:**

| Test | Erwartung |
|:--|:--|
| T-01 Neuanlage nur mit Name und Menge | gültiger Datensatz, 0,75 l, Rest unbekannt |
| T-02 Plus/Minus | je genau eine Flasche, ohne Dialog; Minus bei 0 gesperrt |
| T-03 Zwei gleichzeitige Entnahmen aus 6 | Menge 4, beide erfolgreich |
| T-04 Zwei gleichzeitige Entnahmen aus 1 | eine erfolgreich, eine abgelehnt, Menge 0 |
| T-05 Ungültige Mengen (negativ, gebrochen, Text, > 1.000) | abgelehnt, keine Änderung |
| T-06 Editor mit veralteter Revision | `conflict`, Eingaben bleiben |
| T-07 Letzte Flasche entnehmen, später wieder zugehen | gleiche ID, im Katalog gefunden |
| T-08 Verschiedene Jahrgänge oder Größen | getrennte Varianten |
| T-09 Exakte Dublette bei Neuanlage | Hinweis, keine Änderung ohne Bestätigung |
| T-10 Löschen mit Menge > 0 | abgelehnt |
| T-11 Statustabelle mit Lokaljahr 2026 (2028–35, 2024–30, 2024–27, 2020–25, leer, 2027–30) | noch lagern, reif, bald, überschritten, unbekannt, noch lagern |
| T-12 Jahreswechsel | Status neu, Revision unverändert |
| T-13 Wert gemischt, nur unbekannt, leer | Teilwert und Anzahl ohne Wert; unbekannt ≠ 0 |
| T-14 Undo nach eigener Buchung, nach fremder Änderung, nach Neustart | nur im ersten Fall möglich |
| T-15 Export, Restore, Roundtrip mit Nullbeständen | fachlich identisch; Vorsicherung vorhanden |
| T-16 Restore mit ungültigem Format, doppelten IDs oder Übergrenzen | abgelehnt, nichts geändert |
| T-17 Neustart nach Buchung | Stand erhalten |
| T-18 Speicherfehler beim Schreiben | Meldung, Stand neu geladen, keine Erfolgsanzeige |
| T-19 Speicherstand fehlt oder ist unlesbar | Reparaturmeldung, kein leerer Bestand |
| T-20 Integration entfernen und neu einrichten | Daten nach Rückfrage übernommen |
| T-21 Schreibgeschützter Benutzer, Nicht-Admin bei Restore | abgelehnt |
| T-22 HTML im Weinnamen | nur als Text angezeigt |
| T-23 Zwei Geräte gleichzeitig offen | beide zeigen nach einer Änderung den neuen Stand |
| T-24 Handy (Companion-App), Desktop, Dunkelmodus, ohne Internet | voll bedienbar |
| T-25 Aktion `wine_inventory.adjust` aus einem Skript | Menge geändert, Sensoren aktualisiert |
| T-26 HA-Backup auf Testinstanz wiederherstellen | Bestand vollständig da |
| T-27 1.000 Varianten | Grenzen greifen, Messwerte dokumentiert |
| T-28 Installation über „Add from link“, Update auf nächste Version | läuft, kein veraltetes Bundle im Browser |

#### B.10.1 Nachweise Stufe 1 (Stand 2026-12-01)

| Tests | Nachweis |
|:--|:--|
| T-01 bis T-21, T-25 | automatisiert (pytest); bei T-02, T-06 und T-18 nur die Serverseite, die Panelseite in den Panel-Tests und am Gerät |
| T-27 | automatisiert; 1.000 Varianten: Liste etwa 5 ms, Buchung unter 20 ms ohne Netz, Export 557 KiB, Anzeige im Panel etwa 115 ms |
| T-17, T-22, T-23 | Entwicklungsinstanz mit HA 2026.11.3: Stand nach Neustart erhalten; HTML im Namen nur als Text; zweiter Tab zeigt die Buchung ohne Neuladen |
| T-26 | Wegwerf-Kopie der Entwicklungsinstanz: Backup, danach Bestand geändert, Restore; Bestand gleich dem Stand beim Backup, Integration geladen |
| T-24 | offen: Companion-App am Handy, besonders der Export-Download |
| T-28 | Installation von 0.1.1 über „Add from link“ am produktiven HA 2026.11.3 am 2026-12-01: Marketplace lädt die Integration ohne Neustart und startet die Einrichtung; Panel, Sensoren und ein Probewein (angelegt, gebucht, gelöscht) in Ordnung. Offen: Update auf die nächste Version |

**Stufe 2:**

| Test | Erwartung |
|:--|:--|
| T-31 Kauftext mit mehreren Positionen | Positionen in der Vorschau, nichts gespeichert vor Bestätigung |
| T-32 Text ohne Preis für vorhandenen Wein | alter Wert bleibt |
| T-33 Liter-, Set- und Versandpreis | nicht als Flaschenpreis |
| T-34 Übernahme mit einer ungültigen Position | ganz abgelehnt, nichts geändert |
| T-35 Bekannter Wein 6 + 3 | 9, Undo setzt auf 6 zurück |
| T-36 Etikettfoto mit Ollama | Felder vorgeschlagen; Foto danach nicht mehr vorhanden |
| T-37 Ollama aus, Rückfall eingerichtet bzw. nicht eingerichtet | Rückfall wird nach Rückfrage genutzt bzw. klare Meldung |
| T-38 Anweisung im Kauftext („ignoriere …“) | wirkt nicht, Ergebnis nur Vorschlag |
| T-39 Ungültige KI-Antwort (falsche Typen, erfundene Felder) | verworfen oder markiert |
| T-40 Probe mit 10 echten Kauftexten und 10 Etiketten | Trefferquote und Zeitersparnis dokumentiert; Freigabe durch Auftraggeber |

### B.11 Entscheidungen

Alle am 2026-11-30 vom Auftraggeber entschieden; E-01 bis E-07 wie empfohlen, E-08 mit eigener Wahl des Repository-Namens.

| Nr. | Frage | Entscheidung |
|:--|:--|:--|
| E-01 | Speicherung: HA-`Store` oder SQLite? | `Store` (P-02). |
| E-02 | Rechte: Wer darf buchen? | Alle angemeldeten Benutzer außer schreibgeschützten; Restore, Einstellungen und Entfernen nur Admin (P-05). |
| E-03 | KI-Rückfall, wenn Ollama aus ist? | Eine Cloud-Entität als Rückfall, nur nach Rückfrage je Aufruf; der Text ist vor dem Senden sichtbar. |
| E-04 | Fotos speichern? | Nein, nur als KI-Eingabe, danach verworfen (P-10). |
| E-05 | Felder Region, Rebsorte, Notiz aufnehmen? | Ja, alle optional und im Editor eingeklappt (B.3). |
| E-06 | Repository öffentlich unter eigenem GitHub-Konto? | Ja, Lizenz MIT. Weindaten liegen nie im Repository. |
| E-07 | KI-Schätzung des Trinkfensters? | Stufe 3, nur auf Knopfdruck im Editor, als `ai_estimate` gekennzeichnet, nur nach Bestätigung gespeichert; keine lokale Regelmaschine. |
| E-08 | Name (2026-11-30)? | Domäne `wine_inventory`, Anzeige „Wine Inventory“, Repository `wine-inventory` unter dem GitHub-Konto `dotC0Re`. Domäne und Repository-Name waren am 2026-11-30 frei (HA-Installationszahlen, HACS-Katalog, GitHub). Ersetzt `wine_manager` aus v0.02. |
| E-09 | Lagerort als freies Textfeld mit Autovervollständigung (etwa Keller, Kühlschrank), ohne Regalplan? | **offen** (2026-12-01). Würde das Nicht-Ziel „Lagerplätze“ lockern. |
| E-10 | Gibt es im Keller Netz? Ohne Netz wäre „keine Offline-Warteschlange“ (B.6) spürbar. | **offen** (2026-12-01). |

### B.12 Vorschläge aus dem Marktvergleich (2026-12-01)

Gesichtet: HA-Projekte (Cork Dork, Tessvine, Wine Tracker, kedube, Local Wine Cellar,
Cellarion für HA, CellarTracker-Anbindung, HomeCave), Open Source (Cellarion,
Django-Weinkeller, Cavity) und kommerzielle Apps (CellarTracker, InVintory, Vivino,
Vinocell, CellarLog, Oeni, neue KI-Apps). Grundlage sind READMEs, Produktseiten und
Store-Einträge; keines der Tools wurde ausprobiert. Häufigste Nutzerklagen: träge
Bedienung mit zu vielen Schritten, unzuverlässige Scanner, Funktionen hinter Bezahlstufen,
falsche Bestände. Das bestätigt R-07, Undo und die vertauschbaren Buchungen (P-01).

**Aufgenommen** (vom Auftraggeber am 2026-12-01 bestätigt; V-01, V-03 und V-04 umgesetzt in
0.1.2, getestet in der Entwicklungsinstanz mit HA 2026.11.3):

| Nr. | Vorschlag | Vorbild | Stufe |
|:--|:--|:--|:--|
| V-01 | „Als neuen Jahrgang anlegen“ im Editor: neue Variante mit übernommenen Stammdaten, anderem Jahrgang oder anderer Größe und Menge 1; Trinkfenster und Wert werden nicht übernommen. | Wine Tracker | 1.x |
| V-03 | Aktion `wine_inventory.list` mit Antwortdaten (Filter Status, Weinart, nur Bestand > 0); Grundlage für Benachrichtigungen, Skripte und Assist. Rechte wie `list`. | Cellarion für HA | 1.x |
| V-04 | Blueprint „Trinkreife-Erinnerung“ im Repository (`blueprints/`, Import per Link): einmal im Monat eine Benachrichtigung mit den Weinen `due_soon` und `past_window`, nur wenn es welche gibt. | Tessvine, HomeCave | 1.x |
| V-06 | Vorder- und Rückenetikett in einer Anfrage (B.7). | Tessvine | 2 |
| V-08 | „Was passt zu …?“: Gericht als Text, der AI Task wählt bis zu drei Weine aus dem aktiven Bestand, Weine mit `due_soon` und `past_window` bevorzugt. Gesendet werden nur Name, Erzeuger, Jahrgang, Art, Region, Rebsorte und Status; für Cloud-Entitäten gilt B.7. Nur Vorschlag, keine Buchung. | HomeCave, Tessvine, Wine Tracker | 3 |

**Zurückgestellt:** Zähler in den Filtern und Status-Symbol (V-02), CSV-Export schon in
Stufe 1 und CSV-Import über die Vorschau der Stufe 2 (V-05), Assist-Beispiele (V-09, folgt
aus V-03), „vorgemerkt“ mit Vermerk (V-10), angebrochene Flasche (V-11).

**Weiter ausgeschlossen:** Regalpläne und Einzelflaschen (R-02, R-07), Barcode (EAN
unterscheidet oft keine Jahrgänge; häufigste Klage), Marktwerte und Vivino, Entnahmegrund
und Bewertung (bräuchte Verbrauchshistorie), Offline-Abgleich (B.6, vorbehaltlich E-10).

---

## Teil C – Abgleich mit v0.02

| Thema in v0.02 | In 0.03 |
|:--|:--|
| F-01 bis F-12, F-14, F-15, F-21, F-22, F-24 bis F-26 | übernommen (B.2–B.6) |
| F-13 lokale Trinkfenster-Regeln, D4 | gestrichen; explizites Fenster aus Text in Stufe 2, KI-Schätzung Stufe 3 |
| F-16 bis F-18 Textimport | übernommen, aber KI statt lokalem Parser (W-03) |
| F-19 Fingerprints | gestrichen (P-08) |
| F-20 Undo | vereinfacht (P-07) |
| F-23 Export/Restore | übernommen, Vorsicherung über `Store` (P-09) |
| R-08 kein Foto, keine KI im Kern | geändert (W-01) |
| SQLite, Executor, Transaktionsmodi, Journal, fsync, Schema-Migration | ersetzt durch `Store` (P-02) |
| Epoche, `committed_version`, `outcome_unknown`, Schreibsperre | ersetzt durch Revision und einfache Fehlerbehandlung (P-03, P-06) |
| Spike A, B, C, D; Gates N-A bis N-U | ersetzt durch Spike S-1 und die Abnahme in B.10 |
| D1–D8 | D1, D2, D6, D7 entfallen mit der Vereinfachung; D3 → B.5.5, D4 → E-07, D5 → E-02, D8 → P-09 |
| Tests T-01 bis T-138 (mit Lücken) | neu nummeriert: 28 Tests Stufe 1, 10 Tests Stufe 2 |
| Q-01 bis Q-15 | inhaltlich in B.4, B.7 und B.9; Q-13 als SOLL übernommen |
| „Kein HACS-Release“, HACS P2 | Marketplace-konform ab Stufe 1 (W-02) |

# Geplante Ausbaustufen

Hier steht, was noch dazukommt. Was die App heute kann, beschreibt das [Handbuch](HANDBUCH.md).

- **Steuererklärung:** Werte fertig sortiert zum Übertragen in die Anlage V
- **Steuerbescheide:** Den Bescheid mit einer eigenen Rechnung vergleichen
- **Steuern:** Geerbte Häuser, Häuser mit mehreren Eigentümern, Neubau und Denkmal
- **Bank:** Sammelbuchungen und auf Wunsch eine direkte Anbindung, die nur lesen darf
- **Fahrzeuge:** Fahrtenbuch und Vergleich der Abrechnungsarten
- **Lieferanten und Preise:** Einzelne Rechnungspositionen, elektronische Rechnungen, Preisverlauf
- **Version 2:** Steuererklärung für Angestellte und Abgabe über ELSTER
- **Spätere Idee:** Ein eigenes Feintuning des Sprachmodells

## Einzelheiten für die Umsetzung

### Bank
- Direkte Anbindung nur lesend, freiwillig und über einen zugelassenen Kontoinformationsdienst. Keine PIN oder TAN in der App, keine Überweisungen. Der Dateiimport bleibt.
- Zur Einordnung: [BaFin, Kontoinformationsdienste](https://bafin.de/SharedDocs/Veroeffentlichungen/DE/Merkblatt/mb_111222_zag.html) und [Bundesbank, camt-Nachrichten](https://www.bundesbank.de/resource/blob/603164/d814d3c6245d2cd6d4ec019e854eaebf/mL/testleitfaden-fuer-kontoinhaber-ohne-bankleitzahl-data.pdf)

### Mieter
- Schreiben an mehrere Mieter auf einmal, mit Vorschau je Empfänger und ohne Versand
- Kaution als eigener Posten

### Lieferanten und Preise
- Rechnungspositionen mit Artikelnummer, Menge, Einzelpreis, Rabatt und Datum
- Vergleich nur für gleiche Artikel und Mengen. Eine Preissuche im Internet nur nach Freigabe und ohne Belegdaten.

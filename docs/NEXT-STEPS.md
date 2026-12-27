# Nächste Schritte

Offene Punkte nach Version 0.4.0. Was fertig ist, steht in [Was ist neu?](../CHANGELOG.md). Die Übersicht für Nutzer ist [Geplante Ausbaustufen](ROADMAP.md). Neue Ideen kommen zuerst hierher.

## Vereinbart, Reihenfolge nach Absprache

- **Anlage V:** Werte je Haus und Steuerjahr zum Übertragen in Mein ELSTER. Zuordnung je Steuerjahr getrennt.
- **Steuerbescheide:** Bescheid mit eigener Tarifrechnung vergleichen, passende Urteile vorschlagen. Urteile nie ungeprüft in Steuerregeln übernehmen.
- **Fahrzeuge:** Anlagenverzeichnis und Historie, Fahrtenbuch, Vergleich der Abrechnungsarten für privat, gewerblich und angestellt.
- **Lieferanten und Preise:** Rechnungspositionen, elektronische Rechnungen (XRechnung, ZUGFeRD), Preisverlauf. Externe Preise nur nach Freigabe.
- **Version 2:** Steuererklärung für Angestellte, getrennt vom Immobilienbestand. Abgabe über ELSTER nach Prüfung von Schnittstelle und Lizenz.

## Offene Punkte zu vorhandenen Funktionen

### Test mit echten Daten
- Kontoauszüge und Mieteingänge mit einer echten Datei aus dem Online-Banking
- Belege von HORNBACH und anderen Lieferanten (Rechnungsnummer)
- Fachliche Abnahme der Steuerbeträge
- App auf einem fremden Windows-Rechner

### Steuern
- Ein Haus mit mehreren Eigentümern und deren Anteilen
- Geerbte und geschenkte Häuser, eigene Nutzung, Gebäude ohne Wohnungen
- Kürzere Nutzungsdauer laut Gutachten, höhere Abschreibung bei Neubau und Denkmal
- Weitere Paragrafen für Vermieter in die beobachteten Gesetzestexte aufnehmen, nach gemeinsamer Auswahl

### Mieter und Bank
- Schreiben an mehrere Mieter auf einmal, mit Vorschau je Empfänger und ohne Versand
- Nebenkosten: Heizkosten selbst verteilen, abweichendes Abrechnungsjahr
- Sammelbuchungen in camt.053, ältere MT940-Dateien, direkte Anbindung nur lesend

### Technik
- Eigene Wissensnotizen verschlüsseln
- Lizenz für den Quellcode festlegen
- Branches `release/0.3.0` und `feature/local-ollama` löschen, sie sind vollständig enthalten (nur nach Freigabe)

## Spätere Ideen

- Eigenes Feintuning des Sprachmodells

# Nächste Schritte

Offene Punkte. Was fertig ist, steht in [Was ist neu?](../CHANGELOG.md). Die Übersicht für Nutzer ist [Geplante Ausbaustufen](ROADMAP.md). Neue Ideen kommen zuerst hierher.

## Vereinbart, Reihenfolge nach Absprache

- **Version 2:** Steuererklärung für Angestellte, getrennt vom Immobilienbestand. Abgabe über ELSTER nach Prüfung von Schnittstelle und Lizenz.

## Offene Punkte zu vorhandenen Funktionen

### Test mit echten Daten
- Kontoauszüge und Mieteingänge mit einer echten Datei aus dem Online-Banking
- Belege von HORNBACH und anderen Lieferanten (Rechnungsnummer)
- Fachliche Abnahme der Steuerbeträge
- App auf einem fremden Windows-Rechner

### Steuern
- Anlage V 2026: Zeilennummern in `server/tax_rules.json`, Abschnitt `rental.form`, ergänzen, sobald das Formular veröffentlicht ist (voraussichtlich Anfang 2027)
- Anlage V: Gewerberäume, Garagen, Ferienwohnungen, verteilter Erhaltungsaufwand und Umsatzsteuer als eigene Zeilen
- Steuerbescheide: Erkennung an echten Bescheiden prüfen, Solidaritätszuschlag und Kirchensteuer vergleichen, Feiertage der Länder, bekannte Aktenzeichen für einen Einspruch mit Ruhen des Verfahrens
- Fahrzeuge: Umsatzsteuer auf die private Nutzung, mehrere privat genutzte Fahrzeuge, Leasing und Sonderzahlung, Elektroautos aus der Zeit vor 2019, Fahrten vom Handy eintragen, Fahrten zum Haus aus dem Fahrtenbuch übernehmen
- Fahrzeuge für Angestellte: mit Version 2
- Anlage FE-V und FE-V-Objekt: Zeilennummern für gemeinsame Häuser
- Fahrten bei gemeinsamen Häusern je Person statt nach Anteil
- Geerbte und geschenkte Häuser, eigene Nutzung, Gebäude ohne Wohnungen
- Kürzere Nutzungsdauer laut Gutachten, höhere Abschreibung bei Neubau und Denkmal
- Weitere Paragrafen für Vermieter in die beobachteten Gesetzestexte aufnehmen, nach gemeinsamer Auswahl

### Mieter und Bank
- Schreiben an mehrere Mieter auf einmal, mit Vorschau je Empfänger und ohne Versand
- Nebenkosten: Heizkosten selbst verteilen, abweichendes Abrechnungsjahr
- Sammelbuchungen in camt.053, ältere MT940-Dateien, direkte Anbindung nur lesend

### Lieferanten und Preise
- Erkennung der Positionen an echten Rechnungen prüfen, besonders HORNBACH
- Positionen je Lieferant anlernen, wenn eine Rechnung anders aufgebaut ist
- Preis je Liter oder Meter bei verschiedenen Packungsgrößen, Versandkosten verteilen
- Preise aus dem Internet nur nach Freigabe und ohne Belegdaten

### Technik
- Eigene Wissensnotizen verschlüsseln
- Lizenz für den Quellcode festlegen
- Branches `release/0.3.0` und `feature/local-ollama` löschen, sie sind vollständig enthalten (nur nach Freigabe)

## Spätere Ideen

- Eigenes Feintuning des Sprachmodells

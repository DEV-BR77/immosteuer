# Geplante Ausbaustufen

Hier steht, was noch dazukommt. Was die App heute kann, beschreibt das [Handbuch](HANDBUCH.md).

- **Mieterverwaltung:** Erwartete und bezahlte Miete je Vertrag. Fehlt etwas, liegt die Zahlungserinnerung fertig ausgefüllt bereit.
- **Bank:** Weitere Kontoauszug-Formate, Sammelbuchungen und auf Wunsch eine direkte Anbindung, die nur lesen darf
- **Steuern:** Geerbte und verbilligt vermietete Häuser, Neubau und Denkmal, Prüfung von Steuerbescheiden
- **Fahrzeuge:** Fahrtenbuch und Vergleich der Abrechnungsarten
- **Lieferanten und Preise:** Einzelne Rechnungspositionen, elektronische Rechnungen, Preisverlauf
- **Zugang und Aktualisierung:** Schlüssel für ein vergessenes Passwort, neue Version per Knopf
- **Version 2:** Steuererklärung für Angestellte
- **Spätere Idee:** Ein eigenes Feintuning des Sprachmodells

# Einzelheiten für die Umsetzung

## 0.4 – Sichere Stammdaten und Zahlungsabgleich

### Stammdaten und Mietverhältnisse
- Vermieter-/Eigentümerprofile: natürliche Person, Einzelunternehmen oder andere Organisation; Name/Firmierung, Anschrift, Kontakt, optional Steuernummer/USt-IdNr. und Zahlungskonto. Je Objekt eine Zuordnung; kein automatischer Schluss auf die steuerliche Einkunftsart.
- Mieter: Name, Kontakt, Korrespondenzadresse, optional Zahlungsreferenz und für den Abgleich erforderliche Kontoinformationen. Keine unnötigen Identitätsdaten.
- Mietverhältnis als eigene Entität: objekt-/wohnungsbezogen, mehrere Vertragspartner möglich, Mietbeginn/-ende, Kaltmiete, Vorauszahlungen, Fälligkeit, Kaution getrennt; historisierte Betragsänderungen mit Gültigkeit. Historische Verträge nicht durch neue Stammdaten überschreiben.
- Mieterübersicht, Suche, Filter, Detaildialog; wechselseitige Verknüpfungen zu Wohnung, Mietvertrag, Dokumenten und Zahlungen.

### Dokumenterstellung
- Der vorhandene manuelle Editor bleibt erhalten. Start aus Mieterdetail, Wohnung oder Mietdokumente; Empfänger/Absender, Vertrag, Objekt und geprüfter Abrechnungszeitraum werden vorgeschlagen.
- Serienerstellung für explizit ausgewählte Mietverhältnisse/Objekte: Auswahl, Vorschau je Empfänger, Vollständigkeits-/Plausibilitätsprüfung und Bestätigung vor Archivierung. Kein automatischer Versand, keine pauschale Mieterhöhung. Empfänger bekommen keine Daten anderer Mieter.
- Vermieterprofile liefern korrekte Absenderdaten; Steuerkennzeichen nur nach Bedarf im Dokument. Vorlagen/Schreiben je Dokumenttyp; Originale und freigegebene Entwürfe mit historisierten Stammdaten verknüpfen.

### Bankumsätze und Soll-/Ist-Abgleich
- Eigener Importbereich unter Buchungen/Zahlungen, zunächst lokal und offline: strukturierte Bank-CSV mit Spaltenzuordnung, camt.053 XML, optional ältere MT940-Dateien, PDF-Kontoauszug (Text/OCR, immer prüfpflichtig).
- Importvorschau, Konto/Zeitraum, eindeutige Bankreferenz sowie robuste Dublettenprüfung; keine Doppelbuchung bei erneutem oder überlappendem Import. Originalauszug sicher im Dokumentenarchiv ablegen.
- Soll-Beträge aus gültigem Mietverhältnis, tatsächliche Bankgutschriften und belegte manuelle Zahlungen separat. Kein Zahlungsrückstand allein aus fehlendem oder lückenhaftem Kontoauszug ableiten.
- Zuordnung nach Referenz, Betrag, Monat, Absender/IBAN; Teil-, Sammel-, Überzahlungen, Rücklastschrift, Zahlungen durch Dritte, Kaution und Nebenkosten berücksichtigen. Unklare Treffer bleiben im Prüfkorb.
- Bestätigte Bankbuchung mit bestehendem Beleg/Buchung verbinden, statt Einnahmen/Ausgaben zu verdoppeln. Manueller Abgleich und Korrekturprotokoll. Kein automatischer Versand von Mahnungen.

### Sicherheit
- Zentrale lokale, verschlüsselte Speicherung der Stammdaten, Dokumente, Indexe und Backups; Schlüssel-/Zugriffskonzept und Migration des bisherigen Browserbestands.
- Backup mit wählbarem Speicherort, Intervall und Versionen; verifizierbare Wiederherstellung, kein Schlüssel im Git-Repository.

## Folgeschritt – optionale Bankanbindung
- Bankabhängig offizieller Nur-Lese-Abruf, z. B. über registrierten/zugelassenen Kontoinformationsdienst mit direkter Kundenbeziehung und ausdrücklicher Freigabe. FinTS/EBICS als bank-/vertragsabhängige Alternativen prüfen.
- Einstellbarer Abrufintervall, letzter erfolgreicher Abruf, Synchronisationshistorie, Widerruf, erneute Freigabe bei Bedarf; kein Karten-/PIN-/TAN-Speicher in ImmoSteuer und keine Zahlungsinitiierung.
- Online-Zugriff ist separat optional; Dateiimport, lokale Datenhaltung und KI bleiben offline nutzbar. Auswahl der Bank/Anbindung erst anhand tatsächlicher Bank, Vertragsumfang, Kosten und regulatorischer Prüfung.

Quellen zur technischen/regulatorischen Einordnung:
- BaFin: [Hinweise zum Zahlungsdiensteaufsichtsgesetz, Kontoinformationsdienste](https://bafin.de/SharedDocs/Veroeffentlichungen/DE/Merkblatt/mb_111222_zag.html)
- Deutsche Bundesbank: [Testleitfaden für sonstige Kontoinhaber (camt-Nachrichten)](https://www.bundesbank.de/resource/blob/603164/d814d3c6245d2cd6d4ec019e854eaebf/mL/testleitfaden-fuer-kontoinhaber-ohne-bankleitzahl-data.pdf)
## Folgeschritt – Lieferanten- und Preisanalysen

- Lieferantenstammdaten mit Aliasen, Einkaufshistorie, Ausgaben nach Lieferant/Kategorie/Jahr/Objekt.
- Belegpositionen separat erfassen: Artikelnummer/EAN, Hersteller, Bezeichnung, Verpackungseinheit, Menge, Einzelpreis, Rabatt, Netto/Brutto und Datum.
- Vergleich der historischen Beschaffungspreise nur fuer identische oder nachvollziehbar vergleichbare Produkte und Mengen; Versand, Rabatte, Verfuegbarkeit und Steuerausweis beruecksichtigen.
- Optionaler, explizit freigegebener Online-Preisvergleich erst in einer getrennten Erweiterung, mit Quellen und Stand. Keine Belegdaten oder Kundendaten fuer eine Websuche versenden. Empfehlungen zur naechsten Beschaffung, keine automatische Bestellung.

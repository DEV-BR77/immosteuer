# Release-Abgrenzung und nächste Schritte

## 0.2.10 – aktueller Teststand
- Demo-Kosten, Fahrzeugverwaltung, Kaufzahlungen 2025 und Planwerte 2027
- Belegverknüpfung, fahrzeugbezogene Buchungen, Kosten-/AfA-Modell
- Steuerempfehlungen mit Quellen, Sonderausgaben und Arbeitgeberleistungen als Prüfpunkte
- Bewusster Initial-Reset und Excel-Vorlage; noch kein vollständiger Excel-Importer

- Automatische lokale Steueranalyse beim Start/nach Datenänderungen/alle 30 Minuten; öffentlicher, optionaler Quellenmonitor mit Eingangskorb und fachlicher Einordnung. Live-Abruf der amtlichen Quellen und weitere fachliche Berechnungsregeln offen.

## 0.3 – KI, Test und Bedienbarkeit
- Globale kompakte Assistenz, Spracheingabe/-ausgabe und Modellverwaltung ausbauen und Ende-zu-Ende prüfen.
- Lokale semantische Suche/Embeddings und kontrollierte Tool-Calls: Implementierung und simulierte Tests vorhanden; Browser-/Live-Modellabnahme noch offen. Keine Daten erfinden.
- Gesamtübersicht der Empfehlungen priorisieren: Datenlücken, bestätigte Potentiale, Steuer-/Liquiditätswirkung und Nachweisstatus. Keine Addition überlappender Vorteile.

## 0.4 – sicherer produktiver Datenbestand (vor Echtdaten)
- Verschlüsselte Datenbank und Dateiablage, Zugriffsschutz, versionierte automatische Backups und getestete Wiederherstellung.
- Stammdaten: Eigentümer/Vermieter, Mieter, Objekte, Wohnungen, Mietverträge/Vertragspartner; Zuordnungen und Historie.
- Vollständiger Import aus ImmoSteuer-Stammdatenimport.xlsx: Vorschau, referenzielle Prüfung, Dubletten, atomare Übernahme. Keine Mischung mit Demo.
- Bankauszug (CSV/camt.053/PDF), Zahlungseingänge und Soll-/Ist-Abgleich; kein automatischer Mahnungsversand. Online-Banking optional später.
- Dokumenterstellung aus Verträgen; Serienentwürfe mit Freigabe und rechtlichen Prüfungen.

## Ebenfalls bereits vereinbart – steuerliche und fachliche Erweiterungen
- Anlagenverzeichnis, Fahrzeughistorie, Fahrtenbuch, tatsächliche Privatnutzung und steuerlich differenzierter Vergleich (privat/gewerblich, Arbeitnehmer/Selbstständige, AfA-Methoden, Vorsteuer, Kostendeckelung, Fahrten Wohnung/Betriebsstätte).
- Persönliche Einkommensteuer-Berechnung getrennt von Immobilien-/Betriebsrechnung: Sonderausgaben, Vorsorge, Kinderbetreuung je Kind, weitere Abzüge, Erholungsbeihilfe/Arbeitgeberzuschüsse anhand Rechtsstand und Voraussetzungen. Entnahmen und Einlagen gesondert verbuchen; kein steuerfreies Urlaubsbudget für Inhaber.
- Preisvergleiche und Lieferantenstatistik auf Artikelebene; aktuelle externe Preise nur optional mit ausdrücklicher Freigabe.
- Gesetzesänderungen versioniert je Steuerjahr, Quellen und Freigabe durch fachkundige Person; keine automatisch bestätigte Steuerberatung.
- Produktivreife: Browser-Ende-zu-Ende-Tests, Migration/Reset mit Sicherung und Wiederherstellung, Sicherheitsprüfung, Abschluss der offenen Aufgaben.

## Backlog – neu vereinbart, nach dem aktuellen Umfang
- Eigenständige Arbeitnehmer-Steuererklärung: Lohnsteuerbescheinigung, Werbungskosten, Vorsorge, Sonderausgaben, familienbezogene Angaben, weitere Einkünfte, Jahresregeln, Vergleichsrechnung und Erklärungsvorbereitung. Getrennt vom Immobilien-/Betriebsbestand. Spätere ELSTER-Anbindung nur nach gesonderter Schnittstellen- und Sicherheitsprüfung.

### Rechtsquellen und Bescheide (0.3)
- Text-Themensichtung, Quellenarchiv, Übernahmehistorie und bestätigter Bescheidvergleich umgesetzt. Automatische Volltextbeschaffung, fachlich geprüfte Anwendbarkeit, Live-Abruf und Live-Modellabnahme offen. PDF über HTML-Druckvorlage.

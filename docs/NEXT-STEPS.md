# Verbindlicher Umsetzungsumfang und Abgrenzung

Alle bereits vereinbarten Funktionen gehören zum Umsetzungsumfang. Diese Liste kennzeichnet den Fortschritt; offene vereinbarte Funktionen werden nicht als neue Ideen verschoben.

## 0.2.10 – lokaler Teststand (main)
- Implementiert: Musterkosten, zwei Fahrzeuge, Fahrzeugbuchungen, Cockpit-Kennzahlen, Initial-Reset, Steuerempfehlungen, leere Excel-Vorlage.
- Automatische Steueranalyse beim Start/nach Datenänderungen/alle 30 Minuten im geöffneten Browser; optionaler öffentlicher Rechtsquellenmonitor mit Eingangskorb und fachlicher Einordnung. Logik-, Parser- und Browser-Smoke-Test bestanden. Live-Abruf und fachliche Regelübernahme offen.

## 0.3 – KI, Test und Bedienbarkeit (Entwicklung)
- Globale kompakte Assistenz und Einstellungen implementiert, UI-Logiktests bestanden.
- Lokale semantische Embeddings und echte kontrollierte LLM-Tool-Calls implementiert, simulierte Tests bestanden. Browser-/Live-Modellabnahme und Integration mit dem Datentresor noch offen.
- Lokales Wörterbuch für Sprachkorrekturen implementiert und Logiktest bestanden. Offen: Lernfunktion für neue Aufgaben; vollständige Live-Abnahme; priorisierte Gesamtübersicht ohne Addition überlappender Vorteile.

## Gemeinsamer Steuerrechenkern – verbindlicher Architekturumbau
- Implementiert: zentrale Jahresregeln, gemeinsame Python-Berechnung für Personal/Szenarien und tarifliche Einkommensteuer, API und KI-Tools nutzen dieselben Methoden; 2027 Planung nach 2026.
- Umgesetzt: gemeinsame deklarative Formeln der regelmäßigen Prüfhinweise (AfA, Fahrzeuge, Personal, Finanzierung und Investitionsmodelle), persönliche zusätzliche Abzüge mit Kinderbetreuung je Kind, priorisierte Einzelvergleiche und kombinierter Vergleich nach Bestätigung. Gespeicherte Modelle werden bei Änderung der Buchungs-/Dokumentgrundlage als nicht aktuell gekennzeichnet. Offen: vollständige fachliche Verlust-/Abzugsprüfung, weitere Sonderfälle und detaillierte persönliche Eingabe-/Nachweispflege. Keine automatische Ableitung steuerlicher Einkünfte aus Zahlungssalden. Vollständige Arbeitnehmererklärung weiterhin Backlog.

## 0.4 – Stammdaten, Datentresor und Zahlungen (Entwicklung)
- Entwickelt und Parser-/Krypto-Logiktests bestanden: XLSX-Import mit Vorschau und Referenz-/Dublettenprüfung; Vermieter, Mieter, Verträge/Vertragspartner; Zuordnung zu Wohnungen; Vorbefüllung von Mietdokumententwürfen.
- Entwickelt: separater passwortgeschützter lokaler AES-GCM-Datentresor für Browser-Metadaten und Archivdateien, verschlüsselte Sicherung, Wiederherstellung in leeren Tresor, versionierte automatische Sicherung in einen gewählten Ordner bei geöffneter entsperrter App. Keine Freigabe für Echtdaten bis Browsertests, Sicherheitsprüfung, Sicherungs-/Wiederherstellungstest und Migration. Serverseitige Wissensdatenbank noch nicht verschlüsselt; keine serverseitigen persönlichen Daten verwenden.
- Umgesetzt: Tresor in lokaler SQLite-Datenbank mit Übernahme aus dem Browser, feste Buchungskategorien, Oberfläche in Themen-Dateien. Offen: Abnahme unter Windows, Verschlüsselung der Wissensnotizen.
- Offen: robuste Stammdatenpflege und Historisierung, Mieterdetail-/Objektverknüpfungen, Serienentwürfe mit Vorschau und Freigabe; kein automatischer Versand.
- Implementiert und isolierter Browsertest bestanden: EUR-CSV und einfache camt.053-Kontoauszüge, Vorschau, Dublettenprüfung, getrennte verschlüsselte Bankbewegungen und manuelle Zuordnung zu vorhandenen Ist-Buchungen. CSV-Formate von über 20 Banken werden selbst erkannt (`dist/js/bank-formats.js`). Offen: Sammelbuchungen, Originaldateiarchivierung, PDF-Kontoauszüge, Soll-/Ist-Abgleich auf Vertragsebene, optionale Bankanbindung nach Bank-/Anbieterprüfung. Kein automatischer Rückstand bei unvollständiger Kontoübersicht.

## Einstieg und Menü (0.4)
- Umgesetzt: neue Oberfläche nach dem freigegebenen Entwurf, Hinweise, Spielraum, Vergleiche, Auswertung, Steuer je Vermieter. Die frühere automatische Steueranalyse ist dadurch ersetzt. Offen: ein Haus mit mehreren Eigentümern und deren Anteilen.
- Umgesetzt: Zielgruppen, Menüpunkte mit Unterseiten, Assistent als Seitenfenster, nächste Aufgaben. Offen: Live-Test des Assistenten mit lokalem Modell, Feinschliff in der Gesamtabnahme.

## Ebenfalls bereits vereinbart – steuerliche und fachliche Erweiterungen
- Fahrzeug-Anlagenverzeichnis, Fahrzeughistorie, Fahrtenbuch, tatsächliche Privatnutzung und steuerlich differenzierter Vergleich (privat/gewerblich, Arbeitnehmer/Selbstständige, AfA-Methoden, Vorsteuer, Kostendeckelung, Fahrten Wohnung/Betriebsstätte).
- Persönliche Einkommensteuer-Berechnung getrennt von Immobilien-/Betriebsrechnung: Sonderausgaben, Vorsorge, Kinderbetreuung je Kind, weitere Abzüge, Erholungsbeihilfe/Arbeitgeberzuschüsse anhand Rechtsstand und Voraussetzungen. Entnahmen und Einlagen gesondert verbuchen; kein steuerfreies Urlaubsbudget für Inhaber.
- Preisvergleiche und Lieferantenstatistik auf Artikelebene; aktuelle externe Preise nur optional mit ausdrücklicher Freigabe.
- Gesetzesänderungen je Steuerjahr versionieren, Quellen und fachkundige Prüfung; keine pauschalen garantierten Einsparungen.
- Zusammengefasste, priorisierte Steuerempfehlungen mit Nachweisen, Steuer-/Liquiditätswirkung und ohne doppelte Anrechnung.

## Demo und eigene Daten, geführter Start (0.4)
- Umgesetzt: getrennte Bestände mit Umschalter, Kacheln beim Start, geführte Einrichtung, Excel-Import auch in einen gefüllten Bestand.
- Frische Installation unter Windows wird automatisch auf einem Testrechner von GitHub geprüft (Einrichtung, Sprache, Ollama).

## Einrichtung und Steuern als eine Liste (0.4)
- Umgesetzt: eine Ablaufliste (`dist/js/setup.js`), Seite je Haus mit Bearbeiten, vereinfachte Startseite und Steuerseite (`dist/js/taxes.js`), Beta-Hinweis bei „Angestellt“. Jede Nutzungsart bringt nur eigene Schritte und Regeln mit, damit Angestellte in Version 2 ohne Umbau dazukommen.
- Offen: fachliche Abnahme der Beträge, geerbte und geschenkte Häuser, eigene Nutzung und verbilligte Vermietung, Gebäude ohne Wohnungen, kürzere Nutzungsdauer laut Gutachten, höhere Abschreibung bei Neubau und Denkmal.

## Mieterverwaltung – Schreiben ohne Formular (Anforderung vom 27.12.2026)
- Niemand soll für ein Schreiben ein Formular ausfüllen. Fehlt eine Miete, zeigt die App das beim Mieter und bietet **Zahlungserinnerung erstellen** an. Der Brief ist aus Vertrag, Mieter, Vermieter und Zahlungen fertig ausgefüllt. Lesen, bei Bedarf ändern, als PDF speichern.
- Ebenso für Mietanpassung und Zahlungsvereinbarung, jeweils beim Mieter. Nichts wird automatisch verschickt.
- Ersetzt die heutige Seite **Mietdokumente**. Braucht den Abgleich von Soll und Ist je Vertrag.

## Wiederherstellungsschlüssel
- Beim Festlegen des Passworts einen Schlüssel zum Ausdrucken oder Speichern anbieten, mit dem sich ein neues Passwort setzen lässt. Heute gibt es ohne das Passwort keinen Zugang mehr. Vor der Weitergabe umsetzen; betrifft Tresorformat und Sicherungen, deshalb eigenes Paket.
- Passwort ändern im geöffneten Bestand.

## Weitergabe an andere (Vorschlag, noch nicht freigegeben)
- Nach der Gesamtabnahme `release/0.4.0` nach `main` übernehmen, Tag `v0.4.0` setzen und eine Veröffentlichung mit `ImmoSteuer.zip` anlegen. Der Link zum Weitergeben ist dann `https://github.com/DEV-BR77/immosteuer/releases/latest`. Bis dahin liefert GitHub den alten Stand 0.2.10.
- Umgesetzt: Hinweis auf neue Versionen und Aktualisierung per Knopf. Die Veröffentlichung muss `ImmoSteuer.zip` heißen und genau einen Ordner enthalten.
- Offen davor: Test auf einem fremden Windows-Rechner; Verschlüsselung der Wissensnotizen; Lizenz für den Quellcode; Freigabe für echte Daten.
- Danach `release/0.3.0` und `feature/local-ollama` löschen, beide sind vollständig in 0.4.0 enthalten.

## Belege automatisch auslesen
- Umgesetzt: Lieferant selbst erkennen, Fundstellen und Korrekturen je Lieferant merken, Buchungsvorschlag, Warnung vor doppelten Rechnungen.
- Offen: Test mit echten Belegen von HORNBACH und anderen (Rechnungsnummer), elektronische Rechnungen (XRechnung, ZUGFeRD), einzelne Rechnungspositionen (gehört zum Paket Lieferanten und Preise).

## Gesamtabnahme – Design und Seitenkonzept
- Buchung erfassen (Hinweis vom 27.12.2026): Beim manuellen Erfassen gehört der Beleg dazu. Beleg direkt im Dialog hinzufügen oder auswählen, statt ihn vorher getrennt zu archivieren. Einnahme/Ausgabe und Kategorien übersichtlicher führen.

## Backlog für neue Ideen
Nur nach der aktuellen Umfangsabgrenzung zusätzlich vereinbarte Erweiterungen hier eintragen.

- **Spätere Idee:** Eigenes Feintuning des Sprachmodells (Björn, 27.12.2026). Nicht Teil der ersten Version.
- Weitere Paragrafen für Vermieter in die beobachteten Gesetzestexte aufnehmen, nach gemeinsamer Auswahl.

- **Version 2, nicht Teil der ersten Version (Entscheidung vom 27.12.2026).** In der ersten Version nur als Beta gekennzeichnet. Eigenständige Arbeitnehmer-Steuererklärung: Lohnsteuerbescheinigung, Werbungskosten, Vorsorge, Sonderausgaben, familienbezogene Angaben, weitere Einkünfte, Jahresregeln, Vergleichsrechnung und Erklärungsvorbereitung. Getrennt vom Immobilien-/Betriebsbestand. Spätere ELSTER-Anbindung nur nach gesonderter Schnittstellen- und Sicherheitsprüfung.

### Rechtsquellen und Bescheide (0.3)
- Text-Themensichtung, Quellenarchiv, Übernahmehistorie und bestätigter Bescheidvergleich umgesetzt. Automatische Volltextbeschaffung, fachlich geprüfte Anwendbarkeit, Live-Abruf und Live-Modellabnahme offen. PDF über HTML-Druckvorlage.

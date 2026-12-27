# Verbindlicher Umsetzungsumfang und Abgrenzung

Alle bereits vereinbarten Funktionen gehören zum Umsetzungsumfang. Diese Liste kennzeichnet den Fortschritt; offene vereinbarte Funktionen werden nicht als neue Ideen verschoben.

## 0.2.10 – lokaler Teststand (main)
- Implementiert: Musterkosten, zwei Fahrzeuge, Fahrzeugbuchungen, Cockpit-Kennzahlen, Initial-Reset, Steuerempfehlungen, leere Excel-Vorlage.
- Automatische Steueranalyse beim Start/nach Datenänderungen/alle 30 Minuten im geöffneten Browser; optionaler öffentlicher Rechtsquellenmonitor mit Eingangskorb und fachlicher Einordnung. Logik-, Parser- und Browser-Smoke-Test bestanden. Live-Abruf und fachliche Regelübernahme offen.

## 0.3 – KI und Bedienung (Entwicklung)
- Globale kompakte Assistenz und Einstellungen implementiert, UI-Logiktests bestanden.
- Offen: lokale semantische Embeddings, echte kontrollierte LLM-Tool-Calls, Lern-/Korrekturfunktion für Sprachabfragen und Aufgaben, vollständiger Live-Test und Integration mit dem Datentresor.

## 0.4 – Stammdaten, Datentresor und Zahlungen (Entwicklung)
- Entwickelt und Parser-/Krypto-Logiktests bestanden: XLSX-Import mit Vorschau und Referenz-/Dublettenprüfung; Vermieter, Mieter, Verträge/Vertragspartner; Zuordnung zu Wohnungen; Vorbefüllung von Mietdokumententwürfen.
- Entwickelt: separater passwortgeschützter lokaler AES-GCM-Datentresor für Browser-Metadaten und Archivdateien, verschlüsselte Sicherung, Wiederherstellung in leeren Tresor, versionierte automatische Sicherung in einen gewählten Ordner bei geöffneter entsperrter App. Keine Freigabe für Echtdaten bis Browsertests, Sicherheitsprüfung, Sicherungs-/Wiederherstellungstest und Migration. Serverseitige Wissensdatenbank noch nicht verschlüsselt; keine serverseitigen persönlichen Daten verwenden.
- Offen: robuste Stammdatenpflege und Historisierung, Mieterdetail-/Objektverknüpfungen, Serienentwürfe mit Vorschau und Freigabe; kein automatischer Versand.
- Offen: Bankauszug (CSV/camt.053/PDF), Zahlungseingänge und Soll-/Ist-Abgleich; kein automatischer Rückstand bei unvollständiger Kontoübersicht; optionale Bankanbindung nach Bank-/Anbieterprüfung.

## Ebenfalls bereits vereinbart – steuerliche und fachliche Erweiterungen
- Fahrzeug-Anlagenverzeichnis, Fahrzeughistorie, Fahrtenbuch, tatsächliche Privatnutzung und steuerlich differenzierter Vergleich (privat/gewerblich, Arbeitnehmer/Selbstständige, AfA-Methoden, Vorsteuer, Kostendeckelung, Fahrten Wohnung/Betriebsstätte).
- Persönliche Einkommensteuer-Berechnung getrennt von Immobilien-/Betriebsrechnung: Sonderausgaben, Vorsorge, Kinderbetreuung je Kind, weitere Abzüge, Erholungsbeihilfe/Arbeitgeberzuschüsse anhand Rechtsstand und Voraussetzungen. Entnahmen und Einlagen gesondert verbuchen; kein steuerfreies Urlaubsbudget für Inhaber.
- Preisvergleiche und Lieferantenstatistik auf Artikelebene; aktuelle externe Preise nur optional mit ausdrücklicher Freigabe.
- Gesetzesänderungen je Steuerjahr versionieren, Quellen und fachkundige Prüfung; keine pauschalen garantierten Einsparungen.
- Zusammengefasste, priorisierte Steuerempfehlungen mit Nachweisen, Steuer-/Liquiditätswirkung und ohne doppelte Anrechnung.

## Backlog für neue Ideen
Nur nach der aktuellen Umfangsabgrenzung zusätzlich vereinbarte Erweiterungen hier eintragen. Derzeit keine neuen Punkte.

# Gemeinsamer Steuerrechenkern

## Architektur und Abgrenzung

- `server/tax_rules.json`: versionierter Regelkatalog mit amtlichen Tarifquellen. `scripts/generate_tax_rules.py` erzeugt die lesbare Jahresparameterdatei für die Browser-Prüfungen; nie parallel manuell bearbeiten. Änderungen werden fachlich geprüft, versioniert und getestet. Der Quellenmonitor darf die Datei nicht automatisch ändern.
- `server/tax_core.py`: reine deterministische Berechnung (Decimal); keine Datenbank, kein Netz, keine KI. Ein API-Aufruf `/api/tax/calculate` und freigegebene Ollama-Tools verwenden dieselben Funktionen.
- Modelle: `staff`, `structure`, `income`, `scenarios` (gebündelter Aufruf). Die Browser-Szenarioansicht ruft den lokalen Kern auf; keine zweite Personal-/Struktur-UI-Berechnung. Fehlende/ungültige Angaben erzeugen Fehler, kein Rückgriff auf KI-Schätzungen.
- Einkommensteuer: Jahreswerte pro Einkunftsart sind *bereits steuerlich abgegrenzt* und nicht identisch mit Zahlungsüberschüssen oder Bruttolohn. Regelkatalog 2024 (rückwirkend korrigierter Grundfreibetrag), 2025, 2026; 2027 ist Planung nach Tarif 2026. Einzel-/Zusammenveranlagung (Berechtigung ausdrücklich prüfen), ein zusätzlicher Abzug als isoliertes Vergleichsmodell. Keine Addition überlappender Vorteile. Beträge werden nicht automatisch aus Buchungen übernommen; Modellwerte werden nicht gespeichert.
- Noch keine vollständige Steuerfestsetzung: Verlustbeschränkungen, persönliche Abzugsvoraussetzungen, Sonderausgaben, Steuerermäßigungen, Soli/Kirchensteuer, Lohnsteuerabzug, Progressionsvorbehalt, Gewerbesteueranrechnung, Sondertarife und ELSTER fehlen. Keine Abgabe. Kapitalerträge mit besonderen Tarifen nicht als reguläre sonstige Einkünfte eingeben.
- Die bestehende regelmäßige lokale Prüfhinweis-Engine und Fahrzeug-/AfA-Modelle laufen unverändert weiter. Bestehende periodische Modellhinweise werden im nächsten Migrationsschritt an den Kern angebunden. Echtdaten erst nach Sicherheitsfreigabe des Tresors; vollständige Arbeitnehmererklärung bleibt im Backlog.

## Prüfung

`python scripts/generate_tax_rules.py` nach einer bestätigten Katalogänderung ausführen; `python -m unittest discover -s tests -p 'test_*.py'`. Der Test vergleicht API-/Tool-Ergebnisse, Tarifgrenzen, Rundung, Splitting, Verlustmodell und 2027-Planstatus. Browser-Tests prüfen die UI-Anbindung. Fachliche Abnahme gegen die amtliche Referenz bleibt erforderlich.

# Gemeinsamer Steuerrechenkern

## Architektur und Abgrenzung

- `server/tax_rules.json`: versionierter Regelkatalog mit amtlichen Tarifquellen. `scripts/generate_tax_rules.py` erzeugt die lesbare Jahresparameterdatei für die Browser-Prüfungen; nie parallel manuell bearbeiten. Änderungen werden fachlich geprüft, versioniert und getestet. Der Quellenmonitor darf die Datei nicht automatisch ändern.
- Abschnitt `rental` im Regelkatalog: Abschreibungssätze nach Baujahr, Reparaturgrenze und Kilometersatz für die Empfehlungen in `dist/js/taxes.js`. Vor einer Änderung die dort genannten Paragrafen prüfen.
- `server/tax_core.py`: reine deterministische Berechnung (Decimal); keine Datenbank, kein Netz, keine KI. Ein API-Aufruf `/api/tax/calculate` und freigegebene Ollama-Tools verwenden dieselben Funktionen.
- Modelle: `staff`, `structure`, `income`, `scenarios` (gebündelter Aufruf). Die Browser-Szenarioansicht ruft den lokalen Kern auf; keine zweite Personal-/Struktur-UI-Berechnung. Fehlende/ungültige Angaben erzeugen Fehler, kein Rückgriff auf KI-Schätzungen.
- Einkommensteuer: Jahreswerte pro Einkunftsart sind *bereits steuerlich abgegrenzt* und nicht identisch mit Zahlungsüberschüssen oder Bruttolohn. Regelkatalog 2024 (rückwirkend korrigierter Grundfreibetrag), 2025, 2026; 2027 ist Planung nach Tarif 2026. Einzel-/Zusammenveranlagung (Berechtigung ausdrücklich prüfen), ein zusätzlicher Abzug als isoliertes Vergleichsmodell. Keine Addition überlappender Vorteile. Beträge werden nicht automatisch aus Buchungen übernommen; Modellwerte werden nur bei ausdrücklich aktivierter Speicherung für die laufende Analyse hinterlegt. Bei Änderung der relevanten Belege/Buchungen wird der gespeicherte Vergleich als nicht aktuell markiert.
- Noch keine vollständige Steuerfestsetzung: Verlustbeschränkungen, persönliche Abzugsvoraussetzungen, Sonderausgaben, Steuerermäßigungen, Soli/Kirchensteuer, Lohnsteuerabzug, Progressionsvorbehalt, Gewerbesteueranrechnung, Sondertarife und ELSTER fehlen. Keine Abgabe. Kapitalerträge mit besonderen Tarifen nicht als reguläre sonstige Einkünfte eingeben.
- Die regelmäßige lokale Prüfhinweis-Engine nutzt für AfA, Fahrzeuge, Personal, Finanzierung und Investitionsmodelle dieselben versionierten, deklarativen Formeln wie der serverseitige Kern. Browser-Interpreter wertet nur feste arithmetische Operationen aus (keine dynamische Codeausführung). Echtdaten erst nach Sicherheitsfreigabe des Tresors; vollständige Arbeitnehmererklärung bleibt im Backlog.

## Persönliche Abzüge und Vergleich

Vorsorge, Kranken-/Pflegeversicherung und weitere Sonderausgaben als fachlich ermittelte **zusätzliche Abzugsbeträge** (nicht Bruttobeiträge) eingeben. Kinderbetreuung je Kind mit bestätigter Eignung, Betrag nach Erstattungen und Aufteilung. Der Katalog hinterlegt die Jahreshöchstbeträge und Anteile. Der Kern sortiert isolierte Steuereffekte; eine kombinierte Rechnung wird nur bei ausdrücklicher Bestätigung fehlender Überschneidungen neu aus dem Tarif gerechnet, nicht addiert. Speichern ist optional; Änderungen des belegten Datenbestands verlangen eine erneute Bestätigung. Regelversionsänderungen und regelmäßige Prüfung können gespeicherte, weiterhin aktuelle Modelle neu berechnen. Keine vollständige Arbeitnehmererklärung oder automatische Anerkennung von Abzügen.

## Prüfung

`python scripts/generate_tax_rules.py` nach einer bestätigten Katalogänderung ausführen; `python -m unittest discover -s tests -p 'test_*.py'`. Der Test vergleicht API-/Tool-Ergebnisse, Tarifgrenzen, Rundung, Splitting, Verlustmodell und 2027-Planstatus. Browser-Tests prüfen die UI-Anbindung. Fachliche Abnahme gegen die amtliche Referenz bleibt erforderlich.

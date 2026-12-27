# ImmoSteuer Cockpit

Lokaler Web-Prototyp für Immobilienverwaltung und regelbasierte Steueroptimierung in Deutschland.

## Starten

```sh
python -m http.server 8080 --directory dist
```

Dann `http://localhost:8080` im Browser öffnen. Die Anwendung benötigt keinen Build-Schritt. Für PDF/OCR werden im Browser PDF.js und Tesseract.js über CDN geladen; die Dokumentverarbeitung findet browserseitig statt. In der Produktionsversion sollten Bibliotheken und OCR-Sprachmodelle lokal ausgeliefert werden.

## Enthalten

- 8 fiktive Mehrfamilienhäuser × 4 Wohnungen, Kaltmieten 450–600 €: 201.120 € pro Jahr, 2027 als Musterplanung, keine erfundenen Kosten.
- Objekt-/Wohnungsübersicht, Eingangs- und Ausgangszahlungen, CSV-Export.
- Dokumentarchiv (IndexedDB), PDF-Textschicht, OCR, Bereichsmarkierung, frei definierbare Felder und wiederverwendbare Vorlagen.
- Automatische regelbasierte Steueranalyse mit Status, Befund, Prüfweg, Datenbedarf, Modellrechnung und verlinkter Rechtsquelle.
- Jahresabhängige Szenarien: private Vermietung, Gewerbe, Personal und Fremdleistungen; Minijob- und Mindestlohngrenzen 2027.
- 2027: bestätigte Änderungen und Regierungsentwürfe getrennt; Beitragsmodell mit ausdrücklich gekennzeichneten Annahmen.

## Qualitätssicherung

```sh
node --check dist/app.js
node tests/model-test.cjs
```

Die Modelltests prüfen Musterbestand, Einnahmen, Planungskennzeichnung, 2027-Konfiguration und dynamische Hinweise für AfA und Zinsen. Browser/OCR sind nicht vollständig end-to-end getestet.

## Grenzen & nächste Schritte

Ausschließlich Testdaten. Kein mandantenfähiges Backend, keine verschlüsselte revisionssichere Belegablage, keine verbindliche Steuerberechnung und keine automatische Rechtsaktualisierung. Modell-Steuerquoten sind Annahmen. Rechtsquellen geprüft am 27.12.2026.

Für eine lokale KI-Integration eignet sich ein lokaler LLM-Dienst (z. B. Ollama) mit Abruf aus einem lokalen, versionierten Dokumenten- und Rechtsquellenindex (RAG). Zahlen und Rechtslogik sollten vom deterministischen Rechenkern kommen. Das Sprachmodell kann Erklärungen und Datenfragen unterstützen; Belegkorrekturen sollen als Trainingsdaten für die Extraktion genutzt werden. Noch nicht implementiert.

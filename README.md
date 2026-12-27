# 🏢 ImmoSteuer Cockpit

**Lokale Immobilienverwaltung, Belegverarbeitung und nachvollziehbare Steueroptimierung für Deutschland.**

[Installation](#-installation-unter-windows) · [Funktionsübersicht](#-funktionsübersicht) · [KI & Sprache](#-lokale-ki-und-sprachsteuerung) · [Handbuch](docs/HANDBUCH.md) · [Änderungshistorie](CHANGELOG.md)

> **Entwicklungsstand: 0.2.10 – Testprototyp.** Nur fiktive Daten verwenden. Das Projekt ersetzt keine Steuer- oder Rechtsberatung, bietet noch keine verschlüsselte, revisionssichere Buchhaltung und versendet keine rechtswirksamen Schreiben. Rechtsnotizen zuletzt geprüft am 27.12.2026.

## ✨ Was ist ImmoSteuer?

ImmoSteuer verknüpft Immobilien, Wohnungsdaten, Einnahmen und Ausgaben mit vorhandenen Dokumenten. Ein regelbasierter Rechenkern identifiziert fehlende Daten, berechnet Szenarien und schlägt überprüfbare steuerliche Maßnahmen vor. Die lokale KI erklärt Ergebnisse unter Einbezug ausgewählter Dokumente und versionierter Rechtsnotizen. Sprachsteuerung, Dokumententwürfe und OCR können im gleichen lokalen Arbeitsbereich genutzt werden.

Der Musterbestand enthält **8 Häuser × 4 Wohnungen**, fiktive Kaltmieten zwischen 450 und 600 € und 201.120 € Jahreskaltmiete. 2026 enthält fiktive Ausgaben von 44.392 €; 2027 ist ausdrücklich als Musterplanung gekennzeichnet.

## 🚀 Installation unter Windows

### Voraussetzungen

- Windows 10/11, 64 Bit; aktueller Edge, Chrome oder Firefox.
- Internet für die erstmalige Installation und bewusst ausgelöste Modelldownloads.
- Mindestens 16 GB Arbeitsspeicher empfohlen, besser 32 GB oder mehr bei gleichzeitiger Nutzung mehrerer KI-Modelle; mehrere GB freier Speicherplatz. Die tatsächlichen Anforderungen hängen von Modell, Quantisierung und Kontext ab.
- Optional NVIDIA-GPU: 16 GB VRAM ist ein guter Ausgangspunkt für Qwen3 8B und Whisper medium/large-v3; gleichzeitiges Laden kann trotzdem Speichergrenzen erreichen. CUDA/cuDNN und NVIDIA-Treiber müssen mit CTranslate2 kompatibel sein. CPU ist die sichere Voreinstellung.

### Schnelleinstieg (kein Programmierwissen nötig)

1. Auf GitHub **Code → Download ZIP** wählen oder das Repository klonen und entpacken.
2. In den entpackten Ordner wechseln und **`install.cmd`** doppelklicken.
3. Das Skript richtet Python (3.10+, bevorzugt 3.12), eine projektlokale virtuelle Umgebung, Ollama, Qwen3 4B, faster-whisper small, Piper Thorsten Medium sowie PDF-/OCR-Assets ein. Falls nötig verwendet es Windows Package Manager (`winget`). Modelle und Bibliotheken werden beim ersten Start aus dem Internet geladen; einige GB Download und Zeit einplanen.
4. Nach erfolgreicher Installation öffnet sich die App im Browser auf **http://127.0.0.1:8765**. Für weitere Starts genügt **`start.cmd`**. Das Startfenster offen lassen; mit `Strg+C` den eigenen Webserver beenden. Ollama kann weiter im Hintergrund laufen.

Die `.cmd`-Dateien nutzen eine Ausführungsrichtlinie ausschließlich für diesen PowerShell-Prozess, verändern nicht die systemweite Richtlinie und benötigen keine automatische Administratorfreigabe. Die Skripte können vor dem Start in einem Texteditor überprüft werden.

### Optionale Startkonfiguration

```powershell
.\install.cmd -Model qwen3:8b -WhisperModel medium -PiperVoice de_DE-thorsten-high
.\install.cmd -NoLaunch
.\start.cmd -NoBrowser
```

Weitere Modelle können **direkt in Einstellungen → KI- und Sprachmodelle verwalten** nachgeladen werden. Die App zeigt installierte Varianten, Modellgröße, Downloadstatus und Auswahl an. Ein bewusst bestätigter Download benötigt Internet; kein automatischer Zugriff im normalen Betrieb. `-SkipVoice` überspringt nur die anfänglichen Sprachmodelle, nicht die Python-Abhängigkeiten; `-SkipOcrAssets` überspringt die PDF/OCR-Dateien (dann lokale OCR nicht verfügbar).

### Wenn die Installation scheitert

- Fehlt `winget`, den [Windows App-Installer](https://apps.microsoft.com/detail/9nblggh4nns1), [Python](https://www.python.org/downloads/windows/) und/oder [Ollama für Windows](https://ollama.com/download/windows) installieren und `install.cmd` erneut ausführen.
- Das Skript kann erneut ausgeführt werden, ohne bestehende Modelle oder Nutzerdaten zu löschen. Abgebrochene Downloads können neu gestartet werden.
- Port 8765 belegt? `start.cmd -Port 8766` verwenden. **Achtung:** Browserdaten sind an die Origin einschließlich Port gebunden. Beim Portwechsel erscheint ein separates Browserprofil für die App.
- Details zur Fehlerdiagnose: [Benutzerhandbuch](docs/HANDBUCH.md#fehlerbehebung).

## 🧭 Funktionsübersicht

| Menü | Funktion |
|---|---|
| **Übersicht** | Jahreswerte, Einheiten, Einnahmen, erfasste Ausgaben, Zahlungssaldo und automatische steuerliche Prüfpunkte. |
| **Objekte & Wohnungen** | Kompakte, per Spaltenkopf sortierbare Hausliste; Wohnungen in schließbarem Detaildialog statt großer Kacheln. |
| **Buchungen** | Einnahmen/Ausgaben, manuelle Erfassung, CSV-Import mit Spaltenmapping, Vorschau und Dublettenprüfung, CSV-Export, Dokumentverknüpfung. |
| **Dokumentenarchiv** | Zentraler Bestand aus Rechnungen, Bescheiden, Verträgen, Mahnungen und Mietanpassungen; kompakte Suche/Filter nach Typ, Objekt, Jahr, Monat; Spaltensortierung, Original öffnen, Buchung erzeugen. |
| **PDF / Scan importieren** (im Archiv) | Textschicht oder OCR, erste Feldvorschläge, Originaldatei lokal archivieren und erkannte Werte kontrollieren. |
| **Neue Vorlage anlernen** (im Archiv) | Dokument ansehen, Bereich markieren, Feld zuordnen oder anlegen, Vorlage für gleichartige Dokumente speichern und anwenden. |
| **Mietdokumente** | Bearbeitbare Entwürfe für Zahlungserinnerung/Mahnung, Mietanpassung und Zahlungsvereinbarung. TXT/HTML-Druckvorlage, Archivierung, kein Versand. |
| **Steueranalyse** | Automatische, regelbasierte Prüfergebnisse, Rechtsgrundlage, Modellrechnungen, fehlende Daten und Rechtsstand 2026/2027. |
| **KI-Assistent** | Fragen mit lokalem LLM, Quellenbezug und dokumentiertem Kontext; Diktat, Vorlesen, Sprachbefehle und direkte Datenabfragen. |
| **Szenariorechner** | Modellvergleich Privatvermietung/Gewerbe sowie Personal, Fremdleistungen, Mindestlohn und Minijob. |
| **Einstellungen** | Steuerprofil, Musterbestand, Datenexport und Modellmanager mit Download und Auswahl. |

**Darstellung:** Im Kopfbereich zwischen Hell, Dunkel und Systemdarstellung wählen. Einheitliches Grau-Blau, Einstellung bleibt im Browser erhalten.

## 🤖 Lokale KI und Sprachsteuerung

| Baustein | Auswahl | Aufgabe |
|---|---|---|
| LLM | Qwen3 4B / 8B über [Ollama](https://ollama.com/library/qwen3) | Erläutert Prüfergebnisse, bereitet Fragen und Empfehlungen vor. |
| Speech-to-Text | [faster-whisper](https://github.com/SYSTRAN/faster-whisper) small, medium, large-v3 | Deutsche Diktate offline; CPU int8 oder NVIDIA CUDA float16 (manuell auswählen). |
| Text-to-Speech | [Piper](https://github.com/OHF-Voice/piper1-gpl), Thorsten Medium/High | Deutsche lokale Sprachausgabe, CPU. |
| Wissen | SQLite + lokale Stichwortsuche (RAG) | Versionierte Rechtsnotizen, eigene Wissenseinträge und ausgewählte OCR-Felder. |
| Rechenkern | JavaScript + nachvollziehbare Regeln | Berechnet Beträge; KI ändert keine Buchungen oder Steuerwerte automatisch. |

Im **KI-Assistent** oder über den Schnellzugriff unten rechts eine Frage eingeben oder aufnehmen, Transkript prüfen und **Senden** wählen. Die Antwort steht unmittelbar darunter. Direkte Datenabfragen benötigen kein LLM. Befehle wie "Öffne Dokumentenarchiv" navigieren nach dem Absenden zu erlaubten Menüpunkten. In **Einstellungen** werden Modelle, Sprachaktivierung, Schnellzugriff, optionales automatisches Vorlesen und Wissensbasis verwaltet. Keine dauerhafte Mikrofonüberwachung.

Das Modell lernt nicht automatisch durch neue Dokumente. Die Wissensbasis erweitert den Abrufkontext; Vorlagen und Korrekturen verbessern die Extraktion. Eigene Wissensnotizen benötigen Titel, Quelle und Stand. Im Entwicklungsbranch 0.3 sind optionale lokale Embeddings (EmbeddingGemma) und echte, begrenzte Ollama-Tool-Calls implementiert. Das Modell kann freigegebene Daten abfragen, Rechenmodelle aufrufen und einen Mietdokument-Editor vorschlagen, aber keine Daten autonom schreiben. Modellinstallation und Auswahl über Einstellungen; die Werkzeuge und Embeddings lassen sich separat deaktivieren. Tests mit simuliertem Modellserver bestanden, Live-Modelltest steht noch aus. Fine-Tuning ist weiterhin nicht implementiert.

## Geplante Erweiterungen

- [Entwicklungsplanung 0.4 und optionale Bankanbindung](docs/ROADMAP.md): sichere Stammdaten, Mietverhaeltnisse, Serienentwuerfe und Zahlungsabgleich.

## 🔐 Daten & Grenzen

- Lokaler Server bindet nur an `127.0.0.1`; kein Internet- oder Cloud-KI-Fallback, keine Schlüssel im Code. HTTPS-Webzugriff aus der KI ist nicht eingebaut.
- Ohne initiale Downloads funktionieren Ollama/PDF/OCR/Sprachmodelle nicht. Im installierten lokalen Modus werden PDF/OCR-Assets aus `dist/vendor` geladen; die ältere, reine statische Demo kann CDNs verwenden.
- **SQLite** (`data/knowledge.sqlite3`) speichert eigene Wissenseinträge. Modelle/Setup-Konfiguration liegen in `data/`, Dokumente und Buchungsmetadaten weiterhin in Browser-IndexedDB bzw. LocalStorage. Kein zentraler, verschlüsselter oder GoBD-konformer Datenbestand. Browserdaten können beim Wechsel des Browserprofils/Ports verloren erscheinen. Export enthält keine Originaldateien.
- Keine realen persönlichen Daten bis zur sicheren Datenhaltung, Backup-/Wiederherstellung, Zugriffskontrolle und Datenschutzprüfung verwenden. Eigene Daten und Modelldownloads sind in `.gitignore` ausgeschlossen.
- Rechtsänderungen müssen weiterhin manuell geprüft und versioniert eingetragen werden. Die KI kann trotz Kontext falsche Aussagen machen. Keine autonome Anstellung, Umstrukturierung, Forderung oder Mietanpassung.

## 🧪 Entwicklung und Tests

```powershell
node --check dist/app.js
node tests/model-test.cjs
node tests/ui-test.cjs
python -m unittest discover -s tests -p "test_*.py"
```

Das Backend benötigt für die Basis keine externen Python-Pakete; für Sprachmodelle und Downloadmanager installiert `install.cmd` optionale Pakete. Die Tests simulieren Ollama und prüfen Datenlogik, UI-Markup/Filter, SQLite und Modellfreigaben. Vollständige Browser-/OCR-/Mikrofon-/GPU-Tests und echte Modelldownloads müssen auf dem Zielrechner durchgeführt werden.

## 🗂️ Repository und Änderungen

```text
immosteuer/
├── install.cmd / install.ps1  # Erstinstallation
├── start.cmd / start.ps1      # Lokaler Start
├── dist/                     # Web-Oberfläche
├── server/                   # Lokale API, Wissen, Stimme, Modellmanager
├── scripts/                  # Download- und Historienwerkzeuge
├── tests/                    # Automatisierte Modell-/Logiktests
├── docs/                     # Handbuch und Git-Historie
└── CHANGELOG.md               # Benutzerorientierte Änderungen
```

### Branch- und Release-Strategie

- `main`: stabiler, getesteter Stand; derzeit 0.2.8.
- `feature/local-ollama`: historischer Arbeitsbranch, bereits per Merge in 0.2.0 enthalten; keine zweite separat gepflegte Hauptversion.
- `release/0.3.0`: laufende Entwicklung, noch kein stabiles Release. Erst nach Integration und Tests mit einem echten Merge (kein Squash) nach `main` übernehmen.
- Annotierte Tags `v0.1.0` bis `v0.2.8` markieren die jeweiligen Versionen. Neue Versionen erst nach entsprechender Abnahme taggen. Keine veröffentlichte Historie force-pushen oder überschreiben.

- [CHANGELOG.md](CHANGELOG.md) dokumentiert Releases, Funktionen und Einschränkungen.
- [Git-Historie](docs/GIT-HISTORY.md) ist eine aus lokalen Git-Referenzen generierte Übersicht; siehe `python scripts/git_history.py`.
- GitHub Actions führt Tests bei Push/PR aus und erzeugt eine Ereignis-Historie als Workflow-Artefakt und Summary; kein automatisch schreibender Commit-Bot. Mitwirkende aktualisieren CHANGELOG und Historie bei Merge.
- Die Historie zeigt Commit-/Merge-Nachrichten und Branch-Referenzen. Einzelne Push-Ereignisse sind nur in GitHub/Workflow-Ereignisdaten sichtbar, nicht vollständig aus `git log` rekonstruierbar.

## 📚 Quellen & Drittkomponenten

Ollama, Qwen3 (Apache 2.0), faster-whisper, Piper (GPL-3.0; Lizenz der Stimme separat beachten), PDF.js und Tesseract.js werden separat aus offiziellen Modell-/Paketquellen installiert. Die jeweilige Lizenz und die Modellbedingungen gelten. Das Repository enthält keine Modelle, keine Zugangsdaten und keine realen Belege. Rechtsquellen sind in `server/knowledge_seed.json` und den Prüfthemen verlinkt. Eine Lizenz für den eigenen Quellcode wurde noch nicht festgelegt.

### Fehler bei der Offline-Spracherkennung (PyAV)
Bei Installationen mit faster-whisper 1.2.1 und PyAV 19 kann die Audio-Dekodierung fehlschlagen. Server beenden (Strg+C), im Projektordner ` .\.venv\Scripts\python.exe -m pip install "av>=11,<19" ` ausfuehren und `start.cmd` erneut starten. Die Sprachmodelle muessen nicht erneut geladen werden.


## Musterbestand, Fahrzeuge & Steuerempfehlungen (0.2.9)

- **Übersicht:** 8 Musterhäuser mit 32 Wohnungen, 201.120 EUR Jahreskaltmieten und 44.392 EUR beispielhaften Jahresausgaben 2026; 2027 geplant. Kaufzahlungen der fiktiven Fahrzeuge liegen in Dezember 2025.
- **Fahrzeuge:** Stammdaten, zugeordnete Buchungen und modellhafte lineare AfA/Nutzungsanteile. 40.000 EUR Pkw, 25.000 EUR Werkstattwagen. Bruttolistenpreis, Nutzungsdauer und Privatanteil sind Modellannahmen; keine pauschale Steuerfreiheit für Zweisitzer.
- **Steuerempfehlungen:** direkt aus dem Cockpit. Prüfstatus, Datenlücken und Quellen; zusätzlich persönliche Sonderausgaben und Arbeitgeberleistungen.
- **Einstellungen:** „Musterkosten & Fahrzeuge ergänzen“ erscheint nur bei unverändertem reinem Musterbestand ohne eigene Dokumente. „Initial-Reset“ löscht nach Eingabe von RESET lokale Browserdaten einschließlich archivierter Dateien. Kein vollständiges serverseitiges Backup, kein sicherer Löschstandard; bestehende Daten nicht ohne Sicherung löschen.
- **Erstbefüllung:** [Excel-Stammdatenvorlage](docs/ImmoSteuer-Stammdatenimport.xlsx) lokal ausfüllen. Noch kein vollständiger XLSX-Import; vor produktiven personenbezogenen Daten sichere Speicherung fertigstellen.

[Release-Abgrenzung und Next Steps](docs/NEXT-STEPS.md).


## Automatische Steueranalyse und Rechtsquellen (0.2.10)

- **Automatische Steuerprüfung:** Beim Start, nach relevanten Speicherungsvorgängen und alle 30 Minuten im geöffneten Browser. Der lokale Regelkern aktualisiert die verfügbaren Steuerjahre, auch wenn gerade ein anderes Jahr angezeigt wird. Neue oder geänderte Prüfpunkte sind im Cockpit und in der Navigation markiert. „Als gesehen markieren“ bestätigt nur die Kenntnisnahme, keine steuerliche Freigabe.
- **Dokumente:** Neue archivierte Rechnungen und Steuerbescheide lösen Hinweise aus. Beim Steuerbescheid das Feld Steuerjahr (oder Veranlagungszeitraum) pflegen. Ohne bestätigte Zuordnung erfolgt keine Zuordnung anhand des Ausstellungsdatums.
- **Rechtsquellen:** Einstellungen → Automatische Rechtsquellenprüfung. Optional aktivieren, Intervall 1–30 Tage (Standard 7). Nur die festgelegten öffentlichen amtlichen URLs werden abgerufen. Der lokale Server muss laufen; im Offlinebetrieb bleibt der letzte Status erhalten. Abruf-/Formatfehler werden pro Quelle angezeigt. Live-Quelle noch separat auf dem Zielrechner testen.
- **Eingangskorb:** Steueranalyse → Rechtsquellen. Neue Veröffentlichungen und Änderungen ausgewählter Gesetzestexte werden zur manuellen Einordnung mit Gültigkeit vorgelegt. Es gibt keine automatische Übernahme neuer Steuerwerte. Die Quellenliste ist keine vollständige Rechtsdatenbank.

### Amtliche Einstiegsseiten zur manuellen Prüfung

- [BMF – BMF-Schreiben](https://www.bundesfinanzministerium.de/Web/DE/Service/Publikationen/BMF_Schreiben/bmf_schreiben.html) (Verwaltungsinformationen)
- [BFH – Entscheidungen online](https://www.bundesfinanzhof.de/de/entscheidungen/entscheidungen-online/) (Rechtsprechung)
- [EStG – vollständige Gesetzesübersicht](https://www.gesetze-im-internet.de/estg/) (geltender Gesetzestext; Änderungen und Anwendungszeitraum separat prüfen)

Der automatische Monitor nutzt die fest konfigurierte Teilmenge in `server/legal_monitor.py`, nicht sämtliche Inhalte dieser Übersichten.

## Gemeinsamer Steuerkern (Entwicklung ab 0.3)

Im Szenariorechner greifen Personal-, Struktur- und Einkommensteuermodelle auf dieselben lokalen Berechnungsfunktionen zu wie die KI-Werkzeuge. Jahresregeln sind zentral versioniert. Die tarifliche Einkommensteuer aus bereits steuerlich abgegrenzten Eingaben ist ein Modell, keine vollständige Erklärung. Details: [Architektur und Grenzen](docs/STEUERKERN.md).

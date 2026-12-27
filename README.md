# 🏢 ImmoSteuer Cockpit

**Lokale Immobilien- und Finanzverwaltung mit dokumentenbasierter, fortlaufender Steueranalyse für Deutschland.**

[Installation](#-installation-unter-windows) · [Funktionen](#-funktionsübersicht) · [Steueroptimierung](#-steueranalyse-und-rechtsquellen) · [KI & Sprache](#-lokale-ki-und-sprachsteuerung) · [Handbuch](docs/HANDBUCH.md) · [Änderungshistorie](CHANGELOG.md)

## ✨ Was ist ImmoSteuer?

ImmoSteuer unterstützt die Verwaltung von Wohnimmobilien, gewerblichen Tätigkeiten und der damit verbundenen persönlichen Steuersituation. Im Mittelpunkt steht die **laufende, nachvollziehbare Ermittlung steuerlicher Optimierungspotenziale**, statt erst am Jahresende Belege zu sammeln.

Die Anwendung verbindet Einnahmen, Ausgaben, Immobilien, Wohnungen, Fahrzeuge, Rechnungen, Steuerbescheide und weitere Unterlagen. Dokumente werden lokal erfasst, ausgelesen, archiviert und mit Buchungen verknüpft. Die automatische Steueranalyse prüft bei Datenänderungen und regelmäßig auf Datenlücken, mögliche Abzüge und prüfbedürftige Sachverhalte. Ergebnisse zeigen den Rechenweg, die Annahmen, die Herkunft der Informationen und offene Nachweise.

Ein gemeinsamer Steuerrechenkern und versionierte Jahresregeln sind die Grundlage für Vergleiche zwischen privater Vermietung, Einzelunternehmen und weiteren persönlichen Einkünften. Der lokale KI-Assistent unterstützt Auswertungen und verständliche Erklärungen; Beträge und steuerliche Rechenmodelle werden deterministisch ermittelt. **Die vollständige Arbeitnehmer-Steuererklärung ist eine geplante Erweiterung**, nicht Bestandteil des aktuellen Releases.

Optional überwacht ImmoSteuer öffentlich zugängliche amtliche Rechtsquellen wie das BMF, den BFH, das Bundesgesetzblatt und ausgewählte Gesetzestexte. Neue Veröffentlichungen und Rechtsänderungen werden zur Einordnung vorgelegt, damit mögliche Auswirkungen auf den eigenen Bestand geprüft werden können. Im Entwicklungsstand 0.3 können öffentliche Rechtstexte thematisch geprüft und mit Quellenlink, Originaltext, Gültigkeitsangaben und dokumentierter Regelübernahme archiviert werden; eine HTML-Druckvorlage ermöglicht das Speichern als PDF. Eigene Steuerbescheide lassen sich anhand bestätigter Werte vergleichen. Eine vollständige automatische juristische Auslegung aller Urteile und die automatische Übernahme neuer Steuerregeln sind noch nicht implementiert.

### Entwicklungsstand

| Stand | Inhalt |
|---|---|
| `main` · 0.2.10 | Lokaler Teststand: Immobilien, Buchungen, importierte Dokumente, OCR/Vorlagen, Fahrzeuge, Szenarien, automatische Steuerprüfung, optionaler Quellenmonitor. |
| `release/0.3.0` · Entwicklung | Globaler KI-Assistent, lokale semantische Suche und freigegebene Werkzeugaufrufe, Sprachkorrekturen, gemeinsamer Steuerkern, tarifliche Einkommensteuermodelle und persönliche Abzugvergleiche. |
| `release/0.4.0` · Entwicklung | Miet-/Vermieterstammdaten, Excel-Erstimport, verschlüsselter Datentresor und Sicherung, Bankbewegungen aus CSV/camt.053 mit manueller Zuordnung. |
| Next Steps | Vollständige Arbeitnehmer-Steuererklärung auf dem gemeinsamen Rechenkern, weitere Integrationen und fachliche Abnahmen. |

**Testprototyp:** Noch keine Freigabe für echte personenbezogene Daten, rechtsverbindliche Steuerberechnungen, GoBD-konforme Buchhaltung oder automatische Steuererklärung. Siehe [Umsetzungsumfang](docs/NEXT-STEPS.md) und [Änderungshistorie](CHANGELOG.md).

## 🚀 Installation unter Windows

### Voraussetzungen

- Windows 10/11, 64 Bit; aktueller Edge, Chrome oder Firefox.
- Internet für die erstmalige Installation und bewusst ausgelöste Modelldownloads.
- Mindestens 16 GB Arbeitsspeicher empfohlen, besser 32 GB oder mehr bei gleichzeitiger Nutzung mehrerer KI-Modelle; mehrere GB freier Speicherplatz. Die tatsächlichen Anforderungen hängen von Modell, Quantisierung und Kontext ab.
- Optional NVIDIA-GPU: 16 GB VRAM ist ein guter Ausgangspunkt für Qwen3 8B und Whisper medium/large-v3; gleichzeitiges Laden kann trotzdem Speichergrenzen erreichen. CUDA/cuDNN und NVIDIA-Treiber müssen mit CTranslate2 kompatibel sein. CPU ist die sichere Voreinstellung.

### Schnelleinstieg (kein Programmierwissen nötig)

1. Auf GitHub **Code → Download ZIP** wählen. Dann Rechtsklick auf die ZIP-Datei und **Alle extrahieren**.
2. Im entpackten Ordner **`install.cmd`** doppelklicken. Zeigt Windows einen Schutzhinweis, auf **Weitere Informationen → Trotzdem ausführen** klicken.
3. Das Skript richtet Python (3.10+, bevorzugt 3.12), eine projektlokale virtuelle Umgebung, Ollama, Qwen3 4B, faster-whisper small, Piper Thorsten Medium sowie PDF-/OCR-Assets ein. Falls nötig verwendet es Windows Package Manager (`winget`). Modelle und Bibliotheken werden beim ersten Start aus dem Internet geladen; einige GB Download und Zeit einplanen.
4. Nach erfolgreicher Installation öffnet sich die App im Browser. Dort wählst du **Demo ansehen** oder **Mit meinen Daten starten**, die App führt dich weiter. Für weitere Starts genügt **`start.cmd`**. Das Startfenster offen lassen; mit `Strg+C` den eigenen Webserver beenden. Ollama kann weiter im Hintergrund laufen.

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
- Standardport belegt? `start.cmd -Port 8766` verwenden. **Achtung:** Browserdaten sind an die Origin einschließlich Port gebunden. Beim Portwechsel erscheint ein separates Browserprofil für die App.
- Details zur Fehlerdiagnose: [Benutzerhandbuch](docs/HANDBUCH.md#fehlerbehebung).

## 🧭 Funktionsübersicht

Das Menü hat sechs Punkte. Beim ersten Start fragt die App, was auf dich zutrifft (angestellt, private oder gewerbliche Vermietung, mehrere möglich), und blendet unpassende Seiten aus. Seiten mit vorhandenen Daten bleiben immer sichtbar.

| Menü | Seiten |
|---|---|
| **Start** | Übersicht mit den nächsten Aufgaben |
| **Immobilien** | Objekte & Wohnungen, Stammdaten, Mietdokumente |
| **Geld** | Buchungen, Kontoauszüge |
| **Belege** | Dokumentenarchiv |
| **Steuern** | Steueranalyse, Szenariorechner, Fahrzeuge |
| **Einstellungen** | Mein Profil, Steuerprofil, Sicherung, Modelle, Assistent |

| Seite | Funktion |
|---|---|
| **Übersicht** | Jahreswerte, Einheiten, Einnahmen, erfasste Ausgaben, Zahlungssaldo und automatische steuerliche Prüfpunkte. |
| **Objekte & Wohnungen** | Kompakte, per Spaltenkopf sortierbare Hausliste; Wohnungen in schließbarem Detaildialog statt großer Kacheln. |
| **Fahrzeuge** | Fahrzeugstammdaten, Anschaffung, laufende Kosten, Nutzungsanteil und AfA-Modell. |
| **Buchungen** | Einnahmen/Ausgaben, manuelle Erfassung, CSV-Import mit Spaltenmapping, Vorschau und Dublettenprüfung, CSV-Export, Dokumentverknüpfung. |
| **Dokumentenarchiv** | Zentraler Bestand aus Rechnungen, Bescheiden, Verträgen, Mahnungen und Mietanpassungen; kompakte Suche/Filter nach Typ, Objekt, Jahr, Monat; Spaltensortierung, Original öffnen, Buchung erzeugen. |
| **PDF / Scan importieren** (im Archiv) | Textschicht oder OCR, erste Feldvorschläge, Originaldatei lokal archivieren und erkannte Werte kontrollieren. |
| **Neue Vorlage anlernen** (im Archiv) | Dokument ansehen, Bereich markieren, Feld zuordnen oder anlegen, Vorlage für gleichartige Dokumente speichern und anwenden. |
| **Mietdokumente** | Bearbeitbare Entwürfe für Zahlungserinnerung/Mahnung, Mietanpassung und Zahlungsvereinbarung. TXT/HTML-Druckvorlage, Archivierung, kein Versand. |
| **Steueranalyse** | Automatische, regelbasierte Prüfergebnisse, Rechtsgrundlage, Modellrechnungen, fehlende Daten und Rechtsstand 2026/2027. |
| **Assistent** (Seitenfenster auf jeder Seite) | Fragen zur geöffneten Seite mit lokalem LLM, Quellenbezug und dokumentiertem Kontext; Diktat, Vorlesen, Sprachbefehle und direkte Datenabfragen. |
| **Szenariorechner** | Modellvergleich Privatvermietung/Gewerbe sowie Personal, Fremdleistungen, Mindestlohn und Minijob. |
| **Einstellungen** | Steuerprofile, Modellverwaltung, Quellenprüfung, Datenverwaltung und Darstellungsoptionen. |
| **Stammdaten / Kontoauszüge (0.4)** | Miet-/Vermieterdaten, Verträge, Excel-Erstimport und Zuordnung importierter Bankbewegungen zu bestehenden Ist-Buchungen. |

**Darstellung:** Im Kopfbereich zwischen Hell, Dunkel und Systemdarstellung wählen. Einheitliches Grau-Blau, Einstellung bleibt im Browser erhalten.

## 🤖 Lokale KI und Sprachsteuerung

| Baustein | Auswahl | Aufgabe |
|---|---|---|
| LLM | Qwen3 4B / 8B über [Ollama](https://ollama.com/library/qwen3) | Erläutert Prüfergebnisse, bereitet Fragen und Empfehlungen vor. |
| Speech-to-Text | [faster-whisper](https://github.com/SYSTRAN/faster-whisper) small, medium, large-v3 | Deutsche Diktate offline; CPU int8 oder NVIDIA CUDA float16 (manuell auswählen). |
| Text-to-Speech | [Piper](https://github.com/OHF-Voice/piper1-gpl), Thorsten Medium/High | Deutsche lokale Sprachausgabe, CPU. |
| Wissen | SQLite + lokale Stichwortsuche (RAG) | Versionierte Rechtsnotizen, eigene Wissenseinträge und ausgewählte OCR-Felder. |
| Rechenkern | Versionierte Regeln, in 0.3/0.4 gemeinsam genutzter Python-Kern und Browser-Prüfungen | Berechnet Beträge; KI ändert keine Buchungen oder Steuerwerte automatisch. |

Im **Assistent** unten rechts eine Frage eingeben oder aufnehmen, Transkript prüfen und absenden. Direkte Fragen wie „Zeige Einnahmen für Lindenstraße 8“ oder „Finde Rechnungen für Heizung“ werden bei passender Formulierung aus den lokalen Daten beantwortet, ohne LLM. Die Sprachbefehle „Öffne Dokumentenarchiv“ oder „Öffne Buchungen“ navigieren nach Bestätigung durch **Sprachbefehl ausführen**. „Tagesüberblick vorlesen“ nutzt die deterministischen Prüfergebnisse. Keine dauerhafte Mikrofonüberwachung.

Das Modell lernt nicht automatisch durch neue Dokumente. Die Wissensbasis erweitert den Abrufkontext; Vorlagen und Korrekturen verbessern die Extraktion. Eigene Wissensnotizen benötigen Titel, Quelle und Stand. In 0.3/0.4 sind lokale semantische Embeddings, begrenzte Tool-Calls und ein nutzergepflegtes Sprachkorrektur-Wörterbuch implementiert; Live-Modellabnahme steht aus. Fine-Tuning ist nicht implementiert.

## 🔐 Daten & Grenzen

- Lokaler Server bindet nur an `127.0.0.1`; kein Internet- oder Cloud-KI-Fallback (öffentliche Rechtsquellen separat optional), keine Schlüssel im Code. HTTPS-Webzugriff aus der KI ist nicht eingebaut.
- Ohne initiale Downloads funktionieren Ollama/PDF/OCR/Sprachmodelle nicht. Im installierten lokalen Modus werden PDF/OCR-Assets aus `dist/vendor` geladen; die ältere, reine statische Demo kann CDNs verwenden.
- **SQLite**: Buchungen, Stammdaten und Belege liegen verschlüsselt in `data/vault.sqlite3`. Die Demo liegt getrennt in `data/demo.sqlite3` und ist nicht durch ein eigenes Passwort geschützt. Der Browser ver- und entschlüsselt, der lokale Server speichert nur verschlüsselte Werte und kennt das Passwort nicht. Eigene Wissenseinträge liegen unverschlüsselt in `data/knowledge.sqlite3`, Modelle und Konfiguration ebenfalls in `data/`. **Der Ordner `data/` gehört nicht zu Git: Wer den Projektordner löscht oder mit `git clean -x` bereinigt, löscht den Tresor.** Nicht GoBD-zertifiziert, noch nicht produktiv freigegeben. Der CSV-Export enthält keine Originaldateien.
- Keine realen persönlichen Daten bis zur sicheren Datenhaltung, Backup-/Wiederherstellung, Zugriffskontrolle und Datenschutzprüfung verwenden. Eigene Daten und Modelldownloads sind in `.gitignore` ausgeschlossen.
- Rechtsänderungen müssen weiterhin manuell geprüft und versioniert eingetragen werden. Die KI kann trotz Kontext falsche Aussagen machen. Keine autonome Anstellung, Umstrukturierung, Forderung oder Mietanpassung.

## 🧪 Entwicklung und Tests

Die Oberfläche liegt nach Themen getrennt in `dist/js/`; `dist/index.html` legt die Ladereihenfolge fest, `start.js` kommt zuletzt. Ein Build ist nicht nötig.

```powershell
Get-ChildItem dist/js/*.js | ForEach-Object { node --check $_.FullName }
node tests/model-test.cjs
node tests/ui-test.cjs
node tests/auto-analysis-test.cjs
node tests/vault-test.cjs
node tests/menu-test.cjs
node tests/import-test.cjs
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

- `main`: stabiler, getesteter Stand; derzeit 0.2.10.
- `feature/local-ollama`: historischer Arbeitsbranch, bereits per Merge in 0.2.0 enthalten; keine zweite separat gepflegte Hauptversion.
- `release/0.3.0`: laufende Entwicklung, noch kein stabiles Release. Erst nach Integration und Tests mit einem echten Merge (kein Squash) nach `main` übernehmen.
- `release/0.4.0`: Stammdaten, Tresor, Backup und Zahlungen in Entwicklung, übernimmt 0.3 per nachvollziehbarem Merge.
- Annotierte Tags `v0.1.0` bis `v0.2.10` markieren die jeweiligen Versionen. Neue Versionen erst nach entsprechender Abnahme taggen. Keine veröffentlichte Historie force-pushen oder überschreiben.

- [CHANGELOG.md](CHANGELOG.md) dokumentiert Releases, Funktionen und Einschränkungen.
- [Git-Historie](docs/GIT-HISTORY.md) ist eine aus lokalen Git-Referenzen generierte Übersicht; siehe `python scripts/git_history.py`.
- GitHub Actions führt Tests bei Push/PR aus und erzeugt eine Ereignis-Historie als Workflow-Artefakt und Summary; kein automatisch schreibender Commit-Bot. Mitwirkende aktualisieren CHANGELOG und Historie bei Merge.
- Die Historie zeigt Commit-/Merge-Nachrichten und Branch-Referenzen. Einzelne Push-Ereignisse sind nur in GitHub/Workflow-Ereignisdaten sichtbar, nicht vollständig aus `git log` rekonstruierbar.

## 📚 Quellen & Drittkomponenten

Ollama, Qwen3 (Apache 2.0), faster-whisper, Piper (GPL-3.0; Lizenz der Stimme separat beachten), PDF.js und Tesseract.js werden separat aus offiziellen Modell-/Paketquellen installiert. Die jeweilige Lizenz und die Modellbedingungen gelten. Das Repository enthält keine Modelle, keine Zugangsdaten und keine realen Belege. Rechtsquellen sind in `server/knowledge_seed.json` und den Prüfthemen verlinkt. Eine Lizenz für den eigenen Quellcode wurde noch nicht festgelegt.

### Fehler bei der Offline-Spracherkennung (PyAV)
Bei Installationen mit faster-whisper 1.2.1 und PyAV 19 kann die Audio-Dekodierung fehlschlagen. Server beenden (Strg+C), im Projektordner ` .\.venv\Scripts\python.exe -m pip install "av>=11,<19" ` ausfuehren und `start.cmd` erneut starten. Die Sprachmodelle muessen nicht erneut geladen werden.


## 🧪 Musterbestand und erste Schritte

Für einen risikofreien Einstieg kann die App mit rein fiktiven Daten ausprobiert werden:

- 8 Häuser mit je 4 Wohnungen, Kaltmieten zwischen 450 und 600 €, modellhafte Jahresmiete 201.120 €.
- 44.392 € beispielhafte laufende Ausgaben 2026; 2027 ist als Planung markiert.
- Zwei fiktive Fahrzeuge, Anschaffung im Dezember 2025: Pkw 40.000 €, Werkstattwagen 25.000 €. Nutzungsdauer und Privatanteile sind Modellannahmen.
- Demo und eigene Daten sind getrennt. Oben rechts umschalten, Demo in den Einstellungen zurücksetzen oder löschen.
- [Leere Excel-Vorlage](docs/ImmoSteuer-Stammdatenimport.xlsx) und [ausgefülltes Beispiel](docs/ImmoSteuer-Stammdatenimport-Beispiel.xlsx), in der App unter **Aus Excel übernehmen**.

Die Beispiele dienen nur dem Funktionstest. Sie gehören nicht zum fachlichen Umfang einer echten Steueranalyse.

## ⚖️ Steueranalyse und Rechtsquellen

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

Personal-, Struktur- und Einkommensteuermodelle nutzen dieselben lokalen Berechnungsfunktionen wie die KI-Werkzeuge. Gemeinsame versionierte Rechenformeln speisen auch die laufende Prüfung. Persönliche Abzüge werden einzeln und bei bestätigter Nichtüberschneidung kombiniert verglichen. Modellwerte können für die automatische Analyse gespeichert werden, bleiben aber bei veränderter Buchungs-/Dokumentgrundlage nicht als aktuell ausgewiesen. Details: [Architektur und Grenzen](docs/STEUERKERN.md).

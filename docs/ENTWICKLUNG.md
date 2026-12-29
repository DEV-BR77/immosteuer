# Entwicklung

Technische Angaben für alle, die an ImmoSteuer mitarbeiten. Für die Nutzung reicht die [README](../README.md).

## Versionen und Branches

| Branch | Zweck |
|---|---|
| `main` | Freigegebener Stand, derzeit 0.8.3 |
| `vorab/<Version>` | Vorabversionen, bauen aufeinander auf. 0.5.0 bis 0.8.2 sind in `main` enthalten |
| `release/0.4.0` | Entwicklungsbranch von 0.4.0, in `main` enthalten |
| `claude/…` | Arbeitsbranch für den jeweils offenen Pull Request |
| `release/0.3.0`, `feature/local-ollama` | Vollständig in `release/0.4.0` enthalten, werden nicht mehr weitergeführt |

- Jedes Paket bekommt einen eigenen Pull Request gegen den Entwicklungsbranch, mit Tests und einem Eintrag in [CHANGELOG.md](../CHANGELOG.md). README und Handbuch werden im selben Pull Request angepasst.
- **Veröffentlichen:** Version in `dist/js/version.js` ohne Zusatz eintragen (z. B. `0.4.1`), Text unter `.github/release-notes/v0.4.1.md` anlegen, nach `main` mergen. `release.yml` baut `ImmoSteuer.zip`, installiert und bedient genau diese Datei auf einem frischen Windows und veröffentlicht sie nur, wenn alles klappt. Dabei entsteht auch der Tag.
- **Vorabversion:** Branch `vorab/0.5.0`, Version `0.5.0 · Vorabversion`, gleicher Text unter `.github/release-notes/v0.5.0.md`. Der Push veröffentlicht nach denselben Prüfungen `v0.5.0-vorab` als Pre-release. `releases/latest` und der Update-Knopf bleiben bei der letzten freigegebenen Version.
- Stände zum Testen tragen einen Zusatz, z. B. `0.4.1 · Teststand 1`, und werden nicht veröffentlicht. Veröffentlichte Historie nicht überschreiben.
- [GIT-HISTORY.md](GIT-HISTORY.md) ist ein Auszug aus Git (`python scripts/git_history.py`).

## Aufbau

```text
install.cmd / start.cmd / stop.cmd   Einrichten, Starten, Beenden (Logik in den .ps1-Dateien)
dist/                                Oberfläche ohne Build-Schritt; index.html legt die Reihenfolge von dist/js/ fest
server/                              Lokaler Server (Python-Standardbibliothek), nur auf 127.0.0.1
scripts/                             Downloads, gemeinsame Windows-Funktionen, Git-Historie
tests/                               Tests, fiktive Daten
docs/                                Handbuch, Planung, Excel-Vorlagen
data/                                Nur lokal: Tresor, Demo, Wissensnotizen, Sprachmodelle, Einstellungen
```

- Der Browser ver- und entschlüsselt mit AES-GCM (Schlüssel aus dem Passwort per PBKDF2). Der Server speichert nur verschlüsselte Werte in `data/vault.sqlite3` und kennt das Passwort nicht.
- Der Wiederherstellungsschlüssel (`dist/js/recovery.js`) verpackt denselben Datenschlüssel ein zweites Mal. Die Tabelle `recovery` enthält nur diese Verpackung. Ein neues Passwort bedeutet einen neuen Datenschlüssel, alles wird neu verschlüsselt.
- Damit das Neuladen der Seite kein Passwort verlangt, hält der Server den Schlüssel verpackt im Arbeitsspeicher. Das Gegenstück liegt nur im geöffneten Browser-Tab (`server/session_store.py`).
- `data/knowledge.sqlite3` ist nicht verschlüsselt.

## Tests

```powershell
Get-ChildItem dist/js/*.js | ForEach-Object { node --check $_.FullName }
Get-ChildItem tests/*-test.cjs | ForEach-Object { node $_.FullName }
python -m unittest discover -s tests -p "test_*.py"
```

GitHub Actions führt diese Tests bei jedem Push aus. Unter Windows prüft es zusätzlich Start, Ersetzen und Beenden des Servers (`tests/windows-start-test.ps1`) und bei Änderungen an der Einrichtung eine frische Installation samt Sprache und Ollama (`tests/windows-ollama-test.ps1`). `release.yml` bedient die fertige ZIP-Datei zusätzlich im Browser (`tests/first-use-check.cjs`). Mikrofon, NVIDIA-GPU und Live-Abrufe amtlicher Quellen müssen auf einem echten Rechner geprüft werden.

## Optionen für Installation und Start

```powershell
.\install.cmd -Model qwen3:8b -WhisperModel medium -PiperVoice de_DE-thorsten-high
.\install.cmd -SkipVoice -SkipOcrAssets -NoLaunch
.\start.cmd -NoBrowser -Port 18765 -RememberPort
```

## KI und Sprache

| Baustein | Auswahl | Aufgabe |
|---|---|---|
| LLM | Qwen3 4B / 8B über [Ollama](https://ollama.com/library/qwen3) | Erläutert Prüfergebnisse, bereitet Fragen und Empfehlungen vor. |
| Speech-to-Text | [faster-whisper](https://github.com/SYSTRAN/faster-whisper) small, medium, large-v3 | Deutsche Diktate offline; CPU int8 oder NVIDIA CUDA float16 (manuell auswählen). |
| Text-to-Speech | [Piper](https://github.com/OHF-Voice/piper1-gpl), Thorsten Medium/High | Deutsche lokale Sprachausgabe, CPU. |
| Wissen | SQLite + lokale Stichwortsuche (RAG) | Versionierte Rechtsnotizen, eigene Wissenseinträge und ausgewählte OCR-Felder. |
| Rechenkern | Versionierte Regeln, in 0.3/0.4 gemeinsam genutzter Python-Kern und Browser-Prüfungen | Berechnet Beträge; KI ändert keine Buchungen oder Steuerwerte automatisch. |

Für Qwen3 8B und Whisper medium oder large-v3 ist eine NVIDIA-GPU mit 16 GB Speicher ein guter Ausgangspunkt. CPU ist die sichere Voreinstellung. PyAV bleibt unter Version 19, weil faster-whisper 1.2.1 sonst keine Aufnahmen lesen kann.

## Steuerprüfung und Rechtsquellen

- **Automatische Steuerprüfung:** Beim Start, nach relevanten Speicherungsvorgängen und alle 30 Minuten im geöffneten Browser. Der lokale Regelkern aktualisiert die verfügbaren Steuerjahre, auch wenn gerade ein anderes Jahr angezeigt wird. Neue oder geänderte Prüfpunkte sind im Cockpit und in der Navigation markiert. „Als gesehen markieren“ bestätigt nur die Kenntnisnahme, keine steuerliche Freigabe.
- **Dokumente:** Neue archivierte Rechnungen und Steuerbescheide lösen Hinweise aus. Beim Steuerbescheid das Feld Steuerjahr (oder Veranlagungszeitraum) pflegen. Ohne bestätigte Zuordnung erfolgt keine Zuordnung anhand des Ausstellungsdatums.
- **Rechtsquellen:** Einstellungen → Rechtsquellen. Optional einschalten, Intervall 1–30 Tage (Standard 7). Nur die festgelegten öffentlichen amtlichen URLs werden abgerufen. Der lokale Server muss laufen; im Offlinebetrieb bleibt der letzte Status erhalten. Schlägt eine Quelle fehl, speichert der Monitor den Grund und versucht es am nächsten Tag erneut. Weiterleitungen folgt er nur innerhalb der erlaubten amtlichen Adressen.
- **Gesetze & Urteile:** Steuern → Gesetze & Urteile. Stichworte in `server/legal_review.py` ordnen Meldungen der Vermietung zu. Neue Veröffentlichungen und Änderungen ausgewählter Gesetzestexte werden zur manuellen Einordnung mit Gültigkeit vorgelegt. Es gibt keine automatische Übernahme neuer Steuerwerte. Die Quellenliste ist keine vollständige Rechtsdatenbank.

### Amtliche Einstiegsseiten zur manuellen Prüfung

- [BMF – BMF-Schreiben](https://www.bundesfinanzministerium.de/Web/DE/Service/Publikationen/BMF_Schreiben/bmf_schreiben.html) (Verwaltungsinformationen)
- [BFH – Entscheidungen online](https://www.bundesfinanzhof.de/de/entscheidungen/entscheidungen-online/) (Rechtsprechung)
- [EStG – vollständige Gesetzesübersicht](https://www.gesetze-im-internet.de/estg/) (geltender Gesetzestext; Änderungen und Anwendungszeitraum separat prüfen)

Der automatische Monitor nutzt die fest konfigurierte Teilmenge in `server/legal_monitor.py`, nicht sämtliche Inhalte dieser Übersichten.

Weitere Einzelheiten zum Rechenkern: [STEUERKERN.md](STEUERKERN.md).

## Aktualisierung aus der App
- `server/updater.py` fragt die neueste Veröffentlichung des Projekts ab, prüft SHA-256, Inhalt und Versionsnummer, legt die neue Version in `data/update/new` ab und sichert die Datenbanken nach `data/sicherung-vor-update`.
- Der Server endet danach mit Code 42. `start.ps1` tauscht die Dateien, führt bei geändertem `install.ps1` die Einrichtung aus und startet neu. Antwortet die neue Version nicht, stellt es die alte aus `data/update/old` wieder her. Das gilt auch beim nächsten Start nach einem Abbruch.
- Zeitgrenzen: Download 8 Minuten, Dateien tauschen 2 Minuten, Einrichtung 8 Minuten, Start der neuen Version etwa 3 Minuten. Danach kommt die alte Version zurück, der Grund steht in `data/update/reason.txt`.
- Es gilt immer das `start.ps1` der bisherigen Version, weil dieses Fenster schon läuft. Version 0.4.0 hat für die Einrichtung noch keine Zeitgrenze. Deshalb `install.ps1` nur ändern, wenn neue Bestandteile nötig sind, dann auch `qwen3:14b` in die Modellauswahl aufnehmen. Bleibt die Datei gleich, entfällt der Schritt.
- Nie ersetzt werden `data`, `.venv`, `.git` und `dist/vendor`. In einem Git-Ordner ist die Aktualisierung gesperrt.
- Test des ganzen Ablaufs unter Windows: `tests/windows-update-test.ps1`.

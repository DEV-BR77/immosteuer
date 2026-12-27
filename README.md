# 🏢 ImmoSteuer

**Häuser, Wohnungen, Belege und Steuern an einem Ort. Alles läuft auf deinem eigenen Windows-Rechner, ohne Cloud.**

[Herunterladen und starten](#-herunterladen-und-starten) · [Was die App kann](#-was-die-app-kann) · [Daten](#-deine-daten) · [Hilfe](#-wenn-etwas-nicht-klappt) · [Geplante Ausbaustufen](#-geplante-ausbaustufen) · [Handbuch](docs/HANDBUCH.md) · [Was ist neu?](CHANGELOG.md)

> **Version 0.2.10 zum Kennenlernen.** Probiere die App am besten mit den Beispieldaten aus. Steuerbeträge sind Schätzungen und ersetzen keine Steuerberatung.

---

## 🚀 Herunterladen und starten

**Du brauchst:** Windows 10 oder 11 (64 Bit), Edge, Chrome oder Firefox, etwa 10 GB freien Speicherplatz und für die Einrichtung Internet. Empfohlen sind 16 GB Arbeitsspeicher. Programmieren musst du nicht.

1. Auf dieser Seite oben auf den grünen Knopf **Code** klicken, dann auf **Download ZIP**.
2. Rechtsklick auf die heruntergeladene Datei, dann **Alle extrahieren …**. Bitte nicht direkt aus der ZIP-Datei starten.
3. Im neuen Ordner **`install.cmd`** doppelklicken. Zeigt Windows einen blauen Schutzhinweis, auf **Weitere Informationen** und dann **Trotzdem ausführen** klicken.
4. Warten. Die Einrichtung lädt mehrere GB, je nach Internetverbindung dauert das eine Weile. Danach öffnet sich die App im Browser.

**Ab dem zweiten Mal:** `start.cmd` doppelklicken und das Startfenster offen lassen. Zum Beenden im Startfenster `Strg+C` drücken.

<details><summary>Was wird installiert?</summary>

Python, [Ollama](https://ollama.com/download/windows) mit dem Sprachmodell Qwen3 4B, die Spracherkennung Whisper, die Sprachausgabe Piper und die Texterkennung für Scans. Du kannst `install.cmd` jederzeit noch einmal ausführen, deine Daten bleiben dabei erhalten.

</details>

---

## 🧭 Was die App kann

| Menü | Dort findest du |
|---|---|
| **Übersicht** | Einnahmen, Ausgaben und steuerliche Prüfpunkte des Jahres |
| **Objekte & Wohnungen** | Deine Häuser als Liste, die Wohnungen im Detail |
| **Fahrzeuge** | Anschaffung, laufende Kosten, Nutzungsanteil und Abschreibung |
| **Buchungen** | Einnahmen und Ausgaben erfassen, aus CSV einlesen und als CSV ausgeben |
| **Dokumentenarchiv** | Rechnungen, Bescheide und Verträge als PDF oder Scan einlesen, suchen und mit Buchungen verknüpfen |
| **Mietdokumente** | Entwürfe für Mahnung, Mietanpassung und Zahlungsvereinbarung |
| **Steueranalyse** | Hinweise mit Rechenweg und Rechtsgrundlage |
| **Szenariorechner** | Private Vermietung und Gewerbe vergleichen, Personalkosten durchrechnen |
| **KI-Assistent** | Fragen eintippen oder sprechen und Antworten vorlesen lassen |
| **Einstellungen** | Steuerprofil, KI- und Sprachmodelle, Gesetzestexte auf Änderungen prüfen, Daten löschen |

**Beispieldaten:** In einem leeren Bestand lädst du in den Einstellungen mit **Musterbestand laden** acht erfundene Häuser mit Wohnungen, Buchungen und zwei Fahrzeugen. **Initial-Reset** leert den Bestand wieder.

---

## 🔐 Deine Daten

- Buchungen und Dokumente bleiben auf deinem Rechner. Auch die KI läuft dort.
- Diese Version speichert sie unverschlüsselt im Browser. Nimm deshalb bitte die Beispieldaten und keine echten persönlichen Unterlagen.
- Bleib beim selben Browser und derselben Adresse, sonst siehst du einen leeren Bestand.
- Internet braucht die App für die Einrichtung, für weitere Modelle und, wenn du es einschaltest, für die Prüfung der Gesetzestexte.

---

## 🛟 Wenn etwas nicht klappt

| Problem | Lösung |
|---|---|
| Die Einrichtung bricht ab | `install.cmd` noch einmal doppelklicken |
| Windows findet `winget` nicht | [App-Installer](https://apps.microsoft.com/detail/9nblggh4nns1) installieren, dann `install.cmd` erneut starten |
| Die Adresse ist schon belegt | Das andere Startfenster schließen und `start.cmd` erneut starten |

Mehr dazu steht im [Handbuch](docs/HANDBUCH.md#fehlerbehebung).

---

## 🗺️ Geplante Ausbaustufen

**Version 0.4, in Arbeit**
- Verschlüsselter Datentresor mit Passwort und automatischer Sicherung
- Umschalten zwischen Demo und eigenen Daten
- Geführte Einrichtung und Übernahme aus Excel
- Vermieter, Mieter und Mietverträge
- Belege, die sich selbst auslesen
- Verständliche Tipps zum Steuernsparen
- Neue Gesetze, BMF-Schreiben und BFH-Urteile mit Bezug zur Vermietung
- Aktualisieren per Knopf

**Danach**
- Zahlungen je Mieter abgleichen und fertige Schreiben vorschlagen
- Steuerbescheide prüfen
- Lieferanten und Preise vergleichen

**Version 2**
- Steuererklärung für Angestellte

**Spätere Idee**
- Das Sprachmodell mit eigenen Beispielen nachtrainieren (Feintuning)

---

## 🧩 Welche Bausteine stecken drin?

ImmoSteuer nutzt sechs fertige, frei verfügbare Bausteine. Alle arbeiten auf deinem Rechner. Die Einrichtung lädt sie einmal herunter, danach brauchen sie kein Internet.

### Ollama: der Motor für die KI
Ein Sprachmodell ist zunächst nur eine große Datei. Ollama lädt sie, startet sie und reicht deine Fragen und die Antworten hin und her. Man kann es sich wie ein Abspielgerät vorstellen, in das man verschiedene KI-Modelle einlegt. **Die Stärke:** Die KI läuft auf deinem Rechner, deine Fragen gehen an keinen KI-Anbieter. In den Einstellungen kannst du auch ein größeres Modell auswählen. [Zur Projektseite](https://ollama.com)

### Qwen3: das Sprachmodell
Qwen3 ist das „Gehirn“ des Assistenten. Solche Modelle heißen LLM, auf Deutsch großes Sprachmodell. Es versteht deine Frage, erklärt Zusammenhänge und schreibt die Antwort. Entwickelt hat es das Qwen-Team von Alibaba, es beherrscht mehr als 100 Sprachen und Dialekte. **Die Stärke:** Es kann gut Anweisungen folgen und mit den Rechenwegen der App zusammenarbeiten. ImmoSteuer nimmt die kleine Ausgabe mit etwa 2,5 GB, damit sie auf einem normalen PC läuft. Ein Sprachmodell kann sich irren. Deshalb rechnet die App deine Beträge selbst aus und lässt sie nicht von der KI schätzen. [Zur Projektseite](https://github.com/QwenLM/Qwen3)

### faster-whisper: versteht, was du sagst
Sprichst du eine Frage ein, macht faster-whisper daraus Text. Dahinter steckt Whisper, die Spracherkennung von OpenAI, in einer schnelleren Fassung. Sie läuft hier trotzdem nur auf deinem Rechner. **Die Stärke:** Laut Projektseite ist sie bis zu viermal so schnell wie das Original, bei gleicher Genauigkeit und weniger Speicherbedarf. Eine besondere Grafikkarte ist nicht nötig. Für schwierige Aufnahmen gibt es größere Modelle in den Einstellungen. [Zur Projektseite](https://github.com/SYSTRAN/faster-whisper)

### Piper: liest dir vor
Piper macht aus dem Text einer Antwort gesprochene Sprache. ImmoSteuer nutzt dafür die deutsche Stimme „Thorsten“, die ein Sprecher frei zur Verfügung gestellt hat. **Die Stärke:** Piper ist klein und schnell. Die Stimme braucht nur etwa 63 MB und kommt ohne Grafikkarte aus. Wer es etwas natürlicher mag, wählt in den Einstellungen die größere Fassung der Stimme. [Zur Projektseite](https://github.com/OHF-Voice/piper1-gpl)

### PDF.js: zeigt PDF-Dateien an
Mit PDF.js siehst du Rechnungen und Bescheide direkt in der App. Enthält die Datei echten Text, liest PDF.js ihn aus. So kommen zum Beispiel Datum und Betrag in die Felder. **Die Stärke:** Mozilla, der Hersteller von Firefox, unterstützt das Projekt. Du brauchst kein zusätzliches PDF-Programm, und die Datei wird nirgendwo hochgeladen. [Zur Projektseite](https://github.com/mozilla/pdf.js)

### Tesseract.js: liest Scans und Fotos
Ein Scan oder ein Foto vom Kassenbon ist nur ein Bild, darin steht kein Text, den der Rechner lesen kann. Tesseract.js erkennt die Buchstaben im Bild und macht wieder Text daraus. Diese Technik heißt Texterkennung oder OCR. Tesseract wird seit den 1980er-Jahren entwickelt und erkennt über 100 Sprachen. **Die Stärke:** Es arbeitet direkt im Browser, dein Beleg verlässt den Rechner nicht. Am besten klappt es mit scharfen, geraden und gut beleuchteten Bildern. [Zur Projektseite](https://github.com/naptha/tesseract.js)

Jeder Baustein hat eine eigene Lizenz, du findest sie auf der jeweiligen Projektseite.

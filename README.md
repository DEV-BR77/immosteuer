# 🏢 ImmoSteuer

**Häuser, Mieter, Belege und Steuern an einem Ort. Alles läuft auf deinem eigenen Windows-Rechner, ohne Cloud.**

[Herunterladen und starten](#-herunterladen-und-starten) · [Was die App kann](#-was-die-app-kann) · [Aktualisieren](#-auf-eine-neue-version-wechseln) · [Daten und Sicherheit](#-daten-und-sicherheit) · [Hilfe](#-wenn-etwas-nicht-klappt) · [Handbuch](docs/HANDBUCH.md) · [Was ist neu?](CHANGELOG.md)

> Die App hilft beim Ordnen und Rechnen. Für die Steuererklärung ersetzt sie keine Steuerberatung.

![Startseite mit der Auswahl zwischen Demo und eigenen Daten](docs/bilder/start.png)

---

## 👤 Für wen ist die App?

| Du bist … | Das hilft dir |
|---|---|
| **Privater Vermieter** | Häuser, Wohnungen, Mieter, Mietverträge, Zahlungen und Belege verwalten |
| **Gewerblicher Vermieter oder Gewerbetreibender** | Zusätzlich Fahrzeuge, Personal und Investitionen |
| **Angestellt (Beta)** | Zum Ausprobieren: Belege sammeln und Abzüge vergleichen |

Beim ersten Start wählst du aus, was auf dich zutrifft. Die App zeigt dann nur, was du brauchst.

---

## 🚀 Herunterladen und starten

**Du brauchst:** Windows 10 oder 11 (64 Bit), Edge, Chrome oder Firefox, etwa 10 GB freien Speicherplatz und für die Einrichtung Internet. Empfohlen sind 16 GB Arbeitsspeicher. Programmieren musst du nicht.

1. Die [neueste Version](https://github.com/DEV-BR77/immosteuer/releases/latest) öffnen und unten auf **ImmoSteuer.zip** klicken. Oder gleich hier: [ImmoSteuer.zip herunterladen](https://github.com/DEV-BR77/immosteuer/releases/latest/download/ImmoSteuer.zip).
2. Rechtsklick auf die heruntergeladene Datei, dann **Alle extrahieren …**. Bitte nicht direkt aus der ZIP-Datei starten.
3. Im neuen Ordner **`install.cmd`** doppelklicken. Zeigt Windows einen blauen Schutzhinweis, auf **Weitere Informationen** und dann **Trotzdem ausführen** klicken.
4. Warten. Die Einrichtung lädt etwa 5 GB. Bei einer Leitung mit 100 Mbit/s sind das rund 10 Minuten, dazu kommt die Installation. Danach öffnet sich die App im Browser.
5. **Demo ansehen** oder **Mit meinen Daten starten** wählen. Bei eigenen Daten legst du ein Passwort fest und bekommst einen Wiederherstellungsschlüssel. Bitte ausdrucken oder speichern. Danach führt dich die App durch die Einrichtung.

**Ab dem zweiten Mal:** `start.cmd` doppelklicken und das Startfenster offen lassen. Zum Beenden das Fenster schließen oder `stop.cmd` doppelklicken.

<details><summary>Was wird installiert?</summary>

Python, [Ollama](https://ollama.com/download/windows) mit dem Sprachmodell Qwen3 4B, die Spracherkennung Whisper, die Sprachausgabe Piper und die Texterkennung für Scans. Python und Ollama kommen über den Windows-Paketmanager oder, wenn das nicht klappt, direkt von nuget.org und ollama.com. Alles andere bleibt im Projektordner oder bei Ollama. Du kannst `install.cmd` jederzeit noch einmal ausführen, deine Daten bleiben dabei erhalten.

</details>

---

## 🧭 Was die App kann

![Startseite mit Zahlen, Hinweisen und Steuerersparnis in der Demo](docs/bilder/uebersicht.png)

| Menü | Dort findest du |
|---|---|
| **Start** | Die Zahlen des Jahres, der nächste Schritt und die wichtigsten Hinweise |
| **Hinweise** | Was du beachten solltest, wo du sparen kannst und welche neuen Urteile zu deinen Häusern passen |
| **Immobilien** | Häuser mit Kaufdaten und Darlehen, Wohnungen, Mieter und Mietverträge. Nebenkostenabrechnung und fertige Schreiben: Zahlungserinnerung, Mieterhöhung, Ratenzahlung |
| **Finanzen** | Einnahmen und Ausgaben suchen, filtern und sortieren, Import aus CSV, Kontoauszüge vieler Banken einlesen. Die App erkennt Mieteingänge und zeigt, welche Miete fehlt. Auswertung je Haus und Kostenart, Preisvergleich zwischen deinen Lieferanten |
| **Dokumente** | Rechnungen, Bescheide und Verträge als PDF oder Scan einlesen. Die App erkennt Lieferanten wieder und schlägt die Buchung vor. Liest auch XRechnung und ZUGFeRD |
| **Steuern** | Was du dieses Jahr abziehst und dadurch sparst, mit Rechenweg. Werte für die Anlage V. Was noch möglich ist, Vergleichsrechnungen, neue Gesetze und Urteile. Prüft Steuerbescheide und nennt die Einspruchsfrist. Bei Gewerbe: Fahrtenbuch und Vergleich mit der 1-%-Regel |
| **Einstellungen** | Vermieter und Profil, Sicherung, Daten, Passwort, Assistent, Sprache und KI-Modelle, Rechtsquellen, Aktualisierung |

![Erkannte Mieteingänge aus dem Kontoauszug](docs/bilder/mieteingaenge.png)

- **Demo und eigene Daten** sind getrennt. Links über dem Menü schaltest du um.
- **Excel-Import:** Stammdaten in eine [Vorlage](docs/ImmoSteuer-Stammdatenimport.xlsx) eintragen und auf einmal übernehmen. Ein [ausgefülltes Beispiel](docs/ImmoSteuer-Stammdatenimport-Beispiel.xlsx) liegt bei.
- **Assistent** links unten im Menü: Fragen eintippen oder sprechen, zum Beispiel „Wie hoch waren meine Ausgaben dieses Jahr?“. Zahlen kommen direkt aus deinen Buchungen. Andere Fragen beantwortet ein Sprachmodell auf deinem Rechner, das dauert je nach Rechner einige Sekunden bis Minuten.

Alle Seiten erklärt das [Handbuch](docs/HANDBUCH.md).

---

## 🔄 Auf eine neue Version wechseln

Gibt es eine neue Version, zeigt die App das oben an. Klicke auf **Jetzt aktualisieren**. Die App sichert deine Daten, spielt die neue Version ein und startet wieder. Lass das Startfenster dabei offen und melde dich danach mit deinem bisherigen Passwort an. Klappt etwas nicht oder dauert es zu lange, kommt die bisherige Version von selbst zurück. Tut sich nach 25 Minuten nichts, schließe das schwarze Startfenster und öffne `start.cmd` noch einmal.

Unter **Einstellungen → Aktualisierung** kannst du selbst suchen oder die Suche abschalten. Die Datensicherungen der letzten drei Aktualisierungen liegen in `data\sicherung-vor-update`.

### Von Hand wechseln

Das brauchst du nur bei Versionen vor 0.4.0 oder wenn der Knopf nicht funktioniert. Deine Daten liegen im Ordner **`data`** innerhalb des Projektordners. Sie sind nie Teil des Downloads.

1. In der App unter **Einstellungen → Sicherung** eine Sicherung erstellen, dann die App mit `stop.cmd` beenden.
2. Neue ZIP-Datei herunterladen und in einen **neuen** Ordner entpacken.
3. Den Ordner **`data`** aus dem alten in den neuen Ordner **kopieren**. Bitte vor dem ersten Start.
4. Im neuen Ordner `install.cmd` ausführen und mit dem bisherigen Passwort anmelden.
5. Den alten Ordner erst löschen, wenn im neuen alles da ist.

Welche Version läuft, steht in der App links oben unter dem Namen.

---

## 🔐 Daten und Sicherheit

- Deine Daten bleiben auf deinem Rechner. Internet braucht die App nur für die Einrichtung, für zusätzliche Modelle und, wenn du es einschaltest, für amtliche Rechtsquellen.
- Buchungen, Stammdaten und Belege sind mit deinem Passwort verschlüsselt. Vergisst du es, hilft dein Wiederherstellungsschlüssel. **Ohne Passwort und ohne Schlüssel sind die Daten verloren.** Bewahre beides sicher und getrennt vom Rechner auf.
- Die Demo und eigene Wissensnotizen sind nicht durch dein Passwort geschützt. Dort bitte nichts Persönliches eintragen.
- **Wer den Projektordner löscht, löscht auch seine Daten.** Richte deshalb die automatische Sicherung auf einem anderen Laufwerk ein.
- Die App verschickt nichts und ändert keine Buchung von selbst. Steuerliche Hinweise und KI-Antworten können falsch sein und müssen geprüft werden.

---

## 🛟 Wenn etwas nicht klappt

| Problem | Lösung |
|---|---|
| Die Installation bricht ab | Internetverbindung prüfen und `install.cmd` noch einmal starten. Bei der Meldung „winget konnte … nicht installieren“ die [neueste Version](https://github.com/DEV-BR77/immosteuer/releases/latest) herunterladen, sie kommt ohne winget aus. |
| Passwort vergessen | Auf der Anmeldeseite **Passwort vergessen?** anklicken und den Wiederherstellungsschlüssel eingeben. |
| Die App öffnet sich nicht | `stop.cmd`, danach `start.cmd` doppelklicken. |
| „Port ist belegt“ | Eingabeaufforderung im Ordner öffnen und `start.cmd -Port 18765 -RememberPort` eingeben. |
| Der Assistent ist nicht bereit | Im Assistenten auf **Prüfen** klicken. Ein Ollama-Fenster ist nicht nötig, die App startet Ollama selbst. |
| „Aufnehmen“ geht nicht | Auf den Knopf klicken, die App nennt den Grund. |

Mehr dazu im [Handbuch](docs/HANDBUCH.md#fehlerbehebung).

---

## 🗺️ Geplante Ausbaustufen

- **Steuern:** Geerbte Häuser, Neubau und Denkmal
- **Bank:** Sammelbuchungen und auf Wunsch eine direkte Anbindung, die nur lesen darf
- **Version 2:** Steuererklärung für Angestellte und Abgabe über ELSTER
- **Spätere Idee:** Ein eigenes Feintuning des Sprachmodells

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

---

## 📚 Weiterlesen

| Dokument | Inhalt |
|---|---|
| [Handbuch](docs/HANDBUCH.md) | Alle Funktionen Schritt für Schritt |
| [Was ist neu?](CHANGELOG.md) | Änderungen je Version |
| [Geplante Ausbaustufen](docs/ROADMAP.md) | Was als Nächstes dazukommt |
| [Entwicklung](docs/ENTWICKLUNG.md) | Aufbau, Tests, Versionen und Branches |
| [Steuerkern](docs/STEUERKERN.md) | Wie gerechnet wird und wo die Grenzen liegen |

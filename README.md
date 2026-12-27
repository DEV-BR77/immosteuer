# 🏢 ImmoSteuer

**Häuser, Mieter, Belege und Steuern an einem Ort. Alles läuft auf deinem eigenen Windows-Rechner, ohne Cloud.**

[Herunterladen und starten](#-herunterladen-und-starten) · [Was die App kann](#-was-die-app-kann) · [Aktualisieren](#-auf-eine-neue-version-wechseln) · [Daten und Sicherheit](#-daten-und-sicherheit) · [Hilfe](#-wenn-etwas-nicht-klappt) · [Handbuch](docs/HANDBUCH.md) · [Was ist neu?](CHANGELOG.md)

> **Teststand.** Die App ist noch nicht für echte persönliche Daten freigegeben. Sie gibt Hinweise zum Prüfen und ersetzt keine Steuerberatung.

![Startseite mit der Auswahl zwischen Demo und eigenen Daten](docs/bilder/start.png)

---

## 👤 Für wen ist die App?

| Du bist … | Das hilft dir |
|---|---|
| **Privater Vermieter** | Häuser, Wohnungen, Mieter, Mietverträge, Zahlungen und Belege verwalten |
| **Gewerblicher Vermieter oder Gewerbetreibender** | Zusätzlich Fahrzeuge, Personal und Investitionen |
| **Angestellt (Beta)** | Zum Ausprobieren: Belege sammeln und Abzüge vergleichen. Eigene Fragen und Empfehlungen für Arbeitnehmer kommen erst mit Version 2. Bitte nicht für die Steuererklärung verwenden. |

Beim ersten Start wählst du aus, was auf dich zutrifft. Die App zeigt dann nur, was du brauchst.

---

## 🚀 Herunterladen und starten

**Du brauchst:** Windows 10 oder 11 (64 Bit), Edge, Chrome oder Firefox, etwa 10 GB freien Speicherplatz und für die Einrichtung Internet. Empfohlen sind 16 GB Arbeitsspeicher. Programmieren musst du nicht.

1. Auf dieser Seite oben auf den grünen Knopf **Code** klicken, dann auf **Download ZIP**.
2. Rechtsklick auf die heruntergeladene Datei, dann **Alle extrahieren …**. Bitte nicht direkt aus der ZIP-Datei starten.
3. Im neuen Ordner **`install.cmd`** doppelklicken. Zeigt Windows einen blauen Schutzhinweis, auf **Weitere Informationen** und dann **Trotzdem ausführen** klicken.
4. Warten. Die Einrichtung lädt mehrere GB, je nach Internetverbindung dauert das eine Weile. Danach öffnet sich die App im Browser.
5. **Demo ansehen** oder **Mit meinen Daten starten** wählen. Die App führt dich weiter.

**Ab dem zweiten Mal:** `start.cmd` doppelklicken und das Startfenster offen lassen. Zum Beenden das Fenster schließen oder `stop.cmd` doppelklicken.

<details><summary>Was wird installiert?</summary>

Python, [Ollama](https://ollama.com/download/windows) mit dem Sprachmodell Qwen3 4B, die Spracherkennung Whisper, die Sprachausgabe Piper und die Texterkennung für Scans. Python und Ollama kommen über den Windows-Paketmanager, alles andere bleibt im Projektordner oder bei Ollama. Du kannst `install.cmd` jederzeit noch einmal ausführen, deine Daten bleiben dabei erhalten.

</details>

---

## 🧭 Was die App kann

![Übersicht mit den nächsten Aufgaben in der Demo](docs/bilder/uebersicht.png)

| Menü | Dort findest du |
|---|---|
| **Start** | Die Zahlen des Jahres, deine nächsten Schritte und die wichtigsten Empfehlungen |
| **Immobilien** | Häuser mit Kaufdaten und Darlehen, Wohnungen, Vermieter, Mieter und Mietverträge, dazu Entwürfe für Mahnung, Mietanpassung und Zahlungsvereinbarung |
| **Geld** | Einnahmen und Ausgaben, Import aus CSV, Kontoauszüge zum Abgleichen |
| **Belege** | Rechnungen, Bescheide und Verträge als PDF oder Scan einlesen. Die App erkennt Lieferanten wieder und schlägt die Buchung vor. |
| **Steuern** | Was du dieses Jahr abziehen kannst, in einfacher Sprache. Für Fortgeschrittene Prüfpunkte mit Quellen und Vergleichsrechnungen |
| **Einstellungen** | Dein Profil, automatische Sicherung, KI- und Sprachmodelle, Demo löschen |

- **Demo und eigene Daten** sind getrennt. Oben rechts schaltest du um.
- **Excel-Import:** Stammdaten in eine [Vorlage](docs/ImmoSteuer-Stammdatenimport.xlsx) eintragen und auf einmal übernehmen. Ein [ausgefülltes Beispiel](docs/ImmoSteuer-Stammdatenimport-Beispiel.xlsx) liegt bei.
- **Assistent** unten rechts: Fragen eintippen oder sprechen, zum Beispiel „Wie hoch waren meine Ausgaben dieses Jahr?“. Zahlen kommen direkt aus deinen Buchungen. Andere Fragen beantwortet ein Sprachmodell auf deinem Rechner, das dauert je nach Rechner einige Sekunden bis Minuten.

Alle Seiten erklärt das [Handbuch](docs/HANDBUCH.md).

---

## 🔄 Auf eine neue Version wechseln

Deine Daten liegen im Ordner **`data`** innerhalb des Projektordners. Sie sind nie Teil des Downloads.

1. In der App unter **Einstellungen** eine Sicherung erstellen, dann die App mit `stop.cmd` beenden.
2. Neue ZIP-Datei herunterladen und in einen **neuen** Ordner entpacken.
3. Den Ordner **`data`** aus dem alten in den neuen Ordner **kopieren**. Bitte vor dem ersten Start.
4. Im neuen Ordner `install.cmd` ausführen und mit dem bisherigen Passwort anmelden.
5. Den alten Ordner erst löschen, wenn im neuen alles da ist.

Welche Version läuft, steht in der App links oben unter dem Namen.

---

## 🔐 Daten und Sicherheit

- Deine Daten bleiben auf deinem Rechner. Internet braucht die App nur für die Einrichtung, für zusätzliche Modelle und, wenn du es einschaltest, für amtliche Rechtsquellen.
- Buchungen, Stammdaten und Belege sind mit deinem Passwort verschlüsselt. **Ohne Passwort lassen sie sich nicht wiederherstellen.** Bewahre es sicher auf.
- Die Demo und eigene Wissensnotizen sind nicht durch dein Passwort geschützt. Dort bitte nichts Persönliches eintragen.
- **Wer den Projektordner löscht, löscht auch seine Daten.** Richte deshalb die automatische Sicherung auf einem anderen Laufwerk ein.
- Die App verschickt nichts und ändert keine Buchung von selbst. Steuerliche Hinweise und KI-Antworten können falsch sein und müssen geprüft werden.

---

## 🛟 Wenn etwas nicht klappt

| Problem | Lösung |
|---|---|
| Die Installation bricht ab | Meldung lesen und `install.cmd` noch einmal starten. Fehlt `winget`, zuerst den [App-Installer](https://apps.microsoft.com/detail/9nblggh4nns1) aus dem Microsoft Store installieren. |
| Die App öffnet sich nicht | `stop.cmd`, danach `start.cmd` doppelklicken. |
| „Port ist belegt“ | Eingabeaufforderung im Ordner öffnen und `start.cmd -Port 18765 -RememberPort` eingeben. |
| Der Assistent ist nicht bereit | Im Assistenten auf **Prüfen** klicken. Ein Ollama-Fenster ist nicht nötig, die App startet Ollama selbst. |
| „Aufnehmen“ geht nicht | Auf den Knopf klicken, die App nennt den Grund. |

Mehr dazu im [Handbuch](docs/HANDBUCH.md#fehlerbehebung).

---

## 📚 Weiterlesen

| Dokument | Inhalt |
|---|---|
| [Handbuch](docs/HANDBUCH.md) | Alle Funktionen Schritt für Schritt |
| [Was ist neu?](CHANGELOG.md) | Änderungen je Version |
| [Nächste Schritte](docs/NEXT-STEPS.md) | Was fertig ist und was noch kommt |
| [Entwicklung](docs/ENTWICKLUNG.md) | Aufbau, Tests, Versionen und Branches |
| [Steuerkern](docs/STEUERKERN.md) | Wie gerechnet wird und wo die Grenzen liegen |

Fremde Bausteine wie Ollama, Qwen3, Whisper, Piper, PDF.js und Tesseract.js haben eigene Lizenzen und werden aus ihren offiziellen Quellen geladen. Für den Quellcode von ImmoSteuer ist noch keine Lizenz festgelegt.

# ImmoSteuer – Benutzerhandbuch

## 1. Erste Schritte
1. Herunterladen, entpacken und `install.cmd` öffnen, wie in der [README](../README.md#-herunterladen-und-starten) beschrieben. Internet ist für die Einrichtung erforderlich.
2. Den Modell- und Bibliotheksdownload abwarten. Bei Fehlermeldung nicht ignorieren: nach Behebung `install.cmd` erneut starten.
3. Die Web-App öffnet auf `http://127.0.0.1:8765`. Danach genügt `start.cmd`. Startfenster offen lassen; beim Schließen endet die App. `stop.cmd` beendet sie ebenfalls. Ollama läuft ohne Fenster im Hintergrund weiter; das Sprachmodell gibt den Speicher nach 15 Minuten ohne Frage frei.
4. Im Header das Steuerjahr und die Farbdarstellung (System/Hell/Dunkel) auswählen. 2027-Mietwerte sind Musterplanung, keine tatsächlichen Zahlungseingänge.
5. In Einstellungen das Steuerprofil erst nach Sichtung der Unterlagen festlegen. Zum Üben gibt es die Demo mit acht Musterhäusern.
6. **Demo oder eigene Daten:** Beim ersten Start wählst du eine Kachel. Die Demo enthält Beispieldaten und braucht kein Passwort. Für eigene Daten legst du ein Passwort fest; ohne dieses Passwort sind die Daten nicht wiederherstellbar. Oben rechts schaltest du später zwischen **Demo** und **Meine Daten** um. Beide Bestände sind getrennt.
7. **Nutzungsart:** Angestellt, private Vermietung, gewerbliche Vermietung oder Gewerbe. Mehrere Kacheln sind möglich, ändern unter **Einstellungen → Mein Profil**. Seiten mit vorhandenen Daten bleiben immer sichtbar. Die Auswahl ist keine steuerliche Einordnung.
8. **Einrichtung:** Danach entscheidest du dich für **Aus Excel übernehmen** oder **Von Hand eingeben**. Auf **Start** siehst du, welche Schritte noch fehlen.
9. **Demo löschen:** **Einstellungen → Demo löschen**. Deine eigenen Daten bleiben unverändert.

### Excel-Import
Vorlage im Fenster **Aus Excel übernehmen** herunterladen, ausfüllen und dort wieder auswählen. Jeder Vermieter, jedes Haus und jede Wohnung bekommt eine eigene ID, etwa V-001, H-001, W-001; über diese IDs verweisen die Reiter aufeinander. Das ausgefüllte Beispiel zeigt es. Die App prüft die Datei und zeigt, was neu ist und was es schon gibt. Du kannst später weitere Dateien einlesen; vorhandene Einträge werden nicht geändert.

### Menü
**Start**, **Immobilien**, **Geld**, **Belege**, **Steuern** und **Einstellungen**. Die Unterseiten stehen als Reiter unter der Überschrift, z. B. Buchungen und Kontoauszüge unter **Geld**. Auf **Start** stehen die nächsten Aufgaben mit einem Knopf zur passenden Seite.

## 2. Immobilien verwalten
Unter **Immobilien → Objekte & Wohnungen** zeigt die Liste je Haus die Zahl der Wohnungen, Einnahmen, erfasste Kosten und Zahlungssaldo. Ein Klick auf eine Spaltenüberschrift sortiert auf- bzw. absteigend. Mit **Wohnungen** öffnet sich ein Detaildialog; mit **Schließen** oder Escape beenden. Häuser/Wohnungen über die jeweiligen Plus-Schaltflächen ergänzen. Hausübergreifende Kosten werden nicht automatisch auf Wohnungen verteilt.

**Mieter** unter **Immobilien → Stammdaten** anlegen: Haus und Wohnung auswählen, Mietbeginn und Miete eintragen. Der Mietvertrag entsteht dabei von selbst. Gibt es für die Wohnung schon einen laufenden Vertrag, fragt die App, ob der neue Mieter dort mit aufgenommen werden soll. Bei einem Mieterwechsel zuerst im alten Vertrag das Mietende eintragen.

## 3. Belege einlesen
1. **Belege → PDF / Scan importieren** und eine Datei wählen. Die App liest sie selbst aus, eine Vorlage musst du nicht auswählen. Bei PDF-Dateien bis zu zehn Seiten, bei Scans und Fotos bis zu drei.
2. **Lieferant:** Neue Lieferanten erkennt die App meist am Briefkopf. Beim Speichern merkt sie sich, wo die Angaben stehen. Beim nächsten Beleg steht dort „wiedererkannt“, und die Felder sind ausgefüllt.
3. **Etwas stimmt nicht?** Feld anklicken und den Wert eintippen oder im Beleg einen Rahmen darum ziehen. Übernommen wird nur der Wert, nicht die Beschriftung. Die Korrektur gilt beim nächsten Beleg dieses Lieferanten. Hat sich die App etwas Falsches gemerkt, **Gemerktes vergessen** anklicken.
4. **Speichern und buchen** öffnet gleich die passende Buchung. Kategorie, Haus, Wohnung und Fahrzeug schlägt die App aus den letzten Buchungen dieses Lieferanten vor. Gebucht wird erst, wenn du speicherst. Das Rechnungsdatum ist nicht immer der Tag der Zahlung. **Nur speichern** legt den Beleg ohne Buchung ab.
5. Gibt es die Rechnungsnummer dieses Lieferanten schon, warnt die App vor dem doppelten Beleg.

Erkannte Werte sind Vorschläge und müssen geprüft werden. Früher gespeicherte Vorlagen gelten weiter, wenn ihr Name im Beleg steht. Elektronische Rechnungen (XRechnung, ZUGFeRD) und einzelne Rechnungspositionen liest die App noch nicht aus.

### Archiv
- Im Archiv nach Dateiname/Feldern, Typ, Objekt, Jahr und Monat filtern. Spaltenköpfe sortieren. Dokument öffnen, um die Originalvorschau und Felder anzusehen. Erzeugte Schreiben werden ebenfalls als eigene Dokumenttypen abgelegt.
- **Buchung erzeugen** öffnet dieselbe Buchung auch später aus dem Archiv. Mehrere Buchungen pro Original sind möglich; Doppelerfassung vermeiden. Buchungen zeigen den Link „Dokument öffnen“. Beim Löschen verknüpfter Dokumente erst die Verknüpfung in Buchungen lösen.

## 4. Buchungen / CSV
- **+ Buchung**: Für Zahlungen ohne Dokument oder manuelle Korrekturen; Objekt/Wohnung, Art, Datum, Betrag und optional vorhandenes Dokument angeben.
- **Kategorien**: Feste Auswahl für Einnahmen und Ausgaben. Beim Import werden eindeutige Bezeichnungen vereinheitlicht (z. B. „Instandhaltung“ zu „Reparatur“), andere bleiben stehen. Über **Kategorien zuordnen** lassen sich freie Kategorien gesammelt einer festen zuweisen. „Miete“ muss selbst als Kalt- oder Warmmiete zugeordnet werden.
- **CSV exportieren**: Export der gefilterten Zahlungen mit Dokument-ID und Dateiname. Enthält keine Originaldateien.
- **CSV importieren**: UTF-8-Kopfzeile, semikolon-, komma- oder tabgetrennt, Anführungszeichen werden unterstützt. Spalten zuordnen, Vorschau prüfen. Datum und Betrag erforderlich; vorhandene Beträge ohne Art werden anhand des Vorzeichens eingestuft, positive als Einnahmen. Zum Anlegen unbekannter Häuser/Wohnungen das Kontrollkästchen bestätigen. Fehlerzeilen blockieren Import. Bereits vorhandene Buchungen werden als Dubletten übersprungen. Wiederholt sich eine Zahlung innerhalb der Datei, nennt die Vorschau die Zeilen; mit **Gleiche Zeilen innerhalb der Datei als eigene Zahlungen übernehmen** werden echte Doppelzahlungen gebucht. „1.234“ gilt als 1.234 €, nicht eindeutige Beträge wie „1,234“ und Einnahmen mit negativem Betrag werden als Fehler gemeldet. Abweichend gebuchte tatsächliche Duplikate müssen weiterhin geprüft werden. Keine automatische Bankabstimmung.

Beispiel für CSV:

```csv
Datum;Objekt;Einheit;Art;Kategorie;Beschreibung;Betrag
01.01.2026;Musterhaus;WE 01;Einnahme;Kaltmiete;Miete Januar;500,00
05.01.2026;Musterhaus;;Ausgabe;Instandhaltung;Material;49,95
```

## 5. Mietdokumente
Zahlungserinnerung/Mahnung, Mietanpassung nach § 558 BGB oder freiwillige Zahlungsvereinbarung auswählen. Objekt, Wohnung, Empfänger, Absender, Zeitraum, geprüften Betrag, Frist und Begründung eingeben. Die App zeigt erfasste Mietzahlungen als Anhaltspunkt; geplante Zahlungen sind keine echten Einnahmen und begründen keinen Rückstand. Bestätige erst nach Abgleich des tatsächlichen Sollbetrages, Vertrages und Zahlungseingangs. Die App erstellt nur einen editierbaren Entwurf; sie versendet nichts. Als TXT oder druckbare HTML-Datei herunterladen (Browserdruck → PDF), oder im Dokumentenarchiv speichern. Eine juristische Prüfung von Vergleichsmiete, Kappungsgrenze und Fristen ist weiterhin erforderlich.

## 6. Steueranalyse / Szenariorechner
Unter Steueranalyse werden Befund, Status, möglicher Prüfweg, erforderliche Daten und Rechtsquelle angezeigt. „Daten ergänzen“ öffnen und nur nachgewiesene Werte eingeben. Leer bedeutet unbekannt, nicht Null. Die Szenariorechnung trennt Liquidität und angenommene Steuerwirkung. Ein Personalmodell muss den tatsächlichen Lohn, Arbeitszeit, Arbeitgeberabgaben und eingesparte Fremdleistungen berücksichtigen. Die drei wichtigsten Prüfpunkte stehen oben, die übrigen unter **weitere Prüfpunkte**. Für dein Profil ausgeblendete Themen werden darunter genannt. Keine Empfehlung zum Wechsel der Rechtsform ohne geprüfte individuelle Ausgangslage. Rechtsnotizen wurden zuletzt am 27.12.2026 geprüft; kein automatischer Rechtsdienst.

## 7. KI, Stimmen und Modelldownloads
### Modellmanager
In **Einstellungen → KI- und Sprachmodelle verwalten**:
- Modellname, ungefähre Downloadgröße und Status sehen.
- **Installieren** anklicken und den Internetdownload bestätigen; Status wird lokal aktualisiert. Währenddessen läuft der lokale Dienst weiter; nicht beenden. Kein unerwarteter Download bei reiner Inferenz.
- Installiertes Modell mit **Auswählen** aktivieren. Qwen3 4B ist Standard, Qwen3 8B ist eine größere Variante. Für Whisper sind small, medium und large-v3 möglich, für Piper Thorsten Medium/High.
- Whisper CPU/int8 ist voreingestellt. Für CUDA/float16 sind eine kompatible NVIDIA-GPU mit genügend VRAM, aktuelle Treiber und die zu CTranslate2 passenden CUDA/cuDNN-Bibliotheken erforderlich. Piper verwendet CPU. Bei GPU-Speicherfehlern kleinere Modelle oder CPU nutzen. Installierte Modelle verbleiben auf dem Datenträger.

### Fragen, Diktat und Vorlesen
Auf jeder Seite unten rechts **Assistent** öffnen und eine Frage bzw. Aufgabe eingeben. Das Seitenfenster bleibt beim Seitenwechsel offen, schlägt passende Fragen vor und kennt die geöffnete Seite, z. B. den Beleg beim Anlernen oder offene Kontobewegungen. Auf schmalen Bildschirmen schließt es beim Seitenwechsel. Der Assistent schlägt nur vor und ändert keine Daten. Die Antwort erscheint direkt unter der Eingabe. Über **Kontext und Dokumente** können Rechnerdaten und ausgewählte Dokumenttexte einbezogen werden. Keine ganzen PDF-Binärdateien; keine Internet-Recherche. Lokale Wissensnotizen, Modellwahl und Hardwareeinstellungen befinden sich unter **Einstellungen**.

- **Aufnehmen**: Browser-Mikrofonberechtigung einmalig bestätigen. Aufnahme manuell beenden oder automatisch maximal 60 Sekunden. Whisper transkribiert lokal. Transkript kontrollieren, anschließend absenden.
- **Antwort vorlesen**: Piper wandelt den Antworttext lokal in WAV um (max. 3.500 Zeichen). Bei blockiertem Autoplay den Audio-Player starten. **Tagesüberblick vorlesen** spricht die deterministische Jahresauswertung.
- **Senden**: Nach Diktat oder Texteingabe z. B. "Öffne Buchungen" oder "Öffne Dokumentenarchiv". Nur bestätigte Navigation zu vorgesehenen Menüpunkten, keine Änderung/Versand/Löschung. Schnellzugriff, Spracheingabe und automatisches Vorlesen werden separat in den Einstellungen aktiviert.
- Direkte Datenabfragen ohne Modell: „Wie hoch waren meine Ausgaben dieses Jahr?“, „Zeige Einnahmen für Lindenstraße 8“, „Wie hoch waren die Ausgaben für Reparaturen?“ oder „Finde Rechnungen für Heizung“. Die Antwort kommt sofort aus deinen Daten. LLM-Fragen wie „Welche Angaben fehlen für die Fahrzeugoptimierung?“ nutzen Rechenkern und Quellen. Komplexere Tool-Calling-Abfragen, automatische Mahnungsaktionen und Erinnerungsplanung sind nächste Ausbaustufen.

## 8. Datenspeicherung und Datenschutz
Objekte, Buchungen, Einstellungen und Originaldateien liegen verschlüsselt in `data/vault.sqlite3` im Projektordner. Das Passwort bleibt im Browser; ohne Passwort sind die Daten nicht wiederherstellbar.

- **Übernahme aus dem Browser:** Lag der Tresor bisher im Browser, einfach mit dem bisherigen Passwort entsperren. Die App übernimmt Daten und Belege. Danach alles prüfen, eine Sicherung erstellen und erst dann unter **Einstellungen → Frühere Tresor-Kopie im Browser** die alte Kopie löschen.
- **Automatische Sicherung:** Unter **Einstellungen → Automatische Sicherung konfigurieren** oder über die Aufgabe auf **Start** auf **Ordner wählen …** klicken. Es öffnet sich das Auswahlfenster von Windows, einen neuen Ordner legst du dort oben links mit **Neuer Ordner** an. Nach dem Speichern erstellt die App sofort die erste Sicherung.
- **Passwort:** Nach dem Neuladen der Seite bleibt der Tresor offen. Das Passwort ist wieder nötig, wenn du den Tresor sperrst, den Browser-Tab schließt oder `start.cmd` neu startest. Am gemeinsam genutzten Rechner **Einstellungen → Datentresor sperren** verwenden.
- **Projektordner:** Jeder Projektordner hat einen eigenen Tresor. Vor dem Löschen des Ordners eine Sicherung erstellen oder den Ordner `data/` mitnehmen. So geht der [Wechsel auf eine neue Version](../README.md#-auf-eine-neue-version-wechseln).
- **Mehrere Fenster:** Meldet die App eine Änderung in einem anderen Fenster, die Seite neu laden und die letzte Eingabe wiederholen.

Lokale Wissensnotizen werden separat und unverschlüsselt in `data/knowledge.sqlite3` gespeichert. `data/`, `.venv/`, `dist/vendor/` und Modelle gehören nicht in Git. Export der JSON-Metadaten/CSV ist noch kein vollständiges Backup. Vor dem Betrieb mit echten Mieterdaten stehen die Abnahme unter Windows, ein Wiederherstellungstest und die Verschlüsselung der Wissensnotizen noch aus. Nur Testdaten verwenden.

## Fehlerbehebung
| Problem | Maßnahme |
|---|---|
| App öffnet nicht | `start.cmd` starten; Port 8765, eigene lokale Firewall/Portbelegung prüfen. Alternativ `start.cmd -Port 18765 -RememberPort`. |
| Ollama nicht verbunden | Die App startet Ollama selbst, ein Ollama-Fenster ist nicht nötig. Im Assistenten **Prüfen** klicken; hilft das nicht, einmal `install.cmd` ausführen. |
| Modelldownload scheitert | Internet, Speicher und Modellstatus prüfen, Download bewusst erneut starten. Keine privaten Daten in Downloads enthalten. |
| OCR-Dateien fehlen | `install.cmd` ohne `-SkipOcrAssets` erneut ausführen. |
| Spracherkennung nicht verfügbar | Auf **Aufnehmen** klicken, die App nennt den Grund. Fehlt die Einrichtung, `start.cmd` beenden und `install.cmd` im selben Ordner ausführen; bei CUDA-Problemen CPU auswählen. |
| Vorlesen stumm | Audioplayer manuell starten, Piper-Stimme auswählen, Lautstärke selbst prüfen. |
| Daten fehlen nach Wechsel | Prüfen, ob die App aus demselben Projektordner gestartet wurde; jeder Ordner hat einen eigenen Tresor in `data/`. |
| Datentresor nicht erreichbar | `start.cmd` beenden und neu starten, besonders nach einer Aktualisierung. |

## Kontoauszüge

Unter **Kontoauszüge → Kontoauszug importieren** ein gleichbleibendes Konto-Kürzel eintragen. Unterstützt sind einfache camt.053-Dateien (ein Kontoauszug, EUR, keine aufgesplitteten Sammelbuchungen) und CSV mit `Buchungsdatum;Betrag;Verwendungszweck;Bankreferenz;Währung` (Beträge mit Vorzeichen, nur EUR, Referenz/Währung optional; bei fehlender Währung vorab EUR sicherstellen). Der Bankexport muss nötigenfalls auf diese Spalten gebracht werden.

Vorschau prüfen; Bankreferenz-Dubletten sind gesperrt, mögliche Dubletten einzeln prüfen. Importierte Bewegungen werden als separate Daten im Tresor gespeichert, nicht als Buchungen. Über **Zuordnen** eine bereits erfasste Ist-Buchung mit gleicher Richtung, gleichem Betrag und Datum innerhalb von sieben Tagen bestätigen; Muster- und Planbuchungen sind ausgeschlossen. Zuordnung ist lösbar. Originaldatei gesondert aufbewahren; automatische Archivierung und Miet-Soll/Ist-Prüfung folgen noch. Nur Testdaten verwenden.

## Rechtsquellenarchiv und Bescheidvergleich

Unter **Dokumentenarchiv → Rechtsquelle erfassen** einen öffentlichen Originaltext oder Auszug mit HTTPS-Quellenlink eingeben. Alternativ einen Quellenhinweis in der Steueranalyse öffnen, den Text prüfen und archivieren. Thema, Fundstelle, Rechtsstatus, Gültigkeit und Prüfjahr kontrollieren. Die separate Regelübernahme erfordert bei dokumentiertem Status eine tatsächliche Regelversion und ein Datum; Änderungen werden protokolliert. Im Archiv nach Typ Rechtsquelle und per Textsuche nach Themen, Quelle oder Aktenzeichen suchen. Öffnen zeigt den gespeicherten Text; die HTML-Druckvorlage kann im Browser als PDF gespeichert werden. Kein automatischer Volltextabruf und kein amtlich beglaubigtes PDF.

Bei Steuerbescheiden **Bescheid prüfen** wählen, das Veranlagungsjahr und Werte am Original kontrollieren, eigene Vergleichswerte eingeben und bestätigen. Abweichungen sind Prüfhinweise, keine verbindliche Rechtsprüfung; fehlende Werte bleiben offen.

### Kompakte Modellverwaltung

In den Einstellungen zeigt jede Modellgruppe die aktuelle Auswahl und die Anzahl installierter Modelle. Mit einem Klick auf die Zeile (auch per Tastatur) werden Alternativen und Installationsschaltflächen sichtbar. Die Whisper-Hardwareausführung befindet sich im Whisper-Bereich; Piper verwendet die CPU. Beim Download bleibt der aufgeklappte Bereich geöffnet.

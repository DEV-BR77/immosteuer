# Was ist neu?

Hier stehen alle Änderungen, die neueste Version zuerst. Technische Einzelheiten zu Commits und Branches stehen in [docs/GIT-HISTORY.md](docs/GIT-HISTORY.md).

**Aktuell ist Version 0.8.3.** [Herunterladen](https://github.com/DEV-BR77/immosteuer/releases/latest). Vorabversionen zum Testen stehen in der [Liste aller Versionen](https://github.com/DEV-BR77/immosteuer/releases).

## [0.8.3] - 2026-12-29

**Kurz gesagt:** Die Installation klappt auch, wenn der Windows-Paketmanager (winget) streikt.

- **Behoben:** „winget konnte Python.Python.3.12 nicht installieren“ beendet die Einrichtung nicht mehr. Fehlt winget oder meldet es einen Fehler, lädt die Einrichtung Python und Ollama direkt von den offiziellen Quellen und prüft die Dateien vor der Verwendung.
- **Für bestehende Installationen** ändert sich nichts.

## [0.8.2] - 2026-12-28

**Kurz gesagt:** Neu gegenüber 0.4.0 sind Anlage V, Steuerbescheid, Fahrtenbuch und Preisvergleich. Einzelheiten stehen unter 0.5.0 bis 0.8.1. Dazu kommt mehr Sicherheit beim Aktualisieren:

- **Feste Zeitgrenzen:** Dauert ein Schritt der Aktualisierung zu lange, bricht die App ihn ab und holt die bisherige Version zurück. Deine Daten bleiben unverändert.
- **Klare Meldung:** Hat es nicht geklappt, steht nach dem Neustart da, woran es lag.
- **Behoben:** Unter Windows wurde die Seite manchmal nicht vollständig geladen. Dann ließ sich zum Beispiel der Datentresor nicht öffnen.
- **Schneller:** Beim Wechsel von 0.4.0 auf diese Version lädt die App keine Sprach- und KI-Bestandteile mehr nach.

## [0.8.1] - 2026-12-27, in 0.8.2 enthalten

**Kurz gesagt:** Zwei Korrekturen beim Preisvergleich.

- **Behoben:** Stehen auf einer Rechnung Artikel mit 7 % und mit 19 % Umsatzsteuer, rechnet die App nicht mehr mit einem Mischsatz. Bei elektronischen Rechnungen nimmt sie den Satz der Position. Sonst steht „Umsatzsteuer unklar“ dabei und der Artikel wird nicht verglichen.
- **Behoben:** Gelesene Positionen gelten nach dem Speichern nicht mehr von selbst als geprüft. Mit **Positionen stimmen** bestätigst du sie.

## [0.8.0] - 2026-12-27, in 0.8.2 enthalten

**Kurz gesagt:** Die App liest die einzelnen Positionen deiner Rechnungen und zeigt, wo derselbe Artikel wie viel gekostet hat.

- **Positionen lesen:** Beim Einlesen einer Rechnung erkennt die App Artikel, Menge und Preis. Sie übernimmt nur Zeilen, bei denen Menge mal Einzelpreis die Summe ergibt. Unter **Positionen für den Preisvergleich** prüfst und änderst du sie.
- **Elektronische Rechnungen:** XRechnung (.xml) und ZUGFeRD (PDF mit eingebetteter Rechnung) liest die App genau aus.
- **Neue Seite Finanzen → Lieferanten:** Artikel mit letztem Preis, Änderung zum Kauf davor und günstigstem Kauf. Darunter alle Lieferanten mit Ausgaben und Belegen.
- **Gleiche Artikel bei verschiedenen Lieferanten** schlägt die App vor. Verglichen wird erst, wenn du zustimmst.
- **Hinweis,** wenn ein Artikel zuletzt deutlich teurer war.
- **Vorhandene Belege** lassen sich mit einem Klick nach Positionen durchsuchen.
- **Behoben:** Ein Grundsteuer- oder Kfz-Steuerbescheid erscheint nicht mehr unter den Einkommensteuerbescheiden, wenn er als „Steuerbescheid“ abgelegt ist.

## [0.7.0] - 2026-12-27, in 0.8.2 enthalten

**Kurz gesagt:** Die App führt dein Fahrtenbuch und zeigt, auf welchem Weg du für dein Fahrzeug am meisten abziehst.

- **Vergleich je Fahrzeug:** 1-%-Regel, Fahrtenbuch und Kilometerpauschale nebeneinander, jeweils mit Rechenweg. Geht ein Weg bei dir nicht, steht der Grund dabei.
- **Fahrtenbuch** unter Steuern → Fahrzeuge: Datum, Kilometerstand, Ziel und Grund. Der letzte Kilometerstand steht schon da, frühere Ziele und deine Häuser stehen zur Auswahl. Fehlende Kilometer zeigt die App an.
- **Änderungen bleiben sichtbar:** Eine geänderte oder gestrichene Fahrt bleibt im Fahrtenbuch erhalten. Das ganze Jahr lässt sich drucken oder als PDF speichern.
- **Elektro und Hybrid mit Stecker:** Die App rechnet mit dem günstigeren Anteil am Listenpreis und auf Wunsch mit der schnellen Abschreibung für Elektroautos.
- **Weg zum Betrieb** rechnet die App mit der Entfernungspauschale.
- **Kauf und Verkauf:** Restwert am Jahresende und Gewinn oder Verlust beim Verkauf.
- **Geändert:** Bei der 1-%-Regel zählen jetzt alle Monate, in denen du das Fahrzeug hattest, auch nach dem Ende der Abschreibung.

## [0.6.0] - 2026-12-27, in 0.8.2 enthalten

**Kurz gesagt:** Die App prüft deinen Steuerbescheid und sagt dir, bis wann du Einspruch einlegen kannst.

- **Steuern → Bescheide → Prüfen:** Die App liest die Werte aus dem Bescheid vor und stellt sie neben deine. Für die Vermietung schlägt sie den Wert aus deinen Buchungen vor, die Steuer rechnet sie selbst nach.
- **Abweichungen** stehen mit Betrag und einer einfachen Erklärung da. Bei der Vermietung nennt die App, was der Unterschied an Steuer ausmacht.
- **Einspruchsfrist:** Aus dem Datum des Bescheids errechnet die App den letzten Tag. Er steht auch unter **Hinweise**.
- **Einspruch vorbereiten** legt ein Schreiben mit den abweichenden Werten an. Die Begründung ergänzt du selbst, verschickt wird nichts.
- **Vorläufig oder unter Vorbehalt:** Findet die App solche Stellen im Bescheid, erklärt sie, was sie bedeuten.
- **Urteile vom Bundesfinanzhof laden:** Mit einem Klick holt die App den Text einer Entscheidung zum Lesen. Wie die App rechnet, ändert sich dadurch nicht.

## [0.5.0] - 2026-12-27, in 0.8.2 enthalten

**Kurz gesagt:** Die Werte für die Anlage V stehen fertig sortiert bereit, und ein Haus kann mehreren gehören.

- **Neue Seite Steuern → Anlage V:** Einnahmen und Kosten je Haus und Steuerjahr in der Reihenfolge des Formulars, mit Zeilennummer, Rechenweg und den Buchungen dahinter. Ein Klick kopiert den Betrag für Mein ELSTER. Die Liste lässt sich drucken oder als PDF speichern.
- **Zeilennummern je Steuerjahr** sind für 2024 und 2025 hinterlegt. Das Formular 2026 ist noch nicht veröffentlicht, bis dahin zeigt die App die Nummern von 2025 mit einem Hinweis.
- **Bitte selbst prüfen** nennt Beträge, die nicht einfach in eine Zeile gehören, zum Beispiel Modernisierungen, teure Anschaffungen oder Kosten ohne Haus.
- **Haus mit mehreren Eigentümern:** Auf der Seite des Hauses trägst du die Anteile in Prozent ein. Jeder zieht dann nur seinen Anteil ab. Auch jemand, der die App nicht nutzt, lässt sich so berücksichtigen. Bisherige Häuser bleiben, wie sie sind.
- **Feststellungserklärung:** Geben die Eigentümer getrennte Steuererklärungen ab, weist die App darauf hin und zeigt die Beträge für alle zusammen und je Person.
- **Behoben:** Das KI-Modell „Sehr gründlich“ ließ sich laden, aber nicht benutzen.

## [0.4.0] - 2026-12-27

**Kurz gesagt:** Beim ersten Start wählst du Demo oder eigene Daten, und die App führt dich durch die Einrichtung. Das Menü ist aufgeräumt, der Assistent ist auf jeder Seite da, und deine Daten liegen verschlüsselt auf deinem Rechner. Neu sind außerdem Mieteingänge, Nebenkostenabrechnung, fertige Schreiben an Mieter und die Aktualisierung per Knopf. Alles aus 0.3.0 ist enthalten.

### Passwort ändern und Wiederherstellungsschlüssel (2026-12-27)

- **Wiederherstellungsschlüssel:** Beim Festlegen des Passworts bekommst du einen Schlüssel zum Ausdrucken oder Speichern. Mit **Passwort vergessen?** legst du damit ein neues Passwort fest. Für vorhandene Daten erstellst du ihn unter **Einstellungen → Sicherung**.
- **Passwort ändern** unter **Einstellungen → Sicherung**. Alle Daten und Dokumente werden dabei neu verschlüsselt.
- **Sicherungen** lassen sich auch mit dem Schlüssel wiederherstellen.
- **Behoben:** Sperren und der Wechsel zwischen Demo und eigenen Daten blieben hängen.

### Nebenkostenabrechnung (2026-12-27)

- **Neue Seite Nebenkosten** unter Immobilien: Kosten aus den Buchungen übernehmen, Fläche oder Personen ergänzen, fertige Abrechnung je Mieter ansehen und als PDF speichern.
- **Verteilt** wird nach Wohnfläche, Personen, Wohnungen, Verbrauch oder festen Beträgen, bei Ein- und Auszug auf den Tag genau. Für leere Wohnungen trägt der Vermieter den Anteil.
- **Vorauszahlungen** kommen aus den gebuchten Mieten.
- **Hinweis zur Frist:** Fehlt die Abrechnung für das Vorjahr, steht das unter Hinweise.

### Fertige Schreiben an Mieter (2026-12-27)

- **Kein Formular mehr:** Zahlungserinnerung, Mieterhöhung, Ratenzahlung und eigene Schreiben sind mit Anschrift, Anrede und Beträgen ausgefüllt. Lesen, ändern, drucken oder als PDF speichern.
- **Mieterhöhung:** Die App prüft Wartezeit, Obergrenze und frühesten Beginn nach § 558 BGB.
- Schreiben aus früheren Versionen lassen sich weiter öffnen.

### KI-Modelle auswählen (2026-12-27)

- **Einstellungen → Assistent & Sprache** zeigt die KI-Modelle jetzt direkt, je Aufgabe eine Zeile. Mit **Ändern** wählst du zwischen schnell und gründlich und lädst ein Modell mit einem Klick.
- Die App erkennt Arbeitsspeicher und Grafikkarte und empfiehlt das passende Modell. Der Download zeigt den Fortschritt in Prozent und prüft vorher den Speicherplatz.
- Neu zur Wahl steht ein besonders gründliches Modell für starke Grafikkarten.

### Mieteingänge (2026-12-27)

- **Finanzen → Mieteingänge:** Nach dem Einlesen eines Kontoauszugs erkennt die App, welche Zahlung zu welchem Mieter und Monat gehört. Mit einem Klick wird sie als Kaltmiete und Nebenkosten gebucht.
- Zahlt jemand anderes, zum Beispiel ein Amt oder die Eltern, fragt die App einmal nach und merkt sich den Zahler.
- **Fehlende Mieten** stehen auf der Seite und in den Hinweisen, aber nur für Monate, die der Kontoauszug ganz abdeckt. Beim Einlesen fragt die App deshalb nach dem Zeitraum.
- Zurückgebuchte Lastschriften erkennt die App und stellt die Miete wieder auf offen.
- Im Mietvertrag gibt es den Zahltag und bei einer Mieterhöhung das Datum, ab dem die neue Miete gilt. Frühere Monate behalten die alte Miete.
- Schon von Hand gebuchte Mieten zählen mit und werden nicht doppelt gebucht.

### Mehr Spielraum, Fahrtenrechner und kleine Hilfen (2026-12-27)

- **Fahrten zum Haus:** Entfernung und Zahl der Fahrten eintragen, die App zeigt Kilometer, Abzug und Ersparnis.
- **Wird oft vergessen:** Prüfliste mit 15 Punkten, zum Beispiel Mietkonto, Telefon, Werkzeug, Darlehensgebühren oder Leerstand, jeweils mit Quelle. Was zu deinen Daten passt, steht oben. **Habe ich** führt zur Buchung, **Trifft nicht zu** räumt den Punkt weg.
- **Reparaturgrenze** steht jetzt mit Zahlen und Beispiel da, auch bevor der Kauf eingetragen ist.
- **Werkzeug und Möbel** bis 800 € ohne Umsatzsteuer zählen bei Steuern sparen mit. Teurere Anschaffungen nennt die App als nicht enthalten.
- **Fenster schließen:** Jedes Fenster hat oben rechts ein ×, das beim Scrollen sichtbar bleibt.
- **Bundesfinanzministerium:** Kann die App das Zertifikat der Seite nicht selbst prüfen, übernimmt Windows die Prüfung. Lässt die Seite keine automatischen Abfragen zu, steht das verständlich dabei.

### Kontoauszüge deiner Bank (2026-12-27)

- **CSV-Dateien vieler Banken** liest die App jetzt so, wie sie aus dem Online-Banking kommen. Das Format erkennt sie selbst, auch bei getrennten Spalten für Soll und Haben. Welche Banken das sind, steht im [Handbuch](docs/HANDBUCH.md#kontoauszüge).
- Vorgemerkte Umsätze und Kontostände werden weggelassen. Nicht eindeutige Zeilen übernimmt die App nicht und nennt den Grund.
- Schon verwendete Konten schlägt die App beim nächsten Auszug vor.

### Neue Oberfläche, Hinweise und Steuer je Vermieter (2026-12-27)

- **Hinweise:** Eine Glocke im Menü zeigt, was du beachten solltest, wo du sparen kannst und was noch zu tun ist. Die App vergleicht dafür deine Buchungen, Häuser und Verträge mit geprüften Steuerregeln.
- **Neue Urteile und Gesetze** werden mit deinen Daten abgeglichen, zum Beispiel über Bundesland, Kaufdatum und Kostenart. Passt eine Meldung, bekommst du eine Prüfaufgabe ohne Betrag. Die App ändert dadurch keine Rechenregel.
- **Steuern sparen** zeigt den Rechenweg und öffnet auf Wunsch genau die Buchungen hinter einem Betrag. Die Ersparnis rechnet die App aus deinem Einkommen mit dem Steuertarif. Das Feld für den Steuersatz ist weg.
- **Mehrere Vermieter:** Vermieter stehen jetzt unter **Einstellungen → Mein Profil**. Jeder hat eigene Häuser, ein eigenes Einkommen und eine eigene Steuerrechnung.
- **Spielraum:** Neue Seite mit fehlenden Kosten, vergessenen Fahrten, Reparaturgrenze je Haus, Miete an Angehörige und Minijob.
- **Vergleiche** ersetzt den Szenariorechner: eine Frage, wenige Felder, sofort ein Ergebnis.
- **Finanzen:** Objekt und Wohnung sind eigene Spalten. Zeitraum nach Monat, laufendem und vorigem Jahr oder von/bis, jeder Filter mit × zum Entfernen. Neu sind die Auswertung und das Aufteilen einer Ausgabe auf mehrere Häuser.
- **Immobilien:** Mieter haben eine eigene Seite. **Bescheide** stehen gesammelt unter Steuern.
- **Startseite:** Zahlen, Diagramm, Hinweise und Steuerersparnis auf einen Blick, ohne aufklappbare Bereiche. Der Assistent sitzt links unten im Menü.
- Vorhandene Daten bleiben erhalten. Die bisherige Steueranalyse ist durch Hinweise und Spielraum ersetzt.

### Aktualisieren per Knopf (2026-12-27)

- Gibt es eine neue Version, zeigt die App das oben an. **Jetzt aktualisieren** sichert die Daten, lädt und prüft die neue Version, startet die App neu und lässt den Ordner `data` unverändert.
- Startet die neue Version nicht oder bricht die Aktualisierung ab, kommt die bisherige Version von selbst zurück.
- Angeboten werden nur freigegebene Versionen aus dem GitHub-Projekt, deren Prüfsumme stimmt. Die Abfrage überträgt keine Daten und lässt sich unter **Einstellungen → Aktualisierung** abschalten. Ohne Internet startet die App wie gewohnt.

### Listen, Menü und Bedienung (2026-12-27)

- **Neue Namen:** **Finanzen** statt Geld, **Dokumente** statt Belege. Jede Seite hat genau eine Überschrift, und die heißt wie der Menüpunkt.
- **Suchen, filtern, sortieren:** Alle längeren Listen haben eine schmale Zeile mit Suche und Filtern. Jede Spalte lässt sich sortieren.
- **Buchungen** lassen sich bearbeiten und mit Rückfrage löschen. Datumsangaben stehen in deutscher Schreibweise.
- **Demo und Meine Daten** wechselst du mit einem Schalter links über dem Menü. Zurück zu den eigenen Daten geht es ohne neue Passworteingabe.
- **Hell und dunkel** schaltest du mit dem Knopf Sonne/Mond unten links um. Beim ersten Start gilt die Einstellung von Windows.
- **Jahr:** Die App nimmt immer das laufende Jahr. Auswählen lässt es sich nur noch unter **Steuern**. Ist im neuen Jahr noch nichts eingetragen, bleibt das letzte Jahr sichtbar.

### Gesetze, Urteile und Einstellungen (2026-12-27)

- **Gesetze & Urteile:** Neue Seite unter Steuern. Oben steht, was Vermieter betrifft, mit Link zum Original und auf Wunsch einer Erklärung in einfachen Worten.
- **Mehr Paragrafen:** Die App beobachtet jetzt 36 Gesetzestexte. Neu dabei sind unter anderem Sonderabschreibung, Denkmal, Verkauf, verteilte Reparaturen, Umsatzsteuer, Grundsteuer, Mieterhöhung und Betriebskosten.
- Ist eine amtliche Seite nicht erreichbar, nennt die App den genaueren Grund.
- Die Einrichtung fragt, ob die App regelmäßig nachsehen soll. Ist die Suche aus, sagt die Seite das und bietet einen Knopf zum Einschalten.
- Kann eine Quelle nicht gelesen werden, verlinkt die App die Seite zum Selbstnachsehen.
- **Einstellungen** sind in Mein Profil, Sicherung, Daten, Assistent & Sprache und Rechtsquellen aufgeteilt. Änderungen gelten sofort.

### Einrichtung, Startseite und Steuern vereinfacht (2026-12-27)

- **Einrichtung als eine Liste:** Vermieter, Haus, Kauf, Darlehen, Wohnung und Mieter, Fahrten und Sicherung. Bei Gewerbe kommen Fahrzeug und geplante Anschaffungen dazu. Jeder Schritt lässt sich halb ausgefüllt speichern, auf später legen oder als nicht zutreffend abhaken.
- **Bearbeiten:** Jedes Haus hat eine eigene Seite mit allen Angaben, Wohnungen und Mietern. Auch erledigte Schritte lassen sich wieder öffnen.
- **Startseite:** Zahlen des Jahres, höchstens drei nächste Schritte und drei Empfehlungen. Diagramm und Tabelle stehen unter **Zahlen im Detail**.
- **Steuern sparen:** Beträge aus deinen eigenen Angaben, mit kurzer Erklärung und einem Knopf je Empfehlung. Die ausführliche Analyse und der Szenariorechner stehen unter **Für Fortgeschrittene**.
- **Angestellt** ist als Beta gekennzeichnet und kommt mit Version 2.
- Vorhandene Daten bleiben erhalten. Kaufdatum, Gebäude- und Grundstückswert aus Excel übernimmt die App.

### Belege lesen sich selbst aus (2026-12-27)

- Keine Vorlage mehr auswählen: Die App erkennt den Lieferanten am Beleg und füllt die Felder aus. Das gilt für PDF-Dateien, Scans und Fotos, auch über mehrere Seiten.
- Korrekturen merkt sich die App je Lieferant und wendet sie beim nächsten Beleg an. Früher gespeicherte Vorlagen gelten weiter.
- Feld anklicken und im Beleg einen Rahmen ziehen genügt. Die Beschriftung vor dem Wert wird nicht mehr mit übernommen.
- **Speichern und buchen** öffnet gleich die Buchung mit Vorschlägen für Kategorie, Haus, Wohnung und Fahrzeug aus früheren Buchungen dieses Lieferanten.
- Hinweis bei einer Rechnung, die schon gespeichert ist.

### Dokumentation (2026-12-27)

- README neu geschrieben: Herunterladen, Starten, Aktualisieren und Hilfe ohne Fachbegriffe, mit Bildern. Technisches steht jetzt in [docs/ENTWICKLUNG.md](docs/ENTWICKLUNG.md).

### Demo, eigene Daten und geführter Start (2026-12-27)

- Beim ersten Start wählst du über Kacheln zwischen Demo und eigenen Daten, danach die Nutzungsart (angestellt, private oder gewerbliche Vermietung, mehrere möglich).
- Demo und eigene Daten liegen in getrennten Dateien (`data/demo.sqlite3` und `data/vault.sqlite3`). Oben lässt sich jederzeit umschalten. Die Demo braucht kein Passwort, passt sich der Nutzungsart an und lässt sich zurücksetzen oder löschen, ohne die eigenen Daten zu berühren.
- Vorhandene Tresore bleiben unverändert. Liegt dort noch der Musterbestand, bietet die Startseite an, ihn in die Demo zu verschieben.
- Geführte Einrichtung mit Fortschritt: Vermieter, Häuser, Wohnungen, Mieter, Mietverträge, bei Gewerbe Fahrzeuge, und die automatische Sicherung.
- Nach dem Neuladen der Seite ist keine neue Passworteingabe nötig. Der Schlüssel liegt dafür nur verpackt im Arbeitsspeicher des lokalen Servers, das Gegenstück nur im geöffneten Browser-Tab. Sperren, Schließen des Tabs, Beenden des Servers oder acht Stunden ohne Neuladen verlangen wieder das Passwort.
- Excel-Import ergänzt jetzt auch einen gefüllten Bestand. Vorhandene Einträge werden erkannt und nie überschrieben, widersprüchliche IDs gemeldet. Leere Vorlage und ausgefülltes Beispiel gibt es direkt in der App; Fehlermeldungen nennen Reiter und Eintrag.
- Stammdaten zeigen Namen statt technischer IDs. Beim Mietvertrag wird der Mieter gleich mit ausgewählt.
- Beim Mieter wählst du Haus und Wohnung direkt aus und trägst Beginn und Miete mit ein; die App legt den Mietvertrag an. Die Liste der Mieter zeigt die Wohnung. Weitere Mieter lassen sich in denselben Vertrag aufnehmen.
- Beim Anlegen einer Wohnung lässt sich das Haus gleich mit anlegen.
- Ein Auge an jedem Passwortfeld zeigt das eingegebene Passwort an, und Passwortmanager bekommen einen festen Benutzernamen, damit sie es richtig zuordnen.
- Installation: `install.cmd` weist auf eine nicht entpackte ZIP-Datei hin. Der Python-Platzhalter von Windows bricht die Installation nicht mehr ab. Windows-Skripte haben im Download die passenden Zeilenenden.

### Behoben: Scans (2026-12-27)

- Die Texterkennung für Scans und Fotos startete bisher nicht und meldete „OCR nicht verfügbar“. Jetzt werden sie gelesen.

### Assistent (2026-12-27)

- Ollama läuft ohne Fenster im Hintergrund. Ist es beendet, startet die App es beim Öffnen des Assistenten oder bei der nächsten Frage selbst neu und wiederholt die Frage.
- Beim Öffnen des Assistenten wird das Sprachmodell schon geladen und bleibt danach 15 statt 5 Minuten bereit. Die Anzeige „Lokal bereit“ erscheint erst, wenn das stimmt.
- Während die KI arbeitet, zeigt der Assistent eine laufende Sekundenanzeige.
- Mehr Fragen werden direkt aus den Buchungen beantwortet, zum Beispiel „Wie hoch waren meine Ausgaben dieses Jahr?“ oder „Wie hoch waren die Ausgaben für Reparaturen?“. „Dieses Jahr“, „letztes Jahr“ und genannte Jahreszahlen werden beachtet.

### Einstieg und Menü (2026-12-27)

- Beim ersten Entsperren fragt die App, was zutrifft: angestellt, private Vermietung, gewerbliche Vermietung oder Gewerbe. Mehrere Antworten sind möglich, „Alles anzeigen“ blendet nichts aus. Änderbar unter Einstellungen → Mein Profil. Seiten mit vorhandenen Daten bleiben immer sichtbar.
- Sechs Menüpunkte (Start, Immobilien, Geld, Belege, Steuern, Einstellungen) statt zwölf; die bisherigen Seiten sind Unterseiten.
- Der Menüpunkt KI-Assistent entfällt. Der Assistent öffnet sich auf jeder Seite als Seitenfenster, bleibt beim Seitenwechsel offen, schlägt passende Fragen vor und erhält Angaben zur geöffneten Seite.
- Automatische Sicherung: Der Ordner wird über das Auswahlfenster von Windows gewählt, dort lässt sich auch ein neuer Ordner anlegen.
- Unter dem Namen der App steht jetzt der Stand, zum Beispiel „0.4.0 · Teststand 4“. Passt der laufende Server nicht dazu, erscheint oben ein Hinweis mit dem nächsten Schritt.
- `stop.cmd` beendet ImmoSteuer. Unter Windows können sich zwei Server nicht mehr denselben Port teilen.
- `start.cmd` ersetzt einen noch laufenden alten Server, statt nur den Browser zu öffnen. Der Server beendet sich jetzt auch, wenn das Startfenster geschlossen wird.
- „Aufnehmen“ erklärt beim Anklicken, warum keine Aufnahme möglich ist und was zu tun ist, statt gesperrt zu sein.
- Startseite zeigt die nächsten Aufgaben, zum Beispiel fehlende Mietverträge, offene Kontobewegungen und fehlende Sicherung.
- Steueranalyse zeigt zuerst die drei wichtigsten Prüfpunkte. Zum Profil unpassende Themen werden ausgeblendet und benannt; ein errechneter Vorteil bleibt immer sichtbar.

### Fundament (2026-12-27)

- Datentresor in `data/vault.sqlite3` auf dem lokalen Server statt im Browser. Ver- und Entschlüsselung bleiben im Browser; der Server erhält weder Passwort noch Klartext. Die Größenbegrenzung des Browsers entfällt, und der Tresor ist in jedem Browser auf diesem Rechner nutzbar.
- Ein vorhandener Browser-Tresor wird beim nächsten Entsperren samt Belegen übernommen und jeder Beleg zur Kontrolle zurückgelesen. Die Browser-Kopie bleibt, bis sie in den Einstellungen ausdrücklich gelöscht wird.
- Zwei Fenster überschreiben sich nicht mehr gegenseitig: Das ältere Fenster meldet den Konflikt. Initial-Reset und Wiederherstellung erfolgen vollständig oder gar nicht.
- Feste Buchungskategorien für Einnahmen und Ausgaben. Der Import vereinheitlicht eindeutige Bezeichnungen; freie Kategorien bleiben erhalten und lassen sich unter Buchungen gesammelt zuordnen.
- `dist/app.js` nach Themen auf Dateien in `dist/js/` aufgeteilt, ohne Änderung der Bedienung.

### Stammdaten, Tresor und Kontoauszüge (2026-12-27)

- Stammdaten für Vermieter, Häuser, Wohnungen, Mieter und Mietverträge, dazu ein Excel-Import mit Prüfung und Vorschau.
- Passwortgeschützter Datentresor mit verschlüsselten Belegen, verschlüsselter Sicherung und Wiederherstellung in einen leeren Tresor. Beim Sperren verschwinden auch offene Fragen, Antworten und Belegvorschauen.
- Kontoauszüge aus CSV und einfachen camt.053-Dateien einlesen und vorhandenen Buchungen zuordnen. Keine automatische Buchung oder Mahnung.

### Behoben (2026-12-27)

- Automatische Sicherung: Grenze von 13 MB auf 250 MB angehoben, Wiederherstellung passend von 100 MB auf 250 MB.
- Unverschlüsselter Bestand aus 0.2/0.3 wird in den Einstellungen angezeigt; Übernahme in den leeren Tresor und getrenntes, ausdrücklich bestätigtes Löschen. Ohne Bestätigung bleibt er unverändert.
- Fahrzeugreparaturen zählen nicht mehr als Gebäudereparatur (Musterbestand 2026: 11.600 € statt 13.340 €).
- Eine gemeinsame Vorgabe von 35 % für die angenommene Steuerwirkung statt 30 % und 35 % nebeneinander. Eigene Eingaben haben Vorrang.
- Beträge: „1.234“ wird als 1.234 € gelesen statt als 1,23 €. Nicht eindeutige Schreibweisen wie „1,234“ werden als Fehler gemeldet.
- CSV-Import: Einnahme mit negativem Betrag wird gemeldet statt still in eine positive Einnahme umgewandelt. Gleiche Zeilen innerhalb einer Datei werden aufgelistet und lassen sich als eigene Zahlungen übernehmen.
- Minijob-Abgaben 2024 auf 31,4 % und 2025 auf 31,47 % korrigiert (vorher 31,17 %), Regelkatalog 2026-12-27.3.

## [0.3.0] - nicht einzeln veröffentlicht, in 0.4.0 enthalten

- Kompakter KI-Assistent mit gemeinsamer Eingabe für Text und Sprache, direkter Antwort und optionalen Kontextdetails.
- Optionaler globaler Schnellzugriff, schließbarer Dialog; Spracheingabe und automatisches Vorlesen zentral in Einstellungen konfigurierbar. Modelle und Wissensbasis nicht mehr auf der Frageseite.
- Freigegebene Navigationsbefehle werden über dieselbe Senden-Schaltfläche ausgeführt.
- Echte, begrenzte Ollama-Werkzeugaufrufe für freigegebene lokale Buchungen, Steuerprüfungen, Rechenmodelle und bestätigungspflichtige Mietdokument-Editor-Vorschläge; Ergebnisse einsehbar.
- Optionales Embedding-Modell über Einstellungen installierbar, semantische Suche aus freigegebenen lokalen Texten mit Stichwort-Fallback; keine dauerhafte Embedding-Kopie.

- Anwendergepflegtes lokales Wörterbuch für Sprachkorrekturen: im Assistenten speichern, in Einstellungen löschen/ergänzen; keine Audioaufzeichnung oder Modellnachtrainierung.

- Gemeinsamer serverseitiger Steuerkern (Decimal) für Personal, Strukturvergleich und Einkommensteuer; Szenarioansicht und Ollama-Werkzeuge nutzen dieselben Methoden. Versionierter Jahresregel-Katalog, Browser-Jahresparameter generiert. Tarifmodelle 2024–2026, 2027 als Planung; Einzel-/Zusammenveranlagung und isolierter Abzugvergleich. Noch keine vollständige Steuerfestsetzung, keine automatische Übernahme von Zahlungssalden als Einkünften.

- Zentrale deklarative Rechenformeln für AfA, Fahrzeuge, Fahrtkosten, Finanzierung, Personal, Investitionen und modellhafte Steuerwirkung; Browser- und Server-Interpreter aus gemeinsamem Regelkatalog.
- Persönliche Abzüge und Kinderbetreuung je Kind mit Jahresgrenzen; tarifliche Einzelvergleiche priorisiert, kombinierter Effekt nur bei ausdrücklich bestätigter Nichtüberschneidung. Optional gespeicherter Vergleich wird bei geänderter Buchungs-/Dokumentgrundlage als nicht aktuell gekennzeichnet. Keine bestätigte Steuerfestsetzung.

- Rechtsquellen-Textprüfung mit Themen, Fundstellen und Originalzitaten; lokale Lesehilfe optional. Rechtsquellenarchiv mit Quellenlink, Textstand, Gültigkeit, Steuerbereichen und dokumentierter Regelübernahme samt Historie; HTML-Druckvorlage zum PDF-Speichern. Keine automatische Rechtsfreigabe.
- Steuerbescheide: bestätigte Werte je Veranlagungsjahr vergleichen, Abweichungen und Verfahrenshinweise anzeigen; keine automatisch berechneten Fristen.

## Bedienbarkeitsupdate - 2026-12-27

- Kompakte Modellverwaltung: aktive Modelle und Installationsstatus sichtbar, Alternativen aufklappbar, Whisper-Hardwareauswahl im zugehörigen Bereich. Offene Bereiche bleiben bei Download-Aktualisierung erhalten; Hell-/Dunkel- und Mobilansicht im Browser getestet (simulierte Modelldownloads).

## Dokumentationsaktualisierung – 2026-12-27

- README neu ausgerichtet: laufende Steueroptimierung, Dokumente, Rechtsquellen, lokale KI und Entwicklungsstand; Musterbestand separat als Testhilfe beschrieben. Keine Änderung des stabilen Programmstands.

## [0.2.10] - 2026-12-27 (Automatische Steuerprüfung und Rechtsquellenmonitor)

- Automatische lokale Regelprüfung beim Start und nach Speichervorgängen, zusätzlich alle 30 Minuten bei geöffneter App. Neue/geänderte/entfallene Prüfpunkte je Steuerjahr, sichtbare Cockpit-Hinweise und manuelle Kenntnisnahme; keine automatische Buchung oder endgültige Steuerentscheidung.
- Neuer Prüfhinweis bei archivierten Rechnungen ohne Buchungsverknüpfung und Steuerbescheiden; Veranlagungsjahr separat vom Ausstellungsdatum, unbekannte Jahreszuordnung bleibt offen.
- Optionaler automatischer Abruf ausschließlich öffentlicher, fester offizieller Quellen (BMF, BFH, Bundesgesetzblatt und ausgewählte Gesetzestexte); Standard deaktiviert, einstellbar 1–30 Tage, manuelle Prüfung und Statusanzeige. Lokaler Server muss laufen. Keine privaten Daten im Abruf.
- Öffentliche Quellenhinweise werden versioniert und manuell nach Rechtsstatus/Gültigkeit eingeordnet; keine stillschweigende Änderung der Steuerformeln. Live-Abruf gegen amtliche Server noch nicht verifiziert.
- Automatik-, Parser- und Fehlerpfadtests sowie isolierter Browser-Smoke-Test bestanden. Keine Echtdaten verwendet.

## [0.2.9] - 2026-12-27 (Musterbestand, Fahrzeuge und Steuerempfehlungen)

- Fiktive Objekt- und Fahrzeugkosten 2026/2027, zwei Fahrzeuge im Dezember 2025 angeschafft; 2027 ausdrücklich Planung. Keine echten Rechnungen übernommen.
- Cockpit: Zahlungseingänge, Ausgaben, Zahlungsüberschuss vor Steuern/AfA, Zahlungen als Anzahl, übergreifende Kosten separat.
- Fahrzeugstammdaten anlegen/bearbeiten und Buchungen inklusive Tank-, Versicherungs-, Kfz-Steuer- und Wartungskosten dem Fahrzeug zuordnen. Fahrzeugmodell mit linearer AfA, Nutzungsanteil und Vergleich der Privatnutzung; keine verbindliche Steuerentscheidung.
- Direkte Gesamtübersicht der Steuerempfehlungen mit Prüfwegen, offenen Angaben und Quellen; persönliche Sonderausgaben, Entnahmen und Arbeitgeberleistungen getrennt.
- Musterbestand nur bewusst in leeren Bestand laden oder unveränderten Demo-Bestand ergänzen. Initial-Reset mit Texteingabe, löscht lokale Browserdaten samt Archivdateien, nicht serverseitiges KI-Wissen oder Modelle.
- Leere XLSX-Stammdatenvorlage mit 10 Reitern. Vollständiger Import und sichere Mieterstammdaten erst in 0.4. Release-Abgrenzung in docs/NEXT-STEPS.md.
- Modell-/UI-Logiktests ausgeführt; produktive Browser-/Resetprüfung und Sicherheitshärtung offen.

## [0.2.8] - 2026-12-27 (Lieferanten-CSV)

- Lieferant bleibt optional bei manuellen und belegbasierten Buchungen; CSV-Import erhält Lieferantenfelder aus Exporten und anderen Dateien.

## [0.2.7] - 2026-12-27 (Rechnungserkennung und Lieferantenauswertung)

- Automatische Layout-Erkennung für HORNBACH und GLOBUS hitseller, inkl. Lieferant, Rechnungsdatum, Dokumentreferenzen, Brutto, Netto, Umsatzsteuer und ggf. Vorauszahlung/Restbetrag. Restbetrag ist nicht Rechnungsbetrag; vorhandene Feldwerte werden nicht überschrieben.
- PDF-Textschicht bevorzugt; OCR kann für einen Test explizit erzwungen werden. Dokumentdaten bleiben lokale, prüfpflichtige Vorschläge.
- Lieferant als separates Buchungsfeld und aufklappbare Ist-Ausgabenstatistik nach Lieferant unter Buchungen; Export ergänzt.
- PDF-Textauswertung anhand der zwei bereitgestellten Testrechnungen geprüft. Originale, Kundendaten und reale Referenznummern werden nicht ins Repository übernommen; Regressionstests verwenden fiktive Werte.

## [0.2.6] - 2026-12-27 (Sprachabfragen und Fehlerstatus)

- Ersetzt den im Test erkannten Satzanfang "Hier hoch" im lokalen Abfrageparser durch "Wie hoch"; erkennt Straße/Str. und exakte Adressen, statt unbekannte Adressen als Gesamtportfolio zu interpretieren.
- Alte Antwort wird beim Start einer neuen Anfrage entfernt. Bei Zeitüberschreitung oder fehlendem Objekt erscheint eine klare Meldung, bei Spracheingaben auch als Sprachausgabe.
- Meldet leere Transkripte und bittet um erneute Aufnahme.

## [0.2.5] - 2026-12-27 (Gruppierte Datenabfragen)

- Lokaler Rechenkern wertet Formulierungen wie "pro Haus", "einzelne Häuser", "je Wohnung" und "pro Objekt" als Gruppierung aus.
- Sortierbare Ergebnistabelle und passende Sprachausgabe je Objekt bzw. Wohnung; monatliche Durchschnittswerte und Objektfilter kombiniert.
- Direkte Datenabfragen zeigen keinen irreführenden Hinweis auf fehlende externe Quellen.

## [0.2.4] - 2026-12-27 (Sprachausgabe)

- Zielgerichtete lokale Datenantworten: Mieteinnahmen, Ausgaben und Zahlungssaldo getrennt; fachliche Hinweise nur wo relevant und nicht als Sprachausgabe.
- Volle Euro ohne Null-Cent, sonst Euro und Cent; 300 ms Pause zwischen Zeilen in Piper-Audios.
- Markierte technische Modell-Denktexte werden vor der Antwortanzeige entfernt.
- Monatsdurchschnitt wird explizit als Jahressumme geteilt durch 12 berechnet.

## [0.2.3] - 2026-12-27 (Whisper-Kompatibilität)

- PyAV auf die kompatible Versionsreihe vor Version 19 begrenzt; verhindert Audio-Dekodierfehler bei faster-whisper 1.2.1.

## [0.2.2] - 2026-12-27 (Startdiagnose)

- Serverstart protokolliert Python-Fehler lokal und bietet bei Portproblemen einen expliziten alternativen Port mit `-RememberPort` an. Portwechsel ändern den Browser-Speicherursprung.

## [0.2.1] - 2026-12-27 (Installationskorrektur)

- OCR-Sprachdateien aus versionierten Tesseract-NPM-Paketen, mit alternativem CDN und gzip-Prüfung. Bereits gültige Downloads werden wiederverwendet.

## [0.2.0] – 2026-12-27 (Entwicklungsstand)

### Hinzugefügt
- Lokales Python-Backend, Ollama Qwen3 4B/8B, SQLite-Wissensindex, Quellenabruf und kontextbasierte KI-Fragen.
- Sprachassistent mit faster-whisper und Piper, CPU/CUDA-Auswahl, Whisper small/medium/large-v3, Thorsten Medium/High; lokale Transkription und Vorlesen, bestätigte Navigation und direkte Datenabfragen.
- Modellmanager unter Einstellungen: explizite Modelldownloads, Verfügbarkeit, Auswahl, Statusanzeige. Kein Cloud-Fallback.
- Windows-Installations-/Startskripte mit virtueller Umgebung, Modellen und lokalen PDF-/OCR-Dateien.
- Mietdokumententwürfe für Mahnung, Mietanpassung und Zahlungsvereinbarung; bearbeitbar, downloadbar und ins zentrale Archiv speicherbar.
- CSV-Import mit Spaltenzuordnung, Vorschau, Dublettenprüfung und optionaler Neuanlage von Objekten/Wohnungen.
- Buchung aus Dokument nach Prüfung; Dokument-IDs in Buchungen/Export und direkte Verknüpfung zum Original.
- Hell-/Dunkel-/Systemmodus, zentraler Modellmanager, README, Handbuch, Tests, Git-Historienwerkzeug und CI.

### Geändert
- Neutrale Grau-Blau-Farbpalette, gemeinsame Design-Tokens für Tabellen, Karten, Texte und Dialoge.
- Kompakte, sortierbare Objektliste; Wohnungsübersicht im schließbaren Detaildialog.
- Dokumentenarchiv statt Belegarchiv, kompakte Suche, Typ-/Objekt-/Jahr-/Monatsfilter, Spaltensortierung.
- Direkte PDF-/Scan-Eingabe und Vorlagen-Anlernen aus dem Archiv; Rechnungsvorschläge und OCR je Seite.

### Qualität / bekannte Grenzen
- JavaScript-Modell- und DOM-Logiktests sowie Python-Backendtests mit gemocktem Ollama. Portbindung in isolierter Entwicklungsumgebung verhindert, daher vollständiger Browsertest, Installer, OCR, Audio, CUDA und Modelldownloads auf Zielrechner offen.
- Dokumente/Buchungen noch im Browser; nur Wissensbasis in SQLite. Keine verschlüsselte, revisionssichere Produktion, kein autonomer Versand und keine automatische Rechtsaktualisierung.

## [0.1.0] – 2026-12-27

- Initialer Immobilien- und Steuerprototyp mit 8 Häusern / 32 Wohnungen, 201.120 € jährlicher Musterkaltmiete, 2027 als Planung und ohne erfundene Kosten.
- Buchungen, CSV-Export, PDF/OCR, Dokumentvorlagen, automatische Prüfkataloge, Rechtsform- und Personalrechner, 2027-Rechtsänderungen und Modellannahmen.
- Initialer Git-Commit `4306523` auf `main`.

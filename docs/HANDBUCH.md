# ImmoSteuer – Benutzerhandbuch

## 1. Erste Schritte
1. Herunterladen, entpacken und `install.cmd` öffnen, wie in der [README](../README.md#-herunterladen-und-starten) beschrieben. Internet ist für die Einrichtung erforderlich.
2. Den Modell- und Bibliotheksdownload abwarten. Bei Fehlermeldung nicht ignorieren: nach Behebung `install.cmd` erneut starten.
3. Die Web-App öffnet auf `http://127.0.0.1:8765`. Danach genügt `start.cmd`. Startfenster offen lassen; beim Schließen endet die App. `stop.cmd` beendet sie ebenfalls. Ollama läuft ohne Fenster im Hintergrund weiter; das Sprachmodell gibt den Speicher nach 15 Minuten ohne Frage frei.
4. **Hell oder dunkel:** Mit dem Knopf Sonne/Mond unten links umschalten. Beim ersten Start richtet sich die App nach Windows.
5. Zum Üben gibt es die Demo mit acht Musterhäusern. Dort sind auch Kontoauszug, Mieteingänge und eine Nebenkostenabrechnung schon vorbereitet.
6. **Demo oder eigene Daten:** Beim ersten Start wählst du eine Kachel. Die Demo enthält Beispieldaten und braucht kein Passwort. Für eigene Daten legst du ein Passwort fest und bekommst danach einen Wiederherstellungsschlüssel. Mit dem Schalter links über dem Menü wechselst du später zwischen **Demo** und **Meine Daten**. Beide Bestände sind getrennt. Nach dem Wechsel in die Demo und zurück brauchst du kein Passwort.
7. **Nutzungsart:** Private Vermietung, gewerbliche Vermietung oder Gewerbe. **Angestellt** ist eine Beta zum Ausprobieren. Mehrere Kacheln sind möglich, ändern unter **Einstellungen → Mein Profil**. Seiten mit vorhandenen Daten bleiben immer sichtbar. Die Auswahl ist keine steuerliche Einordnung.
8. **Einrichtung:** Eine Liste zeigt, was die App wissen möchte: Vermieter, Haus, Kauf, Darlehen, Wohnung und Mieter, Fahrten, Einkommen, Sicherung. Das Einkommen ist freiwillig: Damit rechnet die App deine Ersparnis in Euro aus. Bei Gewerbe kommen Fahrzeug und geplante Anschaffungen dazu. Fehlt dir etwas, trag ein, was du hast, und klicke auf **Speichern** oder **Später**. Trifft ein Schritt nicht zu, gibt es dafür einen eigenen Knopf, zum Beispiel **Kein Darlehen**. Erledigte Schritte änderst du mit **Bearbeiten**. Bei vielen Wohnungen hilft **Aus Excel übernehmen** unter der Liste.
9. **Demo löschen:** **Einstellungen → Daten → Demo löschen**. Deine eigenen Daten bleiben unverändert.

### Excel-Import
Vorlage im Fenster **Aus Excel übernehmen** herunterladen, ausfüllen und dort wieder auswählen. Jeder Vermieter, jedes Haus und jede Wohnung bekommt eine eigene ID, etwa V-001, H-001, W-001; über diese IDs verweisen die Reiter aufeinander. Das ausgefüllte Beispiel zeigt es. Die App prüft die Datei und zeigt, was neu ist und was es schon gibt. Du kannst später weitere Dateien einlesen; vorhandene Einträge werden nicht geändert.

### Menü
**Start**, **Hinweise**, **Immobilien**, **Finanzen**, **Dokumente**, **Steuern** und **Einstellungen**. Die Unterseiten stehen als Reiter unter der Überschrift, z. B. Buchungen und Kontoauszüge unter **Finanzen**. Auf **Start** stehen die Zahlen des Jahres, ein Diagramm je Monat, die wichtigsten Hinweise und deine Steuerersparnis. Solange in der Einrichtung etwas offen ist, nennt eine Zeile oben den nächsten Schritt.

Die App arbeitet immer mit dem laufenden Jahr. Ein anderes Jahr wählst du unter **Finanzen → Auswertung** und **Steuern**, sobald es dafür Daten gibt.

### Suchen, filtern und sortieren
Alle längeren Listen funktionieren gleich. Über der Liste steht eine Zeile mit Suchfeld und Filtern, bei Buchungen Zeitraum, Art, Objekt und Kategorie. Ohne Filter siehst du alles. Der Filter Wohnung erscheint, sobald ein Objekt gewählt ist. Die Suche findet Text aus allen Spalten. Ein Klick auf eine Spaltenüberschrift sortiert, ein zweiter dreht die Reihenfolge um. Rechts steht, wie viele Einträge passen, bei Buchungen auch der Überschuss. Mit dem × neben einem Filter nimmst du ihn wieder weg.

## 2. Immobilien verwalten
Unter **Immobilien → Häuser** zeigt die Liste je Haus die Zahl der Wohnungen, Einnahmen, Ausgaben und den Überschuss. Häuser und Wohnungen über die jeweiligen Plus-Schaltflächen ergänzen. Hausübergreifende Kosten werden nicht automatisch auf Wohnungen verteilt.

**Haus, Wohnung oder Mieter ändern:** In der Liste beim Haus auf **Bearbeiten** klicken. Auf der Seite des Hauses stehen Baujahr, Kauf, Darlehen und Fahrten, darunter jede Wohnung mit Mieter und Miete. Jede Zeile hat einen Knopf **Bearbeiten**. Benennst du eine Wohnung um, bleiben Buchungen und Vertrag erhalten. Löschen geht nur, solange keine Buchungen, Belege oder Verträge dazugehören.

**Mieter** stehen unter **Immobilien → Mieter**. Mit **+ Mieter** legst du einen neuen an: Haus und Wohnung auswählen, Mietbeginn und Miete eintragen. Der Mietvertrag entsteht dabei von selbst. Gibt es für die Wohnung schon einen laufenden Vertrag, fragt die App, ob der neue Mieter dort mit aufgenommen werden soll. Bei einem Mieterwechsel zuerst im alten Vertrag das Mietende eintragen.

## 3. Dokumente
### Beleg einlesen
1. **Dokumente → Dokument hinzufügen** und eine Datei wählen. Die App liest sie selbst aus, eine Vorlage musst du nicht auswählen. Bei PDF-Dateien bis zu zehn Seiten, bei Scans und Fotos bis zu drei.
2. **Lieferant:** Neue Lieferanten erkennt die App meist am Briefkopf. Beim Speichern merkt sie sich, wo die Angaben stehen. Beim nächsten Beleg steht dort „wiedererkannt“, und die Felder sind ausgefüllt.
3. **Etwas stimmt nicht?** Feld anklicken und den Wert eintippen oder im Beleg einen Rahmen darum ziehen. Übernommen wird nur der Wert, nicht die Beschriftung. Die Korrektur gilt beim nächsten Beleg dieses Lieferanten. Hat sich die App etwas Falsches gemerkt, **Gemerktes vergessen** anklicken.
4. **Speichern und buchen** öffnet gleich die passende Buchung. Kategorie, Haus, Wohnung und Fahrzeug schlägt die App aus den letzten Buchungen dieses Lieferanten vor. Gebucht wird erst, wenn du speicherst. Das Rechnungsdatum ist nicht immer der Tag der Zahlung. **Nur speichern** legt den Beleg ohne Buchung ab.
5. Gibt es die Rechnungsnummer dieses Lieferanten schon, warnt die App vor dem doppelten Beleg.

Erkannte Werte sind Vorschläge und müssen geprüft werden. Früher gespeicherte Vorlagen gelten weiter, wenn ihr Name im Beleg steht.

**Elektronische Rechnungen:** Eine XRechnung wählst du als .xml-Datei aus, eine ZUGFeRD-Rechnung als PDF. Lieferant, Beträge und Positionen kommen dann direkt aus der Rechnung und müssen nicht erraten werden.

**Positionen für den Preisvergleich** aufklappen, um Artikel, Menge und Summe zu prüfen. Darunter steht, ob alles zusammen zum Beleg passt. Mit **Positionen stimmen** gelten sie als geprüft, bis dahin steht im Preisvergleich „gelesen, nicht geprüft“. Für die Buchung brauchst du die Positionen nicht.

### Gespeicherte Dokumente
- Rechnungen, Mietverträge, Bescheide und erzeugte Schreiben stehen in einer Liste. Dokument öffnen, um das Original und die Felder anzusehen.
- **Buchung erzeugen** öffnet dieselbe Buchung auch später aus der Liste. Mehrere Buchungen pro Original sind möglich; Doppelerfassung vermeiden. Buchungen zeigen den Link „Dokument öffnen“. Beim Löschen verknüpfter Dokumente erst die Verknüpfung in Buchungen lösen.

## 4. Finanzen
- **+ Buchung**: Für Zahlungen ohne Dokument oder manuelle Korrekturen; Objekt/Wohnung, Art, Datum, Betrag und optional vorhandenes Dokument angeben.
- **Ändern und löschen**: **Bearbeiten** in der Zeile der Buchung, dort auch **Löschen** und **Beleg lösen**. Vor dem Löschen fragt die App nach. Änderst du Datum, Art oder Betrag, löst die App die Zuordnung zur Kontobewegung.
- **Kategorien**: Feste Auswahl für Einnahmen und Ausgaben. Beim Import werden eindeutige Bezeichnungen vereinheitlicht (z. B. „Instandhaltung“ zu „Reparatur“), andere bleiben stehen. Über **Kategorien zuordnen** lassen sich freie Kategorien gesammelt einer festen zuweisen. „Miete“ muss selbst als Kalt- oder Warmmiete zugeordnet werden.
- **Als CSV speichern**: Export der gefilterten Zahlungen mit Dokument-ID und Dateiname. Enthält keine Originaldateien.
- **Aufteilen**: War Material für mehrere Häuser, in der Buchung **Auf Häuser aufteilen** wählen. Jedes Haus bekommt seinen Teil, der Beleg gehört zu allen.
- **Auswertung**: Überschuss je Haus, Kostenarten und Lieferanten eines Jahres.
- **Geplante Buchungen** sind keine Zahlungen. Du siehst sie mit dem Filter **Art → Geplante**.
- **CSV einlesen**: UTF-8-Kopfzeile, semikolon-, komma- oder tabgetrennt, Anführungszeichen werden unterstützt. Spalten zuordnen, Vorschau prüfen. Datum und Betrag erforderlich; vorhandene Beträge ohne Art werden anhand des Vorzeichens eingestuft, positive als Einnahmen. Zum Anlegen unbekannter Häuser/Wohnungen das Kontrollkästchen bestätigen. Fehlerzeilen blockieren Import. Bereits vorhandene Buchungen werden als Dubletten übersprungen. Wiederholt sich eine Zahlung innerhalb der Datei, nennt die Vorschau die Zeilen; mit **Gleiche Zeilen innerhalb der Datei als eigene Zahlungen übernehmen** werden echte Doppelzahlungen gebucht. „1.234“ gilt als 1.234 €, nicht eindeutige Beträge wie „1,234“ und Einnahmen mit negativem Betrag werden als Fehler gemeldet. Abweichend gebuchte tatsächliche Duplikate müssen weiterhin geprüft werden.

Beispiel für CSV:

```csv
Datum;Objekt;Einheit;Art;Kategorie;Beschreibung;Betrag
01.01.2026;Musterhaus;WE 01;Einnahme;Kaltmiete;Miete Januar;500,00
05.01.2026;Musterhaus;;Ausgabe;Instandhaltung;Material;49,95
```


### Lieferanten und Preise
Unter **Finanzen → Lieferanten** steht, was du für denselben Artikel bezahlt hast: der letzte Preis, die Änderung zum Kauf davor und der günstigste Kauf. **Verlauf** zeigt alle Käufe mit dem Beleg dahinter.

- Beim selben Lieferanten erkennt die App einen Artikel an der Artikelnummer, sonst an der Bezeichnung.
- Heißt er bei einem anderen Lieferanten anders, fragt sie **Ist das derselbe Artikel?** Du kannst Artikel auch im Verlauf selbst zusammenlegen und wieder trennen.
- Verglichen wird nur in derselben Einheit, immer mit Umsatzsteuer. Versandkosten und Mengenrabatte sind nicht herausgerechnet.
- Alle Preise stammen aus deinen eigenen Belegen. Im Internet sucht die App nicht.

Darunter stehen alle Lieferanten mit Ausgaben und Belegen. **Buchungen** zeigt, was du dort bezahlt hast.

## 5. Schreiben
Unter **Immobilien → Schreiben** wählst du aus, was du brauchst. Die App füllt Anschrift, Anrede und Beträge aus deinen Daten aus. Danach liest du den Brief, änderst bei Bedarf etwas und klickst auf **Drucken oder als PDF speichern**. Verschickt wird nichts. Gespeicherte Schreiben stehen darunter und unter **Dokumente**.

- **Zahlungserinnerung:** Nennt jeden Monat, für den Miete fehlt. Noch schneller geht es unter **Finanzen → Mieteingänge** mit **Erinnern**.
- **Mieterhöhung:** Bis zur ortsüblichen Vergleichsmiete (§ 558 BGB). Die App prüft die Wartezeit nach dem Einzug oder der letzten Erhöhung, die Obergrenze von 15 oder 20 % in drei Jahren und den frühesten Beginn. Dafür zählt, wann der Brief beim Mieter ankommt. Kennt die App nur die heutige Miete, fragt sie nach der Miete vor drei Jahren und der letzten Erhöhung. Die ortsübliche Miete und die Begründung gibst du an. Für Staffel- und Indexmiete ist das Schreiben nicht gedacht. Stimmt der Mieter zu, trägst du die neue Miete im Mietvertrag mit **Neue Miete gilt ab** ein.
- **Ratenzahlung:** Aus Betrag, Anzahl und erstem Termin entsteht der Zahlungsplan.
- **Eigenes Schreiben:** Anschrift, Betreff und Anrede stehen schon da.

Die App ersetzt keine Rechtsberatung. Lass wichtige Schreiben im Zweifel prüfen, zum Beispiel beim Eigentümerverein.

### Nebenkostenabrechnung
Unter **Immobilien → Nebenkosten** wählst du Haus und Jahr. Abgerechnet wird immer ein Kalenderjahr.

1. **Kosten:** **Aus Buchungen übernehmen** schlägt je Buchung eine Kostenart vor, zum Beispiel Grundsteuer, Wasser oder Versicherung. Fehlendes ergänzt du mit **+ Kosten**. Unter **Bearbeiten** wählst du, wonach verteilt wird: Wohnfläche, Personen, Wohnungen, Verbrauch oder feste Beträge je Mieter. Reparaturen und Verwaltung gehören nicht in die Abrechnung.
2. **Wohnungen und Mieter:** Wohnfläche und, wenn nötig, Personen eintragen. Vorauszahlungen nimmt die App aus deinen Buchungen, du kannst sie überschreiben. Steht eine Wohnung leer und verteilst du nach Personen, fragt die App, mit wie vielen Personen sie zählen soll.
3. **Abrechnungen:** Je Mieter steht da, ob eine Nachzahlung oder ein Guthaben herauskommt. **Abrechnung ansehen** öffnet den fertigen Brief mit Rechenweg.

Heizung und Warmwasser übernimmst du aus der Abrechnung deines Messdienstes, die App verteilt sie nicht selbst. Die Abrechnung muss spätestens zwölf Monate nach Ende des Jahres beim Mieter sein. Welche Kosten du verteilen darfst und wonach, steht im Mietvertrag.

## 6. Hinweise
Unter **Hinweise** (Glocke) vergleicht die App deine Daten mit Steuerregeln und neuen Meldungen. Die Zahl im Menü zeigt, wie viele Hinweise offen sind.

| Gruppe | Bedeutung |
|---|---|
| Bitte beachten | Hier drohen Kosten, zum Beispiel an der Reparaturgrenze der ersten drei Jahre |
| Du kannst sparen | Aus geprüften Steuerregeln, zum Beispiel Zinsen auf dem Konto, die noch nicht gebucht sind |
| Könnte dich betreffen | Eine neue Meldung passt zu deinen Daten. Du prüfst, ob sie für dich gilt. Deshalb steht dort kein Betrag. |
| Noch zu erledigen | Offene Kontobewegungen, Rechnungen ohne Buchung, fehlende Angaben |

Unter jedem Hinweis steht, worüber die App ihn gefunden hat. **Später** blendet ihn für eine Woche aus. Meldungen kannst du dir für die Steuerberatung merken. Der Vergleich läuft nur auf deinem Rechner und nutzt feste Merkmale wie Bundesland, Kaufdatum und Kostenart. Neue Steuerregeln kommen mit einer neuen Version der App.

## 7. Steuern
### Steuern sparen
Oben steht, was du im gewählten Jahr abziehst und wie viel Steuer du dadurch etwa sparst. Darunter steht, woraus sich das zusammensetzt. **Rechenweg** zeigt die einzelnen Beträge, **Diese Buchungen ansehen** öffnet genau die Buchungen dahinter.

| Abzug | So rechnet die App |
|---|---|
| Gebäude abschreiben | Kaufpreis und Nebenkosten ohne Grundstück, davon jedes Jahr 2,5 % (Baujahr bis 1924), 2 % (1925 bis 2022) oder 3 % (ab 2023). Im Kaufjahr zählt der Betrag ab dem Kaufmonat. Gilt für Wohngebäude. |
| Zinsen für das Darlehen | Eingetragene Zinsen des Jahres, sonst Buchungen der Kategorie Schuldzinsen |
| Laufende Kosten | Buchungen wie Grundsteuer, Versicherung, Reparatur, Betriebskosten und Verwaltung |
| Fahrten zum Haus | Fahrten × einfache Entfernung × 2 × 0,30 €. Wer fast täglich dort ist, darf nur weniger ansetzen. |

Die Ersparnis in Euro erscheint, wenn du dein zu versteuerndes Einkommen eingetragen hast. Die App rechnet mit dem Steuertarif des Jahres, ohne Kirchensteuer und Solidaritätszuschlag. Alle Beträge sind Schätzungen und ersetzen keine Steuerberatung. Hast du ein Haus geerbt oder geschenkt bekommen, gelten andere Regeln, die App berechnet dafür keine Abschreibung.

### Mehrere Vermieter
Vermieter stehen unter **Einstellungen → Mein Profil**. Jeder hat eigene Häuser, ein eigenes Einkommen und eine eigene Steuerrechnung. Gibt es mehr als einen, wählst du auf den Steuerseiten oben, wessen Zahlen du sehen willst.

**Ein Haus gehört mehreren:** Öffne das Haus unter **Immobilien → Häuser** und wähle bei **Eigentümer → Ändern** die Anteile in Prozent. Sie stehen im Grundbuch. Auf den Steuerseiten zählt danach für jeden nur sein Anteil, auch bei Fahrten und Abschreibung. Nutzt ein Miteigentümer die App nicht, trag nur deinen Anteil ein. Einnahmen und Ausgaben unter Finanzen gelten weiter für das ganze Haus.

### Anlage V
Die Seite zeigt für ein Haus und ein Jahr alle Werte in der Reihenfolge des Steuerformulars. Gezählt werden nur echte Buchungen, keine Planung.

1. Oben Haus und Jahr wählen.
2. Fehlende Angaben zum Haus ergänzen, falls die Seite danach fragt.
3. Mit **Rechenweg** prüfen, woraus ein Betrag besteht. **Diese Buchungen ansehen** öffnet die Buchungen dahinter.
4. In [Mein ELSTER](https://www.elster.de) die Anlage V öffnen. Ein Klick auf einen Betrag kopiert ihn, eingefügt wird mit Strg+V.

| Wert | Woher er kommt |
|---|---|
| Mieteinnahmen ohne Nebenkosten | Kaltmiete. Eine Warmmiete teilt die App nach dem Mietvertrag auf. |
| Vorauszahlungen, Nachzahlungen und Rückzahlungen | Gebuchte Nebenkosten der Mieter |
| Miete von Angehörigen | Verträge, die unter Spielraum als Miete an Angehörige markiert sind |
| Abschreibung, Schuldzinsen, Fahrten | Angaben auf der Seite des Hauses |
| Kosten zum Umlegen oder selbst getragen | Grundsteuer, Gebäudebetrieb, Heizung und Versicherung zählen als umgelegt, sobald Mieter Nebenkosten zahlen. Die Hausverwaltung trägst du immer selbst. |

Beträge sind auf volle Euro zu deinen Gunsten gerundet. **Bitte selbst prüfen** nennt, was oben nicht enthalten ist. Die Zeilennummern gelten für die Formulare 2024 und 2025. Für 2026 gibt es noch kein amtliches Formular, dort stehen die Nummern von 2025 als Anhalt. Bei Gewerbe oder einer Gesellschaft gehören die Mieten nicht in die Anlage V.

Gehört das Haus mehreren mit getrennten Steuererklärungen, gebt ihr zusammen eine Feststellungserklärung ab. Die App zeigt dafür die Beträge des ganzen Hauses und den Anteil je Person, aber keine Zeilennummern.

### Bescheide
Unter **Steuern → Bescheide** stehen deine Einkommensteuerbescheide. Einen neuen fügst du mit **+ Bescheid** als PDF oder Foto hinzu und wählst als Dokumenttyp „Steuerbescheid“.

1. **Prüfen** öffnen. Steuerjahr und Datum des Bescheids kontrollieren. Darunter steht der letzte Tag für einen Einspruch.
2. Unter **Im Bescheid** stehen die Werte, die die App im Text erkannt hat. Vergleiche sie mit dem Original.
3. Unter **Erwartet** steht, was du erklärt hast. Für die Vermietung schlägt die App den Wert aus der Anlage V vor. Was du nicht weißt, bleibt leer.
4. **Werte stimmen, jetzt prüfen** zeigt die Abweichungen mit einer Erklärung. **Passt, erledigt** beendet den Hinweis. **Einspruch vorbereiten** legt ein Schreiben an, das du ergänzt und selbst verschickst.

**So rechnet die App die Frist:** Ein Bescheid gilt am vierten Tag nach seinem Datum als angekommen, bei Bescheiden bis Ende 2024 am dritten Tag. Danach läuft ein Monat. Fällt das Ende auf ein Wochenende oder einen bundesweiten Feiertag, zählt der nächste Werktag. Feiertage einzelner Bundesländer rechnet die App nicht ein. Kam der Brief später an, trag den Tag ein und hebe den Umschlag auf.

Die Steuer rechnet die App für die Jahre nach, deren Tarif sie kennt. Eine Abweichung ist noch kein Fehler des Finanzamts, oft steht der Grund am Ende des Bescheids.

### Spielraum
Die Seite zeigt, was in diesem Jahr noch möglich ist: Kosten, die im letzten Jahr gebucht waren und jetzt fehlen, vergessene Fahrten, die Reparaturgrenze je Haus (15 % des Gebäudewerts in den ersten drei Jahren nach dem Kauf, ohne Umsatzsteuer), günstige Miete an Angehörige und Minijobs. Fahrzeuge und geplante Anschaffungen erscheinen nur bei Gewerbe. Ein Beleg zählt immer für das Haus, in dem du das Material verbraucht hast.

**Fahrten zum Haus:** Mit **Ausrechnen** trägst du Entfernung und Zahl der Fahrten ein. Gerechnet wird Fahrten × Entfernung × 2 × 0,30 €. Schreib dir zu jeder Fahrt Datum, Anlass und Kilometer auf.

**Wird oft vergessen** ist eine Prüfliste mit weiteren Kosten und je einer Quelle. **Habe ich** merkt sich den Punkt für dieses Jahr, mit **Buchen** trägst du den Betrag ein. Bereits gebuchte Kosten erkennt die App an Kategorie und Beschreibung. **Trifft nicht zu** gilt auch für die nächsten Jahre und lässt sich über **Geprüfte zeigen** zurücknehmen.

### Vergleiche
Hier rechnest du Fragen durch: Reparatur sofort oder verteilt abziehen, Hilfe einstellen oder beauftragen, geplante Anschaffung, privat oder gewerblich vermieten und persönliche Abzüge. Das Ergebnis ändert sich beim Tippen. Ein Wechsel der Rechtsform gehört vorher zur Steuerberatung.

### Fahrzeuge
Die Seite erscheint bei Gewerbe oder sobald ein Fahrzeug angelegt ist. Mit **+ Fahrzeug** trägst du Kauf, Listenpreis und die geschätzte betriebliche Nutzung ein. Kaufpreis, Tanken, Werkstatt, Steuer und Versicherung buchst du unter Finanzen und wählst dabei das Fahrzeug aus.

Je Fahrzeug siehst du, was du auf welchem Weg abziehen kannst:

| Weg | So rechnet die App |
| --- | --- |
| 1-%-Regel | Alle Kosten, minus 1 % vom Listenpreis je Monat für private Fahrten. Geht nur über 50 % betrieblicher Nutzung. |
| Fahrtenbuch | Alle Kosten, minus der private Anteil nach Kilometern. Ohne Fahrten rechnet die App mit deiner Schätzung. |
| Kilometerpauschale | 0,30 € je betrieblichem Kilometer, das Fahrzeug bleibt privat. Geht bis 50 % betrieblicher Nutzung. |

Den Weg von zu Hause zum Betrieb zieht die App immer nur mit der Entfernungspauschale ab. Bei Elektroautos und Hybriden mit Stecker zählt für den privaten Teil je nach Kaufdatum, Listenpreis und Reichweite nur ein Viertel oder die Hälfte. Umsatzsteuer ist nicht enthalten. 1-%-Regel oder Fahrtenbuch gilt immer für ein ganzes Jahr.

**Fahrtenbuch führen:** Auf **Fahrtenbuch** und dann **+ Fahrt** klicken. Bei betrieblichen Fahrten gehören Ziel und Grund mit dem Namen des Besuchten dazu, bei privaten reicht der Kilometerstand. Trag jede Fahrt spätestens nach sieben Tagen ein. Fehlen Kilometer zwischen zwei Fahrten, zeigt die App die Lücke. **Ändern** und **Streichen** löschen nichts, die alte Fassung bleibt erhalten und steht auch im Ausdruck. Ob das Finanzamt das Fahrtenbuch anerkennt, entscheidet es selbst.

### Gesetze & Urteile
Unter **Steuern → Gesetze & Urteile** zeigt die App neue Meldungen von Bundesfinanzministerium, Bundesfinanzhof und Bundesgesetzblatt, dazu Änderungen an wichtigen Gesetzestexten. Mit **Jetzt einschalten und prüfen** geht es los. **Für Vermieter** zeigt nur, was Vermieter betrifft, **Alle Meldungen** den Rest. Passt eine Meldung zu deinen Daten, steht dort **Könnte dich betreffen**. **Lesen** öffnet eine Meldung mit Link zum Original; **In einfachen Worten erklären** fasst sie auf deinem Rechner zusammen. **Beobachtete Gesetzestexte → Ansehen** zeigt je Quelle, wann sie zuletzt gelesen wurde oder warum es nicht ging. Bei einer Entscheidung des Bundesfinanzhofs lädt **Text vom Bundesfinanzhof laden** den Wortlaut. Eine Meldung ändert nie von selbst, wie die App rechnet.

## 8. Assistent, Sprache und KI-Modelle
### KI-Modelle

Unter **Einstellungen → Assistent & Sprache** steht unter **KI-Modelle**, welches Modell für Fragen, Spracherkennung, Vorlesen und die Dokumentsuche benutzt wird. **Ändern** zeigt die Auswahl mit Downloadgröße und einer Empfehlung für deinen Rechner. **Laden und benutzen** lädt ein Modell herunter und stellt es danach von selbst ein. Du kannst währenddessen weiterarbeiten, nur das Startfenster muss offen bleiben. Ein gründlicheres Modell antwortet besser, braucht aber mehr Speicher und Zeit.

Für eine NVIDIA-Grafikkarte lässt sich die Spracherkennung unter **Erweitert** umstellen. Klappt danach etwas nicht, dort wieder CPU wählen.

### Fragen, Diktat und Vorlesen
Links unten im Menü **Assistent** öffnen und eine Frage bzw. Aufgabe eingeben. Das Seitenfenster bleibt beim Seitenwechsel offen, schlägt passende Fragen vor und kennt die geöffnete Seite, z. B. den Beleg beim Anlernen oder offene Kontobewegungen. Auf schmalen Bildschirmen schließt es beim Seitenwechsel. Der Assistent schlägt nur vor und ändert keine Daten. Die Antwort erscheint direkt unter der Eingabe. Über **Kontext und Dokumente** können Rechnerdaten und ausgewählte Dokumenttexte einbezogen werden. Keine ganzen PDF-Binärdateien; keine Internet-Recherche. Lokale Wissensnotizen und Modellwahl findest du unter **Einstellungen**.

- **Aufnehmen**: Browser-Mikrofonberechtigung einmalig bestätigen. Aufnahme manuell beenden oder automatisch maximal 60 Sekunden. Whisper transkribiert lokal. Transkript kontrollieren, anschließend absenden.
- **Antwort vorlesen**: Piper wandelt den Antworttext lokal in WAV um (max. 3.500 Zeichen). Bei blockiertem Autoplay den Audio-Player starten. **Überblick** liest die Zahlen des Jahres und den wichtigsten Hinweis vor.
- **Senden**: Nach Diktat oder Texteingabe z. B. "Öffne Buchungen" oder "Öffne Dokumente". Nur bestätigte Navigation zu vorgesehenen Menüpunkten, keine Änderung/Versand/Löschung. Schnellzugriff, Spracheingabe und automatisches Vorlesen werden separat in den Einstellungen aktiviert.
- Direkte Datenabfragen ohne Modell: „Wie hoch waren meine Ausgaben dieses Jahr?“, „Zeige Einnahmen für Lindenstraße 8“, „Wie hoch waren die Ausgaben für Reparaturen?“ oder „Finde Rechnungen für Heizung“. Die Antwort kommt sofort aus deinen Daten. LLM-Fragen wie „Welche Angaben fehlen für die Fahrzeugoptimierung?“ nutzen Rechenkern und Quellen.

## 9. Datenspeicherung und Datenschutz
Objekte, Buchungen, Einstellungen und Originaldateien liegen verschlüsselt in `data/vault.sqlite3` im Projektordner. Das Passwort bleibt im Browser. Ohne Passwort und ohne Wiederherstellungsschlüssel lassen sich die Daten nicht öffnen.

- **Übernahme aus dem Browser:** Lag der Tresor bisher im Browser, einfach mit dem bisherigen Passwort entsperren. Die App übernimmt Daten und Belege. Danach alles prüfen, eine Sicherung erstellen und erst dann unter **Einstellungen → Daten** die alte Kopie löschen.
- **Automatische Sicherung:** Unter **Einstellungen → Sicherung** oder über die Aufgabe auf **Start** auf **Ordner wählen …** klicken. Es öffnet sich das Auswahlfenster von Windows, einen neuen Ordner legst du dort oben links mit **Neuer Ordner** an. Danach erstellt die App sofort die erste Sicherung. Änderungen in den Einstellungen gelten immer sofort.
- **Passwort:** Nach dem Neuladen der Seite bleibt der Tresor offen. Das Passwort ist wieder nötig, wenn du den Tresor sperrst, den Browser-Tab schließt oder `start.cmd` neu startest. Am gemeinsam genutzten Rechner **Einstellungen → Daten → Jetzt sperren** verwenden.
- **Passwort ändern:** Unter **Einstellungen → Sicherung**. Danach zeigt die App einen neuen Wiederherstellungsschlüssel, der alte gilt nicht mehr. Ältere Sicherungen öffnest du weiter mit dem Passwort oder Schlüssel, der damals galt.
- **Wiederherstellungsschlüssel:** 25 Zeichen zum Ausdrucken oder Speichern. Die App zeigt ihn nur einmal. Bewahre ihn getrennt vom Rechner auf, denn wer Schlüssel und Daten hat, kann alles lesen.
- **Passwort vergessen?** Den Link auf der Anmeldeseite anklicken, Schlüssel eingeben und ein neues Passwort festlegen.
- **Projektordner:** Jeder Projektordner hat einen eigenen Tresor. Vor dem Löschen des Ordners eine Sicherung erstellen oder den Ordner `data/` mitnehmen. So geht der [Wechsel auf eine neue Version](../README.md#-auf-eine-neue-version-wechseln).
- **Mehrere Fenster:** Meldet die App eine Änderung in einem anderen Fenster, die Seite neu laden und die letzte Eingabe wiederholen.

Lokale Wissensnotizen werden separat und unverschlüsselt in `data/knowledge.sqlite3` gespeichert. `data/`, `.venv/`, `dist/vendor/` und Modelle gehören nicht in Git. Für eine vollständige Sicherung immer **Einstellungen → Sicherung** verwenden, ein CSV-Export enthält nur Buchungen. In die Wissensnotizen bitte nichts Persönliches eintragen.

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
| Neue Version startet nicht | Die bisherige kommt von selbst zurück. Bleibt das Fenster stehen, `start.cmd` erneut öffnen. Sicherungen liegen in `data\sicherung-vor-update`. |
| Datentresor nicht erreichbar | `start.cmd` beenden und neu starten, besonders nach einer Aktualisierung. |

## Kontoauszüge

1. Im Online-Banking die Umsätze als CSV-Datei herunterladen. Die Datei nicht mit Excel öffnen und speichern, sonst ändern sich Datum und Beträge.
2. In der App **Finanzen → Kontoauszüge → + Kontoauszug** öffnen.
3. Einen Namen für das Konto eintragen, zum Beispiel "Mietkonto". Beim nächsten Mal schlägt die App ihn vor. Bitte immer denselben Namen verwenden, sonst erkennt die App doppelte Bewegungen nicht.
4. Datei auswählen und **Prüfen** drücken.

Die App erkennt das Format selbst. Geprüft mit Beispielauszügen von Sparkasse, Volksbank, Sparda-Bank West, GLS, DKB, ING, Commerzbank, Postbank, TARGOBANK, Vivid und Finom. Nach veröffentlichten Beschreibungen eingebaut sind comdirect, N26, Deutsche Bank, BW-Bank, HypoVereinsbank, Santander, apoBank, VW Bank, 1822direkt, C24, Revolut, Consorsbank und Trade Republic. Andere Banken gehen, wenn die Datei Spalten für Datum, Verwendungszweck und Betrag hat. Außerdem liest die App einfache XML-Dateien (camt.053) mit einem Kontoauszug und ohne Sammelbuchungen.

Vorgemerkte Umsätze und Kontostände lässt die App weg. Zeilen, die nicht eindeutig sind, übernimmt sie nicht und nennt Zeile und Grund. Das gilt auch für andere Währungen als Euro und für Zeilen mit Betrag 0.

Vorschau prüfen; Bankreferenz-Dubletten sind gesperrt, mögliche Dubletten einzeln prüfen. Importierte Bewegungen werden als separate Daten im Tresor gespeichert, nicht als Buchungen. Mieten übernimmst du unter **Mieteingänge**. Für alles andere über **Zuordnen** eine bereits erfasste Ist-Buchung mit gleicher Richtung, gleichem Betrag und Datum innerhalb von sieben Tagen bestätigen; Muster- und Planbuchungen sind ausgeschlossen. Zuordnung ist lösbar. Die Originaldatei bitte selbst aufbewahren.

## Mieteingänge

Unter **Finanzen → Mieteingänge** vergleicht die App deine Mietverträge mit den Kontoauszügen.

1. Einen Kontoauszug einlesen und dabei den Zeitraum eintragen, den du bei der Bank ausgewählt hast.
2. Oben stehen die erkannten Mieten. **Alle sicheren übernehmen** bucht jede Zahlung, bei der Name und Betrag genau passen. Die übrigen einzeln ansehen und **Übernehmen** oder **Passt nicht** wählen.
3. Darunter steht je Mieter und Monat, ob die Miete da ist.

„Fehlt“ steht nur bei Monaten, die der Kontoauszug vom ersten bis zum letzten Tag abdeckt. Sonst steht dort „Kontoauszug fehlt“. Eine Zahlung, die die App nicht erkennt, ordnest du unter **Kontoauszüge → Zuordnen → Als Miete buchen** selbst zu. Bei einem Ein- oder Auszug mitten im Monat rechnet die App die Miete nicht anteilig aus, dort steht „Prüfen“.

Ändert sich die Miete, trage im Mietvertrag den neuen Betrag und bei **Neue Miete gilt ab** das Datum ein.

## Rechtsquellen speichern

Unter **Dokumente → Gesetz oder Urteil ablegen** einen öffentlichen Originaltext oder Auszug mit HTTPS-Quellenlink eingeben. Thema, Fundstelle, Rechtsstatus, Gültigkeit und Prüfjahr kontrollieren. Die separate Regelübernahme erfordert bei dokumentiertem Status eine tatsächliche Regelversion und ein Datum; Änderungen werden protokolliert. Unter Dokumente nach Typ Rechtsquelle und per Textsuche nach Themen, Quelle oder Aktenzeichen suchen. Öffnen zeigt den gespeicherten Text; die HTML-Druckvorlage kann im Browser als PDF gespeichert werden. Ein amtlich beglaubigtes PDF ist das nicht.

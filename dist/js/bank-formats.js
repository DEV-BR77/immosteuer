'use strict';

// Einzige öffentliche Funktion. Alle Abhängigkeiten sind Browser-Standardfunktionen.
function readBankFile(bytes) {
    const rows = [];
    const errors = [];
    const unknown = message => ({format: 'Unbekannt', rows: [], errors: [message]});
    if (!(bytes instanceof Uint8Array)) return unknown('Bitte eine Datei als Uint8Array übergeben.');
    if (bytes.length > 8 * 1024 * 1024) return unknown('Die Datei überschreitet 8 MB.');
    let text;
    try {
        text = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
    } catch {
        if (bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191) {
            return unknown('Die Datei mit UTF-8-Kennung enthält ungültige Zeichen.');
        }
        text = new TextDecoder('windows-1252').decode(bytes);
    }
    text = text.replace(/\r\n?/g, '\n');
    let lines = text.endsWith('\n') ? 0 : 1;
    for (let i = 0; i < text.length; i++) {
        if (text[i] === '\n' && ++lines > 10000) return unknown('Die Datei enthält mehr als 10.000 Zeilen.');
    }

    // Physische Startzeile auch bei mehrzeiligen Verwendungszwecken beibehalten.
    function* records(separator) {
        let line = 1;
        let start = 1;
        let fields = [];
        let offset = 0;
        let quoted = false;
        let closed = false;
        let invalid = false;
        for (let i = 0; i <= text.length; i++) {
            const ch = text[i];
            if (quoted && ch !== undefined) {
                if (ch === '\n') line++;
                if (ch === '"') {
                    if (text[i + 1] === '"') i++;
                    else {
                        quoted = false;
                        closed = true;
                    }
                }
                continue;
            }
            if (ch === separator || ch === '\n' || ch === undefined) {
                const field = text.slice(offset, i).trim();
                fields.push(closed ? field.slice(1, -1).replace(/""/g, '"') : field);
                closed = false;
                offset = i + 1;
                if (ch === separator) continue;
                if (fields.some(Boolean) || quoted || invalid) {
                    yield {fields, start, invalid: invalid || quoted};
                }
                fields = [];
                invalid = false;
                start = ++line;
            } else if (ch === '"' && !invalid && !closed && !text.slice(offset, i).trim()) {
                quoted = true;
            } else if (ch === '"' || (closed && !/\s/.test(ch))) {
                invalid = true;
            }
        }
    }

    function key(header) {
        return header.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe')
            .replace(/ü/g, 'ue').replace(/\s+/g, '');
    }

    // Die Signaturen verwenden nur dokumentierte Spalten. Gleiche Layouts
    // identifizieren ein Exportformat, nicht zwingend das kontoführende Institut.
    function identify(has) {
        // https://github.com/Ralphovi/ofxstatement-consorsbank/blob/master/src/ofxstatement_consorsbank/plugin.py
        if (has('Buchung', 'Valuta', 'Sender / Empfänger', 'Verwendungszweck', 'Betrag', 'Währung')) return 'Consorsbank';
        // https://planfolio.io/blog/trade-republic-export-transactions-csv
        // https://github.com/portfolio-performance/portfolio/tree/master/name.abuchen.portfolio.tests/src/name/abuchen/portfolio/datatransfer/traderepublic
        if (has('datetime', 'date', 'category', 'type', 'amount', 'currency', 'transaction_id',
            'payment_reference', 'counterparty_name', 'fee', 'tax')) return 'Trade Republic';
        // Unvollständige Depotexporte dürfen nicht als allgemeine Bank-CSV durchlaufen.
        if (has('datetime', 'category', 'type', 'amount')) return '';
        // https://smartkontoauszug.de/blog/sparkasse-csv-export
        if (has('Buchungstag', 'Begünstigter/Zahlungspflichtiger', 'Betrag', 'Verwendungszweck')) return 'Sparkasse';
        // https://smartkontoauszug.de/blog/dkb-csv-export
        if (has('Buchungsdatum', 'Zahlungspflichtige*r', 'Zahlungsempfänger*in', 'Betrag (€)', 'Verwendungszweck')) return 'DKB';
        // https://smartkontoauszug.de/blog/ing-csv-export
        if (has('Buchung', 'Auftraggeber/Empfänger', 'Verwendungszweck', 'Betrag')) return 'ING';
        // https://smartkontoauszug.de/blog/n26-csv-export
        if (has('Booking Date', 'Payment Reference', 'Amount (EUR)') && (has('Partner Name') || has('Payee'))) return 'N26';
        // https://www.taxpool.net/HTML/hilfsdialogzumimportierenvo.htm
        if (has('Buchungstag', 'Umsatzart', 'Buchungstext', 'Betrag', 'Währung')) return 'Commerzbank';
        // https://community.comdirect.de/t5/website-apps/ums%C3%A4tze-exportieren-im-csv-format/td-p/3134/highlight/true
        if (has('Buchungstag', 'Buchungstext', 'Umsatz in EUR')) return 'comdirect';
        // https://hilfe.c24.de/hc/de/articles/8082169487250-Wie-kann-ich-meine-Transaktionen-exportieren
        if (has('Buchungsdatum', 'Transaktionstyp', 'Zahlungsempfänger', 'Verwendungszweck', 'Betrag')) return 'C24';
        // https://github.com/lastunicorn/revolut-toolkit#readme
        if (has('Completed Date', 'Description', 'Amount', 'Fee', 'Currency', 'State')) return 'Revolut';
        // https://gist.github.com/floli/6df567d6f08993ddebe07662842c1d47
        // In dieser Variante enthält Soll/Haben den signierten Eurobetrag.
        if (has('Buchungstag', 'Soll/Haben', 'Empfänger/Auftraggeber Name', 'Vwz.1') && !has('Betrag')) return '1822direkt';

        // Volksbank/Raiffeisenbank, Sparda-West, GLS, Postbank, Vivid und Finom:
        // https://github.com/nicolettas-muggelbude/RechnungsFee/blob/main/vorlagen/bank-csv/README.md
        if (has('Buchungstag', 'Name Zahlungsbeteiligter', 'Verwendungszweck', 'Betrag')) return 'Volksbank / Sparda-West / GLS';
        if (has('Buchungstag', 'Begünstigter / Auftraggeber', 'Verwendungszweck', 'Soll', 'Haben')) return 'Postbank';
        if (has('Completed date', 'Counterparty name', 'Reference', 'Payment amount', 'Payment currency')) return 'Vivid';
        if (has('Buchungsdatum', 'Zahlungsbetrag', 'Zahlungswährung', 'Verwendungszweck')) return 'Finom';

        // Weitere deutsche Exportvarianten nach der Spaltenübersicht von OneTwoApps:
        // https://c-drapatz.jimdoweb.com/deutsch/mein-haushaltsbuch/csv-dateien/
        if (has('Buchungstag', 'Wert', 'Verwendungszweck', 'Soll', 'Haben')) return 'Deutsche Bank';
        if (has('Buchungsdatum', 'Vorgang/Verwendungszweck', 'Betrag in EUR', 'Soll/Haben')) return 'BW-Bank';
        if (has('Buchungsdatum', 'Empfaenger 1', 'Verwendungszweck', 'Betrag')) return 'HypoVereinsbank';
        if (has('Buchungsdatum', 'Verwendungszweck 1', 'Betrag (EUR)')) return 'Santander';
        if (has('Datum', 'Absender/Empfänger', 'Verwendungszweck-1', 'Betrag (€)')) return 'apoBank';
        if (has('Buchungsdatum', 'Umsatzinformation', 'Soll (EUR)', 'Haben (EUR)')) return 'VW Bank';
        if (has('Buchungstag', 'Buchungsdetails', 'Auftraggeber', 'Empfänger', 'Betrag (€)')) return 'Postbank';
        if (has('Buchungstag', 'Auftraggeber/Begünstigter', 'Verwendungszweck', 'Betrag (EUR)')) return 'DKB';
        if (has('Buchungstag', 'VWZ1', 'Auftraggeber/Empfänger', 'Betrag')) return 'Volksbank';

        // ImmoSteuer: dist/js/bank.js, docs/HANDBUCH.md und die vereinbarten Soll/Haben-Varianten.
        if (['Buchungstag', 'Buchungsdatum', 'Datum', 'Booking Date', 'Date'].some(name => has(name)) &&
            ['Verwendungszweck', 'Buchungstext', 'Beschreibung', 'Description', 'Remittance Information'].some(name => has(name)) &&
            (['Betrag', 'Betrag EUR', 'Betrag (EUR)', 'Betrag (€)', 'Umsatz', 'Amount'].some(name => has(name)) ||
                has('Soll', 'Haben') || has('Soll (EUR)', 'Haben (EUR)'))) return 'CSV';
        return '';
    }

    function findTable() {
        for (const separator of [';', ',', '\t']) {
            const iterator = records(separator);
            // Ein vorzeitiges Ende von for ... of würde den Generator schließen.
            for (let record = iterator.next().value; record; record = iterator.next().value) {
                if (record.invalid || record.fields.length < 3) continue;
                const headers = record.fields.map(key);
                const names = new Set(headers);
                const format = identify((...fields) => fields.every(field => names.has(key(field))));
                if (format) return {format, headers, iterator, line: record.start};
            }
        }
    }

    // https://github.com/nicolettas-muggelbude/RechnungsFee/tree/main/vorlagen/bank-csv
    // targobank-duesseldorf.csv und -variation.csv zeigen sieben Felder.
    // https://github.com/Notausstieg0309/MoneyWatch/blob/master/src/moneywatch/import_plugins/targobank.py
    // Auch sechs Felder mit signiertem Betrag. Das eigene Konto dient nur als Strukturmerkmal.
    function readTargo() {
        let width;
        for (const {fields, start, invalid} of records(';')) {
            const [day, label, amount] = fields;
            const account = fields[fields.length - 1];
            const structure = [6, 7, 8].includes(fields.length) &&
                /^(?:DE\d{20}|'DE\d{20}')$/.test(account) &&
                fields.slice(fields.length === 7 ? 4 : 3, -1).every(field => !field);
            if (!width) {
                if (!structure || !/^\d{2}\.\d{2}\.\d{4}$/.test(day)) return;
                width = fields.length;
            }
            try {
                if (invalid || !structure || width !== fields.length) throw Error('Abweichender TARGOBANK-Zeilenaufbau.');
                if (/^(?:RESERV|VORGEMERKT|SALDO\b|KONTOSTAND\b)/i.test(label)) continue;
                const credit = width === 7 ? fields[3] : '';
                if (amount && credit) throw Error('Soll und Haben sind gleichzeitig belegt.');
                const cents = money(amount || credit);
                if (width === 7 && (credit ? cents < 0 : cents > 0)) throw Error('Betragsvorzeichen passt nicht zu Soll oder Haben.');
                if (!cents) throw Error('Der Buchungsbetrag darf nicht null sein.');
                rows.push({date: bookingDate(day), cents, label, party: '', reference: ''});
            } catch (error) {
                errors.push('Zeile ' + start + ': ' + error.message);
            }
        }
        if (width) return {format: 'TARGOBANK', rows, errors};
    }

    const table = findTable();
    if (!table) return readTargo() || unknown('Keine passende Überschriftenzeile gefunden. Bitte CSV-Format und Anführungszeichen prüfen.');
    const {format, headers, iterator} = table;
    function positions(...names) {
        const keys = names.map(key);
        return headers.flatMap((name, i) => keys.includes(name) ? [i] : []);
    }
    function column(...names) {
        const indices = positions(...names);
        if (indices.length > 1) throw Error('Spalte „' + names[0] + '“ ist mehrdeutig.');
        return indices[0];
    }

    function bookingDate(value) {
        const match = /^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/.exec(value);
        if (match) {
            const [, day, month, year] = match;
            value = [year.length === 2 ? '20' + year : year, month.padStart(2, '0'), day.padStart(2, '0')].join('-');
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000') ||
            !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) {
            throw Error('Ungültiger Buchungstag. Bitte Tag, Monat und Jahr prüfen.');
        }
        return value;
    }

    function money(value) {
        value = value.replace(/(EUR|€)$/i, '').trim();
        if (!/^[+-]?(?:\d+(?:[.,]\d{1,2})?|\d{1,3}(?:\.\d{3})+,\d{1,2})$/.test(value)) {
            throw Error('Betrag fehlt oder ist nicht eindeutig. Beispiel: 1.234,56 oder -1234.56.');
        }
        const unsigned = value.replace(/^[+-]/, '');
        const normalized = unsigned.includes(',') ? unsigned.replace(/\./g, '').replace(',', '.') : unsigned;
        const [whole, fraction = ''] = normalized.split('.');
        const cents = Number(whole + fraction.padEnd(2, '0'));
        if (!Number.isSafeInteger(cents)) throw Error('Der Betrag ist zu groß.');
        return value.startsWith('-') ? -cents : cents;
    }

    try {
        const date = column('Buchungstag', 'Buchungsdatum', 'Buchung', 'Datum', 'Booking Date', 'Completed Date', 'Date');
        const amount = format === '1822direkt' ? column('Soll/Haben') :
            column('Betrag', 'Betrag (€)', 'Betrag (EUR)', 'Betrag EUR', 'Betrag in EUR', 'Umsatz in EUR', 'Umsatz',
            'Amount (EUR)', 'Amount', 'Payment amount', 'Zahlungsbetrag');
        const debit = column('Soll', 'Soll (EUR)');
        const credit = column('Haben', 'Haben (EUR)');
        const sign = format === '1822direkt' ? undefined : column('Soll/Haben', 'S/H', 'Soll/Haben-Kennzeichen');
        const currencies = positions('Währung', 'Currency', 'Payment currency', 'Zahlungswährung');
        if (currencies.length > 1 && !(format === 'ING' && currencies.length === 2 &&
            currencies.includes(amount + 1) && currencies.includes(column('Saldo') + 1))) {
            throw Error('Die Währung ist nicht eindeutig zugeordnet.');
        }
        const currency = currencies.length === 2 ? amount + 1 : currencies[0];
        const tradeRepublic = format === 'Trade Republic';
        const party = tradeRepublic ? column('counterparty_name') :
            column('Begünstigter/Zahlungspflichtiger', 'Name Zahlungsbeteiligter', 'Auftraggeber/Empfänger', 'Sender / Empfänger',
            'Partner Name', 'Payee', 'Begünstigter/Auftraggeber', 'Empfänger/Zahlungspflichtiger', 'Absender/Empfänger',
            'Zahlungsempfänger', 'Counterparty name', 'Auftraggeber/Begünstigter', 'Name', 'Zahlungspartner',
            'Empfänger/Auftraggeber Name');
        const payer = column('Zahlungspflichtige*r', 'Auftraggeber');
        const recipient = column('Zahlungsempfänger*in', 'Empfänger');
        const reference = column('Bankreferenz', 'Buchungsreferenz', 'Transaktions-ID', 'TransaktionsID', 'Transaction ID', 'AccountServicerReference', 'transaction_id');
        const category = tradeRepublic ? column('category') : undefined;
        const payment = tradeRepublic ? column('payment_reference') : undefined;
        const tax = tradeRepublic ? column('tax') : undefined;
        const purpose = column('Verwendungszweck', 'Vorgang/Verwendungszweck', 'Payment Reference',
            'Reference', 'Description', 'Buchungsdetails', 'Umsatzinformation', 'Remittance Information');
        const description = column('Beschreibung');
        const parts = headers.flatMap((name, i) => /^(verwendungszweck-?|vwz\.?)\d+$/.test(name) ? [i] : []);
        const booking = column('Buchungstext');
        const status = positions('Status', 'Info', 'State', 'Umsatzart', 'Umsatztyp', 'Vorgang', 'Transaktionstyp', 'Buchungstext');
        const fee = column('Fee');
        const state = column('State');
        const original = column('Original Currency', 'Ursprungswährung', 'original_currency');
        const hvbParty = positions('Empfänger 1', 'Empfänger 2');
        const split = debit !== undefined || credit !== undefined;
        if (split && (debit === undefined || credit === undefined || sign !== undefined)) {
            throw Error('Soll und Haben müssen eindeutig zugeordnet sein.');
        }

        function readAmount(row) {
            if (split) {
                const out = row[debit] ? money(row[debit]) : 0;
                const incoming = row[credit] ? money(row[credit]) : 0;
                if (Boolean(out) === Boolean(incoming) || incoming < 0 || (out && row[debit].startsWith('+'))) {
                    throw Error('Bitte genau einen Betrag in Soll oder Haben mit passender Richtung angeben.');
                }
                const value = incoming || -Math.abs(out);
                if (row[amount] && money(row[amount]) !== value) throw Error('Betrag widerspricht Soll oder Haben.');
                return value;
            }
            // Trade Republic schreibt sechs Nachkommastellen. Nur vollständige Cent übernehmen.
            const raw = tradeRepublic ? row[amount].replace(/(\.\d{2})0000$/, '$1') : row[amount];
            const value = money(raw);
            if (sign === undefined) return value;
            const code = row[sign].toUpperCase();
            if (!['S', 'H'].includes(code)) throw Error('Für Soll/Haben muss S oder H eingetragen sein.');
            if ((code === 'H' && value < 0) || (code === 'S' && row[amount].startsWith('+'))) {
                throw Error('Vorzeichen und Soll/Haben widersprechen sich.');
            }
            return code === 'S' ? -Math.abs(value) : value;
        }

        const balance = /^(?:(?:anfangs|end|schluss|zwischen|tages)?saldo|(?:alter |neuer |letzter )?kontostand)(?:$|:| (?:am|vom|per|zum|alt|neu)\b)/i;
        const pending = /^(?:umsatz )?(?:vorgemerkt\w*|vormerkung|pending|reverted|declined|failed|cancelled)\b/i;
        for (const {fields, start, invalid} of iterator) {
            try {
                if (invalid) throw Error('Anführungszeichen sind fehlerhaft oder nicht geschlossen.');
                const row = format === 'Finom' ? fields.map(v => v === 'N/A' ? '' : v) : fields;
                const markers = [row[date], ...status.map(i => row[i])];
                if (!row[date] || row.length === 1) markers.push(row[0], row[purpose]);
                if (markers.some(v => pending.test(v) || balance.test(v))) continue;
                if (balance.test(row[purpose]) && !row[party]) continue;
                if (row.length !== headers.length) throw Error('Die Spaltenzahl stimmt nicht mit der Überschrift überein.');
                if (tradeRepublic) {
                    if (['TRADING', 'CORPORATE_ACTION'].includes(row[category])) continue;
                    if (row[category] !== 'CASH') throw Error('Unbekannte Transaktionskategorie bei Trade Republic.');
                    if (row[tax] && money(row[tax]) !== 0) throw Error('Gesonderte Steuer bitte vor dem Import prüfen.');
                }
                if (format === 'Revolut' && row[state].toUpperCase() !== 'COMPLETED') throw Error('Unbekannter Buchungsstatus.');
                if ((currency !== undefined && row[currency].toUpperCase() !== 'EUR') ||
                    (row[original] && row[original].toUpperCase() !== 'EUR')) throw Error('Nur Umsätze in EUR sind zulässig.');
                if (fee !== undefined && (!tradeRepublic || row[fee]) && money(row[fee]) !== 0) {
                    throw Error('Gesonderte Gebühren bitte vor dem Import prüfen.');
                }
                const day = bookingDate(format === 'Revolut' ? row[date].replace(/ [0-2]\d:[0-5]\d:[0-5]\d$/, '') : row[date]);
                const cents = readAmount(row);
                if (!cents) throw Error('Der Buchungsbetrag darf nicht null sein.');
                const join = indices => indices.map(i => row[i]).filter(Boolean).join(' ');
                const directional = payer !== undefined && recipient !== undefined;
                const other = directional ? (cents < 0 ? recipient : payer) : (payer ?? recipient);
                const name = row[party] || join(hvbParty) || row[other] || '';
                const label = row[payment] || row[purpose] || join(parts) || row[description] || row[booking] || '';
                rows.push({date: day, cents, label, party: name, reference: row[reference] || ''});
            } catch (error) {
                errors.push('Zeile ' + start + ': ' + error.message);
            }
        }
    } catch (error) {
        errors.push('Zeile ' + table.line + ': ' + error.message);
    }
    return {format, rows, errors};
}

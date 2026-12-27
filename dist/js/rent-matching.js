'use strict';

// Monatswerte und Zuordnungen sind reine Daten. IDs sind nichtleere Zeichenketten.
// from/to wählen die berührten Kalendermonate (JJJJ-MM oder JJJJ-MM-TT) aus.
// expectedRent liefert eine Liste oder wirft bei ungültigen Stammdaten einen
// Eingabefehler. matchRent liefert Fehler ohne teilweise berechnete Ergebnisse.
var {expectedRent, matchRent} = (() => {
    const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
    const slot = (id, month) => JSON.stringify([id, month]);
    const monthOf = date => date.slice(0, 7);
    const first = month => month + '-01';
    const pad = value => String(value).padStart(2, '0');

    function check(condition, message) {
        if (!condition) throw new RangeError(message);
    }

    function validText(value) {
        return typeof value === 'string' && value.trim().length > 0;
    }

    function date(value, label) {
        check(typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) && !value.startsWith('0000') &&
            Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value,
            label + ' muss ein gültiges Datum im Format JJJJ-MM-TT sein.');
        return value;
    }

    function boundary(value, label) {
        return date(typeof value === 'string' && value.length === 7 ? first(value) : value, label);
    }

    function last(month) {
        const d = new Date(first(month));
        d.setUTCMonth(d.getUTCMonth() + 1, 0);
        return d.toISOString().slice(0, 10);
    }

    function shift(month, delta) {
        const d = new Date(first(month));
        d.setUTCMonth(d.getUTCMonth() + delta);
        return d.toISOString().slice(0, 7);
    }

    function sum(a, b) {
        const result = a + b;
        check(Number.isSafeInteger(result), 'Die Summe überschreitet den sicheren Centbereich.');
        return result;
    }

    function byId(items, label) {
        check(Array.isArray(items), label + ' müssen als Liste vorliegen.');
        const map = new Map();
        for (const item of items) {
            check(validText(item?.id) && !map.has(item.id), label + ' benötigen eindeutige IDs.');
            map.set(item.id, item);
        }
        return map;
    }

    function normalize(value) {
        return value.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
            .replace(/ß/g, 'ss').replace(/[^\p{L}\d]+/gu, ' ').trim();
    }

    function nameKey(value) {
        return normalize(value).split(' ').sort().join(' ');
    }

    function contracts(tenancies) {
        const result = byId(tenancies, 'Mietverhältnisse');
        for (const [id, lease] of result) {
            const prefix = 'Mietverhältnis ' + id + ': ';
            date(lease.from, prefix + 'Mietbeginn');
            if (lease.to != null && lease.to !== '') {
                check(date(lease.to, prefix + 'Mietende') >= lease.from, prefix + 'Das Mietende liegt vor dem Beginn.');
            }
            check(Array.isArray(lease.names) && lease.names.length && Array.isArray(lease.knownPayers) &&
                [...lease.names, ...lease.knownPayers].every(n => validText(n) && normalize(n)) &&
                validText(lease.unitLabel) && normalize(lease.unitLabel), prefix + 'Mieternamen, Wohnung und Zahlerliste prüfen.');
            check(Number.isInteger(lease.dueDay) && lease.dueDay >= 1 && lease.dueDay <= 31,
                prefix + 'Der Zahltag muss zwischen 1 und 31 liegen.');
            check(Array.isArray(lease.terms) && lease.terms.length, prefix + 'Die Mietkonditionen fehlen.');
            const terms = [...lease.terms];
            const starts = new Set();
            for (const term of terms) {
                date(term?.from, prefix + 'Änderungsdatum');
                check(!starts.has(term.from) && (!lease.to || term.from <= lease.to),
                    prefix + 'Doppeltes Änderungsdatum oder Änderung nach dem Mietende.');
                starts.add(term.from);
                for (const cents of [term.coldCents, term.prepaidCents]) {
                    check(Number.isSafeInteger(cents) && cents >= 0,
                        prefix + 'Kaltmiete und Vorauszahlung in ganzen, nichtnegativen Cent angeben.');
                }
                sum(term.coldCents, term.prepaidCents);
            }
            terms.sort((a, b) => compare(a.from, b.from));
            check(terms[0].from <= lease.from, prefix + 'Zum Mietbeginn fehlt die gültige Miethöhe.');
            result.set(id, {...lease, terms});
        }
        return result;
    }

    function schedule(leases, start, end) {
        const result = [];
        for (const lease of leases.values()) {
            const begin = monthOf(lease.from > start ? lease.from : start);
            const finish = monthOf(lease.to && lease.to < end ? lease.to : end);
            let index = 0;
            for (let month = begin; month <= finish; month = shift(month, 1)) {
                const until = last(month);
                const reasons = [];
                if (lease.from > first(month)) reasons.push('Der Mietbeginn liegt im laufenden Monat.');
                if (lease.to && lease.to < until) reasons.push('Das Mietende liegt im laufenden Monat.');
                while (index + 1 < lease.terms.length && lease.terms[index + 1].from <= first(month)) index++;
                const term = lease.terms[index];
                if (lease.terms[index + 1]?.from <= until) reasons.push('Die Miethöhe ändert sich im laufenden Monat.');
                const expectedCents = reasons.length ? null : sum(term.coldCents, term.prepaidCents);
                const due = month + '-' + pad(lease.dueDay);
                if (due > until) reasons.push('Den vereinbarten Zahltag gibt es in diesem Monat nicht.');
                result.push({tenancyId: lease.id, month, expectedCents, dueDate: due > until ? null : due,
                    status: reasons.length ? 'prüfen' : 'berechnet', reason: reasons.join(' ')});
                if (month === finish) break;
            }
        }
        return result.sort((a, b) => compare(a.month, b.month) || compare(a.tenancyId, b.tenancyId));
    }

    function expectedRent(input) {
        const start = boundary(input?.from, 'Auswertungsbeginn');
        const end = boundary(input?.to, 'Auswertungsende');
        check(start <= end || (input.to.length === 7 && monthOf(start) === input.to),
            'Das Auswertungsende liegt vor dem Beginn.');
        return schedule(contracts(input.tenancies), start, end);
    }

    // Kontoauszüge verschiedener Konten dürfen keine Lücken des jeweils anderen schließen.
    function coverageCheck(coverage, rows, today) {
        const accounts = new Map();
        for (const row of rows.values()) accounts.set(row.account, []);
        for (const period of coverage) {
            check(validText(period?.account), 'Für den Kontoauszug fehlt das Konto.');
            check(date(period.from, 'Auszugsbeginn') <= date(period.to, 'Auszugsende'),
                'Der Kontoauszug endet vor seinem Beginn.');
            if (!accounts.has(period.account)) accounts.set(period.account, []);
            accounts.get(period.account).push(period);
        }
        for (const ranges of accounts.values()) ranges.sort((a, b) => compare(a.from, b.from));
        const cache = new Map();
        return month => {
            if (cache.has(month)) return cache.get(month);
            const end = Math.min(Date.parse(last(month)), Date.parse(today));
            const start = Date.parse(first(month));
            const covered = accounts.size > 0 && [...accounts.values()].every(ranges => {
                let next = start;
                for (const range of ranges) {
                    if (Date.parse(range.from) > next) break;
                    next = Math.max(next, Date.parse(range.to) + 86400000);
                    if (next > end) return true;
                }
                return false;
            });
            cache.set(month, covered);
            return covered;
        };
    }

    const namesOfMonths = ['januar', 'februar', 'maerz', 'april', 'mai', 'juni',
        'juli', 'august', 'september', 'oktober', 'november', 'dezember'];
    const abbreviations = ['jan', 'feb', 'maer', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dez'];
    const monthPattern = new RegExp(
        '\\b(?:(\\d{4})[-/.](\\d{1,2})|(\\d{1,2})[./-](\\d{4}|\\d{2}(?![./]\\d))|(' +
        [...namesOfMonths, ...abbreviations, 'mrz', 'sept'].join('|') + ')\\b(?:[ ./-]+(\\d{4}|\\d{2})\\b)?)\\b', 'g');

    // Ohne Jahreszahl: zum Buchungstag nächstes Vorkommen, bei Gleichstand offenlassen.
    function purposeMonths(label, booking) {
        const hits = [];
        const text = label.toLowerCase().replace(/ä/g, 'ae');
        for (const match of text.matchAll(monthPattern)) {
            const word = match[5] === 'mrz' ? 'maer' : match[5] === 'sept' ? 'sep' : match[5];
            const number = word ? Math.max(namesOfMonths.indexOf(word), abbreviations.indexOf(word)) + 1 :
                Number(match[2] || match[3]);
            if (number < 1 || number > 12) return null;
            const year = match[1] || match[4] || match[6];
            if (year === '0000') return null;
            hits.push({number, year, start: match.index, end: match.index + match[0].length});
        }
        if (!hits.length) return [];
        const result = new Set();
        let previous;
        for (const [i, hit] of hits.entries()) {
            const delta = hit.number - Number(booking.slice(5, 7));
            const following = hits[i + 1];
            let year = hit.year;
            if (!year && following?.year) {
                year = Number(following.year) + (following.year.length === 2 ? 2000 : 0);
                if (hit.number > following.number) year--;
            }
            if (!year) {
                if (Math.abs(delta) === 6) return null;
                year = Number(booking.slice(0, 4)) + (delta > 6 ? -1 : delta < -6 ? 1 : 0);
            }
            if (String(year).length === 2) year = '20' + year;
            const month = year + '-' + pad(hit.number);
            if (i && /^\s*(?:bis|[-–—])\s*$/.test(text.slice(hits[i - 1].end, hit.start))) {
                if (previous >= month) return null;
                for (let m = shift(previous, 1); m < month; m = shift(m, 1)) {
                    if (result.size >= 120) return null;
                    result.add(m);
                }
            }
            result.add(month);
            previous = month;
        }
        return [...result].sort();
    }

    function append(map, key, value) {
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(value);
    }

    // Vollständige Namen im Buchungstext über das erste Namenswort indizieren.
    // Damit erfordert eine Zahlung keinen Durchlauf durch sämtliche Mietverträge.
    function identityIndex(leases) {
        const payers = new Map();
        const words = new Map();
        for (const lease of leases.values()) {
            for (const name of [...lease.names, ...lease.knownPayers]) append(payers, nameKey(name), lease.id);
            for (const name of lease.names) {
                const tokens = normalize(name).split(' ');
                append(words, tokens[0], {id: lease.id, tokens, unit: false});
            }
            const tokens = normalize(lease.unitLabel).split(' ');
            append(words, tokens[0], {id: lease.id, tokens, unit: true});
        }
        return (party, label) => {
            const payer = new Set(payers.get(nameKey(party)));
            const names = new Set();
            const units = new Set();
            const tokens = label.split(' ');
            const present = new Set(tokens);
            for (const word of present) {
                for (const entry of words.get(word) || []) {
                    if (entry.unit) {
                        if ((' ' + label + ' ').includes(' ' + entry.tokens.join(' ') + ' ')) units.add(entry.id);
                    } else if (entry.tokens.every(t => present.has(t))) names.add(entry.id);
                }
            }
            return {payer, names, units};
        };
    }

    const reversal = /\b(?:ruecklastschrift\w*|lastschriftrueckgabe\w*|rueckbuchung\w*|retoure|storno\w*|rueckgabe)\b/;
    // „Miete inkl. Nebenkosten“ ist die übliche Monatszahlung. Ohne das Wort Miete bleibt es eine andere Zahlung.
    const sideCosts = /\b(?:nebenkosten(?:vorauszahlung\w*)?|betriebskosten(?:vorauszahlung\w*)?|nk|bk|heizkosten(?:vorauszahlung\w*)?|abschlag)\b/g;
    const excluded = /\b(?:\w*kaution\w*|mietsicherheit|nebenkosten\w*|betriebskosten\w*|nk|bk|heizkosten\w*|\w*abrechnung|darlehen|lohn|gehalt|erstattung|rechnung|strom|geschenk|schadensersatz|moebel|reparatur\w*|urlaub|kaufpreis|zinsen|versicherung\w*|abschlag|nachzahlung)\b/;
    const rentWord = /\b(?:miete\w*|mietzahlung\w*|mietzins|monatsmiete\w*|hausmiete|wohnungsmiete|warmmiete|kaltmiete)\b/;

    function reconcile(input) {
        const today = date(input?.today, 'Stichtag');
        const {tenancies, rows, expected, confirmed, coverage} = input;
        const leases = contracts(tenancies);
        const transactions = byId(rows, 'Kontobewegungen');
        check([expected, confirmed, coverage].every(Array.isArray),
            'Sollbeträge, bestätigte Zuordnungen und Kontoauszüge müssen als Listen vorliegen.');
        for (const row of rows) {
            check(validText(row.account) && [row.party, row.label, row.reference].every(v => typeof v === 'string'),
                'Kontobewegung ' + row.id + ': Konto, Zahler, Verwendungszweck und Referenz prüfen.');
            check(date(row.date, 'Buchungstag ' + row.id) <= today, 'Buchung ' + row.id + ' liegt nach dem Stichtag.');
            check(Number.isSafeInteger(row.cents) && row.cents !== 0, 'Buchung ' + row.id + ' benötigt einen Betrag in ganzen Cent ungleich null.');
        }
        const covered = coverageCheck(coverage, transactions, today);
        const ordered = [...rows].sort((a, b) => compare(a.date, b.date) || compare(a.id, b.id));
        const slots = new Map();
        const supplied = new Map();
        const periods = new Set();
        for (const item of expected) {
            check(leases.has(item?.tenancyId) && typeof item.month === 'string' && /^\d{4}-\d\d$/.test(item.month),
                'Mietverhältnis oder Monat im Soll ist ungültig.');
            date(first(item.month), 'Sollmonat');
            const id = slot(item.tenancyId, item.month);
            check(!supplied.has(id), 'Doppelter Sollmonat für Mietverhältnis ' + item.tenancyId + '.');
            supplied.set(id, item);
            periods.add(item.month);
        }
        const range = [...periods].sort();
        const months = range.length ? schedule(leases, first(range[0]), last(range[range.length - 1])) : [];
        check(months.length === expected.length, 'Im Soll fehlen Monate oder es gibt Monate außerhalb der Mietzeit.');
        for (const item of months) {
            const id = slot(item.tenancyId, item.month);
            const original = supplied.get(id);
            check(original && original.expectedCents === item.expectedCents && original.dueDate === item.dueDate,
                'Das Soll für ' + item.tenancyId + ' im Monat ' + item.month + ' passt nicht zu den Vertragsdaten.');
            Object.assign(item, {confirmedCents: 0, suggestedCents: 0, reversalCents: 0});
            slots.set(id, item);
        }

        const allocations = new Map();
        const used = new Map();
        const links = new Set();
        for (const entry of confirmed) {
            const row = transactions.get(entry?.rowId);
            const item = slots.get(slot(entry?.tenancyId, entry?.month));
            check(row && item, 'Eine Bestätigung verweist auf eine fehlende Kontobewegung oder einen fehlenden Sollmonat.');
            const key = JSON.stringify([row.id, entry.tenancyId, entry.month]);
            check(!links.has(key), 'Doppelte Bestätigung für Buchung ' + row.id + ' und denselben Mietmonat.');
            links.add(key);
            check(Number.isSafeInteger(entry.cents) && Math.sign(entry.cents) === Math.sign(row.cents),
                'Die Bestätigung für ' + row.id + ' benötigt ganze Cent mit passendem Vorzeichen.');
            const allocated = sum(used.get(row.id) || 0, entry.cents);
            check(Math.abs(allocated) <= Math.abs(row.cents), 'Bestätigungen überschreiten den Betrag der Buchung ' + row.id + '.');
            used.set(row.id, allocated);
            item.confirmedCents = sum(item.confirmedCents, entry.cents);
            append(allocations, row.id, {item, cents: entry.cents});
        }

        const suggestions = [];
        const unclear = [];
        const identify = identityIndex(leases);
        function uncertain(row, cents, reason) {
            unclear.push({rowId: row.id, cents, reason});
        }
        function suggest(row, item, cents, confidence, reason, returnOf) {
            const proposal = {rowId: row.id, tenancyId: item.tenancyId, month: item.month, cents, confidence, reason};
            if (returnOf) proposal.returnOf = returnOf;
            suggestions.push(proposal);
            item.suggestedCents = sum(item.suggestedCents, cents);
            if (cents < 0) item.reversalCents = sum(item.reversalCents, -cents);
            append(allocations, row.id, {item, cents, proposal});
        }

        function incoming(row, cents) {
            const label = normalize(row.label);
            const rental = rentWord.test(label);
            if (excluded.test(rental ? label.replace(sideCosts, ' ') : label) || reversal.test(label)) {
                return uncertain(row, cents, 'Der Verwendungszweck weist auf eine andere Zahlung oder eine gemischte Buchung hin.');
            }
            const booking = monthOf(row.date);
            const explicit = purposeMonths(row.label, booking);
            if (!explicit) return uncertain(row, cents, 'Die Monatsangabe ist ungültig oder mehrdeutig.');
            // Auch „Anna und Max Muster“ oder „Dr. Anna Muster“ als Zahler nennt den Mieter, bleibt aber zu prüfen.
            const {payer, names, units} = identify(row.party, (normalize(row.party) + ' ' + label).trim());
            const all = new Set([...payer, ...names, ...units]);
            if (!all.size) return uncertain(row, cents, 'Es fehlt eine eindeutige Person oder Wohnung. Der Betrag allein reicht nicht.');
            // Texte wie „Dauerauftrag“ reichen, wenn der Betrag genau der Monatsmiete entspricht.
            const fullRent = [...payer].some(id => slots.get(slot(id, booking))?.expectedCents === cents);
            if (!rental && !explicit.length && !units.size && label && !fullRent) {
                return uncertain(row, cents, 'Der Verwendungszweck enthält keinen erkennbaren Mietbezug.');
            }
            // Bei einem frühen Zahlungseingang für den nächsten Fälligkeitstag
            // bleibt die Zuordnung auch bei eindeutigem Namen prüfpflichtig.
            let dates = explicit.length ? explicit : [booking];
            if (!explicit.length && rental && all.size === 1 && Number(row.date.slice(8)) >= 22) {
                const id = all.values().next().value;
                const current = slots.get(slot(id, booking));
                const next = slots.get(slot(id, shift(booking, 1)));
                if (next?.dueDate && Date.parse(next.dueDate) - Date.parse(row.date) <= 7 * 86400000 &&
                    (!current || (current.expectedCents !== null && current.confirmedCents >= current.expectedCents))) {
                    dates = [next.month];
                }
            }
            const candidates = [...all].filter(id => dates.every(m => slots.has(slot(id, m))));
            let possible = candidates;
            for (const group of [names, units]) {
                if (group.size) possible = possible.filter(id => group.has(id));
            }
            if (!possible.length) return uncertain(row, cents, 'Monat, Person oder Wohnung passen nicht eindeutig zum Soll.');
            if (possible.length > 1) return uncertain(row, cents, 'Mehrere Mietverhältnisse kommen für die Zahlung infrage.');
            const id = possible[0];
            const known = payer.has(id);
            const selected = dates.map(m => slots.get(slot(id, m)));
            if (selected.some(item => item.expectedCents === null)) {
                return uncertain(row, cents, 'Der anteilige Mietbetrag muss für den laufenden Monat erst geprüft werden.');
            }
            const remaining = selected.filter(item => !(allocations.get(row.id) || []).some(a => a.item === item));
            if (!remaining.length) return uncertain(row, cents, 'Nach der bestätigten Zuordnung verbleibt ein ungeklärter Restbetrag.');
            const split = dates.length > 1;
            const outstanding = remaining.map(item => Math.max(0, sum(item.expectedCents, -item.confirmedCents)));
            if (split && (outstanding.includes(0) || outstanding.reduce(sum, 0) !== cents)) {
                return uncertain(row, cents, 'Der Betrag lässt sich nicht eindeutig auf die genannten Monate verteilen.');
            }
            for (const [index, item] of remaining.entries()) {
                const amount = split ? outstanding[index] : cents;
                const reasons = [];
                if (!known) reasons.push('Der Zahler ist für dieses Mietverhältnis noch nicht bestätigt.');
                if (candidates.length > 1 || payer.size > 1 || names.size > 1 || units.size > 1) {
                    reasons.push('Weitere Mietverhältnisse kommen für die Zahlung infrage.');
                }
                if (split) reasons.push('Die Zahlung betrifft mehrere ausdrücklich genannte Monate.');
                if (used.has(row.id)) reasons.push('Ein Teil der Buchung ist bereits bestätigt.');
                if (item.status === 'prüfen') reasons.push(item.reason);
                if (item.confirmedCents) reasons.push('Für diesen Monat gibt es bereits bestätigte Beträge.');
                if (amount < outstanding[index]) reasons.push('Der Betrag deckt nur einen Teil der offenen Miete.');
                if (amount > outstanding[index]) reasons.push('Der Betrag übersteigt die offene Miete. Bitte die Überzahlung prüfen.');
                if (!explicit.length && !rental) reasons.push('Die Buchung enthält keine eindeutige Mietangabe.');
                if (!explicit.length && item.dueDate && Math.abs(Date.parse(row.date) - Date.parse(item.dueDate)) > 7 * 86400000) {
                    reasons.push('Das Buchungsdatum liegt mehr als eine Woche vom Zahltag entfernt.');
                }
                if (!explicit.length && booking !== item.month) reasons.push('Bitte die mögliche Vorauszahlung für den Folgemonat prüfen.');
                const source = explicit.length ? 'Der Verwendungszweck nennt ' : 'Das Buchungsdatum spricht für ';
                const detail = reasons.length ? reasons.join(' ') : 'Zahler und voller Mietbetrag passen eindeutig.';
                suggest(row, item, amount, reasons.length ? 'prüfen' : 'sicher', source + item.month + '. ' + detail);
            }
        }

        const byReference = new Map();
        const byParty = new Map();
        const creditKey = (row, value) => JSON.stringify([row.account, Math.abs(row.cents), value]);
        const returns = [];
        for (const row of ordered) {
            const cents = row.cents - (used.get(row.id) || 0);
            if (row.cents > 0) {
                if (cents) incoming(row, cents);
                if (allocations.has(row.id)) {
                    if (row.reference) append(byReference, creditKey(row, row.reference), row);
                    if (validText(row.party)) append(byParty, creditKey(row, nameKey(row.party)), row);
                }
            } else if (reversal.test(normalize(row.label))) {
                returns.push(row);
            } else if (cents) {
                uncertain(row, cents, 'Diese Ausgabe ist kein Mieteingang.');
            }
        }

        // Eine Rückgabe wird separat vorgeschlagen. Bestätigte Eingänge bleiben unverändert.
        const returned = new Set();
        for (const row of returns) {
            const cents = row.cents - (used.get(row.id) || 0);
            const available = r => r.date <= row.date && !returned.has(r.id);
            const references = [...new Set([row.reference, ...row.label.split(/\s+/)])]
                .flatMap(value => byReference.get(creditKey(row, value)) || []).filter(available);
            const original = byParty.get(creditKey(row, nameKey(row.party))) || [];
            const monthsInReturn = purposeMonths(row.label, monthOf(row.date));
            const matches = references.length ? references : original.filter(r =>
                available(r) &&
                monthsInReturn && (!monthsInReturn.length ||
                    allocations.get(r.id).some(a => monthsInReturn.includes(a.item.month))));
            if (matches.length !== 1) {
                if (cents) uncertain(row, cents, 'Die Rücklastschrift hat keinen eindeutig bestimmbaren ursprünglichen Mieteingang.');
                continue;
            }
            const credit = matches[0];
            returned.add(credit.id);
            const parts = [...allocations.get(credit.id)].sort((a, b) =>
                compare(a.item.month, b.item.month) || compare(a.item.tenancyId, b.item.tenancyId));
            if (parts.reduce((total, a) => sum(total, a.cents), 0) !== credit.cents || used.has(row.id)) {
                if (cents) uncertain(row, cents, 'Die Rücklastschrift oder die ursprüngliche Buchung ist nur teilweise zugeordnet.');
                continue;
            }
            for (const part of parts) {
                if (part.proposal) {
                    part.proposal.confidence = 'prüfen';
                    part.proposal.reason = 'Zu dieser Zahlung liegt eine Rücklastschrift vor. Beide Buchungen zusammen prüfen.';
                }
                suggest(row, part.item, -part.cents, 'prüfen',
                    'Rücklastschrift zur Zahlung vom ' + credit.date.split('-').reverse().join('.') + '. Nach Bestätigung wird der Mietbetrag wieder offen.', credit.id);
            }
        }

        const counts = new Map();
        for (const s of suggestions) {
            const id = slot(s.tenancyId, s.month);
            if (s.cents > 0) counts.set(id, (counts.get(id) || 0) + 1);
        }
        for (const s of suggestions) {
            if (s.confidence === 'sicher' && counts.get(slot(s.tenancyId, s.month)) > 1) {
                s.confidence = 'prüfen';
                s.reason = 'Mehrere Eingänge betreffen diesen Mietmonat. Bitte die Aufteilung oder eine Doppelzahlung prüfen.';
            }
        }
        for (const item of months) {
            const {expectedCents, confirmedCents, dueDate, month} = item;
            const balance = expectedCents === null ? null : sum(expectedCents, -confirmedCents);
            item.openCents = balance === null ? null : Math.max(0, balance);
            item.overpaidCents = balance === null ? null : Math.max(0, -balance);
            item.openIfConfirmedCents = balance === null ? null : Math.max(0, sum(balance, -item.suggestedCents));
            if (item.status === 'prüfen') continue;
            if (item.reversalCents) {
                item.status = 'prüfen';
                item.reason = 'Eine Rücklastschrift muss noch bestätigt werden.';
            } else if (item.overpaidCents) item.status = 'überzahlt';
            else if (!item.openCents) item.status = 'bezahlt';
            else if (today <= dueDate) item.status = 'noch nicht fällig';
            else if (!covered(month)) item.status = 'Kontoauszug fehlt';
            else item.status = 'offen';
        }
        return {suggestions, months, unclear, errors: []};
    }

    function matchRent(input) {
        try {
            return reconcile(input);
        } catch (error) {
            return {suggestions: [], months: [], unclear: [], errors: [error.message]};
        }
    }

    return {expectedRent, matchRent};
})();

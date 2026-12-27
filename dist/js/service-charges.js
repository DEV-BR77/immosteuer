'use strict';

/**
 * Eine Abrechnungseinheit, nur bestätigte umlagefähige Beträge in Cent.
 * type: Nummer 1–17 aus § 2 BetrKV oder eine der unten genannten Bezeichnungen.
 * shares: {tenancies: {MietID: Wert}, vacancies: {WohnungsID: Wert}}.
 * Jeder aktive Vertrag und jeder tatsächliche Leerstand (alle Lücken der Wohnung
 * zusammen) braucht bei direct/consumption einen Wert, auch bei null.
 * Bei persons mit Leerstand nur {vacancies: {WohnungsID: geprüfte Personentage}}.
 * saldoCents > 0 bedeutet Nachzahlung, < 0 Guthaben. Bei Fehlern keine Teilsummen.
 */
function calculateServiceCharges(input) {
    const warnings = new Set();
    const errors = [];
    let deadline = null;
    const failure = () => ({tenancies: [], landlord: null, deadline, warnings: [...warnings], errors});
    const dayMs = 86400000;
    const dateString = day => new Date(day * dayMs).toISOString().slice(0, 10);
    const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
    function requireValue(condition, message) {
        if (!condition) throw new Error(message);
    }
    function day(value, label) {
        const valid = typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) && !value.startsWith('0000');
        const result = valid ? Date.parse(value) / dayMs : NaN;
        requireValue(Number.isInteger(result) && dateString(result) === value,
            label + ' muss ein gültiges Datum im Format JJJJ-MM-TT sein.');
        return result;
    }
    function interval(item, label) {
        requireValue(isRecord(item), label + ' fehlt.');
        const from = day(item.from, label + ' – Beginn');
        const to = item.to == null || item.to === '' ? Infinity : day(item.to, label + ' – Ende');
        requireValue(from <= to, label + ' endet vor dem Beginn.');
        return {from, to};
    }
    function integer(value, label, min = 0) {
        requireValue(Number.isSafeInteger(value) && value >= min,
            label + ' muss als ganze Zahl ab ' + min + ' im sicheren Zahlenbereich vorliegen.');
        return value;
    }
    function unique(items, label) {
        requireValue(Array.isArray(items), label + ' müssen als Liste vorliegen.');
        const ids = new Set();
        for (const item of items) {
            requireValue(isRecord(item) && typeof item.id === 'string' && item.id.trim() === item.id && item.id,
                label + ' benötigen jeweils eine eindeutige Text-ID.');
            requireValue(!ids.has(item.id), label + ' enthalten die ID „' + item.id + '“ mehrfach.');
            ids.add(item.id);
        }
    }

    // § 2 Satz 1 Nr. 1–17 BetrKV: Positivliste. Die Nummer bezeichnet
    // ausschließlich den jeweils zulässigen Teil der genannten Kostenart.
    const types = [
        ['Grundsteuer', 'Öffentliche Lasten', 'Laufende öffentliche Lasten des Grundstücks'],
        ['Wasserversorgung', 'Wasser', 'Kaltwasser'],
        ['Entwässerung', 'Abwasser'],
        ['Heizung', 'Heizkosten', 'Wärme'],
        ['Warmwasser', 'Warmwasserkosten'],
        ['Heizung und Warmwasser', 'Verbundene Anlagen', 'Verbundene Heizungs- und Warmwasserversorgungsanlagen'],
        ['Aufzug', 'Personen- oder Lastenaufzug'],
        ['Straßenreinigung und Müllbeseitigung', 'Müllbeseitigung', 'Müllabfuhr', 'Straßenreinigung'],
        ['Gebäudereinigung und Ungezieferbekämpfung', 'Gebäudereinigung', 'Ungezieferbekämpfung'],
        ['Gartenpflege'],
        ['Beleuchtung'],
        ['Schornsteinreinigung', 'Schornsteinfeger'],
        ['Sach- und Haftpflichtversicherung', 'Gebäudeversicherung', 'Haftpflichtversicherung'],
        ['Hauswart', 'Hausmeister'],
        ['Gemeinschaftsantenne', 'Gemeinschafts-Antennenanlage', 'Breitbandverteilanlage', 'Glasfaser'],
        ['Wäschepflege'],
        ['Sonstige Betriebskosten']
    ];
    function category(type) {
        const name = typeof type === 'string' ? type.trim().toLowerCase() : '';
        // § 1 Abs. 2 Nr. 1 und 2 BetrKV, auch anteilig beim Hauswart (§ 2 Nr. 14).
        requireValue(!/verwaltung/.test(name), 'Verwaltungskosten sind nach § 1 Abs. 2 Nr. 1 BetrKV ausgeschlossen.');
        requireValue(!/instandhaltung|instandsetzung|reparatur/.test(name),
            'Instandhaltung und Reparaturen dienen der Mängelbeseitigung und sind nach § 1 Abs. 2 Nr. 2 BetrKV ausgeschlossen.');
        const number = typeof type === 'number' ? type :
            types.findIndex((aliases, i) => name === String(i + 1) || aliases.some(alias => alias.toLowerCase() === name)) + 1;
        requireValue(Number.isInteger(number) && number >= 1 && number <= 17,
            'Die Kostenart fehlt oder ist keiner Nummer aus § 2 BetrKV eindeutig zugeordnet.');
        if (number === 14) warnings.add('Hauswart: Verwaltung, Reparaturen und doppelt angesetzte Arbeitsleistungen ausschließen (§ 2 Nr. 14 BetrKV).');
        if (number === 15) warnings.add('Anlage, Errichtungsdatum, Stichtag 30.06.2024 und Glasfaservoraussetzungen prüfen (§ 2 Nr. 15 und Satz 2 BetrKV, § 556 Abs. 3a BGB).');
        if (number === 17) warnings.add('Sonstige Betriebskosten müssen im Mietvertrag einzeln vereinbart sein (§ 556 Abs. 1 BGB, § 2 Nr. 17 BetrKV, BGH VIII ZR 167/03).');
        return number;
    }

    let first, last;
    const owners = [];
    const tenants = [];
    const needsPersons = Array.isArray(input?.costs) && input.costs.some(cost => cost?.key === 'persons');

    function personDays(lease, occupied) {
        const label = 'Personenangaben für Mietverhältnis ' + lease.id;
        if (lease.persons == null && !needsPersons) return 0n;
        requireValue(Array.isArray(lease.persons), label + ' fehlen.');
        const ranges = lease.persons.map(entry => {
            const range = interval(entry, label);
            if (range.to === Infinity) range.to = lease.to;
            requireValue(range.from >= lease.from && range.to <= lease.to,
                label + ' liegen außerhalb der Mietzeit.');
            return {...range, count: integer(entry.count, label)};
        }).sort((a, b) => a.from - b.from);
        let covered = 0;
        let weight = 0n;
        let previous = -Infinity;
        for (const range of ranges) {
            requireValue(range.from > previous, label + ' überschneiden sich.');
            previous = range.to;
            const days = Math.max(0, Math.min(last, lease.to, range.to) - Math.max(first, range.from) + 1);
            covered += days;
            weight += BigInt(days) * BigInt(range.count);
        }
        requireValue(!needsPersons || covered === occupied, label + ' decken nicht alle abgerechneten Miettage ab.');
        return weight;
    }

    try {
        requireValue(isRecord(input?.period), 'Der Abrechnungszeitraum fehlt.');
        first = day(input.period.from, 'Abrechnungsbeginn');
        last = day(input.period.to, 'Abrechnungsende');
        requireValue(first <= last, 'Das Abrechnungsende liegt vor dem Beginn.');
        // Jährliche Abrechnung, § 556 Abs. 3 Satz 1 BGB. Beide Randtage zählen.
        // Kalenderfrist gemäß §§ 187 Abs. 2, 188 Abs. 2 und 3 BGB, auch ab 29.02.
        const anniversary = new Date(first * dayMs);
        anniversary.setUTCFullYear(anniversary.getUTCFullYear() + 1);
        requireValue(last < anniversary.getTime() / dayMs, 'Der Abrechnungszeitraum überschreitet zwölf Monate.');
        // § 556 Abs. 3 Satz 2 BGB: Ablauf des zwölften Monats nach Periodenende.
        const due = new Date(last * dayMs);
        due.setUTCMonth(due.getUTCMonth() + 13, 0);
        requireValue(due.getUTCFullYear() <= 9999, 'Das Fristende liegt außerhalb des Datumsformats.');
        deadline = dateString(due.getTime() / dayMs);
        warnings.add('Zugang bis zum Fristende sicherstellen. Eine mögliche Verschiebung nach § 193 BGB ist nicht eingerechnet.');
        if (dateString(last + 1).slice(5, 7) === input.period.to.slice(5, 7)) {
            warnings.add('Das Abrechnungsende liegt im laufenden Monat. Frist vor der Verwendung rechtlich prüfen.');
        }
        unique(input.units, 'Wohnungen');
        unique(input.tenancies, 'Mietverhältnisse');
        unique(input.costs, 'Kostenpositionen');
        requireValue(input.units.length > 0, 'Mindestens eine Wohnung ist erforderlich.');
        requireValue(input.costs.length > 0, 'Mindestens eine Kostenposition ist erforderlich.');
        const units = new Map();
        for (const unit of input.units) {
            integer(unit.areaHundredths, 'Fläche der Wohnung ' + unit.id + ' in Hundertstel Quadratmetern', 1);
            units.set(unit.id, {...unit, leases: []});
        }
        for (const lease of input.tenancies) {
            const unit = units.get(lease.unitId);
            requireValue(unit, 'Unbekannte Wohnung im Mietverhältnis ' + lease.id + '.');
            const dates = interval(lease, 'Mietverhältnis ' + lease.id);
            unit.leases.push({...lease, ...dates});
        }
        for (const unit of units.values()) {
            let previous = -Infinity;
            let vacant = last - first + 1;
            for (const lease of unit.leases.sort((a, b) => a.from - b.from)) {
                requireValue(lease.from > previous, 'Mietzeiten für Wohnung ' + unit.id + ' überschneiden sich.');
                previous = lease.to;
                const from = Math.max(first, lease.from);
                const to = Math.min(last, lease.to);
                if (from > to) {
                    requireValue(lease.prepaidCents == null || lease.prepaidCents === 0,
                        'Vorauszahlung für Mietverhältnis ' + lease.id + ' außerhalb der Abrechnungszeit.');
                    continue;
                }
                const days = to - from + 1;
                vacant -= days;
                tenants.push({id: lease.id, unitId: unit.id, days, from: dateString(from), to: dateString(to),
                    prepaidCents: integer(lease.prepaidCents, 'Vorauszahlung in Cent für Mietverhältnis ' + lease.id),
                    persons: personDays(lease, days), lines: [], totalCents: 0});
            }
            // Leerstand verbleibt in der Bezugsfläche (BGH, VIII ZR 159/05).
            if (vacant) owners.push({id: unit.id, unitId: unit.id, days: vacant, lines: [], totalCents: 0});
        }

        const targets = [...tenants, ...owners];
        // § 556 Abs. 1–3 und § 556a Abs. 1–3 BGB: Vertragsprüfung erfolgt vor der Eingabe.
        warnings.add('Vorauszahlungsvereinbarung, Wirtschaftlichkeit, Verbrauchsbezug und Umlageschlüssel einschließlich Wohnungseigentum prüfen (§§ 556, 556a BGB).');
        for (const cost of input.costs) {
            try {
                const number = category(cost.type);
                integer(cost.cents, 'Gesamtkosten in Cent');
                // Fachliche Grenze dieses Moduls für § 2 Nr. 4–6 BetrKV. HeizkostenV
                // §§ 4, 6–9, 9a, 9b und 11 einschließlich Nutzerwechsel extern prüfen.
                if (number >= 4 && number <= 6) {
                    requireValue(cost.key === 'direct', 'Heizung und Warmwasser nur mit direct aus der Messdienstabrechnung übernehmen.');
                    warnings.add('Die direkten Beträge für Wärme und Warmwasser mit der Messdienstabrechnung einschließlich Nutzerwechsel abgleichen (§§ 6–9b HeizkostenV).');
                }
                const distribution = allocate(cost, targets, units);
                for (const [i, target] of targets.entries()) {
                    const line = distribution[i];
                    target.totalCents = integer(target.totalCents + line.shareCents, 'Kostensumme in Cent');
                    target.lines.push({id: cost.id, type: cost.type, totalCents: cost.cents, key: cost.key, ...line});
                }
            } catch (error) {
                errors.push('Kostenposition ' + cost.id + ': ' + error.message);
            }
        }
        if (errors.length) return failure();
        const landlord = {vacancies: owners, totalCents: integer(owners.reduce((sum, unit) => sum + unit.totalCents, 0), 'Vermieteranteil')};
        // § 556 Abs. 3 BGB: nur tatsächlich geleistete Vorauszahlungen abziehen.
        const tenancies = tenants.map(({persons, ...tenant}) => ({...tenant, saldoCents: tenant.totalCents - tenant.prepaidCents}));
        return {tenancies, landlord, deadline, warnings: [...warnings], errors};
    } catch (error) {
        errors.push(error.message);
        return failure();
    }

    function weightsFor(entries, values, label, allowDecimals) {
        if (!entries.length && values === undefined) return [];
        requireValue(isRecord(values), label + ' fehlen.');
        const expected = new Set(entries.map(entry => entry.id));
        for (const id of Object.keys(values)) requireValue(expected.has(id), label + ': Unbekannte Zuordnung „' + id + '“.');
        return entries.map(({id}) => {
            requireValue(Object.hasOwn(values, id), label + ' fehlen für „' + id + '“. Auch null muss ausdrücklich als 0 angegeben werden.');
            const value = values[id];
            if (allowDecimals) {
                requireValue(Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER,
                    label + ' für „' + id + '“ müssen nichtnegative Zahlen sein.');
            } else integer(value, label + ' für „' + id + '“');
            return value;
        });
    }

    function allocate(cost, targets, units) {
        const {key, shares, cents} = cost;
        const total = BigInt(cents);
        let weights, unitLabel;
        let details = [];
        if (key === 'area' || key === 'units') {
            requireValue(shares == null, 'Zusätzliche Anteile widersprechen dem Flächen- oder Wohnungsschlüssel.');
            // § 556a Abs. 1 Satz 1 BGB: Wohnfläche. Wohnungstage nur bei passender Vereinbarung.
            weights = targets.map(t => BigInt(t.days) * BigInt(key === 'area' ? units.get(t.unitId).areaHundredths : 1));
            if (key === 'area') {
                details = targets.map(t => units.get(t.unitId).areaHundredths + ' × ' + t.days + ' Tage');
            }
            unitLabel = key === 'area' ? 'Hundertstel-m²-Tage' : 'Wohnungstage';
        } else {
            requireValue(shares == null || (isRecord(shares) && Object.keys(shares).every(k => ['tenancies', 'vacancies'].includes(k))),
                'Anteile müssen nach tenancies und vacancies getrennt sein.');
            if (key === 'persons') {
                // BGH VIII ZR 180/12: kein universeller Leerstandsfaktor. Keine fiktive Person ergänzen.
                requireValue(shares?.tenancies === undefined, 'Personentage der Mieter werden aus den Zeiträumen ermittelt.');
                const empty = weightsFor(owners, shares?.vacancies, 'Geprüfte Personentage für Leerstand', false);
                requireValue(empty.every(value => value > 0), 'Für Leerstand ist eine positive geprüfte Gewichtung erforderlich.');
                weights = tenants.map(t => t.persons).concat(empty.map(BigInt));
                unitLabel = 'Personentage';
            } else {
                requireValue(key === 'consumption' || key === 'direct', 'Der Verteilerschlüssel fehlt oder ist unbekannt.');
                const measured = key === 'consumption';
                const label = measured ? 'Verbrauchswerte' : 'Direktbeträge in Cent';
                const values = weightsFor(tenants, shares?.tenancies, label + ' der Mietverhältnisse', measured)
                    .concat(weightsFor(owners, shares?.vacancies, label + ' für Leerstand', measured));
                if (!measured) {
                    requireValue(values.reduce((sum, value) => sum + BigInt(value), 0n) === total,
                        'Die Direktbeträge einschließlich Leerstand ergeben nicht die Gesamtkosten.');
                    return values.map(value => ({shareCents: value, calculation: 'Direkt zugeordnet: ' + value + ' Cent.'}));
                }
                // § 556a Abs. 1 Satz 2 BGB: gemessene Mengen ohne erneute Zeitgewichtung.
                // Exakte gemeinsame Dezimalskala, auch für Exponentialschreibweise.
                const decimals = values.map(value => {
                    const [base, exponent = '0'] = String(value).split('e');
                    const [whole, fraction = ''] = base.split('.');
                    return {digits: BigInt(whole + fraction), scale: fraction.length - Number(exponent)};
                });
                const scale = decimals.reduce((max, value) => Math.max(max, value.scale), 0);
                weights = decimals.map(value => value.digits * 10n ** BigInt(scale - value.scale));
                unitLabel = 'Verbrauchseinheiten × 10^' + scale;
            }
        }
        const sum = weights.reduce((a, b) => a + b, 0n);
        requireValue(sum > 0n, 'Der Verteilerschlüssel hat kein positives Gesamtgewicht.');
        // Größte Reste je Kostenposition: zunächst abrunden, Restcent nach
        // absteigendem Bruchrest, bei Gleichstand nach Gruppe und ID (UTF-16).
        const parts = weights.map((weight, i) => ({
            index: i, tie: (i < tenants.length ? 'M:' : 'V:') + targets[i].id,
            floor: total * weight / sum, remainder: total * weight % sum, extra: 0
        }));
        const rest = total - parts.reduce((value, part) => value + part.floor, 0n);
        const ranked = [...parts].sort((a, b) => {
            if (a.remainder !== b.remainder) return a.remainder > b.remainder ? -1 : 1;
            return a.tie < b.tie ? -1 : a.tie > b.tie ? 1 : 0;
        });
        for (let i = 0; i < Number(rest); i++) ranked[i].extra = 1;
        return parts.map(({index, floor, extra}) => ({
            shareCents: Number(floor) + extra,
            calculation: cents + ' Cent × ' + (details[index] ? '(' + details[index] + ')' : weights[index]) + ' / ' + sum + ' (' + unitLabel +
                '), abgerundet ' + floor + ' Cent' + (extra ? ' + 1 Restcent.' : '.')
        }));
    }
}

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../dist/js/service-charges.js'), 'utf8');
const run = vm.runInNewContext(source + '\ncalculateServiceCharges');
const calculate = input => structuredClone(run(input));

const period = {from: '2024-01-01', to: '2024-12-31'};
function lease(id, unitId, from, to, count, prepaidCents) {
    return {id, unitId, from, to, persons: [{from, to, count}], prepaidCents};
}
const house = {
    period,
    units: [{id: 'A', areaHundredths: 5000}, {id: 'B', areaHundredths: 3000}, {id: 'C', areaHundredths: 2000}],
    tenancies: [
        {...lease('a', 'A', '2023-08-01', '', 2, 40000), persons: [
            {from: '2023-08-01', to: '2024-06-30', count: 2},
            {from: '2024-07-01', to: '', count: 1}
        ]},
        lease('b1', 'B', '2024-01-01', '2024-06-30', 1, 12000),
        lease('b2', 'B', '2024-08-01', '', 2, 12000),
        lease('c', 'C', '2023-01-01', '2025-01-01', 1, 22640)
    ],
    costs: [
        {id: 'F', type: 'Grundsteuer', key: 'area', cents: 36600},
        {id: 'W', type: 'Beleuchtung', key: 'units', cents: 10980},
        {id: 'P', type: 'Müllabfuhr', key: 'persons', cents: 14330, shares: {vacancies: {B: 31}}},
        {id: 'V', type: 'Kaltwasser', key: 'consumption', cents: 10000,
            shares: {tenancies: {a: 0.4, b1: 0.2, b2: 0.1, c: 0.2}, vacancies: {B: 0.1}}},
        {id: 'H', type: 'Heizung', key: 'direct', cents: 20000,
            shares: {tenancies: {a: 8000, b1: 3000, b2: 2000, c: 6000}, vacancies: {B: 1000}}}
    ]
};
// Handrechnung in Cent für A, B bis Juni, B ab August, C und Leerstand im Juli.
// 366 Tage = 182 + 31 + 153. F: 36.600 / (100 m² × 366) = 1 Cent pro m²-Tag.
// W: 10.980 / (3 × 366) = 10 Cent pro Wohnungstag.
// P: 548 (2 × 182 + 184) + 182 + 306 + 366 + 31 vorgegebene Tage = 1.433, je 10 Cent.
// V: je 0,1 Verbrauchseinheiten 1.000 Cent. H: vorgegebene Messdienstbeträge.
const expected = [
    ['a', 366, [18300, 3660, 5480, 4000, 8000], 39440, 40000, -560],
    ['b1', 182, [5460, 1820, 1820, 2000, 3000], 14100, 12000, 2100],
    ['b2', 153, [4590, 1530, 3060, 1000, 2000], 12180, 12000, 180],
    ['c', 366, [7320, 3660, 3660, 2000, 6000], 22640, 22640, 0]
];
function checked(input) {
    const before = structuredClone(input);
    const result = calculate(input);
    assert.deepEqual(input, before);
    assert.deepEqual(result.errors, []);
    assert.doesNotThrow(() => JSON.stringify(result));
    const accounts = [...result.tenancies, ...result.landlord.vacancies];
    for (const [i, cost] of input.costs.entries()) {
        let sum = 0;
        for (const account of accounts) {
            const line = account.lines[i];
            assert.equal(line.id, cost.id);
            assert.equal(line.type, cost.type);
            assert.equal(line.key, cost.key);
            assert.equal(line.totalCents, cost.cents);
            assert.ok(Number.isSafeInteger(line.shareCents));
            assert.ok(line.calculation.includes('Cent'));
            sum += line.shareCents;
        }
        assert.equal(sum, cost.cents);
    }
    return result;
}
const bill = checked(house);
assert.equal(bill.deadline, '2025-12-31');
assert.deepEqual(bill.tenancies.map(t => [t.id, t.days, t.lines.map(l => l.shareCents),
    t.totalCents, t.prepaidCents, t.saldoCents]), expected);
assert.equal(bill.landlord.totalCents, 3550);
const [vacant] = bill.landlord.vacancies;
assert.equal(vacant.unitId, 'B');
assert.equal(vacant.days, 31);
assert.deepEqual(vacant.lines.map(l => l.shareCents), [930, 310, 310, 1000, 1000]);
assert.equal(bill.tenancies.reduce((sum, t) => sum + t.totalCents, 0) + bill.landlord.totalCents, 91910);
assert.match(bill.warnings.join(' '), /Messdienst/);
assert.match(bill.tenancies[1].lines[0].calculation, /3000 × 182 Tage/);

// 7 Tage, davon 3 einzelne Leerstandstage in derselben Wohnung.
const gaps = {
    period: {from: '2024-02-26', to: '2024-03-03'},
    units: [{id: 'A', areaHundredths: 4000}],
    tenancies: [
        lease('alt', 'A', '2022-01-01', '2023-12-31', 1, 0),
        lease('z', 'A', '2024-03-01', '2024-03-02', 1, 0),
        lease('a', 'A', '2024-02-27', '2024-02-28', 1, 0)
    ],
    costs: [
        {id: 'k', type: 11, key: 'units', cents: 700},
        {id: 'w', type: 2, key: 'consumption', cents: 7,
            shares: {tenancies: {z: 0, a: 2}, vacancies: {A: 5}}}
    ]
};
const partial = checked(gaps);
assert.deepEqual(partial.tenancies.map(t => [t.id, t.totalCents]), [['a', 202], ['z', 200]]);
assert.equal(partial.landlord.totalCents, 305);
assert.equal(partial.landlord.vacancies[0].days, 3);
assert.equal(partial.deadline, '2025-03-31');
assert.match(partial.warnings.join(' '), /laufenden Monat/);
gaps.tenancies.reverse();
assert.deepEqual(checked(gaps), partial);

function change(edit) {
    const copy = structuredClone(house);
    edit(copy);
    return copy;
}
function invalid(edit, reason) {
    const result = calculate(change(edit));
    assert.match(result.errors.join(' '), reason);
    assert.deepEqual(result.tenancies, []);
    assert.equal(result.landlord, null);
}
invalid(x => delete x.units[0].areaHundredths, /Fläche/);
invalid(x => x.units[0].areaHundredths = 1.5, /Fläche/);
invalid(x => x.units[0].id = 'B', /mehrfach/);
invalid(x => x.tenancies[2].from = '2024-06-30', /Mietzeiten.*überschneiden/);
invalid(x => x.tenancies[0].unitId = 'X', /Unbekannte Wohnung/);
invalid(x => x.tenancies[0].id = 'b1', /mehrfach/);
invalid(x => delete x.tenancies[0].prepaidCents, /Vorauszahlung/);
invalid(x => x.tenancies[0].prepaidCents = -1, /Vorauszahlung/);
invalid(x => x.tenancies[0].persons[1].from = '2024-07-02', /Personenangaben/);
invalid(x => x.tenancies[0].persons[1].from = '2024-06-30', /überschneiden/);
invalid(x => x.tenancies[0].persons[1].count = 0.5, /Personenangaben/);
invalid(x => delete x.costs[2].shares, /Personentage.*Leerstand/);
invalid(x => x.costs[2].shares.vacancies.B = 0, /Leerstand/);
invalid(x => delete x.costs[3].shares.tenancies.b1, /Verbrauchswerte/);
invalid(x => delete x.costs[3].shares.vacancies.B, /Leerstand/);
invalid(x => x.costs[3].shares.tenancies.a = -1, /Verbrauchswerte/);
invalid(x => x.costs[3].shares.vacancies.A = 1, /Unbekannte Zuordnung/);
invalid(x => x.costs[4].shares.vacancies.B++, /Gesamtkosten/);
invalid(x => delete x.costs[4].shares.tenancies.c, /Direktbeträge/);
invalid(x => x.costs[4].shares.tenancies.c = 1.25, /Direktbeträge/);
invalid(x => x.costs[0].cents = 1.2, /ganze Zahl/);
invalid(x => x.costs[0].id = 'H', /mehrfach/);
invalid(x => x.costs[0].key = 'unbekannt', /Verteilerschlüssel/);
invalid(x => x.costs[0].type = 'Unbekannt', /Kostenart/);
invalid(x => x.period.to = '2025-01-01', /zwölf Monate/);
invalid(x => x.period.to = '2024-02-30', /Datum/);
invalid(x => x.period.from = '2025-01-01', /Beginn/);
for (const type of ['Verwaltung', 'Instandhaltung', 'Reparatur', 'Hausverwaltung', 'Instandsetzung']) {
    invalid(x => x.costs[0].type = type, /§ 1 Abs. 2/);
}
for (const type of ['Heizung', 'Warmwasser', 'Heizung und Warmwasser', 4, 5, 6]) {
    invalid(x => x.costs[0].type = type, /direct.*Messdienst/);
    checked(change(x => x.costs[4].type = type));
}
const other = checked(change(x => x.costs[0].type = 'Sonstige Betriebskosten'));
assert.match(other.warnings.join(' '), /Mietvertrag einzeln/);

// Ein Cent bei drei gleich großen Wohnungen: identische Reste, stabile ID-Reihenfolge.
const equal = {
    period: {from: '2024-02-29', to: '2024-02-29'},
    units: ['C', 'A', 'B'].map(id => ({id, areaHundredths: 3333})),
    tenancies: ['C', 'A', 'B'].map(id => lease(id, id, '2024-02-29', '', 1, 0)),
    costs: [{id: 'F', type: 1, key: 'area', cents: 1}]
};
for (const cents of [1, 2, 4, 101, Number.MAX_SAFE_INTEGER]) {
    equal.costs[0].cents = cents;
    const result = checked(equal);
    assert.equal(result.deadline, '2025-02-28');
    assert.equal(result.tenancies.find(t => t.id === 'A').totalCents, Math.ceil(cents / 3));
    equal.units.reverse();
    equal.tenancies.reverse();
    const reordered = checked(equal);
    for (const t of result.tenancies) {
        assert.equal(reordered.tenancies.find(other => other.id === t.id).totalCents, t.totalCents);
    }
}
assert.equal(checked({...equal, tenancies: []}).landlord.totalCents, Number.MAX_SAFE_INTEGER);
assert.equal(checked({...equal, period: {from: '2024-02-29', to: '2025-02-28'}}).deadline, '2026-02-28');
assert.ok(calculate({...equal, period: {from: '2024-02-29', to: '2025-03-01'}}).errors.length);
const zero = {id: 'V', type: 2, key: 'consumption', cents: 1, shares: {tenancies: {A: 0, B: 0, C: 0}}};
assert.match(calculate({...equal, costs: [zero]}).errors.join(), /Gesamtgewicht/);
zero.shares.tenancies.A = 1e-7;
assert.equal(checked({...equal, costs: [zero]}).tenancies.find(t => t.id === 'A').totalCents, 1);
assert.ok(calculate(null).errors.length);
console.log('Betriebskosten: Beispielhaus, alle Schlüssel, Fristen, Restcent und Eingabefehler geprüft.');

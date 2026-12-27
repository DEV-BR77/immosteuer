'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../dist/js/rent-matching.js'), 'utf8');
const api = vm.runInNewContext(source + '\n({expectedRent, matchRent})');
const expectedRent = input => structuredClone(api.expectedRent(input));
const matchRent = input => structuredClone(api.matchRent(input));
const from = '2024-01-01';
const to = '2024-12-31';
const coverage = [{account: 'TEST', from, to}];

function contract(id, name, coldCents) {
    return {id, names: [name], unitLabel: 'Testwohnung ' + id, from, to: '', dueDay: 3,
        terms: [{from, coldCents, prepaidCents: 10000}], knownPayers: []};
}

function payment(id, date, party, cents, label, reference = '') {
    return {id, account: 'TEST', date, cents, label, party, reference};
}

function link(rowId, tenancyId, month, cents) {
    return {rowId, tenancyId, month, cents};
}

const a = contract('A', 'Fiktiva Prüfwölk', 50000);
a.terms.push({from: '2024-07-01', coldCents: 55000, prepaidCents: 10000});
const b = contract('B', 'Beispielspiel Testblüte', 60000);
const c = contract('C', 'Teststern Modellrot', 70000);
const tenants = [a, b, c];
function data(tenancies = tenants) {
    return {tenancies, expected: expectedRent({tenancies, from, to}), coverage, today: to, rows: [], confirmed: []};
}
function month(result, id, key) {
    return result.months.find(item => item.tenancyId === id && item.month === key);
}
function ok(input) {
    const snapshot = structuredClone(input);
    const result = matchRent(input);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(input, snapshot);
    return result;
}

// Beispieljahr: A zahlt ab Juli 650 statt 600 Euro, B im Mai in zwei Teilen,
// C erhält im November eine Rücklastschrift auf den bestätigten Oktober-Eingang.
const year = data();
for (let n = 1; n <= 12; n++) {
    const key = '2024-' + String(n).padStart(2, '0');
    for (const t of tenants) {
        const cents = t === a ? (n < 7 ? 60000 : 65000) : t === b ? 70000 : 80000;
        const amounts = t === b && n === 5 ? [20000, 50000] : [cents];
        for (const part of amounts) {
            const id = t.id + key + '-' + part;
            year.rows.push(payment(id, key + '-02', t.names[0], part, 'Miete ' + key, id));
            if (!(t === b && n === 5 && part === 50000)) year.confirmed.push(link(id, t.id, key, part));
        }
    }
}
year.rows.push(payment('R', '2024-11-04', c.names[0], -80000, 'Rücklastschrift', 'C2024-10-80000'));
const report = ok(year);
assert.equal(report.months.length, 36);
assert.equal(report.months.reduce((sum, item) => sum + item.expectedCents, 0), 750000 + 840000 + 960000);
assert.equal(month(report, 'A', '2024-06').expectedCents, 60000);
assert.equal(month(report, 'A', '2024-07').expectedCents, 65000);
assert.equal(report.suggestions.length, 2);
const may = month(report, 'B', '2024-05');
assert.equal(may.confirmedCents, 20000);
assert.equal(may.suggestedCents, 50000);
assert.equal(may.openCents, 50000);
assert.equal(may.status, 'offen');
const october = month(report, 'C', '2024-10');
assert.equal(october.confirmedCents, 80000);
assert.equal(october.suggestedCents, -80000);
assert.equal(october.openIfConfirmedCents, 80000);
assert.equal(october.status, 'prüfen');
assert.equal(report.months.filter(m => m.status === 'bezahlt').length, 34);
assert.deepEqual(ok({...year, rows: [...year.rows].reverse()}), report);
const approved = ok({...year, confirmed: [...year.confirmed, ...report.suggestions]});
assert.equal(approved.suggestions.length, 0);
assert.equal(month(approved, 'B', '2024-05').status, 'bezahlt');
assert.equal(month(approved, 'C', '2024-10').status, 'offen');

const basic = data();
const row = payment('1', '2024-02-02', 'PRUEFWOELK, fiktiva', 60000, 'Miete März 2024');
function single(changes, overrides = {}) {
    return ok({...basic, ...overrides, rows: [{...row, ...changes}]});
}
const march = single({});
assert.equal(march.suggestions[0].confidence, 'sicher');
assert.equal(march.suggestions[0].month, '2024-03');
assert.match(march.suggestions[0].reason, /Zahler/);
assert.equal(month(march, 'A', '2024-03').confirmedCents, 0);
assert.equal(month(march, 'A', '2024-03').openCents, 60000);
assert.equal(month(march, 'A', '2024-03').status, 'offen');
for (const label of ['Miete 03/2024', 'Miete 03.24', 'Miete 2024-03', 'Miete Maerz']) {
    assert.equal(single({label}).suggestions[0].month, '2024-03');
}
assert.equal(single({label: 'Miete'}).suggestions[0].month, '2024-02');
assert.equal(single({label: 'Miete', date: '2024-02-27'}).suggestions[0].confidence, 'prüfen');
for (const cents of [30000, 65000]) {
    const result = single({cents});
    assert.equal(result.suggestions[0].cents, cents);
    assert.equal(result.suggestions[0].confidence, 'prüfen');
}
const excess = single({cents: 65000}, {confirmed: [link('1', 'A', '2024-03', 65000)]});
assert.equal(month(excess, 'A', '2024-03').overpaidCents, 5000);
assert.equal(month(excess, 'A', '2024-03').status, 'überzahlt');
const combined = single({cents: 125000, label: 'Miete Juni und Juli 2024'});
const turn = {...data([a]), expected: expectedRent({tenancies: [a], from: '2024-12', to: '2025-01'})};
for (const label of ['Miete Dezember und Januar 2025', 'Miete 12/2024-01/2025', 'Miete 12/24-01/25']) {
    const across = single({date: '2024-12-30', cents: 130000, label}, turn);
    assert.deepEqual(across.suggestions.map(s => s.month), ['2024-12', '2025-01'], label);
}
const dec = {...row, date: '2024-12-02', cents: 65000, label: 'Miete Dezember 2024'};
const early = ok({...turn, rows: [dec, {...dec, id: '2', label: 'Miete', date: '2024-12-31'}],
    confirmed: [link('1', 'A', '2024-12', 65000)]});
assert.equal(early.suggestions[0].month, '2025-01');
assert.equal(early.suggestions[0].confidence, 'prüfen');
assert.deepEqual(combined.suggestions.map(s => [s.month, s.cents]), [['2024-06', 60000], ['2024-07', 65000]]);
assert.equal(single({cents: 180000, label: 'Miete Januar bis März 2024'}).suggestions.length, 3);
assert.equal(single({cents: 65000, label: 'Miete Juni und Juli 2024'}).unclear.length, 1);
const part = single({cents: 125000, label: 'Miete Juni und Juli 2024'}, {confirmed: [link('1', 'A', '2024-06', 60000)]});
assert.equal(part.suggestions.length, 1);
assert.equal(part.suggestions[0].cents, 65000);
const double = ok({...basic, rows: [row, {...row, id: '2'}]});
assert.ok(double.suggestions.every(s => s.confidence === 'prüfen'));
assert.equal(month(double, 'A', '2024-03').suggestedCents, 120000);

for (const label of ['Kaution', 'Mietkaution', 'Nebenkosten-Nachzahlung', 'Betriebskostenabrechnung',
    'Rechnung 03/2024', 'Geschenk', 'Strom', 'Miete 13/2024']) {
    const result = single({label});
    assert.equal(result.suggestions.length, 0, label);
    assert.ok(result.unclear[0].reason);
}
for (const label of ['Miete + NK', 'Miete inkl. Nebenkosten März 2024', 'Miete und Betriebskosten']) {
    assert.equal(single({label}).suggestions[0].confidence, 'sicher', label);
}
assert.equal(single({label: 'Miete Nebenkostenabrechnung 2023'}).suggestions.length, 0);
assert.equal(single({label: 'Dauerauftrag'}).suggestions[0].confidence, 'prüfen');
assert.equal(single({label: 'Dauerauftrag', cents: 5000}).suggestions.length, 0);
assert.equal(single({party: 'Dr. Fiktiva und Max Prüfwölk', label: 'Miete'}).suggestions[0].confidence, 'prüfen');
assert.equal(single({party: 'TEST-UNBEKANNT', label: 'Miete'}).suggestions.length, 0);
const third = {party: 'Test-Jobcenter', label: 'Miete Fiktiva Prüfwölk März 2024'};
assert.equal(single(third).suggestions[0].confidence, 'prüfen');
assert.equal(single({...third, label: 'Miete Testwohnung A'}).suggestions[0].confidence, 'prüfen');
const known = data([{...a, knownPayers: [third.party]}]);
assert.equal(single({party: third.party}, known).suggestions[0].confidence, 'sicher');
const shared = data([a, {...b, names: a.names}]);
assert.equal(single({}, shared).unclear.length, 1);
assert.equal(single({label: 'Miete Testwohnung A'}, shared).suggestions[0].confidence, 'prüfen');

const reverse = {...row, id: 'R', cents: -60000, label: 'Ruecklastschrift März', date: '2024-04-02'};
const pending = ok({...basic, rows: [reverse, row]});
assert.equal(pending.suggestions.length, 2);
assert.equal(month(pending, 'A', '2024-03').suggestedCents, 0);
assert.equal(single(reverse).unclear.length, 1);
assert.equal(ok({...basic, rows: [row, {...reverse, account: 'ANDERES'}]}).unclear.length, 1);
assert.equal(ok({...basic, rows: [row, {...row, id: '2'}, reverse]}).unclear.length, 1);
const recurring = ok({...basic, rows: [row, {...row, label: 'Miete Februar', id: '2'}, reverse]});
assert.equal(recurring.suggestions.find(s => s.rowId === 'R').month, '2024-03');
assert.equal(recurring.suggestions.find(s => s.rowId === 'R').returnOf, '1');
assert.equal(month(recurring, 'A', '2024-02').suggestedCents, 60000);
const bundle = {...row, label: 'Miete Januar und Februar 2024', cents: 120000, reference: 'TEST-REF'};
const bundleReturn = {...reverse, label: 'Rücklastschrift TEST-REF', party: '', cents: -120000};
const splitLinks = [link('1', 'A', '2024-02', 60000), link('1', 'A', '2024-01', 60000)];
const splitReturn = ok({...basic, rows: [bundleReturn, bundle], confirmed: splitLinks});
assert.deepEqual(splitReturn.suggestions.map(s => [s.month, s.cents]), [['2024-01', -60000], ['2024-02', -60000]]);
assert.deepEqual(ok({...basic, rows: [bundle, bundleReturn], confirmed: [...splitLinks].reverse()}), splitReturn);
const manual = single({label: 'Kaution'}, {confirmed: [link('1', 'B', '2024-01', 60000)]});
assert.equal(month(manual, 'B', '2024-01').confirmedCents, 60000);
assert.equal(manual.suggestions.length, 0);

function status(today, ranges) {
    return month(ok({...basic, today, coverage: ranges}), 'A', '2024-02').status;
}
const range = (start, end, account = 'TEST') => ({account, from: '2024-02-' + start, to: '2024-02-' + end});
assert.equal(status('2024-02-03', []), 'noch nicht fällig');
assert.equal(status('2024-02-04', []), 'Kontoauszug fehlt');
assert.equal(status('2024-02-04', [range('01', '04')]), 'offen');
assert.equal(status(to, [range('01', '10'), range('12', '29')]), 'Kontoauszug fehlt');
assert.equal(status(to, [range('01', '10'), range('11', '29', 'Z')]), 'Kontoauszug fehlt');
assert.equal(status(to, [range('11', '29'), range('01', '10')]), 'offen');
assert.equal(status(to, [range('01', '28')]), 'Kontoauszug fehlt');

const partial = {...a, from: '2024-01-11', to: '2024-09-10'};
const short = ok(data([partial]));
assert.equal(short.months.length, 9);
for (const item of [short.months[0], short.months[8]]) {
    assert.equal(item.status, 'prüfen');
    assert.equal(item.expectedCents, null);
    assert.equal(item.openCents, null);
    assert.ok(item.reason);
}
const mid = data([{...b, terms: [...b.terms, {from: '2024-03-15', coldCents: 65000, prepaidCents: 10000}]}]);
assert.equal(mid.expected[2].expectedCents, null);
assert.equal(mid.expected[3].expectedCents, 75000);
assert.equal(data([{...b, dueDay: 31}]).expected[1].status, 'prüfen');
assert.deepEqual(data([{...a, terms: [...a.terms].reverse()}]).expected, data([a]).expected);
for (const change of [{terms: []}, {dueDay: 0}, {names: []}, {from: '2024-02-30'}, {to: '2023-01-01'},
    {terms: [a.terms[1]]}, {terms: [b.terms[0], b.terms[0]]}, {terms: [{...b.terms[0], coldCents: 1.1}]}]) {
    assert.throws(() => data([{...b, ...change}]));
}
for (const overrides of [
    {today: undefined}, {rows: [row, row]}, {rows: [{...row, cents: 1.1}]}, {coverage: [{account: 'X', from: to, to: from}]},
    {confirmed: [link('1', 'A', '2024-03', 65000)]}, {confirmed: [link('x', 'A', '2024-03', 1)]},
    {confirmed: [link('1', 'A', '2024-03', -1)]}, {expected: basic.expected.slice(1)},
    {expected: basic.expected.map(m => ({...m, expectedCents: 1}))}
]) {
    const result = matchRent({...basic, rows: [row], ...overrides});
    assert.ok(result.errors.length);
    assert.deepEqual(result.months, []);
    assert.deepEqual(result.suggestions, []);
}

const many = Array.from({length: 200}, (_, i) => contract(String(i), 'Testperson' + i, 50000));
const bulk = data(many);
bulk.rows = Array.from({length: 10000}, (_, i) =>
    payment(String(i), '2024-' + String(i % 12 + 1).padStart(2, '0') + '-02',
        many[i % many.length].names[0], 60000, 'Miete'));
const start = performance.now();
const result = api.matchRent(bulk);
const elapsed = Math.round(performance.now() - start);
assert.equal(result.errors.length, 0);
assert.equal(result.months.length, 2400);
assert.equal(result.suggestions.length, 10000);
console.log('Mietabgleich bestanden. 10.000 Bewegungen und 200 Verträge in ' + elapsed + ' ms.');

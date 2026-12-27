'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../dist/js/bank-formats.js'), 'utf8');
const read = vm.runInNewContext(source + '\nreadBankFile', {TextDecoder, Uint8Array});
const parse = input => structuredClone(read(typeof input === 'string' ? Buffer.from(input) : input));
const sample = name => fs.readFileSync(path.join(__dirname, 'bank-samples', name + '.csv'), 'utf8');
const expected = (party = 'TEST-A', label = 'Test', cents = -123456, reference = '') =>
    ({date: '2024-02-29', cents, label, party, reference});

const samples = [
    ['consorsbank', 'Consorsbank', expected()],
    ['targobank', 'TARGOBANK', expected(''), expected('', 'Test', 123456)],
    ['trade-republic', 'Trade Republic', expected('TEST-A', 'Test', -123456, 'TEST-REF')],
    ['1822direkt', '1822direkt', expected('TEST-A', 'Test Teil 2')],
    ['sparkasse', 'Sparkasse', expected('TEST-A', 'Test; "A"\nTeil 2')],
    ['volksbank', 'Volksbank / Sparda-West / GLS', expected()],
    ['dkb', 'DKB', expected('TEST-A', 'Test', 123456), expected('TEST-B')],
    ['ing', 'ING', expected()],
    ['commerzbank', 'Commerzbank', expected('')],
    ['comdirect', 'comdirect', expected('')],
    ['postbank', 'Postbank', expected()],
    ['n26', 'N26', expected('TEST-A', 'Test, Teil 2')],
    ['bw', 'BW-Bank', expected()],
    ['deutsche', 'Deutsche Bank', expected(''), expected('', 'Test', 123456)],
    ['hvb', 'HypoVereinsbank', expected()],
    ['c24', 'C24', expected()],
    ['vw', 'VW Bank', expected('')],
    ['vivid', 'Vivid', expected()],
    ['finom', 'Finom', expected('TEST-A', 'Test', -123456, 'TEST-REF')],
    ['revolut', 'Revolut', expected('')],
    ['apo', 'apoBank', expected('TEST-A', 'Test Teil 2')],
    ['santander', 'Santander', expected('', 'Test Teil 2')],
    ['standard', 'CSV', expected('', 'Test', -123456, 'TEST-REF')]
];
for (const [file, format, ...rows] of samples) {
    const input = sample(file).replace(/\r\n/g, '\n');
    for (const data of [input, '\uFEFF' + input.replace(/\n/g, '\r\n')]) {
        assert.deepEqual(parse(data), {format, rows, errors: []}, file);
    }
}

for (const [format, header, line] of [
    ['DKB', 'Buchungstag;Wertstellung;Auftraggeber / Beguenstigter;Verwendungszweck;Betrag (EUR)', '29.02.24;01.03.24;TEST-A;Test;-1234,56'],
    ['Postbank', 'Buchungstag;Wertstellung;Umsatzart;Buchungsdetails;Auftraggeber;Empfänger;Betrag (€)', '29.02.24;01.03.24;;Test;EIGEN;TEST-A;-1234,56'],
    ['Volksbank', 'Buchungstag;Wertstellung;Auftraggeber/Empfänger;VWZ1;VWZ2;Betrag;Währung', '29.02.24;01.03.24;TEST-A;Test;;-1234,56;EUR'],
    ['ING', 'Buchung;Auftraggeber/Empfänger;Verwendungszweck;Betrag;Währung;Saldo;Währung', '29.02.24;TEST-A;Test;-1234,56;EUR;0;EUR']
]) {
    assert.deepEqual(parse(header + '\n' + line), {format, rows: [expected()], errors: []});
}

const header = 'Buchungstag;Verwendungszweck;Betrag;Währung\n';
assert.deepEqual(parse(sample('n26').replace('Partner Name', 'Payee')), parse(sample('n26')));
assert.deepEqual(parse(sample('volksbank').replace('Waehrung', 'Währung')), parse(sample('volksbank')));
assert.deepEqual(parse('Booking Date,Description,Amount,Currency,Transaction ID\n2024-02-29,Test,-1234.56,EUR,TX-1'),
    {format: 'CSV', rows: [expected('', 'Test', -123456, 'TX-1')], errors: []});
assert.deepEqual(parse('Buchungsdatum;Beschreibung;Betrag EUR;Empfänger\n29.02.24;Test;-1234,56;TEST-A').rows, [expected()]);
assert.deepEqual(parse('Buchungstag;Buchungstext;Verwendungszweck;Betrag\n29.02.24;Übertrag;Test;-1234,56').rows, [expected('')]);
const legacy = Buffer.from(header + '29.02.24;Prüfung \x80;-0,01;EUR', 'latin1');
assert.deepEqual(parse(legacy).rows, [expected('', 'Prüfung €', -1)]);
const multiple = parse('Konto;TEST\n\n' + header +
    '29.02.24;"A\nB";-0,29;EUR\n31.04.24;Test;2;EUR\n29.02.24;C;+2;EUR');
assert.deepEqual(multiple.rows, [expected('', 'A\nB', -29), expected('', 'C', 200)]);
assert.match(multiple.errors[0], /^Zeile 6: .*Buchungstag/);

function rejects(input, reason) {
    const result = parse(input);
    assert.deepEqual(result.rows, []);
    assert.ok(result.errors.length);
    assert.match(result.errors[0], reason);
}
const tr = sample('trade-republic');
assert.deepEqual(parse(tr.replace('-1234.56', '-1234.560000')), parse(tr));
rejects(tr.replace('-1234.56', '-1234.560001'), /Betrag/);
assert.deepEqual(parse(tr.replaceAll(';', ',').replace('value_date,', '').replaceAll('2024-03-01,', '')), parse(tr));
rejects(tr.replace('-1234.56;;;EUR', '-1234.56;;-2;EUR'), /Zeile 2: .*Steuer/);
rejects(tr.replace('-1234.56;;;EUR', '-1234.56;-1;;EUR'), /Gebühren/);
rejects(tr.replace('CASH', 'UNBEKANNT'), /Kategorie/i);
rejects(tr.replace('payment_reference', ''), /Überschriften/);
rejects(tr.replace('EUR;;;;', 'EUR;;USD;;'), /EUR/);
rejects(sample('consorsbank').replace('-1.234,56;EUR', '-1.234,56;CHF'), /Zeile 7: .*EUR/);
const targo = sample('targobank').split(/\r?\n/)[0];
rejects(targo.replace('-1234,56;', '-1234,56;2'), /Soll und Haben/);
rejects(targo.replace('-1234,56', '1.234'), /eindeutig/);
rejects(targo.replace('29.02.2024', '31.02.2024'), /Buchungstag/);
rejects(targo.replace('DE00000000000000000000', 'TEST'), /Überschriften/);
assert.deepEqual(parse(targo.replace(';;;;', ';;;')).rows, [expected('')]);
assert.deepEqual(parse(targo.replace(';;;;', ';;;;;')).rows, [expected('')]);
for (const amount of ['1.234', '1,234', '12.34,56', '1,234.56', '', '1e3', '--1', '0', '90071992547409.92']) {
    rejects(header + '29.02.24;Test;' + amount + ';EUR', /^Zeile 2: .*betrag/i);
}
for (const day of ['29.02.23', '31.04.2024', '2024-02-30', '00.01.24', '01.13.24', '']) {
    rejects(header + day + ';Test;2;EUR', /Buchungstag/);
}
rejects(sample('ing').replace('-1234,56;EUR', '-1234,56;USD'), /EUR/);
rejects(sample('n26').replace('-1234.56,,,', '-1234.56,99,USD,1'), /EUR/);
rejects(sample('revolut').replace(',0,EUR,COMPLETED', ',2,EUR,COMPLETED'), /Gebühren/);
rejects(header + '29.02.24;Test;1;', /EUR/);
rejects('Buchungstag;Verwendungszweck;Betrag;Soll;Haben\n29.02.24;Test;3;2;', /widerspricht/);
rejects('Datum;Verwendungszweck;Betrag;Währung;Währung\n29.02.24;Test;1;USD;EUR', /Währung/);
rejects(header + '29.02.24;"Test;1;EUR', /Anführungszeichen/);
rejects(header + '29.02.24;Test;1;23;EUR', /Spaltenzahl/);
rejects('Buchungstag;Verwendungszweck;Betrag;Betrag\n29.02.24;Test;1;2', /mehrdeutig/);
const split = 'Buchungstag;Verwendungszweck;Soll;Haben\n29.02.24;Test;';
for (const values of ['1;2', ';', ';-2', '+2;']) rejects(split + values, /Soll/);
const marked = 'Buchungstag;Verwendungszweck;Betrag;S/H\n29.02.24;Test;';
for (const values of ['1;X', '1;', '-1;H', '+1;S']) rejects(marked + values, /Soll/);
assert.equal(parse(marked + '1;H').rows[0].cents, 100);
assert.equal(parse(marked + '1;S').rows[0].cents, -100);
const skipped = parse(header + 'Anfangssaldo;0\n;Saldo;12;EUR\nKontostand vom 02.03.24;9\n29.02.24;Saldoausgleich;2;EUR');
assert.deepEqual(skipped, {format: 'CSV', rows: [expected('', 'Saldoausgleich', 200)], errors: []});
for (const input of ['', 'Valuta;Betrag;Verwendungszweck\n29.02.24;1;Test', 'Test,Text']) {
    assert.equal(parse(input).format, 'Unbekannt');
    rejects(input, /Überschriften/);
}
rejects(Uint8Array.of(239, 187, 191, 255), /UTF-8/);
rejects(new Uint8Array(8 * 1024 * 1024 + 1), /8 MB/);
const fullSize = Buffer.from(header + '29.02.24;Test;-1234,56;EUR\n');
const padded = Buffer.alloc(8 * 1024 * 1024, 32);
fullSize.copy(padded);
assert.deepEqual(parse(padded).rows, [expected('')]);
const limit = header + '29.02.24;Test;1;EUR\n'.repeat(9999);
assert.equal(parse(limit).rows.length, 9999);
rejects(limit + '29.02.24;Test;1;EUR', /10.000 Zeilen/);
console.log('Bankformate: ' + samples.length + ' Beispieldateien, Varianten und Fehlerfälle bestanden.');

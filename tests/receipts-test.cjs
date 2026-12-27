// Erfundene Belege: Erkennen, Merken und Wiedererkennen ohne Vorlagenauswahl.
const vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const nodes=new Map(),get=x=>{if(!nodes.has(x))nodes.set(x,{innerHTML:'',textContent:'',value:'',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},querySelector(){return get('child')},querySelectorAll(){return []},show(){},close(){}});return nodes.get(x)};
const context={console,crypto,document:{querySelector:get,addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},window:{scrollTo(){}},location:{protocol:'file:',hostname:''},Intl,Date,setTimeout,clearTimeout,structuredClone,URL,Blob};
vm.createContext(context);require('./load-app.cjs').loadApp(context);
const run=s=>vm.runInContext(s,context),call=(fn,...args)=>JSON.parse(run(`JSON.stringify(${fn}(${args.map(a=>JSON.stringify(a)).join(',')})??null)`));
run(`data=emptyPortfolio();data.master={Vermieter:[{'Name / Firma':'Muster Vermietung GmbH','USt-IdNr. (optional)':'DE999999999'}]}`);
const save=(text,fields,type='Rechnung')=>{const doc={id:crypto.randomUUID(),type,fields:Object.entries(fields).map(([name,value])=>({name,value}))};run(`rememberReceipt(${JSON.stringify(doc)},${JSON.stringify(text)})`)};

const bau=(nr,date,net,tax,gross)=>`Nordlicht Baustoffe GmbH\nHafenweg 3\nMuster Vermietung GmbH\nTestweg 1\nVorgang ${nr} vom ${date}\nKunde 4711\nPosition Farbe Bosch\nWarenwert Steuer Endsumme\n${net} ${tax} ${gross}\nNordlicht Baustoffe GmbH HRB 1234 USt-IdNr. DE123456789 www.nordlicht-bau.example`;
// Erster Beleg: Firma erkannt, die eigene Firma nicht vorgeschlagen, unübliche Beschriftungen bleiben leer.
let first=call('readReceipt',bau('N-2026/17','03.02.2026','100,00','19,00','119,00'));
assert.strictEqual(first.fields.Lieferant,'Nordlicht Baustoffe GmbH');assert(!first.fields.Rechnungsnummer);
assert.deepStrictEqual(['Datum','Netto','Umsatzsteuer','Brutto'].map(k=>first.fields[k]),['03.02.2026','100,00','19,00','119,00']);
assert(!call('readReceipt','Angebot 10,00 20,00 01.01.2026 02.01.2026').fields.Brutto);
save(bau('N-2026/17','03.02.2026','100,00','19,00','119,00'),{Lieferant:'Nordlicht Baustoffe GmbH',Rechnungsnummer:'N-2026/17',Datum:'03.02.2026',Netto:'100,00',Umsatzsteuer:'19,00',Brutto:'119,00 €'});
// Zweiter Beleg: alles ohne Auswahl.
let second=call('readReceipt',bau('N-2026/88','14.05.2026','1.200,50','228,10','1.428,60'));
assert.deepStrictEqual(['Lieferant','Rechnungsnummer','Datum','Netto','Umsatzsteuer','Brutto'].map(k=>second.fields[k]),['Nordlicht Baustoffe GmbH','N-2026/88','14.05.2026','1.200,50','228,10','1.428,60']);
// Beträge ohne Rechenprobe (steuerfrei) werden über die Beschriftung gemerkt.
const fee=(nr,sum)=>`Grundbuch Beispiel eG\nAktenzeichen ${nr}\nGebühr laut Tabelle ${sum}\nZahlbar bis 01.03.2026, erstellt 01.02.2026`;
save(fee('G 1','55,00'),{Lieferant:'Grundbuch Beispiel eG',Brutto:'55,00',Datum:'01.02.2026'});
const again=call('readReceipt',fee('G 2','77,50').replace('01.02.2026','05.02.2026'));assert.strictEqual(again.fields.Brutto,'77,50');assert.strictEqual(again.fields.Datum,'05.02.2026');
// Eine spätere Korrektur ersetzt die gemerkte Stelle.
const moved='Nordlicht Baustoffe GmbH\nBelegkennung: X-55\nVorgang intern 9\nwww.nordlicht-bau.example';
save(moved,{Lieferant:'Nordlicht Baustoffe GmbH',Rechnungsnummer:'X-55'});
assert.strictEqual(call('readReceipt',moved.replace('X-55','X-77')).fields.Rechnungsnummer,'X-77');

// Andere Firma mit denselben eigenen Angaben und einer bekannten Marke in der Artikelliste wird nicht verwechselt.
save('Bosch\nBeleg 12',{Lieferant:'Bosch'});
const other='Sonnenhof Elektro KG\nIhre Kundennummer 5\nDE123456789\nPosition Bosch\nSonnenhof Elektro KG';
assert.strictEqual(call('readReceipt',other).supplier,null);assert.strictEqual(call('readReceipt',other).fields.Lieferant,'Sonnenhof Elektro KG');
save(other,{Lieferant:'Sonnenhof Elektro KG'});assert(!run(`data.suppliers.some(s=>s.keys.includes('ust:de123456789'))`));
assert.strictEqual(call('readReceipt',bau('N-1','01.01.2026','1,00','0,19','1,19')).supplier.name,'Nordlicht Baustoffe GmbH');
// Eigene Umsatzsteuernummer ist kein Merkmal.
assert.deepStrictEqual(call('supplierKeys','Kunde DE 999 999 999, info@gmail.com'),[]);

// Beschriftung gehört nicht zum Wert.
for(const [name,raw,value] of [['Auftragsnummer','Auftragsnummer: 3333344444','3333344444'],['Rechnungsnummer','Rechnungs-Nr. RE-12','RE-12'],['Brutto','Summe EUR 1.234,56','1.234,56'],['Datum','Rechnungsdatum: 02.01.2026','02.01.2026'],['Lieferant','Firma: Max Muster','Max Muster'],['Rechnungsnummer','2026-1042','2026-1042'],['Rechnungsnummer','Vorgang N-2026/17 vom 03.02.2026','N-2026/17']])assert.strictEqual(call('cleanFieldValue',name,raw),value,raw);

// Frühere Vorlage gilt weiter, wenn ihr Name im Beleg steht.
run(`data.templates=[{id:'t',name:'Alte Druckerei',type:'Rechnung',fields:[{name:'Brutto',box:{page:1,x:0,y:0,w:1,h:1}},{name:'Netto',box:null}]}]`);
assert.deepStrictEqual(Object.keys(call('readReceipt','Alte Druckerei Musterstadt').boxes),['Brutto']);

// Buchungsvorschlag nur, wenn die letzten Buchungen übereinstimmen.
run(`data.entries=[{date:'2026-01-01',kind:'Ausgabe',category:'Reparatur',object:'a',supplier:'Nordlicht Baustoffe',amount:1},{date:'2026-02-01',kind:'Ausgabe',category:'Reparatur',object:'b',supplier:'Nordlicht Baustoffe GmbH',amount:1}]`);
const hint=call('bookingSuggestion','Nordlicht Baustoffe GmbH');assert.strictEqual(hint.category,'Reparatur');assert.strictEqual(hint.object,'');assert.deepStrictEqual(call('bookingSuggestion','Unbekannt'),{});
// Doppelter Beleg.
run(`data.docs=[{id:'1',fields:[{name:'Rechnungsnummer',value:'N-1'},{name:'Lieferant',value:'Nordlicht Baustoffe GmbH'}]}]`);
assert.strictEqual(call('duplicateReceipt',{id:'2',fields:[{name:'Rechnungsnummer',value:'n-1'},{name:'Lieferant',value:'Nordlicht Baustoffe'}]}).id,'1');
console.log('receipt recognition, learning and booking suggestion checks passed');

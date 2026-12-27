const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('assert');const nodes=new Map();const get=x=>{if(!nodes.has(x))nodes.set(x,{innerHTML:'',textContent:'',value:'',style:{},classList:{add(){},remove(){}},addEventListener(){},querySelector(){return get('child')},querySelectorAll(){return []},focus(){},showModal(){this.open=true},show(){this.open=true},close(){this.open=false}});return nodes.get(x)};let context={console,crypto,document:{querySelector:get,addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},window:{scrollTo(){}},location:{protocol:'file:',hostname:''},Intl,Date,setTimeout,clearTimeout,queueMicrotask,CSS:{escape:x=>x},FormData:class{constructor(rows){this.rows=rows}get(k){return this.rows.find(r=>r[0]===k)?.[1]}[Symbol.iterator](){return this.rows[Symbol.iterator]()}},structuredClone,URL,Blob,TextEncoder,TextDecoder,Uint8Array};vm.createContext(context);require('./load-app.cjs').loadApp(context);
const evalJS=s=>vm.runInContext(s,context);evalJS(`page='Häuser';render()`);assert(get('#objectsRows').innerHTML.includes('<table>'));assert(get('#objectsCount').textContent==='8 Häuser · 32 Wohnungen');
evalJS(`data.docs=[{id:'one',name:'Z-Rechnung',type:'Rechnung',object:'a',fields:[{name:'Datum',value:'03.02.2026'}]},{id:'two',name:'A-Bescheid',type:'Steuerbescheid',object:'b',date:'2027-01-02',fields:[]}];page='Dokumente';render()`);assert.strictEqual(get('#archiveCount').textContent,'2 Dokumente');
const pick=(key,name,value)=>get(`#${key}Bar`).onchange({target:{value,dataset:{pick:name}}}),find=(key,value)=>get(`#${key}Bar`).oninput({target:{type:'search',value}}),rowsOf=key=>get(`#${key}Rows`).innerHTML;
pick('archive','period','custom');pick('archive','from','2026-02-01');pick('archive','to','2026-02-28');assert(rowsOf('archive').includes('Z-Rechnung')&&!rowsOf('archive').includes('A-Bescheid'));
const clear=(key,name)=>get(`#${key}Bar`).onclick({target:{closest:()=>({dataset:{clear:name}})}});clear('archive','period');assert.strictEqual(get('#archiveCount').textContent,'2 Dokumente');
get('#archiveRows').onclick({target:{closest:()=>({dataset:{sort:'name'}})}});assert(rowsOf('archive').indexOf('A-Bescheid')<rowsOf('archive').indexOf('Z-Rechnung'));

// Buchungen: Zeitraum, Suche über alle Spalten auch mit deutschem Datum und Betrag, Filter, Bearbeiten.
evalJS(`data=emptyPortfolio();data.objects=[{id:'a',name:'Lindenweg 1',units:['EG']},{id:'b',name:'Haus 2',units:[]}];data.entries=[{id:'1',date:'2026-12-01',kind:'Einnahme',object:'a',unit:'EG',category:'Kaltmiete',label:'Miete',amount:1650},{id:'2',date:'2026-03-05',kind:'Ausgabe',object:'b',unit:'',category:'Reparaturen',label:'Dach',amount:200,supplier:'Meier'},{id:'3',date:'2025-05-05',kind:'Ausgabe',object:'a',unit:'',category:'Reparaturen',label:'Alt',amount:5}];data.bankRows=[{id:'r',date:'2026-12-02',entryId:'1',cents:165000,label:'',party:'',account:'K'}];go('Buchungen')`);
const count=()=>get('#bookingsCount').textContent.replace(/\s/g,' ');
assert.strictEqual(count(),'3 Buchungen · 1.445,00 €');assert(get('#bookingsBar').innerHTML.includes('>2025<')&&!get('#bookingsBar').innerHTML.includes('Alle Zeiträume'));assert(!get('#bookingsBar').innerHTML.includes('data-pick="unit"'));assert(rowsOf('bookings').includes('01.12.2026')&&rowsOf('bookings').indexOf('Miete')<rowsOf('bookings').indexOf('Dach'));
find('bookings','1.650,00 linden');assert(count().startsWith('1 '));find('bookings','05.03.2026');assert(rowsOf('bookings').includes('Dach'));find('bookings','meier');assert(count().startsWith('1 '));find('bookings','');
pick('bookings','object','b');assert(rowsOf('bookings').includes('Dach')&&count().startsWith('1 '));clear('bookings','object');pick('bookings','object','a');pick('bookings','unit','EG');assert(count().startsWith('1 '));clear('bookings','object');assert(count().startsWith('3 '),'without the house the flat filter is gone too');pick('bookings','period','2025');assert(rowsOf('bookings').includes('Alt'));clear('bookings','period');assert(count().startsWith('3 '));
evalJS(`entryUI('1')`);get('#modalform').onsubmit({preventDefault(){},target:[['date','2026-12-01'],['kind','Einnahme'],['object','a'],['unit','EG'],['category','Kaltmiete'],['vehicleId',''],['supplier',''],['label','Miete'],['amount','1700'],['docId','']]});
assert.strictEqual(evalJS('data.entries[0].amount'),1700);assert.strictEqual(evalJS('data.entries.length'),3);assert.strictEqual(evalJS('data.bankRows[0].entryId'),undefined);

// Jahr: nur bei Steuern wählbar; ohne Daten im laufenden Jahr bleibt das letzte Jahr sichtbar.
assert.strictEqual(get('#yearBox').innerHTML,'');evalJS(`go('Steuern sparen')`);assert(get('#yearBox').innerHTML.includes('2025'));evalJS(`year='2025';go('Fahrzeuge')`);assert.strictEqual(evalJS('year'),'2025');evalJS(`go('Übersicht')`);assert.strictEqual(evalJS('year'),'2026');
evalJS(`data.entries=data.entries.filter(e=>e.date<'2026');data.bankRows=[];go('Übersicht')`);assert.strictEqual(evalJS('year'),'2025');assert(get('#content').innerHTML.includes('Für 2026 ist noch nichts eingetragen'));evalJS(`listStates={};`.replace('listStates={}','for(const k in listStates)delete listStates[k]')+`go('Buchungen')`);assert(rowsOf('bookings').includes('Alt'));
evalJS(`data=makeDemo();go('Übersicht')`);
evalJS(`page='Assistent & Sprache';render()`);assert(get('#content').innerHTML.includes('KI-Modelle'));
assert(evalJS(`docDate({fields:[{name:'Datum',value:'1.2.2026'}]})`)==='2026-02-01');console.log('UI logic: compact object list, detail dialog, archive filters and sort, date parsing, settings markup OK. DOM mock, not browser rendering.');

const csvCheck=evalJS(`JSON.stringify((()=>{let p=parseCSV('Datum;Objekt;Einheit;Art;Betrag;Beschreibung\\n01.01.2026;CSV-Haus;WE 01;Einnahme;500,00;"Text; mit Semikolon"\\n01.01.2026;CSV-Haus;WE 01;Einnahme;500,00;"Text; mit Semikolon"');let r=analyzeCSV(p,{date:0,object:1,unit:2,kind:3,amount:4,label:5},true);return {valid:r.valid.length,dup:r.duplicate,errors:r.errors.length,newObjects:r.newObjects}})())`);assert.deepStrictEqual(JSON.parse(csvCheck),{valid:1,dup:1,errors:0,newObjects:1});
assert(evalJS(`localDataAnswer('Zeige Einnahmen für Lindenstraße 8').answer`).includes('Lindenstraße 8'));
assert.strictEqual(evalJS(`parseMoney('1.234,56 EUR')`),1234.56);console.log('CSV preview, duplicate prevention, direct data query and German amount conversion OK.');

const rentAnswer=JSON.parse(evalJS(`JSON.stringify(localDataAnswer('Wie hoch sind die Mieteinnahmen?'))`));
assert(rentAnswer.answer.includes('199.640'));assert(!rentAnswer.answer.includes('Ausgaben'));assert(!rentAnswer.answer.includes('Zahlungssaldo'));assert(!rentAnswer.speech.includes('Gewinn'));
const balanceAnswer=JSON.parse(evalJS(`JSON.stringify(localDataAnswer('Wie hoch ist der Zahlungssaldo?'))`));
assert(balanceAnswer.note.includes('Gewinn'));assert(!balanceAnswer.speech.includes('Gewinn'));
const monthlyAnswer=evalJS(`localDataAnswer('Wie hoch sind die Mieteinnahmen pro Monat?').answer`);assert(monthlyAnswer.includes('16.636,67'));
console.log('Targeted rental income, monthly average and separate balance notes OK.');

const ask=q=>JSON.parse(evalJS('JSON.stringify(localDataAnswer('+JSON.stringify(q)+'))'));
const grouped=ask('Wie hoch sind die Einnahmen pro Haus?');
assert.strictEqual(grouped.table.rows.length,8);
assert.strictEqual(grouped.table.rows.reduce((sum,r)=>sum+r.values[0],0),199640);
const same=ask('Wie hoch sind die Einnahmen dieses Jahr der einzelnen H\u00e4user?');
assert.deepStrictEqual(same.table.rows,grouped.table.rows);
const units=ask('Wie hoch sind die Mieteinnahmen je Wohnung?');
assert.strictEqual(units.table.rows.length,32);assert.strictEqual(units.table.rows.reduce((sum,r)=>sum+r.values[0],0),199640);
const monthlyGrouped=ask('Wie hoch sind die Mieteinnahmen pro Haus pro Monat?');
assert(Math.abs(monthlyGrouped.table.rows.reduce((sum,r)=>sum+r.values[0],0)-199640/12)<.01);
const one=ask('Wie hoch sind die Einnahmen je Wohnung f\u00fcr Lindenstra\u00dfe 8?');assert.strictEqual(one.table.rows.length,4);
evalJS(`aiState.answer=localDataAnswer('Wie hoch sind die Einnahmen pro Haus?');renderAIAnswer()`);assert(get('#aiAnswer').innerHTML.includes('<table>'));assert(get('#aiAnswer').innerHTML.includes('Lindenstra'));assert(!get('#aiSources').innerHTML.includes('Keine passenden Quellenausz'));
console.log('Eight houses, 32 units, monthly grouping, named object and grouped result markup OK.');

const garden=ask('Hier hoch sind die Einnahmen in der Gartenstra\u00dfe 3.');
assert(garden.answer.includes('23.120'));assert(!garden.answer.includes('199.640'));
const unknown=ask('Wie hoch sind die Einnahmen in der Gartenstra\u00dfe 30?');
assert(unknown.clarification);assert(!unknown.answer.includes('199.640'));
const spelling=ask('Wie hoch sind die Einnahmen in der Gartenstrasse 3?');assert(spelling.answer.includes('23.120'));
evalJS(`aiState.answer=null;aiState.busy=true;renderAIAnswer()`);assert(get('#aiAnswer').textContent.includes('verarbeitet'));evalJS(`aiState.busy=false`);
console.log('Transcription correction, exact address, unmatched address and new-request status OK.');

evalJS(`go('Häuser');openQuickAssistant()`);assert(get('#assistantDialog').open);assert(get('#assistantDialogBody').innerHTML.includes('id="aiQuestion"'));assert(!get('#assistantDialogBody').innerHTML.includes('id="voiceWhisper"'));
evalJS(`aiState.question='Wie hoch sind die Einnahmen pro Haus?';askAI()`);assert(get('#aiAnswer').innerHTML.includes('<table>'));
evalJS(`aiState.question='\u00d6ffne Dokumentenarchiv';askAI()`);assert(get('#assistantDialog').open,'assistant stays open on page change');assert.strictEqual(evalJS('page'),'Dokumente');assert(get('#aiPagePrompts').innerHTML.includes('noch nicht gebucht'));
assert(get('#assistantQuick').hidden);assert(get('#assistantDialogBody').innerHTML.includes('Aufnehmen'));assert(!get('#assistantDialogBody').innerHTML.includes('Whisper-Modell'));evalJS('closeQuickAssistant()');assert(!get('#assistantQuick').hidden);
evalJS(`go('Assistent & Sprache')`);assert(get('#content').innerHTML.includes('Antworten von selbst vorlesen'));evalJS(`go('Rechtsquellen')`);assert(get('#content').innerHTML.includes('Eigene Notiz hinzufügen'));
evalJS(`data.assistantPrefs={quick:false};updateQuickButton()`);assert(get('#assistantQuick').hidden);
evalJS(`data.assistantPrefs={quick:true};updateQuickButton()`);assert(!get('#assistantQuick').hidden);
console.log('Shared quick assistant, direct answer, navigation, preferences and separate settings OK.');

// Fictitious fixtures based on public field labels only; no original customer data.
const horn=JSON.parse(evalJS(`JSON.stringify(parseInvoiceFields('HORNBACH Baumarkt AG Auftragsdatum: 01.01.2020 Rechnungsdatum: 02.01.2020 Auslieferungs-Nr.: 1111122222 Lieferschein/Rechnung Auftrags Nr.: 3333344444 Summe EUR 119,00 geleistete Anzahlung EUR 119,00 Restbetrag EUR 0,00 Brutto Netto MwSt Betrag Summe Lieferschein EUR 119,00 100,00 19,00% 19,00 Verr. Zahlungen EUR -119,00 -100,00 19,00% -19,00'))`));
assert.strictEqual(horn.fields.Brutto,'119,00');assert.strictEqual(horn.fields.Netto,'100,00');assert.strictEqual(horn.fields.Umsatzsteuer,'19,00');assert.strictEqual(horn.fields.Restbetrag,'0,00');assert(!horn.fields.Rechnungsnummer);
const glo=JSON.parse(evalJS(`JSON.stringify(parseInvoiceFields('GLOBUS HITSELLER GMBH Beleg (399) ROS 5555555 Liefer-/Rechnungsdatum: 03.01.2020 Bestell-Nr.: X123456 Rechnungsbetrag Brutto 59,50 verrechnetes Guthaben / Vorabzahlung vom 02.01.2020 59,50 Rechnungsbetrag Netto 50,00 Im Endbetrag sind 19,00% Umsatzsteuer ( 9,50 EUR aus 59,50 EUR ) enthalten.'))`));
assert.strictEqual(glo.fields.Brutto,'59,50');assert.strictEqual(glo.fields.Netto,'50,00');assert.strictEqual(glo.fields.Umsatzsteuer,'9,50');assert.strictEqual(glo.fields.Belegnummer,'ROS 5555555');assert.strictEqual(glo.fields.Vorauszahlungsdatum,'02.01.2020');
const totals=JSON.parse(evalJS(`JSON.stringify(supplierTotals([{kind:'Ausgabe',amount:10,supplier:'Demo A'},{kind:'Ausgabe',amount:15,supplier:'demo a'},{kind:'Ausgabe',amount:600,supplier:'Demo A',planned:true},{kind:'Einnahme',amount:600,supplier:'Demo A'},{kind:'Ausgabe',amount:5}]))`));
assert.strictEqual(totals[0].total,25);assert.strictEqual(totals[0].count,2);assert.strictEqual(totals[1].total,5);
console.log('Vendor layouts, deposit vs invoice total, and confirmed supplier expense aggregation OK.');

const supplied=JSON.parse(evalJS(`JSON.stringify(analyzeCSV(parseCSV('Datum;Art;Betrag;Lieferant\\n01.06.2026;Ausgabe;10,00;Demo A'),{date:0,kind:1,amount:2,supplier:3},false).valid[0])`));
assert.strictEqual(supplied.supplier,'Demo A');

// User-confirmed dictionary: Unicode whole words, punctuation and literal replacement.
evalJS(`rememberVoiceCorrection('Mietnamen','Mieteinnahmen');rememberVoiceCorrection('Mietnamen pro','Mieteinnahmen je');rememberVoiceCorrection('C++','C und mehr')`);
assert.strictEqual(evalJS(`applyVoiceCorrections('Mietnamen pro Haus, MIETNAMEN; Vormietnamen; C++!')`),'Mieteinnahmen je Haus, Mieteinnahmen; Vormietnamen; C und mehr!');
evalJS(`rememberVoiceCorrection('Mieteinnahmen','Nicht erneut anwenden')`);
assert.strictEqual(evalJS(`applyVoiceCorrections('Mietnamen')`),'Mieteinnahmen');
assert.throws(()=>evalJS(`rememberVoiceCorrection('','x')`));
console.log('Explicit voice dictionary: Unicode boundaries, longest phrase, no cascading replacement OK.');

const bankInput='Buchungsdatum;Betrag;Verwendungszweck;Bankreferenz;Währung\n15.03.2026;-123,45;Test;R1;EUR\n16.03.2026;50,00;Test;R2;USD';const bank=JSON.parse(evalJS('JSON.stringify(parseBankFile(new TextEncoder().encode('+JSON.stringify(bankInput)+'),"Demo"))'));
assert.strictEqual(bank.rows.length,1);assert.strictEqual(bank.rows[0].cents,-12345);assert.strictEqual(bank.errors.length,1);
const duplicates=JSON.parse(evalJS(`JSON.stringify(classifyBankRows(${JSON.stringify(bank.rows)},${JSON.stringify(bank.rows)}))`));assert(duplicates[0].duplicate);
assert.throws(()=>evalJS(`bankCents('1.234')`));
const debitCredit=JSON.parse(evalJS(`JSON.stringify(parseBankFile(new TextEncoder().encode('Konto 1\\n\\nBuchungstag;Wert;Verwendungszweck;Soll;Haben;Währung\\n01.03.2026;01.03.2026;Miete;;850,00;EUR'),'Mietkonto'))`));
assert.strictEqual(debitCredit.format,'Deutsche Bank');assert.deepStrictEqual(debitCredit.rows,[{account:'Mietkonto',date:'2026-03-01',cents:85000,label:'Miete',party:'',reference:''}]);
console.log('Bank import: signed EUR, currency rejection, reference duplicate, ambiguous amounts rejected OK.');
// Legal archive print view: retain source attribution and escape untrusted text.
assert.strictEqual(evalJS("legalSourceUrl('javascript:alert(1)')"),'');
assert.strictEqual(evalJS("legalSourceUrl('https://user:pass@example.org/')"),'');
const printed=evalJS("legalPrintHTML({name:'QA <script>',legalMeta:{url:'https://example.org/source',topics:'Einkommensteuer; Pkw',ruleVersion:'QA-1',implementedAt:'2026-12-27'},generatedText:'<script>test</script>'})");
assert(printed.includes('href="https://example.org/source"'));
assert(printed.includes('QA-1')&&printed.includes('2026-12-27'));
assert(printed.includes('&lt;script&gt;test&lt;/script&gt;'));
assert(!printed.includes('<script>test</script>'));
console.log('Legal archive printable source attribution, implementation version and escaping OK.');

// KI-Modelle: eine Zeile je Aufgabe, fehlendes Modell, Auswahl mit Empfehlung und Fortschritt.
evalJS(`modelState={hardware:{memory:32,graphics:12},job:{status:'running',kind:'llm',name:'qwen3:8b',percent:40},models:[{kind:'llm',name:'qwen3:4b',title:'Schnell',text:'',gb:2.5,active:true,installed:true},{kind:'llm',name:'qwen3:8b',title:'Gründlich',text:'',gb:5.2,recommended:true},{kind:'llm',name:'qwen3:14b',title:'Sehr gründlich',text:'',gb:9.3},{kind:'whisper',name:'small',title:'Klein',text:'',gb:.5,installed:true},{kind:'whisper',name:'medium',title:'Genauer',text:'',gb:1.5}]};data.voicePrefs={whisper:'medium'}`);
const rowsHtml=evalJS('modelRows()'),choice=evalJS(`modelChoices('llm')`);
assert(rowsHtml.includes('Fragen beantworten')&&rowsHtml.includes('40 %')&&rowsHtml.includes('noch nicht geladen'));
assert(choice.includes('Empfohlen')&&choice.includes('5,2 GB')&&choice.includes('Ausgewählt')&&choice.includes('disabled'));
console.log('Model rows, recommendation and download progress OK.');

// Regressionen aus der Codeprüfung vom 27.12.2026
for(const [text,value] of [['1.234',1234],['1.234,50',1234.5],['1234.5',1234.5],['1,234.50',1234.5],['-12.345.678',-12345678],['450',450]])assert.strictEqual(evalJS(`csvAmount(${JSON.stringify(text)})`),value,text);
for(const text of ['1,234','1.23.4','12.34,5','abc',''])assert(Number.isNaN(evalJS(`csvAmount(${JSON.stringify(text)})`)),text);
assert.strictEqual(evalJS(`parseMoney('1.234 EUR')`),1234);assert.strictEqual(evalJS(`parseMoney('499,80 EUR.')`),499.8);assert.strictEqual(evalJS(`parseMoney('1.234,-')`),1234);assert.strictEqual(evalJS(`parseMoney('-5,00')`),'');
const importRows=(csv,keep)=>JSON.parse(evalJS(`JSON.stringify((()=>{const p=parseCSV(${JSON.stringify(csv)});const r=analyzeCSV(p,{date:0,amount:1,kind:2,label:3},false,${keep});return {amounts:r.valid.map(e=>[e.kind,e.amount]),duplicate:r.duplicate,repeated:r.repeated,errors:r.errors.map(e=>e.line)}})())`));
assert.deepStrictEqual(importRows('Datum;Betrag;Art;Text\n01.02.2026;-50;Einnahme;x\n01.02.2026;-20;Ausgabe;y\n01.02.2026;-30;;z',false),{amounts:[['Ausgabe',20],['Ausgabe',30]],duplicate:0,repeated:[],errors:[2]});
const twice='Datum;Betrag;Art;Text\n01.02.2026;450;Einnahme;Doppelt\n01.02.2026;450;Einnahme;Doppelt';
assert.deepStrictEqual(importRows(twice,false),{amounts:[['Einnahme',450]],duplicate:1,repeated:[3],errors:[]});
assert.deepStrictEqual(importRows(twice,true),{amounts:[['Einnahme',450],['Einnahme',450]],duplicate:0,repeated:[3],errors:[]});
evalJS(`globalThis.keepEntries=data.entries;data.entries=analyzeCSV(parseCSV(${JSON.stringify(twice)}),{date:0,amount:1,kind:2,label:3},false,true).valid`);
assert.deepStrictEqual(importRows(twice,true),{amounts:[],duplicate:2,repeated:[],errors:[]});
evalJS(`data=makeDemo();data.analysisFacts={}`);
assert.strictEqual(evalJS(`rules('2024').ag`),31.4);assert.strictEqual(evalJS(`rules('2025').ag`),31.47);
console.log('Amount formats, refund sign, repeated payments, and Minijob rates OK.');

// Feste Kategorien
evalJS(`data=makeDemo();data.analysisFacts={}`);
assert.strictEqual(evalJS(`openCategories().length`),0,'Musterbestand nutzt nur feste Kategorien');
assert.deepStrictEqual(evalJS(`['Instandhaltung','reparatur','Miete','Handwerker',''].map(c=>importedCategory(c,'Ausgabe')).join('|')`),'Reparatur|Reparatur|Miete|Handwerker|Nicht zugeordnet');
assert.strictEqual(evalJS(`resolveCategory('Miete','Einnahme')`),'');assert.strictEqual(evalJS(`resolveCategory('Kaltmiete','Ausgabe')`),'');
evalJS(`data.entries=[{id:'1',date:'2026-01-01',kind:'Ausgabe',category:'Handwerker',label:'Dach instand gesetzt',amount:100,object:'a'},{id:'2',date:'2026-01-01',kind:'Ausgabe',category:'Versicherung',label:'Reparaturschutz',amount:50,object:'a'},{id:'3',date:'2026-01-01',kind:'Einnahme',category:'Handwerker',label:'Erstattung',amount:5,object:'a'}]`);
const repairs=()=>evalJS(`sums(data.entries.filter(e=>e.kind==='Ausgabe'&&e.category==='Reparatur')).cost`);
assert.strictEqual(repairs(),0);
evalJS(`go('Buchungen')`);assert(get('#content').innerHTML.includes('2 Buchung(en) haben noch keine feste Kategorie'));
assert.strictEqual(evalJS(`assignCategories('Ausgabe','Handwerker','Kaltmiete')`),0);
assert.strictEqual(evalJS(`assignCategories('Ausgabe','Handwerker','Reparatur')`),1);
assert.strictEqual(evalJS(`data.entries.map(e=>e.category+':'+(e.originalCategory||'')).join('|')`),'Reparatur:Handwerker|Versicherung:|Handwerker:');assert.strictEqual(repairs(),100);
console.log('Fixed categories: import names, repair totals, confirmed assignment keeps original OK.');

// Direct answers from the bookings, without the language model.
evalJS(`data.entries=[{date:'2026-03-01',kind:'Ausgabe',category:'Reparatur',amount:100,object:'a',label:'x'},{date:'2026-04-01',kind:'Ausgabe',category:'Heizung',amount:50,object:'b',label:'x'},{date:'2025-04-01',kind:'Ausgabe',category:'Heizung',amount:7,object:'b',label:'x'},{date:'2026-04-01',kind:'Einnahme',category:'Kaltmiete',amount:900,object:'b',label:'x'}];data.demoVersion=0;year='2026'`);
const bookingAnswer=q=>evalJS(`(localDataAnswer(${JSON.stringify(q)})||{}).answer||null`),thisYear=new Date().getFullYear();
assert(bookingAnswer('Wie hoch waren meine Ausgaben dieses Jahr?').includes(`Gesamtportfolio · ${thisYear}`));
for(const q of ['Wie hoch waren meine Ausgaben in 2026?','Wie viel habe ich ausgegeben?','Was waren meine Ausgaben?','Bitte zeig mir die Ausgaben','Wie hoch waren die Ausgaben für alle Häuser?'])assert(bookingAnswer(q)?.includes('150,00'),q+' '+bookingAnswer(q));
assert(bookingAnswer('Wie hoch waren die Ausgaben für Reparaturen?').includes('100,00'));assert(bookingAnswer('Wie hoch waren die Ausgaben im Jahr 2025?').includes('7,00'));
assert(bookingAnswer('Wie viel habe ich eingenommen?').includes('900,00'));
assert.strictEqual(bookingAnswer('Wie hoch waren die Ausgaben für Dachrinnen?'),null);
console.log('Direct booking answers: past tense, calendar year, category and unknown topics OK.');

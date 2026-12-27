// Steuerbescheid: Einspruchsfrist, Werte aus dem Text, Vergleich und Einspruch.
const vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const nodes=new Map(),node=()=>({innerHTML:'',textContent:'',style:{},classList:{add(){},remove(){}},addEventListener(){},querySelector(){return node()},querySelectorAll(){return []},showModal(){this.open=true},close(){this.open=false},focus(){}});
const get=x=>{if(!nodes.has(x))nodes.set(x,node());return nodes.get(x)};
const context={console,crypto,document:{querySelector:get,addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},window:{scrollTo(){}},location:{protocol:'file:',hostname:''},Intl,Date,setTimeout,clearTimeout,queueMicrotask,structuredClone,URL,Blob,confirm:()=>true};
vm.createContext(context);require('./load-app.cjs').loadApp(context);
const run=s=>vm.runInContext(s,context),plain=s=>JSON.parse(JSON.stringify(run(s)));
const limit=(...a)=>plain(`objectionDeadline(${a.map(x=>JSON.stringify(x)).join()})`);

// Vier Tage seit 2025, vorher drei. Wochenende und Feiertag schieben beides auf den nächsten Werktag.
assert.deepStrictEqual(limit('2026-03-02'),{arrived:'2026-03-06',end:'2026-04-07'});   // 6. April 2026 ist Ostermontag
assert.deepStrictEqual(limit('2026-03-10'),{arrived:'2026-03-16',end:'2026-04-16'});   // 14. März ist ein Samstag
assert.deepStrictEqual(limit('2024-06-03'),{arrived:'2024-06-06',end:'2024-07-08'});   // 6. Juli 2024 ist ein Samstag
assert.deepStrictEqual(limit('2026-01-27'),{arrived:'2026-02-02',end:'2026-03-02'});
assert.deepStrictEqual(limit('2027-01-25'),{arrived:'2027-01-29',end:'2027-03-01'});   // Februar hat keinen 29.
assert.strictEqual(limit('2026-03-02','2026-03-20').end,'2026-04-20');assert.strictEqual(limit(''),null);

// Aufbau eines echten Bescheids, Zahlen erfunden.
context.text=`Bescheid für 2025 über Einkommensteuer und Solidaritätszuschlag
Datum 07.12.2026
Festgesetzt werden   Einkommensteuer   Solidaritätszuschlag
Der Bescheid ist nach § 165 Abs. 1 Satz 2 AO teilweise vorläufig.
Festgesetzt 12.034,00 0,00
Einkünfte aus nichtselbständiger Arbeit 48.200 48.200
Einkünfte aus Vermietung und Verpachtung 3.500 3.500
zu versteuerndes Einkommen 45.000
zu versteuern nach dem Grundtarif 45.000 9.400
Die Fahrtkosten wurden nicht anerkannt.`;
const read=plain('readAssessment(text)');
assert.deepStrictEqual(read.values,{rental:3500,employment:48200,taxable:45000,tariff:9400,assessed:12034});
assert.deepStrictEqual([read.year,read.date,read.filing],['2025','2026-12-07','single']);

// Vergleich: eigene Anlage V gegen den Bescheid, Steuer mit dem Tarif nachgerechnet.
run(`demoMode=true;data=makeDemo({landlord:true});data.audience={landlord:true};data.docs=[{id:'b',type:'Steuerbescheid',name:'Bescheid 2025',date:'2026-12-07',fields:[],extractedText:text},{id:'g',type:'Rechnung',name:'Grundsteuerbescheid',fields:[]}];
data.entries.push({id:'m',date:'2025-05-01',object:'a',unit:'WE 01',kind:'Einnahme',category:'Kaltmiete',amount:9000,label:'Miete'});legalState=null`);
assert.strictEqual(run(`isAssessment(data.docs[1])`),false);
assert(plain(`allHints().filter(h=>h.key==='bescheid:b').map(h=>[h.group,h.title])`)[0][1].includes('2025: Einspruch bis 11.01.2027'));
run(`act('assessmentReview:b')`);const own=run(`expectedRental('V-001','single','2025')`);assert(Number.isFinite(own));
run(`act('assessmentCheck')`);
const result=plain('assessmentForm.result'),row=k=>result.rows.find(r=>r.field===k);
assert.strictEqual(row('rental').difference,3500-own);assert.strictEqual(row('tariff').expected,run(`incomeTax(45000,false,'2025')`));assert.strictEqual(row('employment').status,'Wert fehlt');
assert.strictEqual(result.effect,run(`incomeTax(45000,false,'2025')-incomeTax(${45000-(3500-own)},false,'2025')`));
assert(get('#modalcontent').innerHTML.includes('Vorläufig in einzelnen Punkten')&&get('#modalcontent').innerHTML.includes('Abweichung von deiner Erklärung'));
run(`act('assessmentObjection')`);const letter=plain('letterDraft');assert(letter.subject.includes('2025 vom 07.12.2026')&&letter.tables[0].rows.length>=1&&letter.sender.includes('Erika Muster'));
run(`letterDraft=null;act('assessmentReview:b');act('assessmentDone:einspruch')`);assert(!run(`allHints().some(h=>h.key==='bescheid:b')`));
// Prüfungen aus 0.4.0 bleiben lesbar.
run(`data.assessmentReviews={b:{year:'2025',fingerprint:assessmentFingerprint(data.docs[0]),parameters:{year:'2025',confirmed:true,rows:[{field:'rental',expected:1000,assessed:1200},{field:'afa',expected:500,assessed:500}]},result:{differences:1,incomplete:0,rows:[]}}};go('Bescheide');act('assessmentReview:b')`);
assert.strictEqual(run('assessmentState(data.docs[0])'),'1 Abweichung');assert.strictEqual(plain('assessmentForm.values.rental').expected,1000);assert(get('#modalcontent').innerHTML.includes('Gebäude-AfA'));
console.log('Steuerbescheid: ok');

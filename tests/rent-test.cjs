// Mieteingänge in der App: Vorschläge, Buchungen, Rückbuchung, Mieterhöhung und Zahlungen ohne Kontoauszug.
const vm=require('vm'),assert=require('assert');
const nodes={},node=()=>({innerHTML:'',textContent:'',value:'',style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains:()=>false},setAttribute(){},getAttribute(){},addEventListener(){},querySelectorAll:()=>[],querySelector:()=>null,close(){},showModal(){},elements:{}});
const get=s=>nodes[s]||=node();
const ctx={console,document:{querySelector:get,querySelectorAll:()=>[],addEventListener(){},createElement:node},localStorage:{getItem:()=>null,setItem(){}},location:{protocol:'file:',hostname:''},crypto:require('crypto').webcrypto,setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,queueMicrotask,confirm:()=>true,prompt:()=>'',structuredClone,TextEncoder,TextDecoder,Uint8Array,URL,Blob,AbortController};
ctx.window={scrollTo(){},addEventListener(){}};vm.createContext(ctx);require('./load-app.cjs').loadApp(ctx);
const run=code=>vm.runInContext(code,ctx),same=(code,expected,text)=>assert.deepStrictEqual(JSON.parse(JSON.stringify(run(code))),expected,text);

// Zwei Wohnungen: Anna zahlt 500 € kalt und 100 € Nebenkosten, bei Ben zahlt ein Amt.
run(`function start(){data=emptyPortfolio();data.audience={landlord:true};data.objects=[{id:'h',name:'Testweg 1',units:['EG','OG']}];data.master={
 'Wohnungen':[{'Wohnungs-ID':'e','Haus-ID':'h',Bezeichnung:'EG'},{'Wohnungs-ID':'o','Haus-ID':'h',Bezeichnung:'OG'}],
 'Mieter':[{'Mieter-ID':'a',Vorname:'Anna','Nachname / Firma':'Prüfstein'},{'Mieter-ID':'b',Vorname:'Ben','Nachname / Firma':'Beispielhaft'}],
 'Mietverträge':[{'Vertrag-ID':'va','Wohnungs-ID':'e',Mietbeginn:'2024-01-01','Mietende (optional)':'','Kaltmiete EUR':500,'Nebenkosten EUR':100},{'Vertrag-ID':'vb','Wohnungs-ID':'o',Mietbeginn:'2026-10-01','Mietende (optional)':'','Kaltmiete EUR':400,'Nebenkosten EUR':null}],
 'Vertragspartner':[{'Vertrag-ID':'va','Mieter-ID':'a'},{'Vertrag-ID':'vb','Mieter-ID':'b'}]};
 data.bankCoverage=[{account:'K',from:'2026-10-01',to:'2026-12-27'}];data.bankRows=[
  {id:'1',account:'K',date:'2026-10-02',cents:60000,party:'Prüfstein, Anna',label:'Miete inkl. Nebenkosten',reference:'R1'},
  {id:'2',account:'K',date:'2026-10-02',cents:40000,party:'Amt Musterstadt',label:'Miete Ben Beispielhaft',reference:''},
  {id:'3',account:'K',date:'2026-11-03',cents:40000,party:'Amt Musterstadt',label:'Miete Ben Beispielhaft',reference:''},
  {id:'4',account:'K',date:'2026-11-05',cents:150000,party:'Anna Prüfstein',label:'Kaution',reference:''}]}
 const stand=(t,m)=>rentSafe().months.find(x=>x.tenancyId===t&&x.month===m)?.status;start()`);
same(`rentSafe().groups.map(g=>[g.row.id,g.sure])`,[['1',true],['2',false],['3',false]]);
same(`rentSafe().unclear.map(u=>u.rowId)`,['4']);
assert.strictEqual(run(`stand('va','2026-11')`),'offen');assert.strictEqual(run(`stand('va','2026-09')`),'Kontoauszug fehlt');
run(`go('Mieteingänge')`);assert(get('#content').innerHTML.includes('Den sicheren übernehmen'));
// Übernehmen teilt in Kaltmiete und Nebenkosten und merkt sich den Zahler.
run(`act('rentAll')`);
same(`data.entries.map(e=>[e.category,e.amount,e.unit,e.date,e.rentMonth])`,[['Kaltmiete',500,'EG','2026-10-02','2026-10'],['Nebenkosten-Vorauszahlung',100,'EG','2026-10-02','2026-10']]);
assert.strictEqual(run(`stand('va','2026-10')`),'bezahlt');
run(`act('rentYes:2')`);same(`data.master['Mietverträge'][1].Zahler`,['Amt Musterstadt']);
assert.strictEqual(run(`rentSafe().groups[0].sure`),true,'known payer is safe next time');
// Fehlende Mieten stehen in den Hinweisen.
run(`act('rentYes:3')`);assert(run(`allHints().some(h=>h.group==='watch'&&h.title.includes('Prüfstein')&&h.title.includes('1.200,00'))`));
// Eine Rückbuchung nimmt die Einnahme wieder heraus, Lösen stellt den alten Stand her.
run(`data.bankRows.push({id:'5',account:'K',date:'2026-10-09',cents:-60000,party:'Prüfstein, Anna',label:'Rücklastschrift',reference:'R1'});act('rentYes:5')`);
assert.strictEqual(run(`stand('va','2026-10')`),'offen');assert.strictEqual(run(`data.entries.filter(e=>e.unit==='EG').length`),0);
run(`act('rentFree:1')`);same(`data.bankRows.filter(r=>['1','5'].includes(r.id)).map(r=>!!r.rent)`,[false,false]);
same(`rentSafe().groups.map(g=>g.row.id)`,['1','5']);
// Löschen oder Ändern einer Mietbuchung macht die Bewegung wieder offen.
run(`act('delentry:'+data.entries.find(e=>e.bankRow==='2').id)`);assert.strictEqual(run(`!!data.bankRows[1].rent`),false);
// Schon von Hand gebucht: verknüpfen statt doppelt buchen, beim Lösen bleibt die Buchung.
run(`start();data.entries=[{id:'x',date:'2026-10-01',kind:'Einnahme',object:'h',unit:'EG',category:'Warmmiete',label:'Miete',amount:600}];act('rentYes:1')`);
same(`data.entries.map(e=>[e.id,e.bankRow])`,[['x','1']]);run(`act('rentFree:1')`);assert.strictEqual(run(`data.entries[0].bankRow`),undefined);
// Ohne Auszug zählt eine Buchung von Hand, ein leerer Monat bleibt unbekannt.
run(`start();data.bankRows=[];data.bankCoverage=[];data.entries=[{id:'x',date:'2026-10-01',kind:'Einnahme',object:'h',unit:'EG',category:'Warmmiete',label:'Miete',amount:600}]`);
assert.strictEqual(run(`stand('va','2026-10')`),'bezahlt');assert.strictEqual(run(`stand('va','2026-11')`),'Kontoauszug fehlt');
// Ein anderes Konto ohne Auszug für den Monat stört nicht.
run(`start();data.bankRows.push({id:'9',account:'Kreditkarte',date:'2026-06-01',cents:-500,party:'Baumarkt',label:'Schrauben',reference:''})`);assert.strictEqual(run(`stand('va','2026-11')`),'offen');
// Mieterhöhung: frühere Monate behalten die alte Miete.
run(`start();{const c=data.master['Mietverträge'][0],x={...c,'Kaltmiete EUR':550};changeRent(x,c,'2026-11-01');Object.assign(c,x)}`);
same(`['2026-10','2026-11'].map(m=>rentSafe().months.find(x=>x.tenancyId==='va'&&x.month===m).expectedCents)`,[60000,65000]);
// „Passt nicht“ lässt die Bewegung offen. Ein geänderter Vertrag bringt die Seite nicht zum Absturz.
run(`start();act('rentNo:1')`);assert(!run(`rentSafe().groups.some(g=>g.row.id==='1')`));
run(`start();act('rentAll');data.master['Mietverträge'][0].Mietbeginn='2026-12-01'`);same(`rentSafe().errors`,[]);
// Die Demo zeigt alle drei Fälle.
run(`data=makeDemo()`);same(`rentSafe().groups.map(g=>g.sure).sort()`,[false,true]);assert.strictEqual(run(`lateRents(rentSafe()).length`),1);
console.log('PASS Mieteingänge');

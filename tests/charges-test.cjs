// Nebenkostenabrechnung in der App: Kosten aus Buchungen, Vorauszahlungen, fehlende Angaben, Leerstand, Brief und Frist.
const vm=require('vm'),assert=require('assert');
const nodes={},node=()=>({innerHTML:'',textContent:'',value:'',style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains:()=>false},setAttribute(){},getAttribute(){},addEventListener(){},querySelectorAll:()=>[],querySelector:()=>null,close(){},showModal(){},elements:{}});
const get=s=>/^#letter-/.test(s)?null:nodes[s]||=node();
const ctx={console,document:{querySelector:get,querySelectorAll:()=>[],addEventListener(){},createElement:node},localStorage:{getItem:()=>null,setItem(){}},location:{protocol:'file:',hostname:''},crypto:require('crypto').webcrypto,setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,queueMicrotask,confirm:()=>true,prompt:()=>'',structuredClone,TextEncoder,TextDecoder,Uint8Array,URL,Blob,AbortController,FormData:class{constructor(f){return f}}};
ctx.window={scrollTo(){},addEventListener(){}};vm.createContext(ctx);require('./load-app.cjs').loadApp(ctx);
const run=code=>vm.runInContext(code,ctx),same=(code,expected,text)=>assert.deepStrictEqual(JSON.parse(JSON.stringify(run(code))),expected,text);
const submit=values=>get('#modalform').onsubmit({preventDefault(){},target:{get:k=>values[k]??''}});

// Zwei Wohnungen, 2025. EG das ganze Jahr vermietet, OG bis Ende Juni, danach leer.
run(`data=emptyPortfolio();data.audience={landlord:true};data.objects=[{id:'h',name:'Testweg 1',units:['EG','OG']}];data.master={
 'Wohnungen':[{'Wohnungs-ID':'e','Haus-ID':'h',Bezeichnung:'EG'},{'Wohnungs-ID':'o','Haus-ID':'h',Bezeichnung:'OG'}],
 'Mieter':[{'Mieter-ID':'a',Vorname:'Anna','Nachname / Firma':'Prüfstein'},{'Mieter-ID':'b',Vorname:'Ben','Nachname / Firma':'Beispielhaft'}],
 'Mietverträge':[{'Vertrag-ID':'va','Wohnungs-ID':'e',Mietbeginn:'2024-01-01','Mietende (optional)':'','Kaltmiete EUR':500,'Nebenkosten EUR':100},{'Vertrag-ID':'vb','Wohnungs-ID':'o',Mietbeginn:'2024-01-01','Mietende (optional)':'2025-06-30','Kaltmiete EUR':400,'Nebenkosten EUR':80}],
 'Vertragspartner':[{'Vertrag-ID':'va','Mieter-ID':'a'},{'Vertrag-ID':'vb','Mieter-ID':'b'}]};
 let n=0;const add=(date,kind,category,label,amount,unit='',more={})=>data.entries.push({id:'e'+ ++n,date,kind,object:'h',unit,category,label,amount,...more});
 for(let m=1;m<=12;m++)add('2025-'+String(m).padStart(2,'0')+'-03','Einnahme','Nebenkosten-Vorauszahlung','NK',100,'EG');
 for(let m=1;m<=6;m++)add('2025-0'+m+'-03','Einnahme','Warmmiete','Miete',480,'OG');
 add('2025-02-15','Ausgabe','Grundsteuer','Grundsteuer Q1',300);add('2025-05-15','Ausgabe','Grundsteuer','Grundsteuer Q2',300);
 add('2025-07-01','Ausgabe','Gebäudebetrieb','Abwasser Stadtwerke',365);add('2025-08-01','Ausgabe','Heizung','Heizung reparatur Pumpe',200);
 add('2025-09-01','Ausgabe','Reparatur','Dach',900);add('2025-09-01','Ausgabe','Gebäudebetrieb','Nur EG',50,'EG');add('2026-02-01','Ausgabe','Grundsteuer','Grundsteuer Q1',300);
 go('Nebenkosten')`);
assert.strictEqual(run('chargeYear'),'2025');
// Vorauszahlung aus Buchungen, bei Warmmiete nur der Teil über der Kaltmiete.
same(`chargeTenancies().map(c=>prepaidOf(c))`,[120000,48000]);
// Auszug am 15. Juni und anteilige Warmmiete von 240 €: davon sind 40 € Vorauszahlung.
same(`(()=>{const c=rentContract('vb'),e=data.entries.find(e=>e.category==='Warmmiete'&&e.date==='2025-06-03');c['Mietende (optional)']='2025-06-15';e.amount=240;const part=bookedPrepaid(c);e.amount=480;const whole=bookedPrepaid(c);c['Mietende (optional)']='2025-06-30';return [part,whole]})()`,[44000,48000]);
// Kosten aus Buchungen: zusammengefasst, Reparaturen und fremde Jahre bleiben draußen, die Art ist vorgeschlagen.
same(`openChargeEntries().map(g=>[g.title,g.cents,g.type])`,[['Grundsteuer',60000,1],['Abwasser Stadtwerke',36500,3],['Heizung reparatur Pumpe',20000,'']]);
run(`act('chargeImport')`);submit({group0:'1',group1:'3',group2:'no'});
same(`chargeRecord().costs.map(c=>[c.type,c.label,c.cents,c.key,c.entries.length])`,[[1,'Grundsteuer',60000,'area',2],[3,'Abwasser',36500,'area',1]]);
assert.strictEqual(run(`openChargeEntries().length`),0,'decided entries do not come back');
// Fehlende Angaben stehen in Worten da.
same(`chargeGaps().map(g=>g.action)`,['chargeTenants']);assert(run(`chargeGaps()[0].text`).includes('EG und OG'));
run(`act('chargeTenants')`);submit({area0:'60',area1:'40'});
const [anna,ben]=JSON.parse(JSON.stringify(run(`chargeResult().tenancies`)));
assert.strictEqual(anna.totalCents,57900);assert.strictEqual(anna.saldoCents,57900-120000);
assert.strictEqual(ben.days,181);assert.strictEqual(ben.totalCents,11901+7240);
assert.strictEqual(anna.totalCents+ben.totalCents+run(`chargeResult().landlord.totalCents`),96500,'nothing is lost, the owner pays for empty time');
// Brief: Zahlen, Rechenweg, Guthaben. Zeiten unter einem Jahr stehen dabei.
run(`act('chargeLetter:vb')`);assert.strictEqual(run('page'),'Schreiben');
const text=run('letterText(letterDraft)');for(const part of ['40 von 100 m², 181 von 365 Tagen','01.01.2025 bis 30.06.2025','Ihr Guthaben','288,59'])assert(text.includes(part),part+'\n'+text);
run(`storeLetter()`);assert.strictEqual(run(`!!chargeDone('2025','vb')`),true);
same(`openCharges('2025').map(x=>x.open.length)`,[1]);assert(run(`allHints().some(h=>h.title==='Testweg 1: Nebenkosten 2025 abrechnen'&&h.group==='watch')`));
// Personenschlüssel mit Änderung im Jahr und leerer Wohnung.
run(`go('Nebenkosten');act('chargeCost:'+chargeRecord().costs[1].id)`);submit({type:'3',cents:'365',key:'persons'});
assert(run(`chargeGaps()[0].text`).includes('Personenzahl für leere Wohnungen'));
run(`act('chargeTenants')`);submit({area0:'60',area1:'40',count0:'1',from0:'2025-07-01',then0:'2',count1:'2',empty0:'1'});
same(`chargeResult().errors`,[]);assert.strictEqual(run(`shareText(chargeRecord().costs[1],chargeResult().tenancies[0])`),'Personentage: 549 von 1.095');
assert.strictEqual(run(`rentContract('va').Personen`),2);
// Heizung kommt nur aus der Abrechnung des Messdienstes, die Anteile müssen aufgehen.
const count=run('chargeRecord().costs.length');
run(`act('chargeCost')`);assert.strictEqual(submit({type:'6',cents:'1000',t0:'600',t1:'300',v0:'50'}),undefined);assert.strictEqual(run('chargeRecord().costs.length'),count);
submit({type:'6',cents:'1000',t0:'600',t1:'300',v0:'100'});assert.strictEqual(run('chargeRecord().costs.length'),count+1);same(`chargeResult().errors`,[]);
// Verbrauch ohne alle Zählerstände bleibt gespeichert und wird als offen gezeigt.
run(`act('chargeCost')`);submit({type:'2',cents:'100',key:'consumption',t0:'40'});assert.strictEqual(run(`chargeGaps()[0].label`),'Eintragen');
run(`act('chargeCost:'+chargeRecord().costs.at(-1).id)`);submit({type:'2',cents:'100',key:'consumption',t0:'40',t1:'10.5',v0:'0'});assert.strictEqual(run(`shareText(chargeRecord().costs.at(-1),{id:'vb'})`),'Verbrauch: 10,5 von 50,5');
// Entfernen gibt die Buchungen wieder frei. Ein gelöschter Vertrag bringt nichts zum Absturz.
run(`act('chargeRemove:'+chargeRecord().costs[0].id)`);assert.strictEqual(run(`openChargeEntries().length`),1);
run(`data.master['Mietverträge'].pop();chargeResult();go('Nebenkosten')`);
// Die Demo zeigt eine fertige Rechnung.
run(`data=makeDemo();chargeHouse='';chargeYear='';go('Nebenkosten')`);same(`[chargeHouse,chargeYear,chargeResult().tenancies.length,chargeResult().errors.length]`,['a','2026',4,0]);
console.log('PASS Nebenkosten');

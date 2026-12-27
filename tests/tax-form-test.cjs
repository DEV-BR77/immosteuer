// Anlage V je Haus und Jahr, gemeinsame Häuser mit Anteilen.
const vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const nodes=new Map(),node=()=>({innerHTML:'',textContent:'',value:'',style:{},classList:{add(){},remove(){}},addEventListener(){},querySelector(){return node()},querySelectorAll(){return []},showModal(){this.open=true},close(){this.open=false},focus(){}});
const get=x=>{if(!nodes.has(x))nodes.set(x,node());return nodes.get(x)};
const context={console,crypto,document:{querySelector:get,addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},window:{scrollTo(){}},location:{protocol:'file:',hostname:''},Intl,Date,setTimeout,clearTimeout,queueMicrotask,structuredClone,URL,Blob,confirm:()=>true,
 FormData:class{constructor(v){this.v=v}get(k){return this.v[k]??null}}};
vm.createContext(context);require('./load-app.cjs').loadApp(context);
const run=s=>vm.runInContext(s,context),plain=s=>JSON.parse(JSON.stringify(run(s))),content=()=>get('#content').innerHTML;
const submit=values=>get('#modalform').onsubmit({preventDefault(){},target:values});

// Ein kleines Haus, von Hand nachgerechnet.
run(`demoMode=true;data=emptyPortfolio();data.audience={landlord:true};data.setup={none:{},later:{},drafts:{}};
data.master={'Vermieter':[{'Vermieter-ID':'v1','Name / Firma':'Anna'},{'Vermieter-ID':'v2','Name / Firma':'Ben'}],
'Häuser':[{'Haus-ID':'h',Bezeichnung:'Testweg 1','Vermieter-ID':'v1',Baujahr:1980,Erwerbsdatum:'2025-07-01','Kaufpreis EUR':200000,'Nebenkosten Kauf EUR':20000,'Grundstücksanteil %':25,'Entfernung km':10}],
'Wohnungen':[{'Wohnungs-ID':'w1','Haus-ID':'h',Bezeichnung:'EG'},{'Wohnungs-ID':'w2','Haus-ID':'h',Bezeichnung:'OG'}],
'Mieter':[{'Mieter-ID':'m1','Nachname / Firma':'Eins'},{'Mieter-ID':'m2','Nachname / Firma':'Zwei'}],
'Mietverträge':[{'Vertrag-ID':'c1','Wohnungs-ID':'w1',Mietbeginn:'2025-01-01','Kaltmiete EUR':500,'Nebenkosten EUR':100},{'Vertrag-ID':'c2','Wohnungs-ID':'w2',Mietbeginn:'2025-01-01','Kaltmiete EUR':300,'Nebenkosten EUR':80,Angehörige:true,'Übliche Miete EUR':900}],
'Vertragspartner':[{'Vertrag-ID':'c1','Mieter-ID':'m1'},{'Vertrag-ID':'c2','Mieter-ID':'m2'}]};
data.objects=[{id:'h',name:'Testweg 1',units:['EG','OG'],ownerId:'v1'}];data.houseYears={2025:{h:{interest:1200.4,trips:6}}};
let n=0;const add=(date,kind,category,amount,unit='',more={})=>data.entries.push({id:'e'+(++n),date,object:'h',unit,kind,category,label:category,amount,planned:false,...more});
add('2025-08-01','Einnahme','Warmmiete',600,'EG');add('2025-09-01','Einnahme','Warmmiete',250,'EG');add('2025-09-10','Einnahme','Warmmiete',350,'EG');
add('2025-10-01','Einnahme','Kaltmiete',500.75,'EG');add('2025-10-01','Einnahme','Nebenkosten-Vorauszahlung',100,'EG');
add('2025-10-02','Einnahme','Kaltmiete',300,'OG');add('2025-10-02','Einnahme','Nebenkosten-Vorauszahlung',80,'OG');
add('2025-11-01','Ausgabe','Nebenkosten-Rückzahlung',40.5,'EG');add('2025-11-02','Einnahme','Kaution erhalten',1500,'EG');
add('2025-11-03','Ausgabe','Grundsteuer',210.2);add('2025-11-04','Ausgabe','Hausverwaltung',99);add('2025-11-05','Ausgabe','Reparatur',150.01);
add('2025-11-06','Ausgabe','Tilgung',5000);add('2025-11-07','Ausgabe','Modernisierung',7000);add('2025-11-08','Ausgabe','Arbeitsmittel und Ausstattung',900);add('2025-11-09','Ausgabe','Arbeitsmittel und Ausstattung',2000);
add('2025-11-10','Ausgabe','Schuldzinsen',300);add('2025-12-01','Einnahme','Kaltmiete',999,'EG',{planned:true});add('2026-01-01','Einnahme','Kaltmiete',500,'EG');
year='2025'`);
const form=plain(`taxForm(data.objects[0],'2025')`),amount=key=>form.rows.find(r=>r.key===key)?.amount;
assert.deepStrictEqual(Object.fromEntries(form.rows.map(r=>[r.key,r.amount])),{rent:1500,prepaid:300,settled:-41,relatives:300,relatives_prepaid:80,
 // 165.000 × 2 % × 6/12; 6 Fahrten × 20 km × 0,30 €; Verwaltung allein, weil Nebenkosten umgelegt werden
 building:1650,interest:1201,repairs:151,passed_on:211,running:99,misc:936});
assert.strictEqual(form.income,1500+300-41+300+80);assert.strictEqual(form.costs,1650+1201+151+211+99+936);assert.strictEqual(form.result,form.income-form.costs);
assert.deepStrictEqual(form.left.map(l=>[l.title,l.amount]),[['Arbeitsmittel und Ausstattung',2000],['Modernisierung',7000]]);

// Zahlt jemand mehr als die Monatsmiete, bleibt der Rest bei der Kaltmiete.
assert.strictEqual(run(`warmRents([{id:'x',date:'2025-12-01',object:'h',unit:'EG',category:'Warmmiete',amount:750}])[0].costs`),100);

// Zeilennummern je Jahr. Für 2026 gibt es noch kein Formular, für 2023 keine Zuordnung.
assert.strictEqual(run(`formRules('2025').lines.interest`),46);assert.strictEqual(run(`formRules('2026').borrowed`),true);assert.strictEqual(run(`formRules('2023').missing`),true);
run(`go('Anlage V');year='2025';render()`);assert(content().includes('Zeile 85')&&content().includes('1.201 €')&&!content().includes('noch nicht veröffentlicht'));
run(`year='2026';render()`);assert(content().includes('noch nicht veröffentlicht'));

// Gemeinsames Haus: Jeder zieht nur seinen Anteil ab, zusammen bleibt alles gleich.
run(`year='2025'`);const alone=plain(`['v1','v2'].map(k=>deductible(taxTips(k,'2025')))`);assert(alone[0]>0&&alone[1]===0);
run(`act('houseShares:h')`);assert.strictEqual(submit({share0:'70',share1:'50'}),undefined);assert.strictEqual(plain('data.objects[0]').shares,undefined);
run(`act('houseShares:h')`);submit({share0:'66.67',share1:'33.33',ownership:'each'});
const both=plain(`['v1','v2'].map(k=>deductible(taxTips(k,'2025')))`);assert(Math.abs(both[0]-alone[0]*.6667)<.01&&Math.abs(both[0]+both[1]-alone[0])<.01);
assert.deepStrictEqual(plain('owners().map(o=>ownerHouses(o.id).length)'),[1,1]);
run(`year='2025';render()`);assert(content().includes('FE-V')&&!content().includes('Zeile 85')&&content().includes('Ben, 33,3 %'));
assert.strictEqual(plain(`taxForm(data.objects[0],'2025').owners`).reduce((n,o)=>n+o.amount,0),form.result);
// Ein Miteigentümer ohne Eintrag in der App: Nur der eigene Teil zählt, auch wenn es sonst keinen Vermieter gibt.
run(`act('houseShares:h')`);submit({share0:'50',share1:'',ownership:'each'});run(`act('ownerDelete:v2')`);
assert.strictEqual(plain('owners()').length,1);assert(Math.abs(run(`deductible(taxTips('v1','2025'))`)-alone[0]/2)<.01);assert(run(`ownersText(data.objects[0])`).includes('weitere Eigentümer 50 %'));
// Ganz zurück: Das Haus gehört wieder einem allein.
run(`act('houseShares:h')`);submit({share0:'100',ownership:'each'});assert.strictEqual(plain('data.objects[0]').shares,undefined);assert.strictEqual(run(`deductible(taxTips('v1','2025'))`),alone[0]);
// Gewerbe gehört nicht in die Anlage V.
run(`setOwnerTax('v1',{profile:'Gewerbliches Einzelunternehmen (§ 15 EStG)'});render()`);assert(content().includes('nicht in die Anlage V'));
console.log('Anlage V und gemeinsame Häuser: ok');

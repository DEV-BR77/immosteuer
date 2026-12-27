// Steuer je Vermieter, Hinweise, Abgleich neuer Meldungen und Spielraum.
const vm=require('vm'),crypto=require('crypto'),assert=require('assert'),{execFileSync}=require('child_process'),path=require('path');
const nodes=new Map(),node=()=>({innerHTML:'',textContent:'',value:'',style:{},classList:{add(){},remove(){}},addEventListener(){},querySelector(){return node()},querySelectorAll(){return []},showModal(){this.open=true},close(){this.open=false},focus(){}});
const get=x=>{if(!nodes.has(x))nodes.set(x,node());return nodes.get(x)};
const context={console,crypto,document:{querySelector:get,addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},window:{scrollTo(){}},location:{protocol:'file:',hostname:''},Intl,Date,setTimeout,clearTimeout,queueMicrotask,structuredClone,URL,Blob,confirm:()=>true,
 FormData:class{constructor(v){this.v=v}get(k){return this.v[k]??null}[Symbol.iterator](){return Object.entries(this.v)[Symbol.iterator]()}}};
vm.createContext(context);require('./load-app.cjs').loadApp(context);
const run=s=>vm.runInContext(s,context),plain=s=>JSON.parse(JSON.stringify(run(s))),content=()=>get('#content').innerHTML;
const submit=values=>get('#modalform').onsubmit({preventDefault(){},target:values});

// Der Tarif in der Oberfläche rechnet genau wie der Rechenkern des Servers.
const cases=[];for(const y of ['2024','2025','2026'])for(const income of [0,12000,12500,17000,25000,58000,69000,90000,277825,277826,400000])for(const joint of [false,true])cases.push([y,income,joint]);
const python=process.platform==='win32'?'python':'python3';
const server=JSON.parse(execFileSync(python,['-c',`import json,sys;sys.path.insert(0,'server');import tax_core as t;print(json.dumps([float(2*t._tariff(t.D(i)/2,y) if j else t._tariff(t.D(i),y)) for y,i,j in json.load(sys.stdin)]))`],{cwd:path.join(__dirname,'..'),input:JSON.stringify(cases)}));
cases.forEach(([y,income,joint],i)=>assert.strictEqual(run(`incomeTax(${income},${joint},'${y}')`),server[i],`${y} ${income} ${joint}`));

// Ein Vermieter besitzt alles. Mit dem zweiten bekommt jeder nur seine Häuser, und nichts zählt doppelt.
run(`demoMode=true;data=makeDemo({landlord:true});data.audience={landlord:true};go('Mein Profil')`);
const total=run('deductible(taxTips())');
run(`act('ownerNew')`);submit({field0:'Max Muster',house7:'on',income:'60000',filing:'joint',profile:'Private Vermietung (§ 21 EStG)'});
assert.deepStrictEqual(plain('owners().map(o=>ownerHouses(o.id).length)'),[7,1]);assert.strictEqual(plain('owners()')[1].name,'Max Muster');
assert(Math.abs(plain('owners().map(o=>deductible(taxTips(o.id)))').reduce((a,b)=>a+b)-total)<.01);
assert(run('taxSaving(owners()[1].id,1000)')<run('taxSaving(owners()[0].id,1000)'));
run(`go('Steuern sparen')`);assert(get('#yearBox').innerHTML.includes('Max Muster'));
// Ein Haus ohne Vermieter fällt auf, statt still zu fehlen.
run(`setHouseOwner(data.objects[0],'');render()`);assert(content().includes('Häuser ohne Vermieter')&&content().includes('Lindenstraße 8'));run(`setHouseOwner(data.objects[0],'V-001')`);
run(`setOwnerTax('V-001',{profile:'GmbH / andere Struktur'})`);assert.strictEqual(run(`taxSaving('V-001',1000)`),null);

// Hinweise aus eigenen Daten. „Später“ blendet eine Woche aus.
run(`data=makeDemo({landlord:true});data.audience={landlord:true};legalState=null`);
const groups=()=>plain('hints().map(h=>[h.group,h.key])');
assert(groups().some(([g,k])=>g==='watch'&&k.startsWith('relative:')));assert(groups().some(([g,k])=>g==='save'&&k==='costs:2026'));
const count=groups().length;run(`go('Hinweise');act('hintLater:costs:2026')`);assert.strictEqual(groups().length,count-1);assert.strictEqual(plain('data.hints.later')['costs:2026'],'2027-01-03');
run(`act('hintsBack')`);assert.strictEqual(groups().length,count);
// Reparaturgrenze: Warnung ab 70 %, der Rechenweg nennt die Buchungen seit dem Kauf.
run(`data.entries.push({id:'dach',date:'2026-06-01',object:'h',unit:'',kind:'Ausgabe',category:'Modernisierung',label:'Dach',amount:45000})`);
assert(groups().some(([g,k])=>g==='watch'&&k==='repair:h'));run(`act('repairCalc:h')`);assert(get('#modalcontent').innerHTML.includes('15 % von'));
run(`act('repairEntries:h')`);assert(run(`listStates.bookings.shown.every(e=>e.object==='h'&&REPAIRS.includes(e.category))`)&&run('listStates.bookings.shown.length')===5);

// Neue Meldungen: nur was zu den eigenen Daten passt, immer ohne Betrag.
const news=(id,title,more={})=>({id,title,source:'bfh-presse',kind:'news',published:'2026-12-10',found:'2026-12-10T10:00:00Z',review:'Offen',topics:['Vermietung'],url:'https://www.bundesfinanzhof.de/de/x/',...more});
context.items=[news('he','Hessisches Grundsteuergesetz ist verfassungsgemäß'),news('hh','Hamburger Grundsteuergesetz geprüft'),news('ust','Umsatzsteuer bei Bauleistungen'),news('termin','Terminvorschau: Grundsteuer in Hessen'),news('alt','Grundsteuer in Hessen',{published:'2024-01-01'}),news('fremd','Anschaffungsnahe Herstellungskosten',{topics:[]})];
run(`legalState={enabled:true,days:7,items,sources:{},catalogue:[]}`);
const checks=plain(`hints().filter(h=>h.group==='check')`);assert.deepStrictEqual(checks.map(h=>h.key),['news:he']);assert(checks[0].found.includes('Bundesland Hessen')&&!('amount' in checks[0]));
run(`data.audience={landlord:true,business:true}`);assert(groups().some(([,k])=>k==='news:ust'));
run(`act('newsCheck:he')`);assert(get('#modalcontent').innerHTML.includes('nennt die App keine Ersparnis'));
run(`act('newsAnswer:yes:he')`);assert(!groups().some(([,k])=>k==='news:he'));run(`go('Hinweise')`);assert(content().includes('Gemerkt für die Steuerberatung'));
run(`legalState.items=[{...items[0],id:'x',title:'<img src=x> Grundsteuer'}];go('Hinweise')`);assert(!content().includes('<img src=x>'));

// Offene Kontobewegungen: gezahlte Zinsen, nur solange keine Jahressumme eingetragen ist.
run(`legalState=null;data.bankRows=[{id:'z',date:'2026-06-30',cents:-41200,label:'Darlehenszinsen 1. Halbjahr',party:'Sparkasse',account:'K'}]`);
assert(!groups().some(([,k])=>k==='bank:z'));run(`data.houseYears={}`);assert(groups().some(([g,k])=>g==='save'&&k==='bank:z'));

// Spielraum: fehlende Kosten, Fahrten, Miete an Angehörige; Fahrzeuge nur bei Gewerbe.
run(`data=makeDemo({landlord:true});data.audience={landlord:true};go('Spielraum')`);
assert(content().includes('Parkweg 12: Heizung fehlt')&&content().includes('Miete an Angehörige')&&!content().includes('Fahrzeug und Anschaffungen'));
assert.deepStrictEqual(plain('relativeRent(relativeContracts()[0])').missing,30);
run(`data.houseYears['2026'].a.trips=1`);assert.deepStrictEqual(plain('missingTrips().map(t=>[t.house.id,t.missing])'),[['a',3]]);
run(`data.entries.push({id:'mat',date:'2026-05-02',object:'a',unit:'',kind:'Ausgabe',category:'Reparatur',label:'Farbe',amount:100,docId:'d1'});act('split:mat')`);
assert.strictEqual(submit({part0:'60',part1:'30'}),undefined);assert.strictEqual(run(`data.entries.filter(e=>e.label==='Farbe').length`),1,'sum must match');
submit({part0:'60',part1:'40'});assert.deepStrictEqual(plain(`data.entries.filter(e=>e.label==='Farbe').map(e=>[e.object,e.amount,e.docId])`),[['a',60,'d1'],['b',40,'d1']]);
for(const action of ['spreadOpen','staffOpen','investOpen','structureOpen'])run(`act('${action}')`);
// Ein Vermieter mit eigenen Fahrzeugen oder Buchungen ohne Objekt lässt sich nicht löschen.
run(`masterRows('Vermieter').push({'Vermieter-ID':'tmp','Name / Firma':'Ohne Haus'});data.vehicles=[...(data.vehicles||[]),{id:'v-tmp',ownerId:'tmp'}];deleteOwner('tmp')`);assert(run(`owners().some(o=>o.id==='tmp')`));
run(`data.vehicles.pop();data.entries.push({id:'e-tmp',object:'',ownerId:'tmp',date:'2026-01-01',amount:1,kind:'Ausgabe',label:'Test'});deleteOwner('tmp')`);assert(run(`owners().some(o=>o.id==='tmp')`));
run(`data.entries.pop();deleteOwner('tmp')`);assert(!run(`owners().some(o=>o.id==='tmp')`));
// Reparaturgrenze mit Zahlen, Fahrtenrechner und Prüfliste.
run(`data=makeDemo({landlord:true});data.audience={landlord:true};go('Spielraum')`);
assert(content().includes('30.000 €')&&content().includes('15 % vom Wert'));
assert(run(`COST_CHECKS.every(c=>rentalRules.sources[c.source]&&(!c.category||CATEGORIES.Ausgabe.includes(c.category)))`));
const state=key=>run(`checkState(COST_CHECKS.find(c=>c.key==='${key}'))`);
run(`act('checkNone:club')`);assert.strictEqual(state('club'),'none');run(`year='2025'`);assert.strictEqual(state('club'),'none');run(`year='2026'`);
run(`act('checkHave:tools')`);assert.strictEqual(state('tools'),'have');run(`year='2025'`);assert.strictEqual(state('tools'),'open','next year asks again');run(`year='2026'`);
const costs=()=>run(`taxTips().find(t=>t.key==='costs').amount`),before=costs();
run(`act('checkBook:tools')`);submit({date:'2026-05-01',kind:'Ausgabe',amount:'200',category:'Arbeitsmittel und Ausstattung',object:'',label:'Bohrmaschine'});
assert.strictEqual(state('tools'),'booked');assert.strictEqual(Math.round(costs()-before),200);
run(`data.entries.push({id:'big',date:'2026-05-02',object:'a',kind:'Ausgabe',category:'Arbeitsmittel und Ausstattung',label:'Einbauküche',amount:4000})`);
assert.strictEqual(Math.round(costs()-before),200,'expensive items are spread over years');assert(run(`taxTips().find(t=>t.key==='costs').note`).includes('Einbauküche'));
console.log('owner taxes, tariff cross-check, hints, news matching and margin checks passed');

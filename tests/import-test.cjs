// Excel-Import in leeren und gefüllten Bestand, Beispieldaten je Profil, Einrichtungsschritte.
const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const {loadApp}=require('./load-app.cjs');
const nodes=new Map(),get=x=>{if(!nodes.has(x))nodes.set(x,{innerHTML:'',textContent:'',value:'',style:{},dataset:{},classList:{add(){},remove(){}},addEventListener(){},querySelector:get,querySelectorAll(){return []},showModal(){},show(){},close(){},focus(){}});return nodes.get(x)},store=new Map();
const context={console,crypto,structuredClone,document:{querySelector:get,addEventListener(){}},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},URL,Blob,TextEncoder,TextDecoder,setTimeout:()=>0,clearTimeout(){},FormData:class{},btoa,atob,fetch:()=>Promise.reject(Error('no network'))};
context.window=context;context.scrollTo=()=>{};vm.createContext(context);loadApp(context);
const run=code=>vm.runInContext(code,context),plain=x=>JSON.parse(JSON.stringify(x));
// Inhalt der Datei docs/ImmoSteuer-Stammdatenimport-Beispiel.xlsx, wie ihn der Server liefert (siehe test_initial_import.py).
context.example=JSON.parse(fs.readFileSync(path.join(__dirname,'import-example.json'),'utf8'));
context.copy=x=>structuredClone(x);

// Leerer Bestand: jeder Reiter kommt an.
run('data=emptyPortfolio();first=planImport(example,data)');
assert.deepStrictEqual(plain(run('Object.values(first.summary).map(x=>x.added)')),[1,1,2,3,2,3,0,1,2]);
assert.deepStrictEqual(plain(run('first.conflicts')),[]);
assert.deepStrictEqual(plain(run('first.data.objects')),[{id:'H-001',name:'Lindenstraße 8',units:['Erdgeschoss','1. Stock'],ownerId:'V-001'}]);
assert.strictEqual(run(`first.data.entries[1].supplier`),'Muster-Baumarkt');assert.strictEqual(run(`first.data.entries[0].unit`),'Erdgeschoss');
run('data=first.data');assert.strictEqual(run('contractRecipient(activeContract("H-001","1. Stock","2026-01"))'),'Max Beispiel; Lena Beispiel');
assert.strictEqual(run('unitsWithoutContract()'),0);

// Dieselbe Datei noch einmal: nichts doppelt.
assert.strictEqual(run('planImport(example,data).added'),0);assert.strictEqual(run('planImport(example,data).data.entries.length'),2);

// Ergänzen: neue Wohnung und Mieter; abweichende Werte überschreiben nichts.
run(`more=copy(example);more.Wohnungen.push({'Wohnungs-ID':'W-003','Haus-ID':'H-001',Bezeichnung:'Dachgeschoss'});more.Vermieter[0].Ort='Anderswo';second=planImport(more,data)`);
assert.strictEqual(run('second.added'),1);assert.strictEqual(run('second.summary.Vermieter.different'),1);
assert.strictEqual(run('second.data.master.Vermieter[0].Ort'),'Musterstadt');assert.deepStrictEqual(plain(run('second.data.objects[0].units')),['Erdgeschoss','1. Stock','Dachgeschoss']);
assert.strictEqual(run('data.objects[0].units.length'),2,'Vorschau ändert den Bestand nicht');

// Von Hand angelegtes Haus wird am Namen erkannt, Verweise zeigen danach auf das vorhandene Haus.
run(`data=emptyPortfolio();data.objects=[{id:'hand',name:'Lindenstraße 8',units:['Erdgeschoss']}];third=planImport(example,data)`);
assert.strictEqual(run('third.data.objects.length'),1);assert.deepStrictEqual(plain(run('third.data.objects[0].units')),['Erdgeschoss','1. Stock']);
assert(run(`third.data.entries.every(e=>e.object==='hand')`));assert.strictEqual(run(`third.data.entries[0].unit`),'Erdgeschoss');

// Gleiche ID für etwas anderes wird gemeldet statt vermischt.
run(`clash=copy(example);clash['Häuser'][0].Bezeichnung='Parkweg 1'`);
assert(run('planImport(clash,first.data).conflicts').some(x=>x.includes('H-001')));
// Zwei gleiche Zahlungen innerhalb der Datei sind gewollt.
run(`twice=copy(example);twice.Buchungen.push({...twice.Buchungen[0],'Buchungs-ID':'B-003'})`);assert.strictEqual(run('planImport(twice).data.entries.length'),3);

// Gegen den Bestand: anderer Lieferant oder andere Belegnummer ist eine eigene Zahlung, ebenso die zweite gleiche Zeile.
run(`base=planImport(example).data;other=copy(example);other.Buchungen=[{...example.Buchungen[1],'Buchungs-ID':'B-010','Belegreferenz (optional)':'RE-ANDERS'}]`);
run(`base.entries[1].reference='RE-1'`);assert.strictEqual(run('planImport(other,base).summary.Buchungen.added'),1);
run(`base.entries[1].reference=''`);assert.strictEqual(run('planImport(other,base).summary.Buchungen.known'),1);
run(`twice.Buchungen[2]['Buchungs-ID']='B-011'`);assert.strictEqual(run('planImport(twice,planImport(example).data).summary.Buchungen.added'),1);
assert.strictEqual(run('planImport(twice,planImport(twice).data).summary.Buchungen.added'),0);

// Beispieldaten passen zum Profil.
assert.strictEqual(run('makeDemo().vehicles.length'),2);assert.strictEqual(run('makeDemo({landlord:true}).vehicles.length'),0);assert.strictEqual(run('makeDemo({landlord:true}).objects.length'),8);
assert.strictEqual(run('makeDemo({employed:true}).objects.length'),0);assert(run('makeDemo({employed:true}).entries.every(e=>resolveCategory(e.category,e.kind)||CATEGORIES[e.kind].includes(e.category))'));
run('data=makeDemo()');assert.strictEqual(run('unitsWithoutContract()'),0);assert.strictEqual(run('contractRecipient(activeContract("a","WE 01","2026-01"))'),'Anna Musterfrau');
assert.strictEqual(run('makeDemo({employed:true,business:true}).vehicles.length'),2);

// Einrichtung: Reihenfolge, nächster Schritt und Ende.
run(`demoMode=false;data=emptyPortfolio();data.audience={landlord:true}`);
assert.deepStrictEqual(plain(run('setupSteps().map(s=>s.title)')),['Vermieter','Häuser','Wohnungen','Mieter','Mietverträge','Automatische Sicherung']);
assert(run('setupCard()').includes('0 von 6 erledigt'));
run(`data=first.data;data.audience={landlord:true};data.backupConfig={directory:'D:/x',hours:24,keep:7}`);assert.strictEqual(run('setupCard()'),'');
run(`data=emptyPortfolio();data.audience={employed:true}`);assert.deepStrictEqual(plain(run('setupSteps().map(s=>s.title)')),['Erster Beleg','Automatische Sicherung']);
run(`demoMode=true`);assert.strictEqual(run('setupCard()'),'');run('demoMode=false');
console.log('import, demo profiles and setup checks passed');

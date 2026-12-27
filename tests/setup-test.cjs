// Ablaufliste der Einrichtung, Haus bearbeiten und die Empfehlungen auf der Steuerseite.
const {loadApp}=require('./load-app.cjs');
const assert=require('assert'),vm=require('vm'),crypto=require('crypto');
const nodes=new Map();
const get=x=>{if(!nodes.has(x))nodes.set(x,{innerHTML:'',textContent:'',value:'',style:{},dataset:{},classList:{add(){},remove(){}},addEventListener(){},querySelector:get,querySelectorAll(){return []},showModal(){},close(){},focus(){}});return nodes.get(x)};
const store=new Map();let answer=true,said='';
const context={console,crypto,structuredClone,document:{querySelector:get,addEventListener(){}},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},URL,Blob,TextEncoder,TextDecoder,setTimeout:()=>0,clearTimeout(){},btoa,atob,fetch:()=>Promise.reject(Error('no network')),confirm:()=>answer,
 FormData:class{constructor(values){this.values=values}get(k){return this.values[k]??null}}};
context.window=context;context.scrollTo=()=>{};vm.createContext(context);loadApp(context);
const run=code=>vm.runInContext(code,context),plain=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>assert.deepStrictEqual(plain(a),b);
const fill=values=>{context.values=values;run('saveStep(new FormData(values))');said=get('#toast').textContent};
const state=key=>run(`stepState(setupStep('${key}'))`),open=()=>plain(run('setupOpen'))?.step;
const near=(a,b)=>assert(Math.abs(a-b)<0.01,`${a} statt ${b}`);

// Welche Schritte gibt es je Nutzungsart?
run(`demoMode=false;year='2026';data=emptyPortfolio();data.audience={landlord:true}`);
const titles=()=>plain(run('setupSteps().map(s=>s.id)'));
same(titles(),['owner','house','buy','loan','flat','trips','income','backup']);
run('data.audience={business:true}');same(titles(),['owner','house','buy','loan','flat','trips','income','vehicle','invest','backup']);
run('data.audience={employed:true}');same(titles(),['receipt','backup']);
run('data.audience={landlord:true}');assert(run('setupVisible()'));

// Der Reihe nach: Speichern öffnet den nächsten offenen Schritt.
assert.strictEqual(state('buy'),'blocked');
run(`go('Einrichtung');openStep('owner')`);
fill({'Straße und Hausnummer':'Musterweg 1'});assert.strictEqual(run(`masterRows('Vermieter').length`),0);assert.strictEqual(state('owner'),'half');
run(`openStep('owner')`);assert(get('#content').innerHTML.includes('Musterweg 1'),'half filled values stay');
fill({'Name / Firma':'Erika Beispiel','Straße und Hausnummer':'Musterweg 1',PLZ:'12345',Ort:'Musterstadt'});
assert.strictEqual(state('owner'),'done');same(run('data.setup.drafts'),{});assert.strictEqual(open(),'house');
fill({name:'Lindenstraße 8',built:'1978'});assert.strictEqual(open(),'buy');same(run('data.objects[0].ownerId===masterRows("Vermieter")[0]["Vermieter-ID"]'),true);
fill({date:'2024-05-01',price:'320000',side:'',land:''});
assert.strictEqual(state('buy'),'half');assert(run(`stepText(setupStep('buy'))`).includes('Anteil Grundstück'));assert.strictEqual(run('taxTips().length'),0,'no amount from incomplete data');
assert.strictEqual(open(),'loan');run(`$('#stepForm')`);
context.FormData=class{constructor(){this.values={}}get(){return null}};run(`flagStep('none')`);assert.strictEqual(state('loan'),'none');assert.strictEqual(open(),'flat');
run(`flagStep('later')`);assert.strictEqual(state('flat'),'later');assert.strictEqual(open(),'trips');
context.FormData=class{constructor(values){this.values=values}get(k){return this.values[k]??null}};
fill({count:'20',km:'15'});assert.strictEqual(state('trips'),'done');
run(`openStep('buy')`);fill({date:'2024-05-01',price:'320000',side:'30000',land:'20'});assert.strictEqual(state('buy'),'done');

// Empfehlungen aus diesen Angaben.
const tip=key=>plain(run('taxTips()')).find(t=>t.key===key);
near(tip('afa').amount,350000*.8*.02);near(tip('trips').amount,20*15*2*.3);assert.strictEqual(tip('interest'),undefined);
const watch=()=>plain(run('repairWatch(data.objects[0])'));assert.strictEqual(watch().until,'2027-05-01');near(watch().limit,42000);
near(run('deductible(taxTips())'),5600+180);
near(run(`depreciation(data.objects[0],'2024').amount`),5600*8/12);assert.strictEqual(run(`depreciation(data.objects[0],'2023').amount`),0);
for(const [built,rate] of [[1924,2.5],[1925,2],[2022,2],[2023,3]]){run(`houseRow(data.objects[0]).Baujahr=${built}`);assert.strictEqual(run(`depreciation(data.objects[0],'2026').rate`),rate)}
run(`houseRow(data.objects[0]).Baujahr=1978;houseRow(data.objects[0]).Erwerbsdatum='1976-07-01'`);near(run(`depreciation(data.objects[0],'2026').amount`),5600/2);assert.strictEqual(run(`depreciation(data.objects[0],'2027').amount`),0);
run(`houseRow(data.objects[0]).Erwerbsdatum='2024-05-01'`);
// Laufende Kosten zählen aus Buchungen, Tilgung und Planwerte nicht. Über der Reparaturgrenze fällt die Reparatur heraus.
run(`const h=data.objects[0].id,cost=(category,amount,planned=false)=>data.entries.push({id:id(),date:'2026-03-01',object:h,unit:'',kind:'Ausgabe',category,label:'x',amount,planned})`);
run(`cost('Grundsteuer',400);cost('Reparatur',1000);cost('Tilgung',9000);cost('Versicherung',777,true);cost('Schuldzinsen',2500)`);
near(tip('costs').amount,1400);near(tip('interest').amount,2500);assert.strictEqual(state('loan'),'done');
run(`cost('Reparatur',50000)`);near(tip('costs').amount,400);assert(watch().over&&tip('costs').note.includes('nicht dabei'));
// Der Rechenweg nennt genau die Buchungen hinter dem Betrag, keine Mieten.
assert.strictEqual(tip('costs').entries.length,1);run(`go('Steuern sparen');act('tipEntries:costs')`);assert.strictEqual(run('listStates.bookings.shown.length'),1);assert.strictEqual(run('listStates.bookings.shown[0].category'),'Grundsteuer');run(`go('Buchungen')`);assert(run('listStates.bookings.shown.length')>1);
run('data.entries=[]');
// Die Ersparnis in Euro erscheint erst mit dem Einkommen, gerechnet mit dem Tarif.
run(`go('Steuern sparen')`);assert(get('#content').innerHTML.includes('Du ziehst ab')&&!get('#content').innerHTML.includes('Dadurch sparst du'));
run(`openStep('income')`);fill({income:'60000',filing:'single'});assert.strictEqual(state('income'),'done');run(`go('Steuern sparen')`);assert(get('#content').innerHTML.includes('Dadurch sparst du'));
near(run('taxSaving(currentOwner(),5780)'),run('incomeTax(60000,false)-incomeTax(54220,false)'));assert.strictEqual(run(`taxSaving(currentOwner(),0)`),null);

// Wohnung und Mieter: Vertrag entsteht erst mit Name und Beginn, der Rest bleibt als Entwurf.
run(`go('Einrichtung');openStep('flat')`);fill({unit:'Erdgeschoss',last:'Muster',rent:'780'});
assert.strictEqual(run(`masterRows('Mietverträge').length`),0);assert.strictEqual(state('flat'),'half');assert(run(`stepText(setupStep('flat'))`).includes('Mietbeginn'));
run(`openStep('flat')`);assert(get('#content').innerHTML.includes('Muster'));fill({unit:'Erdgeschoss',last:'Muster',first:'Max',start:'2022-03-01',rent:'780',costs:''});
assert.strictEqual(state('flat'),'done');assert.strictEqual(run(`activeContract(data.objects[0].id,'Erdgeschoss','2026-05')['Kaltmiete EUR']`),780);
// Bearbeiten auf der Seite des Hauses: Umbenennen behält Buchungen und Vertrag.
run(`data.entries.push({id:'e1',date:'2026-01-01',object:h,unit:'Erdgeschoss',kind:'Einnahme',category:'Kaltmiete',label:'Miete',amount:780});openHouse(h)`);
assert(get('#content').innerHTML.includes('Max Muster')&&get('#content').innerHTML.includes('>Lindenstraße 8</h2>')&&get('#title').textContent==='Immobilien');
run(`openStep('flat',CONTEXTS.flat()[0].id)`);assert.strictEqual(run('page'),'Haus');
fill({unit:'EG links',last:'Muster',first:'Max',start:'2022-03-01',rent:'800',costs:'150',end:''});
assert.strictEqual(run('page'),'Haus');assert.strictEqual(run('data.entries.at(-1).unit'),'EG links');assert.strictEqual(run(`masterRows('Mietverträge').length`),1);assert.strictEqual(run(`masterRows('Mieter').length`),1);
run(`openStep('flat','neu-'+h)`);assert(get('#content').innerHTML.includes('Neue Wohnung'));fill({unit:'EG links'});assert(said.includes('gibt es in dem Haus schon'));fill({unit:'Dach'});same(run('data.objects[0].units'),['EG links','Dach']);
// Löschen nur ohne Buchungen und Verträge.
run('deleteUnit(0)');assert.strictEqual(run('data.objects[0].units.length'),2);run('deleteUnit(1)');same(run('data.objects[0].units'),['EG links']);run('deleteHouse()');assert.strictEqual(run('data.objects.length'),1);

// Von der Steuerseite aus führt Speichern wieder dorthin zurück.
run(`go('Steuern sparen');openStep('trips')`);assert.strictEqual(run('page'),'Einrichtung');fill({count:'10',km:'15'});assert.strictEqual(run('page'),'Steuern sparen');near(tip('trips').amount,90);

// Excel-Werte: Gebäude und Grundstück getrennt.
run(`Object.assign(houseRow(data.objects[0]),{'Kaufpreis EUR':null,'Nebenkosten Kauf EUR':null,'Grundstücksanteil %':null,'Gebäudewert EUR':200000,'Grundstückswert EUR':50000})`);
near(run('buildingBase(data.objects[0])'),200000);assert.strictEqual(state('buy'),'done');
// Angestellte bekommen keine Empfehlung, sondern den Beta-Hinweis. Die Demo zeigt fertige Empfehlungen.
run(`data=emptyPortfolio();data.audience={employed:true};go('Steuern sparen')`);assert(get('#content').innerHTML.includes('Version 2'));
run(`demoMode=true;data=makeDemo({landlord:true});data.audience={landlord:true};go('Übersicht')`);assert(run('taxTips().length')>=4);assert(get('#content').innerHTML.includes('weniger Steuern'));
assert(run('setupSteps().every(stepSettled)'),'demo is complete');
console.log('setup, house and tax recommendation checks passed');

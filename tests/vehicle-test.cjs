// Fahrzeuge: Vergleich der Rechenwege und Fahrtenbuch, Beträge von Hand nachgerechnet.
const vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const nodes=new Map(),node=()=>({innerHTML:'',textContent:'',value:'',style:{},classList:{add(){},remove(){}},addEventListener(){},querySelector(){return node()},querySelectorAll(){return []},showModal(){this.open=true},close(){this.open=false},focus(){}});
const get=x=>{if(!nodes.has(x))nodes.set(x,node());return nodes.get(x)};
const context={console,crypto,document:{querySelector:get,addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},window:{scrollTo(){}},location:{protocol:'file:',hostname:''},Intl,Date,setTimeout,clearTimeout,queueMicrotask,structuredClone,URL,Blob,confirm:()=>true,
 FormData:class{constructor(v){this.v=v}get(k){return this.v[k]??null}}};
vm.createContext(context);require('./load-app.cjs').loadApp(context);
const run=s=>vm.runInContext(s,context),plain=s=>JSON.parse(JSON.stringify(run(s))),content=()=>get('#content').innerHTML;
const submit=values=>get('#modalform').onsubmit({preventDefault(){},target:values});
const ways=(vehicle,y='2026')=>{context.v=vehicle;return Object.fromEntries(plain(`vehicleModel(v,'${y}')`).ways.map(w=>[w.key,w.amount===null?null:Math.round(w.amount*100)/100]))};
run(`demoMode=true;data=emptyPortfolio();data.audience={business:true};
data.entries=[{id:'e1',date:'2026-03-01',kind:'Ausgabe',category:'Fahrzeug – Kraftstoff',label:'x',amount:3000,vehicleId:'a'},{id:'e2',date:'2026-01-05',kind:'Ausgabe',category:'Fahrzeuganschaffung',label:'x',amount:36000,vehicleId:'a'}];year='2026'`);
const car={id:'a',name:'Auto',type:'Pkw',drive:'fuel',purchaseDate:'2026-01-05',price:36000,listPrice:40050,life:6,share:80};
// Kosten 3.000 + 36.000/6 = 9.000; 1 % × 40.000 × 12 = 4.800; Fahrtenbuch 80 %.
assert.deepStrictEqual(ways(car),{flat:4200,book:7200,distance:null});
// Kaufmonat zählt: ab Juli sechs Monate.
assert.deepStrictEqual(ways({...car,purchaseDate:'2026-07-20'}),{flat:6000-2400,book:4800,distance:null});
// Der private Teil ist nie höher als die Kosten.
assert.strictEqual(ways({...car,listPrice:200000}).flat,0);
// Elektro: 25 % des Listenpreises bis 100.000 € (gekauft ab Juli 2025), privat zählt auch nur ein Viertel der Abschreibung.
assert.deepStrictEqual(ways({...car,drive:'electric'}),{flat:9000-1200,book:9000-.2*(3000+1500),distance:null});
assert.strictEqual(run(`privatePriceShare({drive:'electric',purchaseDate:'2025-06-30',listPrice:70001})`),.5);assert.strictEqual(run(`privatePriceShare({drive:'electric',purchaseDate:'2025-06-30',listPrice:70000})`),.25);
assert.strictEqual(run(`privatePriceShare({drive:'plugin',purchaseDate:'2025-01-01',listPrice:50000,range:79})`),1);assert.strictEqual(run(`privatePriceShare({drive:'plugin',purchaseDate:'2024-12-31',listPrice:50000,range:60})`),.5);assert.strictEqual(run(`privatePriceShare({drive:'plugin',purchaseDate:'2026-01-01',listPrice:50000,co2:50,range:''})`),.5);
// Schnelle Abschreibung für Elektroautos: 75 % ohne Kürzung im Kaufjahr, am Ende bleibt nichts übrig.
context.v={...car,drive:'electric',fastAfa:true,purchaseDate:'2025-11-01'};assert.deepStrictEqual(plain(`['2025','2026','2027','2028','2029','2030','2031'].map(y=>Math.round(vehicleDepreciation(v,y)))`),[27000,3600,1800,1800,1080,720,0]);assert(run(`vehicleBookValue(v,'2030')`)<.01);
// Weg zum Betrieb: 0,03 % × 40.000 × 10 km × 12 = 1.440 €; Pauschale 100 Tage × 10 × 0,38 = 380 €; 2.000 von 20.000 km.
assert.deepStrictEqual(ways({...car,yearKm:20000,commuteKm:10,commuteDays:100}),{flat:9000-4800-1440+380,book:9000*.7+380,distance:null});
assert.strictEqual(ways({...car,commuteKm:10,commuteDays:100}).book,null);
assert.strictEqual(run(`commuteAllowance(30,1,'2025')`),20*.3+10*.38);
// Bis 50 %: keine 1-%-Regel, dafür die Pauschale. Unter 10 % nur noch die Pauschale.
assert.deepStrictEqual(ways({...car,share:40,yearKm:10000}),{flat:null,book:3600,distance:1200});assert.deepStrictEqual(ways({...car,share:5,yearKm:10000}),{flat:null,book:null,distance:150});
assert.strictEqual(ways({...car,type:'Lkw'}).flat,null);assert.strictEqual(ways({...car,type:'Transporter'}).flat,4200);
// Verkauf im Juni: sechs Monate Abschreibung, danach nichts mehr.
context.v={...car,saleDate:'2027-06-10'};assert.deepStrictEqual(plain(`['2026','2027','2028'].map(y=>vehicleDepreciation(v,y))`),[6000,3000,0]);assert.strictEqual(run(`vehicleBookValue(v,'2027')`),27000);

// Fahrtenbuch: prüft Kilometer und Datum, Änderungen bleiben sichtbar.
run(`data.vehicles=[${JSON.stringify(car)}];go('Fahrzeuge')`);assert(content().includes('Fahrtenbuch')&&content().includes('7.200,00'));run(`act('logbookOpen:a')`);assert.strictEqual(run('page'),'Fahrtenbuch');
const drive=(date,kind,startKm,endKm,place='Ort',reason='Grund')=>{run(`act('tripNew')`);return submit({date,kind,startKm:String(startKm),endKm:String(endKm),place,reason})};
drive('2026-01-10','business',100,400);drive('2026-01-20','private',400,500,'','');
const count=()=>plain('data.logbook').length;assert.strictEqual(count(),2);
for(const bad of [['2026-02-01','business',450,600],['2026-01-15','private',500,600],['2026-02-01','business',500,600,'',''],['2026-02-01','private',600,600],['2027-01-01','private',500,600],['2025-12-31','private',0,50]])assert.strictEqual((drive(...bad),count()),2,bad.join());
drive('2026-02-01','business',600,900);assert.deepStrictEqual(plain(`logbookGaps('a')`).map(g=>[g.from,g.to]),[[500,600]]);
run(`act('tripGap:'+logbookGaps('a')[0].key)`);assert.strictEqual(plain(`logbookGaps('a')`).length,0);
let year=plain(`logbookYear('a','2026')`);assert.deepStrictEqual([year.total,year.business,year.private,year.complete],[800,600,200,false]);
assert.strictEqual(Math.round(ways(car).book),6750);
const first=plain(`logbookOf('a')`)[0].id;run(`act('tripEdit:${first}')`);submit({date:'2026-01-10',kind:'private',startKm:'100',endKm:'400',place:'',reason:''});
assert.strictEqual(plain(`logbookOf('a')`).length,4);assert(plain('data.logbook').find(t=>t.id===first).voidedAt);assert.strictEqual(plain('data.logbook').at(-1).replaces,first);
assert(get('#logbookRows').innerHTML.includes('spät eingetragen'));run(`act('delvehicle:a')`);assert.strictEqual(plain('data.vehicles').length,1);
// Ein Jahr, in dem es nur Fahrten gibt, steht zur Wahl.
run(`data.logbook.push({id:'alt',vehicleId:'a',date:'2024-05-01',kind:'private',startKm:1,endKm:2,createdAt:'2024-05-01T10:00:00Z'});go('Fahrtenbuch')`);assert(plain('yearChoices()').includes('2024'));
// Die Demo zeigt ein lückenloses Jahr.
run(`data=makeDemo()`);const demo=plain(`logbookYear('demo-pkw','2026')`);assert(demo.complete&&!plain(`logbookGaps('demo-pkw')`).length&&!demo.late);
console.log('Fahrzeuge und Fahrtenbuch: ok');

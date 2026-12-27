// Menü, Zielgruppen und Prüfpunkte je Zielgruppe.
const {loadApp}=require('./load-app.cjs');
const assert=require('assert'),vm=require('vm'),crypto=require('crypto');
const nodes=new Map();
const get=x=>{if(!nodes.has(x))nodes.set(x,{innerHTML:'',textContent:'',value:'',style:{},dataset:{},classList:{add(){},remove(){}},addEventListener(){},querySelector:get,querySelectorAll(){return []},showModal(){},show(){},close(){},focus(){}});return nodes.get(x)};
const store=new Map();
const context={console,crypto,document:{querySelector:get,addEventListener(){}},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},URL,Blob,TextEncoder,TextDecoder,setTimeout:()=>0,clearTimeout(){},FormData:class{},btoa,atob,fetch:()=>Promise.reject(Error('no network'))};
context.window=context;context.scrollTo=()=>{};vm.createContext(context);loadApp(context);
const run=code=>vm.runInContext(code,context),same=(a,b)=>assert.deepStrictEqual(JSON.parse(JSON.stringify(a)),b);
const pages=()=>run('MENU.flatMap(s=>visiblePages(s).map(p=>p.page))');

same(run('MENU.map(s=>s.name)'),['Start','Immobilien','Finanzen','Dokumente','Steuern','Einstellungen']);
const settings=['Mein Profil','Sicherung','Daten','Assistent & Sprache','Rechtsquellen','Aktualisierung'];
const all=['Übersicht','Objekte & Wohnungen','Stammdaten','Mietdokumente','Buchungen','Kontoauszüge','Dokumente','Steuern sparen','Gesetze & Urteile','Fahrzeuge',...settings];

// Ohne Auswahl und mit „Alles anzeigen“ bleibt jede Seite erreichbar.
const guided=[all[0],'Einrichtung',...all.slice(1)];
run('data=emptyPortfolio()');assert.strictEqual(run('startPage()'),'Einstieg');same(pages(),guided);
run('data.audience={};data.setupHidden=true');assert.strictEqual(run('startPage()'),'Übersicht');same(pages(),all);
same(run('analysisFindings().map(x=>x.title)'),JSON.parse(JSON.stringify(run('analysisFindings(year,true).map(x=>x.title)'))));

// Angestellte sehen keine leeren Vermieterseiten, vorhandene Daten bleiben immer sichtbar.
run('data.audience={employed:true}');
same(pages(),['Übersicht','Buchungen','Kontoauszüge','Dokumente','Steuern sparen',...settings]);
assert(!run('navMarkup()').includes('Immobilien'));
assert(!run('analysisFindings().map(x=>x.title)').includes('Gewerbesteuer & Strukturwechsel'));
assert(run('analysisFindings().map(x=>x.title)').includes('Ausgaben & Belegabdeckung'));
run(`data.master={Lieferanten:[{Name:'X'}]}`);assert(pages().includes('Stammdaten'),'master data without houses stays reachable');
run(`data.objects=makeDemo().objects;data.vehicles=[{id:'V1'}]`);same(pages(),all);

// Private Vermietung: Häuser ja, gewerbliche Prüfpunkte nein; mehrere Antworten ergänzen sich.
run('data=emptyPortfolio();data.audience={landlord:true}');
assert(pages().includes('Stammdaten')&&!pages().includes('Fahrzeuge'));
assert(run('analysisFindings().map(x=>x.title)').includes('Gebäudeabschreibung (AfA)'));
assert(!run('analysisFindings().map(x=>x.title)').includes('Investitionen & § 7g'));
run('data.setupHidden=true;data.audience={landlord:true,business:true}');same(pages(),all);
// Ein errechneter Vorteil wird nie ausgeblendet.
run('data.audience={employed:true}');assert(run(`relevantFinding({title:'Investitionen & § 7g',status:'Optimierungspotenzial'})`));

// Eine Profiländerung meldet keine Prüfpunkte als neu oder entfallen.
run('data=makeDemo();data.audience={};runAutomaticAnalysis();data.audience={landlord:true};runAutomaticAnalysis()');
assert.strictEqual(run('unreadAnalysis()'),0);same(run('resolvedAnalysis()'),[]);

// Unterseiten, Bereichsname und aktiver Menüpunkt.
run(`data=makeDemo();data.audience={};go('Kontoauszüge')`);
assert.strictEqual(get('#title').textContent,'Finanzen');assert(get('#subnav').innerHTML.includes('Buchungen'));
run(`page='Dokument anlernen';renderNavigation()`);assert.strictEqual(get('#title').textContent,'Dokumente');assert.strictEqual(get('#subnav').innerHTML,'');
same(run(`['Öffne Finanzen','Öffne Belege','Zeige Stammdaten','Öffne Unbekanntes'].map(assistantNavigation)`),['Buchungen','Dokumente','Stammdaten',null]);

// Rechenmodelle erscheinen erst, wenn sie geöffnet sind; das Menü führt zurück.
run(`go('Steueranalyse')`);same(run('visiblePages(sectionOf(page)).map(p=>p.page)'),['Steuern sparen','Gesetze & Urteile','Steueranalyse','Szenariorechner','Fahrzeuge']);

// Beispieldaten laden behält die Auswahl; Aufgaben auf der Startseite führen auf vorhandene Seiten.
run(`data.audience={landlord:true};data.objects[0].units.push('Neu');go('Übersicht')`);
assert(get('#content').innerHTML.includes('Als Nächstes'));
assert(run('nextTasks()').some(t=>t.action==='contracts'));
run('data=emptyPortfolio();data.audience={landlord:true};data.setupHidden=true');assert.strictEqual(run('nextTasks()[0].action'),'objects');
for(const p of [...all,'Einrichtung','Steueranalyse','Szenariorechner']){run(`go(${JSON.stringify(p)})`);assert.doesNotThrow(()=>JSON.parse(run('aiContext()')),p)}
// „Aufnehmen“ reagiert auch ohne eingerichtete Spracheingabe und nennt den Grund.
context.navigator={mediaDevices:{}};
run(`openQuickAssistant();aiState.voice={}`);run('toggleRecording()');assert(get('#voiceHint').textContent.includes('install.cmd'));
run('aiState.voice=null');assert(run('recordProblem()').includes('start.cmd'));
run(`aiState.voice={whisper:'small'}`);assert.strictEqual(run('recordProblem()'),'');
console.log('menu, audience and task checks passed');

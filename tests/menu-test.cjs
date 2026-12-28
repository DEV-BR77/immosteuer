// Menü und Seiten je Zielgruppe.
const {loadApp}=require('./load-app.cjs');
const assert=require('assert'),vm=require('vm'),crypto=require('crypto');
const nodes=new Map();
const get=x=>{if(!nodes.has(x))nodes.set(x,{innerHTML:'',textContent:'',value:'',style:{},dataset:{},classList:{add(){},remove(){}},addEventListener(){},querySelector:get,querySelectorAll(){return []},showModal(){},show(){},close(){},focus(){}});return nodes.get(x)};
const store=new Map();
const context={console,crypto,document:{querySelector:get,addEventListener(){}},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},URL,Blob,TextEncoder,TextDecoder,setTimeout:()=>0,clearTimeout(){},FormData:class{},btoa,atob,fetch:()=>Promise.reject(Error('no network'))};
context.window=context;context.scrollTo=()=>{};vm.createContext(context);loadApp(context);
const run=code=>vm.runInContext(code,context),same=(a,b)=>assert.deepStrictEqual(JSON.parse(JSON.stringify(a)),b);
const pages=()=>run('MENU.flatMap(s=>visiblePages(s).map(p=>p.page))');

same(run('MENU.map(s=>s.name)'),['Start','Hinweise','Immobilien','Finanzen','Dokumente','Steuern','Einstellungen']);
const settings=['Mein Profil','Sicherung','Daten','Assistent & Sprache','Rechtsquellen','Aktualisierung'];
const all=['Übersicht','Hinweise','Häuser','Mieter','Nebenkosten','Schreiben','Buchungen','Kontoauszüge','Auswertung','Lieferanten','Dokumente','Steuern sparen','Anlage V','Spielraum','Vergleiche','Bescheide','Gesetze & Urteile','Fahrzeuge',...settings];

// Ohne Auswahl und mit „Alles anzeigen“ bleibt jede Seite erreichbar.
run('data=emptyPortfolio()');assert.strictEqual(run('startPage()'),'Einstieg');same(pages(),all);
run('data.audience={};data.setupHidden=true');assert.strictEqual(run('startPage()'),'Übersicht');same(pages(),all);

// Angestellte sehen keine leeren Vermieterseiten, vorhandene Daten bleiben immer sichtbar.
run('data.audience={employed:true}');
same(pages(),['Übersicht','Hinweise','Buchungen','Kontoauszüge','Auswertung','Lieferanten','Dokumente','Steuern sparen','Vergleiche','Bescheide',...settings]);
assert(!run('navMarkup()').includes('Immobilien'));
run(`data.objects=makeDemo().objects;data.vehicles=[{id:'V1',name:'Auto',type:'Pkw'}]`);same(pages(),all);

// Private Vermietung ohne Fahrzeuge; mehrere Antworten ergänzen sich.
run('data=emptyPortfolio();data.audience={landlord:true}');same(pages(),all.filter(p=>p!=='Fahrzeuge'));
run('data.audience={landlord:true,business:true}');same(pages(),all);

// Unterseiten, Bereichsname und aktiver Menüpunkt.
run(`data=makeDemo();data.audience={};go('Kontoauszüge')`);
assert.strictEqual(get('#title').textContent,'Finanzen');assert(get('#subnav').innerHTML.includes('Buchungen'));
run(`page='Dokument anlernen';renderNavigation()`);assert.strictEqual(get('#title').textContent,'Dokument hinzufügen');assert.strictEqual(get('#subnav').innerHTML,'');
same(run(`['Öffne Finanzen','Öffne Belege','Zeige Mieter','Öffne Unbekanntes'].map(assistantNavigation)`),['Buchungen','Dokumente','Mieter',null]);

// Fehlt etwas, nennt die Startseite genau einen nächsten Schritt. Ist alles eingetragen, verschwindet die Zeile.
run(`demoMode=true;data.audience={landlord:true};go('Übersicht')`);assert(!get('#content').innerHTML.includes('Als Nächstes'));
run(`demoMode=false;data=emptyPortfolio();data.audience={landlord:true};go('Übersicht')`);assert.strictEqual(get('#content').innerHTML.split('Als Nächstes').length,2);
for(const p of [...all,'Einrichtung','Haus','Stammdaten','Persönliche Abzüge']){run(`go(${JSON.stringify(p)})`);assert.doesNotThrow(()=>JSON.parse(run('aiContext()')),p)}
// Jede Schaltfläche führt zu einer Aktion, die es gibt.
const fs=require('fs'),path=require('path'),sources=fs.readdirSync(path.join(__dirname,'../dist/js')).map(f=>fs.readFileSync(path.join(__dirname,'../dist/js',f),'utf8')).join('\n');
const used=new Set([...sources.matchAll(/(?:btn|plainButton)\('([a-zA-Z]+)[:']/g),...sources.matchAll(/data-act="([a-zA-Z]+)[:"]/g),...sources.matchAll(/action:'([a-zA-Z]+)[:']/g)].map(m=>m[1]));
assert(used.size>60);for(const key of used)assert(run('PAGE_ACTIONS')[key]||run('ACTIONS')[key]||new RegExp(`(?:^|[\\s{,(])${key}:|key==='${key}'|k==='${key}'|key!=='${key}'`,'m').test(sources),`Aktion ${key} fehlt`);
// „Aufnehmen“ reagiert auch ohne eingerichtete Spracheingabe und nennt den Grund.
context.navigator={mediaDevices:{}};
run(`openQuickAssistant();aiState.voice={}`);run('toggleRecording()');assert(get('#voiceHint').textContent.includes('install.cmd'));
run('aiState.voice=null');assert(run('recordProblem()').includes('start.cmd'));
run(`aiState.voice={whisper:'small'}`);assert.strictEqual(run('recordProblem()'),'');
console.log('menu, audience and action checks passed');

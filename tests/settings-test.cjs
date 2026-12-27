// Einstellungen in Unterseiten und die Seite „Gesetze & Urteile“.
const vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const nodes=new Map(),node=()=>({innerHTML:'',textContent:'',value:'',style:{},classList:{add(){},remove(){}},addEventListener(){},querySelector(){return node()},querySelectorAll(){return []},showModal(){this.open=true},close(){this.open=false}});
const get=x=>{if(!nodes.has(x))nodes.set(x,node());return nodes.get(x)};
const context={console,crypto,document:{querySelector:get,addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},window:{scrollTo(){}},location:{protocol:'file:',hostname:''},Intl,Date,setTimeout,clearTimeout,structuredClone,URL,Blob};
vm.createContext(context);require('./load-app.cjs').loadApp(context);
const run=s=>vm.runInContext(s,context),show=page=>{run(`go(${JSON.stringify(page)})`);return get('#content').innerHTML};
run('data=emptyPortfolio();demoMode=false');

assert(show('Mein Profil').includes('data-act="ownerNew"'));
let html=show('Sicherung');assert(html.includes('Es gibt noch keine Sicherung.')&&html.includes('Ordner wählen')&&!html.includes('backupHours'));
run(`data.backupConfig={directory:'D:\\\\Sicherung',hours:5,keep:4};data.lastBackup={at:'2026-12-27T18:00:00Z'}`);
html=show('Sicherung');assert(html.includes('Alle 5 Stunden')&&html.includes('Die letzten 4')&&html.includes('Letzte Sicherung: 27.12.2026'));
get('#backupHours').onchange({target:{value:'0'}});assert.strictEqual(run('backupActive()'),false);assert.strictEqual(run('data.backupConfig.keep'),4);
run(`data.objects=[{id:'h',name:'Haus',units:[]}]`);assert(/data-act="vaultRestore" disabled/.test(show('Sicherung')));
html=show('Daten');assert(html.indexOf('Löschen')>html.indexOf('Excel')&&html.includes('data-act="reset"'));
html=show('Assistent & Sprache');assert(html.indexOf('KI-Modelle')>0&&html.indexOf('KI-Modelle')<html.indexOf('Erweitert'));
for(const page of run('Object.keys(SETTINGS_PAGES)')){html=show(page);assert(!/SQLite|Embedding|Repository|Entwicklungsstand|>Speichern</.test(html),page)}

const news=(id,more)=>({id,source:'bfh-urteile',kind:'decisions',title:'Titel '+id,published:'2026-12-17',found:'2026-12-27T10:00:00Z',review:'Offen',url:'https://www.bundesfinanzhof.de/de/x/',topics:[],...more});
const state=more=>({enabled:true,days:7,running:false,last_attempt:'2026-12-27T10:00:00Z',catalogue:[{id:'bmf',name:'BMF – Steuern',url:'https://www.bundesfinanzministerium.de/'}],sources:{bmf:{status:'Erfolgreich',last_success:'2026-12-27T10:00:00Z'}},items:[],...more});
const legal=more=>{context.fresh=state(more);run('legalState=fresh');show('Gesetze & Urteile');return get('#legalPage').innerHTML};
html=legal({enabled:false,last_attempt:null,sources:{}});assert(html.includes('weil die Suche ausgeschaltet ist')&&html.includes('Jetzt einschalten und prüfen'));
assert(legal({running:true}).includes('Die ersten Meldungen erscheinen gleich hier.'));
html=legal({sources:{bmf:{status:'Fehlgeschlagen',reason:'Die Seite antwortet mit Fehler 404.'}}});assert(html.includes('BMF – Steuern</a>: Diese Seite konnte die App nicht selbst lesen')&&!html.includes('morgen'));
html=legal({items:[news('alt',{topics:['Grundsteuer'],published:'2026-01-02'}),news('neu',{topics:['Vermietung']}),news('fremd'),news('gelesen',{topics:['Vermietung'],seen:'x'})]});
assert(html.indexOf('Titel neu')<html.indexOf('Titel alt')&&!html.includes('Titel fremd'));
run(`act('legalScope:all')`);assert(get('#legalPage').innerHTML.includes('Titel fremd'));run(`act('legalScope:mine')`);
assert(!legal({items:[news('t',{title:'Terminvorschau Januar',topics:['Vermietung']})]}).includes('Terminvorschau'));legal({items:[news('alt',{topics:['Grundsteuer']}),news('neu',{topics:['Vermietung']}),news('gelesen',{topics:['Vermietung'],seen:'x'})]});
assert.strictEqual(run('legalPending().length'),2);run(`page='Rechtsquellen';renderLegalSettings()`);assert(get('#legalSettings').innerHTML.includes('2 neue Meldungen für Vermieter'));
assert(legal({items:[news('b',{title:'<img src=x>',topics:['Vermietung']})]}).includes('&lt;img'));
assert.strictEqual(run(`legalKind({source:'bgbl',title:'Verordnung über Heizkosten'})[0]`),'Neue Verordnung');
assert.strictEqual(run(`legalSafeLink('https://example.org/')`),'#');
console.log('Settings pages apply changes at once; news page names its state, relevance and errors OK.');

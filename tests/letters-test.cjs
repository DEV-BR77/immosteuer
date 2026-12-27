// Schreiben: fertige Briefe aus Vertrag und Zahlungen, Ratenplan, Grenzen der Mieterhöhung, Speichern und alte Entwürfe.
const vm=require('vm'),assert=require('assert');
const nodes={},node=()=>({innerHTML:'',textContent:'',value:'',style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains:()=>false},setAttribute(){},getAttribute(){},addEventListener(){},querySelectorAll:()=>[],querySelector:()=>null,close(){},showModal(){},elements:{}});
const get=s=>/^#letter-/.test(s)?null:nodes[s]||=node();
const ctx={console,document:{querySelector:get,querySelectorAll:()=>[],addEventListener(){},createElement:node},localStorage:{getItem:()=>null,setItem(){}},location:{protocol:'file:',hostname:''},crypto:require('crypto').webcrypto,setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,queueMicrotask,confirm:()=>true,prompt:()=>'',structuredClone,TextEncoder,TextDecoder,Uint8Array,URL,Blob,AbortController};
ctx.window={scrollTo(){},addEventListener(){}};vm.createContext(ctx);require('./load-app.cjs').loadApp(ctx);
const run=code=>vm.runInContext(code,ctx),same=(code,expected,text)=>assert.deepStrictEqual(JSON.parse(JSON.stringify(run(code))),expected,text);

run(`data=emptyPortfolio();data.audience={landlord:true};data.objects=[{id:'h',name:'Testweg 1',units:['EG'],ownerId:'v'}];data.master={
 'Vermieter':[{'Vermieter-ID':'v','Name / Firma':'Vera Vermieterin','Straße und Hausnummer':'Hofweg 2',PLZ:'12345',Ort:'Musterstadt'}],
 'Häuser':[{'Haus-ID':'h',Bezeichnung:'Testweg 1',PLZ:'12345',Ort:'Musterstadt'}],'Wohnungen':[{'Wohnungs-ID':'e','Haus-ID':'h',Bezeichnung:'EG'}],
 'Mieter':[{'Mieter-ID':'a',Vorname:'Anna','Nachname / Firma':'Prüfstein'}],'Vertragspartner':[{'Vertrag-ID':'c','Mieter-ID':'a'}],
 'Mietverträge':[{'Vertrag-ID':'c','Wohnungs-ID':'e',Mietbeginn:'2020-05-01','Mietende (optional)':'','Kaltmiete EUR':500,'Nebenkosten EUR':100}]};
 data.bankCoverage=[{account:'K',from:'2026-10-01',to:'2026-12-27'}];data.bankRows=[{id:'1',account:'K',date:'2026-10-02',cents:60000,party:'Anna Prüfstein',label:'Miete',reference:''}];
 const c=data.master['Mietverträge'][0];act('rentAll');go('Mieteingänge');act('rentRemind:2026-11:c')`);
// Die Erinnerung nennt alle fehlenden Monate, ohne dass jemand etwas eintippt.
assert.strictEqual(run('page'),'Schreiben');
same(`letterDraft.tables[0].rows.map(r=>r[0])`,['November 2026','Dezember 2026']);
same(`letterDraft.recipient.split('\\n')`,['Anna Prüfstein','Testweg 1','12345 Musterstadt']);
assert(run(`letterDraft.text`).includes('1.200,00'));assert(run(`letterDraft.sender`).startsWith('Vera Vermieterin\nHofweg 2'));
assert(run(`letterDraft.closing`).endsWith('Vera Vermieterin'));assert(run(`letterDraft.closing`).includes('06.01.2027'));
// Gespeichert, geöffnet, noch einmal gespeichert: bleibt ein Dokument.
run(`letterDraft.subject='Bitte <b>zahlen</b>';storeLetter()`);assert(run(`letterPage(letterDraft)`).includes('Bitte &lt;b&gt;zahlen'));
run(`go('Schreiben')`);assert.strictEqual(run('letterDraft'),null);assert(get('#content').innerHTML.includes('Deine Schreiben'));
run(`act('view:'+data.docs[0].id)`);assert.strictEqual(run('letterDraft.subject'),'Bitte <b>zahlen</b>');run('storeLetter()');assert.strictEqual(run('data.docs.length'),1);
assert(run(`data.docs[0].extractedText`).includes('November 2026'));
// Entwürfe früherer Versionen lassen sich weiter öffnen und ändern.
run(`data.docs.push({id:'alt',name:'Mahnung alt.txt',type:'Mahnung',object:'h',date:'2026-01-01',fields:[],generated:true,generatedText:'Alter Text'});act('view:alt')`);
assert.strictEqual(run('letterDraft.plain&&letterDraft.text'),'Alter Text');run(`letterDraft.text='Neu';storeLetter()`);same(`[data.docs[1].name,data.docs[1].generatedText,!!data.docs[1].letter]`,['Mahnung alt.txt','Neu',false]);
// Ratenplan: Summe stimmt auf den Cent, kurze Monate enden am letzten Tag.
same(`ratePlan(10000,3,'2027-01-31')`,[{date:'2027-01-31',cents:3334},{date:'2027-02-28',cents:3333},{date:'2027-03-31',cents:3333}]);
// Mieterhöhung: Grenze ab der Miete vor drei Jahren, Wartezeit nach der letzten Änderung, dritter Monat nach Zugang.
same(`raiseLimits(c,20)`,{last:'2020-05-01',before:'2024-03-01',askFrom:'2021-05-01',from:'2027-03-01',base:500,now:500,max:600});
assert.strictEqual(run(`raiseLimits(c,15).max`),575);
// Kennt die App die Vorgeschichte nicht, zählen die Angaben des Vermieters. Maßgeblich ist der Zugang, nicht das Schreiben.
same(`(({last,askFrom,from,max})=>({last,askFrom,from,max}))(raiseLimits(c,20,'2027-01-02',{base:450,last:'2025-06-01'}))`,{last:'2025-06-01',askFrom:'2026-06-01',from:'2027-04-01',max:540});
same(`[raiseRecorded(c),raiseRecorded({...c,Mieten:[{from:'2020-05-01',cold:450},{from:'2023-01-01',cold:500}]},'2024-03-01')]`,[false,true]);
run(`{const x={...c,'Kaltmiete EUR':540};changeRent(x,c,'2025-12-15');Object.assign(c,x)}`);
same(`(({last,askFrom,from,base,max})=>({last,askFrom,from,base,max}))(raiseLimits(c,15))`,{last:'2025-12-15',askFrom:'2026-12-15',from:'2027-04-01',base:500,max:575});
// Nur neue Nebenkosten sind keine Mieterhöhung in diesem Sinn.
run(`{const x={...c,'Nebenkosten EUR':120};changeRent(x,c,'2026-06-01');Object.assign(c,x)}`);assert.strictEqual(run(`raiseLimits(c,15).last`),'2025-12-15');
run(`openLetter(raiseLetter(c,{rent:570,usual:600,reason:'mirror',detail:'Mietspiegel 2026, 8 bis 9 € je m²',from:'2027-04-01'}))`);
for(const text of ['31.03.2027','Mietspiegel 2026','§ 558 BGB'])assert(run(`letterText(letterDraft)`).includes(text),text);
assert(run(`letterText(letterDraft)`).includes('690,00'));
console.log('PASS Schreiben');

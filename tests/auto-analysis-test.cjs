const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const nodes=new Map();const get=x=>{if(!nodes.has(x))nodes.set(x,{innerHTML:'',textContent:'',value:'',style:{},classList:{add(){},remove(){}},addEventListener(){},querySelector(){return get('child')},querySelectorAll(){return []},showModal(){},close(){}});return nodes.get(x)};
const store=new Map();const context={console,crypto,document:{querySelector:get,addEventListener(){}},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},window:{scrollTo(){}},location:{protocol:'file:',hostname:''},Intl,Date,setTimeout,clearTimeout,structuredClone,URL,Blob};
vm.createContext(context);vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../dist/tax-year-rules.js'),'utf8'),context);vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../dist/app.js'),'utf8'),context);
const ev=s=>vm.runInContext(s,context);const now='2026-12-27T09:00:00Z';
assert.strictEqual(ev('unreadAnalysis("2026")'),0);
ev('year="2027";data.entries.push({id:"test",date:"2026-07-01",kind:"Ausgabe",category:"Reparatur",label:"Muster",amount:123,object:"a"});save("Buchung");');
assert(ev('unreadAnalysis("2026")')>0);assert.strictEqual(ev('unreadAnalysis("2027")'),0);
const previous=ev('unreadAnalysis("2026")');ev('save("Unverändert")');assert.strictEqual(ev('unreadAnalysis("2026")'),previous);
ev('data.docs.push({id:"invoice-test",type:"Rechnung",name:"Muster.pdf",date:"2026-05-01"});save("Rechnung archiviert")');
assert(ev('analysisFindings("2026").some(x=>x.title==="Nicht zugeordnete Rechnungen")'));
assert(!ev('analysisFindings("2027").some(x=>x.title==="Nicht zugeordnete Rechnungen")'));
ev('data.entries.push({id:"pay",date:"2026-05-02",kind:"Ausgabe",category:"Material",amount:10,docId:"invoice-test",object:"a"});save("Buchung verknüpft")');
assert(!ev('analysisFindings("2026").some(x=>x.title==="Nicht zugeordnete Rechnungen")'));
assert(ev('Object.hasOwn(data.autoAnalysis.years["2026"].resolved,"Nicht zugeordnete Rechnungen")'));
assert.strictEqual(ev('documentAnalysisYear({type:"Steuerbescheid",date:"2026-12-01",fields:[{name:"Steuerjahr",value:"2024"}]})'),'2024');
assert.strictEqual(ev('documentAnalysisYear({type:"Steuerbescheid",date:"2026-12-01"})'),'');
ev('data.docs.push({id:"assessment",type:"Steuerbescheid",name:"Musterbescheid",date:"2026-12-01",fields:[{name:"Steuerjahr",value:"2024"}]});save("Bescheid")');
assert(ev('analysisFindings("2024").some(x=>x.title==="Steuerbescheide abgleichen")'));
assert(!ev('analysisFindings("2026").some(x=>x.title==="Steuerbescheide abgleichen")'));
assert(store.has('immosteuer-v1'));assert(ev('year==="2027"'));
console.log('Automatic analysis: changed-year refresh, acknowledgement persistence, document evidence, resolved item, assessment-year separation OK');

// A saved calculation may not be presented as current after supporting data changes.
ev(`data.personalTax={'2026':{evidence:taxEvidenceSignature('2026'),parameters:{},result:{version:globalThis.ImmoTaxRuleVersion,candidates:[{label:'Testabzug',tax_difference_model:100}],combined:null}}}`);
assert(ev(`analysisFindings('2026').some(x=>x.title==='Persönliche Einkommensteuer & Abzüge'&&x.status==='Optimierungspotenzial')`));
ev(`data.entries.push({id:'stale-test',date:'2026-03-10',kind:'Ausgabe',amount:3,category:'Test',label:'Test'})`);
assert(ev(`analysisFindings('2026').some(x=>x.title==='Persönliche Einkommensteuer & Abzüge'&&x.status==='Daten fehlen')`));
console.log('Saved personal estimate invalidated when underlying evidence changes.');

// Reviewed assessment year and stale comparison are tied to the exact document snapshot.
ev(`data.docs.push({id:'reviewed-assessment',name:'Test Steuerbescheid',type:'Steuerbescheid',date:'2027-01-01',fields:[]});data.assessmentReviews={'reviewed-assessment':{year:'2025',fingerprint:assessmentFingerprint(data.docs.at(-1)),result:{differences:1,incomplete:0}}}`);
assert.strictEqual(ev(`documentAnalysisYear(data.docs.at(-1))`),'2025');assert(ev(`analysisFindings('2025').some(x=>x.title==='Bescheid-Werteabgleich'&&x.status==='Prüfvorschlag')`));
ev(`data.docs.at(-1).extractedText='Geänderter Testtext'`);assert.strictEqual(ev(`documentAnalysisYear(data.docs.at(-1))`),'');assert(ev(`analysisFindings('2025').some(x=>x.title==='Bescheid-Werteabgleich'&&x.status==='Daten fehlen')`));
console.log('Assessment confirmation is bound to version and tax year.');

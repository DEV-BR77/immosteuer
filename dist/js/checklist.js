'use strict';
// Prüfliste auf der Seite Spielraum: Kosten, die viele Vermieter vergessen. Jede Zeile lässt sich beantworten, damit die Liste kürzer wird.
// category und words finden Kosten, die schon gebucht sind. Zeilen ohne category sind Aufgaben ohne eigene Buchung.
// fits nennt, wozu eine Zeile in den Daten passt; solche Zeilen stehen oben, unpassende am Ende.

const EMPTY_FLATS=()=>unitsWithoutContract()?countOf(unitsWithoutContract(),'Wohnung ohne Mietvertrag','Wohnungen ohne Mietvertrag'):'';
const OFFICE='Beratung und Büro',ASSETS='Arbeitsmittel und Ausstattung';
const COST_CHECKS=[
 {key:'vacant',title:'Eine Wohnung steht leer',text:()=>'Zinsen, Grundsteuer und andere Kosten zählen weiter, solange du ernsthaft einen Mieter suchst. Hebe Anzeigen und Schriftverkehr auf.',fits:EMPTY_FLATS,source:'rental_costs'},
 {key:'taxback',title:'Grundsteuer zurückholen',text:()=>`Hattest du ${year} ohne deine Schuld weniger als die Hälfte der üblichen Miete, erlässt die Gemeinde auf Antrag ${percent(rentalRules.property_tax_relief.half*100)} der Grundsteuer, ganz ohne Miete ${percent(rentalRules.property_tax_relief.full*100)}. Der Antrag muss bis zum 31. März ${Number(year)+1} da sein.`,fits:EMPTY_FLATS,source:'property_tax_relief'},
 {key:'account',title:'Gebühren für das Mietkonto',text:()=>'Zählt für ein Konto, das du nur für die Vermietung nutzt.',category:OFFICE,words:/konto(?:führung|gebühr)|gebühr.*konto/i,source:'rental_costs'},
 {key:'office',title:'Telefon, Internet, Porto und Büromaterial',text:()=>'Zählt mit dem Anteil für die Vermietung. Notiere dir zum Beispiel einen typischen Monat und schätze danach.',category:OFFICE,words:/telefon|internet|porto|briefmarke|büromaterial|druckerpatrone/i,source:'rental_costs'},
 {key:'advice',title:'Steuerberatung und Steuerprogramm',text:()=>'Zählt mit dem Anteil für die Vermietung. Bitte die Kanzlei, ihn auf der Rechnung zu nennen.',category:OFFICE,words:/steuerberat|steuerprogramm|steuersoftware|lohnsteuerhilfe/i,source:'rental_costs'},
 {key:'loanfees',title:'Gebühren rund um das Darlehen',text:()=>'Notar und Grundbuch für die Grundschuld ziehst du sofort ab. Notar und Grundbuch für den Kauf selbst zählen dagegen zum Kaufpreis.',category:OFFICE,words:/grundschuld|bereitstellung|darlehensgebühr|bearbeitungsgebühr/i,fits:()=>{const n=data.objects.filter(o=>houseInterest(o)).length;return n?countOf(n,'Haus mit Darlehen','Häuser mit Darlehen'):''},source:'rental_costs'},
 {key:'ads',title:'Anzeigen und Makler für neue Mieter',text:()=>'Zählt, wenn du sie bezahlt hast. Ein Makler für den Hauskauf zählt zum Kaufpreis.',category:OFFICE,words:/makler|inserat|anzeige|immoscout|immobilienscout|immowelt/i,fits:EMPTY_FLATS,source:'rental_costs'},
 {key:'manager',title:'Hausverwaltung und Hausgeld',text:()=>'Bei Eigentumswohnungen zählt das Hausgeld ohne den Teil für die Rücklage. Die Rücklage zählt erst, wenn die Gemeinschaft davon etwas bezahlt.',category:'Hausverwaltung',words:/./,source:'reserve'},
 {key:'legal',title:'Anwalt, Gutachten und Rechtsschutz',text:()=>'Zum Beispiel bei Streit mit Mietern oder eine Rechtsschutzversicherung für Vermieter.',category:OFFICE,words:/anwalt|gutacht|rechtsschutz|gericht/i,source:'rental_costs'},
 {key:'club',title:'Vermieterverein, Fachbücher und Musterverträge',text:()=>'Zum Beispiel der Beitrag für Haus & Grund oder ein gekaufter Mietvertrag.',category:OFFICE,words:/haus ?(?:&|und|\+) ?grund|vermieterverein|mitgliedsbeitrag|fachbuch|mustervertrag|mietvertrag/i,source:'rental_costs'},
 {key:'furniture',title:'Möbel, Küche und Geräte in der Wohnung',text:()=>`Nur, was du mitvermietest. Bis ${roundEuro(rentalRules.small_asset_net)} ohne Umsatzsteuer je Stück ziehst du sofort ab, teurere Sachen über mehrere Jahre. Eine Einbauküche zählt als ein Stück.`,category:ASSETS,words:/möbel|küche|herd|kühlschrank|waschmaschine|spülmaschine|schrank|lampe/i,source:'small_assets'},
 {key:'tools',title:'Werkzeug, Leiter und Gartengeräte',text:()=>`Zählt, wenn du sie für deine Häuser gekauft hast. Bis ${roundEuro(rentalRules.small_asset_net)} ohne Umsatzsteuer je Stück ziehst du sofort ab.`,category:ASSETS,words:/werkzeug|leiter|bohr|säge|rasenmäher|garten|akkuschrauber|schneeschieber/i,source:'small_assets'},
 {key:'homeday',title:'Büroarbeit zu Hause',text:()=>`An Tagen, an denen du überwiegend zu Hause arbeitest, zählen ${roundEuro(rentalRules.home_day.day)}. Höchstens ${roundEuro(rentalRules.home_day.year)} im Jahr für alle Tätigkeiten zusammen, auch für deinen Beruf. Ein eigenes Arbeitszimmer brauchst du dafür nicht.`,category:OFFICE,words:/tagespauschale|homeoffice|home-office/i,source:'home_day'},
 {key:'journeys',title:'Längere Reisen für deine Häuser',text:()=>`Bahn und Hotel zählen, zum Beispiel für eine Eigentümerversammlung. Bist du mehr als acht Stunden unterwegs, kommen ${roundEuro(rentalRules.meal_day)} am Tag für Verpflegung dazu. Fahrten mit dem Auto trägst du oben ein.`,category:OFFICE,words:/\bbahn(?:ticket|fahrt|karte)?\b|hotel|verpflegung|reisekosten/i,source:'trips'},
 {key:'lifetime',title:'Haus schneller abschreiben',text:()=>'Ist ein Haus stark abgenutzt, kann ein Gutachten belegen, dass es kürzer hält als üblich. Dann ziehst du jedes Jahr mehr ab. Das Gutachten kostet Geld, sprich vorher mit deiner Steuerberatung.',fits:()=>{const n=data.objects.filter(o=>purchase(o).date&&purchase(o).built&&purchase(o).built<1980).length;return n?countOf(n,'Haus von vor 1980','Häuser von vor 1980'):''},source:'depreciation'}
];
const CHECKS_SHOWN=5;
let checksAll=false,checksDone=false;
// „Trifft nicht zu“ gilt dauerhaft, „Habe ich“ nur für das Jahr.
const checkStore=()=>{const all=data.costChecks||={},mine=all[currentOwner()||'']||={};mine.none||={};mine.have||={};return mine};
const checkAnswers=(owner,y=year)=>{const mine=data.costChecks?.[owner||'']||{};return {none:mine.none||{},have:mine.have?.[y]||{}}};
const checkEntry=(check,owner=currentOwner(),y=year)=>check.category&&yearView(y).find(e=>e.kind==='Ausgabe'&&!e.planned&&e.category===check.category&&(!owner||entryOwner(e)===owner)&&(e.costCheck===check.key||check.words.test(`${e.label} ${e.supplier||''}`)));
// booked, done, none, have (bezahlt, aber nicht gebucht) oder open
function checkState(check,owner=currentOwner()){
 const {none,have}=checkAnswers(owner);
 return checkEntry(check,owner)?'booked':none[check.key]?'none':have[check.key]?check.category?'have':'done':'open';
}
function checklistMarkup(owner){
 const rows=COST_CHECKS.map(check=>({check,state:checkState(check,owner),fits:check.fits?.()||''})),weight=r=>r.state==='have'?0:r.fits?1:r.check.fits?3:2,open=rows.filter(r=>['open','have'].includes(r.state)).sort((a,b)=>weight(a)-weight(b)),done=rows.filter(r=>!open.includes(r));
 const source=check=>` <a href="${esc(rentalRules.sources[check.source])}" target="_blank" rel="noopener noreferrer">Quelle</a>`;
 const line=({check,state,fits})=>`<li class="hint check-line"><div><strong>${esc(check.title)}</strong><p>${esc(check.text())}${source(check)}</p>${state==='have'?`<small>Du hast das, aber ${year} ist es noch nicht gebucht.</small>`:fits?`<small>Passt zu deinen Daten: ${esc(fits)}</small>`:''}</div><div class="actions">${state==='have'?plainButton('checkUndo:'+check.key,'Doch nicht')+plainButton('checkBook:'+check.key,'Buchen','primary'):plainButton('checkNone:'+check.key,'Trifft nicht zu')+plainButton('checkHave:'+check.key,check.category?'Habe ich':'Erledigt','primary')}</div></li>`;
 const doneText={booked:'Gebucht',none:'Trifft nicht zu',done:'Erledigt'};
 const shown=checksAll?open:open.slice(0,Math.max(CHECKS_SHOWN,open.filter(r=>r.state==='have').length)),rest=open.length-shown.length;
 return `<div class="card" id="costChecks"><div class="toolbar"><h2>Wird oft vergessen</h2><span class="muted">${done.length} von ${rows.length} geprüft</span></div><p class="muted">Auch diese Kosten kannst du abziehen. Geh die Liste einmal durch, dann bleibt nur stehen, was für dich noch offen ist.</p>
 ${open.length?`<ol>${shown.map(line).join('')}</ol>`:`<p>Für ${year} hast du alles geprüft.</p>`}
 <div class="actions">${rest?btn('checksMore',`${rest} weitere zeigen`):''}${done.length?btn('checksDone',checksDone?'Geprüfte ausblenden':'Geprüfte zeigen'):''}</div>
 ${checksDone&&done.length?`<ol>${done.map(({check,state})=>`<li class="hint"><div><strong>${esc(check.title)}</strong><small>${doneText[state]}</small></div><div class="actions">${state==='booked'?plainButton('editentry:'+checkEntry(check,owner).id,'Buchung ansehen'):plainButton('checkUndo:'+check.key,'Wieder öffnen')}</div></li>`).join('')}</ol>`:''}</div>`;
}
function checklistAction(key,value){
 const change=fn=>{const store=checkStore();store.have[year]||={};fn(store,store.have[year]);save('Prüfliste geändert');render()},check=COST_CHECKS.find(c=>c.key===value);
 const actions={
  checkHave:()=>change((store,have)=>{delete store.none[value];have[value]=true}),
  checkNone:()=>change((store,have)=>{delete have[value];store.none[value]=true}),
  checkUndo:()=>change((store,have)=>{delete have[value];delete store.none[value]}),
  checkBook:()=>entryUI('',{kind:'Ausgabe',category:check.category,label:check.title,ownerId:currentOwner()||'',costCheck:value,date:today().startsWith(year)?today():year+'-12-31'}),
  checksMore:()=>{checksAll=true;render()},checksDone:()=>{checksDone=!checksDone;render()}
 };
 if(!actions[key])return false;
 actions[key]();return true;
}

'use strict';
// Hinweise (Glocke): vergleicht die eigenen Daten mit geprüften Regeln und mit neuen Meldungen. Läuft nur auf diesem Rechner.
// Ein Betrag steht nur an Hinweisen aus geprüften Regeln. Eine Meldung wird nie zu einer Ersparnis, sondern zu einer Prüfaufgabe.

const HINT_GROUPS=[
 ['watch','Bitte beachten','Hier drohen Kosten, oder ein Abzug geht verloren.'],
 ['save','Du kannst sparen','Geprüfte Steuerregeln, angewendet auf deine Daten.'],
 ['check','Könnte dich betreffen','Neue Meldungen, die zu deinen Daten passen. Noch kein sicherer Vorteil.'],
 ['todo','Noch zu erledigen','']
];
const HINT_PAUSE_DAYS=7,NEWS_DAYS=365;
const dayPlus=days=>{const d=new Date(today()+'T12:00:00');d.setDate(d.getDate()+days);return d.toLocaleDateString('sv')};
const entriesBy=(categories,words)=>data.entries.filter(e=>e.kind==='Ausgabe'&&!e.planned&&categories.includes(e.category)&&(!words||words.test(e.label)));
const listNames=list=>list.length>2?`${list.slice(0,2).join(', ')} und ${list.length-2} weitere`:list.join(' und ');
const housesWith=test=>data.objects.filter(test);

// Welche Meldung zu welchen Daten passt. fits() nennt den Grund, oder nichts, wenn es keinen gibt. about sagt in einem Satz, worum es geht.
// Die erste passende Zeile zählt, deshalb steht Besonderes vor Allgemeinem.
const STATE_WORDS={Hessen:/hessisch|\bhessen/i,Hamburg:/hamburg/i,Bayern:/bayerisch|\bbayern/i,'Baden-Württemberg':/baden-württemberg|landesgrundsteuergesetz/i,Niedersachsen:/niedersächs|\bniedersachsen/i,Sachsen:/(?:^|[^r])sächsisch|\bsachsen\b(?!-)/i,Saarland:/saarländ|\bsaarland/i};
const stateIn=text=>Object.keys(STATE_WORDS).find(name=>STATE_WORDS[name].test(text));
const NEWS_RULES=[
 {about:'Es geht darum, wie die Grundsteuer berechnet wird.',ask:'Hast du gegen einen Grundsteuerbescheid Einspruch eingelegt? Dann prüfe, was die Meldung dafür bedeutet.',words:/grundsteuer/i,
  fits:text=>{const land=stateIn(text),houses=housesWith(o=>land?houseRow(o).Bundesland===land:true);return houses.length&&(land?`Bundesland ${land}, ${listNames(houses.map(o=>o.name))}`:`Grundsteuer, ${countOf(houses.length,'Haus','Häuser')}`)}},
 {about:'Es geht um Schäden durch den Bergbau und wer die Kosten abziehen kann.',ask:'Prüfe, ob der Schaden bei dir vom Bergbau kommt.',words:/bergschäd|bergbau/i,
  fits:()=>{const hits=entriesBy(REPAIRS,/\briss|risse|setzung|bergschad/i);return hits.length&&`${countOf(hits.length,'Reparatur','Reparaturen')} mit dem Wort „Riss“ oder „Setzung“`}},
 {about:'Es geht um Reparaturen kurz nach dem Kauf, die zum Kaufpreis zählen können.',ask:'Lies nach, ob sich an der Grenze der ersten drei Jahre etwas ändert.',words:/anschaffungsnah/i,
  fits:()=>{const houses=housesWith(o=>repairWatch(o,today().slice(0,4)));return houses.length&&`Kaufdatum, ${listNames(houses.map(o=>o.name))}`}},
 {about:'Es geht darum, wann Reparaturen sofort abziehbar sind und wann nicht.',ask:'Vergleiche den Fall mit deinen größeren Reparaturen.',words:/erhaltungsaufw|instandsetz|modernisierungsaufw/i,
  fits:()=>{const hits=entriesBy(REPAIRS);return hits.length&&`Kostenart Reparatur, ${countOf(hits.length,'Buchung','Buchungen')}`}},
 {about:'Es geht um ein Haus, das schneller abgeschrieben werden kann als üblich.',ask:'Prüfe, ob ein Gutachten für dein Haus sinnvoll ist.',words:/nutzungsdauer/i,
  fits:()=>{const houses=housesWith(o=>purchase(o).date&&amountOf(houseRow(o).Baujahr)<1980&&houseRow(o).Baujahr);return houses.length&&`Baujahr vor 1980, ${listNames(houses.map(o=>o.name))}`}},
 {about:'Es geht um die zusätzliche Abschreibung für neue Mietwohnungen.',ask:'Prüfe, ob dein Neubau die Bedingungen erfüllt.',words:/sonderabschreibung|§\s*7b\b/i,
  fits:()=>{const houses=housesWith(o=>Number(houseRow(o).Baujahr)>=2018);return houses.length&&`Baujahr ab 2018, ${listNames(houses.map(o=>o.name))}`}},
 {about:'Es geht um die Abschreibung von Gebäuden.',ask:'Prüfe, ob sich der Satz oder die Bedingungen für dein Haus ändern.',words:/absetzung(?:en)? für abnutzung|gebäude-?afa|gebäudeabschreibung/i,
  fits:()=>{const houses=housesWith(o=>depreciation(o,today().slice(0,4))?.amount>0);return houses.length&&`Abschreibung, ${countOf(houses.length,'Haus','Häuser')}`}},
 {about:'Es geht um Zinsen für Darlehen.',ask:'Prüfe, ob dein Darlehen betroffen ist.',words:/schuldzins|vorfälligkeit|darlehenszins/i,
  fits:()=>{const houses=housesWith(o=>houseInterest(o,today().slice(0,4)));return houses.length&&`Darlehenszinsen, ${listNames(houses.map(o=>o.name))}`}},
 {about:'Es geht um Wohnungen, die günstiger vermietet werden als üblich.',ask:'Vergleiche die Miete deiner Angehörigen mit der üblichen Miete.',words:/verbilligt|angehörige[nr]?.{0,40}(?:miet|wohn)|(?:miet|wohn).{0,40}angehörige/i,
  fits:()=>{const n=relativeContracts().length;return n&&`Vermietung an Angehörige, ${countOf(n,'Wohnung','Wohnungen')}`}},
 {about:'Es geht um die Steuer beim Verkauf eines Hauses in den ersten zehn Jahren.',ask:'Wichtig, falls du ein Haus verkaufen willst.',words:/privates veräußerungsgeschäft|private[nr]? veräußerungsgeschäft|spekulationsfrist/i,
  fits:()=>{const limit=dayPlus(-3652),houses=housesWith(o=>purchase(o).date>limit);return houses.length&&`Kauf vor weniger als zehn Jahren, ${listNames(houses.map(o=>o.name))}`}},
 {about:'Es geht um die Steuer beim Kauf eines Grundstücks.',ask:'Prüfe deinen Bescheid über die Grunderwerbsteuer.',words:/grunderwerbsteuer/i,
  fits:()=>{const limit=dayPlus(-1461),houses=housesWith(o=>purchase(o).date>limit);return houses.length&&`Kauf in den letzten vier Jahren, ${listNames(houses.map(o=>o.name))}`}},
 {about:'Es geht um Mieterhöhungen oder die zulässige Miete.',ask:'Lies nach, bevor du die nächste Miete änderst.',words:/mieterhöh|mietpreis|mietspiegel|§\s*55[89]\b/i,
  fits:()=>{const n=masterRows('Mietverträge').filter(c=>!contractEnded(c)).length;return n&&countOf(n,'laufender Mietvertrag','laufende Mietverträge')}},
 {about:'Es geht um Neben- oder Heizkosten, die Mieter bezahlen.',ask:'Prüfe das vor deiner nächsten Nebenkostenabrechnung.',words:/betriebskosten|heizkosten/i,
  fits:()=>{const n=masterRows('Mietverträge').filter(c=>!contractEnded(c)).length;return n&&countOf(n,'laufender Mietvertrag','laufende Mietverträge')}},
 {about:'Es geht um kleine Beschäftigungen, zum Beispiel für Garten oder Treppenhaus.',ask:'Prüfe, ob sich für deine Hilfe etwas ändert.',words:/minijob|geringfügig/i,commercial:false,
  fits:()=>{const hits=entriesBy(['Personal']);return hits.length&&`Kostenart Personal, ${countOf(hits.length,'Buchung','Buchungen')}`}},
 {about:'Es geht um Gewerbe oder Umsatzsteuer.',ask:'Prüfe das mit deiner Steuerberatung.',words:/gewerbesteuer|umsatzsteuer|vorsteuer|investitionsabzug|grundstückshandel/i,commercial:true,
  fits:()=>business()&&'Gewerbliche Nutzung'}
];
const newsText=x=>[legalTitle(x),x.preview].filter(Boolean).join(' ');
// Im Titel reicht ein Stichwort. Im Text zählt nur, was der Titel nicht schon einem anderen Thema zuordnet.
const newsRule=x=>NEWS_RULES.find(r=>r.words.test(legalTitle(x)))||NEWS_RULES.find(r=>r.words.test(x.preview||''));
function newsMatch(x){
 const rule=newsRule(x);if(!rule)return null;
 // Das Bundesland gilt nur, wenn es im Titel steht. Im Text werden oft mehrere Länder genannt.
 const found=rule.fits(rule.words.test(legalTitle(x))?legalTitle(x):newsText(x));return found?{rule,found}:null;
}

// Zinsen vom Konto, die noch nicht gebucht sind. Hat jemand die Jahressumme eingetragen, sind sie darin schon enthalten.
const unbookedInterest=()=>{const y=today().slice(0,4);return data.objects.some(o=>amountOf(houseYear(o,y).interest))?[]:(data.bankRows||[]).filter(r=>!bankRowDone(r)&&r.date.startsWith(y)&&isInterest(r))};
function allHints(){
 const list=[],y=today().slice(0,4),add=(group,key,title,text,action,label,more={})=>list.push({group,key,title,text,action,label,...more});
 if(letsProperty()){
  for(const house of data.objects){
   const w=repairWatch(house,y);if(!w||w.limit<=0||w.spent<w.limit*.7)continue;
   add('watch','repair:'+house.id,w.over?`${house.name}: Reparaturgrenze überschritten`:`${house.name}: nur noch ${roundEuro(w.left)} bis zur Reparaturgrenze`,w.over?`Seit dem Kauf am ${showDate(w.bought)} sind ${roundEuro(w.spent)} gebucht, die Grenze liegt bei ${roundEuro(w.limit)} ohne Umsatzsteuer. Die Kosten musst du wahrscheinlich über viele Jahre verteilen. Sprich mit deiner Steuerberatung.`:`Seit dem Kauf am ${showDate(w.bought)} hast du ${roundEuro(w.spent)} gebucht. Über ${roundEuro(w.limit)} zählen alle Reparaturen zum Kaufpreis und lassen sich nur über viele Jahre abziehen. Schiebe größere Arbeiten möglichst hinter den ${showDate(w.until)}.`,'repairCalc:'+house.id,'Rechenweg',{found:`Kaufdatum, Gebäudewert ${roundEuro(buildingBase(house))} und ${countOf(w.entries.length,'Buchung','Buchungen')}`});
  }
  for(const c of relativeContracts()){
   const r=relativeRent(c);if(!r||r.share>=rentalRules.relatives.full_from)continue;
   add('watch','relative:'+c['Vertrag-ID'],`${unitLabel(c['Wohnungs-ID'])}: Miete für Angehörige ist niedrig`,`Du nimmst ${percent(r.share*100)} der üblichen Miete. Ab ${percent(rentalRules.relatives.full_from*100)} ziehst du alle Kosten der Wohnung sicher ab. Es fehlen ${roundEuro(r.missing)} im Monat.`,'marginOpen','Ansehen',{found:'Mietvertrag und übliche Miete'});
  }
  for(const row of unbookedInterest()){
   const amount=Math.abs(row.cents)/100,saved=taxSaving(currentOwner(),amount,y);
   add('save','bank:'+row.id,'Zinsen sind bezahlt, aber nicht gebucht',`Auf dem Konto ${row.account} stehen ${euro(amount)} Zinsen${row.party?` an ${row.party}`:''}. Ohne Buchung fehlen sie bei deinen Abzügen.`,'bankMatch:'+row.id,'Buchen',{amount:saved?`spart ${aboutEuro(saved)}`:'',found:`Kontoauszug vom ${showDate(row.date)}`});
  }
  const gaps=owners().length?owners().flatMap(o=>missingCosts(o.id,y)):missingCosts('',y);
  if(gaps.length)add('save','costs:'+y,gaps.length===1?'Eine Ausgabe fehlt vielleicht noch':`${gaps.length} Ausgaben fehlen vielleicht noch`,`${listNames(gaps.map(g=>g.house.name+', '+g.category))}: Im letzten Jahr gebucht, ${y} noch nicht.`,'marginOpen','Ansehen',{found:`Buchungen aus ${Number(y)-1}`});
  const oldest=dayPlus(-NEWS_DAYS);
  for(const x of legalState?.items||[]){
   if(!legalRelevant(x)||legalDate(x)<oldest)continue;const match=newsMatch(x);if(!match)continue;
   add('check','news:'+x.id,legalTitle(x),`${match.rule.about} ${match.rule.ask}`,'newsCheck:'+x.id,'Prüfen',{found:match.found});
  }
 }
 assessmentHints(add);priceHints(add);
 const plural=countOf,missingState=letsProperty()&&!setupVisible()?housesWith(o=>!houseRow(o).Bundesland):[];
 const open=openCategories().reduce((n,g)=>n+g.count,0);if(open)add('todo','categories',plural(open,'Buchung braucht','Buchungen brauchen')+' eine feste Kategorie','Erst dann weiß die App, ob eine Ausgabe abziehbar ist.','categoryReview','Zuordnen');
 const interest=new Set(unbookedInterest().map(r=>r.id)),rents=letsProperty()&&data.bankRows?.length?rentSafe():{groups:[],months:[]},rentRows=new Set(rents.groups.map(g=>g.row.id)),bank=(data.bankRows||[]).filter(r=>!bankRowDone(r)&&!interest.has(r.id)&&!rentRows.has(r.id)).length;
 const late=lateRents(rents);
 for(const tenancy of new Set(late.map(m=>m.tenancyId))){const months=late.filter(m=>m.tenancyId===tenancy),c=rentContract(tenancy);add('watch',`rent:${tenancy}:${months.at(-1).month}`,`${rentWho(c)}: ${euro(months.reduce((n,m)=>n+m.openCents,0)/100)} Miete fehlen`,`Offen für ${listNames(months.map(m=>monthName(m.month)))}.`,'rentOpen','Ansehen',{found:'Mietvertrag und Kontoauszug'})}
 if(letsProperty())for(const {house,open} of openCharges()){const y=String(thisYear()-1);add(today().slice(5,7)>='10'?'watch':'todo',`charges:${y}:${house.id}`,`${house.name}: Nebenkosten ${y} abrechnen`,`Für ${countOf(open.length,'Mieter','Mieter')} fehlt die Abrechnung. Sie muss bis zum 31.12.${thisYear()} ankommen, sonst entfällt eine Nachzahlung.`,`chargesOpen:${y}:${house.id}`,'Abrechnen')}
 if(rentRows.size)add('todo','rents',plural(rentRows.size,'Mieteingang ist','Mieteingänge sind')+' erkannt','Mit einem Klick werden sie als Miete gebucht.','rentOpen','Ansehen');
 if(bank)add('todo','bank',plural(bank,'Kontobewegung ist','Kontobewegungen sind')+' noch offen','Ordne sie einer Buchung zu oder lege eine neue an.','bankOpen','Öffnen');
 const invoices=data.docs.filter(openInvoice);if(invoices.length)add('todo','invoices',plural(invoices.length,'Rechnung ist','Rechnungen sind')+' nicht gebucht',listNames(invoices.map(d=>d.name)),invoices.length===1?'bookdoc:'+invoices[0].id:'invoicesOpen',invoices.length===1?'Buchen':'Ansehen');
 if(letsProperty()&&!setupVisible()){
  if(!data.objects.length)add('todo','house','Es ist noch kein Haus eingetragen','','addobj','Haus anlegen');
  const flats=unitsWithoutContract();if(flats)add('todo','contracts',plural(flats,'Wohnung hat','Wohnungen haben')+' keinen Mietvertrag','Steht eine Wohnung leer, kannst du das dort eintragen.','stepOpen:flat','Eintragen');
  if(missingState.length)add('todo','state',plural(missingState.length,'Haus hat','Häuser haben')+' noch kein Bundesland','Damit findet die App passende Meldungen zur Grundsteuer.','stepOpen:house:'+missingState[0].id,'Eintragen');
 }
 if(!demoMode&&document.documentElement&&!vaultRecovery)add('todo','recovery','Der Wiederherstellungsschlüssel fehlt','Vergisst du dein Passwort, sind deine Daten sonst verloren.','recoveryNew','Erstellen');
 if(!setupVisible()&&!demoMode&&!backupActive())add('todo','backup','Es läuft keine automatische Sicherung','Bei einem Defekt wären deine Daten verloren.','vaultBackupConfig','Ordner wählen');
 return list;
}
const hintStore=()=>data.hints||={later:{},done:{},noted:{}};
// „Später“ blendet eine Woche aus, eine beantwortete Prüfaufgabe kommt nicht wieder.
const hintHidden=h=>{const {later={},done={}}=data.hints||{};return !!done[h.key]||later[h.key]>today()};
const hints=()=>allHints().filter(h=>!hintHidden(h));
const hintRow=h=>`<li class="hint"><div><strong>${esc(h.title)}</strong>${h.text?`<p>${esc(h.text)}</p>`:''}${h.found?`<small>Gefunden über: ${esc(h.found)}</small>`:''}</div><div class="actions">${h.amount?`<b>${esc(h.amount)}</b>`:''}${plainButton('hintLater:'+h.key,'Später')}${plainButton(h.action,h.label,'primary')}</div></li>`;
function hintsUI(){
 const list=hints(),paused=allHints().length-list.length,noted=Object.values(data.hints?.noted||{});
 pageActions(paused?btn('hintsBack','Ausgeblendete wieder zeigen'):'');
 C.innerHTML=`<div class="setup">${HINT_GROUPS.map(([key,title,text])=>{const rows=list.filter(h=>h.group===key);return rows.length?`<div class="card hint-${key}"><h2>${title}</h2>${text?`<p class="muted">${text}</p>`:''}<ol>${rows.map(hintRow).join('')}</ol></div>`:''}).join('')||'<div class="card empty">Im Moment gibt es nichts zu tun.<br>Die App prüft nach jeder Änderung und nach jedem Abruf der Gesetze.</div>'}
 ${noted.length?`<div class="card"><h2>Gemerkt für die Steuerberatung</h2><ol>${noted.map(n=>`<li class="hint"><div><strong>${esc(n.title)}</strong><small>Gemerkt am ${showDate(n.date)}</small></div><div class="actions"><a class="button" href="${legalSafeLink(n.url)}" target="_blank" rel="noopener noreferrer">Original lesen</a>${plainButton('noteDrop:'+n.id,'Entfernen')}</div></li>`).join('')}</ol></div>`:''}
 <p class="muted">Verglichen werden Bundesland, Baujahr, Kaufdatum, Kostenart und Nutzung, nur auf deinem Rechner. ${btn('hintsHow','So prüft die App')}</p></div>`;
}
function homeHintsMarkup(){
 const list=hints(),titles=Object.fromEntries(HINT_GROUPS);
 return `<div class="card"><div class="toolbar"><h2>Hinweise</h2>${list.length?plainButton('hintsOpen','Alle ansehen','linklike'):''}</div>${list.length?`<ol class="home-hints">${list.slice(0,3).map(h=>`<li><div><strong class="hint-${h.group}">${titles[h.group]}</strong><small>${esc(h.title)}</small></div>${plainButton(h.action,'Ansehen')}</li>`).join('')}</ol>`:'<p class="muted">Im Moment gibt es nichts zu tun.</p>'}</div>`;
}
const infoDialog=(title,html,more='')=>{
 $('#modal').classList.remove('wide-dialog');$('#modalcontent').innerHTML=`<h2>${esc(title)}</h2>${html}<div class="actions dialog-actions">${more}<button type="button" id="infoClose">Schließen</button></div>`;
 $('#modalform').onsubmit=e=>e.preventDefault();$('#infoClose').onclick=()=>$('#modal').close();if(!$('#modal').open)$('#modal').showModal();$('#modal').scrollTop=0;
};
const calcRows=rows=>`<div class="calc">${rows.map(([text,sub,value])=>`<div><span>${esc(text)}${sub?`<small>${esc(sub)}</small>`:''}</span><b>${esc(value)}</b></div>`).join('')}</div>`;
function repairCalc(key){
 const house=data.objects.find(o=>o.id===key),w=house&&repairWatch(house,today().slice(0,4));if(!w)return;
 infoDialog('Reparaturgrenze '+house.name,calcRows([['Grenze',`${percent(rentalRules.repair_limit*100)} von ${roundEuro(buildingBase(house))} Gebäudewert`,roundEuro(w.limit)],['Bisher gebucht',`${countOf(w.entries.length,'Buchung','Buchungen')} seit dem ${showDate(w.bought)}`,roundEuro(w.spent)],[w.over?'Darüber':`Noch frei bis ${showDate(w.until)}`,'',roundEuro(w.over?w.spent-w.limit:w.left)]])+`<p class="muted">Die Grenze gilt ohne Umsatzsteuer, deine Buchungen enthalten sie meist. Es bleibt also eher etwas mehr Luft. Jährlich übliche Wartung zählt nicht mit. <a href="${esc(rentalRules.sources.repairs)}" target="_blank" rel="noopener noreferrer">§ 6 Einkommensteuergesetz</a></p>`,w.entries.length?plainButton('repairEntries:'+house.id,'Buchungen ansehen'):'');
}
function newsCheck(key){
 const x=legalState?.items?.find(i=>i.id===key),match=x&&newsMatch(x);if(!match)return;
 infoDialog('Betrifft dich das?',`<p><strong>${esc(legalTitle(x))}</strong></p><p>${esc(match.rule.about)} ${esc(match.rule.ask)}</p><p class="muted">Gefunden über: ${esc(match.found)}. Ob daraus ein Vorteil wird, steht nicht fest. Deshalb nennt die App keine Ersparnis.</p>`,plainButton('newsAnswer:no:'+key,'Trifft nicht zu')+plainButton('legalMore:'+key,'Meldung lesen')+plainButton('newsAnswer:yes:'+key,'Für die Steuerberatung merken','primary'));
}
function hintsAction(key,value){
 const store=hintStore,redraw=()=>{save('Hinweise geändert');render()};
 const actions={
  hintsOpen:()=>go('Hinweise'),hintsBack:()=>{store().later={};store().done={};redraw()},
  hintLater:()=>{store().later[value]=dayPlus(HINT_PAUSE_DAYS);redraw();notice('Kommt in einer Woche wieder.')},
  newsCheck:()=>newsCheck(value),repairCalc:()=>repairCalc(value),
  repairEntries:()=>{const w=repairWatch(data.objects.find(o=>o.id===value),today().slice(0,4));$('#modal').close();if(w)openList('bookings','Buchungen',{only:{label:'Reparaturen seit dem Kauf',ids:w.entries.map(e=>e.id)}})},
  newsAnswer:()=>{
   const [answer,...rest]=value.split(':'),item=legalState?.items?.find(i=>i.id===rest.join(':'));$('#modal').close();if(!item)return;
   store().done['news:'+item.id]=today();if(answer==='yes')store().noted[item.id]={id:item.id,title:legalTitle(item),url:item.url,date:today()};redraw();notice(answer==='yes'?'Gemerkt. Du findest es unten auf dieser Seite.':'Erledigt. Der Hinweis kommt nicht wieder.')},
  noteDrop:()=>{delete store().noted[value];redraw()},
  invoicesOpen:()=>openList('archive','Dokumente',{picks:{state:'Noch nicht gebucht'}}),
  hintsHow:()=>infoDialog('So prüft die App',calcRows([['1. Deine Daten','Buchungen, Rechnungen, Häuser und Mietverträge. Alles bleibt auf deinem Rechner.',''],['2. Geprüfte Regeln','Feste Rechenwege mit Rechtsgrundlage. Nur sie nennen einen Betrag. Neue Regeln kommen mit einer neuen Version der App.',''],['3. Neue Meldungen','Die App vergleicht feste Merkmale wie Bundesland oder Kostenart. Passt etwas, bekommst du eine Prüfaufgabe ohne Betrag.',''],['4. Die KI','Sie erklärt Texte in einfachen Worten. Sie entscheidet nicht, ob etwas für dich gilt.','']]))
 };
 if(!actions[key])return false;
 actions[key]();return true;
}

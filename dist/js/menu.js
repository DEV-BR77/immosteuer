'use strict';
// Zielgruppen, Einstieg, Menü mit Unterseiten und die nächsten Aufgaben.

const AUDIENCES=[
  {key:'landlord',label:'Private Vermietung',text:'Häuser, Mieter, Schreiben, Zahlungen und Dokumente.'},
 {key:'business',label:'Gewerbliche Vermietung oder Gewerbe',text:'Zusätzlich Fahrzeuge, Personal, Investitionen und Umsatzsteuer.'},
 {key:'employed',label:'Angestellt',beta:true,text:'Belege sammeln geht schon. Fragen und Empfehlungen für Angestellte kommen mit Version 2.'}
];
// Ohne Auswahl (oder mit „alles anzeigen“) bleibt alles sichtbar.
function isAudience(...keys){const a=data.audience;return !a||!AUDIENCES.some(x=>a[x.key])||keys.some(k=>a[k])}
const letsProperty=()=>isAudience('landlord','business')||data.objects.length>0;
const hasMasterData=()=>Object.values(data.master||{}).some(rows=>rows?.length);

// Rechenmodelle und Prüfpunkte öffnen sich über „Für Fortgeschrittene“ auf der Steuerseite.
const advancedTax=()=>['Steueranalyse','Szenariorechner'].includes(page);

// Seiten mit vorhandenen Daten werden nie ausgeblendet.
const MENU=[
 {name:'Start',icon:'◫',pages:[{page:'Übersicht',also:['Einstieg']},{page:'Einrichtung',show:()=>page==='Einrichtung'||setupVisible()}]},
 {name:'Immobilien',icon:'⌂',pages:[{page:'Objekte & Wohnungen',also:['Haus'],show:letsProperty},{page:'Stammdaten',show:()=>letsProperty()||hasMasterData()},{page:'Mietdokumente',show:letsProperty}]},
 {name:'Finanzen',icon:'▤',pages:[{page:'Buchungen'},{page:'Kontoauszüge'}]},
 {name:'Dokumente',icon:'▧',pages:[{page:'Dokumente',also:['Dokument anlernen']}]},
 {name:'Steuern',icon:'◈',pages:[{page:'Steuern sparen'},{page:'Gesetze & Urteile',show:letsProperty},{page:'Steueranalyse',show:advancedTax},{page:'Szenariorechner',show:advancedTax},{page:'Fahrzeuge',show:()=>isAudience('business')||data.vehicles.length>0}]},
 {name:'Einstellungen',icon:'⚙',pages:['Mein Profil','Sicherung','Daten','Assistent & Sprache','Rechtsquellen','Aktualisierung'].map(page=>({page}))}
];
const visiblePages=section=>section.pages.filter(p=>!p.show||p.show());
const isPage=(entry,name)=>entry.page===name||!!entry.also?.includes(name);
const sectionOf=name=>MENU.find(s=>s.pages.some(p=>isPage(p,name)));
function navMarkup(){if(page==='Einstieg')return '';const active=sectionOf(page);return MENU.filter(s=>visiblePages(s).length).map(s=>`<button data-page="${esc(visiblePages(s)[0].page)}" class="${s===active?'active':''}" ${s===active?'aria-current="true"':''}><span class="ico">${s.icon}</span>${s.name}</button>`).join('')}
function subnavMarkup(){if(page==='Einstieg')return '';const section=sectionOf(page),pages=section?visiblePages(section):[];return pages.length<2?'':pages.map(p=>`<button data-page="${esc(p.page)}" class="${isPage(p,page)?'active':''}" ${isPage(p,page)?'aria-current="page"':''}>${esc(p.page)}</button>`).join('')}

const startPage=()=>data.audience?'Übersicht':'Einstieg';
const audienceFields=()=>`<div class="tiles">${AUDIENCES.map(a=>`<label class="tile choice"><input type="checkbox" data-audience="${a.key}" ${data.audience?.[a.key]?'checked':''}>${tileIcon(a.key)}<strong>${a.label}${a.beta?' <span class="beta">Beta</span>':''}</strong><span>${a.text}</span></label>`).join('')}</div>`;
const readAudience=root=>Object.fromEntries([...root.querySelectorAll('[data-audience]')].map(x=>[x.dataset.audience,x.checked]));
function welcomeUI(){
 C.innerHTML=`<p class="lead">Was trifft auf dich zu? Wähle eine oder mehrere Kacheln. Die App zeigt dann nur, was du brauchst.</p><div id="audienceFields">${audienceFields()}</div><div class="actions"><button type="button" class="primary" id="audienceSave" disabled>Weiter</button><button type="button" id="audienceAll">Ich bin nicht sicher, alles anzeigen</button></div><p class="muted">Du kannst die Auswahl jederzeit in den Einstellungen ändern. Ob eine Vermietung steuerlich gewerblich ist, entscheidet die App nicht.</p>`;
 const fields=$('#audienceFields'),next=$('#audienceSave'),chosen=()=>Object.values(readAudience(fields)).some(Boolean);
 fields.onchange=()=>next.disabled=!chosen();next.disabled=!chosen();
 const finish=async audience=>{
  if(demoMode)data=makeDemo(audience);
  data.audience=audience;await save('Auswahl gespeichert');
  go(!demoMode&&isInitialEmpty()&&letsProperty()?'Einrichtung':'Übersicht');
 };
 next.onclick=()=>finish(readAudience(fields));$('#audienceAll').onclick=()=>finish({});
}
const audienceSettings=()=>`<div class="card" id="audienceCard"><h2>Dafür nutze ich die App</h2><p class="muted">Die App zeigt dann nur, was dazu passt. Wo schon Daten liegen, bleibt alles sichtbar.</p><div id="audienceFields">${audienceFields()}</div></div>`;
function bindAudienceSettings(){$('#audienceFields').querySelectorAll('[data-audience]').forEach(x=>x.onchange=()=>{data.audience=readAudience($('#audienceFields'));saveSetting('Auswahl geändert');renderNavigation()})}

// Prüfpunkte, die nur für bestimmte Zielgruppen gelten. Ein errechneter Vorteil wird immer gezeigt.
const FINDING_AUDIENCE={
 'Einkunftsart & Rechtsform':['landlord','business'],'Gebäudeabschreibung (AfA)':['landlord','business'],'Finanzierung & Schuldzinsen':['landlord','business'],'Reparatur & Modernisierung':['landlord','business'],'Umsatzsteuer & E-Rechnung':['landlord','business'],
 'Personal & Fremdleistungen':['business'],'Investitionen & § 7g':['business'],'Gewerbesteuer & Strukturwechsel':['business'],'Investitionsbooster bis Ende 2027':['business'],'Arbeitgeberleistungen & Zusatzvergütung':['business']
};
const relevantFinding=x=>!FINDING_AUDIENCE[x.title]||x.status==='Optimierungspotenzial'||isAudience(...FINDING_AUDIENCE[x.title]);

function nextTasks(){
 const tasks=[],add=(text,action,label)=>tasks.push({text,action,label}),plural=(n,one,many)=>n===1?'1 '+one:n+' '+many;
 const categories=openCategories().reduce((n,g)=>n+g.count,0),bank=(data.bankRows||[]).filter(r=>!r.entryId).length;
 const invoices=data.docs.filter(d=>!d.generated&&d.type==='Rechnung'&&!data.entries.some(e=>e.docId===d.id)).length;
 const guided=setupVisible();
 if(letsProperty()&&!guided){
  if(!data.objects.length)add('Lege dein erstes Haus an.','objects','Haus anlegen');
  else{
   const missing=unitsWithoutContract();
   if(missing)add(plural(missing,'Wohnung hat','Wohnungen haben')+' noch keinen Mietvertrag.','contracts','Mietverträge öffnen');
  }
 }
 if(categories)add(plural(categories,'Buchung braucht','Buchungen brauchen')+' eine feste Kategorie.','categoryReview','Kategorien zuordnen');
 if(bank)add(plural(bank,'Kontobewegung ist','Kontobewegungen sind')+' noch nicht zugeordnet.','bankOpen','Kontoauszüge öffnen');
 if(invoices)add(plural(invoices,'Rechnung ist','Rechnungen sind')+' noch nicht gebucht.','archiveOpen','Dokumente öffnen');
 const news=legalPending().length;if(news)add(plural(news,'neue Meldung','neue Meldungen')+' zu Gesetzen und Urteilen für Vermieter.','legalOpen','Ansehen');
 if(!guided&&!demoMode&&!backupActive())add('Es läuft keine automatische Sicherung.','vaultBackupConfig','Sicherung einrichten');
 return tasks;
}

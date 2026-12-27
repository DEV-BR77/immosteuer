'use strict';
// Zielgruppen, Einstieg, Menü mit Unterseiten und die nächsten Aufgaben.

const AUDIENCES=[
 {key:'employed',label:'Angestellt',text:'Belege sammeln und Einkommensteuer vergleichen.'},
 {key:'landlord',label:'Private Vermietung',text:'Häuser, Mieter, Schreiben, Zahlungen und Belege.'},
 {key:'business',label:'Gewerbliche Vermietung oder Gewerbe',text:'Zusätzlich Fahrzeuge, Personal, Investitionen und Umsatzsteuer.'}
];
// Ohne Auswahl (oder mit „alles anzeigen“) bleibt alles sichtbar.
function isAudience(...keys){const a=data.audience;return !a||!AUDIENCES.some(x=>a[x.key])||keys.some(k=>a[k])}
const letsProperty=()=>isAudience('landlord','business')||data.objects.length>0;
const hasMasterData=()=>Object.values(data.master||{}).some(rows=>rows?.length);

// Seiten mit vorhandenen Daten werden nie ausgeblendet.
const MENU=[
 {name:'Start',icon:'◫',pages:[{page:'Übersicht',also:['Einstieg','Einrichtung']}]},
 {name:'Immobilien',icon:'⌂',pages:[{page:'Objekte & Wohnungen',show:letsProperty},{page:'Stammdaten',show:()=>letsProperty()||hasMasterData()},{page:'Mietdokumente',show:letsProperty}]},
 {name:'Geld',icon:'▤',pages:[{page:'Buchungen'},{page:'Kontoauszüge'}]},
 {name:'Belege',icon:'▧',pages:[{page:'Dokumentenarchiv',also:['Dokument anlernen']}]},
 {name:'Steuern',icon:'◈',pages:[{page:'Steueranalyse'},{page:'Szenariorechner'},{page:'Fahrzeuge',show:()=>isAudience('business')||data.vehicles.length>0}]},
 {name:'Einstellungen',icon:'⚙',pages:[{page:'Einstellungen'}]}
];
const visiblePages=section=>section.pages.filter(p=>!p.show||p.show());
const isPage=(entry,name)=>entry.page===name||!!entry.also?.includes(name);
const sectionOf=name=>MENU.find(s=>s.pages.some(p=>isPage(p,name)));
function navMarkup(){if(page==='Einstieg')return '';const active=sectionOf(page);return MENU.filter(s=>visiblePages(s).length).map(s=>`<button data-page="${esc(visiblePages(s)[0].page)}" class="${s===active?'active':''}" ${s===active?'aria-current="true"':''}><span class="ico">${s.icon}</span>${s.name}${s.name==='Steuern'?`<span class="pill" id="autoAnalysisBadge"${unreadAnalysis()?'':' hidden'}>${unreadAnalysis()||''}</span>`:''}</button>`).join('')}
function subnavMarkup(){const section=sectionOf(page),pages=section?visiblePages(section):[];return pages.length<2?'':pages.map(p=>`<button data-page="${esc(p.page)}" class="${isPage(p,page)?'active':''}" ${isPage(p,page)?'aria-current="page"':''}>${esc(p.page)}</button>`).join('')}

const startPage=()=>data.audience?'Übersicht':'Einstieg';
const audienceFields=()=>`<div class="tiles">${AUDIENCES.map(a=>`<label class="tile choice"><input type="checkbox" data-audience="${a.key}" ${data.audience?.[a.key]?'checked':''}>${tileIcon(a.key)}<strong>${a.label}</strong><span>${a.text}</span></label>`).join('')}</div>`;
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
const audienceSettings=()=>`<div class="card" id="audienceCard" style="margin-bottom:17px"><h2>Mein Profil</h2><p class="muted">Ohne Auswahl zeigt die App alles. Bereiche mit vorhandenen Daten bleiben immer sichtbar.</p><div id="audienceFields">${audienceFields()}</div></div>`;
function bindAudienceSettings(){$('#audienceFields').querySelectorAll('[data-audience]').forEach(x=>x.onchange=()=>{data.audience=readAudience($('#audienceFields'));save('Auswahl geändert');renderNavigation()})}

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
 if(invoices)add(plural(invoices,'Rechnung ist','Rechnungen sind')+' noch nicht gebucht.','archiveOpen','Belege öffnen');
 if(!guided&&!demoMode&&!backupActive())add('Es läuft keine automatische Sicherung.','vaultBackupConfig','Sicherung einrichten');
 return tasks;
}
function nextTasksMarkup(){
 const tasks=nextTasks();if(!tasks.length&&setupVisible())return '';
 const row=t=>`<div class="item"><span>${esc(t.text)}</span>${btn(t.action,t.label)}</div>`;
 return `<div class="card" id="nextTasks" style="margin-bottom:17px"><h2>Nächste Aufgaben</h2>${tasks.length?tasks.slice(0,3).map(row).join(''):'<p class="muted">Im Moment ist nichts offen.</p>'}${tasks.length>3?`<details><summary>${tasks.length-3} weitere</summary>${tasks.slice(3).map(row).join('')}</details>`:''}</div>`;
}

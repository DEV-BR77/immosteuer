'use strict';
// Zielgruppen, Einstieg, Menü mit Unterseiten und die nächsten Aufgaben.

const AUDIENCES=[
 {key:'employed',label:'Ich bin angestellt',text:'Belege und Einkommensteuer-Vergleich. Lohnsteuerbescheinigung und Werbungskosten folgen in einem späteren Schritt.'},
 {key:'landlord',label:'Ich vermiete privat',text:'Häuser, Mieter, Mietdokumente, Zahlungen und Belege.'},
 {key:'business',label:'Ich vermiete gewerblich oder habe ein Gewerbe',text:'Zusätzlich Fahrzeuge, Personal, Investitionen und Umsatzsteuer.'}
];
// Ohne Auswahl (oder mit „alles anzeigen“) bleibt alles sichtbar.
function isAudience(...keys){const a=data.audience;return !a||!AUDIENCES.some(x=>a[x.key])||keys.some(k=>a[k])}
const letsProperty=()=>isAudience('landlord','business')||data.objects.length>0;
const hasMasterData=()=>Object.values(data.master||{}).some(rows=>rows?.length);

// Seiten mit vorhandenen Daten werden nie ausgeblendet.
const MENU=[
 {name:'Start',icon:'◫',pages:[{page:'Übersicht'}]},
 {name:'Immobilien',icon:'⌂',pages:[{page:'Objekte & Wohnungen',show:letsProperty},{page:'Stammdaten',show:()=>letsProperty()||hasMasterData()},{page:'Mietdokumente',show:letsProperty}]},
 {name:'Geld',icon:'▤',pages:[{page:'Buchungen'},{page:'Kontoauszüge'}]},
 {name:'Belege',icon:'▧',pages:[{page:'Dokumentenarchiv',also:['Dokument anlernen']}]},
 {name:'Steuern',icon:'◈',pages:[{page:'Steueranalyse'},{page:'Szenariorechner'},{page:'Fahrzeuge',show:()=>isAudience('business')||data.vehicles.length>0}]},
 {name:'Einstellungen',icon:'⚙',pages:[{page:'Einstellungen'}]}
];
const visiblePages=section=>section.pages.filter(p=>!p.show||p.show());
const isPage=(entry,name)=>entry.page===name||!!entry.also?.includes(name);
const sectionOf=name=>MENU.find(s=>s.pages.some(p=>isPage(p,name)));
function navMarkup(){const active=sectionOf(page);return MENU.filter(s=>visiblePages(s).length).map(s=>`<button data-page="${esc(visiblePages(s)[0].page)}" class="${s===active?'active':''}" ${s===active?'aria-current="true"':''}><span class="ico">${s.icon}</span>${s.name}${s.name==='Steuern'?`<span class="pill" id="autoAnalysisBadge"${unreadAnalysis()?'':' hidden'}>${unreadAnalysis()||''}</span>`:''}</button>`).join('')}
function subnavMarkup(){const section=sectionOf(page),pages=section?visiblePages(section):[];return pages.length<2?'':pages.map(p=>`<button data-page="${esc(p.page)}" class="${isPage(p,page)?'active':''}" ${isPage(p,page)?'aria-current="page"':''}>${esc(p.page)}</button>`).join('')}

const startPage=()=>data.audience?'Übersicht':'Einstieg';
const audienceFields=()=>AUDIENCES.map(a=>`<label class="audience"><input type="checkbox" data-audience="${a.key}" ${data.audience?.[a.key]?'checked':''}><span><strong>${a.label}</strong><small>${a.text}</small></span></label>`).join('');
const readAudience=root=>Object.fromEntries([...root.querySelectorAll('[data-audience]')].map(x=>[x.dataset.audience,x.checked]));
function welcomeUI(){
 C.innerHTML=`<div class="card welcome"><h2>Was trifft auf dich zu?</h2><p class="muted">Mehrere Antworten sind möglich. Die App zeigt dann nur, was du brauchst. Du kannst das jederzeit in den Einstellungen ändern.</p><div id="audienceFields">${audienceFields()}</div><p class="muted">Ob eine Vermietung steuerlich gewerblich ist, entscheidet die App nicht.</p><div class="actions"><button type="button" class="primary" id="audienceSave">Weiter</button><button type="button" id="audienceAll">Alles anzeigen</button></div></div>`;
 const finish=async audience=>{data.audience=audience;await save('Auswahl gespeichert');go('Übersicht')};
 $('#audienceSave').onclick=()=>{const chosen=readAudience($('#audienceFields'));if(!Object.values(chosen).some(Boolean))return notice('Bitte mindestens eine Antwort auswählen oder „Alles anzeigen“ wählen.');return finish(chosen)};
 $('#audienceAll').onclick=()=>finish({});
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
 if(letsProperty()){
  if(!data.objects.length)add('Lege dein erstes Haus an.','objects','Haus anlegen');
  else{
   const contracts=masterRows('Mietverträge'),units=masterRows('Wohnungen');
   const missing=data.objects.flatMap(o=>o.units.map(u=>units.find(r=>r['Haus-ID']===o.id&&r.Bezeichnung===u)?.['Wohnungs-ID'])).filter(key=>!key||!contracts.some(c=>c['Wohnungs-ID']===key)).length;
   if(missing)add(plural(missing,'Wohnung hat','Wohnungen haben')+' noch keinen Mietvertrag.','contracts','Mietverträge öffnen');
  }
 }
 if(categories)add(plural(categories,'Buchung braucht','Buchungen brauchen')+' eine feste Kategorie.','categoryReview','Kategorien zuordnen');
 if(bank)add(plural(bank,'Kontobewegung ist','Kontobewegungen sind')+' noch nicht zugeordnet.','bankOpen','Kontoauszüge öffnen');
 if(invoices)add(plural(invoices,'Rechnung ist','Rechnungen sind')+' noch nicht gebucht.','archiveOpen','Belege öffnen');
 if(!data.backupConfig?.directory||!data.backupConfig.hours)add('Es läuft keine automatische Sicherung.','vaultBackupConfig','Sicherung einrichten');
 return tasks;
}
function nextTasksMarkup(){
 const tasks=nextTasks(),row=t=>`<div class="item"><span>${esc(t.text)}</span>${btn(t.action,t.label)}</div>`;
 return `<div class="card" id="nextTasks" style="margin-bottom:17px"><h2>Nächste Aufgaben</h2>${tasks.length?tasks.slice(0,3).map(row).join(''):'<p class="muted">Im Moment ist nichts offen.</p>'}${tasks.length>3?`<details><summary>${tasks.length-3} weitere</summary>${tasks.slice(3).map(row).join('')}</details>`:''}</div>`;
}

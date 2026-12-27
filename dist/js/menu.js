'use strict';
// Zielgruppen, Einstieg und Menü mit Unterseiten.

const AUDIENCES=[
  {key:'landlord',label:'Private Vermietung',text:'Häuser, Mieter, Schreiben, Zahlungen und Dokumente.'},
 {key:'business',label:'Gewerbliche Vermietung oder Gewerbe',text:'Zusätzlich Fahrzeuge, Personal, Investitionen und Umsatzsteuer.'},
 {key:'employed',label:'Angestellt',beta:true,text:'Belege sammeln geht schon. Fragen und Empfehlungen für Angestellte kommen mit Version 2.'}
];
// Ohne Auswahl (oder mit „alles anzeigen“) bleibt alles sichtbar.
function isAudience(...keys){const a=data.audience;return !a||!AUDIENCES.some(x=>a[x.key])||keys.some(k=>a[k])}
const letsProperty=()=>isAudience('landlord','business')||data.objects.length>0;

// Seiten mit vorhandenen Daten werden nie ausgeblendet. also: Seiten, die zu einem Reiter gehören und keinen eigenen haben.
const MENU=[
 {name:'Start',icon:'<path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/>',pages:[{page:'Übersicht',also:['Einstieg','Einrichtung']}]},
 {name:'Hinweise',icon:'<path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4"/>',count:()=>hints().length,pages:[{page:'Hinweise'}]},
 {name:'Immobilien',icon:'<path d="M4 21V5l8-3v19M12 9h8v12M4 21h17M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2"/>',pages:[{page:'Häuser',also:['Haus'],show:letsProperty},{page:'Mieter',show:()=>letsProperty()||masterRows('Mieter').length>0},{page:'Nebenkosten',show:letsProperty},{page:'Schreiben',show:letsProperty}]},
 {name:'Finanzen',icon:'<path d="M4 20V10M10 20V4M16 20v-7M21 20H2"/>',pages:[{page:'Buchungen'},{page:'Kontoauszüge'},{page:'Mieteingänge',show:()=>letsProperty()&&masterRows('Mietverträge').length>0},{page:'Auswertung'},{page:'Lieferanten'}]},
 {name:'Dokumente',icon:'<path d="M6 2h8l5 5v15H6zM14 2v5h5M9 13h7M9 17h7"/>',pages:[{page:'Dokumente',also:['Dokument anlernen']}]},
 {name:'Steuern',icon:'<path d="M6 19L18 5"/><circle cx="7.5" cy="6.5" r="2"/><circle cx="16.5" cy="17.5" r="2"/>',pages:[{page:'Steuern sparen'},{page:'Anlage V',show:letsProperty},{page:'Spielraum',show:letsProperty},{page:'Vergleiche',also:['Persönliche Abzüge']},{page:'Bescheide'},{page:'Gesetze & Urteile',show:letsProperty},{page:'Fahrzeuge',also:['Fahrtenbuch'],show:()=>isAudience('business')||data.vehicles.length>0}]},
 {name:'Einstellungen',icon:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.5"/><circle cx="9" cy="17" r="2.5"/>',pages:[...['Mein Profil','Sicherung'].map(page=>({page})),{page:'Daten',also:['Stammdaten']},...['Assistent & Sprache','Rechtsquellen','Aktualisierung'].map(page=>({page}))]}
];
const visiblePages=section=>section.pages.filter(p=>!p.show||p.show());
const isPage=(entry,name)=>entry.page===name||!!entry.also?.includes(name);
const sectionOf=name=>MENU.find(s=>s.pages.some(p=>isPage(p,name)));
const menuIcon=path=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
function navMarkup(){
 if(page==='Einstieg')return '';const active=sectionOf(page);
 return MENU.filter(s=>visiblePages(s).length).map(s=>{const n=s.count?.()||0;return `<button data-page="${esc(visiblePages(s)[0].page)}" class="${s===active?'active':''}" ${s===active?'aria-current="true"':''}>${menuIcon(s.icon)}${s.name}${n?`<span class="nav-count" aria-label="${n} offen">${n}</span>`:''}</button>`}).join('');
}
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

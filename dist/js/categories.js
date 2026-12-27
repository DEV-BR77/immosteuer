'use strict';
// Feste Buchungskategorien. Vorhandene freie Kategorien bleiben erhalten, bis sie in der Buchungsliste zugeordnet werden.

const CATEGORIES={
 Einnahme:['Kaltmiete','Warmmiete','Nebenkosten-Vorauszahlung','Nebenkosten-Nachzahlung','Kaution erhalten','Erstattung','Sonstige Einnahme'],
 Ausgabe:['Grundsteuer','Gebäudebetrieb','Heizung','Versicherung','Reparatur','Modernisierung','Hausverwaltung','Schuldzinsen','Tilgung','Gebäudekauf','Nebenkosten-Rückzahlung','Kaution zurückgezahlt',
  'Personal','Beratung und Büro','Arbeitsmittel und Ausstattung',
  'Fahrzeuganschaffung','Fahrzeug – Kraftstoff','Fahrzeug – Versicherung','Fahrzeug – Kfz-Steuer','Fahrzeug – Wartung / Reparatur','Fahrzeug – Sonstiges','Sonstige Ausgabe']
};
const NO_CATEGORY='Nicht zugeordnet';
// Nur eindeutige Bezeichnungen. „Miete“ fehlt bewusst: kalt oder warm muss der Nutzer entscheiden.
const CATEGORY_ALIASES={
 Einnahme:{'nettokaltmiete':'Kaltmiete','bruttowarmmiete':'Warmmiete','nebenkosten':'Nebenkosten-Vorauszahlung','nebenkostenvorauszahlung':'Nebenkosten-Vorauszahlung','nebenkostennachzahlung':'Nebenkosten-Nachzahlung'},
 Ausgabe:{'instandhaltung':'Reparatur','reparaturen':'Reparatur','renovierung':'Reparatur','instandsetzung':'Reparatur','gebäudeversicherung':'Versicherung','versicherungen':'Versicherung','allgemeinstrom':'Gebäudebetrieb','wasser':'Gebäudebetrieb','müllabfuhr':'Gebäudebetrieb','heizkosten':'Heizung','zinsen':'Schuldzinsen','darlehenszinsen':'Schuldzinsen','verwaltung':'Hausverwaltung','löhne':'Personal','lohn':'Personal','minijob':'Personal','steuerberatung':'Beratung und Büro','büromaterial':'Beratung und Büro','tanken':'Fahrzeug – Kraftstoff','kraftstoff':'Fahrzeug – Kraftstoff','kfz-steuer':'Fahrzeug – Kfz-Steuer','kfz-versicherung':'Fahrzeug – Versicherung'}
};
const isFixedCategory=(category,kind)=>!!CATEGORIES[kind]?.includes(category);
function resolveCategory(text,kind){const key=String(text??'').trim().toLocaleLowerCase('de');return CATEGORIES[kind]?.find(c=>c.toLocaleLowerCase('de')===key)||CATEGORY_ALIASES[kind]?.[key]||''}
// Beim Import: bekannte Bezeichnung vereinheitlichen, unbekannte unverändert übernehmen.
const importedCategory=(text,kind)=>resolveCategory(text,kind)||String(text??'').trim()||NO_CATEGORY;
// Feste Kategorien entscheiden selbst; nur bei freien Kategorien wird weiter im Text gesucht.
function expenseMatches(entry,categories,pattern){return isFixedCategory(entry.category,entry.kind)?categories.includes(entry.category):pattern.test(`${entry.category} ${entry.label}`)}

const categoryOptions=(kind,value='')=>opts([{value:'',label:'Bitte auswählen'},...CATEGORIES[kind]],value);
const categorySelect=(kind,value='')=>`<div><label>Kategorie</label><select name="category" required>${categoryOptions(kind,value)}</select></div>`;
document.addEventListener('change',e=>{
 if(e.target?.name!=='kind'||!e.target.form)return;
 const select=e.target.form.elements.category;if(select)select.innerHTML=categoryOptions(e.target.value,isFixedCategory(select.value,e.target.value)?select.value:'');
});

function openCategories(){
 const groups=new Map();
 for(const e of data.entries){if(isFixedCategory(e.category,e.kind))continue;const key=JSON.stringify([e.kind,e.category]);groups.set(key,(groups.get(key)||0)+1)}
 return [...groups].map(([key,count])=>{const [kind,category]=JSON.parse(key);return {kind,category,count}});
}
function categoryNotice(){const open=openCategories();return open.length?`<div class="note" id="categoryNotice">${open.reduce((n,g)=>n+g.count,0)} Buchung(en) haben noch keine feste Kategorie. ${btn('categoryReview','Kategorien zuordnen')}</div>`:''}
function assignCategories(kind,from,to){let n=0;if(!isFixedCategory(to,kind))return n;for(const e of data.entries)if(e.kind===kind&&e.category===from){e.originalCategory??=from??'';e.category=to;n++}return n}
function categoryReviewUI(){
 const open=openCategories();if(!open.length)return notice('Alle Buchungen haben eine feste Kategorie.');
 modal('Kategorien zuordnen',`<p class="muted">Ohne Auswahl bleibt die bisherige Kategorie stehen. Die ursprüngliche Bezeichnung wird an der Buchung aufbewahrt.</p><div class="fields">${open.map((g,i)=>`<div><label>${esc(g.category||'(leer)')} · ${esc(g.kind)} · ${g.count} Buchung(en)</label><select name="group${i}">${categoryOptions(g.kind,resolveCategory(g.category,g.kind))}</select></div>`).join('')}</div>`,f=>{open.forEach((g,i)=>assignCategories(g.kind,g.category,f.get('group'+i)))});
}

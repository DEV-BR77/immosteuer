'use strict';
// Excel-Import: Stammdaten und Buchungen neu anlegen oder einen vorhandenen Bestand ergänzen.

// Woran ein vorhandener Datensatz erkannt wird, wenn die ID aus der Datei nicht bekannt ist.
const sameText=(...values)=>values.map(v=>String(v??'').trim().toLocaleLowerCase('de')).join('|');
const IMPORT_TABLES={
 'Vermieter':{id:'Vermieter-ID',refs:{},key:r=>sameText(r['Name / Firma'])},
 'Häuser':{id:'Haus-ID',refs:{'Vermieter-ID':'Vermieter'},key:r=>sameText(r.Bezeichnung)},
 'Wohnungen':{id:'Wohnungs-ID',refs:{'Haus-ID':'Häuser'},key:r=>sameText(r['Haus-ID'],r.Bezeichnung)},
 'Mieter':{id:'Mieter-ID',refs:{},key:r=>sameText(r.Vorname,r['Nachname / Firma'],r['E-Mail'],r.Telefon)},
 'Mietverträge':{id:'Vertrag-ID',refs:{'Wohnungs-ID':'Wohnungen'},key:r=>sameText(r['Wohnungs-ID'],r.Mietbeginn)},
 'Vertragspartner':{refs:{'Vertrag-ID':'Mietverträge','Mieter-ID':'Mieter'},key:r=>sameText(r['Vertrag-ID'],r['Mieter-ID'])},
 'Fahrzeuge':{id:'Fahrzeug-ID',refs:{'Vermieter-ID':'Vermieter'},key:r=>sameText(r.Bezeichnung,r.Anschaffungsdatum)},
 'Lieferanten':{id:'Lieferanten-ID',refs:{},key:r=>sameText(r['Name / Firma'])},
 'Buchungen':{id:'Buchungs-ID',refs:{'Haus-ID (optional)':'Häuser','Wohnungs-ID (optional)':'Wohnungen','Fahrzeug-ID (optional)':'Fahrzeuge','Lieferanten-ID (optional)':'Lieferanten'}}
};
const entryKey=e=>sameText(e.date,e.object,e.unit,e.kind,e.label,Number(e.amount).toFixed(2),e.vehicleId);
// Verschiedene Lieferanten oder Belegnummern sind verschiedene Zahlungen. Fehlt die Angabe auf einer Seite, entscheidet der Rest.
const sameDetail=(a,b)=>!a||!b||sameText(a)===sameText(b),sameEntry=(a,b)=>entryKey(a)===entryKey(b)&&sameDetail(a.supplier,b.supplier)&&sameDetail(a.reference,b.reference);
const houseRecord=h=>({id:h['Haus-ID'],name:h.Bezeichnung,units:[],ownerId:h['Vermieter-ID']});
const vehicleRecord=v=>({id:v['Fahrzeug-ID'],name:v.Bezeichnung,type:v.Fahrzeugart,purchaseDate:v.Anschaffungsdatum,price:v['Anschaffungskosten EUR'],listPrice:v['Bruttolistenpreis EUR']||0,life:v['Nutzungsdauer Jahre'],share:v['Einkünftebezogene Nutzung %'],ownerId:v['Vermieter-ID']});
function entryRecord(b,units,suppliers){const u=units.find(u=>u['Wohnungs-ID']===b['Wohnungs-ID (optional)']);return {id:b['Buchungs-ID'],date:b.Zahlungsdatum,object:b['Haus-ID (optional)']||u?.['Haus-ID']||'',unit:u?.Bezeichnung||'',vehicleId:b['Fahrzeug-ID (optional)'],kind:b.Art,category:importedCategory(b.Kategorie,b.Art),label:b.Beschreibung,amount:b['Betrag EUR'],supplier:suppliers.find(x=>x['Lieferanten-ID']===b['Lieferanten-ID (optional)'])?.['Name / Firma']||'',reference:b['Belegreferenz (optional)']}}

// Von Hand angelegte Häuser und Fahrzeuge haben noch keine Stammdatenzeile, müssen aber wiedererkannt werden.
function knownRows(table,portfolio){
 const rows=[...(portfolio.master?.[table]||[])];
 if(table==='Häuser')for(const o of portfolio.objects)if(!rows.some(r=>r['Haus-ID']===o.id))rows.push({'Haus-ID':o.id,'Vermieter-ID':o.ownerId||'',Bezeichnung:o.name});
 if(table==='Wohnungen')for(const o of portfolio.objects)for(const u of o.units)if(!rows.some(r=>r['Haus-ID']===o.id&&r.Bezeichnung===u))rows.push({'Wohnungs-ID':id(),'Haus-ID':o.id,Bezeichnung:u});
 if(table==='Fahrzeuge')for(const v of portfolio.vehicles)if(!rows.some(r=>r['Fahrzeug-ID']===v.id))rows.push({'Fahrzeug-ID':v.id,Bezeichnung:v.name,Anschaffungsdatum:v.purchaseDate});
 return rows;
}
// Ergibt den neuen Bestand samt Übersicht. Vorhandene Datensätze werden nie geändert oder gelöscht.
function planImport(sheets,portfolio=emptyPortfolio()){
 const next=structuredClone(portfolio),ids={},summary={},conflicts=[];next.master||={};
 for(const [table,rule] of Object.entries(IMPORT_TABLES)){
  if(table==='Buchungen')continue;
  const rows=knownRows(table,next),start=rows.length,map=ids[table]=new Map();let known=0,different=0;
  const before=rows.slice();
  for(const source of sheets[table]){
   const row={...source};for(const [field,target] of Object.entries(rule.refs))if(row[field])row[field]=ids[target].get(row[field])??row[field];
   const sameId=rule.id&&before.find(r=>r[rule.id]===row[rule.id]),match=before.find(r=>rule.key(r)===rule.key(row));
   if(sameId&&sameId!==match){conflicts.push(`${table}: Die ID ${row[rule.id]} ist schon für einen anderen Eintrag vergeben.`);continue}
   if(match){known++;if(rule.id)map.set(source[rule.id],match[rule.id]);if(Object.keys(row).some(k=>k!==rule.id&&row[k]!==''&&row[k]!==null&&sameText(row[k])!==sameText(match[k])))different++;continue}
   if(rule.id)map.set(source[rule.id],row[rule.id]);rows.push(row);
  }
  next.master[table]=rows;summary[table]={added:rows.length-start,known,different};
 }
 for(const h of next.master['Häuser'])if(!next.objects.some(o=>o.id===h['Haus-ID']))next.objects.push(houseRecord(h));
 for(const u of next.master['Wohnungen']){const house=next.objects.find(o=>o.id===u['Haus-ID']);if(house&&!house.units.includes(u.Bezeichnung))house.units.push(u.Bezeichnung)}
 for(const v of next.master['Fahrzeuge'])if(!next.vehicles.some(x=>x.id===v['Fahrzeug-ID']))next.vehicles.push(vehicleRecord(v));
 const names=sheets['Wohnungen'].map(u=>sameText(u['Haus-ID'],u.Bezeichnung));if(new Set(names).size!==names.length)conflicts.push('Wohnungen: Bezeichnungen müssen je Haus eindeutig sein.');
 // Nur gegen den bisherigen Bestand prüfen: Gleiche Zahlungen innerhalb der Datei haben eigene IDs und sind gewollt.
 // Jede vorhandene Buchung deckt genau eine Zeile ab.
 const existing=[...portfolio.entries],entryIds=new Set(portfolio.entries.map(e=>e.id));let added=0,known=0;
 for(const source of sheets['Buchungen']){
  const row={...source};for(const [field,target] of Object.entries(IMPORT_TABLES['Buchungen'].refs))if(row[field])row[field]=ids[target].get(row[field])??row[field];
  const entry=entryRecord(row,next.master['Wohnungen'],next.master['Lieferanten']);
  const match=existing.findIndex(e=>sameEntry(e,entry));if(match>=0){existing.splice(match,1);known++;continue}
  if(entryIds.has(entry.id)){conflicts.push(`Buchungen: Die ID ${entry.id} ist schon für eine andere Buchung vergeben.`);continue}
  next.entries.push(entry);added++;
 }
 summary['Buchungen']={added,known,different:0};
 return {data:next,summary,conflicts,added:Object.values(summary).reduce((n,x)=>n+x.added,0)};
}
function isInitialEmpty(){return !Object.keys(data.personalTax||{}).length&&!(data.bankRows||[]).length&&!data.entries.length&&!data.objects.length&&!data.docs.length&&!data.templates.length&&!data.suppliers?.length&&!data.vehicles.length&&!Object.values(data.master||{}).some(x=>x.length)}
function importSummaryMarkup(plan){
 const rows=Object.entries(plan.summary).map(([table,x])=>`<tr><td>${esc(table)}</td><td class="num">${x.added}</td><td class="num">${x.known}</td></tr>`).join(''),different=Object.values(plan.summary).reduce((n,x)=>n+x.different,0);
 return `<h3>Das wird übernommen</h3><div class="tablewrap"><table><thead><tr><th>Bereich</th><th class="num">Neu</th><th class="num">Schon vorhanden</th></tr></thead><tbody>${rows}</tbody></table></div>${different?`<p class="note">${different} vorhandene Einträge weichen von der Datei ab. Sie bleiben, wie sie sind.</p>`:''}${plan.conflicts.length?`<div class="note caution"><strong>Bitte in der Datei korrigieren:</strong><ul>${plan.conflicts.slice(0,10).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:plan.added?'':'<p class="note">Alle Einträge sind schon vorhanden.</p>'}`;
}
function initialImportUI(){
 if(demoMode)return notice('Der Excel-Import gehört zu deinen eigenen Daten. Bitte oben auf „Meine Daten“ wechseln.');
 const m=$('#modal');m.classList.add('wide-dialog');
 $('#modalcontent').innerHTML=`<h2>Aus Excel übernehmen</h2><ol class="import-steps"><li><strong>Vorlage herunterladen und ausfüllen</strong><p class="muted">Das Beispiel zeigt eine fertig ausgefüllte Datei. Reiter, die du nicht brauchst, bleiben leer.</p><div class="actions"><a class="button primary" href="/ImmoSteuer-Stammdatenimport.xlsx" download>Leere Vorlage</a> <a class="button" href="/ImmoSteuer-Stammdatenimport-Beispiel.xlsx" download>Ausgefülltes Beispiel</a></div></li><li><strong>Ausgefüllte Datei auswählen</strong><p class="muted">Die App prüft die Datei zuerst. Vorhandene Daten werden nicht überschrieben.</p><input type="file" id="initialxlsx" accept=".xlsx" aria-label="Excel-Datei auswählen"></li></ol><div id="initialresult" aria-live="polite"></div><div class="actions" style="justify-content:end"><button type="button" id="initialclose">Schließen</button><button type="button" class="primary" id="initialapply" disabled>Übernehmen</button></div>`;
 $('#modalform').onsubmit=e=>e.preventDefault();$('#initialclose').onclick=()=>m.close();
 const apply=$('#initialapply'),result=$('#initialresult');let sheets=null;
 $('#initialxlsx').onchange=async()=>{
  sheets=null;apply.disabled=true;const file=$('#initialxlsx').files?.[0];if(!file){result.textContent='';return}
  if(file.size>7000000){result.textContent='Die Datei ist größer als 7 MB.';return}
  result.textContent='Die Datei wird geprüft …';
  try{const checked=(await localApi('/api/initial-import/preview',{file:toB64(new Uint8Array(await file.arrayBuffer()))},60000)).sheets,plan=planImport(checked,data);if(file!==$('#initialxlsx').files?.[0])return;result.innerHTML=importSummaryMarkup(plan);sheets=checked;apply.disabled=!!plan.conflicts.length||!plan.added}
  catch(e){result.innerHTML=`<p class="note caution">${esc(e.message)}</p>`}
 };
 $('#initialapply').onclick=async()=>{
  if(!sheets)return;const plan=planImport(sheets,data);if(plan.conflicts.length||!plan.added)return;
  data=plan.data;apply.disabled=true;await save('Excel-Daten übernommen');m.close();go('Übersicht');if(!vaultError)notice(plan.added+' Einträge übernommen.');
 };
 m.showModal()
}

'use strict';
// Buchungen: Liste, Erfassen, Aufteilen, Übernahme aus Belegen und Lieferantensummen.

function parseMoney(value){const n=csvAmount(String(value??'').replace(/[^\d.,-]/g,'').replace(/^[.,]+|[.,-]+$/g,''));return Number.isFinite(n)&&n>=0?n:''}
function entrySupplier(e){return String(e.supplier||data.docs.find(d=>d.id===e.docId)?.fields?.find(f=>/^(lieferant|aussteller|firma)$/i.test(f.name))?.value||'').trim()}
function supplierTotals(entries){const groups=new Map();for(const e of entries){if(e.kind!=='Ausgabe'||e.planned)continue;const supplier=entrySupplier(e)||'Nicht zugeordnet',key=supplier.toLocaleLowerCase('de');let g=groups.get(key);if(!g){g={supplier,total:0,count:0};groups.set(key,g)}g.total+=Number(e.amount)||0;g.count++}return [...groups.values()].sort((a,b)=>b.total-a.total||a.supplier.localeCompare(b.supplier,'de'))}
function bookingFromDoc(docId){
 const d=data.docs.find(x=>x.id===docId);if(!d)return;
 const field=re=>(d.fields||[]).find(f=>re.test(f.name))?.value||'',amount=parseMoney(field(/^(brutto|gesamtbetrag|rechnungsbetrag|zahlbetrag|betrag)$/i)),supplier=field(/^(lieferant|aussteller|firma)$/i),linked=data.entries.filter(e=>e.docId===docId).length;
 const s=bookingSuggestion(supplier),kind=s.kind||'Ausgabe',object=d.object||s.object||'';
 modal('Buchung zum Beleg',`<div class="note">${linked?`<strong>Zu diesem Beleg gibt es schon ${linked} Buchung(en).</strong> `:''}${s.count?`Vorschlag aus früheren Buchungen von ${esc(supplier)}. `:''}Bitte prüfen: Das Rechnungsdatum ist nicht immer der Tag der Zahlung.</div><div class="fields">${input('date','Buchungs-/Zahlungsdatum','date',docDate(d)||'')}<div><label>Art</label><select name="kind">${opts(['Ausgabe','Einnahme'],kind)}</select></div>${input('amount','Betrag (€)','number',amount)}${categorySelect(kind,s.category)}<div><label>Objekt</label><select name="object">${objopts(object)}</select></div>${unitSelect(object,object===s.object?s.unit:'')}${ownerField()}${vehicleSelect(s.vehicleId)}<div><label>Lieferant (optional)</label><input name="supplier" value="${esc(supplier)}"></div>${input('label','Beschreibung','text',supplier||d.name)}<div><label>Beleg</label><input value="${esc(d.name)}" disabled></div></div>`,f=>{data.entries.push({...Object.fromEntries(f),id:id(),docId,amount:Number(f.get('amount'))});notice('Gebucht und mit dem Beleg verknüpft.')});
}
function linkedDocCell(e){if(!e.docId)return '<span class="muted">–</span>';let d=data.docs.find(x=>x.id===e.docId);return d?`<button class="small-button" data-act="view:${esc(d.id)}" title="${esc(d.name)}">Öffnen</button>`:'<span class="muted">Fehlt</span>'}

const signedAmount=e=>(e.kind==='Ausgabe'?-1:1)*Number(e.amount);
const isPlanned=e=>!!e.planned;
function bookingsUI(){
 const es=data.entries,house=e=>e.object?name(e.object):'';
 pageActions(btn('csvImport','CSV einlesen')+btn('csv','Als CSV speichern')+btn('addentry','+ Buchung',true));
 C.innerHTML=`<div class="card">${categoryNotice()}${listMarkup('bookings','Buchungen durchsuchen')}</div>`;
 const kinds=[{value:'Einnahme',label:'Einnahmen'},{value:'Ausgabe',label:'Ausgaben'},...(es.some(isPlanned)?[{value:'plan',label:'Geplante'}]:[])];
 mountList('bookings',{rows:es,noun:'Buchungen',empty:'Noch keine Buchungen.',period:e=>e.date,
  // Planwerte sind keine Zahlungen und stehen deshalb nicht zwischen den Buchungen.
  hide:(e,picks)=>isPlanned(e)!==(picks.kind==='plan'),
  filters:[{key:'kind',label:'Art',choices:kinds,match:(e,v)=>v==='plan'||e.kind===v},objectFilter(e=>e.object),unitFilter(e=>e.unit),valueFilter('category','Kategorie',es,e=>e.category)],
  summary:shown=>euro(shown.reduce((sum,e)=>sum+signedAmount(e),0)),search:e=>[entrySupplier(e),e.kind,data.vehicles.find(v=>v.id===e.vehicleId)?.name].join(' '),columns:[
  dateColumn('date','Datum',e=>e.date),
  {key:'object',label:'Objekt',value:house},{key:'unit',label:'Wohnung',value:e=>e.unit||''},
  {key:'category',label:'Kategorie',value:e=>e.category,html:e=>`${esc(e.category)}${e.vehicleId?'<small>'+esc(data.vehicles.find(v=>v.id===e.vehicleId)?.name||'Fahrzeug')+'</small>':''}`},
  {key:'label',label:'Beschreibung',value:e=>e.label},
  moneyColumn('amount','Betrag',signedAmount),
  {key:'doc',label:'Beleg',value:e=>data.docs.find(d=>d.id===e.docId)?.name||'',html:linkedDocCell}],
  actions:e=>btn('editentry:'+e.id,'Bearbeiten'),sort:'date',dir:-1});
}
// Wohnungen des gewählten Hauses. Eine früher frei eingetragene Bezeichnung bleibt auswählbar.
function unitOptions(objectId,value=''){
 const units=data.objects.find(o=>o.id===objectId)?.units||[];
 return opts([{value:'',label:objectId?'Ganzes Haus':'Zuerst ein Objekt wählen'},...units,...(value&&!units.includes(value)?[value]:[])],value);
}
const unitSelect=(objectId,value='')=>`<div><label>Wohnung</label><select name="unit">${unitOptions(objectId,value)}</select></div>`;
// Bei mehreren Vermietern muss auch eine Buchung ohne Haus zu einem gehören, sonst fehlt sie in der Steuerrechnung.
const ownerField=value=>owners().length>1?`<div><label>Vermieter, wenn ohne Objekt</label><select name="ownerId">${opts([{value:'',label:'Nicht zugeordnet'},...owners().map(o=>({value:o.id,label:o.name}))],value||'')}</select></div>`:'';
document.addEventListener('change',e=>{const unit=e.target?.name==='object'&&e.target.form?.elements.unit;if(unit)unit.innerHTML=unitOptions(e.target.value)});
// Passt eine zugeordnete Kontobewegung nach der Änderung nicht mehr, wird sie wieder offen.
const releaseBankRow=entry=>{for(const row of data.bankRows||[])if(row.entryId===entry.id||row.id===entry.bankRow)freeRow(row)};
function entryUI(key,preset={}){
 const old=data.entries.find(e=>e.id===key),e=old||{date:today(),kind:'Einnahme',...preset};
 const more=old?plainButton('delentry:'+old.id,'Löschen','danger')+(old.docId?plainButton('unlinkdoc:'+old.id,'Beleg lösen'):'')+(old.kind==='Ausgabe'&&data.objects.length>1?plainButton('split:'+old.id,'Auf Häuser aufteilen'):''):plainButton('importDoc','Beleg einlesen');
 modal(old?'Buchung bearbeiten':'Buchung erfassen',`<div class="fields">${input('date','Datum','date',e.date)}<div><label>Art</label><select name="kind">${opts(['Einnahme','Ausgabe'],e.kind)}</select></div>${input('amount','Betrag in €','number',e.amount??'')}${categorySelect(e.kind,e.category)}<div><label>Objekt</label><select name="object">${objopts(e.object||'')}</select></div>${unitSelect(e.object,e.unit)}${ownerField(e.ownerId)}${vehicleSelect(e.vehicleId)}<div><label>Lieferant (optional)</label><input name="supplier" value="${esc(e.supplier||'')}"></div>${input('label','Beschreibung','text',e.label||'')}<div><label>Beleg (optional)</label><select name="docId">${opts([{value:'',label:'Kein Beleg'},...data.docs.filter(d=>!d.generated).map(d=>({value:d.id,label:d.name}))],e.docId||'')}</select></div></div>`,f=>{
  const next={...Object.fromEntries(f),amount:Number(f.get('amount'))};
  // Die Liste ist nach dem Speichern neu gezeichnet.
  const saved=old||{id:id()};queueMicrotask(()=>{if(page==='Buchungen'&&!listStates.bookings.shown.includes(saved))notice('Gespeichert. Die gesetzten Filter blenden diese Buchung gerade aus.')});
  if(!old){if(preset.costCheck)next.costCheck=preset.costCheck;data.entries.push(Object.assign(saved,next));if(preset.bankRow){const row=(data.bankRows||[]).find(r=>r.id===preset.bankRow);if(row&&row.cents===Math.round(next.amount*100)*(next.kind==='Ausgabe'?-1:1))row.entryId=saved.id}return}
  if(['date','kind','amount'].some(k=>String(old[k])!==String(next[k])))releaseBankRow(old);
  Object.assign(old,next);
 },more);
}
// Material für mehrere Häuser: aus einer Ausgabe wird je Haus eine, alle mit demselben Beleg.
const splitPart=(entry,object,amount,first)=>({...entry,id:first?entry.id:id(),object,unit:object===entry.object?entry.unit:'',amount});
function splitUI(key){
 const entry=data.entries.find(e=>e.id===key);if(!entry)return;
 modal('Auf Häuser aufteilen',`<p>${esc(entry.label)}, ${showDate(entry.date)}, <b>${euro(entry.amount)}</b></p><p class="muted">Teile danach auf, in welchem Haus du das Material verbraucht hast. Die Summe muss zum Betrag passen.</p><div class="fields">${data.objects.map((o,i)=>`<div><label>${esc(o.name)} in €</label><input name="part${i}" type="number" min="0" step="0.01" value="${o.id===entry.object?esc(entry.amount):''}"></div>`).join('')}</div>`,f=>{
  const parts=data.objects.map((o,i)=>[o.id,Number(f.get('part'+i))||0]).filter(([,amount])=>amount>0),cents=n=>Math.round(n*100),sum=parts.reduce((n,p)=>n+cents(p[1]),0);
  if(sum!==cents(entry.amount)){notice(`Zusammen sind es ${euro(sum/100)}, gebucht sind ${euro(entry.amount)}.`);return false}
  if(parts.length>1)releaseBankRow(entry);
  data.entries.splice(data.entries.indexOf(entry),1,...parts.map(([object,amount],i)=>splitPart(entry,object,amount,!i)));
  notice(`Auf ${parts.length} ${parts.length===1?'Haus':'Häuser'} gebucht.`);
 });
}
// Von der Seite Spielraum aus: erst die Ausgabe auswählen.
function splitChoiceUI(){
 const list=data.entries.filter(e=>e.kind==='Ausgabe'&&!isPlanned(e)&&!e.vehicleId).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,60);
 if(data.objects.length<2||!list.length)return notice('Dafür brauchst du mindestens zwei Häuser und eine gebuchte Ausgabe.');
 modal('Welche Ausgabe war für mehrere Häuser?',`<div><label>Ausgabe</label><select name="entry">${opts(list.map(e=>({value:e.id,label:`${showDate(e.date)} · ${e.label} · ${euro(e.amount)}`})))}</select></div>`,f=>{const key=f.get('entry');setTimeout(()=>splitUI(key),0)});
}

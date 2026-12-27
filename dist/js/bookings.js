'use strict';
// Buchungen aus Belegen und Lieferantensummen.

function parseMoney(value){const n=csvAmount(String(value??'').replace(/[^\d.,-]/g,'').replace(/^[.,]+|[.,-]+$/g,''));return Number.isFinite(n)&&n>=0?n:''}
function entrySupplier(e){return String(e.supplier||data.docs.find(d=>d.id===e.docId)?.fields?.find(f=>/^(lieferant|aussteller|firma)$/i.test(f.name))?.value||'').trim()}
function supplierTotals(entries){const groups=new Map();for(const e of entries){if(e.kind!=='Ausgabe'||e.planned)continue;const supplier=entrySupplier(e)||'Nicht zugeordnet',key=supplier.toLocaleLowerCase('de');let g=groups.get(key);if(!g){g={supplier,total:0,count:0};groups.set(key,g)}g.total+=Number(e.amount)||0;g.count++}return [...groups.values()].sort((a,b)=>b.total-a.total||a.supplier.localeCompare(b.supplier,'de'))}
function supplierStats(entries){const rows=supplierTotals(entries);return `<details class="card subnote"><summary>Ausgaben nach Lieferant (${rows.length})</summary>${rows.length?`<div class="tablewrap"><table><thead><tr><th>Lieferant</th><th class="num">Buchungen</th><th class="num">Erfasste Ausgaben</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.supplier)}</td><td class="num">${r.count}</td><td class="num">${euro(r.total)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">Keine Ist-Ausgaben im gewählten Zeitraum.</p>'}</details>`;}
function bookingFromDoc(docId){
 const d=data.docs.find(x=>x.id===docId);if(!d)return;
 const field=re=>(d.fields||[]).find(f=>re.test(f.name))?.value||'',amount=parseMoney(field(/^(brutto|gesamtbetrag|rechnungsbetrag|zahlbetrag|betrag)$/i)),supplier=field(/^(lieferant|aussteller|firma)$/i),linked=data.entries.filter(e=>e.docId===docId).length;
 const s=bookingSuggestion(supplier),kind=s.kind||'Ausgabe',object=d.object||s.object||'';
 modal('Buchung zum Beleg',`<div class="note">${linked?`<strong>Zu diesem Beleg gibt es schon ${linked} Buchung(en).</strong> `:''}${s.count?`Vorschlag aus früheren Buchungen von ${esc(supplier)}. `:''}Bitte prüfen: Das Rechnungsdatum ist nicht immer der Tag der Zahlung.</div><div class="fields">${input('date','Buchungs-/Zahlungsdatum','date',docDate(d)||'')}<div><label>Art</label><select name="kind">${opts(['Ausgabe','Einnahme'],kind)}</select></div>${input('amount','Betrag (€)','number',amount)}${categorySelect(kind,s.category)}<div><label>Objekt</label><select name="object">${objopts(object)}</select></div><div><label>Wohnung (optional)</label><input name="unit" value="${esc(object===s.object?s.unit||'':'')}" placeholder="WE 01"></div>${vehicleSelect(s.vehicleId)}<div><label>Lieferant (optional)</label><input name="supplier" value="${esc(supplier)}"></div>${input('label','Beschreibung','text',supplier||d.name)}<div><label>Beleg</label><input value="${esc(d.name)}" disabled></div></div>`,f=>{data.entries.push({...Object.fromEntries(f),id:id(),docId,amount:Number(f.get('amount'))});notice('Gebucht und mit dem Beleg verknüpft.')});
}
function linkedDocCell(e){if(!e.docId)return '<span class="muted">–</span>';let d=data.docs.find(x=>x.id===e.docId);return d?`<button class="small-button" data-act="view:${esc(d.id)}" title="${esc(d.name)}">Dokument öffnen</button>`:'<span class="muted">Dokument fehlt</span>'}

function bookingsUI(){
 const es=data.entries;
 pageActions(btn('addentry','+ Buchung',true)+btn('csvImport','Aus CSV übernehmen')+btn('csv','Als CSV speichern'));
 C.innerHTML=`<div class="card">${categoryNotice()}${listMarkup('bookings','Buchungen durchsuchen')}</div><div id="bookingSuppliers"></div>`;
 mountList('bookings',{rows:es,noun:'Buchungen',empty:'Noch keine Buchungen.',period:e=>e.date,filters:[objectFilter(e=>e.object),valueFilter('category','Kategorie',es,e=>e.category)],
  summary:shown=>{const {inc,cost}=sums(shown);return euro(inc-cost)},onDraw:shown=>{$('#bookingSuppliers').innerHTML=supplierTotals(shown).length?supplierStats(shown):''},search:entrySupplier,columns:[
  dateColumn('date','Datum',e=>e.date),
  {key:'object',label:'Objekt / Wohnung',value:e=>[name(e.object),e.unit].filter(Boolean).join(' ')},
  {key:'category',label:'Kategorie',value:e=>e.category,html:e=>`${esc(e.category)}${e.vehicleId?'<small>'+esc(data.vehicles.find(v=>v.id===e.vehicleId)?.name||'Fahrzeug')+'</small>':''}`},
  {key:'label',label:'Beschreibung',value:e=>e.label},
  {...moneyColumn('amount','Betrag',e=>(e.kind==='Ausgabe'?-1:1)*Number(e.amount),'+')},
  {key:'doc',label:'Beleg',value:e=>data.docs.find(d=>d.id===e.docId)?.name||'',html:e=>`<div class="row-actions">${linkedDocCell(e)} ${e.docId?btn('unlinkdoc:'+e.id,'Lösen'):''}</div>`}],
  actions:e=>btn('editentry:'+e.id,'Bearbeiten')+btn('delentry:'+e.id,'Löschen'),sort:'date',dir:-1});
}
// Buchung anlegen oder ändern. Passt eine zugeordnete Kontobewegung danach nicht mehr, wird sie wieder offen.
function entryUI(key){
 const old=data.entries.find(e=>e.id===key),e=old||{date:today(),kind:'Einnahme'};
 modal(old?'Buchung bearbeiten':'Buchung erfassen',`<div class="fields">${input('date','Datum','date',e.date)}<div><label>Art</label><select name="kind">${opts(['Einnahme','Ausgabe'],e.kind)}</select></div><div><label>Objekt</label><select name="object">${objopts(e.object||'')}</select></div><div><label>Wohnung (optional)</label><input name="unit" value="${esc(e.unit||'')}"></div>${categorySelect(e.kind,e.category)}${vehicleSelect(e.vehicleId)}<div><label>Lieferant (optional)</label><input name="supplier" value="${esc(e.supplier||'')}"></div>${input('label','Beschreibung','text',e.label||'')}${input('amount','Betrag in €','number',e.amount??'')}<div><label>Beleg (optional)</label><select name="docId">${opts([{value:'',label:'Kein Beleg'},...data.docs.filter(d=>!d.generated).map(d=>({value:d.id,label:d.name}))],e.docId||'')}</select></div></div>`,f=>{
  const next={...Object.fromEntries(f),amount:Number(f.get('amount'))};
  // Die Liste ist nach dem Speichern neu gezeichnet.
  const saved=old||{id:id()};queueMicrotask(()=>{if(page==='Buchungen'&&!listStates.bookings.shown.includes(saved))notice('Gespeichert. Die gesetzten Filter blenden diese Buchung gerade aus.')});
  if(!old){data.entries.push(Object.assign(saved,next));return}
  if(['date','kind','amount'].some(k=>String(old[k])!==String(next[k])))for(const row of data.bankRows||[])if(row.entryId===old.id)delete row.entryId;
  Object.assign(old,next);
 });
}

'use strict';
// Dokumente: Rechnungen, Mietverträge, Bescheide und Schreiben.

function docDate(d){if(/^\d{4}-\d{2}-\d{2}$/.test(d.date||''))return d.date;const field=(d.fields||[]).find(f=>/^(datum|rechnungsdatum|belegdatum|bescheiddatum)$/i.test(f.name));let val=field?.value?.trim()||'';if(/^\d{4}-\d{2}-\d{2}$/.test(val))return val;let m=val.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:''}
const dateLabel=d=>d?d.split('-').reverse().join('.'):'–';
function archiveUI(){
 const rows=data.docs;
 pageActions(btn('importDoc','Dokument hinzufügen',true)+btn('legalManual','Gesetz oder Urteil ablegen'));
 C.innerHTML=`<div class="card">${listMarkup('archive','Name, Lieferant, Nummer …')}</div>`;
 mountList('archive',{rows,noun:'Dokumente',empty:'Noch keine Dokumente. Rechnungen, Mietverträge und Bescheide kannst du als PDF oder Foto hinzufügen.',
  period:docDate,start:()=>'all',undated:rows.some(d=>!docDate(d)),filters:[valueFilter('type','Art',rows,d=>d.type),objectFilter(d=>d.object)],
  search:d=>(d.fields||[]).flatMap(x=>[x.name,x.value]).join(' '),
  columns:[dateColumn('date','Datum',docDate),{key:'name',label:'Name',value:d=>d.name,html:d=>`<strong>${esc(d.name)}</strong>`},{key:'type',label:'Art',value:d=>d.type},{key:'object',label:'Objekt',value:d=>name(d.object)},{key:'entries',label:'Buchungen',num:true,value:d=>data.entries.filter(e=>e.docId===d.id).length}],
  actions:d=>`${btn('view:'+d.id,'Öffnen')} ${d.generated?'':isAssessment(d)?btn('assessmentReview:'+d.id,'Bescheid prüfen'):btn('bookdoc:'+d.id,'Buchen')} ${btn('deldoc:'+d.id,'Löschen')}`,sort:'date',dir:-1});
}

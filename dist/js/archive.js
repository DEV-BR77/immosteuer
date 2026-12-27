'use strict';
// Dokumente: Rechnungen, Mietverträge, Bescheide und Schreiben.

function docDate(d){if(/^\d{4}-\d{2}-\d{2}$/.test(d.date||''))return d.date;const field=(d.fields||[]).find(f=>/^(datum|rechnungsdatum|belegdatum|bescheiddatum)$/i.test(f.name));let val=field?.value?.trim()||'';if(/^\d{4}-\d{2}-\d{2}$/.test(val))return val;let m=val.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:''}
const dateLabel=d=>d?d.split('-').reverse().join('.'):'–';
// Die Wohnung steht am Beleg selbst oder an der Buchung dazu.
const docUnit=d=>d.unit||data.entries.find(e=>e.docId===d.id&&e.unit)?.unit||'';
const openInvoice=d=>!d.generated&&d.type==='Rechnung'&&!data.entries.some(e=>e.docId===d.id);
const docState=d=>openInvoice(d)?'Noch nicht gebucht':data.entries.some(e=>e.docId===d.id)?'Gebucht':'';
function archiveUI(){
 const rows=data.docs;
 pageActions(btn('legalManual','Gesetz oder Urteil ablegen')+btn('importDoc','+ Dokument',true));
 C.innerHTML=`<div class="card">${listMarkup('archive','Dokumente durchsuchen')}</div>`;
 mountList('archive',{rows,noun:'Dokumente',empty:'Noch keine Dokumente. Rechnungen, Mietverträge und Bescheide kannst du als PDF oder Foto hinzufügen.',
  period:docDate,filters:[valueFilter('type','Art',rows,d=>d.type),objectFilter(d=>d.object),unitFilter(docUnit),valueFilter('state','Stand',rows,docState)],
  search:d=>(d.fields||[]).flatMap(x=>[x.name,x.value]).join(' '),
  columns:[dateColumn('date','Datum',docDate),{key:'name',label:'Name',value:d=>d.name,html:d=>`<strong>${esc(d.name)}</strong>`},{key:'type',label:'Art',value:d=>d.type},{key:'object',label:'Objekt',value:d=>d.object?name(d.object):''},{key:'unit',label:'Wohnung',value:docUnit},{key:'state',label:'Stand',value:docState}],
  actions:d=>`${openInvoice(d)?btn('bookdoc:'+d.id,'Buchen'):isAssessment(d)&&!d.generated?btn('assessmentReview:'+d.id,'Vergleichen'):''}${btn('view:'+d.id,'Öffnen')}${btn('deldoc:'+d.id,'Löschen')}`,sort:'date',dir:-1});
}

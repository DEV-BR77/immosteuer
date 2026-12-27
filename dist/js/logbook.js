'use strict';
// Fahrtenbuch. Eine Fahrt wird nie überschrieben: Eine Änderung legt sie neu an, die alte bleibt durchgestrichen erhalten.
// data.logbook: {id, vehicleId, date, kind, startKm, endKm, place, reason, createdAt, voidedAt, replaces}

const TRIP_KINDS=[{value:'business',label:'Betrieblich'},{value:'commute',label:'Weg zum Betrieb'},{value:'private',label:'Privat'}];
const tripKind=t=>TRIP_KINDS.find(k=>k.value===t.kind)?.label||'';
const kmText=n=>Math.round(n).toLocaleString('de-DE')+' km';
const logbookOf=(vehicleId,all=false)=>(data.logbook||[]).filter(t=>t.vehicleId===vehicleId&&(all||!t.voidedAt)).sort((a,b)=>a.startKm-b.startKm||a.endKm-b.endKm);
const tripLate=t=>Math.floor((Date.parse(t.createdAt)-Date.parse(t.date+'T00:00:00'))/86400000)>vehicleRules.logbook_days;

function logbookYear(vehicleId,y){
 const trips=logbookOf(vehicleId).filter(t=>t.date.startsWith(y)),sum=kind=>trips.filter(t=>!kind||t.kind===kind).reduce((n,t)=>n+t.endKm-t.startKm,0),vehicle=data.vehicles.find(v=>v.id===vehicleId),dates=trips.map(t=>t.date).sort(),from=dates[0]||'',to=dates.at(-1)||'';
 const first=[y+'-01-31',addDays(vehicle?.purchaseDate||y+'-01-01',31)].sort().at(-1),last=[y+'-12-01',addDays(today(),-31),vehicle?.saleDate?addDays(vehicle.saleDate,-31):'9999'].sort()[0];
 return {trips,total:sum(),business:sum('business'),commute:sum('commute'),private:sum('private'),commuteDays:new Set(trips.filter(t=>t.kind==='commute').map(t=>t.date)).size,from,to,complete:!!from&&from<=first&&to>=last,late:trips.filter(tripLate).length};
}
// Fehlende Kilometer zwischen zwei Fahrten. Ein lückenhaftes Fahrtenbuch erkennt das Finanzamt nicht an.
function logbookGaps(vehicleId){
 const trips=logbookOf(vehicleId);return trips.slice(1).flatMap((t,i)=>t.startKm>trips[i].endKm?[{key:trips[i].id,from:trips[i].endKm,to:t.startKm,after:trips[i].date,date:t.date}]:[]);
}
function tripProblem(trip,replaces=''){
 const others=logbookOf(trip.vehicleId).filter(t=>t.id!==replaces),vehicle=data.vehicles.find(v=>v.id===trip.vehicleId);
 if(!/^\d{4}-\d\d-\d\d$/.test(trip.date)||trip.date>today())return 'Bitte ein Datum bis heute wählen.';
 if(vehicle?.purchaseDate&&trip.date<vehicle.purchaseDate)return 'Das Datum liegt vor dem Kauf des Fahrzeugs.';
 if(!(trip.endKm>trip.startKm))return 'Der Kilometerstand am Ende muss höher sein als am Anfang.';
 if(trip.kind==='business'&&(!trip.place||!trip.reason))return 'Bei einer betrieblichen Fahrt gehören Ziel und Grund dazu.';
 const clash=others.find(t=>trip.startKm<t.endKm&&trip.endKm>t.startKm);if(clash)return `Diese Kilometer stehen schon in der Fahrt vom ${showDate(clash.date)}.`;
 const before=others.filter(t=>t.endKm<=trip.startKm).at(-1),after=others.find(t=>t.startKm>=trip.endKm);
 if(before&&before.date>trip.date||after&&after.date<trip.date)return 'Datum und Kilometerstand passen nicht zu den anderen Fahrten.';
 return '';
}
function addTrip(trip,replaces=''){
 const problem=tripProblem(trip,replaces);if(problem){notice(problem);return false}
 const now=new Date().toISOString(),old=(data.logbook||[]).find(t=>t.id===replaces);if(old)old.voidedAt=now;
 (data.logbook||=[]).push({...trip,id:id(),createdAt:now,...(old?{replaces}:{})});return true;
}

let logbookVehicle='';
const currentLogbook=()=>data.vehicles.find(v=>v.id===logbookVehicle)||data.vehicles[0];
// Orte und Gründe früherer Fahrten und die eigenen Häuser stehen zur Auswahl.
const tripChoices=(name,extra=[])=>[...new Set([...(data.logbook||[]).filter(t=>!t.voidedAt).map(t=>t[name]).filter(Boolean).reverse(),...extra])].slice(0,30);
function tripUI(key=''){
 const v=currentLogbook();if(!v)return;const old=(data.logbook||[]).find(t=>t.id===key&&!t.voidedAt),last=logbookOf(v.id).at(-1),t=old||{date:today(),kind:'business',startKm:last?.endKm??'',endKm:'',place:'',reason:''};
 const list=(name,label,hint,values)=>`<div><label>${label}<small>${hint}</small></label><input name="${name}" list="trip_${name}" value="${esc(t[name])}" autocomplete="off"><datalist id="trip_${name}">${values.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></div>`;
 modal(old?'Fahrt ändern':'Fahrt eintragen',`<div class="fields"><div><label>Datum</label><input name="date" type="date" max="${today()}" value="${esc(t.date)}" required></div><div><label>Art der Fahrt</label><select name="kind">${opts(TRIP_KINDS,t.kind)}</select></div>
 <div><label>Kilometerstand am Anfang</label><input name="startKm" type="number" min="0" step="1" value="${esc(t.startKm)}" required></div><div><label>Kilometerstand am Ende</label><input name="endKm" type="number" min="0" step="1" value="${esc(t.endKm)}" required></div>
 ${list('place','Ziel','Ort und Straße, bei einem Umweg auch der Weg',tripChoices('place',data.objects.map(o=>o.name)))}${list('reason','Grund und wen du besucht hast','Zum Beispiel Wohnungsübergabe mit Herrn Muster',tripChoices('reason'))}</div>
 <p class="muted">${old?'Die alte Fassung bleibt im Fahrtenbuch durchgestrichen stehen.':'Bei privaten Fahrten reicht der Kilometerstand.'}</p>`,f=>addTrip({vehicleId:v.id,date:f.get('date'),kind:f.get('kind'),startKm:Math.round(Number(f.get('startKm'))),endKm:Math.round(Number(f.get('endKm'))),place:(f.get('place')||'').trim(),reason:(f.get('reason')||'').trim()},old?.id));
}
function logbookUI(){
 const v=currentLogbook();if(!v)return go('Fahrzeuge');logbookVehicle=v.id;
 pageActions(btn('vehiclesOpen','Zurück')+btn('logbookPrint','Drucken oder als PDF speichern')+btn('tripNew','+ Fahrt',true));
 const m=logbookYear(v.id,year),gaps=logbookGaps(v.id).filter(g=>g.date.startsWith(year)),share=n=>m.total?`, ${percent(n/m.total*100)}`:'';
 C.innerHTML=`<div class="setup"><div class="card"><div class="toolbar"><h2>${esc(v.name)} ${year}</h2>${data.vehicles.length>1?`<select id="logbookVehicle" aria-label="Fahrzeug">${opts(data.vehicles.map(x=>({value:x.id,label:x.name})),v.id)}</select>`:''}</div>
 ${m.total?kpiRow([['Gefahren',kmText(m.total)],['Betrieblich'+share(m.business),kmText(m.business)],...(m.commute?[['Weg zum Betrieb'+share(m.commute),kmText(m.commute)]]:[]),['Privat'+share(m.private),kmText(m.private)]]):'<p>Noch keine Fahrt in diesem Jahr. Trag jede Fahrt möglichst am selben Tag ein.</p>'}
 ${m.late?`<p class="note">${countOf(m.late,'Fahrt wurde','Fahrten wurden')} später als ${vehicleRules.logbook_days} Tage danach eingetragen. Das kann das Finanzamt beanstanden.</p>`:''}</div>
 ${gaps.length?`<div class="card"><h2>Hier fehlen Kilometer</h2>${gaps.map(g=>`<div class="tip"><div><strong>${kmText(g.to-g.from)}</strong><small>Zwischen ${showDate(g.after)} und ${showDate(g.date)}, Stand ${kmText(g.from)} bis ${kmText(g.to)}</small></div><span></span>${plainButton('tripGap:'+g.key,'Als privat eintragen')}</div>`).join('')}</div>`:''}
 <div class="card">${listMarkup('logbook','Ziel, Grund oder Datum suchen')}</div>
 <p class="muted">Das Finanzamt erkennt ein Fahrtenbuch nur an, wenn es lückenlos ist und zeitnah geführt wird. Deshalb zeigt die App, wann eine Fahrt eingetragen wurde, und behält geänderte Fassungen. Ob das Finanzamt dein Fahrtenbuch anerkennt, entscheidet es selbst. Hebe Belege wie Tankquittungen auf.</p></div>`;
 const select=$('#logbookVehicle');if(select)select.onchange=()=>{logbookVehicle=select.value;render()};
 mountList('logbook',{rows:logbookOf(v.id,true).filter(t=>t.date.startsWith(year)),noun:'Fahrten',empty:'Noch keine Fahrt eingetragen.',hide:(t,picks)=>!!t.voidedAt&&picks.version!=='all',
  filters:[{key:'kind',label:'Alle Arten',choices:TRIP_KINDS,match:(t,x)=>t.kind===x},{key:'version',label:'Geänderte',choices:[{value:'current',label:'Nur aktuelle'},{value:'all',label:'Geänderte zeigen'}],match:()=>true}],
  summary:shown=>kmText(shown.filter(t=>!t.voidedAt).reduce((n,t)=>n+t.endKm-t.startKm,0)),
  columns:[{...dateColumn('date','Datum',t=>t.date),html:t=>`${showDate(t.date)}${t.voidedAt?'<small>geändert</small>':tripLate(t)?'<small>spät eingetragen</small>':''}`},{key:'kind',label:'Art',value:tripKind},{key:'place',label:'Ziel und Grund',value:t=>[t.place,t.reason].filter(Boolean).join(', '),html:t=>`${esc(t.place||'–')}${t.reason?`<small>${esc(t.reason)}</small>`:''}`},{key:'startKm',label:'Kilometerstand',num:true,value:t=>t.startKm,text:t=>`${t.startKm.toLocaleString('de-DE')} bis ${t.endKm.toLocaleString('de-DE')}`},{key:'km',label:'Strecke',num:true,value:t=>t.endKm-t.startKm,text:t=>kmText(t.endKm-t.startKm)}],
  actions:t=>t.voidedAt?'':btn('tripEdit:'+t.id,'Ändern')+btn('tripVoid:'+t.id,'Streichen'),sort:'startKm',dir:-1});
}
function printLogbook(){
 const v=currentLogbook(),m=logbookYear(v.id,year),stamp=x=>x?new Date(x).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'}):'',row=t=>[showDate(t.date),tripKind(t),[t.place,t.reason].filter(Boolean).join(', '),String(t.startKm),String(t.endKm),kmText(t.endKm-t.startKm),stamp(t.createdAt)],voided=logbookOf(v.id,true).filter(t=>t.voidedAt&&t.date.startsWith(year)),head=['Datum','Art','Ziel und Grund','Stand Anfang','Stand Ende','Strecke','Eingetragen'],title=`Fahrtenbuch ${year}, ${v.name}`;
 const sums=letterTable({title:'Zusammenfassung',head:['Art','Strecke'],rows:[...TRIP_KINDS.map(k=>[k.label,kmText(m[k.value])]),['Gesamt',kmText(m.total)]]});
 printPage(title,`<!doctype html><html lang="de"><meta charset="utf-8"><title>${esc(title)}</title><style>${LETTER_PRINT}@page{size:A4 landscape}</style><body><h1>${esc(title)}</h1>${sums}${letterTable({title:'Fahrten',head,left:[1,2],rows:m.trips.map(row)})}${voided.length?letterTable({title:'Geänderte und gestrichene Einträge',head:[...head,'Geändert'],left:[1,2],rows:voided.map(t=>[...row(t),stamp(t.voidedAt)])}):''}<p>Erstellt mit ImmoSteuer am ${showDate(today())}.</p></body></html>`);
}
function logbookAction(key,value){
 const find=()=>(data.logbook||[]).find(t=>t.id===value),actions={
  logbookOpen:()=>{logbookVehicle=value;go('Fahrtenbuch',true)},logbookPrint:printLogbook,tripNew:()=>tripUI(),tripEdit:()=>tripUI(value),
  tripVoid:()=>{const t=find();if(t&&confirm(`Die Fahrt vom ${showDate(t.date)} streichen? Sie bleibt als gestrichen im Fahrtenbuch.`)){t.voidedAt=new Date().toISOString();save();render()}},
  tripGap:()=>{const g=logbookGaps(logbookVehicle).find(x=>x.key===value);if(g&&addTrip({vehicleId:logbookVehicle,date:g.date,kind:'private',startKm:g.from,endKm:g.to,place:'',reason:''})){save();render()}}
 };
 if(!Object.hasOwn(actions,key))return false;actions[key]();return true;
}

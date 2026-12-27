'use strict';
// Mieteingänge: vergleicht Mietverträge mit Kontobewegungen und Buchungen. Den Abgleich rechnet rent-matching.js.
// Ein Vorschlag zählt erst, wenn ihn jemand übernimmt. Dann entstehen die Buchungen für Kaltmiete und Nebenkosten.

const RENT_CATEGORIES=['Kaltmiete','Warmmiete','Nebenkosten-Vorauszahlung'];
const RENT_STATES={offen:'Fehlt','noch nicht fällig':'Noch nicht fällig','Kontoauszug fehlt':'Kontoauszug fehlt',bezahlt:'Bezahlt','überzahlt':'Zu viel bezahlt','prüfen':'Prüfen'};
const MANUAL_ACCOUNT='Von Hand gebucht',DUE_DAY=3,LATE_DAYS=7;
const toCents=value=>Math.round(Number(value)*100);
const monthName=key=>new Date(key+'-15T12:00:00').toLocaleDateString('de-DE',{month:'long',year:'numeric'});
const nextMonth=(key,step=1)=>{const d=new Date(key+'-15T12:00:00');d.setMonth(d.getMonth()+step);return d.toLocaleDateString('sv').slice(0,7)};
const readable=text=>text.replace(/\b\d{4}-\d\d\b/g,monthName);
const bankRowDone=r=>!!(r.entryId||r.rent);
const rentContract=key=>masterRows('Mietverträge').find(c=>c['Vertrag-ID']===key);
const rentNames=c=>contractTenants(c).map(t=>tenantName(t['Mieter-ID']));
const rentFlat=c=>masterRows('Wohnungen').find(u=>u['Wohnungs-ID']===c['Wohnungs-ID'])||{};
const rentWho=c=>[rentNames(c).join(' und '),unitLabel(c['Wohnungs-ID'])].filter(Boolean).join(', ');

// Alle Mieten eines Vertrags mit Beginn. Der letzte Eintrag ist immer die Miete, die im Vertrag steht.
function rentTerms(c){
 const now={from:c.Mietbeginn,cold:amountOf(c['Kaltmiete EUR']),costs:amountOf(c['Nebenkosten EUR'])||0},old=c.Mieten||[];
 return old.length?old.map((t,i)=>({...t,...(i===old.length-1?{cold:now.cold,costs:now.costs}:{}),...(i?{}:{from:c.Mietbeginn})})):[now];
}
// Eine neue Miete gilt ab einem Datum, damit frühere Monate richtig bleiben. Ohne Datum war es eine Korrektur.
function changeRent(contract,before,from){
 if(!from)return;
 const terms=rentTerms(before).filter(t=>t.from<from);
 contract.Mieten=[...terms,{from,cold:contract['Kaltmiete EUR'],costs:contract['Nebenkosten EUR']||0}];
}
function rentTenancies(){
 return masterRows('Mietverträge').filter(c=>/^\d{4}-\d\d-\d\d$/.test(c.Mietbeginn||'')&&!(c['Mietende (optional)']&&c['Mietende (optional)']<c.Mietbeginn)&&rentNames(c).length&&rentTerms(c).every(t=>filled(t.cold))).map(c=>({
  id:c['Vertrag-ID'],names:rentNames(c),unitLabel:unitLabel(c['Wohnungs-ID']),from:c.Mietbeginn,to:c['Mietende (optional)']||'',dueDay:Number(c.Mietfällig)||DUE_DAY,knownPayers:c.Zahler||[],
  terms:rentTerms(c).filter((t,i,all)=>all.findIndex(x=>x.from===t.from)===i&&!(c['Mietende (optional)']&&t.from>c['Mietende (optional)'])).map(t=>({from:t.from,coldCents:toCents(t.cold),prepaidCents:toCents(t.costs)}))
 }));
}
// Mieten, die ohne Kontoauszug gebucht wurden, zählen für den Monat der Buchung.
function rentEntries(tenancies){
 const byUnit=new Map(tenancies.map(t=>[t,rentFlat(rentContract(t.id))]));
 return data.entries.filter(e=>e.kind==='Einnahme'&&!e.planned&&e.unit&&!e.bankRow&&RENT_CATEGORIES.includes(e.category)&&Number(e.amount)>0&&e.date<=today()).flatMap(entry=>{
  const month=entry.rentMonth||entry.date.slice(0,7),fits=tenancies.filter(t=>byUnit.get(t)['Haus-ID']===entry.object&&byUnit.get(t).Bezeichnung===entry.unit&&t.from.slice(0,7)<=month&&(!t.to||t.to.slice(0,7)>=month));
  return fits.length===1?[{entry,month,tenancyId:fits[0].id,cents:toCents(entry.amount)}]:[];
 });
}
// Zu einem Eingang auf dem Konto gibt es manchmal schon eine Buchung von Hand. Dann wird verknüpft statt doppelt gebucht.
function bookedFor(row,parts,manual){
 const near=manual.filter(m=>parts.some(p=>p.tenancyId===m.tenancyId&&p.month===m.month)&&Math.abs(Date.parse(m.entry.date)-Date.parse(row.date))<=LATE_DAYS*86400000);
 return near.reduce((sum,m)=>sum+m.cents,0)===parts.reduce((sum,p)=>sum+p.cents,0)?near:[];
}
function rentOverview(){
 const now=today(),tenancies=rentTenancies(),manual=rentEntries(tenancies),runs=p=>tenancies.some(t=>t.id===p.tenancyId&&t.from.slice(0,7)<=p.month&&(!t.to||t.to.slice(0,7)>=p.month));
 // Anders gebuchte Bewegungen und Mieten zu einem inzwischen geänderten Vertrag bleiben außen vor.
 const rows=(data.bankRows||[]).filter(r=>r.date<=now&&(r.rent?r.rent.every(runs):!r.entryId)),confirmed=rows.flatMap(r=>(r.rent||[]).map(p=>({rowId:r.id,...p})));
 const start=[now.slice(0,4)+'-01',...rows.map(r=>nextMonth(r.date.slice(0,7),-1)),...manual.map(m=>m.month),...confirmed.map(p=>p.month)].sort()[0],end=[nextMonth(now.slice(0,7)),...manual.map(m=>m.month),...confirmed.map(p=>p.month)].sort().at(-1);
 const input={today:now,tenancies,expected:expectedRent({tenancies,from:start,to:end}),confirmed,coverage:data.bankCoverage||[],rows:rows.filter(r=>!r.noRent).map(r=>({id:r.id,account:r.account,date:r.date,cents:r.cents,label:r.label||'',party:r.party||'',reference:r.reference||''}))};
 const first=matchRent(input);if(first.errors.length)return {...first,groups:[],tenancies};
 const groups=[...new Set(first.suggestions.map(s=>s.rowId))].map(rowId=>{const parts=first.suggestions.filter(s=>s.rowId===rowId),row=rows.find(r=>r.id===rowId);return {row,parts,booked:row.cents>0?bookedFor(row,parts,manual):[],sure:parts.every(p=>p.confidence==='sicher')}});
 // Von Hand Gebuchtes zählt als bezahlt. Ein Konto ohne Mieten, etwa eine Kreditkarte, muss die Monate nicht abdecken.
 const linked=new Set(groups.flatMap(g=>g.booked.map(m=>m.entry.id))),own=manual.filter(m=>!linked.has(m.entry.id)),rentAccounts=new Set([...first.suggestions,...confirmed].map(p=>rows.find(r=>r.id===p.rowId).account)),counts=x=>!rentAccounts.size||rentAccounts.has(x.account);
 const coverage=input.coverage.filter(counts);
 const second=!own.length&&rentAccounts.size===0?first:matchRent({...input,rows:[...input.rows.filter(counts),...own.map(m=>({id:'buchung:'+m.entry.id,account:MANUAL_ACCOUNT,date:m.entry.date,cents:m.cents,label:'',party:'',reference:''}))],coverage:coverage.length?[...coverage,...(own.length?[{account:MANUAL_ACCOUNT,from:start+'-01',to:now}]:[])]:[],confirmed:[...confirmed,...own.map(m=>({rowId:'buchung:'+m.entry.id,tenancyId:m.tenancyId,month:m.month,cents:m.cents}))]});
 return {...second,groups,unclear:first.unclear.filter(u=>u.cents>0),tenancies};
}
const rentSafe=()=>{try{return rentOverview()}catch(error){return {suggestions:[],months:[],unclear:[],groups:[],tenancies:[],errors:[error.message]}}};
// Fällig und trotz Kontoauszug nicht da. Ein paar Tage Luft, weil Überweisungen am Wochenende liegen bleiben.
const lateRents=overview=>{const limit=dayPlus(-LATE_DAYS);return overview.months.filter(m=>m.status==='offen'&&m.dueDate<limit&&!m.suggestedCents)};

// Teilt eine Zahlung in Kaltmiete und Nebenkosten. Was über der Monatsmiete liegt, bleibt bei der Kaltmiete.
function rentParts(contract,month,cents){
 const term=rentTerms(contract).filter(t=>t.from.slice(0,7)<=month).at(-1)||rentTerms(contract)[0],cold=toCents(term.cold),full=cold+toCents(term.costs);
 const before=data.entries.filter(e=>e.contract===contract['Vertrag-ID']&&e.rentMonth===month).reduce((sum,e)=>sum+toCents(e.amount),0);
 const inside=(from,to)=>Math.max(0,Math.min(before+cents,to)-Math.max(before,from)),costs=inside(cold,full);
 return [['Kaltmiete',cents-costs],['Nebenkosten-Vorauszahlung',costs]].filter(([,part])=>part>0);
}
function bookRent(row,parts,booked=[]){
 const made=[];
 for(const p of parts){
  const contract=rentContract(p.tenancyId),flat=rentFlat(contract);
  if(!booked.length)for(const [category,cents] of rentParts(contract,p.month,p.cents)){const entry={id:id(),date:row.date,kind:'Einnahme',object:flat['Haus-ID'],unit:flat.Bezeichnung,category,label:`Miete ${monthName(p.month)}, ${rentNames(contract).join(' und ')}`,amount:cents/100,supplier:'',contract:contract['Vertrag-ID'],rentMonth:p.month,bankRow:row.id,fromBank:true};data.entries.push(entry);made.push(entry)}
  // Beim nächsten Mal erkennt die App diesen Zahler selbst.
  const known=[...rentNames(contract),...(contract.Zahler||[])];if(row.party?.trim()&&!known.includes(row.party.trim()))contract.Zahler=[...(contract.Zahler||[]),row.party.trim()];
 }
 for(const {entry,month,tenancyId} of booked){Object.assign(entry,{bankRow:row.id,rentMonth:month,contract:tenancyId});made.push(entry)}
 row.rent=parts.map(({tenancyId,month,cents})=>({tenancyId,month,cents}));row.entryId=made[0]?.id;
}
// Eine zurückgebuchte Lastschrift hebt die Zahlung auf. Beide Bewegungen bleiben sichtbar, die Einnahme entfällt.
function bookReturn(row,parts){
 const original=data.bankRows.find(r=>r.id===parts[0].returnOf);if(!original)return;
 const share=({tenancyId,month,cents})=>({tenancyId,month,cents});
 data.entries=data.entries.filter(e=>e.bankRow!==original.id);delete original.entryId;
 original.rent=parts.map(p=>({...share(p),cents:-p.cents}));row.rent=parts.map(share);
}
const acceptRent=group=>group.parts[0].returnOf?bookReturn(group.row,group.parts):bookRent(group.row,group.parts,group.booked);
function freeRow(row){delete row.rent;delete row.entryId;for(const e of data.entries)if(e.bankRow===row.id){delete e.bankRow;delete e.fromBank}}
// Löst eine Zuordnung. Buchungen, die dabei entstanden sind, verschwinden wieder. Eine Rückbuchung und ihre Zahlung gehören zusammen.
function releaseRent(row){
 const pair=r=>JSON.stringify((r.rent||[]).map(p=>[p.tenancyId,p.month,Math.abs(p.cents)]).sort());
 const other=!row.entryId&&data.bankRows.find(r=>r!==row&&r.rent&&!r.entryId&&r.account===row.account&&r.cents===-row.cents&&pair(r)===pair(row));
 for(const r of [row,other].filter(Boolean)){data.entries=data.entries.filter(e=>e.bankRow!==r.id||!e.fromBank);freeRow(r)}
}
const rentText=row=>(row.rent[0].cents<0||!row.entryId?'Zurückgebucht: ':'Miete ')+row.rent.map(p=>`${monthName(p.month)}, ${rentContract(p.tenancyId)?rentWho(rentContract(p.tenancyId)):'gelöschter Vertrag'}`).join(' und ');

function rentSuggestions(groups){
 if(!groups.length)return '';
 const sure=groups.filter(g=>g.sure),line=g=>{
  const c=rentContract(g.parts[0].tenancyId),back=!!g.parts[0].returnOf;
  return `<li class="hint"><div><strong>${esc(rentWho(c))}</strong><p>${back?'Zurückgebucht: ':''}${esc(g.parts.map(p=>monthName(p.month)).join(' und '))}, ${euro(Math.abs(g.row.cents)/100)} am ${showDate(g.row.date)}${g.row.party?` von ${esc(g.row.party)}`:''}</p><small>${g.sure?'Name und Betrag passen.':esc(readable(g.parts[0].reason))}${g.booked.length?' Die Miete ist schon gebucht und wird nur verknüpft.':back?' Die Buchung der Miete wird entfernt.':''}</small></div><div class="actions">${plainButton('rentNo:'+g.row.id,'Passt nicht')}${plainButton('rentYes:'+g.row.id,back?'Zurückbuchen':'Übernehmen',g.sure?'':'primary')}</div></li>`};
 return `<div class="card"><div class="toolbar"><h2>Neue Eingänge</h2>${sure.length?btn('rentAll',`${sure.length===1?'Den sicheren':`Alle ${sure.length} sicheren`} übernehmen`,true):''}</div><p class="muted">Diese Zahlungen vom Konto passen zu deinen Mietern. Beim Übernehmen werden sie als Miete gebucht.</p><ol>${[...groups].sort((a,b)=>a.sure-b.sure||b.row.date.localeCompare(a.row.date)).map(line).join('')}</ol></div>`;
}
function rentUI(){
 const overview=rentSafe(),{months,groups,unclear,errors,tenancies}=overview,now=today().slice(0,7),late=lateRents(overview),missing=masterRows('Mietverträge').filter(c=>!contractEnded(c)&&!tenancies.some(t=>t.id===c['Vertrag-ID']));
 const rows=months.filter(m=>m.month<=now||m.confirmedCents).map(m=>{const c=rentContract(m.tenancyId),flat=rentFlat(c);return {...m,id:m.tenancyId+m.month,who:rentNames(c).join(' und '),house:flat['Haus-ID'],unit:flat.Bezeichnung,state:RENT_STATES[m.status]}});
 pageActions(btn('bankImport','+ Kontoauszug',true));
 const sum=late.reduce((n,m)=>n+m.openCents,0),people=new Set(late.map(m=>m.tenancyId)).size;
 C.innerHTML=`<div class="setup">${errors.length?`<div class="note caution">${esc(errors[0])}</div>`:''}
 ${late.length?`<div class="card"><h2>${euro(sum/100)} fehlen</h2><p>${people===1?'Bei einem Mieter fehlt':`Bei ${people} Mietern fehlt`} Miete. Die Monate stehen unten mit „Fehlt“.</p>${plainButton('rentLate','Nur diese zeigen')}</div>`:''}
 ${rentSuggestions(groups)}
 ${missing.length?`<div class="note">${countOf(missing.length,'Mietvertrag','Mietverträge')} ohne Mieter, Beginn oder Kaltmiete. Dort kann die App nichts vergleichen. ${plainButton('contractEdit:'+missing[0]['Vertrag-ID'],'Ergänzen')}</div>`:''}
 ${unclear.length?`<div class="note">${countOf(unclear.length,'Eingang passt','Eingänge passen')} zu keinem Mieter eindeutig, zum Beispiel eine Kaution. ${plainButton('rentUnclear','Ansehen')}</div>`:''}
 <div class="card">${listMarkup('rent','Mieter oder Wohnung suchen')}<p class="muted" style="margin-bottom:0">„Fehlt“ steht nur da, wenn dein Kontoauszug den ganzen Monat abdeckt und die Miete fällig war.</p></div></div>`;
 mountList('rent',{rows,noun:'Monatsmieten',empty:'Noch keine Mietverträge mit Kaltmiete. Lege sie unter Immobilien, Mieter an.',period:m=>m.month+'-01',filters:[objectFilter(m=>m.house),unitFilter(m=>m.unit),valueFilter('state','Stand',rows,m=>m.state)],columns:[
  {key:'month',label:'Monat',value:m=>m.month,text:m=>monthName(m.month)},{key:'name',label:'Mieter',value:m=>m.who},{key:'object',label:'Objekt',value:m=>name(m.house)},{key:'unit',label:'Wohnung',value:m=>m.unit},
  {...moneyColumn('expected','Miete',m=>(m.expectedCents??0)/100),text:m=>m.expectedCents===null?'':euro(m.expectedCents/100)},moneyColumn('paid','Bezahlt',m=>m.confirmedCents/100),
  {key:'state',label:'Stand',value:m=>m.state,html:m=>`${m.status==='offen'?`<span class="pill warning">${m.state}</span>`:esc(m.state)}${m.status==='offen'&&m.confirmedCents?`<small>Noch ${euro(m.openCents/100)}</small>`:m.reason?`<small>${esc(m.reason)}</small>`:''}`}],
  actions:m=>m.status==='offen'&&late.some(x=>x.month===m.month&&x.tenancyId===m.tenancyId)?plainButton(`rentRemind:${m.month}:${m.tenancyId}`,'Erinnern'):m.confirmedCents?plainButton(`rentShow:${m.month}:${m.tenancyId}`,'Zahlungen'):'',sort:'month',dir:-1});
}
// Einen Eingang selbst zuordnen, den die App nicht erkannt hat.
function rentPick(rowId){
 const row=data.bankRows?.find(r=>r.id===rowId),tenancies=rentTenancies();if(!row||bankRowDone(row))return;
 if(!tenancies.length)return notice('Dafür braucht die App einen Mietvertrag mit Kaltmiete.');
 const booked=row.date.slice(0,7),months=[-3,-2,-1,0,1,2].map(n=>nextMonth(booked,n));
 modal('Als Miete buchen',`<p>${showDate(row.date)} · ${euro(row.cents/100)} · ${esc([row.party,row.label].filter(Boolean).join(', '))}</p><div class="fields"><div><label>Mieter</label><select name="tenancy">${opts(tenancies.map(t=>({value:t.id,label:rentWho(rentContract(t.id))})))}</select></div><div><label>Miete für</label><select name="month">${opts(months.map(m=>({value:m,label:monthName(m)})),booked)}</select></div></div>`,f=>{
  const tenancyId=f.get('tenancy'),month=f.get('month'),t=tenancies.find(x=>x.id===tenancyId);
  if(month<t.from.slice(0,7)||t.to&&month>t.to.slice(0,7)){notice('In diesem Monat lief der Mietvertrag nicht.');return false}
  const parts=[{tenancyId,month,cents:row.cents}];delete row.noRent;bookRent(row,parts,bookedFor(row,parts,rentEntries(tenancies)));notice('Als Miete gebucht. Den Zahler merkt sich die App.');
 });
}
function rentAction(key,value){
 const done=text=>{save('Mieteingang gespeichert');render();notice(text)},find=()=>rentSafe().groups.find(g=>g.row.id===value),split=()=>{const [month,...rest]=value.split(':');return {month,contract:rentContract(rest.join(':'))}};
 const actions={
  rentOpen:()=>go('Mieteingänge'),rentLate:()=>openList('rent','Mieteingänge',{sort:'month',picks:{state:RENT_STATES.offen}}),
  rentYes:()=>{const group=find();if(!group)return;acceptRent(group);done(group.parts[0].returnOf?'Die Miete gilt wieder als offen.':'Als Miete gebucht.')},
  rentNo:()=>{const row=data.bankRows.find(r=>r.id===value);if(!row)return;row.noRent=true;done('Die Bewegung bleibt unter Kontoauszüge offen.')},
  rentAll:()=>{const sure=rentSafe().groups.filter(g=>g.sure);for(const group of sure)acceptRent(group);done(`${countOf(sure.length,'Eingang','Eingänge')} als Miete gebucht.`)},
  rentFree:()=>{const row=data.bankRows.find(r=>r.id===value);if(!row||!confirm('Die Zuordnung lösen? Die Mietbuchung, die dabei entstanden ist, wird entfernt.'))return;releaseRent(row);done('Die Bewegung ist wieder offen.')},
  rentPick:()=>{closeModal();rentPick(value)},
  rentUnclear:()=>openList('bank','Kontoauszüge',{only:{label:'Eingänge ohne Mieter',ids:rentSafe().unclear.map(u=>u.rowId)}}),
  rentShow:()=>{const {month,contract}=split(),tenancies=rentTenancies(),ids=[...data.entries.filter(e=>e.contract===contract['Vertrag-ID']&&e.rentMonth===month),...rentEntries(tenancies).filter(m=>m.tenancyId===contract['Vertrag-ID']&&m.month===month).map(m=>m.entry)].map(e=>e.id);openList('bookings','Buchungen',{only:{label:`Miete ${monthName(month)}, ${rentNames(contract).join(' und ')}`,ids}})},
  rentRemind:()=>{const {month,contract}=split(),open=rentSafe().months.find(m=>m.month===month&&m.tenancyId===contract['Vertrag-ID'])?.openCents;go('Schreiben');fillReminder(contract,month,(open||0)/100)}
 };
 if(!actions[key])return false;
 actions[key]();return true;
}

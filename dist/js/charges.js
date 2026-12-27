'use strict';
// Nebenkostenabrechnung je Haus und Kalenderjahr. Verteilt wird in service-charges.js, hier stehen Eingaben, Seite und Brief.
// Gespeichert in data.charges[jahr][haus]: {costs, skipped, prepaid, people, vacant}

const CHARGE_TYPES=[
 {value:1,label:'Grundsteuer',find:/grundsteuer/i},{value:2,label:'Wasser',find:/wasser(?!schaden)/i},{value:3,label:'Abwasser',find:/abwasser|entwässer|kanal|niederschlag/i},
 {value:4,label:'Heizung',find:/heiz|gas\b|fernwärme|öl\b|brenn/i},{value:5,label:'Warmwasser',find:/warmwasser/i},{value:6,label:'Heizung und Warmwasser',find:/messdienst|techem|ista\b|brunata/i},
 {value:7,label:'Aufzug',find:/aufzug|lift\b/i},{value:8,label:'Müll und Straßenreinigung',find:/müll|abfall|straßenreinigung|winterdienst/i},{value:9,label:'Hausreinigung und Ungeziefer',find:/reinigung|ungeziefer|schädling/i},
 {value:10,label:'Gartenpflege',find:/garten|rasen|baumpflege/i},{value:11,label:'Allgemeinstrom',find:/strom|beleuchtung/i},{value:12,label:'Schornsteinfeger',find:/schornstein|kamin/i},
 {value:13,label:'Versicherungen',find:/versicherung/i},{value:14,label:'Hausmeister',find:/hausmeister|hauswart/i},{value:15,label:'Antenne oder Glasfaser',find:/antenne|glasfaser|breitband/i},
 {value:16,label:'Waschraum',find:/wasch(raum|küche|maschine)/i},{value:17,label:'Sonstige, im Mietvertrag genannt',find:/dachrinne|rauchmelder|feuerlöscher/i}
];
const CHARGE_KEYS=[{value:'area',label:'Wohnfläche'},{value:'persons',label:'Personen'},{value:'units',label:'Wohnungen, alle gleich'},{value:'consumption',label:'Verbrauch laut Zähler'},{value:'direct',label:'Festen Beträgen je Mieter'}];
const CHARGE_CATEGORIES=['Grundsteuer','Gebäudebetrieb','Heizung','Versicherung'];
const heatCost=type=>type>=4&&type<=6;
const chargeType=value=>CHARGE_TYPES.find(t=>t.value===Number(value));
const chargeKey=value=>CHARGE_KEYS.find(k=>k.value===value);
let chargeHouse='',chargeYear='';
const chargeRecord=(y=chargeYear,house=chargeHouse)=>{const r=data.charges?.[y]?.[house]||{};return {costs:[],skipped:[],prepaid:{},people:{},vacant:{},...r}};
function chargeForWrite(){const r=chargeRecord();((data.charges||={})[chargeYear]||={})[chargeHouse]=r;return r}
const dayCount=(from,to)=>Math.round((Date.parse(to)-Date.parse(from))/86400000)+1;
const chargePeriod=y=>({from:y+'-01-01',to:y+'-12-31'});
const chargeUnits=house=>allUnitRefs().filter(u=>u['Haus-ID']===house);
function chargeTenancies(y=chargeYear,house=chargeHouse){
 const {from,to}=chargePeriod(y),units=chargeUnits(house).map(u=>u['Wohnungs-ID']);
 return masterRows('Mietverträge').filter(c=>units.includes(c['Wohnungs-ID'])&&c.Mietbeginn&&c.Mietbeginn<=to&&!(c['Mietende (optional)']&&c['Mietende (optional)']<from)&&rentNames(c).length).sort((a,b)=>units.indexOf(a['Wohnungs-ID'])-units.indexOf(b['Wohnungs-ID'])||a.Mietbeginn.localeCompare(b.Mietbeginn));
}
const spanOf=(c,y=chargeYear)=>{const p=chargePeriod(y),end=c['Mietende (optional)'];return {from:c.Mietbeginn>p.from?c.Mietbeginn:p.from,to:end&&end<p.to?end:p.to}};
function chargeVacancies(){
 const {from,to}=chargePeriod(chargeYear),tenancies=chargeTenancies();
 return chargeUnits(chargeHouse).map(unit=>({unit,days:dayCount(from,to)-tenancies.filter(c=>c['Wohnungs-ID']===unit['Wohnungs-ID']).reduce((n,c)=>{const s=spanOf(c);return n+dayCount(s.from,s.to)},0)})).filter(v=>v.days>0);
}
// Ein- oder Auszug mitten im Monat
function partMonth(c,month){
 const end=c['Mietende (optional)']||'',last=new Date(Date.UTC(+month.slice(0,4),+month.slice(5),0)).toISOString().slice(0,10);
 return c.Mietbeginn.startsWith(month)&&!c.Mietbeginn.endsWith('-01')||end.startsWith(month)&&end<last;
}
// Nebenkosten in einer Warmmiete: was über der Kaltmiete liegt, bei einem angebrochenen Monat der Anteil laut Vertrag.
function warmPrepaid(contract,month,sum){
 const term=rentTerms(contract).filter(t=>t.from.slice(0,7)<=month).at(-1)||rentTerms(contract)[0],cold=toCents(term.cold||0),full=cold+toCents(term.costs||0);
 return partMonth(contract,month)&&sum<full?Math.round(sum*(full-cold)/full):Math.max(0,sum-cold);
}
// Der Vertrag, zu dem eine gebuchte Miete gehört.
function entryContract(entry){
 if(entry.contract)return rentContract(entry.contract);
 const month=entry.rentMonth||entry.date.slice(0,7),fits=masterRows('Mietverträge').filter(c=>{const flat=rentFlat(c),end=c['Mietende (optional)'];return flat['Haus-ID']===entry.object&&flat.Bezeichnung===entry.unit&&c.Mietbeginn?.slice(0,7)<=month&&(!end||end.slice(0,7)>=month)});
 return fits.length===1?fits[0]:undefined;
}
// Bezahlte Vorauszahlungen aus den Buchungen.
function bookedPrepaid(contract,y=chargeYear){
 const flat=rentFlat(contract),months=new Map();let cents=0;
 for(const e of data.entries){
  if(e.kind!=='Einnahme'||e.planned||e.object!==flat['Haus-ID']||e.unit!==flat.Bezeichnung||!['Nebenkosten-Vorauszahlung','Warmmiete'].includes(e.category))continue;
  const month=e.rentMonth||e.date.slice(0,7);if(!month.startsWith(y))continue;
  if(e.contract?e.contract!==contract['Vertrag-ID']:!(contract.Mietbeginn.slice(0,7)<=month&&(!contract['Mietende (optional)']||contract['Mietende (optional)'].slice(0,7)>=month)))continue;
  if(e.category==='Warmmiete')months.set(month,(months.get(month)||0)+toCents(e.amount));else cents+=toCents(e.amount);
 }
 for(const [month,sum] of months)cents+=warmPrepaid(contract,month,sum);
 return cents;
}
const prepaidOf=(contract,record=chargeRecord())=>record.prepaid[contract['Vertrag-ID']]??bookedPrepaid(contract);

// Buchungen, die sich auf Mieter verteilen lassen und noch in keiner Kostenart stecken.
function openChargeEntries(){
 const record=chargeRecord(),used=new Set([...record.skipped,...record.costs.flatMap(c=>c.entries||[])]),groups=new Map();
 for(const e of data.entries){
  if(e.kind!=='Ausgabe'||e.planned||e.object!==chargeHouse||e.unit||!e.date.startsWith(chargeYear)||!CHARGE_CATEGORIES.includes(e.category)||used.has(e.id))continue;
  const title=(e.label||e.category).replace(/\s*\b(q[1-4]|\d{1,2}[./]\d{4}|20\d\d|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)\b/gi,'').trim()||e.category,key=e.category+'|'+plainText(title);
  if(!groups.has(key))groups.set(key,{title,category:e.category,cents:0,entries:[]});const g=groups.get(key);g.cents+=toCents(e.amount);g.entries.push(e.id);
 }
 return [...groups.values()].map(g=>({...g,type:guessCharge(g)}));
}
function guessCharge({title,category}){
 if(/reparatur|instandsetz|verwaltung|rohrbruch/i.test(title))return '';
 // Genauere Wörter zuerst: Abwasser vor Wasser, Warmwasser vor Heizung.
 for(const type of [3,5,7,8,12,9,10,2,6,4,11,14,15,16,17,1,13])if(chargeType(type).find.test(title))return type;
 return {Grundsteuer:1,Heizung:4,Versicherung:13}[category]||'';
}

function chargeInput(){
 const record=chargeRecord(),tenancies=chargeTenancies(),vacancies=chargeVacancies(),needsArea=record.costs.some(c=>c.key==='area');
 const only=(values,ids)=>Object.fromEntries(ids.filter(id=>filled(values?.[id])).map(id=>[id,values[id]])),tenantIds=tenancies.map(c=>c['Vertrag-ID']),emptyIds=vacancies.map(v=>v.unit['Wohnungs-ID']);
 return {period:chargePeriod(chargeYear),
  units:chargeUnits(chargeHouse).map(u=>({id:u['Wohnungs-ID'],areaHundredths:Math.round((amountOf(u['Fläche m²'])||0)*100)||(needsArea?0:1)})),
  tenancies:tenancies.map(c=>({id:c['Vertrag-ID'],unitId:c['Wohnungs-ID'],from:c.Mietbeginn,to:c['Mietende (optional)']||'',prepaidCents:prepaidOf(c,record),persons:personRanges(c,record)})),
  costs:record.costs.map(c=>({id:c.id,type:c.type,cents:c.cents,key:c.key,...(c.key==='persons'?{shares:{vacancies:Object.fromEntries(vacancies.map(v=>[v.unit['Wohnungs-ID'],v.days*(record.vacant[v.unit['Wohnungs-ID']]||0)]))}}:['consumption','direct'].includes(c.key)?{shares:{tenancies:only(c.shares?.tenancies,tenantIds),vacancies:only(c.shares?.vacancies,emptyIds)}}:{})}))};
}
function personRanges(contract,record){
 const p=record.people[contract['Vertrag-ID']];if(!filled(p?.count))return undefined;const {from,to}=spanOf(contract);
 if(!p.from||p.from<=from||p.from>to)return [{from,to,count:p.count}];
 const before=new Date(p.from+'T12:00:00');before.setDate(before.getDate()-1);return [{from,to:before.toLocaleDateString('sv'),count:p.count},{from:p.from,to,count:p.then}];
}
// Was noch fehlt, in Worten und mit dem passenden Knopf.
function chargeGaps(){
 const record=chargeRecord(),tenancies=chargeTenancies(),vacancies=chargeVacancies(),units=chargeUnits(chargeHouse),uses=key=>record.costs.some(c=>c.key===key),gaps=[];
 if(!tenancies.length)return [{text:`${chargeYear} gab es in diesem Haus keinen Mietvertrag.`}];
 if(!record.costs.length)return [{text:'Zuerst die Kosten eintragen.'}];
 const flats=[];
 if(uses('area')&&units.some(u=>!amountOf(u['Fläche m²'])))flats.push('Wohnfläche von '+listNames(units.filter(u=>!amountOf(u['Fläche m²'])).map(u=>u.Bezeichnung)));
 if(uses('persons')){
  const open=tenancies.filter(c=>!filled(record.people[c['Vertrag-ID']]?.count));if(open.length)flats.push('Personen bei '+listNames(open.map(c=>rentNames(c).join(' und '))));
  const empty=vacancies.filter(v=>!record.vacant[v.unit['Wohnungs-ID']]);if(empty.length)flats.push('Personenzahl für leere Wohnungen');
 }
 if(flats.length)gaps.push({text:'Es fehlt: '+flats.join('; ')+'.',action:'chargeTenants',label:'Ergänzen'});
 for(const c of record.costs)if(['consumption','direct'].includes(c.key)&&[...tenancies.map(t=>c.shares?.tenancies?.[t['Vertrag-ID']]),...vacancies.map(v=>c.shares?.vacancies?.[v.unit['Wohnungs-ID']])].some(v=>!filled(v)))gaps.push({text:`${c.label}: Es fehlt noch der Anteil je Mieter.`,action:'chargeCost:'+c.id,label:'Eintragen'});
 return gaps;
}
function chargeResult(){
 const gaps=chargeGaps();if(gaps.length)return {gaps,tenancies:[]};
 const result=calculateServiceCharges(chargeInput());let errors=result.errors;
 // Das Rechenmodul nennt Kennungen, hier stehen dafür Namen.
 for(const [key,label] of [...chargeRecord().costs.map(c=>[c.id,c.label]),...chargeTenancies().map(c=>[c['Vertrag-ID'],rentNames(c).join(' und ')]),...chargeUnits(chargeHouse).map(u=>[u['Wohnungs-ID'],u.Bezeichnung])])errors=errors.map(e=>e.replaceAll(key,label));
 return {...result,errors,gaps};
}
const areaText=n=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:2});
// So steht der Rechenweg in der Abrechnung: ohne Kürzel und zum Nachrechnen.
function shareText(cost,t){
 const record=chargeRecord(),{from,to}=chargePeriod(chargeYear),days=dayCount(from,to),part=t.days<days?`, ${t.days} von ${days} Tagen`:'',units=chargeUnits(chargeHouse),input=chargeInput();
 if(cost.key==='area')return `Wohnfläche: ${areaText(units.find(u=>u['Wohnungs-ID']===t.unitId)['Fläche m²'])} von ${areaText(units.reduce((n,u)=>n+Number(u['Fläche m²']),0))} m²${part}`;
 if(cost.key==='units')return `1 von ${units.length} Wohnungen${part}`;
 if(cost.key==='persons'){
  const weight=x=>x.persons.reduce((n,r)=>n+dayCount(r.from,r.to)*r.count,0),all=input.tenancies.reduce((n,x)=>n+weight(x),0)+chargeVacancies().reduce((n,v)=>n+v.days*record.vacant[v.unit['Wohnungs-ID']],0);
  return `Personentage: ${weight(input.tenancies.find(x=>x.id===t.id)).toLocaleString('de-DE')} von ${all.toLocaleString('de-DE')}`;
 }
 if(cost.key==='consumption'){const all=[...Object.values(input.costs.find(c=>c.id===cost.id).shares.tenancies),...Object.values(input.costs.find(c=>c.id===cost.id).shares.vacancies)].reduce((a,b)=>a+Number(b),0);return `Verbrauch: ${areaText(cost.shares.tenancies[t.id])} von ${areaText(all)}`}
 return heatCost(cost.type)?'Laut Abrechnung des Messdienstes':'Fester Betrag';
}
function chargeLetter(t){
 const record=chargeRecord(),contract=rentContract(t.id),back=t.saldoCents<0,amount=euro(Math.abs(t.saldoCents)/100),people=record.costs.some(c=>c.key==='persons');
 const letter=makeLetter(contract,'Nebenkostenabrechnung',`Nebenkostenabrechnung ${chargeYear} für die Wohnung ${homeText(contract)}`,
  `hier ist die Abrechnung Ihrer Nebenkosten für die Zeit vom ${showDate(t.from)} bis ${showDate(t.to)}. Abgerechnet wird das Kalenderjahr ${chargeYear}.`,
  {tables:[{head:['Kostenart','Kosten im ganzen Haus','Verteilt nach','Ihr Anteil'],left:[2],rows:record.costs.map(c=>[c.label,euro(c.cents/100),shareText(c,t),euro(t.lines.find(l=>l.id===c.id).shareCents/100)]),sum:['Ihre Nebenkosten','','',euro(t.totalCents/100)]},
   {head:['Ergebnis','Betrag'],rows:[['Ihre Nebenkosten',euro(t.totalCents/100)],['Ihre Vorauszahlungen',euro(t.prepaidCents/100)]],sum:[back?'Ihr Guthaben':'Ihre Nachzahlung',amount]}],
   closing:`${people?'Personentage sind die Zahl der Personen mal die Tage in der Wohnung.\n\n':''}${!t.saldoCents?'Ihre Vorauszahlungen decken die Kosten genau.':back?`Das Guthaben von ${amount} überweise ich Ihnen auf das Konto, von dem Ihre Miete kommt. Möchten Sie es auf ein anderes Konto, sagen Sie mir bitte Bescheid.`:`Bitte überweisen Sie die Nachzahlung von ${amount} bis zum ${showDate(dayPlus(30))} auf das bekannte Mietkonto.`}\n\nDie Rechnungen können Sie nach Absprache gern einsehen. Einwände können Sie innerhalb von zwölf Monaten nach Erhalt dieser Abrechnung mitteilen.`});
 return {...letter,period:chargeYear,contract:t.id};
}
const chargeDone=(y,contractId)=>data.docs.find(d=>d.letter?.period===y&&d.letter.contract===contractId);

function chargesUI(){
 const houses=data.objects.filter(o=>o.units.length),now=thisYear(),years=[now,now-1,now-2].map(String);
 if(!houses.length){C.innerHTML=`<div class="card"><h2>Noch keine Wohnung</h2><p>Lege zuerst ein Haus mit Wohnungen und Mietern an.</p>${btn('addobj','+ Haus hinzufügen',true)}</div>`;return}
 if(!houses.some(o=>o.id===chargeHouse))chargeHouse=houses[0].id;
 if(!years.includes(chargeYear))chargeYear=years.find((y,i)=>i&&data.entries.some(e=>e.object===chargeHouse&&e.date.startsWith(y)&&CHARGE_CATEGORIES.includes(e.category)))||years[0];
 const record=chargeRecord(),result=chargeResult(),open=openChargeEntries(),tenancies=chargeTenancies(),sum=record.costs.reduce((n,c)=>n+c.cents,0);
 const deadline=`${Number(chargeYear)+1}-12-31`,late=deadline<today(),vacant=result.landlord?.totalCents||0;
 C.innerHTML=`<div class="setup"><div class="filterbar"><span class="pick"><select id="chargeHouse" aria-label="Haus">${opts(houses.map(o=>({value:o.id,label:o.name})),chargeHouse)}</select></span><span class="pick"><select id="chargeYear" aria-label="Jahr">${opts(years,chargeYear)}</select></span><span class="list-count">${late?'Die Frist war der':'Muss beim Mieter sein bis'} ${showDate(deadline)}</span></div>
 ${late?'<div class="note caution">Die Frist ist vorbei. Eine Nachzahlung kannst du meist nicht mehr verlangen, ein Guthaben musst du trotzdem auszahlen.</div>':chargeYear===String(now)?`<div class="note">${chargeYear} läuft noch. Rechne erst ab, wenn alle Rechnungen für das Jahr da sind.</div>`:''}
 <div class="card">${heading('1. Kosten',(open.length?btn('chargeImport',`Aus Buchungen übernehmen (${open.length})`,!record.costs.length):'')+btn('chargeCost','+ Kosten'))}${record.costs.length?`<div class="tablewrap"><table><thead><tr><th>Kostenart</th><th>Verteilt nach</th><th class="num">Betrag</th><th><span class="visually-hidden">Aktionen</span></th></tr></thead><tbody>${record.costs.map(c=>`<tr><td>${esc(c.label)}</td><td>${heatCost(c.type)?'Abrechnung des Messdienstes':esc(chargeKey(c.key).label)}</td><td class="num">${euro(c.cents/100)}</td><td><div class="row-actions">${btn('chargeCost:'+c.id,'Bearbeiten')}${btn('chargeRemove:'+c.id,'Entfernen')}</div></td></tr>`).join('')}</tbody><tfoot><tr><th>Zusammen</th><th></th><th class="num">${euro(sum/100)}</th><th></th></tr></tfoot></table></div>`:`<p class="muted">${open.length?'In deinen Buchungen stehen Kosten, die du auf die Mieter verteilen kannst.':'Trag ein, was laut Mietvertrag die Mieter bezahlen, zum Beispiel Grundsteuer, Wasser oder Müll.'} Reparaturen und Verwaltung gehören nicht dazu.</p>`}</div>
 <div class="card">${heading('2. Wohnungen und Mieter',tenancies.length?btn('chargeTenants','Bearbeiten'):'')}${tenancies.length?`<div class="tablewrap"><table><thead><tr><th>Mieter</th><th>Wohnung</th><th>Zeit</th><th class="num">Fläche</th><th class="num">Personen</th><th class="num">Vorausgezahlt</th></tr></thead><tbody>${tenancies.map(c=>{const s=spanOf(c),flat=rentFlat(c),p=record.people[c['Vertrag-ID']],key=c['Vertrag-ID'];return `<tr><td>${esc(rentNames(c).join(' und '))}</td><td>${esc(flat.Bezeichnung)}</td><td>${s.from.endsWith('-01-01')&&s.to.endsWith('-12-31')?'Ganzes Jahr':showDate(s.from)+' bis '+showDate(s.to)}</td><td class="num">${amountOf(flat['Fläche m²'])?areaText(flat['Fläche m²'])+' m²':'–'}</td><td class="num">${filled(p?.count)?p.count+(p.from?` / ${p.then}`:''):'–'}</td><td class="num">${euro(prepaidOf(c,record)/100)}<small>${filled(record.prepaid[key])?'Selbst eingetragen':'Aus Buchungen'}</small></td></tr>`}).join('')}${chargeVacancies().map(v=>`<tr class="muted"><td>Leer</td><td>${esc(v.unit.Bezeichnung)}</td><td>${countOf(v.days,'Tag','Tage')}</td><td class="num">${amountOf(v.unit['Fläche m²'])?areaText(v.unit['Fläche m²'])+' m²':'–'}</td><td class="num">${record.vacant[v.unit['Wohnungs-ID']]||'–'}</td><td></td></tr>`).join('')}</tbody></table></div>`:`<p class="muted">${chargeYear} gab es in diesem Haus keinen Mietvertrag.</p>`}</div>
 <div class="card"><h2>3. Abrechnungen</h2>${result.gaps.length?`<ol>${result.gaps.map(g=>`<li class="hint"><div>${esc(g.text)}</div>${g.action?plainButton(g.action,g.label,'primary'):''}</li>`).join('')}</ol>`:result.errors.length?`<div class="note caution">${result.errors.map(esc).join('<br>')}</div>`:`<ol>${result.tenancies.map(t=>{const saved=chargeDone(chargeYear,t.id),back=t.saldoCents<0;return `<li class="hint"><div><strong>${esc(rentNames(rentContract(t.id)).join(' und '))}: ${euro(Math.abs(t.saldoCents)/100)} ${back?'Guthaben':'Nachzahlung'}</strong><p>${euro(t.totalCents/100)} Kosten, ${euro(t.prepaidCents/100)} vorausgezahlt${t.prepaidCents?'':'. Bitte prüfen, ob wirklich nichts bezahlt wurde'}</p>${saved?`<small>Gespeichert am ${showDate(saved.date)}</small>`:''}</div><div class="actions">${saved?btn('view:'+saved.id,'Gespeicherte öffnen'):''}${plainButton('chargeLetter:'+t.id,saved?'Neu erstellen':'Abrechnung ansehen',saved?'':'primary')}</div></li>`}).join('')}</ol>${vacant?`<p>Für leere Zeiten trägst du selbst ${euro(vacant/100)}.</p>`:''}<p class="muted" style="margin-bottom:0">Verteilen darfst du nur, was im Mietvertrag vereinbart ist, und so, wie es dort steht. Steht dort nichts zur Verteilung, gilt die Wohnfläche. <a href="https://www.gesetze-im-internet.de/betrkv/__2.html" target="_blank" rel="noopener">Welche Kosten zählen</a></p>`}</div></div>`;
 $('#chargeHouse').onchange=e=>{chargeHouse=e.target.value;render()};$('#chargeYear').onchange=e=>{chargeYear=e.target.value;render()};
}
function chargeImport(){
 const open=openChargeEntries();if(!open.length)return notice('Alle passenden Buchungen sind schon zugeordnet.');
 modal('Kosten aus Buchungen',`<p class="muted">Wähle je Zeile die Kostenart. Eine Rechnung, die auch ein anderes Jahr betrifft, kannst du danach im Betrag anpassen.</p><div class="fields">${open.map((g,i)=>`<div><label>${esc(g.title)}<small>${euro(g.cents/100)}, ${countOf(g.entries.length,'Buchung','Buchungen')}</small></label><select name="group${i}">${opts([{value:'',label:'Später entscheiden'},{value:'no',label:'Nicht auf Mieter verteilen'},...CHARGE_TYPES],g.type)}</select></div>`).join('')}</div>`,f=>{
  const record=chargeForWrite();
  open.forEach((g,i)=>{
   const value=f.get('group'+i);if(value==='no'){record.skipped.push(...g.entries);return}if(!value)return;
   const type=Number(value),same=record.costs.find(c=>c.type===type&&type!==17&&!c.shares);
   if(same){same.cents+=g.cents;same.entries=[...(same.entries||[]),...g.entries]}
   else record.costs.push({id:id(),type,label:type===17?g.title:chargeType(type).label,cents:g.cents,key:heatCost(type)?'direct':'area',entries:g.entries});
  });
 });
}
function chargeCost(key){
 const record=chargeRecord(),old=record.costs.find(c=>c.id===key),tenancies=chargeTenancies(),vacancies=chargeVacancies(),shares=old?.shares||{};
 modal(old?'Kosten bearbeiten':'Kosten hinzufügen',`<div class="fields"><div><label>Kostenart</label><select name="type" id="chargeTypePick">${opts(CHARGE_TYPES,old?.type||1)}</select></div><div id="chargeLabel"><label>Bezeichnung<small>So steht sie in der Abrechnung</small></label><input name="label" value="${esc(old?.type===17?old.label:'')}"></div>${moneyInput('cents',`Betrag für ${chargeYear} in €`,old?old.cents/100:'')}<div id="chargeKeyBox"><label>Verteilt nach</label><select name="key" id="chargeKeyPick">${opts(CHARGE_KEYS,old?.key||'area')}</select></div></div><div class="fields" id="chargeShares"></div>`,f=>{
  const type=Number(f.get('type')),shareKey=heatCost(type)?'direct':f.get('key'),cents=toCents(f.get('cents')),label=type===17?String(f.get('label')).trim():chargeType(type).label;
  if(!label)return letterError('Bitte sagen, welche Kosten das sind.');
  const cost={id:old?.id||id(),type,label,cents,key:shareKey,...(old?.entries?{entries:old.entries}:{})};
  if(['consumption','direct'].includes(shareKey)){
   const read=(name)=>{const v=f.get(name);return !filled(v)?null:shareKey==='direct'?toCents(v):Number(v)};
   cost.shares={tenancies:Object.fromEntries(tenancies.map((c,i)=>[c['Vertrag-ID'],read('t'+i)])),vacancies:Object.fromEntries(vacancies.map((v,i)=>[v.unit['Wohnungs-ID'],read('v'+i)]))};
   const all=[...Object.values(cost.shares.tenancies),...Object.values(cost.shares.vacancies)],sum=all.reduce((a,b)=>a+(b||0),0);
   if(!all.some(v=>v===null)&&shareKey==='direct'&&sum!==cents)return letterError(`Die Anteile ergeben ${euro(sum/100)}, eingetragen sind ${euro(cents/100)}.`);
   if(!all.some(v=>v===null)&&!sum)return letterError('Mindestens ein Anteil muss größer als null sein.');
  }
  const target=chargeForWrite();if(old)target.costs[target.costs.findIndex(c=>c.id===old.id)]=cost;else target.costs.push(cost);
 });
 const type=$('#chargeTypePick'),pick=$('#chargeKeyPick'),draw=()=>{
  const heat=heatCost(Number(type.value)),mode=heat?'direct':pick.value,money=mode==='direct',field=(name,label,value)=>`<div><label>${esc(label)}</label><input name="${name}" type="number" min="0" step="${money?'0.01':'any'}" value="${filled(value)?money&&old?.key==='direct'?value/100:money===(old?.key==='direct')?value:'':''}"></div>`;
  $('#chargeLabel').hidden=Number(type.value)!==17;$('#chargeKeyBox').hidden=heat;
  $('#chargeShares').innerHTML=['consumption','direct'].includes(mode)?`<p class="muted wide">${heat?'Übertrage die Beträge aus der Abrechnung deines Messdienstes, zum Beispiel ista oder Techem. Trägst du selbst einen Teil, etwa beim CO₂-Preis, rechne ihn vorher heraus.':money?'Wie viel zahlt wer? Zusammen muss es den Betrag oben ergeben.':'Verbrauch in diesem Jahr, zum Beispiel in m³. Ohne Verbrauch eine 0 eintragen.'}</p>${tenancies.map((c,i)=>field('t'+i,`${rentNames(c).join(' und ')}${money?' in €':''}`,shares.tenancies?.[c['Vertrag-ID']])).join('')}${vacancies.map((v,i)=>field('v'+i,`${v.unit.Bezeichnung}, leer${money?' in €':''}`,shares.vacancies?.[v.unit['Wohnungs-ID']])).join('')}`:'';
 };
 type.onchange=pick.onchange=draw;type.value=String(old?.type||1);pick.value=old?.key||'area';draw();
}
function chargeTenantsUI(){
 const record=chargeRecord(),tenancies=chargeTenancies(),vacancies=chargeVacancies(),units=chargeUnits(chargeHouse),persons=record.costs.some(c=>c.key==='persons'),{from,to}=chargePeriod(chargeYear);
 const number=(name,label,value,{step='0.01',hint=''}={})=>`<div><label>${esc(label)}${hint?`<small>${esc(hint)}</small>`:''}</label><input name="${name}" type="number" min="0" step="${step}" value="${esc(value??'')}"></div>`;
 modal(`Wohnungen und Mieter ${chargeYear}`,`<h3>Wohnfläche in m²</h3><div class="fields">${units.map((u,i)=>number('area'+i,u.Bezeichnung,u['Fläche m²'])).join('')}</div><h3>Bezahlte Vorauszahlungen in €</h3><p class="muted">Leer lassen, dann zählen deine Buchungen.</p><div class="fields">${tenancies.map((c,i)=>number('paid'+i,rentNames(c).join(' und '),filled(record.prepaid[c['Vertrag-ID']])?record.prepaid[c['Vertrag-ID']]/100:'',{hint:'Gebucht: '+euro(bookedPrepaid(c)/100)})).join('')}</div>
 ${persons?`<h3>Personen in der Wohnung</h3>${tenancies.map((c,i)=>{const p=record.people[c['Vertrag-ID']]||{};return `<div class="fields people">${number('count'+i,rentNames(c).join(' und '),p.count??c.Personen,{step:1})}<div><label>Geändert ab (optional)</label><input name="from${i}" type="date" min="${from}" max="${to}" value="${esc(p.from||'')}"></div>${number('then'+i,'Danach (optional)',p.then,{step:1})}</div>`}).join('')}${vacancies.length?`<h3>Leere Wohnungen</h3><p class="muted">Mit wie vielen Personen soll die leere Wohnung zählen? Üblich ist mindestens eine. Ihren Anteil trägst du selbst.</p><div class="fields">${vacancies.map((v,i)=>number('empty'+i,`${v.unit.Bezeichnung}, ${countOf(v.days,'Tag','Tage')} leer`,record.vacant[v.unit['Wohnungs-ID']],{step:1})).join('')}</div>`:''}`:''}`,f=>{
  const target=chargeForWrite(),whole=v=>filled(v)?Math.round(Number(v)):undefined;
  if(persons)for(const i of tenancies.keys()){const start=f.get('from'+i),then=f.get('then'+i);if(!!start!==filled(then))return letterError('Bei einer Änderung bitte Datum und neue Personenzahl angeben.');if(start&&(start<=spanOf(tenancies[i]).from||start>spanOf(tenancies[i]).to))return letterError('Das Datum der Änderung liegt außerhalb der Mietzeit in diesem Jahr.')}
  units.forEach((u,i)=>{u['Fläche m²']=amountOf(f.get('area'+i))||''});
  tenancies.forEach((c,i)=>{
   const key=c['Vertrag-ID'],paid=f.get('paid'+i);if(filled(paid))target.prepaid[key]=toCents(paid);else delete target.prepaid[key];
   if(persons&&filled(f.get('count'+i))){target.people[key]={count:whole(f.get('count'+i)),...(f.get('from'+i)?{from:f.get('from'+i),then:whole(f.get('then'+i))}:{})};c.Personen=target.people[key].then??target.people[key].count}else if(persons)delete target.people[key];
  });
  if(persons)vacancies.forEach((v,i)=>{target.vacant[v.unit['Wohnungs-ID']]=whole(f.get('empty'+i))||0});
 });
}
// Frist: zwölf Monate nach Ende des Jahres. Nur, wenn Mieter vorausgezahlt haben und noch etwas fehlt.
function openCharges(y=String(thisYear()-1)){
 return data.objects.map(o=>({house:o,open:chargeTenancies(y,o.id).filter(c=>bookedPrepaid(c,y)>0&&!chargeDone(y,c['Vertrag-ID']))})).filter(x=>x.open.length);
}
function chargeAction(key,value){
 const actions={
  chargesOpen:()=>{const [y,...house]=value.split(':');if(y){chargeYear=y;chargeHouse=house.join(':')}go('Nebenkosten')},
  chargeImport:()=>chargeImport(),chargeCost:()=>chargeCost(value),chargeTenants:()=>chargeTenantsUI(),
  chargeRemove:()=>{const record=chargeForWrite(),cost=record.costs.find(c=>c.id===value);if(!cost||!confirm(`${cost.label} aus dieser Abrechnung entfernen? Die Buchungen bleiben erhalten.`))return;record.costs=record.costs.filter(c=>c!==cost);save();render()},
  chargeLetter:()=>{const t=chargeResult().tenancies.find(x=>x.id===value);if(!t)return;const saved=chargeDone(chargeYear,value);if(saved&&!confirm('Die gespeicherte Abrechnung wird beim Speichern ersetzt. Weiter?'))return;openLetter({...chargeLetter(t),...(saved?{docId:saved.id}:{})})}
 };
 if(!actions[key])return false;
 actions[key]();return true;
}

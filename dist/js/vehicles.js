'use strict';
// Fahrzeuge im Betrieb: Kosten, Abschreibung und Vergleich von 1-%-Regel, Fahrtenbuch und Kilometerpauschale.

const vehicleRules=rentalRules.vehicles;
function vehicleSelect(value=''){return `<div><label>Fahrzeug (optional)</label><select name="vehicleId">${opts([{value:'',label:'Kein Fahrzeug'},...data.vehicles.map(v=>({value:v.id,label:v.name}))],value)}</select></div>`}
const VEHICLE_TYPES=['Pkw','Transporter','Werkstattwagen','Lkw','Anhänger','Motorrad'];
// Für Lkw, Anhänger und reine Werkstattwagen gilt die 1-%-Regel nicht.
const LIST_PRICE_TYPES=['Pkw','Transporter','Motorrad'];
const DRIVES=[{value:'fuel',label:'Benzin, Diesel, Hybrid'},{value:'electric',label:'Elektro'},{value:'plugin',label:'Hybrid mit Stecker'}];
const boughtIn=(list,day)=>list.find(x=>day<=x.bought_until);
const fastElectric=v=>v.drive==='electric'&&v.purchaseDate>=vehicleRules.electric_depreciation.from&&v.purchaseDate<=vehicleRules.electric_depreciation.until;

function editVehicle(key){
 const v=data.vehicles.find(x=>x.id===key)||{},some=(name,label,value,type='number',hint='')=>`<div><label>${label}${hint?`<small>${hint}</small>`:''}</label><input name="${name}" type="${type}" value="${esc(value??'')}" ${type==='number'?'min="0" step="any"':''}></div>`;
 modal(key?'Fahrzeug bearbeiten':'Fahrzeug anlegen',`<div class="fields">${input('name','Bezeichnung','text',v.name||'')}<div><label>Fahrzeugart</label><select name="type">${opts([...VEHICLE_TYPES,...(v.type&&!VEHICLE_TYPES.includes(v.type)?[v.type]:[])],v.type||'Pkw')}</select></div>
 <div><label>Antrieb</label><select name="drive">${opts(DRIVES,v.drive||'fuel')}</select></div>${input('purchaseDate','Kaufdatum','date',v.purchaseDate||year+'-01-01')}
 ${input('price','Kaufpreis in €','number',v.price??0)}${input('listPrice','Listenpreis neu, mit Umsatzsteuer in €','number',v.listPrice??0)}${input('life','Nutzungsdauer in Jahren','number',v.life??6)}${input('share','Betriebliche Nutzung in %, geschätzt','number',v.share??0)}
 ${owners().length>1?`<div><label>Vermieter</label><select name="ownerId">${opts([{value:'',label:'Nicht zugeordnet'},...owners().map(o=>({value:o.id,label:o.name}))],v.ownerId||'')}</select></div>`:''}</div>
 <details ${v.drive&&v.drive!=='fuel'?'open':''}><summary>Elektro und Hybrid</summary><div class="fields">
 <div><label>Abschreibung<small>Die schnelle gilt nur für Elektroautos, gekauft ab Juli 2025 bis Ende 2027</small></label><select name="fastAfa">${opts([{value:'',label:'Gleichmäßig über die Nutzungsdauer'},{value:'1',label:'Schnell, 75 % im ersten Jahr'}],v.fastAfa?'1':'')}</select></div>
 ${some('range','Elektrische Reichweite in km',v.range,'number','Nur bei Hybrid mit Stecker')}${some('co2','CO₂ in g je km',v.co2,'number','Nur bei Hybrid mit Stecker')}</div></details>
 <details ${filled(v.commuteKm)||filled(v.yearKm)?'open':''}><summary>Kilometer und Weg zum Betrieb</summary><div class="fields">
 ${some('yearKm','Kilometer im Jahr, geschätzt',v.yearKm,'number','Nur nötig ohne Fahrtenbuch')}${some('commuteKm','Weg von zu Hause zum Betrieb in km',v.commuteKm,'number','Einfache Strecke, leer beim Büro zu Hause')}${some('commuteDays','Tage im Jahr mit diesem Weg',v.commuteDays)}</div></details>
 <details ${v.saleDate?'open':''}><summary>Verkauf</summary><div class="fields">${some('saleDate','Verkauft am',v.saleDate,'date')}${some('salePrice','Verkaufspreis in €',v.salePrice)}</div></details>
 <p class="muted">Kauf und laufende Kosten trägst du als Buchungen ein. Bekommst du die Umsatzsteuer vom Finanzamt zurück, gehört der Kaufpreis ohne Umsatzsteuer hierher.</p>`,f=>{
  const number=name=>amountOf(f.get(name))??'',x={...v,id:key||id(),demo:!!v.demo};
  for(const name of ['name','type','drive','purchaseDate','saleDate'])x[name]=f.get(name)||'';
  if(owners().length>1)x.ownerId=f.get('ownerId')||'';
  if(x.saleDate&&x.saleDate<x.purchaseDate){notice('Das Verkaufsdatum liegt vor dem Kauf.');return false}
  Object.assign(x,{price:number('price')||0,listPrice:number('listPrice')||0,life:Math.max(1,number('life')||1),share:Math.min(100,number('share')||0),range:number('range'),co2:number('co2'),yearKm:number('yearKm'),commuteKm:number('commuteKm'),commuteDays:Math.min(366,number('commuteDays')||0)||'',salePrice:number('salePrice')});
  x.fastAfa=!!f.get('fastAfa')&&fastElectric(x);
  if(f.get('fastAfa')&&!x.fastAfa)notice('Die schnelle Abschreibung gilt hier nicht. Gerechnet wird gleichmäßig.');
  if(key)data.vehicles=data.vehicles.map(z=>z.id===key?x:z);else data.vehicles.push(x);
 });
}

const monthIndex=day=>Number(day.slice(0,4))*12+Number(day.slice(5,7))-1;
// Monate im Jahr, in denen das Fahrzeug da war. Kauf- und Verkaufsmonat zählen mit.
function ownedMonths(v,y,last=Infinity){
 const from=Math.max(Number(y)*12,monthIndex(v.purchaseDate)),to=Math.min(Number(y)*12+11,v.saleDate?monthIndex(v.saleDate):Infinity,last);return Math.max(0,to-from+1);
}
function vehicleDepreciation(v,y){
 if(v.fastAfa&&fastElectric(v)){const part=vehicleRules.electric_depreciation.percent[Number(y)-Number(v.purchaseDate.slice(0,4))]||0,months=v.saleDate?.startsWith(y)?Number(v.saleDate.slice(5,7)):12;return v.saleDate&&v.saleDate.slice(0,4)<y?0:v.price*part/100*months/12}
 return coreFormula('vehicle_afa',{price:v.price,life:v.life,months:ownedMonths(v,y,monthIndex(v.purchaseDate)+Math.round(v.life*12)-1)});
}
function vehicleBookValue(v,y){let value=v.price;for(let i=Number(v.purchaseDate.slice(0,4));i<=Number(y);i++)value-=vehicleDepreciation(v,String(i));return Math.max(0,value)}
// Für Elektroautos und manche Hybride zählt nur ein Teil des Listenpreises und der Abschreibung als privat.
function privatePriceShare(v){
 const day=v.purchaseDate,{electric:e,plug_in:p}=vehicleRules;
 if(v.drive==='electric'&&day>=e.from&&day<=e.until)return v.listPrice>0&&v.listPrice<=boughtIn(e.limits,day).price?e.small:e.large;
 if(v.drive==='plugin'&&day>=p.from&&day<=p.until&&(filled(v.co2)&&v.co2<=p.max_co2||filled(v.range)&&v.range>=boughtIn(p.ranges,day).km))return p.share;
 return 1;
}
function commuteAllowance(km,days,y){const r=vehicleRules.commute_rates.find(x=>Number(y)<=x.until),far=Math.max(0,Math.floor(km)-20);return days*((Math.floor(km)-far)*r.near+far*r.far)}

// Rechnet alle Wege für ein Jahr. ways: {key,title,amount,rows als Rechenweg,why wenn es nicht geht}
function vehicleModel(v,y){
 y=String(y);
 const entries=data.entries.filter(e=>e.vehicleId===v.id&&e.date.startsWith(y)&&e.kind==='Ausgabe'),running=sums(entries.filter(e=>e.category!=='Fahrzeuganschaffung')).cost,purchase=sums(entries.filter(e=>e.category==='Fahrzeuganschaffung')).cost;
 const months=ownedMonths(v,y),afa=vehicleDepreciation(v,y),base=coreFormula('vehicle_base',{running,afa}),part=privatePriceShare(v),book=logbookYear(v.id,y),commuteKm=Number(v.commuteKm)||0;
 const total=book.total||Number(v.yearKm)||0,days=commuteKm?book.total?book.commuteDays:Number(v.commuteDays)||0:0;
 const commuteShare=book.total?book.commute/book.total:total?Math.min(v.share/100,2*commuteKm*days/total):0,business=book.total?(book.business+book.commute)/book.total:v.share/100,work=business-commuteShare;
 // Den Weg zum Betrieb zieht jeder nur mit der Entfernungspauschale ab, egal wie der private Teil gerechnet wird.
 const allowance=commuteAllowance(commuteKm,days,y),cost=running+afa*part,ways=[],source=book.total?`laut Fahrtenbuch, ${kmText(book.business)} von ${kmText(book.total)}`:'geschätzt beim Fahrzeug';
 const extra=allowance?[['Weg zum Betrieb',`${countOf(days,'Tag','Tage')}, Entfernungspauschale für ${kmText(commuteKm)}`,'+ '+euro(allowance)]]:[],all=['Alle Kosten','Laufende Kosten und Abschreibung',euro(base)];
 const partText=part<1?`, davon ${part===.25?'ein Viertel':'die Hälfte'}, weil es ein ${v.drive==='electric'?'Elektroauto':'Hybrid mit Stecker'} ist`:'';
 const listed=Math.floor(v.listPrice*part/100+1e-9)*100,monthly=coreFormula('vehicle_one_percent',{list_price:listed,months}),commuteList=listed*vehicleRules.commute_share*commuteKm*months,flat=Math.min(monthly+commuteList,cost);
 const usable=LIST_PRICE_TYPES.includes(v.type)&&v.listPrice>0&&business>vehicleRules.one_percent_above;
 ways.push({key:'flat',title:'1-%-Regel',text:v.type==='Transporter'?'Gilt, wenn er sich für private Fahrten eignet, zum Beispiel mit Rückbank':'Kein Fahrtenbuch nötig',amount:usable&&months?base-flat+allowance:null,
  why:!LIST_PRICE_TYPES.includes(v.type)?'Gilt nur für Fahrzeuge, die sich auch für private Fahrten eignen.':business<=vehicleRules.one_percent_above?`Geht nur, wenn das Fahrzeug zu mehr als ${percent(vehicleRules.one_percent_above*100)} betrieblich fährt.`:'Trag beim Fahrzeug den Listenpreis ein.',
  rows:[all,['Private Fahrten',`1 % von ${roundEuro(listed)} Listenpreis${partText} × ${countOf(months,'Monat','Monate')}`,'− '+euro(Math.min(monthly,cost))],...(commuteList?[['Weg zum Betrieb',`0,03 % vom Listenpreis × ${kmText(commuteKm)} × ${countOf(months,'Monat','Monate')}`,'− '+euro(flat-Math.min(monthly,cost))]]:[]),...(monthly+commuteList>cost?[['Begrenzt','Der private Teil ist nie höher als die Kosten selbst','']]:[]),...extra]});
 const unknown=commuteKm>0&&!total;
 ways.push({key:'book',title:'Fahrtenbuch',text:book.total?`${percent(work*100)} betrieblich`:'Hier mit deiner Schätzung gerechnet',amount:business>=vehicleRules.must_be_private_below&&!unknown&&months?base-(1-work)*cost+allowance:null,
  why:unknown?'Trag beim Fahrzeug die Kilometer im Jahr ein oder führe ein Fahrtenbuch.':`Unter ${percent(vehicleRules.must_be_private_below*100)} betrieblicher Nutzung gehört das Fahrzeug nicht in den Betrieb.`,
  rows:[all,['Betrieblich gefahren',source,percent(work*100)],['Privater Teil',`${percent((1-work)*100)} von ${euro(cost)}${part<1?`. Die Abschreibung zählt hier nur zu ${percent(part*100)}`:''}`,'− '+euro((1-work)*cost)],...extra]});
 const km=work*total;
 ways.push({key:'distance',title:'Kilometerpauschale',text:'Fahrzeug bleibt privat',amount:business<=vehicleRules.one_percent_above&&total?km*rentalRules.trip_rate+allowance:null,
  why:business>vehicleRules.one_percent_above?`Geht nur bis ${percent(vehicleRules.one_percent_above*100)} betrieblicher Nutzung. Darüber gehört das Fahrzeug zum Betrieb.`:'Trag beim Fahrzeug die Kilometer im Jahr ein oder führe ein Fahrtenbuch.',
  rows:[['Betriebliche Kilometer',book.total?'Aus dem Fahrtenbuch':`${percent(work*100)} von ${kmText(total)}`,kmText(km)],['Pauschale',`${kmText(km)} × ${euro(rentalRules.trip_rate)}`,euro(km*rentalRules.trip_rate)],...extra]});
 for(const w of ways)if(w.amount!==null)w.amount=Math.max(0,w.amount);
 const open=ways.filter(w=>w.amount!==null).sort((a,b)=>b.amount-a.amount);
 return {afa,running,purchase,base,months,business,book,ways,best:open[0]||null,entries,bookValue:vehicleBookValue(v,y)};
}
const vehicleBest=(v,y)=>vehicleModel(v,y).best?.amount||0;

let vehicleOpen='';
function vehicleCard(v){
 const m=vehicleModel(v,year);if(!m.months)return '';
 const open=m.ways.filter(w=>w.amount!==null),lead=open.length>1?Math.max(...open.map(w=>w.amount))-[...open].sort((a,b)=>b.amount-a.amount)[1].amount:0,sold=v.saleDate?.startsWith(year);
 const gain=sold&&filled(v.salePrice)?Number(v.salePrice)-m.bookValue:null,late=m.book.total&&!m.book.complete;
 return `<div class="card"><div class="toolbar"><h2>${esc(v.name)} ${year}</h2><div class="actions">${btn('logbookOpen:'+v.id,'Fahrtenbuch')}${btn('editvehicle:'+v.id,'Bearbeiten')}</div></div>
 ${calcRows([['Laufende Kosten',countOf(m.entries.filter(e=>e.category!=='Fahrzeuganschaffung').length,'Buchung','Buchungen'),euro(m.running)],['Abschreibung',v.fastAfa?`${percent(vehicleRules.electric_depreciation.percent[year-v.purchaseDate.slice(0,4)]||0)} von ${roundEuro(v.price)}`:`${roundEuro(v.price)} verteilt auf ${countOf(v.life,'Jahr','Jahre')}`,euro(m.afa)],['Restwert '+(sold?'beim Verkauf':'am Jahresende'),'Was noch abzuschreiben ist',euro(m.bookValue)],...(gain===null?[]:[[gain<0?'Verlust aus dem Verkauf':'Gewinn aus dem Verkauf',`Verkauft für ${euro(v.salePrice)}, minus Restwert`,euro(Math.abs(gain))]])])}
 <h3>So viel kannst du abziehen</h3>${m.best&&lead>=1?`<p><b>${esc(m.best.title)}</b> bringt ${roundEuro(lead)} mehr als der nächste Weg.</p>`:''}
 ${m.ways.map(w=>{const key=v.id+'|'+w.key,shown=vehicleOpen===key;return w.amount===null?`<div class="tip off"><div><strong>${esc(w.title)}</strong><small>${esc(w.why)}</small></div><span></span><span></span></div>`:`<div class="tip"><div><strong>${esc(w.title)}</strong><small>${esc(w.text)}</small></div><b class="tip-sum">${euro(w.amount)}</b>${plainButton('vehicleCalc:'+key,shown?'Schließen':'Rechenweg')}</div>${shown?calcRows([...w.rows,['Das ziehst du ab','',euro(w.amount)]]):''}`}).join('')}
 ${late?`<p class="note">Das Fahrtenbuch reicht vom ${showDate(m.book.from)} bis ${showDate(m.book.to)}. Für das Finanzamt muss es das ganze Jahr abdecken.</p>`:''}</div>`;
}
function vehiclesUI(){
 pageActions(btn('addvehicle','+ Fahrzeug',true));const list=data.vehicles.filter(v=>v.purchaseDate);
 C.innerHTML=`<div class="setup">${list.map(vehicleCard).join('')}<div class="card">${listMarkup('vehicles','Fahrzeug suchen')}<p class="muted">Tanken, Werkstatt, Steuer und Versicherung trägst du als Buchung ein und wählst dort das Fahrzeug aus.</p></div>
 ${list.length?`<p class="muted">Der Vergleich gilt für Selbstständige und Gewerbe, ohne Umsatzsteuer. 1-%-Regel oder Fahrtenbuch gilt immer für ein ganzes Jahr, wechseln kannst du zum Jahresanfang oder mit einem neuen Fahrzeug. Bei bis zu 50 % betrieblicher Nutzung entscheidest du beim Kauf, ob das Fahrzeug zum Betrieb gehört. Grundlage: <a href="${esc(rentalRules.sources.vehicle_use)}" target="_blank" rel="noopener noreferrer">§ 6</a> und <a href="${esc(rentalRules.sources.vehicle_commute)}" target="_blank" rel="noopener noreferrer">§ 4 Einkommensteuergesetz</a>. Frag vor einer Entscheidung deine Steuerberatung.</p>`:''}</div>`;
 mountList('vehicles',{rows:data.vehicles,noun:'Fahrzeuge',empty:'Noch kein Fahrzeug eingetragen.',columns:[{key:'name',label:'Fahrzeug',value:v=>v.name},{key:'type',label:'Art',value:v=>v.type},dateColumn('purchaseDate','Gekauft am',v=>v.purchaseDate),{key:'saleDate',label:'Verkauft am',value:v=>v.saleDate||'',text:v=>v.saleDate?showDate(v.saleDate):'–'},moneyColumn('price','Kaufpreis',v=>v.price)],
  actions:v=>btn('editvehicle:'+v.id,'Bearbeiten')+btn('delvehicle:'+v.id,'Löschen'),sort:'name'});
}
function vehicleAction(key,value){
 if(key==='vehicleCalc'){vehicleOpen=vehicleOpen===value?'':value;render();return true}
 return false;
}

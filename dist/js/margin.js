'use strict';
// „Spielraum“: was in diesem Jahr noch möglich ist. Zeigt nur legale Wege und nennt die Bedingungen gleich mit.

// Kosten, die fast jedes Jahr anfallen. Reparaturen und Personal sind keine: Sie fehlen in einem Jahr oft zu Recht.
const YEARLY_COSTS=['Grundsteuer','Gebäudebetrieb','Heizung','Versicherung','Hausverwaltung'];
const USUAL_COSTS=['Grundsteuer','Versicherung'];
const realEntries=(house,y)=>data.entries.filter(e=>e.object===house.id&&!e.planned&&e.date.startsWith(y));
// Im letzten Jahr bis zum gleichen Tag gebucht, in diesem noch nicht.
function missingCosts(owner=currentOwner(),y=year){
 const before=String(Number(y)-1),until=today().startsWith(y)?before+today().slice(4):before+'-12-31';
 return ownerHouses(owner).flatMap(house=>YEARLY_COSTS.map(category=>({house,category,amount:sums(realEntries(house,before).filter(e=>e.kind==='Ausgabe'&&e.category===category&&e.date<=until)).cost})).filter(g=>g.amount>0&&!realEntries(house,y).some(e=>e.category===g.category)));
}
// Weder im letzten noch in diesem Jahr gebucht, obwohl fast jedes Haus sie hat.
const neverBooked=(owner,y=year)=>ownerHouses(owner).map(house=>({house,categories:USUAL_COSTS.filter(c=>![y,String(Number(y)-1)].some(x=>realEntries(house,x).some(e=>e.category===c)))})).filter(x=>x.categories.length);
// An diesen Tagen wurde für ein Haus eingekauft. Sind weniger Fahrten eingetragen, fehlen vielleicht welche.
function missingTrips(owner=currentOwner(),y=year){
 return ownerHouses(owner).map(house=>{
  const days=new Set(realEntries(house,y).filter(e=>e.kind==='Ausgabe'&&REPAIRS.includes(e.category)).map(e=>e.date)).size,km=amountOf(houseRow(house)['Entfernung km']),count=amountOf(houseYear(house,y).trips);
  if(!km||setupStore().none['trips:'+house.id])return null;const missing=days-(count||0);
  return missing>0?{house,days,count:count||0,missing,km,amount:coreFormula('km_cost',{km:missing*km*2,rate:rentalRules.trip_rate})}:null;
 }).filter(Boolean);
}
const relativeContracts=()=>masterRows('Mietverträge').filter(c=>c.Angehörige&&!contractEnded(c));
function relativeRent(c){
 const usual=amountOf(c['Übliche Miete EUR']),rent=(amountOf(c['Kaltmiete EUR'])||0)+(amountOf(c['Nebenkosten EUR'])||0);if(!usual)return null;
 return {usual,rent,share:rent/usual,needed:usual*rentalRules.relatives.full_from,missing:Math.max(0,Math.ceil(usual*rentalRules.relatives.full_from-rent))};
}
function relativeUI(key=''){
 const open=masterRows('Mietverträge').filter(c=>!contractEnded(c));if(!open.length)return notice('Dafür brauchst du zuerst einen Mietvertrag.');
 const old=open.find(c=>c['Vertrag-ID']===key);
 modal('Miete an Angehörige',`<div class="fields"><div><label>Wohnung</label>${old?`<p>${esc(unitLabel(old['Wohnungs-ID']))}</p>`:`<select name="contract">${opts(open.map(c=>({value:c['Vertrag-ID'],label:[unitLabel(c['Wohnungs-ID']),contractTenants(c).map(t=>tenantName(t['Mieter-ID'])).join(', ')].filter(Boolean).join(' · ')})))}</select>`}</div><div><label>Übliche Miete im Monat in €<small>Mit Nebenkosten, laut Mietspiegel oder vergleichbaren Wohnungen</small></label><input name="usual" type="number" min="1" step="1" required value="${esc(old?.['Übliche Miete EUR']??'')}"></div></div>`,f=>{
  const c=old||open.find(x=>x['Vertrag-ID']===f.get('contract'));if(!c)return false;c.Angehörige=true;c['Übliche Miete EUR']=amountOf(f.get('usual'));
 },old?plainButton('relativeDrop:'+key,'Kein Angehöriger','danger'):'');
}
const meter=(value,max,text)=>`<div class="meter" role="img" aria-label="${esc(text)}"><i style="width:${Math.min(100,max?value/max*100:0)}%"></i></div><small>${esc(text)}</small>`;
const marginRow=(title,text,value,button,extra='')=>`<li class="hint"><div><strong>${esc(title)}</strong><p>${esc(text)}</p>${extra}</div><div class="actions">${value?`<b>${esc(value)}</b>`:''}${button}</div></li>`;
const marginCard=(title,text,rows)=>`<div class="card"><h2>${title}</h2>${text?`<p class="muted">${text}</p>`:''}<ol>${rows.join('')}</ol></div>`;
// Die Grenze an einem runden Beispiel, damit sie auch ohne eigene Kaufdaten verständlich ist.
function repairIntro(){
 const limit=rentalRules.repair_limit,example=200000;
 return `In den ersten drei Jahren nach dem Kauf ziehst du Reparaturen sofort ab, solange sie zusammen höchstens ${percent(limit*100)} vom Wert des Gebäudes kosten. Beispiel: Das Gebäude ist ohne Grundstück ${roundEuro(example)} wert, dann sind es bis zu <strong>${roundEuro(example*limit)}</strong> ohne Umsatzsteuer. Liegst du darüber, zählen alle diese Reparaturen zum Kaufpreis, und du ziehst sie nur über viele Jahre ab. Nach drei Jahren gilt diese Grenze nicht mehr.`;
}
const tripRate=()=>rentalRules.trip_rate.toFixed(2).replace('.',',')+' €',tripAmount=(count,km)=>coreFormula('km_cost',{km:count*km*2,rate:rentalRules.trip_rate});
const houseTrips=house=>{const count=amountOf(houseYear(house).trips),km=amountOf(houseRow(house)['Entfernung km']);return count&&km?tripAmount(count,km):null};
function tripsCard(houses,owner){
 const mine=houses.filter(h=>!setupStore().none['trips:'+h.id]),done=mine.filter(h=>houseTrips(h)!==null),open=mine.filter(h=>houseTrips(h)===null),sum=done.reduce((n,h)=>n+houseTrips(h)*ownerShare(h,owner),0);
 if(!mine.length)return '';
 return marginCard('Fahrten zum Haus',`Fährst du mit deinem privaten Auto hin, zählen ${tripRate()} für jeden Kilometer, hin und zurück. Zum Beispiel für Reparaturen, Übergaben, Zähler ablesen, Treffen mit Handwerkern oder den Einkauf von Material.`,[
  ...(done.length?[marginRow(listNames(done.map(h=>h.name)),`Für ${year} eingetragen: ${countOf(done.reduce((n,h)=>n+amountOf(houseYear(h).trips),0),'Fahrt','Fahrten')}.`,roundEuro(sum),plainButton('tripCalc:'+done[0].id,'Ändern'))]:[]),
  ...(open.length?[marginRow(listNames(open.map(h=>h.name)),`Für ${year} ist noch keine Fahrt eingetragen. Entfernung und Zahl der Fahrten reichen.`,'',plainButton('tripCalc:'+open[0].id,'Ausrechnen','primary'))]:[])]);
}
function tripCalc(key){
 const houses=ownerHouses(currentOwner()),house=houses.find(h=>h.id===key)||houses[0];if(!house)return;
 const known=h=>({km:amountOf(houseRow(h)['Entfernung km'])??'',count:amountOf(houseYear(h).trips)??''}),pick=()=>houses[Number($('#calc_house')?.value??houses.indexOf(house))]||house;
 const {km,count}=known(house),fields=[['km','Einfache Entfernung in km',km,'Von deiner Wohnung zum Haus'],['count',`Fahrten im Jahr ${year}`,count,'Jede Hin- und Rückfahrt zählt einmal']];
 if(houses.length>1)fields.unshift(['house','Haus',houses.indexOf(house),'',houses.map((h,i)=>({value:i,label:h.name}))]);
 calcDialog('Fahrten zum Haus ausrechnen',fields,v=>{
  if(!v.km||!v.count)return 'Trag die Entfernung und die Zahl der Fahrten ein.';
  const way=v.km*2*v.count,part=ownerShare(pick(),currentOwner()),amount=tripAmount(v.count,v.km)*part,others=deductible(taxTips())-(houseTrips(pick())||0)*part,before=taxSaving(currentOwner(),others),after=taxSaving(currentOwner(),others+amount);
  return [['Gefahrene Kilometer',`${countOf(v.count,'Fahrt','Fahrten')} mit je ${(v.km*2).toLocaleString('de-DE')} km`,way.toLocaleString('de-DE')+' km'],['Das ziehst du ab',`${tripRate()} je Kilometer${shareNote(part)}`,roundEuro(amount)],...(after===null?[]:[['Das spart','Bei deinem Einkommen',aboutEuro(after-(before||0))]])];
 },`Schreib zu jeder Fahrt Datum, Anlass und Kilometer auf. Bist du fast täglich dort, zählt nur die einfache Strecke. Dauert ein Tag für das Haus mehr als acht Stunden, kommen ${roundEuro(rentalRules.meal_day)} für Verpflegung dazu. <a href="${esc(rentalRules.sources.trips)}" target="_blank" rel="noopener noreferrer">§ 9 Einkommensteuergesetz</a>`,v=>{
  const h=pick();houseYearForWrite(h).trips=v.count;houseRowForWrite(h)['Entfernung km']=v.km;
  const store=setupStore(),flag='trips:'+h.id;delete store.none[flag];delete store.later[flag];delete store.drafts[flag];
 },'Speichern');
 const select=$('#calc_house');if(select)select.onchange=()=>{const next=known(pick());$('#calc_km').value=next.km;$('#calc_count').value=next.count;$('#calcFields').oninput()};
}
function marginUI(){
 $('#yearBox').innerHTML=ownerPicker()+$('#yearBox').innerHTML;
 const owner=currentOwner(),houses=ownerHouses(owner),costs=missingCosts(owner),trips=missingTrips(owner),never=neverBooked(owner),all=deductible(taxTips(owner)),sum=[...costs,...trips].reduce((n,x)=>n+x.amount*ownerShare(x.house,owner),0);
 // Der Abzug käme zu den vorhandenen dazu, deshalb zählt nur der Unterschied.
 const base=taxSaving(owner,all)??0,extra=amount=>{const with_=taxSaving(owner,all+amount);return with_===null?null:with_-base},saves=amount=>{const s=extra(amount);return s?'spart '+aboutEuro(s):''},before=Number(year)-1;
 const missing=[
  ...costs.map(g=>marginRow(`${g.house.name}: ${g.category} fehlt`,`${before} waren es bis zu diesem Tag ${roundEuro(g.amount)}. Für ${year} ist nichts gebucht.`,saves(g.amount*ownerShare(g.house,owner)),btn('importDoc','Beleg hinzufügen',true))),
  ...trips.map(t=>marginRow(`${t.house.name}: ${countOf(t.missing,'Fahrt fehlt','Fahrten fehlen')} vielleicht`,`An ${countOf(t.days,'Tag','Tagen')} ist für dieses Haus Material oder eine Reparatur gebucht, eingetragen ${t.count===1?'ist 1 Fahrt':`sind ${t.count} Fahrten`}. Warst du dort, zählen je Fahrt ${(t.km*2).toLocaleString('de-DE')} km mit ${rentalRules.trip_rate.toFixed(2).replace('.',',')} €.`,saves(t.amount*ownerShare(t.house,owner)),plainButton('tripCalc:'+t.house.id,'Fahrten eintragen','primary'))),
  ...never.map(n=>marginRow(`${n.house.name}: ${n.categories.join(' und ')}`,`Fast jeder Vermieter hat diese Kosten. Hier ist ${year} noch nichts gebucht.`,'',btn('importDoc','Beleg hinzufügen',true)))];
 const done=[],repairs=houses.map(house=>{
  const w=repairWatch(house);
  if(w&&w.limit>0)return marginRow(house.name,w.over?'Die Grenze ist überschritten. Diese Kosten musst du wahrscheinlich über viele Jahre verteilen.':`Bis zum ${showDate(w.until)} kannst du noch ${roundEuro(w.left)} reparieren und sofort abziehen, ohne Umsatzsteuer gerechnet. Größere Arbeiten planst du besser für danach.`,w.over?'überschritten':'noch '+roundEuro(w.left),plainButton('repairCalc:'+house.id,'Rechenweg'),meter(w.spent,w.limit,`${roundEuro(w.spent)} von ${roundEuro(w.limit)} gebucht`));
  if(stepReady('buy',house)){done.push(house.name);return ''}
  return setupStore().none['buy:'+house.id]?'':marginRow(house.name,'Trag Kaufdatum und Kaufpreis ein. Dann steht hier dein Betrag in Euro und bis wann er gilt.','',plainButton('stepOpen:buy:'+house.id,'Kauf eintragen','primary'));
 }).filter(Boolean);
 const [from,to]=rentalRules.repair_spread_years;if(done.length)repairs.push(marginRow(listNames(done),`Hier ist die Frist vorbei. Reparaturen ziehst du sofort ab. Große Beträge kannst du bei privaten Wohnhäusern auch auf ${from} bis ${to} Jahre verteilen, wenn das mehr spart.`,'keine Grenze',btn('spreadOpen','Vergleichen')));
 const rel=rentalRules.relatives,mine=relativeContracts().filter(c=>houses.some(h=>h.id===masterRows('Wohnungen').find(u=>u['Wohnungs-ID']===c['Wohnungs-ID'])?.['Haus-ID']));
 const relatives=[...mine.map(c=>{const r=relativeRent(c);if(!r)return '';const text=r.share>=rel.full_from?`Üblich sind ${roundEuro(r.usual)} im Monat, du nimmst ${roundEuro(r.rent)}. Damit ziehst du alle Kosten der Wohnung ab.`:`Üblich sind ${roundEuro(r.usual)} im Monat, du nimmst ${roundEuro(r.rent)}. Ab ${roundEuro(Math.ceil(r.needed))} ziehst du alle Kosten der Wohnung sicher ab. ${r.share<rel.split_below?'Im Moment fällt ein Teil der Kosten weg.':`Darunter prüft das Finanzamt genauer, unter ${roundEuro(Math.ceil(r.usual*rel.split_below))} fällt ein Teil weg.`}`;return marginRow(unitLabel(c['Wohnungs-ID']),text,r.missing?`es fehlen ${roundEuro(r.missing)}`:'passt',plainButton('relativeEdit:'+c['Vertrag-ID'],'Ändern'),meter(r.rent,r.usual,`${percent(r.share*100)} der üblichen Miete, nötig sind ${percent(rel.full_from*100)}`))}),
  marginRow(mine.length?'Weitere Wohnung':'Wohnt jemand aus deiner Familie bei dir zur Miete?',`Eine günstige Miete ist erlaubt. Ab ${percent(rel.full_from*100)} der üblichen Miete mit Nebenkosten ziehst du trotzdem alle Kosten ab.`,'',btn('relativeNew','Wohnung auswählen'))];
 const limit=rules().limit,later=yearRules[Number(year)+1],staff=yearView().filter(e=>e.kind==='Ausgabe'&&e.category==='Personal').reduce((n,e)=>n+Number(e.amount)*entryShare(e,owner),0);
 const help=[marginRow('Minijob','Hilft dir jemand bei Garten, Treppenhaus oder Büro? Lohn und Abgaben kannst du abziehen. Bei Angehörigen muss es echte Arbeit sein, üblich bezahlt, mit schriftlichem Vertrag und Überweisung.',`bis ${roundEuro(limit)} im Monat`,btn('staffOpen','Durchrechnen'),`<small>${staff?`${year} sind ${roundEuro(staff)} für Personal gebucht.`:`${year} ist noch nichts für Personal gebucht.`}${later?` Ab ${Number(year)+1} sind es ${roundEuro(later.limit)} im Monat.`:''}</small>`)];
 const plan=rentalRules.planned_purchase,vehicles=data.vehicles.filter(v=>v.purchaseDate&&vehicleOwner(v)===owner),used=vehicles.reduce((n,v)=>n+vehicleModel(v,year).allocated,0);
 const trade=business()?[used>0?marginRow('Fahrzeuge im Betrieb','Abschreibung und laufende Kosten nach betrieblichem Anteil. Private Fahrten werden gegengerechnet, wie genau, klärt deine Steuerberatung.','bis '+roundEuro(used),btn('vehiclesOpen','Ansehen')):'',marginRow('Geplantes Auto oder Gerät',`Bis zur Hälfte des Preises kannst du schon vor dem Kauf abziehen. Bedingung: höchstens ${roundEuro(plan.profit_limit)} Gewinn, fast nur betriebliche Nutzung und Kauf innerhalb von ${plan.years} Jahren. Reine Vermietung reicht dafür nicht.`,`bis ${percent(plan.share*100)}`,btn('investOpen','Durchrechnen'))].filter(Boolean):[];
 const total=extra(sum);
 C.innerHTML=`<div class="setup">${missing.length?`<div class="card"><h2>Das kannst du ${year} vielleicht noch abziehen</h2>${sum?kpiRow([['Fehlende Kosten',aboutEuro(sum)],...(total?[['Das spart',aboutEuro(total)]]:[])]):''}<ol>${missing.join('')}</ol></div>`:`<div class="card"><h2>Das kannst du ${year} vielleicht noch abziehen</h2><p>${houses.length?'Verglichen mit dem letzten Jahr fehlt nichts.':'Sobald ein Haus angelegt ist, vergleicht die App hier mit dem letzten Jahr.'}</p></div>`}
 ${houses.length?tripsCard(houses,owner):''}${houses.length?checklistMarkup(owner):''}${repairs.length?marginCard('Reparaturen je Haus',repairIntro(),repairs):''}${houses.length?marginCard('Miete an Angehörige','',relatives):''}${marginCard('Hilfe durch Familie oder andere','',help)}${trade.length?marginCard('Fahrzeug und Anschaffungen','Nur bei Gewerbe.',trade):''}
 ${data.objects.length>1?`<div class="card line-card"><div><h2>Material für mehrere Häuser gekauft?</h2><p>Ein Beleg zählt immer für das Haus, in dem du das Material verbraucht hast. War es für mehrere, teilst du ihn auf. Einen Beleg umzubuchen, nur weil eine Grenze erreicht ist, ist nicht erlaubt.</p></div>${btn('splitChoice','Beleg aufteilen')}</div>`:''}
 <p class="muted">Geschätzt aus deinen Angaben. Grundlage: <a href="${esc(rentalRules.sources.repairs)}" target="_blank" rel="noopener noreferrer">§ 6</a>, <a href="${esc(rentalRules.sources.planned_purchase)}" target="_blank" rel="noopener noreferrer">§ 7g</a> und <a href="${esc(rentalRules.sources.relatives)}" target="_blank" rel="noopener noreferrer">§ 21 Einkommensteuergesetz</a>, <a href="${esc(rentalRules.sources.repair_spread)}" target="_blank" rel="noopener noreferrer">§ 82b der Durchführungsverordnung</a>.</p></div>`;
 bindOwnerPicker();
}
function marginAction(key,value){
 if(checklistAction(key,value))return true;
 const actions={
  tripCalc:()=>tripCalc(value),
  marginOpen:()=>go('Spielraum'),relativeNew:()=>relativeUI(),relativeEdit:()=>relativeUI(value),splitChoice:splitChoiceUI,split:()=>splitUI(value),
  relativeDrop:()=>{const c=masterRows('Mietverträge').find(x=>x['Vertrag-ID']===value);if(c){delete c.Angehörige;delete c['Übliche Miete EUR']}$('#modal').close();save();render()},
  staffOpen:staffUI,spreadOpen:spreadUI,investOpen:investUI,structureOpen:structureUI,personalOpen:()=>go('Persönliche Abzüge')
 };
 if(!actions[key])return false;
 actions[key]();return true;
}

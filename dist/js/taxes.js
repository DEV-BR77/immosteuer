'use strict';
// Startseite und „Steuern sparen“: Beträge nur aus eingetragenen Angaben, jeder mit seinem Rechenweg.

// Sätze und Grenzen stehen in server/tax_rules.json.
const rentalRules=globalThis.ImmoTaxRental;
// Laufende Kosten eines vermieteten Hauses. Tilgung, Kauf, Modernisierung und Kautionen gehören nicht dazu.
const RUNNING_COSTS=['Grundsteuer','Gebäudebetrieb','Heizung','Versicherung','Reparatur','Hausverwaltung','Personal','Beratung und Büro'];
const REPAIRS=['Reparatur','Modernisierung'];
// Möbel und Werkzeug bis zur Preisgrenze zählen sofort. Gebucht wird mit Umsatzsteuer, die Grenze gilt ohne. Teurere Sachen müssten verteilt werden und fehlen deshalb in der Summe.
const ASSET_COSTS='Arbeitsmittel und Ausstattung';
const smallAsset=e=>e.category===ASSET_COSTS&&Number(e.amount)<=rentalRules.small_asset_net*1.19;
// Diese Zahlungen sind keine laufenden Ausgaben oder Einnahmen.
const NOT_RUNNING=['Schuldzinsen','Tilgung','Gebäudekauf','Fahrzeuganschaffung','Kaution erhalten','Kaution zurückgezahlt'];

// Gebucht vor geplant: Planwerte zählen nur in einem Jahr ohne echte Buchung.
function yearView(y=year){const all=data.entries.filter(e=>e.date.startsWith(y)),real=all.filter(e=>!e.planned);return real.length?real:all}
const runningEntries=view=>view.filter(e=>!NOT_RUNNING.includes(e.category));
const stepReady=(key,house)=>ctxState(setupStep(key),{id:house.id,house})==='done';
const percent=n=>n.toLocaleString('de-DE',{maximumFractionDigits:1})+' %';
function buildingBase(house){const p=purchase(house);return (p.price+(p.side||0))*(1-Math.min(100,p.land)/100)}
// Lineare Abschreibung: im Kaufjahr ab dem Kaufmonat, insgesamt nie mehr als der Gebäudewert.
function depreciation(house,y=year){
 if(!stepReady('buy',house)||!stepReady('house',house))return null;
 const p=purchase(house),base=buildingBase(house),rate=rentalRules.depreciation.find(r=>p.built<=r.built_until).percent,annual=coreFormula('annual_afa',{basis:base,rate:rate/100});
 const first=Number(p.date.slice(0,4)),months=13-Number(p.date.slice(5,7)),years=Number(y)-first;
 if(years<0||Number(y)<p.built)return {base,rate,amount:0};
 const used=years?annual*(months/12+years-1):0;
 return {base,rate,months:years?12:months,amount:Math.max(0,Math.min(years?annual:annual*months/12,base-used))};
}
// In den ersten drei Jahren zählen Instandsetzung und Modernisierung ab einem Anteil des Gebäudewerts zu den Kaufkosten.
function repairWatch(house,y=year){
 if(!stepReady('buy',house))return null;
 const bought=purchase(house).date,until=(Number(bought.slice(0,4))+rentalRules.repair_years)+bought.slice(4),day=today().startsWith(y)?today():y+'-12-31';
 if(day<bought||day>=until)return null;
 const entries=data.entries.filter(e=>e.object===house.id&&!e.planned&&e.kind==='Ausgabe'&&REPAIRS.includes(e.category)&&e.date>=bought&&e.date<until),spent=sums(entries).cost,limit=buildingBase(house)*rentalRules.repair_limit;
 return {limit,spent,until,bought,entries,over:spent>limit,left:Math.max(0,limit-spent)};
}
const roundEuro=n=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:0}).format(Math.round(n))+' €';
const countOf=(n,one,many)=>n===1?'1 '+one:n+' '+many;

const tripLine=(house,y=year)=>{const count=amountOf(houseYear(house,y).trips),km=amountOf(houseRow(house)['Entfernung km']);return [house.name,`${countOf(count,'Fahrt','Fahrten')}, je ${km.toLocaleString('de-DE')} km hin und zurück, ${rentalRules.trip_rate.toFixed(2).replace('.',',')} € je Kilometer`,coreFormula('km_cost',{km:count*km*2,rate:rentalRules.trip_rate})]};

// Was ein Vermieter in einem Jahr abzieht. lines: Rechenweg als [Text, Zusatz, Betrag]; entries: die Buchungen dahinter.
function taxTips(owner=currentOwner(),y=year){
 const tips=[],houses=ownerHouses(owner),view=yearView(y).filter(e=>e.kind==='Ausgabe'&&entryShare(e,owner)>0);
 // Von einem gemeinsamen Haus zählt nur der eigene Anteil.
 const total=list=>list.reduce((n,e)=>n+Number(e.amount)*entryShare(e,owner),0),part=house=>ownerShare(house,owner);
 const add=(key,title,text,lines,more={})=>{const amount=lines.reduce((n,l)=>n+l[2],0);if(amount>0)tips.push({key,title,text,lines,amount,entries:[],...more})};
 const afa=houses.map(house=>({house,...depreciation(house,y)})).filter(p=>p.amount>0);
 add('afa','Gebäude abschreiben',`Ein Haus nutzt sich ab. Dafür ziehst du jedes Jahr einen festen Teil vom Gebäudewert ab. Das Grundstück zählt nicht mit.`,afa.map(p=>[p.house.name,`${percent(p.rate)} von ${roundEuro(p.base)}${p.months<12?`, im Kaufjahr für ${countOf(p.months,'Monat','Monate')}`:''}${shareNote(part(p.house))}`,p.amount*part(p.house)]),{action:'stepOpen:buy',label:'Kauf ändern'});
 // Die Jahressumme der Bank hat Vorrang vor einzelnen Buchungen, damit nichts doppelt zählt.
 const interest=houses.map(house=>{
  const stated=amountOf(houseYear(house,y).interest);if(stated)return [house.name,`Jahressumme ${y}, von dir eingetragen${shareNote(part(house))}`,stated*part(house)];
  const booked=view.filter(e=>e.object===house.id&&e.category==='Schuldzinsen');return [house.name,countOf(booked.length,'Buchung','Buchungen')+shareNote(part(house)),total(booked),booked];
 }).filter(l=>l[2]>0),general=view.filter(e=>!e.object&&e.category==='Schuldzinsen');
 if(general.length)interest.push(['Ohne Haus gebucht',countOf(general.length,'Buchung','Buchungen'),sums(general).cost,general]);
 const older=amountOf(facts(y).interest);if(!interest.length&&older&&soleOwner()!==null)interest.push(['Schuldzinsen',`Jahressumme ${y}, von dir eingetragen`,older]);
 add('interest','Zinsen für das Darlehen','Nur die Zinsen zählen, nicht die Tilgung.',interest,{entries:interest.flatMap(l=>l[3]||[]),action:'stepOpen:loan',label:'Zinsen ändern'});
 if(letsProperty()){
  // Über der Reparaturgrenze zählen Reparaturen nicht als laufende Kosten, sondern werden über viele Jahre verteilt.
  const over=houses.filter(h=>repairWatch(h,y)?.over),joint=houses.filter(h=>part(h)<1),costs=view.filter(e=>!e.vehicleId&&(RUNNING_COSTS.includes(e.category)||smallAsset(e))&&!(e.category==='Reparatur'&&over.some(h=>h.id===e.object)));
  const large=view.filter(e=>!e.vehicleId&&e.category===ASSET_COSTS&&!smallAsset(e)),notes=[joint.length?`Von ${listNames(joint.map(h=>h.name))} zählt nur dein Anteil.`:'',over.length?`Reparaturen für ${over.map(h=>h.name).join(' und ')} sind nicht dabei: Dort ist die Grenze der ersten drei Jahre überschritten.`:'',large.length?`Nicht dabei: ${listNames(large.map(e=>e.label))}. Anschaffungen über ${roundEuro(rentalRules.small_asset_net)} ohne Umsatzsteuer verteilst du auf mehrere Jahre.`:''].filter(Boolean);
  const groups=[...RUNNING_COSTS,ASSET_COSTS].map(category=>[category,costs.filter(e=>e.category===category)]).filter(([,list])=>list.length).map(([category,list])=>[category,list.length===1?`${list[0].label}, ${showDate(list[0].date)}`:list.length+' Buchungen',total(list)]).sort((a,b)=>b[2]-a[2]);
  add('costs','Laufende Kosten',`Alles, was du ${y} für ${houses.length===1?'dein Haus':'deine Häuser'} bezahlt und gebucht hast.`,groups,{entries:costs,note:notes.join(' ')});
 }
 const trips=houses.filter(house=>stepReady('trips',house)).map(house=>{const [title,sub,amount]=tripLine(house,y);return [title,sub+shareNote(part(house)),amount*part(house)]}).filter(l=>l[2]>0);
 add('trips','Fahrten zum Haus','Mit dem privaten Auto, zum Beispiel zur Wohnungsübergabe. Notiere Datum und Anlass. Bist du fast täglich dort, gilt weniger.',trips,{action:'stepOpen:trips',label:'Fahrten ändern'});
 return tips.sort((a,b)=>b.amount-a.amount);
}
const deductible=tips=>tips.reduce((n,t)=>n+t.amount,0);
const TAX_STEPS=['house','buy','loan','trips','income'];
// Offene Angaben eines Vermieters, die an einem Betrag etwas ändern.
const taxGaps=(owner=currentOwner())=>setupSteps().filter(s=>TAX_STEPS.includes(s.id)).filter(s=>{const contexts=contextsOf(s).filter(c=>c.house?ownerShare(c.house,owner)>0:c.id==='neu'||c.id===owner);return contexts.some(c=>!settled(ctxState(s,c)))||!contexts.length&&s.id==='buy'});
const onlyEmployed=()=>!!data.audience?.employed&&!letsProperty()&&!business();
const EMPLOYED_NOTE='<div class="card"><h2>Angestellt <span class="beta">Beta</span></h2><p>Belege sammeln geht schon. Fragen und Empfehlungen für Angestellte kommen mit Version 2. Nutze diesen Bereich zum Ausprobieren, nicht für deine Steuererklärung.</p></div>';

let calcOpen='';
const calcMarkup=t=>`<div class="calc">${t.lines.map(([text,sub,amount])=>`<div><span>${esc(text)}<small>${esc(sub)}</small></span><b>${euro(amount)}</b></div>`).join('')}${t.note?`<p>${esc(t.note)}</p>`:''}<div class="actions">${t.entries.length?plainButton('tipEntries:'+t.key,t.entries.length===1?'Diese Buchung ansehen':'Diese Buchungen ansehen','linklike'):''}${t.action?plainButton(t.action,t.label,'linklike'):''}</div></div>`;
function tipRow(t,share,open){
 return `<div class="tip"><div><strong>${esc(t.title)}</strong><small>${esc(t.text)}</small></div><b class="tip-sum">${roundEuro(t.amount)}${share?`<small>spart ${aboutEuro(t.amount*share)}</small>`:''}</b>${plainButton('calc:'+t.key,open?'Schließen':'Rechenweg')}</div>${open?calcMarkup(t):''}`;
}
const kpiRow=list=>`<div class="kpi-row">${list.map(([label,value])=>`<div><small>${label}</small><b>${value}</b></div>`).join('')}</div>`;
function taxUI(){
 $('#yearBox').innerHTML=ownerPicker()+$('#yearBox').innerHTML;
 if(onlyEmployed()){C.innerHTML=`<div class="setup">${EMPLOYED_NOTE}</div>`;return bindOwnerPicker()}
 const owner=currentOwner(),tips=taxTips(owner),sum=deductible(tips),saved=taxSaving(owner,sum),share=saved===null?0:saved/sum,gaps=taxGaps(owner),open=t=>tips.length===1||calcOpen===t.key;
 const company=ownerProfile(owner).startsWith('GmbH'),loose=owners().length>1?data.objects.filter(o=>!houseOwner(o)):[];
 const about=saved===null?'Was du abziehst, wird nicht besteuert.':saved?`Was du abziehst, wird nicht besteuert. Bei deinem Einkommen sparst du damit rund ${Math.round(share*100)} Cent je Euro.`:'Bei dem eingetragenen Einkommen fällt keine Einkommensteuer an. Deshalb spart der Abzug im Moment nichts.';
 C.innerHTML=`<div class="setup"><div class="card"><h2>Steuerjahr ${year}</h2>${sum?kpiRow([['Du ziehst ab',roundEuro(sum)],...(saved===null?[]:[['Dadurch sparst du',saved?aboutEuro(saved):'0 €']])])+`<p class="muted">${about}</p>`:'<p>Noch gibt es nichts abzuziehen. Trag deine Angaben ein oder buche die erste Ausgabe.</p>'}</div>
 ${tips.length?`<div class="card"><h2>Daraus setzt sich das zusammen</h2>${tips.map(t=>tipRow(t,share,open(t))).join('')}</div>`:''}
 ${loose.length?`<div class="card line-card"><div><h2>Häuser ohne Vermieter</h2><p>${loose.map(o=>esc(o.name)).join(', ')}: Ordne sie einem Vermieter zu, sonst fehlen sie hier.</p></div>${btn('profileOpen','Zuordnen',true)}</div>`:''}
 ${gaps.length?`<div class="card line-card"><div><h2>${tips.length?'Da geht vielleicht noch mehr':'So geht es los'}</h2><p>Es fehlt noch: ${esc(gaps.map(s=>s.title).join(', '))}.</p></div>${btn('setupAll','Angaben ergänzen',true)}</div>`:''}
 <p class="muted">${company?'Für eine Gesellschaft rechnet die App keine Ersparnis aus. ':''}Geschätzt aus deinen Angaben, ohne Kirchensteuer und Solidaritätszuschlag. Das ersetzt keine Steuerberatung.</p></div>`;
 bindOwnerPicker();
}
function taxAction(key,value){
 if(key==='calc'){calcOpen=calcOpen===value?'':value;render();return true}
 if(key!=='tipEntries')return false;
 const tip=taxTips().find(t=>t.key===value);if(tip)openList('bookings','Buchungen',{only:{label:`${tip.title} ${year}`,ids:tip.entries.map(e=>e.id)}});
 return true;
}

const numbersMarkup=list=>`<div class="card">${kpiRow(list.map(([label,value])=>[esc(label),roundEuro(value)]))}</div>`;
function cashNumbers(view){const {inc,cost}=sums(runningEntries(view)),p=view.length>0&&view.every(e=>e.planned)?'Geplante ':'';return numbersMarkup([[`${p}Einnahmen ${year}`,inc],[p?`Geplante Ausgaben ${year}`:`Laufende Ausgaben ${year}`,cost],['Überschuss vor Zinsen',inc-cost]])}
// Eine schmale Zeile mit dem nächsten Schritt. Sie verschwindet, wenn alles eingetragen ist.
function nextMarkup(){
 if(!setupVisible())return '';
 const steps=setupSteps(),open=steps.filter(s=>!stepSettled(s)&&stepState(s)!=='blocked').sort((a,b)=>Number(stepState(a)==='later')-Number(stepState(b)==='later'))[0],done=steps.filter(stepSettled).length;if(!open)return '';
 return `<div class="card next-line"><progress max="${steps.length}" value="${done}" aria-label="Fortschritt der Einrichtung"></progress><div><strong>Als Nächstes: ${esc(open.title)}</strong> <span class="muted">${done} von ${steps.length} Schritten fertig</span></div>${plainButton('setupAll','Alle Schritte','linklike')}${open.action?btn(open.action,open.skip?open.label:'Weiter',true):plainButton('stepOpen:'+open.id,'Weiter','primary')}</div>`;
}
function homeTaxMarkup(){
 if(onlyEmployed())return EMPLOYED_NOTE;
 const list=(owners().length?owners().map(o=>o.id):['']).map(key=>{const sum=deductible(taxTips(key));return {sum,saved:taxSaving(key,sum)}}),sum=list.reduce((n,x)=>n+x.sum,0),known=list.filter(x=>x.sum).every(x=>x.saved!==null),saved=list.reduce((n,x)=>n+(x.saved||0),0);
 const text=!sum?'Sobald eine Ausgabe gebucht oder der Kauf deines Hauses eingetragen ist, steht hier, was du von der Steuer abziehst.':known?`Mit deinen Abzügen zahlst du ${year} <b>${aboutEuro(saved)}</b> weniger Steuern.`:`Bisher kannst du ${year} <b>${roundEuro(sum)}</b> von der Steuer abziehen.`;
 return `<div class="card line-card"><div><h2>Steuern sparen</h2><p>${text}</p></div>${btn('tax',sum?'So kommt das zustande':'Ansehen')}</div>`;
}
const MONTHS=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
function monthChart(view){
 const months=MONTHS.map((_,i)=>sums(runningEntries(view).filter(e=>Number(e.date.slice(5,7))===i+1))),max=Math.max(1,...months.flatMap(m=>[m.inc,m.cost]));
 return `<div class="toolbar"><h2>Einnahmen und Ausgaben je Monat</h2><div class="legend"><span><i></i>Einnahmen</span><span><i class="cost"></i>Ausgaben</span></div></div><div class="chart">${months.map((m,i)=>`<div class="month" title="${MONTHS[i]}: ${euro(m.inc)} Einnahmen, ${euro(m.cost)} Ausgaben"><div class="barpair"><div class="bar" style="height:${m.inc/max*100}%"></div><div class="bar cost" style="height:${m.cost/max*100}%"></div></div>${MONTHS[i]}</div>`).join('')}</div>`;
}
// Zu Jahresbeginn soll niemand die Zahlen des alten Jahres suchen.
const otherYearMarkup=()=>{const now=today().slice(0,4);return year<now?`<p class="muted">Für ${now} ist noch nichts eingetragen. Deshalb siehst du hier ${year}.</p>`:''};
function homeUI(){
 const view=yearView();
 C.innerHTML=`<div class="setup">${demoLeftoverMarkup()}${nextMarkup()}${otherYearMarkup()}${cashNumbers(view)}<div class="two-cards"><div class="card">${monthChart(view)}</div>${homeHintsMarkup()}</div>${homeTaxMarkup()}</div>`;
}

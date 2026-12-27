'use strict';
// Startseite und Steuerseite: wenige Empfehlungen in klarer Sprache, gerechnet nur aus eingetragenen Angaben.

// Sätze und Grenzen stehen in server/tax_rules.json.
const rentalRules=globalThis.ImmoTaxRental;
// Laufende Kosten eines vermieteten Hauses. Tilgung, Kauf, Modernisierung und Kautionen gehören nicht dazu.
const RUNNING_COSTS=['Grundsteuer','Gebäudebetrieb','Heizung','Versicherung','Reparatur','Hausverwaltung','Personal','Beratung und Büro'];
const REPAIRS=['Reparatur','Modernisierung'];

// Gebucht vor geplant: Planwerte zählen nur in einem Jahr ohne echte Buchung.
function yearView(y=year){const all=data.entries.filter(e=>e.date.startsWith(y)&&(!filter||e.object===filter)),real=all.filter(e=>!e.planned);return real.length?real:all}
const stepReady=(key,house)=>ctxState(setupStep(key),{id:house.id,house})==='done';
function buildingBase(house){const p=purchase(house);return (p.price+(p.side||0))*(1-Math.min(100,p.land)/100)}
// Lineare Abschreibung: im Kaufjahr ab dem Kaufmonat, insgesamt nie mehr als der Gebäudewert.
function depreciation(house,y=year){
 if(!stepReady('buy',house)||!stepReady('house',house))return null;
 const p=purchase(house),base=buildingBase(house),rate=rentalRules.depreciation.find(r=>p.built<=r.built_until).percent,annual=coreFormula('annual_afa',{basis:base,rate:rate/100});
 const first=Number(p.date.slice(0,4)),months=13-Number(p.date.slice(5,7)),years=Number(y)-first;
 if(years<0||Number(y)<p.built)return {base,rate,amount:0};
 const used=years?annual*(months/12+years-1):0;
 return {base,rate,amount:Math.max(0,Math.min(years?annual:annual*months/12,base-used))};
}
// In den ersten drei Jahren zählen Instandsetzung und Modernisierung ab einem Anteil des Gebäudewerts zu den Kaufkosten.
function repairWatch(house,y=year){
 if(!stepReady('buy',house))return null;
 const bought=purchase(house).date,until=(Number(bought.slice(0,4))+rentalRules.repair_years)+bought.slice(4),day=today().startsWith(y)?today():y+'-12-31';
 if(day<bought||day>=until)return null;
 const spent=data.entries.filter(e=>e.object===house.id&&!e.planned&&e.kind==='Ausgabe'&&REPAIRS.includes(e.category)&&e.date>=bought&&e.date<until).reduce((n,e)=>n+Number(e.amount),0),limit=buildingBase(house)*rentalRules.repair_limit;
 return {limit,spent,until,over:spent>limit};
}
const roundEuro=n=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:0}).format(Math.round(n))+' €';
const ownTaxRate=(y=year)=>filled(facts(y).taxRate)?Math.min(100,amountOf(facts(y).taxRate)||0):0;

function taxTips(y=year){
 const tips=[],houses=data.objects.filter(o=>!filter||o.id===filter),total=parts=>parts.reduce((n,p)=>n+p.amount,0);
 const add=tip=>{if(tip.amount===null||tip.amount>0)tips.push(tip)};
 const afa=houses.map(house=>({house,...depreciation(house,y)})).filter(p=>p.amount>0);
 if(afa.length)add({key:'afa',title:'Gebäude abschreiben',amount:total(afa),parts:afa,text:afa.length===1?`${afa[0].rate.toLocaleString('de-DE')} % vom Gebäudewert (${roundEuro(afa[0].base)}), jedes Jahr. Das Grundstück zählt nicht mit.`:'Je nach Baujahr 2 bis 3 % vom Gebäudewert, jedes Jahr. Die Grundstücke zählen nicht mit.',action:'stepOpen:buy',label:'Kauf ändern'});
 const watched=houses.map(house=>({house,...repairWatch(house,y)})).filter(w=>w.limit>0);
 for(const w of watched)add({key:'repair',title:'Vorsicht bei großen Reparaturen: '+w.house.name,amount:null,urgent:w.over,text:w.over?`Seit dem Kauf sind ${roundEuro(w.spent)} für Reparatur und Modernisierung gebucht, die Grenze liegt bei ${roundEuro(w.limit)} ohne Umsatzsteuer. Die Kosten musst du wahrscheinlich über viele Jahre verteilen. Sie sind hier nicht eingerechnet.`:`Bleib bis ${showDate(w.until)} unter ${roundEuro(w.limit)} ohne Umsatzsteuer, sonst musst du die Kosten über viele Jahre verteilen. Gebucht sind bisher ${roundEuro(w.spent)}.`,action:'houseOpen:'+w.house.id,label:'Haus ansehen'});
 const interest=houses.map(house=>({house,amount:houseInterest(house,y)||0})).filter(p=>p.amount>0),general=filter?0:bookedInterest('',y),known=total(interest)+general||(filter?0:amountOf(facts(y).interest)||0);
 add({key:'interest',title:'Zinsen abziehen',amount:known,parts:interest,text:'Die gezahlten Zinsen mindern deine Mieteinkünfte. Lege die Bescheinigung der Bank zu den Dokumenten.',action:'stepOpen:loan',label:'Zinsen ändern'});
 if(letsProperty()){
  const over=new Set(watched.filter(w=>w.over).map(w=>w.house.id)),costs=yearView(y).filter(e=>e.kind==='Ausgabe'&&!e.vehicleId&&RUNNING_COSTS.includes(e.category)&&!(e.category==='Reparatur'&&over.has(e.object)));
  add({key:'costs',title:'Laufende Kosten abziehen',amount:sums(costs).cost,text:'Aus deinen Buchungen: Grundsteuer, Versicherung, Reparaturen, Betriebskosten und Ähnliches.',action:'bookingsOpen',label:'Buchungen ansehen'});
 }
 const trips=houses.filter(house=>stepReady('trips',house)).map(house=>{const count=amountOf(houseYear(house,y).trips),km=amountOf(houseRow(house)['Entfernung km']);return {house,count,amount:coreFormula('km_cost',{km:count*km*2,rate:rentalRules.trip_rate})}}).filter(p=>p.amount>0);
 add({key:'trips',title:'Fahrten zum Haus abziehen',amount:total(trips),parts:trips,text:`${trips.reduce((n,p)=>n+p.count,0)} Fahrten mit dem privaten Auto, hin und zurück, ${rentalRules.trip_rate.toFixed(2).replace('.',',')} € je Kilometer. Notiere Datum und Anlass jeder Fahrt. Bist du fast täglich dort, gilt weniger.`,action:'stepOpen:trips',label:'Fahrten ändern'});
 if(!filter&&business()){
  add({key:'vehicle',title:'Fahrzeug im Betrieb',maybe:true,amount:data.vehicles.reduce((n,v)=>n+(v.purchaseDate?vehicleModel(v,y).allocated:0),0),text:'Abschreibung und laufende Kosten nach betrieblichem Anteil. Private Fahrten werden gegengerechnet, wie genau, klärt deine Steuerberatung.',action:'vehiclesOpen',label:'Fahrzeuge ansehen'});
  const invest=amountOf(facts(y).investment);
  if(invest)add({key:'invest',title:'Geplante Anschaffung vorziehen',maybe:true,amount:coreFormula('investment_half',{amount:invest}),text:'Bis zur Hälfte lässt sich eventuell schon vor dem Kauf abziehen. Reine Vermietung reicht dafür nicht. Frag vorher deine Steuerberatung.',action:'stepOpen:invest',label:'Betrag ändern'});
 }
 // Eine überschrittene Grenze steht oben, ein vorsorglicher Hinweis hinter den Beträgen.
 const rank=t=>t.amount??(t.urgent?Infinity:-1);
 return tips.sort((a,b)=>Number(!!a.maybe)-Number(!!b.maybe)||rank(b)-rank(a));
}
const deductible=tips=>tips.filter(t=>t.amount&&!t.maybe).reduce((n,t)=>n+t.amount,0);
function tipRow(t){
 const rate=ownTaxRate(),sum=t.amount===null?'':`${t.maybe?'bis ':''}${roundEuro(t.amount)}<small>${rate?'etwa '+roundEuro(coreFormula('tax_effect',{amount:t.amount,rate:rate/100}))+' weniger Steuern':t.maybe?'möglich, bitte prüfen':'weniger zu versteuern'}</small>`;
 const parts=t.parts?.length>1?`<details><summary>Je Haus</summary><ul>${t.parts.map(p=>`<li>${esc(p.house.name)}: ${roundEuro(p.amount)}</li>`).join('')}</ul></details>`:'';
 return `<div class="tip"><div><strong>${esc(t.title)}</strong><small>${esc(t.text)}</small>${parts}</div><b class="tip-sum">${sum}</b>${plainButton(t.action,t.label)}</div>`;
}
const TAX_STEPS=['house','buy','loan','trips','invest'];
const onlyEmployed=()=>!!data.audience?.employed&&!letsProperty()&&!business();
const EMPLOYED_NOTE='<div class="card"><h2>Angestellt <span class="beta">Beta</span></h2><p>Belege sammeln geht schon. Fragen und Empfehlungen für Angestellte kommen mit Version 2. Nutze diesen Bereich zum Ausprobieren, nicht für deine Steuererklärung.</p></div>';
function taxUI(){
 const tips=taxTips(),sum=deductible(tips),gaps=setupSteps().filter(s=>TAX_STEPS.includes(s.id)&&!stepSettled(s)&&stepState(s)!=='blocked'),rate=ownTaxRate();
 const rates=[20,25,30,35,42,45],choices=[{value:'',label:'Weiß ich nicht'},...[...new Set([...rates,...(rate?[rate]:[])])].sort((a,b)=>a-b).map(p=>({value:p,label:'etwa '+p.toLocaleString('de-DE')+' %'}))];
 const head=onlyEmployed()?EMPLOYED_NOTE:`<h2 class="tax-head">${sum?`${roundEuro(sum)} kannst du ${year}${year>today().slice(0,4)?' voraussichtlich':''} abziehen`:'Noch keine Empfehlung'}</h2><p class="lead">${sum?'Geschätzt aus deinen Angaben. Die Prüfung durch eine Steuerberatung ersetzt das nicht.':'Trag die fehlenden Angaben ein, dann rechnet die App.'}</p>`;
 C.innerHTML=`<div class="setup">${head}${data.objects.length>1?`<div class="actions">${objfilter()}</div>`:''}${tips.length?`<div class="card">${tips.map(tipRow).join('')}</div>`:''}
 ${gaps.length?`<div class="card"><h2>Dafür fehlt noch etwas</h2><ol>${gaps.map(s=>stepRow(s)).join('')}</ol></div>`:''}
 ${tips.length?`<label class="step-choice">Was spart das an Steuern?<small>Dein persönlicher Steuersatz auf den letzten verdienten Euro. Die Ersparnis ist eine grobe Schätzung.</small><select id="taxRate">${opts(choices,rate||'')}</select></label>`:''}
 <details class="advanced"><summary>Für Fortgeschrittene${unreadAnalysis()?` (${unreadAnalysis()} neue Hinweise)`:''}</summary><div class="advanced-links"><p>${btn('scenario','Szenarien vergleichen')}<small>Verschiedene Annahmen nebeneinander durchrechnen</small></p><p>${btn('analysisOpen','Ausführliche Steueranalyse')}<small>Alle Prüfpunkte, Steuerbescheid abgleichen</small></p></div></details></div>`;
 const select=$('#taxRate');if(select)select.onchange=()=>{data.analysisFacts[year]={...facts(),taxRate:select.value};save('Steuersatz geändert');render()};
}

const numbersMarkup=list=>`<div class="numbers">${list.map(([label,value])=>`<div><small>${esc(label)}</small><b>${euro(value)}</b></div>`).join('')}</div>`;
// „Als Nächstes“: offene Schritte der Einrichtung, danach laufende Aufgaben. Drei sind sichtbar, der Rest ist aufklappbar.
function nextMarkup(){
 const steps=setupVisible()?setupSteps().filter(s=>!stepSettled(s)&&stepState(s)!=='blocked').sort((a,b)=>Number(stepState(a)==='later')-Number(stepState(b)==='later')).map(s=>stepRow(s)):[];
 const tasks=nextTasks().map(t=>`<li class="step"><span class="step-mark" aria-hidden="true"></span><div><strong>${esc(t.text)}</strong></div>${btn(t.action,t.label)}</li>`),rows=[...steps,...tasks];
 return `<div class="card" id="nextTasks"><h2>Als Nächstes</h2>${rows.length?`<ol>${rows.slice(0,3).join('')}</ol>`:'<p class="muted">Im Moment ist nichts offen.</p>'}${rows.length>3?`<details><summary>${rows.length-3} weitere</summary><ol>${rows.slice(3).join('')}</ol></details>`:''}</div>`;
}
function homeTipsMarkup(){
 if(onlyEmployed())return EMPLOYED_NOTE;
 const tips=taxTips();
 return `<div class="card"><h2>Steuern sparen</h2>${tips.length?tips.slice(0,3).map(tipRow).join(''):'<p class="muted">Sobald der Kauf deines Hauses eingetragen ist, steht hier deine erste Empfehlung.</p>'}<div class="actions">${btn('tax','Alles zu deinen Steuern')}</div></div>`;
}
function monthChart(view){
 const months=Array.from({length:12},(_,i)=>sums(view.filter(e=>Number(e.date.slice(5,7))===i+1))),max=Math.max(1,...months.flatMap(m=>[m.inc,m.cost]));
 return `<div class="chart">${months.map((m,i)=>`<div class="month"><div class="barpair"><div class="bar" title="${euro(m.inc)}" style="height:${m.inc/max*100}%"></div><div class="bar cost" title="${euro(m.cost)}" style="height:${m.cost/max*100}%"></div></div>${['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'][i]}</div>`).join('')}</div><div class="legend"><span><i></i>Einnahmen</span><span><i class="cost"></i>Ausgaben</span></div>`;
}
// Zu Jahresbeginn soll niemand die Zahlen des alten Jahres suchen.
function otherYearMarkup(){
 const now=today().slice(0,4),before=String(Number(year)-1);
 if(year<now)return `<p class="muted">Für ${now} ist noch nichts eingetragen. Deshalb siehst du hier ${year}.</p>`;
 return dataYears().includes(before)?`<p class="muted">${plainButton('bookingsOpen:'+before,`Zahlen aus ${before} ansehen`,'linklike')}</p>`:'';
}
function homeUI(){
 const view=yearView(),{inc,cost}=sums(view),plan=view.length>0&&view.every(e=>e.planned),p=plan?'Geplante ':'';
 C.innerHTML=`<div class="setup">${demoLeftoverMarkup()}${numbersMarkup([[`${p}Einnahmen ${year}`,inc],[`${p}Ausgaben ${year}`,cost],['Überschuss',inc-cost]])}${otherYearMarkup()}${nextMarkup()}${homeTipsMarkup()}
 <details class="advanced" ${filter?'open':''}><summary>Zahlen im Detail</summary>${data.objects.length>1?`<div class="actions">${objfilter()}</div>`:''}<div class="card"><h2>Einnahmen und Ausgaben ${year}</h2>${monthChart(view)}<p class="muted">Vor Steuern und Abschreibung. Es zählt nur, was gebucht ist.</p></div>${letsProperty()?`<div class="card">${heading('Je Haus',btn('objects','Häuser ansehen'))}${objectTable(view)}</div>`:''}</details></div>`;
}

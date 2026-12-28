'use strict';
// Eine Ablaufliste für alles, was die App wissen muss. Dieselben Schritte stehen in der Einrichtung und auf der Seite eines Hauses.
// Eine weitere Nutzungsart braucht nur eigene Einträge in SETUP_STEPS.

let setupOpen=null,setupReturn='',setupSaid='',houseShown='';
const setupStore=()=>{const s=data.setup||={};s.none||={};s.later||={};s.drafts||={};return s};
const filled=v=>v!==undefined&&v!==null&&String(v).trim()!=='';
const amountOf=v=>filled(v)&&Number.isFinite(Number(v))?Math.max(0,Number(v)):null;
const showDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.split('-').reverse().join('.'):v||'';
const houseRow=o=>masterRows('Häuser').find(r=>r['Haus-ID']===o.id)||{};
function houseRowForWrite(o){let row=masterRows('Häuser').find(r=>r['Haus-ID']===o.id);if(!row){row={'Haus-ID':o.id,'Vermieter-ID':o.ownerId||'',Bezeichnung:o.name};masterRows('Häuser').push(row)}return row}
// Angaben je Haus, die sich jedes Jahr ändern: Zinsen und Zahl der Fahrten.
const houseYear=(o,y=year)=>data.houseYears?.[y]?.[o.id]||{};
function houseYearForWrite(o){data.houseYears||={};data.houseYears[year]||={};return data.houseYears[year][o.id]||={}}
const bookedInterest=(objectId,y=year)=>data.entries.filter(e=>e.object===objectId&&e.kind==='Ausgabe'&&e.category==='Schuldzinsen'&&!e.planned&&e.date.startsWith(y)).reduce((sum,e)=>sum+Number(e.amount),0);
const houseInterest=(o,y=year)=>amountOf(houseYear(o,y).interest)??(bookedInterest(o.id,y)||null);
// Aus Excel kommen Gebäude- und Grundstückswert getrennt. Kaufpreis und Anteil ergeben sich daraus.
function purchase(o){
 const r=houseRow(o),building=amountOf(r['Gebäudewert EUR']),land=amountOf(r['Grundstückswert EUR']);let price=amountOf(r['Kaufpreis EUR']),share=amountOf(r['Grundstücksanteil %']);
 if(price===null&&building){price=building+(land||0);share??=Math.round((land||0)/price*10000)/100}
 return {date:r.Erwerbsdatum||'',price,side:amountOf(r['Nebenkosten Kauf EUR']),land:share,built:amountOf(r.Baujahr)};
}
const flatContract=unitId=>{const open=masterRows('Mietverträge').filter(c=>c['Wohnungs-ID']===unitId&&!contractEnded(c));return open.find(c=>c.Mietbeginn<=today())||open[0]};
const contractTenants=c=>c?masterRows('Vertragspartner').filter(p=>p['Vertrag-ID']===c['Vertrag-ID']).map(p=>masterRows('Mieter').find(t=>t['Mieter-ID']===p['Mieter-ID'])).filter(Boolean):[];

// Worauf sich ein Schritt bezieht: je Vermieter, Haus, Wohnung oder Fahrzeug eine eigene Angabe.
const CONTEXTS={
 owner:()=>{const rows=masterRows('Vermieter');return rows.length?rows.map(row=>({id:row['Vermieter-ID'],label:row['Name / Firma'],row})):[{id:'neu',label:'Neuer Vermieter'}]},
 taxpayer:()=>owners().map(o=>({id:o.id,label:o.name})),
 newHouse:()=>data.objects.length?CONTEXTS.house():[{id:'neu',label:'Neues Haus'}],
 house:()=>data.objects.map(o=>({id:o.id,label:o.name,house:o})),
 flat:()=>{const refs=allUnitRefs();return data.objects.flatMap(o=>{
  const list=o.units.map(u=>({id:refs.find(r=>r['Haus-ID']===o.id&&r.Bezeichnung===u)['Wohnungs-ID'],label:o.name+' / '+u,house:o,unit:u})),fresh='neu-'+o.id;
  return !list.length||setupOpen?.ctx===fresh?[...list,{id:fresh,label:o.name+' / Neue Wohnung',house:o}]:list;
 })},
 vehicle:()=>data.vehicles.length?data.vehicles.map(v=>({id:v.id,label:v.name,vehicle:v})):[{id:'neu',label:'Neues Fahrzeug'}],
 year:()=>[{id:year,label:year}]
};
// Bundesländer entscheiden, welche Meldungen zur Grundsteuer zu einem Haus passen.
const STATES=['Baden-Württemberg','Bayern','Berlin','Brandenburg','Bremen','Hamburg','Hessen','Mecklenburg-Vorpommern','Niedersachsen','Nordrhein-Westfalen','Rheinland-Pfalz','Saarland','Sachsen','Sachsen-Anhalt','Schleswig-Holstein','Thüringen'];
const rental=()=>letsProperty(),business=()=>!!data.audience?.business||data.vehicles.length>0;
const SETUP_STEPS=[
 {id:'owner',title:'Vermieter',per:'owner',show:rental,why:'Name und Anschrift stehen später in deinen Schreiben.',
  fields:()=>[{key:'Name / Firma',label:'Name oder Firma'},{key:'Straße und Hausnummer',label:'Straße und Hausnummer'},{key:'PLZ',label:'PLZ'},{key:'Ort',label:'Ort'}],
  summary:v=>`${v['Name / Firma']}, ${v.Ort}`,
  read:c=>c.row||{},
  write(v,c){if(!v['Name / Firma'])return c.row?'Bitte den Namen eintragen.':v;if(c.row)Object.assign(c.row,v);else masterRows('Vermieter').push({'Vermieter-ID':id(),...v});const owners=masterRows('Vermieter');if(owners.length===1)for(const o of data.objects)if(!o.ownerId){o.ownerId=owners[0]['Vermieter-ID'];houseRowForWrite(o)['Vermieter-ID']=o.ownerId}}},
 {id:'house',title:'Haus',per:'newHouse',show:rental,why:'Bezeichnung und Baujahr.',
  fields:c=>[{key:'name',label:'Bezeichnung',hint:'Am besten Straße und Hausnummer'},{key:'built',label:'Baujahr',hint:'Bestimmt den Abschreibungssatz',type:'number'},{key:'state',label:'Bundesland',hint:'Für passende Meldungen zur Grundsteuer',optional:true,options:[{value:'',label:'Bitte wählen'},...STATES]},...(masterRows('Vermieter').length>1&&!(c?.house&&sharedHouse(c.house))?[{key:'owner',label:'Vermieter',optional:true,options:masterRows('Vermieter').map(r=>({value:r['Vermieter-ID'],label:r['Name / Firma']}))}]:[])],
  summary:v=>`${v.name}, Baujahr ${v.built}`,
  read:c=>c.house?{name:c.house.name,built:houseRow(c.house).Baujahr,state:houseRow(c.house).Bundesland,owner:c.house.ownerId}:{},
  write(v,c){
   if(!v.name)return c.house?'Bitte eine Bezeichnung eintragen.':v;
   if(data.objects.some(o=>o!==c.house&&o.name===v.name))return 'Ein Haus mit dieser Bezeichnung gibt es schon.';
   if(filled(v.built)&&!(Number.isInteger(Number(v.built))&&v.built>=1000&&v.built<=2100))return 'Bitte das Baujahr vierstellig eintragen.';
   const house=c.house||createHouse(v.name,v.owner||masterRows('Vermieter')[0]?.['Vermieter-ID']||''),row=houseRowForWrite(house);
   house.name=row.Bezeichnung=v.name;row.Baujahr=filled(v.built)?Number(v.built):'';row.Bundesland=v.state||'';if(v.owner&&!sharedHouse(house))house.ownerId=row['Vermieter-ID']=v.owner;
  }},
 {id:'buy',title:'Kauf des Hauses',per:'house',show:rental,why:'Daraus berechnet die App, was du jedes Jahr abschreiben kannst.',none:'Nicht gekauft, zum Beispiel geerbt',
  fields:()=>[{key:'date',label:'Kaufdatum',hint:'Tag der Übergabe laut Kaufvertrag',type:'date'},{key:'price',label:'Kaufpreis in €',type:'number'},{key:'side',label:'Nebenkosten in €',hint:'Notar, Makler, Grunderwerbsteuer. Kann leer bleiben',type:'number',optional:true},{key:'land',label:'Anteil Grundstück in %',hint:'Steht oft im Kaufvertrag. Der Boden wird nicht abgeschrieben',type:'number',max:100}],
  summary:v=>`${showDate(v.date)}, ${roundEuro(v.price)}, davon ${Number(v.land).toLocaleString('de-DE')} % Grundstück`,
  read:c=>purchase(c.house),
  write(v,c){Object.assign(houseRowForWrite(c.house),{Erwerbsdatum:v.date,'Kaufpreis EUR':amountOf(v.price),'Nebenkosten Kauf EUR':amountOf(v.side),'Grundstücksanteil %':amountOf(v.land)})}},
 {id:'loan',title:'Darlehen',per:'house',show:rental,why:'Zinsen kannst du von der Miete abziehen, die Tilgung nicht.',none:'Kein Darlehen',
  fields:()=>[{key:'interest',label:`Gezahlte Zinsen ${year} in €`,hint:'Steht in der Jahresbescheinigung der Bank',type:'number'}],
  summary:v=>`${roundEuro(v.interest)} Zinsen ${year}`,
  read:c=>({interest:houseInterest(c.house)}),
  write(v,c){houseYearForWrite(c.house).interest=amountOf(v.interest)}},
 {id:'flat',title:'Wohnung und Mieter',per:'flat',show:rental,why:'Der Mietvertrag entsteht dabei von selbst.',none:'Steht gerade leer',
  fields:c=>[{key:'unit',label:'Wohnung',hint:'Zum Beispiel Erdgeschoss links'},{key:'last',label:'Mieter',hint:'Nachname oder Firma'},{key:'first',label:'Vorname',optional:true},{key:'start',label:'Mietbeginn',type:'date'},{key:'rent',label:'Kaltmiete im Monat in €',type:'number'},{key:'costs',label:'Nebenkosten im Monat in €',hint:'Kann leer bleiben',type:'number',optional:true},...(flatContract(c.id)?[{key:'end',label:'Mietende',hint:'Nur bei Kündigung oder Auszug',type:'date',optional:true}]:[])],
  read:c=>{const contract=flatContract(c.id),tenant=contractTenants(contract)[0];return {unit:c.unit,last:tenant?.['Nachname / Firma'],first:tenant?.Vorname,start:contract?.Mietbeginn,rent:contract?.['Kaltmiete EUR'],costs:contract?.['Nebenkosten EUR'],end:contract?.['Mietende (optional)']}},
  summary:v=>`Mietvertrag seit ${showDate(v.start)}`,
  extra:c=>{const more=contractTenants(flatContract(c.id)).slice(1).map(t=>tenantName(t['Mieter-ID']));return more.length?`Weitere Mieter: ${more.join(', ')}. Ändern unter Immobilien, Mieter.`:''},
  write(v,c){
   if(!v.unit)return c.unit?'Bitte die Wohnung benennen.':v;
   if(c.house.units.some(u=>u===v.unit&&u!==c.unit))return 'Diese Wohnung gibt es in dem Haus schon.';
   const contract=flatContract(c.id);
   if(contract&&!v.start)return 'Bitte den Mietbeginn eintragen.';
   if(v.end&&v.end<v.start)return 'Das Mietende liegt vor dem Mietbeginn.';
   let unitId=c.id;
   if(c.unit)renameUnit(c.house,c.unit,v.unit);
   else{unitId=id();c.house.units.push(v.unit);masterRows('Wohnungen').push({'Wohnungs-ID':unitId,'Haus-ID':c.house.id,Bezeichnung:v.unit})}
   const terms={Mietbeginn:v.start,'Kaltmiete EUR':amountOf(v.rent),'Nebenkosten EUR':amountOf(v.costs)};
   if(!contract&&!(v.last&&v.start)){const {unit,...rest}=v;return Object.values(rest).some(filled)?{rest,ctx:unitId}:undefined}
   let current=contract;
   if(current)Object.assign(current,terms,{'Mietende (optional)':v.end||''});
   else{current={'Vertrag-ID':id(),'Wohnungs-ID':unitId,...terms,'Mietende (optional)':'','Kaution EUR':null};masterRows('Mietverträge').push(current)}
   const tenant=contractTenants(current)[0];
   if(tenant&&v.last)Object.assign(tenant,{'Nachname / Firma':v.last,Vorname:v.first});
   else if(!tenant&&v.last){const key=id();masterRows('Mieter').push({'Mieter-ID':key,Vorname:v.first,'Nachname / Firma':v.last});masterRows('Vertragspartner').push({'Vertrag-ID':current['Vertrag-ID'],'Mieter-ID':key,Rolle:'Hauptmieter'})}
  }},
 {id:'trips',title:'Fahrten zum Haus',per:'house',show:rental,why:'Fährst du mit deinem privaten Auto zum Haus? Auch das zählt.',none:'Ich fahre nicht hin',
  fields:()=>[{key:'count',label:`Fahrten im Jahr ${year}`,hint:'Ungefähr reicht erst einmal',type:'number'},{key:'km',label:'Einfache Entfernung in km',type:'number'}],
  summary:v=>`${v.count} Fahrten ${year}, ${Number(v.km).toLocaleString('de-DE')} km einfach`,
  read:c=>({count:houseYear(c.house).trips,km:houseRow(c.house)['Entfernung km']}),
  write(v,c){houseYearForWrite(c.house).trips=amountOf(v.count);houseRowForWrite(c.house)['Entfernung km']=amountOf(v.km)}},
 {id:'income',title:'Einkommen',per:'taxpayer',needs:'owner',show:rental,why:'Damit rechnet die App deine Ersparnis in Euro aus. Ohne diese Angabe zeigt sie nur, was du abziehen kannst.',none:'Möchte ich nicht angeben',
  fields:()=>[{key:'income',label:'Zu versteuerndes Einkommen in €',hint:'Die Zeile heißt im Steuerbescheid genauso',type:'number'},{key:'filing',label:'Steuererklärung',optional:true,options:FILING}],
  summary:v=>`${roundEuro(v.income)}, ${v.filing==='joint'?'zusammen mit Partner':'allein'}`,
  read:c=>({income:ownerTax(c.id).income,filing:ownerTax(c.id).income?ownerTax(c.id).filing:undefined}),
  write(v,c){setOwnerTax(c.id,{income:amountOf(v.income),filing:v.filing||'single'})}},
 {id:'vehicle',title:'Fahrzeug im Betrieb',per:'vehicle',show:business,why:'Nur, wenn das Fahrzeug zum Betrieb gehört.',none:'Ich habe keins',
  fields:()=>[{key:'name',label:'Bezeichnung'},{key:'purchaseDate',label:'Kaufdatum',type:'date'},{key:'price',label:'Kaufpreis in €',type:'number'},{key:'share',label:'Betriebliche Nutzung in %',type:'number',max:100}],
  summary:v=>`${v.name}, ${v.share} % betrieblich`,
  read:c=>c.vehicle||{},
  write(v,c){
   if(!v.name||!v.purchaseDate)return c.vehicle?'Bitte Bezeichnung und Kaufdatum eintragen.':v;
   const terms={name:v.name,purchaseDate:v.purchaseDate,price:amountOf(v.price)??0,share:amountOf(v.share)??0};
   if(c.vehicle)Object.assign(c.vehicle,terms);else if(!filled(v.price)||!filled(v.share))return v;else data.vehicles.push({id:id(),type:'Pkw',listPrice:0,life:6,...terms});
  }},
 {id:'invest',title:'Geplante Anschaffungen',per:'year',show:business,why:'Für Werkzeug, Maschinen oder Fahrzeuge der nächsten drei Jahre.',none:'Nichts geplant',
  fields:()=>[{key:'amount',label:'Geplanter Betrag in €',type:'number'}],
  summary:v=>roundEuro(v.amount),
  read:()=>({amount:facts().investment}),
  write(v){data.analysisFacts[year]={...facts(),investment:v.amount}}},
 {id:'receipt',title:'Erster Beleg',show:()=>!rental(),why:'Eine Rechnung als PDF oder Foto hinzufügen.',done:()=>data.docs.length>0,action:'importDoc',label:'Beleg hinzufügen'},
 {id:'backup',title:'Automatische Sicherung',show:()=>!demoMode,why:'Damit bei einem Defekt nichts verloren geht.',done:()=>backupActive(),action:'vaultBackupConfig',label:'Ordner wählen'},
 {id:'legal',title:'Neue Gesetze und Urteile',show:()=>!demoMode&&rental()&&!!document.documentElement,why:'Soll die App regelmäßig auf amtlichen Seiten nachsehen? Deine Daten werden dabei nicht übertragen.',done:()=>!!legalState?.enabled||!!data.setup?.legalAsked,action:'legalOn',label:'Ja, nachsehen',skip:['legalNo','Nein']}
];
const setupStep=key=>SETUP_STEPS.find(s=>s.id===key);
const setupSteps=()=>SETUP_STEPS.filter(s=>s.show());
function renameUnit(house,from,to){
 if(from===to)return;house.units=house.units.map(u=>u===from?to:u);
 for(const r of masterRows('Wohnungen'))if(r['Haus-ID']===house.id&&r.Bezeichnung===from)r.Bezeichnung=to;
 for(const e of data.entries)if(e.object===house.id&&e.unit===from)e.unit=to;
}

const contextsOf=step=>step.per?CONTEXTS[step.per]():[];
const flagKey=(step,ctx)=>step.id+':'+ctx.id;
const stepValues=(step,ctx)=>({...step.read(ctx),...setupStore().drafts[flagKey(step,ctx)]});
const missingFields=(step,ctx)=>{const v=stepValues(step,ctx);return step.fields(ctx).filter(f=>!f.optional&&!filled(v[f.key]))};
// done, none (trifft nicht zu), half (angefangen), later oder open
function ctxState(step,ctx){
 const v=stepValues(step,ctx),missing=missingFields(step,ctx),key=flagKey(step,ctx),store=setupStore();
 if(!missing.length)return 'done';if(store.none[key])return 'none';
 return step.fields(ctx).some(f=>filled(v[f.key]))?'half':store.later[key]?'later':'open';
}
const settled=state=>state==='done'||state==='none';
function stepState(step){
 if(step.done)return step.done()?'done':'open';
 const states=contextsOf(step).map(c=>ctxState(step,c));if(!states.length)return 'blocked';
 if(states.every(settled))return states.some(s=>s==='done')?'done':'none';
 if(states.some(s=>s==='half'||settled(s)))return 'half';
 return states.every(s=>s==='later')?'later':'open';
}
const stepSettled=step=>settled(stepState(step));
const plainLabel=f=>f.label.replace(/ in (€|%|km)$/,'');
function ctxText(step,ctx){
 const state=ctxState(step,ctx);
 if(state==='done')return step.summary?.(stepValues(step,ctx))||'Erledigt';
 return {none:'Trifft nicht zu',later:'Auf später gelegt',open:'Noch offen'}[state]||'Angefangen, es fehlt: '+missingFields(step,ctx).map(plainLabel).join(', ');
}
function stepText(step){
 const state=stepState(step),contexts=contextsOf(step);
 if(state==='blocked')return step.needs==='owner'?'Zuerst den Vermieter eintragen':'Zuerst das Haus eintragen';
 if(contexts.length===1)return ctxText(step,contexts[0]);
 if(state!=='half')return {done:'Erledigt',none:'Trifft nicht zu',later:'Auf später gelegt',open:step.why}[state];
 const open=contexts.filter(c=>!settled(ctxState(step,c)));
 return `${contexts.length-open.length} von ${contexts.length} erledigt. Es fehlt noch: ${open.slice(0,3).map(c=>c.label).join(', ')}${open.length>3?' und weitere':''}`;
}

const plainButton=(action,label,kind='')=>`<button type="button" data-act="${esc(action)}" class="${kind}">${esc(label)}</button>`;
function fieldMarkup(f,value){
 const name=esc(f.key),hint=f.hint?`<small>${esc(f.hint)}</small>`:'';
 if(f.options)return `<label>${esc(f.label)}${hint}<select name="${name}">${opts(f.options,value)}</select></label>`;
 return `<label>${esc(f.label)}${hint}<input name="${name}" type="${f.type||'text'}" ${f.type==='number'?`min="0" step="any"${f.max?` max="${f.max}"`:''}`:''} value="${esc(value??'')}"></label>`;
}
function stepForm(step,ctx,contexts){
 const v=stepValues(step,ctx),state=ctxState(step,ctx),extra=step.extra?.(ctx);
 return `<form id="stepForm" class="step-form"><p class="muted">${esc(step.why)}</p>${contexts.length>1?`<label class="step-choice">Für<select id="stepCtx">${opts(contexts.map(c=>({value:c.id,label:c.label+(settled(ctxState(step,c))?' ✓':'')})),ctx.id)}</select></label>`:''}<div class="step-fields">${step.fields(ctx).map(f=>fieldMarkup(f,v[f.key])).join('')}</div>${extra?`<p class="muted">${esc(extra)}</p>`:''}<div class="actions"><button type="submit" class="primary">Speichern</button>${state==='done'?plainButton('stepClose','Abbrechen'):plainButton('stepLater','Später')}${step.none&&state!=='done'?plainButton('stepNone',step.none,'linklike'):''}</div></form>`;
}
// Eine Zeile der Liste. contexts begrenzt den Schritt, zum Beispiel auf ein einzelnes Haus.
function stepRow(step,contexts=contextsOf(step),title=step.title){
 const single=contexts.length===1,state=single?ctxState(step,contexts[0]):stepState(step),done=settled(state),text=single?ctxText(step,contexts[0]):stepText(step);
 const open=setupOpen?.step===step.id&&contexts.some(c=>c.id===setupOpen.ctx);
 const target=contexts.find(c=>!settled(ctxState(step,c)))||contexts[0];
 const button=step.action?(step.skip&&!done?`<div class="actions">${btn(...step.skip)}${btn(step.action,step.label,true)}</div>`:step.skip?'':btn(step.action,step.label)):state==='blocked'?step.needs==='owner'?plainButton('stepOpen:owner','Vermieter eintragen'):plainButton('stepOpen:house','Haus eintragen'):plainButton('stepOpen:'+step.id+':'+target.id,done?'Bearbeiten':state==='half'?'Weiter ausfüllen':'Ausfüllen');
 return `<li class="step ${done?'done':state}" id="step-${step.id}"><span class="step-mark" aria-hidden="true">${done?'✓':''}</span><div><strong>${esc(title)}</strong><small>${esc(text)}</small></div>${open?'':button}${open?stepForm(step,contexts.find(c=>c.id===setupOpen.ctx),contexts):''}</li>`;
}
function bindStepForm(){
 const form=$('#stepForm');if(!setupOpen||!form)return;
 form.onsubmit=e=>{e.preventDefault();return saveStep(new FormData(form))};
 const choice=$('#stepCtx');if(choice)choice.onchange=()=>{setupOpen={...setupOpen,ctx:choice.value};render();focusStep()};
}
function focusStep(){
 const form=$('#stepForm');if(!setupOpen||!form)return;
 form.scrollIntoView?.({block:'nearest'});const inputs=[...form.querySelectorAll('input')];(inputs.find(i=>!i.value)||inputs[0])?.focus({preventScroll:true});
}
function openStep(stepId,ctxId){
 setupOpen={step:stepId,ctx:ctxId};
 const step=setupStep(stepId),contexts=contextsOf(step),ctx=contexts.find(c=>c.id===ctxId)||contexts.find(c=>!settled(ctxState(step,c)))||contexts[0];
 if(!ctx)return openStep(step.needs||'house');
 const onHouse=page==='Haus'&&ctx.house,from=['Einrichtung','Haus'].includes(page)?'':page;
 if(!onHouse&&page!=='Einrichtung')go('Einrichtung',true);
 setupReturn=from;setupSaid='';setupOpen={step:stepId,ctx:ctx.id};render();focusStep();
}
const currentCtx=()=>{const step=setupStep(setupOpen.step);return [step,contextsOf(step).find(c=>c.id===setupOpen.ctx)]};
// Speichert, was schon da ist. Unvollständige Angaben bleiben als Entwurf erhalten.
function storeStep(form){
 const [step,ctx]=currentCtx(),store=setupStore(),values=Object.fromEntries(step.fields(ctx).map(f=>[f.key,String(form.get(f.key)??'').trim()]));
 const rest=step.write(values,ctx);
 if(typeof rest==='string'){notice(rest);return null}
 const key=flagKey(step,ctx);delete store.drafts[key];delete store.none[key];delete store.later[key];
 const target=rest?.ctx||(step.id==='flat'&&!ctx.unit?masterRows('Wohnungen').find(r=>r['Haus-ID']===ctx.house.id&&r.Bezeichnung===values.unit)?.['Wohnungs-ID']:null)||ctx.id,draft=rest?.rest||rest;
 if(draft&&Object.values(draft).some(filled))store.drafts[step.id+':'+target]=draft;
 return {step,key:step.id+':'+target,ctx:target};
}
function finishStep(step,text){
 save('Einrichtung geändert');
 if(setupReturn){const back=setupReturn;go(back,true);return notice(text)}
 setupSaid=text;setupOpen=null;
 if(page==='Einrichtung'){
  const later=setupStore().later,all=setupSteps().filter(s=>s.per),i=all.indexOf(step);
  for(const s of [...all.slice(i),...all.slice(0,i)]){const next=contextsOf(s).find(c=>!settled(ctxState(s,c))&&!later[flagKey(s,c)]&&!(s===step&&ctxState(s,c)==='half'));if(next){setupOpen={step:s.id,ctx:next.id};break}}
 }
 render();focusStep();
}
function saveStep(form){
 const saved=storeStep(form);if(!saved)return;
 const ctx=contextsOf(saved.step).find(c=>c.id===saved.ctx),complete=!ctx||settled(ctxState(saved.step,ctx));
 finishStep(saved.step,complete?saved.step.title+' gespeichert.':'Gespeichert. Den Rest kannst du später ergänzen.');
}
function flagStep(kind){
 const saved=storeStep(new FormData($('#stepForm')));if(!saved)return;
 const store=setupStore();
 if(kind==='none'){
  if(saved.ctx.startsWith('neu')&&saved.step.id==='flat')return notice('Bitte zuerst die Wohnung benennen.');
  delete store.drafts[saved.key];store.none[saved.key]=true;return finishStep(saved.step,'Gemerkt. Danach fragt die App nicht mehr.');
 }
 store.later[saved.key]=true;finishStep(saved.step,'Auf später gelegt. Was du schon eingetragen hast, bleibt gespeichert.');
}

const setupVisible=()=>!demoMode&&!holdsDemoData()&&!data.setupHidden&&setupSteps().some(s=>!stepSettled(s));
const saidMarkup=()=>`<p class="step-said" role="status">${esc(setupSaid)}</p>`;
function setupUI(){
 const steps=setupSteps(),done=steps.filter(stepSettled).length;
 C.innerHTML=`<div class="setup"><p class="lead">${done} von ${steps.length} erledigt. Was du nicht zur Hand hast, trägst du später nach.</p><progress max="${steps.length}" value="${done}" aria-label="Fortschritt der Einrichtung"></progress>${saidMarkup()}<div class="card"><ol>${steps.map(s=>stepRow(s)).join('')}</ol></div>
 ${rental()?`<div class="actions setup-more">${btn('addobj','+ Weiteres Haus')} ${data.objects.length?btn('unit','+ Weitere Wohnung'):''} ${btn('initialImport','Viele Wohnungen? Aus Excel übernehmen')}</div>`:''}${demoMode?'':`<p class="muted">Du ziehst von einem anderen Rechner um? ${btn('vaultRestore','Sicherung wiederherstellen')}</p>`}</div>`;
 bindStepForm();
}

// Seite eines Hauses: alles ansehen und ändern, was dazugehört.
function openHouse(key){houseShown=key;go('Haus')}
function houseUI(){
 const house=data.objects.find(o=>o.id===houseShown);if(!house)return go('Häuser');
 const view=yearView().filter(e=>e.object===house.id),flats=CONTEXTS.flat().filter(c=>c.house===house),one=CONTEXTS.house().filter(c=>c.house===house);
 const homeRow=c=>{const contract=flatContract(c.id),rent=contract?.['Kaltmiete EUR'],who=contractTenants(contract).map(t=>tenantName(t['Mieter-ID'])).join(', ');return stepRow(setupStep('flat'),[c],[c.unit||'Neue Wohnung',who,filled(rent)?euro(rent)+' kalt':''].filter(Boolean).join(' · '))};
 C.innerHTML=`<div class="setup"><h2 class="page-name">${esc(house.name)}</h2>${cashNumbers(view)}${saidMarkup()}
 <div class="card"><h2>Angaben zum Haus</h2><ol>${['house','buy','loan','trips'].map(key=>stepRow(setupStep(key),one)).join('')}${owners().length?settingsRow('Eigentümer',ownersText(house),plainButton('houseShares:'+house.id,'Ändern')):''}</ol></div>
 <div class="card"><h2>Wohnungen und Mieter</h2><ol>${flats.map(homeRow).join('')}</ol><div class="actions">${plainButton('stepOpen:flat:neu-'+house.id,'+ Wohnung')}${house.units.length?plainButton('unitNumbers:'+house.id,'Zahlen je Wohnung'):''}</div></div>
 <details><summary>Haus oder Wohnung löschen</summary><p class="muted">Löschen geht nur, solange keine Buchungen, Belege und Mietverträge dazugehören.</p><div class="actions">${house.units.map((u,i)=>plainButton('unitDelete:'+i,u+' löschen')).join('')}${plainButton('houseDelete','Haus löschen')}</div></details></div>`;
 bindStepForm();
}
function unitInUse(house,unit){
 const key=masterRows('Wohnungen').find(r=>r['Haus-ID']===house.id&&r.Bezeichnung===unit)?.['Wohnungs-ID'];
 return data.entries.some(e=>e.object===house.id&&e.unit===unit)||masterRows('Mietverträge').some(c=>c['Wohnungs-ID']===key);
}
function deleteUnit(index){
 const house=data.objects.find(o=>o.id===houseShown),unit=house?.units[index];if(!unit)return;
 if(unitInUse(house,unit))return notice('Zu dieser Wohnung gibt es Buchungen oder einen Mietvertrag. Sie bleibt deshalb erhalten.');
 if(!confirm(`Die Wohnung „${unit}“ löschen?`))return;
 house.units=house.units.filter(u=>u!==unit);data.master['Wohnungen']=masterRows('Wohnungen').filter(r=>!(r['Haus-ID']===house.id&&r.Bezeichnung===unit));save();render();
}
function deleteHouse(){
 const house=data.objects.find(o=>o.id===houseShown);if(!house)return;
 if(data.entries.some(e=>e.object===house.id)||data.docs.some(d=>d.object===house.id)||house.units.some(u=>unitInUse(house,u)))return notice('Zu diesem Haus gibt es Buchungen, Belege oder Mietverträge. Es bleibt deshalb erhalten.');
 if(!confirm(`Das Haus „${house.name}“ mit allen Angaben löschen?`))return;
 data.objects=data.objects.filter(o=>o!==house);for(const table of ['Häuser','Wohnungen'])data.master[table]=masterRows(table).filter(r=>r['Haus-ID']!==house.id);
 for(const values of Object.values(data.houseYears||{}))delete values[house.id];
 save();go('Häuser');
}
// true, wenn der Knopf zu dieser Datei gehört.
function setupAction(key,value){
 const [step,...rest]=value.split(':'),actions={
  stepOpen:()=>openStep(step,rest.join(':')),stepLater:()=>flagStep('later'),stepNone:()=>flagStep('none'),
  stepClose:()=>{if(setupReturn)return go(setupReturn,true);setupOpen=null;render()},
  setupAll:()=>go('Einrichtung'),houseOpen:()=>openHouse(value),houseDelete:deleteHouse,unitDelete:()=>deleteUnit(Number(value))
 };
 if(!actions[key])return false;
 actions[key]();return true;
}

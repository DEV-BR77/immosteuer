'use strict';
// Anlage V: Werte eines Hauses für ein Steuerjahr, sortiert wie im Formular, zum Übertragen in Mein ELSTER.
// Die Zeilennummern stehen je Steuerjahr getrennt in server/tax_rules.json. Es zählen nur echte Buchungen, keine Planung.

let formHouse='',formOpen='';
const FORM_YEARS=Object.keys(rentalRules.form).sort();
// Gibt es das Formular eines Jahres noch nicht, dient das letzte bekannte als Anhalt. Für ältere Jahre sind keine Zeilen hinterlegt.
function formRules(y=year){
 const known=rentalRules.form[y],newest=FORM_YEARS.at(-1);
 return known?{...known,year:y}:y>newest?{...rentalRules.form[newest],year:newest,borrowed:true}:{lines:{},missing:true};
}
// Eine Warmmiete enthält zwei Werte des Formulars. Ohne passenden Vertrag lässt sie sich nicht teilen.
function warmRents(entries){
 const groups=new Map();
 for(const e of entries){
  const contract=entryContract(e),month=e.rentMonth||e.date.slice(0,7),key=contract?contract['Vertrag-ID']+month:e.id;
  if(!groups.has(key))groups.set(key,{contract,month,cents:0,entries:[]});const g=groups.get(key);g.cents+=toCents(e.amount);g.entries.push(e);
 }
 return [...groups.values()].map(g=>{const agreed=g.contract?toCents(termIn(g.contract,g.month).costs||0):0,costs=g.contract?Math.min(warmPrepaid(g.contract,g.month,g.cents),agreed):0;return {...g,costs:costs/100,cold:(g.cents-costs)/100}});
}
// lines: Rechenweg als [Text, Zusatz, Betrag]; entries: die Buchungen dahinter.
function taxForm(house,y=year){
 const all=data.entries.filter(e=>e.object===house.id&&!e.planned&&!e.vehicleId&&e.date.startsWith(y)),income=all.filter(e=>e.kind==='Einnahme'),costs=all.filter(e=>e.kind==='Ausgabe'),pick=(list,...names)=>list.filter(e=>names.includes(e.category));
 const total=list=>list.reduce((n,e)=>n+Number(e.amount),0),used=new Set(),rows=[];
 // Auf volle Euro, immer zugunsten des Steuerpflichtigen: Einnahmen ab-, Kosten aufrunden.
 const euros=(amount,up)=>{const cents=Math.round(amount*100)/100;return up?Math.ceil(cents):Math.floor(cents)};
 const add=(group,key,title,lines,entries=[],more={})=>{for(const e of entries)used.add(e.id);const exact=lines.reduce((n,l)=>n+l[2],0);if(lines.length&&(exact||group==='income'&&entries.length))rows.push({group,key,title,lines,entries,exact,amount:euros(exact,group==='costs'),...more})};
 const perUnit=(list,sign=()=>1)=>{const groups=new Map();for(const e of list){const key=e.unit||'Ohne Wohnung gebucht';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(e)}return [...groups].sort(([a],[b])=>a.localeCompare(b,'de',{numeric:true})).map(([unit,es])=>[unit,countOf(es.length,'Zahlung','Zahlungen'),es.reduce((n,e)=>n+sign(e)*Number(e.amount),0)])};
 const perCategory=list=>[...new Set(list.map(e=>e.category))].map(c=>{const es=pick(list,c);return [c,es.length===1?`${es[0].label}, ${showDate(es[0].date)}`:es.length+' Buchungen',total(es)]});

 // Einnahmen, Wohnungen an Angehörige getrennt.
 const isRelative=e=>!!entryContract(e)?.Angehörige,warm=pick(income,'Warmmiete');
 for(const relative of [false,true]){
  const mine=list=>list.filter(e=>isRelative(e)===relative),cold=mine(pick(income,'Kaltmiete')),prepaid=mine(pick(income,'Nebenkosten-Vorauszahlung')),split=warmRents(mine(warm)),unclear=split.filter(g=>!g.contract).length,warmUnits=(field)=>perUnit(split.flatMap(g=>g[field]?[{unit:g.entries[0].unit,amount:g[field]}]:[])).map(([unit,text,sum])=>[unit,text+(field==='cold'?', Kaltmiete aus der Warmmiete':', Nebenkosten aus der Warmmiete'),sum]);
  const settled=[...mine(pick(income,'Nebenkosten-Nachzahlung')),...mine(pick(costs,'Nebenkosten-Rückzahlung'))],text=relative?' (an Angehörige)':'';
  add('income',relative?'relatives':'rent',relative?'Kaltmiete von Angehörigen':'Mieteinnahmen für Wohnungen, ohne Nebenkosten',[...perUnit(cold),...warmUnits('cold')],[...cold,...mine(warm)],unclear?{note:'Zu einer Warmmiete fehlt der passende Mietvertrag. Sie steht deshalb ganz hier, auch die Nebenkosten.'}:{});
  add('income',relative?'relatives_prepaid':'prepaid','Vorauszahlungen für Nebenkosten'+text,[...perUnit(prepaid),...warmUnits('costs')],[...prepaid,...mine(warm)]);
  add('income',relative?'relatives_settled':'settled','Nachzahlungen und Rückzahlungen aus der Nebenkostenabrechnung'+text,perUnit(settled,e=>e.kind==='Ausgabe'?-1:1),settled,{note:'Was du an Mieter zurückgezahlt hast, zählt hier mit Minus.'});
 }
 const other=pick(income,'Erstattung','Sonstige Einnahme');
 add('income','other','Sonstige Einnahmen',perCategory(other),other,{note:'Gehört eine Erstattung nicht zur Vermietung, zum Beispiel eine private, lass sie weg. Mieten für Garagen oder Werbeflächen haben eine eigene Zeile.'});
 const passedOn=rows.some(r=>['prepaid','settled','relatives_prepaid','relatives_settled'].includes(r.key));

 // Kosten
 const afa=depreciation(house,y),watch=repairWatch(house,y),repairs=pick(costs,'Reparatur'),left=[];
 const leave=(title,text,entries)=>{if(entries.length){for(const e of entries)used.add(e.id);left.push({key:'left'+left.length,title,text,entries,amount:total(entries)})}};
 if(afa?.amount)add('costs','building','Abschreibung für das Gebäude',[[house.name,`${percent(afa.rate)} von ${roundEuro(afa.base)}${afa.months<12?`, im Kaufjahr für ${countOf(afa.months,'Monat','Monate')}`:''}`,afa.amount]],[],{note:`Wähle „linear“ und trage ${percent(afa.rate)} ein.`});
 const stated=amountOf(houseYear(house,y).interest),booked=pick(costs,'Schuldzinsen');
 if(stated!==null){for(const e of booked)used.add(e.id);add('costs','interest','Schuldzinsen',[['Darlehen',`Jahressumme ${y}, von dir eingetragen`,stated]])}
 else add('costs','interest','Schuldzinsen',perCategory(booked),booked);
 if(watch?.over)leave('Reparaturen',`In den ersten drei Jahren nach dem Kauf ist die Grenze von ${percent(rentalRules.repair_limit*100)} überschritten. Diese Kosten zählen wahrscheinlich zum Kaufpreis und werden mit dem Gebäude abgeschrieben.`,repairs);
 else add('costs','repairs','Reparaturen, sofort abgezogen',perCategory(repairs),repairs);
 const shared=pick(costs,...CHARGE_CATEGORIES),own=pick(costs,'Hausverwaltung');
 if(passedOn)add('costs','passed_on','Kosten, die du auf Mieter umlegst',perCategory(shared),shared,{note:'Zahlen die Mieter davon etwas nicht mit, gehört dieser Teil in die nächste Zeile. Die Summe bleibt gleich.'});
 const running=passedOn?own:[...shared,...own];add('costs','running','Kosten, die du selbst trägst',perCategory(running),running);
 const assets=pick(costs,ASSET_COSTS),misc=[...pick(costs,'Personal','Beratung und Büro'),...assets.filter(smallAsset)],trips=stepReady('trips',house)&&setupStore().none['trips:'+house.id]!==true?tripLine(house,y):null;
 add('costs','misc','Sonstige Kosten',[...perCategory(misc),...(trips?.[2]>0?[['Fahrten zum Haus',trips[1],trips[2]]]:[])],misc);
 leave(ASSET_COSTS,`Kostet eine Sache ohne Umsatzsteuer mehr als ${roundEuro(rentalRules.small_asset_net)}, verteilst du sie auf mehrere Jahre. Dafür gibt es im Formular die Abschreibung für bewegliche Wirtschaftsgüter.`,assets.filter(e=>!smallAsset(e)));
 leave('Modernisierung','Erhält die Arbeit nur, was schon da war, zählt sie wie eine Reparatur. Verbessert sie das Haus deutlich, wird sie abgeschrieben. Bei großen Beträgen frag deine Steuerberatung.',pick(costs,'Modernisierung'));
 leave('Noch ohne genaue Kategorie','Ordne in der Buchung eine Kategorie zu, dann stehen sie oben in der richtigen Zeile.',all.filter(e=>!used.has(e.id)&&![...NOT_RUNNING].includes(e.category)));

 const sum=group=>rows.filter(r=>r.group===group).reduce((n,r)=>n+r.amount,0),result=sum('income')-sum('costs');
 return {house,rows,left,income:sum('income'),costs:sum('costs'),result,entries:all.length,owners:ownerParts(house,result),gaps:['house','buy','loan','trips'].map(setupStep).filter(s=>!settled(ctxState(s,{id:house.id,house})))};
}
// Verteilt das Ergebnis auf die Eigentümer, ohne dass beim Runden ein Euro verloren geht.
function ownerParts(house,result){
 const rest=restShare(house),list=[...houseShares(house),...(rest?[{id:'',name:'Weitere Eigentümer',percent:rest}]:[])];let open=result;
 return list.map((s,i)=>{const amount=i===list.length-1?open:Math.round(result*s.percent/100);open-=amount;return {...s,amount}});
}
const formAmount=n=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:0}).format(n);
const formLine=(rules,key)=>rules.lines[key]?`Zeile ${rules.lines[key]}`:'';
const copyButton=n=>`<button type="button" class="linklike" data-act="formCopy:${n}" title="Betrag kopieren">${formAmount(n)} €</button>`;
function formRow(row,rules,plain){
 const open=formOpen===row.key,line=plain?'':formLine(rules,row.key);
 return `<div class="tip"><div>${line?`<small>${line}</small>`:''}<strong>${esc(row.title)}</strong></div><b class="tip-sum">${copyButton(row.amount)}</b>${plainButton('formCalc:'+row.key,open?'Schließen':'Rechenweg')}</div>${open?calcMarkup({...row,key:'form-'+row.key}).replace('tipEntries:form-','formEntries:'):''}`;
}
const formSum=(title,line,amount)=>`<div class="tip form-sum"><div>${line?`<small>${line}</small>`:''}<strong>${esc(title)}</strong></div><b class="tip-sum">${copyButton(amount)}</b><span></span></div>`;
const formHouses=()=>data.objects;
const formCurrent=()=>formHouses().find(h=>h.id===formHouse)||formHouses()[0];
// Gemeinsames Haus mit getrennten Steuererklärungen: eigenes Formular für alle zusammen.
const jointForm=house=>sharedHouse(house)&&!house.spouses;
function formNotes(house,rules){
 const notes=[];
 if(rules.missing)notes.push(`Für ${year} sind keine Zeilennummern hinterlegt. Die Beträge stehen in der Reihenfolge des Formulars.`);
 if(rules.borrowed)notes.push(`Das Formular für ${year} ist noch nicht veröffentlicht. Die Zeilennummern stammen aus dem Formular für ${rules.year} und können sich noch ändern. Die Beträge gelten für ${year}.`);
 if(jointForm(house))notes.push(`Dieses Haus gehört mehreren, die getrennt Steuern erklären. Dafür gebt ihr zusammen eine Feststellungserklärung ab, im Formular 2025 mit den <b>Anlagen FE-V und FE-V-Objekt</b> statt der Anlage V. Deren Zeilennummern sind hier nicht hinterlegt, die Beträge unten gelten für das ganze Haus. Das Finanzamt teilt danach jedem seinen Anteil mit, und jeder trägt ihn in die eigene <b>Anlage V-Sonstige</b> ein. <a href="${esc(rentalRules.sources.joint_owners)}" target="_blank" rel="noopener noreferrer">§ 180 Abgabenordnung</a>`);
 else if(house.spouses)notes.push('Ihr gebt eine gemeinsame Steuererklärung ab. In einfachen Fällen reicht dafür eine Anlage V für das ganze Haus, das Ergebnis teilt ihr am Ende auf euch beide auf.');
 return notes;
}
function formUI(){
 const houses=formHouses(),house=formCurrent();
 $('#yearBox').innerHTML=(houses.length>1?`<label class="year-pick">Haus <select id="formHouse">${opts(houses.map(h=>({value:h.id,label:h.name})),house.id)}</select></label>`:'')+$('#yearBox').innerHTML;
 if(!house){C.innerHTML=`<div class="setup"><div class="card"><h2>Noch kein Haus angelegt</h2><p>Hier stehen später alle Werte für dein Haus, sortiert wie in der Anlage V der Steuererklärung.</p>${btn('stepOpen:house','Haus anlegen',true)}</div></div>`;return}
 const select=$('#formHouse');if(select)select.onchange=()=>{formHouse=select.value;formOpen='';render()};
 const profiles=houseShares(house).map(s=>ownerProfile(s.id)),business=profiles.find(p=>/^(Gewerb|GmbH)/.test(p));
 if(business){C.innerHTML=`<div class="setup"><div class="card"><h2>${esc(house.name)}</h2><p>Bei diesem Vermieter ist ${business.startsWith('GmbH')?'eine Gesellschaft':'Gewerbe'} eingetragen. Dann gehören die Mieten nicht in die Anlage V, sondern in die Gewinnermittlung des Betriebs. Stimmt die Einordnung nicht, ändere sie beim Vermieter.</p>${btn('profileOpen','Vermieter ansehen')}</div></div>`;return}
 const form=taxForm(house),rules=formRules(),joint=jointForm(house),line=key=>joint?'':formLine(rules,key),group=key=>form.rows.filter(r=>r.group===key).map(r=>formRow(r,rules,joint)).join('');
 const cheap=relativeContracts().filter(c=>rentFlat(c)['Haus-ID']===house.id&&relativeRent(c)?.share<rentalRules.relatives.full_from),loose=owners().length?data.entries.filter(e=>!e.object&&!e.planned&&!e.vehicleId&&e.kind==='Ausgabe'&&e.date.startsWith(year)&&(RUNNING_COSTS.includes(e.category)||e.category==='Schuldzinsen'||e.category===ASSET_COSTS)):[];
 const notes=formNotes(house,rules);
 C.innerHTML=`<div class="setup">${notes.map(n=>`<div class="note">${n}</div>`).join('')}
 ${form.gaps.length?`<div class="card line-card"><div><h2>Angaben fehlen noch</h2><p>${esc(form.gaps.map(s=>s.title).join(', '))}. Ohne sie ist die Liste unten nicht vollständig.</p></div>${plainButton('houseOpen:'+house.id,'Ergänzen','primary')}</div>`:''}
 ${form.rows.length?`<div class="card"><div class="toolbar"><h2>Einnahmen</h2><div class="actions">${btn('formPrint','Drucken oder als PDF speichern')}</div></div>${group('income')}${formSum('Summe der Einnahmen',line('income'),form.income)}</div>
 <div class="card"><h2>Werbungskosten</h2>${group('costs')}${formSum('Summe der Werbungskosten',line('costs'),form.costs)}</div>
 <div class="card"><h2>Ergebnis</h2>${formSum(form.result<0?'Verlust':'Überschuss',line('result'),form.result)}${form.owners.length>1||house.spouses?form.owners.map(o=>formSum(`${o.name}, ${percent(o.percent)}`,line('owners'),o.amount)).join(''):''}</div>`:`<div class="card"><h2>Für ${year} ist noch nichts gebucht</h2><p>Sobald Mieten und Kosten für dieses Haus gebucht sind, stehen sie hier in der richtigen Zeile.</p></div>`}
 ${form.left.length||loose.length||cheap.length?`<div class="card"><h2>Bitte selbst prüfen</h2><p class="muted">Diese Beträge sind oben nicht enthalten.</p>${form.left.map(l=>`<div class="tip"><div><strong>${esc(l.title)}</strong><small>${esc(l.text)}</small></div><b class="tip-sum">${euro(l.amount)}</b>${plainButton('formEntries:'+l.key,'Buchungen')}</div>`).join('')}${loose.length?`<div class="tip"><div><strong>Ohne Haus gebucht</strong><small>Gehören diese Kosten zu einem deiner Häuser, wähle es in der Buchung aus.</small></div><b class="tip-sum">${euro(sums(loose).cost)}</b>${plainButton('formEntries:loose','Buchungen')}</div>`:''}${cheap.map(c=>`<div class="tip"><div><strong>Günstige Miete: ${esc(unitLabel(c['Wohnungs-ID']))}</strong><small>Die Miete liegt unter ${percent(rentalRules.relatives.full_from*100)} der üblichen Miete. Dann darfst du vielleicht nicht alle Kosten abziehen${line('reduced_rent')?`, siehe ${line('reduced_rent')}`:''}.</small></div><span></span>${plainButton('marginOpen','Ansehen')}</div>`).join('')}</div>`:''}
 <p class="muted">Ein Klick auf einen Betrag kopiert ihn. Beträge sind auf volle Euro gerundet, zu deinen Gunsten. Es zählt das Jahr, in dem gezahlt wurde. Regelmäßige Zahlungen wie Mieten, die kurz vor oder nach dem Jahreswechsel kommen, können zum anderen Jahr gehören: <a href="${esc(rentalRules.sources.payment_date)}" target="_blank" rel="noopener noreferrer">§ 11 Einkommensteuergesetz</a>. Kautionen und Tilgung gehören nicht in das Formular. Läden, Büros, Ferienwohnungen und selbst genutzte Wohnungen haben eigene Zeilen und stehen hier noch nicht getrennt.${rules.source?` <a href="${esc(rules.source)}" target="_blank" rel="noopener noreferrer">Formular ${rules.year} ansehen</a>.`:''} Vergleiche jede Zeile, bevor du abschickst. Das ersetzt keine Steuerberatung.</p></div>`;
}
function printForm(){
 const house=formCurrent(),form=taxForm(house),rules=formRules(),joint=jointForm(house),line=key=>joint||!rules.lines[key]?'':String(rules.lines[key]),cell=n=>formAmount(n)+' €',group=key=>form.rows.filter(r=>r.group===key),last={income:['Summe der Einnahmen',form.income],costs:['Summe der Werbungskosten',form.costs]};
 const table=(title,key)=>letterTable({title,head:['Zeile','Bezeichnung','Betrag'],left:[1],rows:[...group(key).map(r=>[line(r.key),r.title,cell(r.amount)]),[line(key),...last[key].map((x,i)=>i?cell(x):x)]]});
 const detail=letterTable({title:'So kommen die Beträge zustande',head:['Zeile','Wofür','Betrag'],left:[1],rows:form.rows.flatMap(r=>r.lines.map(([text,sub,amount])=>[line(r.key),`${text}: ${sub}`,euro(amount)]))});
 const title=`${joint?'Werte für die Feststellungserklärung':'Anlage V'} ${year}, ${house.name}`,owner=houseShares(house).map(s=>s.name).join(', ');
 const hint=joint?'Werte für das ganze Haus, für die Feststellungserklärung. Zeilennummern sind dafür nicht hinterlegt.':rules.borrowed?`Zeilennummern aus dem Formular ${rules.year}. Das Formular ${year} ist noch nicht veröffentlicht.`:'';
 printPage(title,`<!doctype html><html lang="de"><meta charset="utf-8"><title>${esc(title)}</title><style>${LETTER_PRINT}</style><body><h1>${esc(title)}</h1><p>${esc(owner)}</p>${hint?`<p>${esc(hint)}</p>`:''}${table('Einnahmen','income')}${table('Werbungskosten','costs')}${letterTable({title:'Ergebnis',head:['Zeile','Bezeichnung','Betrag'],left:[1],rows:[[line('result'),form.result<0?'Verlust':'Überschuss',cell(form.result)],...(form.owners.length>1?form.owners.map(o=>[line('owners'),`${o.name}, ${percent(o.percent)}`,cell(o.amount)]):[])]})}${detail}<p>Erstellt mit ImmoSteuer am ${showDate(today())}. Bitte jede Zeile vor dem Abschicken prüfen.</p></body></html>`);
}
function formAction(key,value){
 if(key==='formCalc'){formOpen=formOpen===value?'':value;render();return true}
 if(key==='formPrint'){printForm();return true}
 if(key==='formCopy'){navigator.clipboard?.writeText(value).then(()=>notice(`${formAmount(Number(value))} € kopiert.`),()=>notice('Kopieren hat nicht geklappt. Markiere den Betrag und drücke Strg+C.'));return true}
 if(key!=='formEntries')return false;
 const house=formCurrent(),form=taxForm(house),row=[...form.rows,...form.left].find(r=>r.key===value);
 const entries=value==='loose'?data.entries.filter(e=>!e.object&&!e.planned&&!e.vehicleId&&e.kind==='Ausgabe'&&e.date.startsWith(year)&&(RUNNING_COSTS.includes(e.category)||e.category==='Schuldzinsen'||e.category===ASSET_COSTS)):row?.entries||[];
 openList('bookings','Buchungen',{only:{label:`${row?.title||'Ohne Haus gebucht'} ${year}`,ids:entries.map(e=>e.id)}});return true;
}

'use strict';
// Vermieter: eigene Daten, Häuser und Steuer. Jeder Vermieter gibt eine eigene Steuererklärung ab, deshalb rechnet die App je Vermieter.

const PROFILES=[{value:'offen',label:'Weiß ich nicht'},{value:'Private Vermietung (§ 21 EStG)',label:'Private Vermietung'},{value:'Gewerbliches Einzelunternehmen (§ 15 EStG)',label:'Gewerbe'},{value:'GmbH / andere Struktur',label:'GmbH oder andere Gesellschaft'}];
const FILING=[{value:'single',label:'Allein'},{value:'joint',label:'Zusammen mit Partner'}];
let shownOwner='';
const owners=()=>masterRows('Vermieter').map(row=>({id:row['Vermieter-ID'],name:row['Name / Firma'],row}));
const soleOwner=()=>{const list=owners();return list.length<2?list[0]?.id||'':null};
// Bei nur einem Vermieter gehört ihm alles. Bei mehreren zählt nur, was ausdrücklich zugeordnet ist.
const houseOwner=house=>soleOwner()??(owners().some(o=>o.id===house.ownerId)?house.ownerId:'');
// Gemeinsames Haus: Anteile in Prozent. Ohne Anteile gehört es einem Vermieter ganz. Fehlen Prozente, gehören sie jemandem, der hier nicht angelegt ist.
function houseShares(house){
 const list=owners(),shared=list.filter(o=>Number(house.shares?.[o.id])>0).map(o=>({...o,percent:Number(house.shares[o.id])}));
 if(shared.length)return shared;
 const key=houseOwner(house);return list.filter(o=>o.id===key).map(o=>({...o,percent:100}));
}
const ownerShare=(house,key)=>owners().length?(houseShares(house).find(s=>s.id===key)?.percent||0)/100:key?0:1;
// Was in der App keinem Vermieter zugeordnet ist. Drei Drittel dürfen 99,99 % ergeben.
const restShare=house=>{const rest=100-houseShares(house).reduce((n,s)=>n+s.percent,0);return rest>.05?rest:0};
const sharedHouse=house=>houseShares(house).length>1||restShare(house)>0&&houseShares(house).length>0;
const shareNote=share=>share<1?`, dein Anteil ${percent(share*100)}`:'';
const vehicleOwner=vehicle=>soleOwner()??(vehicle?.ownerId||'');
function entryOwner(entry){
 const sole=soleOwner();if(sole!==null)return sole;
 const house=data.objects.find(o=>o.id===entry.object);
 return house?houseOwner(house):entry.ownerId||vehicleOwner(data.vehicles.find(v=>v.id===entry.vehicleId));
}
function entryShare(entry,key){const house=data.objects.find(o=>o.id===entry.object);return house?ownerShare(house,key):entryOwner(entry)===key?1:0}
const currentOwner=()=>owners().some(o=>o.id===shownOwner)?shownOwner:owners()[0]?.id||'';
const ownerHouses=key=>data.objects.filter(o=>ownerShare(o,key)>0);
const ownerTax=key=>data.ownerTax?.[key]||{};
// Vor der Steuer je Vermieter gab es eine Einordnung für alle. Sie gilt weiter, bis jemand etwas anderes wählt.
const ownerProfile=key=>ownerTax(key).profile||data.profile||'offen';
function setOwnerTax(key,values){
 data.ownerTax||={};data.ownerTax[key]={...ownerTax(key),...values};
 if(values.profile&&soleOwner()!==null)data.profile=values.profile;
}
const ownerPicker=()=>owners().length>1?`<label class="year-pick">Vermieter <select id="ownerPick">${opts(owners().map(o=>({value:o.id,label:o.name})),currentOwner())}</select></label>`:'';
function bindOwnerPicker(){const select=$('#ownerPick');if(select)select.onchange=()=>{shownOwner=select.value;render()}}

// Tarif des Jahres. Für ein Jahr ohne eigenen Tarif gilt der letzte bekannte.
function incomeTax(income,joint,y=year){
 const table=globalThis.ImmoTaxTariffs,known=Object.keys(table).sort(),[free,second,third,a,b,c,d,e]=table[y]||table[known.at(-1)];
 const single=amount=>{
  const x=Math.floor(Math.max(0,amount));if(x<=free)return 0;
  if(x<=second){const part=(x-free)/10000;return Math.floor((a*part+1400)*part)}
  if(x<=third){const part=(x-second)/10000;return Math.floor((b*part+2397)*part+c)}
  return Math.floor(x<=277825?.42*x-d:.45*x-e);
 };
 return joint?2*single(income/2):single(income);
}
// Vorsichtig gerechnet: So viel weniger Steuer fällt an, wenn der Betrag vom angegebenen Einkommen noch abgeht. Ohne Einkommen keine Zahl.
function taxSaving(key,amount,y=year){
 const {income,filing}=ownerTax(key);if(!income||!(amount>0)||ownerProfile(key).startsWith('GmbH'))return null;
 return incomeTax(income,filing==='joint',y)-incomeTax(Math.max(0,income-amount),filing==='joint',y);
}
const aboutEuro=n=>'etwa '+roundEuro(Math.round(n/10)*10);

const ownerAddress=row=>[row['Straße und Hausnummer'],[row.PLZ,row.Ort].filter(Boolean).join(' ')].filter(Boolean).join(', ');
const incomeText=key=>{const {income,filing}=ownerTax(key);return income?`${roundEuro(income)}, ${filing==='joint'?'zusammen mit Partner':'allein'}`:''};
function ownersMarkup(){
 if(!letsProperty()&&!owners().length)return '';
 const list=owners(),free=list.length>1?data.objects.filter(o=>!houseOwner(o)):[];
 const rows=list.map(o=>{const houses=ownerHouses(o.id).length;return settingsRow(o.name||'Ohne Namen',[ownerAddress(o.row)||'Anschrift fehlt',houses===1?'1 Haus':houses+' Häuser',incomeText(o.id)?'Einkommen '+incomeText(o.id):'Einkommen noch offen'].join(' · '),plainButton('ownerEdit:'+o.id,'Bearbeiten'))});
 return `<div class="card">${heading('Vermieter',btn('ownerNew','+ Vermieter',!list.length))}<p class="muted">Name und Anschrift stehen in deinen Schreiben. Hat ein Haus einen anderen Vermieter, lege ihn hier an: Jeder hat seine eigene Steuer.</p><ol>${rows.join('')}</ol>${free.length?`<p class="note caution">Noch keinem Vermieter zugeordnet: ${free.map(o=>esc(o.name)).join(', ')}. Öffne einen Vermieter und wähle seine Häuser aus.</p>`:''}</div>`;
}
function profileSettings(){
 C.innerHTML=`<div class="setup">${ownersMarkup()}${audienceSettings()}</div>`;
 bindAudienceSettings();
}
const OWNER_FIELDS=[['Name / Firma','Name oder Firma'],['Straße und Hausnummer','Straße und Hausnummer'],['PLZ','PLZ'],['Ort','Ort'],['E-Mail','E-Mail (optional)'],['Telefon','Telefon (optional)'],['Steuernummer (optional)','Steuernummer (optional)'],['USt-IdNr. (optional)','USt-IdNr. (optional)']];
function ownerUI(key){
 const old=owners().find(o=>o.id===key),row=old?.row||{},tax=old?ownerTax(key):{},several=owners().length+(old?0:1)>1,label=(title,hint)=>`<label>${title}${hint?`<small>${hint}</small>`:''}`;
 const houses=several&&data.objects.length?`<fieldset class="wide"><legend>Diese Häuser gehören dazu</legend>${data.objects.map((o,i)=>sharedHouse(o)?`<p class="muted">${esc(o.name)}: gemeinsames Haus, Anteile auf der Seite des Hauses ändern</p>`:`<label class="ai-check"><input type="checkbox" name="house${i}" ${old&&houseOwner(o)===key?'checked':''}> ${esc(o.name)}</label>`).join('')}</fieldset>`:'';
 modal(old?'Vermieter bearbeiten':'Vermieter hinzufügen',`<div class="fields">${OWNER_FIELDS.map(([name,title],i)=>`<div>${label(title)}</label><input name="field${i}" value="${esc(row[name]||'')}" ${i?'':'required'}></div>`).join('')}${houses}</div>
 <h3>Steuer</h3><div class="fields"><div>${label('So werden die Mieten versteuert','Steht im letzten Steuerbescheid')}</label><select name="profile">${opts(PROFILES,old?ownerProfile(key):'offen')}</select></div><div>${label('Steuererklärung','Allein oder mit Ehe- oder Lebenspartner')}</label><select name="filing">${opts(FILING,tax.filing||'single')}</select></div><div>${label('Zu versteuerndes Einkommen in €','Die Zeile heißt im Steuerbescheid genauso')}</label><input name="income" type="number" min="0" step="1" value="${esc(tax.income||'')}"></div></div>`,f=>{
  const values=Object.fromEntries(OWNER_FIELDS.map(([name],i)=>[name,String(f.get('field'+i)||'').trim()]));
  if(!values['Name / Firma']){notice('Bitte den Namen eintragen.');return false}
  // Mit dem zweiten Vermieter muss feststehen, was bisher dem ersten gehörte.
  const first=soleOwner(),target=old?key:id();
  if(!old&&first)for(const o of data.objects)if(!o.ownerId)setHouseOwner(o,first);
  if(old)Object.assign(row,values);else masterRows('Vermieter').push({'Vermieter-ID':target,Typ:'',...values});
  if(houses)data.objects.forEach((o,i)=>{if(sharedHouse(o))return;if(f.get('house'+i))setHouseOwner(o,target);else if(o.ownerId===target)setHouseOwner(o,'')});
  else if(soleOwner()===target)for(const o of data.objects)if(!sharedHouse(o))setHouseOwner(o,target);
  setOwnerTax(target,{profile:f.get('profile'),filing:f.get('filing'),income:amountOf(f.get('income'))});
 },old&&owners().length>1?plainButton('ownerDelete:'+key,'Löschen','danger'):'');
}
function setHouseOwner(house,key){delete house.shares;delete house.spouses;house.ownerId=key;houseRowForWrite(house)['Vermieter-ID']=key}
const ownersText=house=>{const list=houseShares(house),rest=restShare(house);return !list.length?'Noch keinem Vermieter zugeordnet':!sharedHouse(house)?list[0].name:[...list.map(s=>`${s.name} ${percent(s.percent)}`),rest?`weitere Eigentümer ${percent(rest)}`:''].filter(Boolean).join(', ')};
const OWNERSHIP=[{value:'each',label:'Jeder gibt eine eigene Steuererklärung ab'},{value:'spouses',label:'Wir sind verheiratet oder verpartnert und geben eine gemeinsame ab'}];
function sharesUI(key){
 const house=data.objects.find(o=>o.id===key);if(!house)return;
 if(!owners().length)return notice('Trag zuerst den Vermieter ein.');
 const now=Object.fromEntries(houseShares(house).map(s=>[s.id,s.percent]));
 modal('Eigentümer: '+esc(house.name),`<p class="muted">Wie viel gehört wem? Die Anteile stehen im Grundbuch. Gehört ein Teil jemandem, der die App nicht nutzt, trag nur deinen Anteil ein.</p><div class="fields">${owners().map((o,i)=>`<div><label>${esc(o.name||'Ohne Namen')}, Anteil in %</label><input name="share${i}" type="number" min="0" max="100" step="any" value="${esc(now[o.id]??'')}"></div>`).join('')}<div class="wide"><label>Steuererklärung bei mehreren Eigentümern</label><select name="ownership">${opts(OWNERSHIP,house.spouses?'spouses':'each')}</select></div></div><p class="muted">Fehlt jemand in der Liste? Lege die Person unter <b>Einstellungen → Mein Profil</b> mit <b>+ Vermieter</b> an.</p>`,f=>{
  const list=owners().map((o,i)=>[o.id,Number(f.get('share'+i))||0]).filter(([,n])=>n>0),sum=list.reduce((n,[,x])=>n+x,0);
  if(!list.length){notice('Bitte mindestens einen Anteil eintragen.');return false}
  if(sum>100.05){notice(`Die Anteile ergeben zusammen ${percent(sum)}. Es dürfen höchstens 100 % sein.`);return false}
  setHouseOwner(house,[...list].sort((a,b)=>b[1]-a[1])[0][0]);
  if(list.length>1||sum<99.95)house.shares=Object.fromEntries(list);
  if(f.get('ownership')==='spouses'&&list.length>1&&sum>=99.95)house.spouses=true;
 });
}
function deleteOwner(key){
 if(ownerHouses(key).length)return notice('Diesem Vermieter gehören noch Häuser. Ordne sie zuerst einem anderen zu.');
 const vehicles=(data.vehicles||[]).filter(v=>v.ownerId===key).length,entries=data.entries.filter(e=>!e.object&&e.ownerId===key).length;
 if(vehicles||entries)return notice(`Diesem Vermieter sind noch ${[vehicles&&(vehicles===1?'ein Fahrzeug':vehicles+' Fahrzeuge'),entries&&(entries===1?'eine Buchung ohne Objekt':entries+' Buchungen ohne Objekt')].filter(Boolean).join(' und ')} zugeordnet. Ordne sie zuerst einem anderen zu.`);
 if(!confirm('Diesen Vermieter löschen?'))return;
 data.master['Vermieter']=masterRows('Vermieter').filter(r=>r['Vermieter-ID']!==key);if(data.ownerTax)delete data.ownerTax[key];
 $('#modal').close();save();render();
}

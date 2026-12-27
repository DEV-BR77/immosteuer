'use strict';
// Häuser und Wohnungen.

function objectsUI(){
 const es=runningEntries(yearView()),rows=data.objects.map(o=>({...o,...sums(es.filter(e=>e.object===o.id))}));
 pageActions(btn('addobj','+ Haus hinzufügen',true));
 C.innerHTML=`<div class="card">${listMarkup('objects','Haus oder Wohnung suchen')}<p class="muted" style="margin-bottom:0">Einnahmen und Ausgaben aus deinen Buchungen ${year}, ohne Zinsen und Tilgung.</p></div>`;
 mountList('objects',{rows,noun:`Häuser · ${rows.reduce((n,o)=>n+o.units.length,0)} Wohnungen`,empty:'Noch kein Haus angelegt.',search:o=>o.units.join(' '),columns:[
  {key:'name',label:'Haus',value:o=>o.name,html:o=>plainButton('houseOpen:'+o.id,o.name,'linklike')},{key:'units',label:'Wohnungen',num:true,value:o=>o.units.length},
  moneyColumn('inc','Einnahmen',o=>o.inc),moneyColumn('cost','Ausgaben',o=>o.cost),moneyColumn('balance','Überschuss',o=>o.inc-o.cost)],
  actions:o=>plainButton('houseOpen:'+o.id,'Bearbeiten')+plainButton('unit:'+o.id,'+ Wohnung'),sort:'name'});
}

function createHouse(title,ownerId){
 const house={id:id(),name:title,units:[],ownerId};data.objects.push(house);masterRows('Häuser').push({'Haus-ID':house.id,'Vermieter-ID':ownerId,Bezeichnung:title});return house;
}
function addHouse(){
 const owners=masterRows('Vermieter');
 modal('Haus hinzufügen',`<div class="fields">${input('name','Bezeichnung, z. B. Lindenstraße 8')}${owners.length>1?`<div><label>Vermieter</label><select name="owner">${opts(owners.map(x=>({value:x['Vermieter-ID'],label:x['Name / Firma']})))}</select></div>`:''}</div>`,f=>{
  const title=f.get('name').trim(),ownerId=f.get('owner')||owners[0]?.['Vermieter-ID']||'';
  if(!title||data.objects.some(o=>o.name===title)){notice('Bitte eine eigene Bezeichnung für dieses Haus eingeben.');return false}
  openHouse(createHouse(title,ownerId).id);
 });
}
// Ohne feste Hausangabe lässt sich das Haus auswählen oder gleich mit anlegen.
function addUnit(objectId){
 const fixed=data.objects.find(o=>o.id===objectId),suggested=data.objects.find(o=>!o.units.length)||data.objects[0];
 const choice=fixed?'':`${data.objects.length?`<div><label>Haus</label><select name="house" id="unitHouse">${opts([...data.objects.map(o=>({value:o.id,label:o.name})),{value:'',label:'Neues Haus anlegen'}],suggested.id)}</select></div>`:''}<div id="newHouse" ${data.objects.length?'hidden':''}><label>Neues Haus, z. B. Lindenstraße 8</label><input name="newHouse"></div>`;
 modal(fixed?'Wohnung hinzufügen: '+esc(fixed.name):'Wohnung hinzufügen',`<div class="fields">${choice}${input('unit','Wohnung, z. B. Erdgeschoss links')}</div>`,f=>{
  const title=f.get('unit').trim(),houseName=(f.get('newHouse')||'').trim();let house=fixed||data.objects.find(o=>o.id===f.get('house'));
  if(!title||house?.units.includes(title)){notice('Bitte eine eigene Bezeichnung für diese Wohnung eingeben.');return false}
  if(!house){
   if(!houseName||data.objects.some(o=>o.name===houseName)){notice('Bitte eine eigene Bezeichnung für das neue Haus eingeben.');return false}
   house=createHouse(houseName,masterRows('Vermieter')[0]?.['Vermieter-ID']||'');
  }
  house.units.push(title);masterRows('Wohnungen').push({'Wohnungs-ID':id(),'Haus-ID':house.id,Bezeichnung:title});
 });
 const select=$('#unitHouse');if(!fixed&&data.objects.length)select.onchange=()=>{$('#newHouse').hidden=!!select.value};
}
function unitNumbers(key){
 const house=data.objects.find(o=>o.id===key);if(!house)return;
 const es=runningEntries(yearView()).filter(e=>e.object===key),row=(title,list)=>{const s=sums(list);return `<tr><td>${esc(title)}</td><td class="num">${euro(s.inc)}</td><td class="num">${euro(s.cost)}</td><td class="num">${euro(s.inc-s.cost)}</td></tr>`};
 infoDialog(`${house.name}: Zahlen je Wohnung ${year}`,`<div class="tablewrap"><table><thead><tr><th>Wohnung</th><th class="num">Einnahmen</th><th class="num">Ausgaben</th><th class="num">Überschuss</th></tr></thead><tbody>${house.units.map(u=>row(u,es.filter(e=>e.unit===u))).join('')}${row('Ganzes Haus',es.filter(e=>!e.unit))}</tbody></table></div>`);
}

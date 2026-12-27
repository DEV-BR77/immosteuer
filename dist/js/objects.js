'use strict';
// Häuser und Wohnungen.

function objectTable(es){return `<div class="tablewrap"><table><thead><tr><th>Objekt</th><th>Einheiten</th><th class="num">Einnahmen</th><th class="num">Erfasste Kosten</th><th class="num">Zahlungssaldo</th></tr></thead><tbody>${data.objects.map(o=>{let s=sums(es.filter(e=>e.object===o.id));return `<tr><td><strong>${esc(o.name)}</strong></td><td>${o.units.length}</td><td class="num">${euro(s.inc)}</td><td class="num">${euro(s.cost)}</td><td class="num up">${euro(s.inc-s.cost)}</td></tr>`}).join('')}${es.some(e=>!data.objects.some(o=>o.id===e.object))?(()=>{const s=sums(es.filter(e=>!data.objects.some(o=>o.id===e.object)));return `<tr><td>Übergreifend (z. B. Fahrzeuge)</td><td>–</td><td class="num">${euro(s.inc)}</td><td class="num">${euro(s.cost)}</td><td class="num">${euro(s.inc-s.cost)}</td></tr>`})():''}</tbody></table></div>`}

function objectsUI(){let es=list(),rows=data.objects.map(o=>({...o,...sums(es.filter(e=>e.object===o.id))}));rows.sort((a,b)=>sortValue(objectSort.key==='units'?a.units.length:objectSort.key==='balance'?a.inc-a.cost:a[objectSort.key],objectSort.key==='units'?b.units.length:objectSort.key==='balance'?b.inc-b.cost:b[objectSort.key],objectSort.dir));C.innerHTML=`<div class="card">${heading('Immobilienbestand',btn('addobj','+ Haus hinzufügen',true))}<div class="table-meta">${rows.length} Häuser · ${data.objects.reduce((a,o)=>a+o.units.length,0)} Wohnungen · Steuerjahr ${year}</div><div class="tablewrap"><table><thead><tr>${sortHead('Objekt','name',objectSort,'objects')}${sortHead('Wohnungen','units',objectSort,'objects')}${sortHead('Einnahmen','inc',objectSort,'objects')}${sortHead('Erfasste Kosten','cost',objectSort,'objects')}${sortHead('Zahlungssaldo','balance',objectSort,'objects')}<th>Aktionen</th></tr></thead><tbody>${rows.map(o=>`<tr><td>${plainButton('houseOpen:'+o.id,o.name,'linklike')}</td><td>${o.units.length}</td><td>${euro(o.inc)}</td><td>${euro(o.cost)}</td><td class="up">${euro(o.inc-o.cost)}</td><td><div class="row-actions">${plainButton('houseOpen:'+o.id,'Bearbeiten')} ${plainButton('unit:'+o.id,'+ Wohnung')}</div></td></tr>`).join('')}</tbody></table>${rows.length?'':'<div class="empty">Keine Häuser erfasst.</div>'}</div><p class="muted" style="margin-bottom:0">Hauskosten werden nicht automatisch auf Wohnungen umgelegt. Zahlungssaldo ist kein steuerlicher Gewinn.</p></div>`}
function showObjectDetail(id){const o=data.objects.find(x=>x.id===id);if(!o)return;let es=list().filter(e=>e.object===id);$('#modalcontent').innerHTML=`<div class="toolbar"><div><h2 style="margin:0">${esc(o.name)}</h2><p class="muted">${o.units.length} Wohnungen · ${year}</p></div><button id="detailClose" type="button" aria-label="Schließen">× Schließen</button></div><div class="tablewrap"><table><thead><tr><th>Wohnung</th><th class="num">Einnahmen</th><th class="num">Kosten erfasst</th><th class="num">Saldo</th></tr></thead><tbody>${o.units.map(u=>{let d=sums(es.filter(e=>e.unit===u));return `<tr><td>${esc(u)}</td><td class="num">${euro(d.inc)}</td><td class="num">${euro(d.cost)}</td><td class="num">${euro(d.inc-d.cost)}</td></tr>`}).join('')}</tbody></table></div><p class="muted">Gebäudekosten ohne Wohnungszuordnung: ${euro(sums(es.filter(e=>!e.unit)).cost)}. ${year==='2027'&&data.demoVersion===2?'Musterplanung.':''}</p><div class="actions"><button id="detailAdd" type="button" class="primary">+ Wohnung hinzufügen</button></div>`;$('#modalform').onsubmit=e=>e.preventDefault();$('#modal').classList.add('wide-dialog');$('#detailClose').onclick=()=>$('#modal').close();$('#detailAdd').onclick=()=>{$('#modal').close();act('unit:'+id)};$('#modal').showModal()}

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

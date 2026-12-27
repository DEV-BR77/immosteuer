'use strict';
// Stammdaten und Verträge.

const masterTabs=['Vermieter','Häuser','Wohnungen','Mieter','Mietverträge','Vertragspartner','Fahrzeuge','Lieferanten'];
let masterTab='Vermieter';
const masterFields={
 'Mieter':['Mieter-ID','Vorname','Nachname / Firma','E-Mail','Telefon','Korrespondenzadresse'],
 'Mietverträge':['Vertrag-ID','Wohnungs-ID','Mietbeginn','Mietende (optional)','Kaltmiete EUR','Nebenkosten EUR','Kaution EUR'],
 'Vertragspartner':['Vertrag-ID','Mieter-ID','Rolle'],
 'Lieferanten':['Lieferanten-ID','Name / Firma','Straße und Hausnummer','PLZ','Ort','E-Mail','Telefon']
};
const masterRows=k=>data.master[k]||(data.master[k]=[]);
function allUnitRefs(){const rows=masterRows('Wohnungen');for(const o of data.objects)for(const unit of o.units)if(!rows.some(r=>r['Haus-ID']===o.id&&r.Bezeichnung===unit))rows.push({'Wohnungs-ID':id(),'Haus-ID':o.id,Bezeichnung:unit});return rows.filter(r=>data.objects.some(o=>o.id===r['Haus-ID']&&o.units.includes(r.Bezeichnung)))}
// Verweise lesbar anzeigen; die technischen IDs bleiben im Hintergrund.
const tenantName=key=>{const t=masterRows('Mieter').find(x=>x['Mieter-ID']===key);return t?[t.Vorname,t['Nachname / Firma']].filter(Boolean).join(' '):key};
const unitLabel=key=>{const u=masterRows('Wohnungen').find(x=>x['Wohnungs-ID']===key);return u?name(u['Haus-ID'])+' / '+u.Bezeichnung:key};
const contractLabel=key=>{const c=masterRows('Mietverträge').find(x=>x['Vertrag-ID']===key);return c?unitLabel(c['Wohnungs-ID'])+' ab '+showDate(c.Mietbeginn):key};
const MASTER_REFS={'Vermieter-ID':key=>masterRows('Vermieter').find(x=>x['Vermieter-ID']===key)?.['Name / Firma']||key,'Haus-ID':key=>name(key),'Wohnungs-ID':unitLabel,'Vertrag-ID':contractLabel,'Mieter-ID':tenantName};
const MASTER_LABELS={'Vermieter-ID':'Vermieter','Haus-ID':'Haus','Wohnungs-ID':'Wohnung','Vertrag-ID':'Mietvertrag','Mieter-ID':'Mieter'};
const MASTER_SINGULAR={'Mietverträge':'Mietvertrag','Lieferanten':'Lieferant'};
const masterLabel=k=>MASTER_LABELS[k]||k;
// Mieter und Wohnung hängen über den Mietvertrag zusammen; hier wird er beim Mieter gleich mit angelegt.
const today=()=>new Date().toLocaleDateString('sv');
const contractEnded=c=>!!c['Mietende (optional)']&&c['Mietende (optional)']<today();
const tenantContracts=key=>{const ids=masterRows('Vertragspartner').filter(p=>p['Mieter-ID']===key).map(p=>p['Vertrag-ID']);return masterRows('Mietverträge').filter(c=>ids.includes(c['Vertrag-ID']))};
const tenantHomes=key=>tenantContracts(key).filter(c=>!contractEnded(c)).map(c=>unitLabel(c['Wohnungs-ID'])).join(', ');
function tenantHomeFields(key){
 const homes=key?tenantHomes(key):'';if(homes)return `<div><label>Wohnung</label><p>${esc(homes)}</p></div>`;
 const units=allUnitRefs();if(!units.length)return '<p class="muted">Haus und Wohnung kannst du zuordnen, sobald eine Wohnung angelegt ist.</p>';
 return `<div><label>Haus und Wohnung</label><select name="home" id="tenantHome">${opts([{value:'',label:'Noch keine Wohnung'},...units.map(u=>({value:u['Wohnungs-ID'],label:unitLabel(u['Wohnungs-ID'])}))],'')}</select></div><div class="home-field" hidden><label>Mietbeginn</label><input name="homeStart" type="date"></div><div class="home-field" hidden><label>Kaltmiete EUR</label><input name="homeRent" type="number" min="0" step="0.01"></div><div class="home-field" hidden><label>Nebenkosten EUR</label><input name="homeCosts" type="number" min="0" step="0.01"></div>`;
}
function bindTenantHome(){const select=$('#tenantHome');if(select)select.onchange=()=>document.querySelectorAll('.home-field').forEach(x=>{x.hidden=!select.value})}
// Gibt false zurück, wenn noch etwas fehlt. Wohnt dort schon jemand, wird der Mieter auf Wunsch Mitmieter im selben Vertrag.
function assignHome(tenantId,label,f){
 const unit=f.get('home');if(!unit)return true;
 const amount=k=>f.get(k)?Number(f.get(k)):null,start=f.get('homeStart');
 const current=masterRows('Mietverträge').find(c=>c['Wohnungs-ID']===unit&&(!c['Mietende (optional)']||c['Mietende (optional)']>=(start||today())));
 if(current){
  const others=masterRows('Vertragspartner').filter(p=>p['Vertrag-ID']===current['Vertrag-ID']).map(p=>tenantName(p['Mieter-ID'])).join(', ');
  if(!others||confirm(`Für diese Wohnung gibt es schon einen Mietvertrag mit ${others}. ${label} als weiteren Mieter in diesen Vertrag aufnehmen? Beginn und Miete bleiben, wie sie dort stehen.`)){masterRows('Vertragspartner').push({'Vertrag-ID':current['Vertrag-ID'],'Mieter-ID':tenantId,Rolle:others?'Mitmieter':'Hauptmieter'});return true}
  notice('Bei einem Mieterwechsel zuerst im alten Mietvertrag das Mietende eintragen.');return false;
 }
 if(!start){notice('Bitte den Mietbeginn eintragen.');return false}
 const contract={'Vertrag-ID':id(),'Wohnungs-ID':unit,Mietbeginn:start,'Mietende (optional)':'','Kaltmiete EUR':amount('homeRent'),'Nebenkosten EUR':amount('homeCosts'),'Kaution EUR':null};
 masterRows('Mietverträge').push(contract);masterRows('Vertragspartner').push({'Vertrag-ID':contract['Vertrag-ID'],'Mieter-ID':tenantId,Rolle:'Hauptmieter'});return true;
}
function editMaster(tab,idx){const keys=masterFields[tab];if(!keys)return notice('Diese Stammdaten werden in der Objekt- oder Fahrzeugverwaltung bearbeitet.');if(tab==='Mietverträge'&&idx<0&&!data.objects.some(o=>o.units.length))return notice('Bitte zuerst ein Haus mit Wohnung anlegen.');const rows=masterRows(tab),old=rows[idx]||{},unitRefs=tab==='Mietverträge'?allUnitRefs():[];
 const fields=keys.map((k,i)=>{const label=esc(masterLabel(k)),v=old[k]??'';let options=null;if(tab==='Mietverträge'&&k==='Wohnungs-ID')options=unitRefs.map(x=>({value:x['Wohnungs-ID'],label:name(x['Haus-ID'])+' / '+x.Bezeichnung}));if(tab==='Vertragspartner'&&k==='Mieter-ID')options=masterRows('Mieter').map(x=>({value:x['Mieter-ID'],label:[x.Vorname,x['Nachname / Firma']].filter(Boolean).join(' ')}));if(tab==='Vertragspartner'&&k==='Vertrag-ID')options=masterRows('Mietverträge').map(x=>({value:x['Vertrag-ID'],label:contractLabel(x['Vertrag-ID'])}));if(options)return `<div><label>${label}</label><select name="field${i}" required>${opts([{value:'',label:'Bitte wählen'},...options],v)}</select></div>`;if(i===0&&tab!=='Vertragspartner')return `<input type="hidden" name="field${i}" value="${esc(v||id())}">`;return `<div><label>${label}</label><input name="field${i}" value="${esc(v)}" type="${/Mietbeginn|Mietende/.test(k)?'date':k.endsWith('EUR')?'number':'text'}" ${k.endsWith('EUR')?'min="0" step="0.01"':''} ${['Name / Firma','Nachname / Firma','Mietbeginn'].includes(k)?'required':''}></div>`}).join('');
 modal((MASTER_SINGULAR[tab]||tab)+(idx<0?' hinzufügen':' bearbeiten'),'<div class="fields">'+fields+(tab==='Mietverträge'&&idx<0&&masterRows('Mieter').length?`<div><label>Mieter</label><select name="tenant" required>${opts([{value:'',label:'Bitte wählen'},...masterRows('Mieter').map(x=>({value:x['Mieter-ID'],label:tenantName(x['Mieter-ID'])}))],'')}</select></div>`:'')+(tab==='Mietverträge'?`<div><label>Miete fällig am <small>Tag im Monat, meist der dritte</small></label><input name="dueDay" type="number" min="1" max="28" value="${esc(old.Mietfällig||DUE_DAY)}"></div>${idx>=0?`<div><label>Neue Miete gilt ab <small>Nur bei einer Mieterhöhung. Bei einem Tippfehler leer lassen</small></label><input name="rentFrom" type="date" max="${today()}"></div>`:''}`:'')+(tab==='Mieter'?tenantHomeFields(old['Mieter-ID']):'')+'</div>',f=>{const x=Object.fromEntries(keys.map((k,i)=>[k,k.endsWith('EUR')?(f.get('field'+i)===''?null:Number(f.get('field'+i))):f.get('field'+i)]));if(tab==='Mietverträge'&&x['Mietende (optional)']&&x['Mietende (optional)']<x.Mietbeginn){notice('Mietende liegt vor Mietbeginn.');return false}if(tab==='Mietverträge'){x.Mietfällig=Number(f.get('dueDay'))||DUE_DAY;const from=f.get('rentFrom');if(from&&from<=x.Mietbeginn){notice('Die neue Miete muss nach dem Mietbeginn gelten.');return false}changeRent(x,old,from)}if(tab==='Vertragspartner'&&rows.some((r,i)=>i!==idx&&r['Vertrag-ID']===x['Vertrag-ID']&&r['Mieter-ID']===x['Mieter-ID'])){notice('Zuordnung bereits vorhanden.');return false}if(tab==='Mieter'&&!assignHome(x['Mieter-ID'],[x.Vorname,x['Nachname / Firma']].filter(Boolean).join(' '),f))return false;if(idx<0)rows.push(x);else rows[idx]={...old,...x};if(f.get('tenant'))masterRows('Vertragspartner').push({'Vertrag-ID':x['Vertrag-ID'],'Mieter-ID':f.get('tenant'),Rolle:'Hauptmieter'})});if(tab==='Mieter')bindTenantHome()
}
function activeContract(object,unit,month){
 const u=masterRows('Wohnungen').find(r=>r['Haus-ID']===object&&r.Bezeichnung===unit);if(!u)return null;
 const matches=masterRows('Mietverträge').filter(r=>r['Wohnungs-ID']===u['Wohnungs-ID']&&r.Mietbeginn.slice(0,7)<=month&&(!r['Mietende (optional)']||r['Mietende (optional)'].slice(0,7)>=month));if(matches.length!==1)return null;return matches[0]
}
function contractRecipient(contract){const ids=masterRows('Vertragspartner').filter(r=>r['Vertrag-ID']===contract['Vertrag-ID']).map(r=>r['Mieter-ID']);return masterRows('Mieter').filter(r=>ids.includes(r['Mieter-ID'])).map(r=>[r.Vorname,r['Nachname / Firma'],r.Korrespondenzadresse].filter(Boolean).join(' ')).join('; ')}
function ownerSender(object){const id=data.objects.find(x=>x.id===object)?.ownerId;const row=masterRows('Vermieter').find(x=>x['Vermieter-ID']===id);return row?[row['Name / Firma'],row['Straße und Hausnummer'],[row.PLZ,row.Ort].filter(Boolean).join(' ')].filter(Boolean).join(', '):''}
function masterColumn(k){
 const value=r=>MASTER_REFS[k]&&r[k]?MASTER_REFS[k](r[k]):r[k];
 if(/EUR$/.test(k))return {...moneyColumn(k,k.replace(/ EUR$/,''),value),text:r=>filled(r[k])?euro(r[k]):''};
 return /Mietbeginn|Mietende|datum$/i.test(k)?dateColumn(k,masterLabel(k),value):{key:k,label:masterLabel(k),value};
}
// Alle Tabellen, wie sie im Excel-Import heißen. Der übliche Weg führt über Häuser, Mieter und Mein Profil.
function masterDataUI(){
 pageActions('<span id="masterAdd"></span>'+btn('initialImport','Aus Excel übernehmen'));
 C.innerHTML=`<div class="card"><div class="master-choice"><select id="mastertab" aria-label="Was möchtest du sehen?">${opts(masterTabs,masterTab)}</select></div><div id="masterList"></div></div>`;
 const update=()=>{
  const rows=masterRows(masterTab),editable=!!masterFields[masterTab],keys=(masterFields[masterTab]||Object.keys(rows[0]||{})).slice(masterTab==='Vertragspartner'?0:1),columns=keys.map(masterColumn);
  if(!columns.length)columns.push({key:'name',label:'Name',value:()=>''});
  $('#masterAdd').innerHTML=editable?btn('masterNew','+ Neu',true):'';$('#masterList').innerHTML=listMarkup('master',masterTab+' durchsuchen');
  mountList('master',{rows,noun:masterTab,empty:'Hier ist noch nichts eingetragen.',columns,
   actions:editable?r=>btn('masterEdit:'+rows.indexOf(r),'Bearbeiten'):masterTab==='Vermieter'?r=>plainButton('ownerEdit:'+r['Vermieter-ID'],'Bearbeiten'):rows[0]?.['Haus-ID']?r=>plainButton('houseOpen:'+r['Haus-ID'],'Bearbeiten'):null,sort:columns[masterTab==='Mieter'?1:0].key});
 };
 $('#mastertab').onchange=e=>{masterTab=e.target.value;delete listStates.master;update()};update();
}
// Mieter mit Haus, Wohnung und Miete. Wer in mehreren Wohnungen wohnt, steht je Vertrag einmal da.
function tenantsUI(){
 const rows=masterRows('Mieter').flatMap(t=>{const contracts=tenantContracts(t['Mieter-ID']),open=contracts.filter(c=>!contractEnded(c));return (open.length?open:contracts.length?[contracts.at(-1)]:[null]).map(contract=>{const unit=contract&&masterRows('Wohnungen').find(u=>u['Wohnungs-ID']===contract['Wohnungs-ID']);return {t,contract,house:unit?.['Haus-ID']||'',unit:unit?.Bezeichnung||'',state:!contract?'Ohne Wohnung':contractEnded(contract)?'Ausgezogen':contract.Mietbeginn>today()?'Zieht noch ein':'Wohnt hier'}})});
 pageActions(btn('initialImport','Aus Excel übernehmen')+btn('tenantNew','+ Mieter',true));
 C.innerHTML=`<div class="card">${listMarkup('tenants','Mieter suchen')}</div>`;
 mountList('tenants',{rows,noun:'Mieter',empty:'Noch keine Mieter. Lege den ersten an, der Mietvertrag entsteht dabei von selbst.',filters:[objectFilter(r=>r.house),unitFilter(r=>r.unit),valueFilter('state','Stand',rows,r=>r.state)],search:r=>[r.t['E-Mail'],r.t.Telefon].join(' '),columns:[
  {key:'name',label:'Name',value:r=>r.t['Nachname / Firma']||'',text:r=>tenantName(r.t['Mieter-ID'])},{key:'object',label:'Objekt',value:r=>r.house?name(r.house):''},{key:'unit',label:'Wohnung',value:r=>r.unit},dateColumn('start','Seit',r=>r.contract?.Mietbeginn||''),
  {...moneyColumn('rent','Kaltmiete',r=>r.contract?.['Kaltmiete EUR']??0),text:r=>filled(r.contract?.['Kaltmiete EUR'])?euro(r.contract['Kaltmiete EUR']):''},{key:'state',label:'Stand',value:r=>r.state}],
  actions:r=>btn('tenantEdit:'+r.t['Mieter-ID'],'Bearbeiten')+(r.contract?btn('contractEdit:'+r.contract['Vertrag-ID'],'Mietvertrag'):''),sort:'name'});
}

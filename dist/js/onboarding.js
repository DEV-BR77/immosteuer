'use strict';
// Start der App: Demo oder eigene Daten, Umschalter und geführte Einrichtung.

const TILE_ICONS={
 demo:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 real:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 employed:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
 landlord:'<path d="M3 11l9-8 9 8M5 9.5V21h14V9.5M10 21v-6h4v6"/>',
 business:'<path d="M4 21V5l8-2v18M12 9h8v12M2 21h20M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2"/>',
 excel:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
 hand:'<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>'
};
const tileIcon=key=>`<svg class="tile-icon" viewBox="0 0 24 24" aria-hidden="true">${TILE_ICONS[key]}</svg>`;
const actionTile=(id,icon,title,text)=>`<button type="button" class="tile" id="${id}">${tileIcon(icon)}<strong>${title}</strong><span>${text}</span></button>`;

// Die Demo enthält nur Beispieldaten und braucht kein eigenes Passwort.
const DEMO_PASSWORD='immosteuer-demo',DEMO_OPEN='immosteuer-demo-open';
const SCREEN_OFFLINE='<div class="card" style="max-width:560px"><h2>ImmoSteuer ist nicht erreichbar</h2><p>Bitte start.cmd beenden und neu starten. Danach hier auf „Erneut versuchen“ klicken.</p><button type="button" class="primary" id="vaultRetry">Erneut versuchen</button></div>';
function blankFrame(title){sessionStorage.removeItem(DEMO_OPEN);$('#nav').innerHTML='';$('#subnav').innerHTML='';$('#section').textContent='';$('#title').textContent=title;$('#assistantQuick').hidden=true;$('#modeSwitch').hidden=true;$('#storeInfo').textContent='Lokal auf diesem Rechner'}
function offlineScreen(retry){C.innerHTML=SCREEN_OFFLINE;$('#vaultRetry').onclick=retry}

async function startScreen(){
 const demoWasOpen=sessionStorage.getItem(DEMO_OPEN);
 blankFrame('Willkommen');C.innerHTML='<p class="muted">ImmoSteuer wird geladen …</p>';
 let real,demo;try{[real,demo]=await Promise.all([localApi('/api/vault',undefined,FILE_TIMEOUT),localApi('/api/demo',undefined,FILE_TIMEOUT)])}catch{return offlineScreen(startScreen)}
 if(demoWasOpen&&demo.metadata)return openDemo();
 if(await resumeSession(real))return;
 if(real.metadata||browserVault())return vaultScreen();
 C.innerHTML=`<p class="lead">Wie möchtest du beginnen? Du kannst später jederzeit oben umschalten.</p><div class="tiles">${actionTile('startDemo','demo',demo.metadata?'Demo weiter ansehen':'Demo ansehen','Mit Beispieldaten alles ausprobieren. Ohne Passwort und getrennt von deinen eigenen Daten.')}${actionTile('startReal','real','Mit meinen Daten starten','Du legst ein Passwort fest. Danach führt dich die App Schritt für Schritt durch die Einrichtung.')}</div><p class="muted">Alles bleibt auf diesem Rechner. Vorabversion: Bitte noch nicht als einzige Ablage verwenden.</p>`;
 $('#startDemo').onclick=openDemo;$('#startReal').onclick=vaultScreen;
}
async function openDemo(){
 blankFrame('Demo');C.innerHTML='<p class="muted">Demo wird geöffnet …</p>';demoMode=true;
 try{
  const stored=await localApi('/api/demo',undefined,FILE_TIMEOUT),salt=stored.metadata?fromB64(stored.metadata.salt):crypto.getRandomValues(new Uint8Array(16)),key=await deriveVaultKey(DEMO_PASSWORD,salt);
  vaultRevision=stored.revision;
  if(stored.metadata){vaultSaved=await decryptedMetadata(stored.metadata,key);data=JSON.parse(vaultSaved);vaultKey=key;vaultSalt=salt;vaultSession++}
  else await replaceVault(makeDemo(),{},key,salt);
  sessionStorage.setItem(DEMO_OPEN,'1');go(startPage());refreshLegalMonitor();
 }catch(e){demoMode=false;sessionStorage.removeItem(DEMO_OPEN);vaultKey=null;console.error('Demo:',e);offlineScreen(startScreen)}
}
// Wechselt den Bestand. Offene Änderungen werden vorher gespeichert, danach ist der bisherige Bestand geschlossen.
function switchStore(toDemo){if(toDemo!==demoMode)return lockVault(toDemo?openDemo:vaultScreen)}
function renderStoreSwitch(){
 const box=$('#modeSwitch');box.hidden=false;
 box.innerHTML=[[true,'Demo'],[false,'Meine Daten']].map(([mode,label])=>`<button type="button" class="${mode===demoMode?'active':''}" aria-pressed="${mode===demoMode}">${label}</button>`).join('');
 [...box.querySelectorAll('button')].forEach((b,i)=>b.onclick=()=>switchStore(i===0));
 document.body?.classList[demoMode?'add':'remove']('demo-mode');
 $('#storeInfo').textContent=demoMode?'Demo mit Beispieldaten':'Meine Daten, verschlüsselt';
}
async function deleteDemo(){
 if(!confirm('Die Demo mit allen Änderungen darin löschen? Deine eigenen Daten bleiben unverändert.'))return;
 const remove=async()=>{try{await localApi('/api/demo/delete',{});notice('Demo gelöscht.')}catch(e){notice('Löschen fehlgeschlagen: '+e.message)}};
 if(!demoMode)return remove();
 await lockVault(async()=>{await remove();return startScreen()});
}
async function resetDemo(){
 if(!confirm('Demo auf die ursprünglichen Beispieldaten zurücksetzen? Deine eigenen Daten bleiben unverändert.'))return;
 try{await replaceVault(makeDemo());current=null;letterDraft='';go(startPage())}catch(e){notice('Zurücksetzen fehlgeschlagen: '+e.message)}
}
const demoSettings=()=>`<div class="card"><h2>Demo</h2><p>Du arbeitest mit Beispieldaten. Deine eigenen Daten sind davon getrennt.</p><p class="note caution">Die Demo ist nicht durch ein Passwort geschützt. Bitte keine echten Belege oder Namen eintragen.</p><div class="actions">${btn('storeReal','Zu meinen Daten wechseln',true)} ${btn('demoReset','Demo zurücksetzen')} ${btn('demoDelete','Demo löschen')}</div></div>`;

// Ältere Tresore konnten den Musterbestand enthalten. Er lässt sich in die Demo verschieben, damit „Meine Daten“ leer beginnt.
const holdsDemoData=()=>!demoMode&&data.demoVersion===2;
const demoLeftoverMarkup=()=>holdsDemoData()?`<div class="card" style="margin-bottom:17px"><h2>Hier liegen noch Beispieldaten</h2><p>Unter „Meine Daten“ ist noch der Musterbestand aus einer früheren Version gespeichert. Du kannst alles, was hier liegt, in die Demo verschieben und mit deinen eigenen Daten neu beginnen.</p>${btn('demoSplit','In die Demo verschieben',true)}</div>`:'';
async function moveToDemo(){
 if(!holdsDemoData())return;
 if(!confirm('Alle Buchungen, Häuser und Belege, die jetzt unter „Meine Daten“ liegen, in die Demo verschieben? Dort sind sie nicht mehr durch dein Passwort geschützt. „Meine Daten“ ist danach leer.'))return;
 try{
  await vaultQueue;if(vaultError)throw Error('Daten nicht vollständig gespeichert.');
  if((await localApi('/api/demo',undefined,FILE_TIMEOUT)).metadata)throw Error('Es gibt schon eine Demo. Bitte zuerst in den Einstellungen löschen.');
  const {backupConfig,...content}=data,snapshot=JSON.stringify(content),salt=crypto.getRandomValues(new Uint8Array(16)),key=await deriveVaultKey(DEMO_PASSWORD,salt),files={};
  for(const d of data.docs.filter(d=>!d.generated&&!d.demo)){const file=await fileOp('get',d.id);if(!file)throw Error('Belegdatei fehlt: '+d.name);files[d.id]={payload:await vaultEncrypt(await vaultDecrypt(file.payload,'archive:'+d.id),'archive:'+d.id,key)}}
  await localApi('/api/demo/replace',{revision:0,metadata:await encryptedMetadata(snapshot,key,salt),files},FILE_TIMEOUT);
  // Erst leeren, wenn die Demo nachweislich vollständig lesbar ist.
  const copy=await localApi('/api/demo',undefined,FILE_TIMEOUT);if(await decryptedMetadata(copy.metadata,key)!==snapshot)throw Error('Die Kopie ist nicht lesbar.');
  for(const id of Object.keys(files))await vaultDecrypt((await localApi('/api/demo/file/get',{key:id},FILE_TIMEOUT)).file.payload,'archive:'+id,key);
  const keep=Object.fromEntries(['audience','backupConfig','assistantPrefs','voicePrefs','voiceCorrections'].filter(k=>data[k]!==undefined).map(k=>[k,data[k]]));
  await replaceVault({...emptyPortfolio(),...keep});current=null;letterDraft='';go(startPage());notice('Verschoben. „Meine Daten“ ist jetzt leer.');
 }catch(e){notice('Nicht verschoben: '+e.message)}
}

// Geführte Einrichtung im eigenen Bestand.
function unitsWithoutContract(){const contracts=masterRows('Mietverträge'),units=masterRows('Wohnungen');return data.objects.flatMap(o=>o.units.map(u=>units.find(r=>r['Haus-ID']===o.id&&r.Bezeichnung===u)?.['Wohnungs-ID'])).filter(key=>!key||!contracts.some(c=>c['Wohnungs-ID']===key)).length}
const backupActive=()=>!!data.backupConfig?.directory&&data.backupConfig.hours>0;
function setupSteps(){
 const steps=[],add=(title,text,done,action,label)=>steps.push({title,text,done,action,label});
 if(letsProperty()){
  const units=data.objects.reduce((n,o)=>n+o.units.length,0);
  add('Vermieter','Wer vermietet? Name und Anschrift stehen später in deinen Schreiben.',masterRows('Vermieter').length>0,'stepOwner','Vermieter anlegen');
  add('Häuser','Jedes Haus einzeln, zum Beispiel „Lindenstraße 8“.',data.objects.length>0,'addobj','Haus anlegen');
  add('Wohnungen','Welche Wohnungen gibt es in den Häusern?',units>0&&data.objects.every(o=>o.units.length),'stepUnit','Wohnung anlegen');
  add('Mieter','Wer wohnt in den Wohnungen?',masterRows('Mieter').length>0,'stepTenant','Mieter anlegen');
  add('Mietverträge','Wohnung, Mieter, Beginn und Miete. Leere Wohnungen brauchen keinen Vertrag.',units>0&&unitsWithoutContract()===0,'stepContract','Mietvertrag anlegen');
 }
 if(data.audience?.business)add('Fahrzeuge','Nur wenn du ein Fahrzeug für die Vermietung oder das Gewerbe nutzt.',data.vehicles.length>0,'addvehicle','Fahrzeug anlegen');
 if(!letsProperty())add('Erster Beleg','Eine Rechnung als PDF oder Foto hinzufügen.',data.docs.length>0,'importDoc','Beleg hinzufügen');
 add('Automatische Sicherung','Damit bei einem Defekt nichts verloren geht.',backupActive(),'vaultBackupConfig','Ordner wählen');
 return steps;
}
const setupVisible=()=>!demoMode&&!holdsDemoData()&&!data.setupHidden&&setupSteps().some(s=>!s.done);
function setupCard(){
 if(!setupVisible())return '';
 const steps=setupSteps(),done=steps.filter(s=>s.done).length,next=steps.find(s=>!s.done);
 return `<div class="card setup" id="setupCard" style="margin-bottom:17px"><div class="toolbar"><h2>Einrichtung</h2><span class="muted">${done} von ${steps.length} erledigt</span></div><progress max="${steps.length}" value="${done}" aria-label="Fortschritt der Einrichtung"></progress><ol>${steps.map(s=>`<li class="${s.done?'done':s===next?'next':''}"><span class="step-mark" aria-hidden="true">${s.done?'✓':''}</span><div><strong>${s.title}</strong>${s.done?'<small>Erledigt</small>':`<small>${s.text}</small>`}</div>${s.done?'':btn(s.action,s.label,s===next)}</li>`).join('')}</ol><div class="actions">${letsProperty()?btn('initialImport','Aus Excel übernehmen'):''} ${btn('setupHide','Einrichtung ausblenden')}</div></div>`;
}
function setupUI(){
 C.innerHTML=`<p class="lead">Wie möchtest du deine Daten eingeben? Beides lässt sich später mischen.</p><div class="tiles">${actionTile('setupExcel','excel','Aus Excel übernehmen','Du füllst eine Vorlage mit Vermieter, Häusern, Wohnungen, Mietern und Verträgen aus. Gut bei mehreren Wohnungen.')}${actionTile('setupHand','hand','Von Hand eingeben','Die App zeigt dir einen Schritt nach dem anderen. Gut bei wenigen Wohnungen.')}</div><p class="muted">Du ziehst von einem anderen Rechner um? ${btn('vaultRestore','Sicherung wiederherstellen')}</p>`;
 $('#setupExcel').onclick=()=>initialImportUI();$('#setupHand').onclick=()=>go('Übersicht');
}
// Bearbeitet die Knöpfe dieser Datei; true, wenn der Knopf hierher gehört.
function onboardingAction(key){
 const actions={
  storeReal:()=>switchStore(false),demoReset:resetDemo,demoDelete:deleteDemo,demoSplit:moveToDemo,
  stepOwner:()=>editMaster('Vermieter',-1),stepTenant:()=>editMaster('Mieter',-1),stepContract:()=>editMaster('Mietverträge',-1),
  stepUnit:()=>{const house=data.objects.find(o=>!o.units.length)||data.objects[0];return house?act('unit:'+house.id):notice('Bitte zuerst ein Haus anlegen.')},
  setupHide:()=>{data.setupHidden=true;save();render()},setupShow:()=>{delete data.setupHidden;save();go('Übersicht')}
 };
 if(!actions[key])return false;
 actions[key]();return true;
}

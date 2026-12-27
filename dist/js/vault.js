'use strict';
// Verschlüsselter Datentresor, Belegdateien, Sicherung und Übernahme älterer Bestände.

// Belege liegen verschlüsselt in der Datenbank des lokalen Servers (server/vault_store.py).
const FILE_TIMEOUT=120000;
// Zwei getrennte Bestände: eigene Daten (vault.sqlite3) und Demo (demo.sqlite3).
let demoMode=false;
const storePath=()=>demoMode?'/api/demo':'/api/vault';
async function fileOp(method,key,value,store=storePath()){const r=await localApi(store+'/file/'+method,value===undefined?{key}:{key,file:value},FILE_TIMEOUT);return method==='get'?r.file:r}const getBlob=async k=>{const secret=vaultKey,v=await fileOp('get',k);if(!v||!document.documentElement)return v;const packed=await vaultDecrypt(v.payload,'archive:'+k,secret);const n=new DataView(packed.buffer,packed.byteOffset,packed.byteLength).getUint32(0);if(n>packed.length-4)throw Error('Ungültiges Archivobjekt.');const meta=JSON.parse(new TextDecoder().decode(packed.subarray(4,4+n)));return new File([packed.subarray(4+n)],meta.name,{type:meta.type,lastModified:meta.lastModified})},putBlob=async(k,v)=>{if(!document.documentElement)return fileOp('put',k,v);const store=storePath(),secret=vaultKey;const meta=new TextEncoder().encode(JSON.stringify({name:v.name||'Dokument',type:v.type,lastModified:v.lastModified||0}));const bytes=new Uint8Array(await v.arrayBuffer());const packed=new Uint8Array(4+meta.length+bytes.length);new DataView(packed.buffer).setUint32(0,meta.length);packed.set(meta,4);packed.set(bytes,4+meta.length);return fileOp('put',k,{payload:await vaultEncrypt(packed,'archive:'+k,secret)},store)},delBlob=k=>fileOp('delete',k);

const BROWSER_VAULT='immosteuer-vault-v1',BROWSER_VAULT_FILES='immosteuer-vault-files-v1',VAULT_AAD='immosteuer|v1|';
let vaultKey=null,vaultSalt=null,vaultQueue=Promise.resolve(),vaultError=null,vaultSession=0,vaultRevision=0,vaultSaved='';
const toB64=bytes=>{let b='';for(let i=0;i<bytes.length;i+=16000)b+=String.fromCharCode(...bytes.subarray(i,i+16000));return btoa(b)};
const fromB64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
const importVaultKey=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
async function deriveVaultBytes(password,salt){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},key,256))}
const deriveVaultKey=async(password,salt)=>importVaultKey(await deriveVaultBytes(password,salt));
// Nach dem Neuladen bleibt der Tresor offen: Der Server hält den Schlüssel nur im Arbeitsspeicher und nur verpackt.
// Das Geheimnis zum Auspacken kennt allein dieser Browser-Tab. Sperren, Tab schließen oder Server beenden schließt den Tresor.
const SESSION='immosteuer-session';
async function rememberSession(raw){
 try{
  const session=toB64(crypto.getRandomValues(new Uint8Array(16))),secret=crypto.getRandomValues(new Uint8Array(32));
  await localApi('/api/session/put',{id:session,wrapped:await vaultEncrypt(raw,'session',await importVaultKey(secret))});
  sessionStorage.setItem(SESSION,JSON.stringify({session,secret:toB64(secret)}));
 }catch(e){console.warn('Sitzung nicht gemerkt:',e.message)}
}
async function forgetSession(){
 const saved=sessionStorage.getItem(SESSION);sessionStorage.removeItem(SESSION);
 if(saved)await localApi('/api/session/delete',{id:JSON.parse(saved).session}).catch(()=>{});
}
async function resumeSession(stored){
 try{
  const saved=JSON.parse(sessionStorage.getItem(SESSION));if(!saved||!stored.metadata)return false;
  const {wrapped}=await localApi('/api/session/get',{id:saved.session});if(!wrapped)throw Error('abgelaufen');
  const key=await importVaultKey(await vaultDecrypt(wrapped,'session',await importVaultKey(fromB64(saved.secret))));
  const snapshot=await decryptedMetadata(stored.metadata,key);
  vaultRevision=stored.revision;data=JSON.parse(snapshot);vaultSaved=snapshot;vaultKey=key;vaultSalt=fromB64(stored.metadata.salt);vaultSession++;
  data.master||={};data.vehicles||=[];go(startPage());refreshLegalMonitor();return true;
 }catch{sessionStorage.removeItem(SESSION);return false}
}
async function vaultEncrypt(bytes,scope,key=vaultKey){if(!key)throw Error('Tresor gesperrt.');const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(VAULT_AAD+scope)},key,bytes);return{iv:toB64(iv),ciphertext:toB64(new Uint8Array(data))}}
async function vaultDecrypt(value,scope,key=vaultKey){if(!key)throw Error('Tresor gesperrt.');return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:fromB64(value.iv),additionalData:new TextEncoder().encode(VAULT_AAD+scope)},key,fromB64(value.ciphertext)))}
function vaultErrorText(e){return e?.status===409?e.message+' Die letzte Änderung in diesem Fenster ist nicht gespeichert.':'Tresor konnte nicht gespeichert werden. Bitte Fenster offen halten und den lokalen Server prüfen.'}
async function encryptedMetadata(snapshot,key,salt){return{version:1,salt:toB64(salt),payload:await vaultEncrypt(new TextEncoder().encode(snapshot),'metadata',key)}}
async function decryptedMetadata(metadata,key){return new TextDecoder().decode(await vaultDecrypt(metadata.payload,'metadata',key))}
function enqueueVaultSave(){if(!vaultKey)throw Error('Tresor gesperrt.');const snapshot=JSON.stringify(data),key=vaultKey,salt=vaultSalt,epoch=vaultSession,store=storePath();vaultQueue=vaultQueue.catch(()=>{}).then(async()=>{if(epoch!==vaultSession)throw Error('Tresorsitzung geändert.');if(snapshot===vaultSaved){vaultError=null;return}const metadata=await encryptedMetadata(snapshot,key,salt);const r=await localApi(store+'/save',{revision:vaultRevision,metadata},FILE_TIMEOUT);vaultRevision=r.revision;vaultSaved=snapshot;vaultError=null}).catch(e=>{vaultError=e;notice(vaultErrorText(e))});return vaultQueue}
// Bestand und Belege gemeinsam ersetzen: entweder vollständig oder gar nicht.
async function replaceVault(next,files={},key=vaultKey,salt=vaultSalt){await vaultQueue;const snapshot=JSON.stringify(next);const r=await localApi(storePath()+'/replace',{revision:vaultRevision,metadata:await encryptedMetadata(snapshot,key,salt),files},FILE_TIMEOUT);vaultRevision=r.revision;vaultSaved=snapshot;vaultError=null;vaultKey=key;vaultSalt=salt;vaultSession++;data=next}
// Passwortmanager speichern zuverlässiger, wenn ein gleichbleibender Benutzername dabeisteht.
const passwordAccount='<input class="visually-hidden" type="text" name="username" value="ImmoSteuer" autocomplete="username" readonly tabindex="-1" aria-hidden="true">';
// Auge zum Anzeigen und Verbergen. Gibt eine Funktion zurück, die alle Felder wieder verbirgt.
const EYE='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="eye-off" d="M4 4l16 16"/></svg>';
function addPasswordEyes(selectors){
 const setters=selectors.map(selector=>{
  const field=$(selector),box=document.createElement('div'),eye=document.createElement('button');
  box.className='password-box';field.replaceWith(box);eye.type='button';eye.innerHTML=EYE;box.append(field,eye);
  const show=on=>{field.type=on?'text':'password';eye.classList.toggle('shown',on);eye.title=on?'Passwort verbergen':'Passwort anzeigen';eye.setAttribute('aria-label',eye.title)};
  eye.onclick=()=>{show(field.type==='password');field.focus()};show(false);return show;
 });
 return ()=>setters.forEach(show=>show(false));
}
async function vaultScreen(){
 blankFrame('Meine Daten');C.innerHTML='<p class="muted">Deine Daten werden geladen …</p>';
 let stored;try{stored=await localApi('/api/vault',undefined,FILE_TIMEOUT)}catch{return offlineScreen(vaultScreen)}
 const browser=stored.metadata?null:browserVault(),existing=stored.metadata||browser;
 C.innerHTML=`<div class="card" style="max-width:560px"><h2>${existing?'Meine Daten entsperren':'Passwort festlegen'}</h2><p>${existing?'Gib dein Passwort ein.':'Mit diesem Passwort werden deine Daten auf diesem Rechner verschlüsselt. Bewahre es sicher auf: Ohne das Passwort kommt niemand mehr an die Daten, auch du nicht.'}</p>${browser?'<p class="note">Dein bisheriger Tresor liegt noch im Browser. Nach dem Entsperren wird er samt Belegen in die Datenbank des lokalen Servers übernommen. Die Browser-Kopie bleibt erhalten, bis du sie in den Einstellungen löschst.</p>':''}<p class="note caution">Vorabversion: Die Freigabe für echte Mieter- und Steuerdaten steht noch aus.</p><form id="vaultForm">${passwordAccount}<label for="vaultPassword">Passwort${existing?'':' (mindestens 12 Zeichen)'}</label><input id="vaultPassword" name="password" type="password" minlength="12" autocomplete="${existing?'current-password':'new-password'}" required>${existing?'':'<label for="vaultRepeat">Passwort wiederholen</label><input id="vaultRepeat" type="password" minlength="12" autocomplete="new-password" required>'}${existing?'':'<p class="muted">Hat dein Browser das Passwort vorgeschlagen? Zeig es mit dem Auge an und schreib es zusätzlich auf, bevor du weitergehst.</p>'}<div id="vaultStatus" aria-live="polite"></div><div class="actions" style="margin-top:14px"><button type="submit" class="primary">${existing?'Entsperren':'Weiter'}</button><button type="button" id="vaultDemo">${existing?'Stattdessen Demo öffnen':'Zurück'}</button></div></form></div>`;
 $('#vaultDemo').onclick=existing?openDemo:startScreen;
 const hide=addPasswordEyes(existing?['#vaultPassword']:['#vaultPassword','#vaultRepeat']);
 $('#vaultForm').onsubmit=async e=>{
  e.preventDefault();hide();const password=$('#vaultPassword').value,st=$('#vaultStatus'),submit=e.target.querySelector('button[type=submit]');
  if(password.length<12){st.textContent='Mindestens 12 Zeichen.';return}
  if(!existing&&password!==$('#vaultRepeat').value){st.textContent='Passwörter stimmen nicht überein.';return}
  submit.disabled=true;st.textContent='Tresor wird geöffnet …';
  try{
   const salt=existing?fromB64(existing.salt):crypto.getRandomValues(new Uint8Array(16)),raw=await deriveVaultBytes(password,salt),key=await importVaultKey(raw);
   let snapshot='';
   if(existing){try{snapshot=await decryptedMetadata(existing,key)}catch{throw Error('Passwort falsch oder Tresor beschädigt.')}}
   vaultRevision=stored.revision;
   if(browser)await copyBrowserVault(browser,JSON.parse(snapshot),key,text=>st.textContent=text);
   if(existing){data=JSON.parse(snapshot);vaultSaved=snapshot;vaultKey=key;vaultSalt=salt;vaultSession++}
   else await replaceVault(emptyPortfolio(),{},key,salt);
   data.master||={};data.vehicles||=[];await save('Tresor entsperrt');if(vaultError)throw Error(vaultErrorText(vaultError));
   $('#vaultPassword').value='';await rememberSession(raw);go(startPage());refreshLegalMonitor();
   if(browser)notice('Tresor in die lokale Datenbank übernommen. Die Browser-Kopie ist noch vorhanden (siehe Einstellungen).');
  }catch(err){vaultKey=null;vaultSalt=null;vaultSaved='';data=emptyPortfolio();st.textContent='Tresor konnte nicht geöffnet werden. '+err.message;submit.disabled=false}
 };
}
// Tresor aus früheren 0.4-Ständen: Metadaten in localStorage, Belege in IndexedDB. Wird nur gelesen, bis er in den Einstellungen gelöscht wird.
function browserVault(){try{const v=JSON.parse(localStorage.getItem(BROWSER_VAULT));return v?.version===1&&v.salt&&v.payload?v:null}catch{return null}}
function browserFiles(action){return new Promise((ok,no)=>{const q=indexedDB.open(BROWSER_VAULT_FILES,1);q.onupgradeneeded=()=>q.result.createObjectStore('files');q.onerror=()=>no(q.error);q.onsuccess=()=>{const d=q.result,r=action(d.transaction('files','readonly').objectStore('files'));r.onsuccess=()=>{d.close();ok(r.result)};r.onerror=()=>{d.close();no(r.error)}}})}
async function copyBrowserVault(metadata,old,key,progress){
 const keys=await browserFiles(s=>s.getAllKeys()),missing=(old.docs||[]).filter(d=>!d.generated&&!d.demo&&!keys.includes(d.id));
 if(missing.length&&!confirm(missing.length+' Belegdatei(en) fehlen bereits im Browser: '+missing.slice(0,5).map(d=>d.name).join(', ')+'. Trotzdem übernehmen?'))throw Error('Übernahme abgebrochen. Der Browser-Tresor ist unverändert.');
 for(const [i,k] of keys.entries()){
  progress(`Beleg ${i+1} von ${keys.length} wird übernommen …`);
  const value=await browserFiles(s=>s.get(k));await fileOp('put',k,value);
  // Aus der Datenbank zurücklesen und entschlüsseln, bevor der Beleg als übernommen gilt.
  await vaultDecrypt((await fileOp('get',k)).payload,'archive:'+k,key).catch(()=>{throw Error('Beleg '+(i+1)+' ist nicht lesbar. Der Browser-Tresor ist unverändert.')});
 }
 // Erst dieser Schritt macht den neuen Tresor gültig; vorher beginnt die Übernahme beim nächsten Versuch von vorn.
 vaultRevision=(await localApi('/api/vault/save',{revision:0,metadata},FILE_TIMEOUT)).revision;
}
function browserVaultMarkup(){return !demoMode&&document.documentElement&&browserVault()?`<div class="card" id="browserVaultCard" style="margin-top:17px"><h2>Frühere Tresor-Kopie im Browser</h2><p>Der verschlüsselte Tresor aus einer früheren Version liegt noch in diesem Browser. Neue Änderungen kommen dort nicht mehr an.</p><p class="muted">Erst löschen, wenn deine Daten und Belege hier vollständig sind und eine Sicherung vorliegt.</p><div class="actions">${btn('browserVaultDelete','Browser-Kopie löschen')}</div></div>`:''}
function deleteBrowserFiles(name){return new Promise((ok,no)=>{const q=indexedDB.deleteDatabase(name);q.onsuccess=ok;q.onerror=()=>no(q.error);q.onblocked=()=>no(Error('Bitte andere ImmoSteuer-Fenster schließen.'))})}
async function deleteBrowserVault(){
 if(prompt('Die frühere Tresor-Kopie in diesem Browser wird endgültig gelöscht. Die Datenbank des lokalen Servers bleibt unverändert. Zum Bestätigen LÖSCHEN eingeben.')!=='LÖSCHEN')return;
 try{await deleteBrowserFiles(BROWSER_VAULT_FILES);localStorage.removeItem(BROWSER_VAULT);render();notice('Browser-Kopie gelöscht.')}catch(e){notice('Löschen fehlgeschlagen: '+e.message)}
}
async function lockVault(next=startScreen){await vaultQueue;if(vaultError)return notice('Die letzte Änderung ist nicht gespeichert. Der Bestand bleibt geöffnet.');if(!demoMode)await forgetSession();vaultSession++;vaultKey=null;vaultSalt=null;vaultSaved='';vaultRevision=0;assistantEpoch++;stopAssistantMedia();if(quickOpen)closeQuickAssistant();aiState={answer:null,question:'',busy:false,health:null,knowledge:null,selected:new Set(),useContext:true,fromVoice:false};loadToken++;if(pdf?.destroy)Promise.resolve(pdf.destroy()).catch(()=>{});pdf=null;sourceImage=null;textItems=[];docText='';selected=null;drawing=null;current=null;letterDraft='';data=emptyPortfolio();page='Übersicht';filter='';archiveFilters.q='';archiveFilters.object='';$('#modal').close();$('#modalcontent').innerHTML='';$('#toast').textContent='';demoMode=false;document.body?.classList.remove('demo-mode');return next()}
async function makeVaultBackup(){
 if(!vaultKey||demoMode)throw Error('Bitte zuerst deine eigenen Daten entsperren.');await vaultQueue;if(vaultError)throw Error('Daten nicht vollständig gespeichert.');
 // Metadaten und Belegliste müssen aus demselben Tresorstand kommen, sonst lässt sich die Sicherung nicht wiederherstellen.
 const revision=vaultRevision,docs=JSON.parse(vaultSaved).docs,stored=await localApi('/api/vault',undefined,FILE_TIMEOUT);
 if(stored.revision!==revision)throw Error('Der Datentresor wurde inzwischen geändert. Bitte die Seite neu laden und die Sicherung wiederholen.');
 const files={};for(const d of docs){if(d.generated||d.demo)continue;const file=await fileOp('get',d.id);if(!file)throw Error('Archivdatei fehlt: '+d.name);files[d.id]=file}
 return {format:'immosteuer-vault-backup-v1',created:new Date().toISOString(),metadata:stored.metadata,files}
}
async function exportVaultBackup(){try{const text=JSON.stringify(await makeVaultBackup());download('immosteuer-sicherung-'+new Date().toISOString().replaceAll(':','-')+'.json',text,'application/json');notice(text.length>MAX_BACKUP?'Sicherung erstellt, aber größer als 250 MB. Sie lässt sich in dieser Version nicht wiederherstellen.':'Verschlüsselte Sicherung erstellt. Passwort separat sicher aufbewahren.')}catch(e){notice('Sicherung fehlgeschlagen: '+e.message)}}
const MAX_BACKUP=250_000_000; // muss zu MAX_BACKUP_BODY in server/app.py passen
let backupBusy=false,backupLast=0;
// Bestand aus 0.2/0.3: liegt unverschlüsselt im Browser und wird nur auf ausdrücklichen Wunsch übernommen oder gelöscht.
const LEGACY='immosteuer-v1',LEGACY_FILES='immosteuer-files';
const hasLegacy=()=>!demoMode&&!!document.documentElement&&!!localStorage.getItem(LEGACY);
function legacyMarkup(){return hasLegacy()?`<div class="card" id="legacyCard" style="margin-top:17px"><h2>Alter Bestand ohne Verschlüsselung</h2><p class="note caution">Aus einer früheren Version liegt in diesem Browser noch ein unverschlüsselter Datenbestand samt Belegen. Er bleibt erhalten, bis du ihn löschst.</p><p class="muted">Übernehmen geht nur in einen leeren Tresor. Prüfe danach deine Daten und Belege und lösche erst dann den alten Bestand. Die alte Version findet ihre Daten nach dem Löschen nicht mehr.</p><div class="actions">${btn('legacyImport','In den Tresor übernehmen',true)} ${btn('legacyDelete','Alten Bestand löschen')}</div></div>`:''}
function legacyFile(key){return new Promise((ok,no)=>{const q=indexedDB.open(LEGACY_FILES,1);q.onupgradeneeded=()=>q.result.createObjectStore('files');q.onerror=()=>no(q.error);q.onsuccess=()=>{const d=q.result,g=d.transaction('files','readonly').objectStore('files').get(key);g.onsuccess=()=>{d.close();ok(g.result)};g.onerror=()=>{d.close();no(g.error)}}})}
async function importLegacy(){
 if(!isInitialEmpty())return notice('Übernahme nur in einen leeren Tresor. Es wird nichts überschrieben.');
 const session=vaultSession,before=data,files=[];
 try{
  const old=JSON.parse(localStorage.getItem(LEGACY));
  if(!old||!['objects','entries','docs','templates'].every(k=>Array.isArray(old[k])))throw Error('Alter Bestand ist nicht lesbar.');
  for(const d of old.docs.filter(d=>!d.generated&&!d.demo)){const f=await legacyFile(d.id);if(!f)throw Error('Belegdatei fehlt: '+d.name);files.push([d.id,f])}
  if(!confirm(old.objects.length+' Häuser, '+old.entries.length+' Buchungen und '+files.length+' Belege verschlüsselt übernehmen? Der alte Bestand bleibt vorerst erhalten.'))return;
  for(const [key,f] of files)await putBlob(key,f);
  if(session!==vaultSession)return;
  data={...emptyPortfolio(),...old,audience:before.audience};data.vehicles||=[];data.master||={};data.analysisFacts||={};
  await save('Alter Bestand übernommen');if(vaultError)throw vaultError;
  go('Einstellungen');notice('Alter Bestand übernommen. Bitte prüfen und danach den unverschlüsselten Bestand löschen.');
 }catch(e){if(session===vaultSession){for(const [key] of files)await delBlob(key).catch(()=>{});if(data!==before){data=before;await save('Übernahme zurückgenommen');render()}}notice('Übernahme fehlgeschlagen: '+e.message)}
}
async function deleteLegacy(){
 if(prompt('Der alte unverschlüsselte Bestand samt Belegen wird endgültig gelöscht. Der Tresor bleibt unverändert. Zum Bestätigen LÖSCHEN eingeben.')!=='LÖSCHEN')return;
 try{await deleteBrowserFiles(LEGACY_FILES);localStorage.removeItem(LEGACY);render();notice('Alter unverschlüsselter Bestand gelöscht.')}catch(e){notice('Löschen fehlgeschlagen: '+e.message)}
}
function backupConfigUI(){
 const c=data.backupConfig||{};
 modal('Automatische Sicherung',`<p class="muted">Die App legt regelmäßig eine verschlüsselte Sicherung in diesem Ordner ab, solange sie geöffnet und entsperrt ist. Am besten einen eigenen Ordner auf einem anderen Laufwerk wählen.</p><label for="backupDirectory">Ordner für die Sicherung</label><div class="folder-field"><input id="backupDirectory" name="directory" readonly placeholder="Noch kein Ordner gewählt" value="${esc(c.directory||'')}"><button type="button" class="primary" id="backupChoose">Ordner wählen …</button></div><p class="muted" id="backupHint" aria-live="polite">Neuen Ordner anlegen: im Auswahlfenster oben links auf „Neuer Ordner“ klicken.</p><div class="fields">${input('hours','Alle … Stunden sichern (0 = aus)','number',c.hours??24)}${input('keep','So viele Sicherungen behalten','number',c.keep??7)}</div><p class="muted">Ältere ImmoSteuer-Sicherungen in diesem Ordner werden automatisch gelöscht, andere Dateien bleiben unberührt.</p>`,f=>{data.backupConfig={directory:String(f.get('directory')).trim(),hours:Math.max(0,+f.get('hours')),keep:Math.min(100,Math.max(1,Math.floor(+f.get('keep'))))};backupLast=0;setTimeout(()=>runAutoBackup(true),300)});
 const field=$('#backupDirectory'),choose=$('#backupChoose'),hint=$('#backupHint'),submit=$('#modalform button[type=submit]');
 const check=()=>submit.disabled=!field.value.trim();
 field.oninput=check;check();
 choose.onclick=async()=>{
  choose.disabled=true;hint.textContent='Das Auswahlfenster ist geöffnet. Für einen neuen Ordner dort oben links auf „Neuer Ordner“ klicken.';
  try{const result=await localApi('/api/folder/choose',{start:field.value},620000);if(result.directory)field.value=result.directory;hint.textContent=''}
  catch(e){hint.textContent=e.message+(e.status===503?' Du kannst den Ordner hier eintragen, zum Beispiel D:\\Sicherung\\ImmoSteuer. Er muss schon vorhanden sein.':'');if(e.status===503)field.readOnly=false}
  finally{choose.disabled=false;check()}
 };
}
async function runAutoBackup(force=false){const c=data.backupConfig;if(!vaultKey||demoMode||!c?.directory||backupBusy||(!force&&(!c.hours||Date.now()-backupLast<c.hours*3600000)))return;backupBusy=true;try{const result=await localApi('/api/vault/backup',{directory:c.directory,keep:c.keep,backup:await makeVaultBackup()},120000);backupLast=Date.now();notice('Sicherung gespeichert: '+result.filename)}catch(e){backupLast=Date.now();notice('Automatische Sicherung fehlgeschlagen: '+e.message)}finally{backupBusy=false}}
async function restoreVaultUI(){
 if(demoMode)return notice('Bitte oben auf „Meine Daten“ wechseln.');
 if(!isInitialEmpty())return notice('Nur einen leeren Tresor wiederherstellen; vorher aktuelle Sicherung erstellen.');
 const m=$('#modal');m.classList.add('wide-dialog');$('#modalcontent').innerHTML=`<h2>Verschlüsselte Sicherung wiederherstellen</h2><p>Nur in den leeren Tresor. Das ursprüngliche Passwort der Sicherung wird benötigt.</p><input type="file" id="restoreFile" accept=".json"><label for="restorePassword">Passwort der Sicherung</label><input id="restorePassword" type="password" autocomplete="current-password"><p id="restoreStatus" aria-live="polite"></p><div class="actions"><button type="button" id="restoreCancel">Abbrechen</button><button type="button" class="primary" id="restoreApply">Prüfen und wiederherstellen</button></div>`;addPasswordEyes(['#restorePassword']);
 $('#modalform').onsubmit=e=>e.preventDefault();$('#restoreCancel').onclick=()=>m.close();
 $('#restoreApply').onclick=async()=>{const file=$('#restoreFile').files?.[0],st=$('#restoreStatus');if(!file||file.size>MAX_BACKUP||!isInitialEmpty())return notice('Leerer Tresor und Sicherungsdatei bis 250 MB erforderlich.');$('#restoreApply').disabled=true;try{const b=JSON.parse(await file.text());if(b.format!=='immosteuer-vault-backup-v1'||b.metadata.version!==1)throw Error('Ungültiges Sicherungsformat.');const salt=fromB64(b.metadata.salt),key=await deriveVaultKey($('#restorePassword').value,salt);const restored=JSON.parse(new TextDecoder().decode(await vaultDecrypt(b.metadata.payload,'metadata',key)));if(!Array.isArray(restored.docs)||!Array.isArray(restored.objects)||!Array.isArray(restored.entries)||!Array.isArray(restored.vehicles)||!Array.isArray(restored.templates))throw Error('Ungültiger Datenbestand.');const files=b.files||{},expected=restored.docs.filter(d=>!d.generated&&!d.demo).map(d=>d.id);if(expected.length!==Object.keys(files).length)throw Error('Archivdateien stimmen nicht überein.');for(const id of expected){if(!Object.hasOwn(files,id))throw Error('Archivdatei fehlt.');await vaultDecrypt(files[id].payload,'archive:'+id,key)}if(!confirm('Geprüfte verschlüsselte Sicherung in den leeren Tresor übernehmen?'))return;
 restored.master||={};delete restored.backupConfig;await replaceVault(restored,Object.fromEntries(expected.map(id=>[id,files[id]])),key,salt);await forgetSession();$('#restorePassword').value='';m.close();go(startPage());notice('Sicherung wiederhergestellt. Automatik neu konfigurieren.')}catch(e){st.textContent='Wiederherstellung fehlgeschlagen: '+(e.message||'Passwort oder Dateiintegrität prüfen.')}finally{$('#restoreApply').disabled=false}};
 m.showModal()
}
if(document.documentElement)setInterval(()=>runAutoBackup(),60000);

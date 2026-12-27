'use strict';
// Neue Version anzeigen und auf Knopfdruck einspielen. Suchen, Prüfen und Tauschen erledigen server/updater.py und start.ps1.

let updateState=null,updateBusy=false,updateLater=false;

async function checkForUpdate(){
 if(!document.documentElement||updateBusy||!apiAvailable())return;
 try{updateState=await localApi('/api/update')}catch{return}
 showUpdateNotice();updateSettings();
}
function showUpdateNotice(){
 const box=$('#updateNotice'),release=updateState?.release;box.hidden=!release||updateLater;if(box.hidden)return;
 box.innerHTML=`<div><strong>Neue Version ${esc(release.version)} ist da.</strong><small>Du hast ${esc(APP_VERSION)}. Deine Daten bleiben erhalten und werden vorher gesichert.</small></div><div class="actions"><button type="button" id="updateLater">Später</button><button type="button" class="primary" id="updateNow">Jetzt aktualisieren</button></div>`;
 $('#updateLater').onclick=()=>{updateLater=true;showUpdateNotice()};$('#updateNow').onclick=updateUI;
}
function updateUI(){
 const release=updateState?.release,m=$('#modal');if(!release)return;
 m.classList.remove('wide-dialog');
 $('#modalcontent').innerHTML=`<h2>Auf Version ${esc(release.version)} aktualisieren</h2><p>Die App sichert deine Daten, lädt die neue Version, beendet sich kurz und startet wieder. Das dauert meist unter einer Minute.</p>${release.notes?`<details open><summary>Was ist neu?</summary><p class="update-notes">${esc(release.notes)}</p></details>`:''}<p class="muted">Startet die neue Version nicht, kommt die jetzige von selbst zurück.</p><p id="updateProgress" role="status"></p><div class="actions"><button type="button" id="updateCancel">Abbrechen</button><button type="button" class="primary" id="updateStart">Jetzt aktualisieren</button></div>`;
 $('#modalform').onsubmit=e=>e.preventDefault();$('#updateCancel').onclick=()=>m.close();$('#updateStart').onclick=installUpdate;m.showModal();
}
async function installUpdate(){
 if(updateBusy)return;updateBusy=true;
 const m=$('#modal'),say=text=>{$('#updateProgress').textContent=text},buttons=[$('#updateCancel'),$('#updateStart'),$('#modalClose')],stay=e=>e.preventDefault();
 buttons.forEach(b=>b.disabled=true);m.addEventListener('cancel',stay);
 try{
  await vaultQueue;if(vaultError)throw Error('Die letzte Änderung ist noch nicht gespeichert. Bitte zuerst speichern.');
  say('Daten werden gesichert und die neue Version wird geladen …');
  await localApi('/api/update/install',{},10*60*1000);
  say('Die App startet neu. Bitte dieses Fenster offen lassen …');
  await serverRestarted(say);location.reload();
 }catch(e){say(e.message);buttons.forEach(b=>b.disabled=false)}
 finally{updateBusy=false;m.removeEventListener('cancel',stay)}
}
// Das Ergebnis steht erst bereit, wenn die neue oder die zurückgeholte Version läuft.
// start.ps1 bricht jeden Schritt nach einer festen Zeit ab. Mit allen Schritten und dem Weg zurück sind es weniger als 25 Minuten.
async function serverRestarted(say){
 const start=Date.now();
 while(Date.now()-start<25*60*1000){
  if(Date.now()-start>2*60*1000)say('Es dauert länger als üblich. Bitte noch warten und das Startfenster offen lassen. Klappt es nicht, kommt die bisherige Version von selbst zurück.');
  await new Promise(done=>setTimeout(done,1000));
  try{if((await localApi('/api/update')).result)return}catch{}
 }
 throw Error('Die App ist nicht wieder gestartet. Schließe das schwarze Startfenster und öffne start.cmd noch einmal. Dann kommt die bisherige Version zurück. Deine Daten sind gesichert.');
}
function updatePageUI(){C.innerHTML='<div class="setup" id="updateSettings"></div>';updateSettings();checkForUpdate()}
function updateSettings(){
 const box=$('#updateSettings');if(!box||page!=='Aktualisierung')return;
 if(!updateState){box.innerHTML='<div class="card"><p class="muted">Wird geladen …</p></div>';return}
 const {enabled,release,error}=updateState,found=release?`Version ${release.version} ist verfügbar.`:error||(enabled?'Du hast die neueste Version.':'Noch nicht gesucht.');
 box.innerHTML=settingsList('Neue Versionen',[
  settingsRow('Installiert: '+APP_VERSION,found,release?'<button type="button" class="primary" id="updateOpen">Jetzt aktualisieren</button>':'<button type="button" id="updateCheck">Jetzt suchen</button>'),
  settingsRow('Beim Start nach neuen Versionen suchen','Die App fragt nur bei GitHub nach der neuesten Version. Deine Daten werden nicht übertragen.',`<input type="checkbox" role="switch" class="switch" id="updateEnabled" aria-label="Beim Start nach neuen Versionen suchen" ${enabled?'checked':''}>`)]);
 const ask=async(path,body,said='')=>{try{updateState=await localApi(path,body);updateLater=false;showUpdateNotice();updateSettings();if(said)notice(said)}catch(e){notice(e.message)}};
 $('#updateEnabled').onchange=e=>ask('/api/update/settings',{enabled:e.target.checked},'Gespeichert.');
 if(release)$('#updateOpen').onclick=updateUI;else $('#updateCheck').onclick=()=>ask('/api/update/check',{});
}
SETTINGS_PAGES.Aktualisierung=updatePageUI;
async function startUpdateCheck(){
 await checkForUpdate();setInterval(checkForUpdate,60*60*1000);
 if(!updateState?.result)return;
 localApi('/api/update/seen',{}).catch(()=>{});
 if(updateState.result==='done')notice(`ImmoSteuer ${APP_VERSION} ist eingespielt.`);
 else infoDialog('Die Aktualisierung hat nicht geklappt',`<p>${esc(updateState.reason||'Die neue Version ließ sich nicht starten.')}</p><p>Du arbeitest mit Version ${esc(APP_VERSION)} weiter. Deine Daten sind unverändert. Du kannst es unter Einstellungen → Aktualisierung später noch einmal versuchen.</p>`);
}

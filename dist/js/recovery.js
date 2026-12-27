'use strict';
// Passwort ändern und Wiederherstellungsschlüssel. Der Schlüssel öffnet den Bestand, wenn das Passwort vergessen ist.
// Gespeichert wird nur der Datenschlüssel, verpackt mit dem Wiederherstellungsschlüssel. Der selbst steht nirgends.

const RECOVERY_SIGNS='0123456789ABCDEFGHJKMNPQRSTVWXYZ',RECOVERY_LENGTH=25; // ohne I, L, O und U, 125 Bit
const newRecoveryCode=()=>[...crypto.getRandomValues(new Uint8Array(RECOVERY_LENGTH))].map((n,i)=>(i&&i%5===0?'-':'')+RECOVERY_SIGNS[n&31]).join('');
// Verwechselbares, Leerzeichen und Kleinbuchstaben gelten auch. Kein Schlüssel ergibt ''.
function readRecoveryCode(text){
 const plain=String(text).toUpperCase().replace(/[\s-]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');
 return plain.length===RECOVERY_LENGTH&&[...plain].every(c=>RECOVERY_SIGNS.includes(c))?plain:'';
}
async function wrapRecovery(raw,code){
 const salt=crypto.getRandomValues(new Uint8Array(16)),recovery={salt:toB64(salt),payload:await vaultEncrypt(raw,'recovery',await deriveVaultKey(readRecoveryCode(code),salt))};
 if(toB64(await openRecovery(recovery,code))!==toB64(raw))throw Error('Der Schlüssel ließ sich nicht prüfen.');
 return recovery;
}
async function openRecovery(recovery,code){
 const plain=readRecoveryCode(code);if(!plain)throw Error('Der Schlüssel hat 25 Zeichen. Bitte vollständig eingeben.');
 try{return await vaultDecrypt(recovery.payload,'recovery',await deriveVaultKey(plain,fromB64(recovery.salt)))}catch{throw Error('Der Schlüssel passt nicht zu diesen Daten. Bitte prüfe jedes Zeichen.')}
}
// Sicherung mit Passwort oder Schlüssel öffnen. Ein Passwort darf auch wie ein Schlüssel aussehen.
async function openBackup(metadata,secret,salt){
 if(metadata.recovery&&readRecoveryCode(secret))try{return {key:await importVaultKey(await openRecovery(metadata.recovery,secret)),byCode:true}}catch{}
 return {key:await deriveVaultKey(secret,salt),byCode:false};
}
async function storeRecovery(raw,code){
 const session=vaultSession,recovery=await wrapRecovery(raw,code);
 await vaultQueue;if(vaultError)throw vaultError;
 const work=vaultQueue=vaultQueue.then(async()=>{
  if(session!==vaultSession||!vaultKey||demoMode)throw Error('Der Bestand ist nicht mehr geöffnet.');
  const metadata={...await encryptedMetadata(vaultSaved,vaultKey,vaultSalt),recovery};
  vaultRevision=(await localApi('/api/vault/save',{revision:vaultRevision,metadata},FILE_TIMEOUT)).revision;vaultRecovery=true;
 });
 vaultQueue=work.catch(()=>{});await work;
}
const RECOVERY_TEXT=code=>`ImmoSteuer: Wiederherstellungsschlüssel\r\n\r\n${code}\r\n\r\nErstellt am ${showDate(today())}.\r\nMit diesem Schlüssel legst du ein neues Passwort fest, wenn du das alte vergessen hast:\r\nImmoSteuer öffnen, „Passwort vergessen?“ anklicken und den Schlüssel eingeben.\r\n\r\nWer diesen Schlüssel und deinen Rechner oder eine Sicherung hat, kann deine Daten öffnen.\r\nBewahre ihn deshalb getrennt vom Rechner auf, zum Beispiel ausgedruckt bei deinen Unterlagen.\r\n`;
// Zeigt einen neuen Schlüssel genau einmal. Er gilt erst, wenn jemand bestätigt, dass er aufbewahrt ist.
function recoverySheet(raw,said=''){
 const m=$('#modal'),code=newRecoveryCode();m.classList.remove('wide-dialog');
 $('#modalcontent').innerHTML=`<h2>Dein Wiederherstellungsschlüssel</h2>${said?`<p class="note">${esc(said)}</p>`:''}<p>Hast du dein Passwort vergessen, kommst du nur mit diesem Schlüssel wieder an deine Daten. Er wird nur jetzt angezeigt.</p><p class="recovery-code">${code}</p><div class="actions"><button type="button" id="recoveryPrint">Drucken</button><button type="button" id="recoveryFile">Als Textdatei speichern</button></div><p class="muted">Bewahre ihn getrennt vom Rechner auf, zum Beispiel ausgedruckt bei deinen Unterlagen.</p><label class="ai-check"><input type="checkbox" id="recoveryKept"> Ich habe den Schlüssel aufbewahrt</label><p id="recoveryStatus" role="status"></p><div class="actions dialog-actions"><button type="button" id="recoveryLater">Später</button><button type="button" class="primary" id="recoveryDone" disabled>Fertig</button></div>`;
 $('#modalform').onsubmit=e=>e.preventDefault();
 $('#recoveryPrint').onclick=()=>printPage('Wiederherstellungsschlüssel ImmoSteuer',`<!doctype html><html lang="de"><meta charset="utf-8"><title>Wiederherstellungsschlüssel ImmoSteuer</title><style>@page{margin:25mm}body{font:12pt/1.6 Arial,sans-serif}pre{white-space:pre-wrap;font:inherit}</style><pre>${esc(RECOVERY_TEXT(code))}</pre></html>`);
 $('#recoveryFile').onclick=()=>download('ImmoSteuer-Wiederherstellungsschluessel.txt','\uFEFF'+RECOVERY_TEXT(code));
 $('#recoveryKept').onchange=e=>{$('#recoveryDone').disabled=!e.target.checked};
 $('#recoveryLater').onclick=()=>{m.close();notice('Ohne Schlüssel sind deine Daten bei vergessenem Passwort verloren. Du findest ihn unter Einstellungen, Sicherung.')};
 $('#recoveryDone').onclick=async()=>{
  $('#recoveryDone').disabled=true;$('#recoveryStatus').textContent='Schlüssel wird eingerichtet …';
  try{await storeRecovery(raw,code);m.close();render();notice('Der Schlüssel gilt ab jetzt.')}catch(e){$('#recoveryStatus').textContent='Nicht gespeichert: '+e.message;$('#recoveryDone').disabled=false}
 };
 if(!m.open)m.showModal();
}
// Prüft das Passwort des geöffneten Bestands und gibt den Datenschlüssel zurück.
async function confirmPassword(password){
 const raw=await deriveVaultBytes(password,vaultSalt),probe=await vaultEncrypt(new Uint8Array([1]),'probe');
 try{await vaultDecrypt(probe,'probe',await importVaultKey(raw))}catch{throw Error('Das Passwort stimmt nicht.')}
 return raw;
}
// Verschlüsselt alles neu und tauscht es in einem Schritt. Bricht etwas ab, gilt das alte Passwort weiter.
async function changePassword(password,progress=()=>{}){
 if(!vaultKey||demoMode)throw Error('Bitte zuerst deine eigenen Daten öffnen.');
 await save('Passwort wird geändert');if(vaultError)throw Error(vaultErrorText(vaultError));
 const session=vaultSession,oldKey=vaultKey,salt=crypto.getRandomValues(new Uint8Array(16)),raw=await deriveVaultBytes(password,salt),key=await importVaultKey(raw),files={},docs=data.docs.filter(d=>!d.generated&&!d.demo);
 for(const [i,d] of docs.entries()){
  progress(`Dokument ${i+1} von ${docs.length} wird neu verschlüsselt …`);
  const file=await fileOp('get',d.id);if(!file)throw Error(`Die Datei zu „${d.name}“ fehlt. Lösche den Eintrag unter Dokumente und versuche es noch einmal.`);
  files[d.id]={payload:await vaultEncrypt(await vaultDecrypt(file.payload,'archive:'+d.id,oldKey),'archive:'+d.id,key)};
 }
 progress('Wird gespeichert …');
 if(session!==vaultSession)throw Error('Der Bestand ist nicht mehr geöffnet.');
 await replaceVault(data,files,key,salt);vaultRecovery=false;await forgetSession();await rememberSession(raw);return raw;
}
const newPasswordFields=`<div><label for="newPassword">Neues Passwort <small>Mindestens 12 Zeichen</small></label><input id="newPassword" type="password" minlength="12" autocomplete="new-password" required></div><div><label for="newRepeat">Neues Passwort wiederholen</label><input id="newRepeat" type="password" minlength="12" autocomplete="new-password" required></div>`;
function readNewPassword(){
 const password=$('#newPassword').value;if(password.length<12)throw Error('Das neue Passwort braucht mindestens 12 Zeichen.');
 if(password!==$('#newRepeat').value)throw Error('Die beiden neuen Passwörter stimmen nicht überein.');return password;
}
// Dialog mit Passwortfeldern. work(say) läuft beim Absenden, Fehler stehen im Dialog.
function passwordDialog(title,text,fields,button,selectors,work){
 const m=$('#modal');m.classList.remove('wide-dialog');
 $('#modalcontent').innerHTML=`<h2>${title}</h2><p>${text}</p>${passwordAccount}<div class="stack">${fields}</div><p id="passwordStatus" role="status"></p><div class="actions dialog-actions"><button type="button" id="passwordCancel">Abbrechen</button><button type="submit" class="primary" id="passwordGo">${button}</button></div>`;
 const hide=addPasswordEyes(selectors),say=t=>{$('#passwordStatus').textContent=t};$('#passwordCancel').onclick=()=>m.close();
 let busy=false;m.oncancel=e=>{if(busy)e.preventDefault()};
 $('#modalform').onsubmit=async e=>{
  e.preventDefault();if(busy)return;hide();busy=true;const buttons=[$('#passwordGo'),$('#passwordCancel'),$('#modalClose')];buttons.forEach(b=>b.disabled=true);
  let done=null;try{done=await work(say)}catch(error){say(error.message)}
  busy=false;buttons.forEach(b=>b.disabled=false);done?.();
 };
 if(!m.open)m.showModal();
}
const oldPasswordField='<div><label for="oldPassword">Jetziges Passwort</label><input id="oldPassword" type="password" autocomplete="current-password" required></div>';
const changePasswordUI=()=>passwordDialog('Passwort ändern','Alle Daten und Dokumente werden mit dem neuen Passwort neu verschlüsselt. Ältere Sicherungen öffnest du weiter mit dem alten Passwort.',oldPasswordField+newPasswordFields,'Passwort ändern',['#oldPassword','#newPassword','#newRepeat'],async say=>{
 const password=readNewPassword();say('Passwort wird geprüft …');await confirmPassword($('#oldPassword').value);
 const raw=await changePassword(password,say);return ()=>recoverySheet(raw,'Dein Passwort ist geändert. Der bisherige Schlüssel gilt nicht mehr, hier ist ein neuer.');
});
const recoveryUI=()=>passwordDialog(vaultRecovery?'Neuen Schlüssel erstellen':'Wiederherstellungsschlüssel erstellen',vaultRecovery?'Der bisherige Schlüssel gilt danach nicht mehr. Bitte bestätige mit deinem Passwort.':'Bitte bestätige mit deinem Passwort.',oldPasswordField,'Weiter',['#oldPassword'],async say=>{
 say('Passwort wird geprüft …');const raw=await confirmPassword($('#oldPassword').value);return ()=>recoverySheet(raw);
});
// Auf der Anmeldeseite: mit dem Schlüssel öffnen und gleich ein neues Passwort festlegen.
function forgottenUI(stored){
 if(!stored.metadata?.recovery)return infoDialog('Passwort vergessen','<p>Für diese Daten wurde kein Wiederherstellungsschlüssel erstellt. Ohne das Passwort lassen sie sich nicht öffnen.</p><p>Vielleicht hat dein Browser es gespeichert: In Edge unter Einstellungen, Passwörter und AutoAusfüllen. Achte beim Eintippen auch auf die Feststelltaste.</p>');
 passwordDialog('Passwort vergessen','Gib deinen Wiederherstellungsschlüssel ein und lege ein neues Passwort fest.','<div><label for="recoveryCode">Wiederherstellungsschlüssel</label><input id="recoveryCode" autocomplete="off" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" required></div>'+newPasswordFields,'Neues Passwort speichern',['#newPassword','#newRepeat'],async say=>{
  const password=readNewPassword();say('Schlüssel wird geprüft …');
  const old=await openRecovery(stored.metadata.recovery,$('#recoveryCode').value),key=await importVaultKey(old);
  let snapshot;try{snapshot=await decryptedMetadata(stored.metadata,key)}catch{throw Error('Der Schlüssel gehört zu einem früheren Passwort.')}
  openVaultData(stored,snapshot,key);let raw;
  try{raw=await changePassword(password,say)}catch(error){closeVaultData();throw error}
  return ()=>{go(startPage());refreshLegalMonitor();recoverySheet(raw,'Dein neues Passwort gilt. Der benutzte Schlüssel ist verbraucht, hier ist ein neuer.')};
 });
}
const accessSettings=()=>settingsList('Passwort und Schlüssel',[
 settingsRow('Passwort','Schützt deine Daten und Dokumente.',btn('passwordChange','Ändern')),
 settingsRow('Wiederherstellungsschlüssel',vaultRecovery?'Ist eingerichtet. Damit legst du ein neues Passwort fest, wenn du das alte vergisst.':'Fehlt noch. Vergisst du dein Passwort, sind deine Daten sonst verloren.',btn('recoveryNew',vaultRecovery?'Neu erstellen':'Erstellen',!vaultRecovery))]);

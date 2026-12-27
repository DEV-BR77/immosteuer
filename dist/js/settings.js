'use strict';
// Einstellungen in Unterseiten. Jede Änderung gilt sofort; „Gespeichert.“ erscheint als kurze Meldung.

const SETTINGS_PAGES={
 'Mein Profil':profileSettings,'Sicherung':backupSettings,'Daten':dataSettings,'Assistent & Sprache':voiceSettings,'Rechtsquellen':sourceSettings
};
const settingsRow=(title,text,control)=>`<li class="step setting"><div><strong>${esc(title)}</strong><small>${esc(text)}</small></div>${control}</li>`;
const settingsList=(title,rows)=>`<div class="card"><h2>${esc(title)}</h2><ol>${rows.filter(Boolean).join('')}</ol></div>`;
async function saveSetting(text='Einstellung geändert'){await save(text);notice('Gespeichert.')}

const BACKUP_HOURS=[[1,'Jede Stunde'],[6,'Alle 6 Stunden'],[24,'Einmal am Tag'],[168,'Einmal pro Woche']],BACKUP_KEEP=[3,7,14,30];
// Ein früher frei eingetragener Wert bleibt auswählbar.
const withCurrent=(choices,value,label)=>choices.some(c=>c.value===value)?choices:[...choices,{value,label}];
const shortTime=value=>new Date(value).toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short'});
function backupSettings(){
 if(demoMode){C.innerHTML=`<div class="setup"><div class="card"><h2>Sicherung</h2><p>Gesichert werden nur deine eigenen Daten, nicht die Demo.</p>${btn('storeReal','Zu meinen Daten wechseln',true)}</div></div>`;return}
 const c=data.backupConfig||{},on=backupActive(),last=data.lastBackup,empty=isInitialEmpty();
 const hours=withCurrent(BACKUP_HOURS.map(([value,label])=>({value,label})),c.hours||24,`Alle ${c.hours} Stunden`),keep=withCurrent(BACKUP_KEEP.map(value=>({value,label:`Die letzten ${value}`})),c.keep||7,`Die letzten ${c.keep}`);
 C.innerHTML=`<div class="setup"><p class="lead" id="backupStatus">${last?`Letzte Sicherung: ${esc(shortTime(last.at))}.`:'Es gibt noch keine Sicherung.'}</p>
 ${settingsList('Jetzt sichern',[
  c.directory?settingsRow('In den Sicherungsordner',c.directory,btn('backupNow','Jetzt sichern',true)):'',
  settingsRow('Als Datei herunterladen','Zum Beispiel für einen USB-Stick. Die Datei ist mit deinem Passwort verschlüsselt.',btn('vaultBackup','Herunterladen',!c.directory))])}
 ${settingsList('Automatisch sichern',[
  settingsRow('Ordner',c.directory||'Noch nicht gewählt. Am besten auf einem anderen Laufwerk.',btn('vaultBackupConfig',c.directory?'Ändern':'Ordner wählen',!c.directory)),
  c.directory?settingsRow('Automatische Sicherung','Läuft, solange die App geöffnet und entsperrt ist.',`<select id="backupHours" aria-label="Wie oft sichern">${opts([{value:0,label:'Aus'},...hours],on?c.hours:0)}</select>`):'',
  c.directory?settingsRow('Aufbewahren','Ältere Sicherungen in diesem Ordner werden gelöscht. Andere Dateien bleiben unberührt.',`<select id="backupKeep" aria-label="Wie viele Sicherungen aufbewahren">${opts(keep,c.keep||7)}</select>`):''])}
 <p class="muted" id="backupHint" aria-live="polite"></p><div id="backupPath" class="card" hidden><label for="backupDirectory">Ordner eintragen</label><div class="folder-field"><input id="backupDirectory" placeholder="D:\\Sicherung\\ImmoSteuer"><button type="button" id="backupUse">Übernehmen</button></div></div>
 ${settingsList('Wiederherstellen',[settingsRow('Aus einer Sicherung',empty?'Du brauchst die Datei und das Passwort von damals oder den Schlüssel dazu.':'Geht nur, solange noch nichts eingetragen ist, damit keine Daten überschrieben werden.',`<button type="button" data-act="vaultRestore" ${empty?'':'disabled'}>Datei auswählen</button>`)])}${accessSettings()}</div>`;
 const change=(key,value)=>{data.backupConfig={...data.backupConfig,[key]:value};saveSetting('Sicherung geändert')};
 if(c.directory){$('#backupHours').onchange=e=>change('hours',Number(e.target.value));$('#backupKeep').onchange=e=>change('keep',Number(e.target.value))}
 $('#backupUse').onclick=()=>{const path=$('#backupDirectory').value.trim();if(path)useBackupFolder(path)};
}
async function useBackupFolder(directory){
 data.backupConfig={hours:24,keep:7,...data.backupConfig,directory};await save('Sicherung geändert');render();await runAutoBackup(true);
}
let choosingFolder=false;
async function chooseBackupFolder(){
 if(choosingFolder)return;choosingFolder=true;
 const owner=data;notice('Das Auswahlfenster ist geöffnet. Einen neuen Ordner legst du dort oben links an.');
 try{const result=await localApi('/api/folder/choose',{start:data.backupConfig?.directory||''},620000);if(owner===data&&result.directory)await useBackupFolder(result.directory)}
 catch(e){
  if(owner!==data)return;
  if(e.status!==503)return notice(e.message);
  if(page!=='Sicherung')go('Sicherung');$('#backupHint').textContent=e.message+' Du kannst den Ordner hier eintragen. Er muss schon vorhanden sein.';$('#backupPath').hidden=false;
 }finally{choosingFolder=false}
}

function dataSettings(){
 if(demoMode){C.innerHTML=`<div class="setup">${demoSettings()}</div>`;return}
 C.innerHTML=`<div class="setup">${settingsList('Übernehmen und schützen',[
  settingsRow('Aus Excel übernehmen','Häuser, Wohnungen, Mieter und Verträge auf einmal eintragen.',btn('initialImport','Excel-Import öffnen')),
  settingsRow('Alle Tabellen','Häuser, Mieter und Verträge so, wie sie im Excel-Import stehen.',btn('masterOpen','Ansehen')),
  settingsRow('App sperren','Danach ist wieder dein Passwort nötig. Alles bleibt gespeichert.',btn('vaultLock','Jetzt sperren')),
  data.setupHidden?settingsRow('Einrichtung','Die Liste der ersten Schritte wieder auf der Startseite zeigen.',btn('setupShow','Wieder anzeigen')):'',
  canEnrichDemo(data)?settingsRow('Beispieldaten ergänzen','Kosten und Fahrzeuge zum Musterbestand hinzufügen.',btn('enrichDemo','Ergänzen')):''])}
 ${browserVaultMarkup()}${legacyMarkup()}
 ${settingsList('Löschen',[
  settingsRow('Demo','Entfernt nur die Beispieldaten.',btn('demoDelete','Demo löschen')),
  settingsRow('Alle meine Daten','Entfernt deine Häuser, Buchungen und Dokumente endgültig. Vorher am besten sichern.',plainButton('reset','Alles löschen','danger'))])}</div>`;
}

const checkSetting=(key,title,text)=>settingsRow(title,text,`<input type="checkbox" role="switch" class="switch" data-pref="${key}" aria-label="${esc(title)}" ${assistantPrefs()[key]?'checked':''}>`);
function voiceSettings(){
 C.innerHTML=`<div class="setup">${settingsList('Assistent',[
  checkSetting('quick','Assistent zeigen','Links unten im Menü, auf jeder Seite.'),
  checkSetting('voice','Sprechen und vorlesen','Das Mikrofon hört nur zu, wenn du es anklickst.'),
  checkSetting('autoSpeak','Antworten von selbst vorlesen','Gilt, wenn Sprechen und Vorlesen an ist.')])}
 <div id="modelCard">${settingsList('KI-Modelle',[settingsRow('Wird geladen …','','')])}</div>
 <div class="card"><h2>Falsch verstandene Wörter</h2><p class="muted">Versteht die App einen Namen beim Sprechen falsch, trägst du hier ein, was gemeint ist.</p><div id="voiceCorrectionRows">${voiceCorrectionRows()}</div>${voiceCorrectionFields('voiceSettings')}</div>
 <details class="advanced"><summary>Erweitert</summary>${settingsList('Verhalten',[
  checkSetting('tools','Mit deinen Zahlen rechnen','Der Assistent darf Buchungen nachschlagen und geprüfte Rechenwege nutzen.'),
  checkSetting('semantic','Ähnliche Begriffe finden','Sucht in Dokumenten auch nach verwandten Wörtern. Braucht das Modell „Dokumente durchsuchen“.'),
  settingsRow('Spracherkennung läuft auf','Die Grafikkarte ist schneller, braucht aber eine NVIDIA-Karte mit eingerichtetem CUDA und cuDNN.',`<select id="voiceDevice" aria-label="Spracherkennung läuft auf">${opts([{value:'cpu',label:'Prozessor'},{value:'cuda',label:'Grafikkarte'}],data.voicePrefs?.device||'cpu')}</select>`)])}</details></div>`;
 C.querySelectorAll('[data-pref]').forEach(box=>box.onchange=()=>{data.assistantPrefs={...assistantPrefs(),[box.dataset.pref]:box.checked};saveSetting();updateQuickButton()});
 $('#voiceDevice').onchange=e=>{data.voicePrefs={...data.voicePrefs,device:e.target.value};saveSetting()};
 bindVoiceCorrections();refreshModels();
}

const LEGAL_DAYS=[{value:1,label:'Täglich'},{value:7,label:'Einmal pro Woche'},{value:14,label:'Alle zwei Wochen'},{value:30,label:'Einmal im Monat'}];
function sourceSettings(){
 C.innerHTML=`<div class="setup"><div id="legalSettings"><div class="card"><p class="muted">Wird geladen …</p></div></div>${knowledgeSettings()}</div>`;
 bindKnowledge();renderLegalSettings();refreshLegalMonitor(true);
}
function renderLegalSettings(){
 const box=$('#legalSettings');if(!box||page!=='Rechtsquellen'||!legalState)return;
 const {enabled,days}=legalState;
 box.innerHTML=settingsList('Neue Gesetze und Urteile',[
  settingsRow('Regelmäßig nachsehen','Die App liest dafür nur amtliche Seiten. Deine Daten werden nicht übertragen.',`<input type="checkbox" role="switch" class="switch" id="legalEnabled" aria-label="Regelmäßig nach neuen Gesetzen und Urteilen sehen" ${enabled?'checked':''}>`),
  enabled?settingsRow('Wie oft','Solange die App läuft.',`<select id="legalDays" aria-label="Wie oft nachsehen">${opts(withCurrent(LEGAL_DAYS,days,`Alle ${days} Tage`),days)}</select>`):'',
  settingsRow('Meldungen',[legalPending().length?countOf(legalPending().length,'neue Meldung','neue Meldungen')+' für Vermieter':'',legalStatusText()].filter(Boolean).join('. '),btn('legalOpen','Ansehen'))]);
 const change=async body=>{await setLegalMonitor(body);renderLegalSettings()};
 $('#legalEnabled').onchange=e=>change({enabled:e.target.checked,days});if(enabled)$('#legalDays').onchange=e=>change({enabled,days:Number(e.target.value)});
}

'use strict';
// KI-Modelle: je Aufgabe ein Modell, wählbar in den Einstellungen. Geladen wird nur auf Klick, danach läuft alles auf diesem Rechner.

const MODEL_TASKS=[['llm','Fragen beantworten'],['whisper','Sprache verstehen'],['piper','Vorlesen'],['embedding','Dokumente durchsuchen']];
let modelState=null,modelPoll=null,modelWanted=null;
const modelsOf=kind=>modelState.models.filter(m=>m.kind===kind);
const modelSize=m=>m.gb<.1?`${Math.round(m.gb*1000)} MB`:`${m.gb.toLocaleString('de-DE')} GB`;
function modelInUse(kind){
 const list=modelsOf(kind);
 if(kind==='llm')return list.find(m=>m.active);
 if(kind==='embedding')return assistantPrefs().semantic?list[0]:null;
 return list.find(m=>m.name===data.voicePrefs?.[kind])||list.find(m=>m.installed);
}
const modelLoading=m=>modelState.job.status==='running'&&modelState.job.kind===m.kind&&modelState.job.name===m.name;
const loadingText=()=>modelState.job.percent===null||modelState.job.percent===undefined?'Wird geladen …':`Wird geladen, ${modelState.job.percent} %`;
function modelRows(){
 const job=modelState.job;
 return settingsList('KI-Modelle',[...MODEL_TASKS.filter(([kind])=>modelsOf(kind).length).map(([kind,title])=>{
  const m=modelInUse(kind),loading=modelsOf(kind).find(modelLoading);
  const text=!m?kind==='embedding'?'Ausgeschaltet. Findet auch verwandte Wörter.':'Noch kein Modell gewählt.':`${m.title} (${m.name})${m.installed?'':', noch nicht geladen'}`;
  return settingsRow(title,loading?`${text}. „${loading.title}“: ${loadingText()}`:text,plainButton('modelChoose:'+kind,'Ändern'));
 }),job.status==='error'?settingsRow('Download abgebrochen',job.detail,''):'']);
}
function computerText(){
 const {memory,graphics}=modelState.hardware;
 return `Dein Rechner hat ${memory?memory+' GB Arbeitsspeicher':'unbekannt viel Arbeitsspeicher'} und ${graphics?`eine NVIDIA-Grafikkarte mit ${Math.round(graphics)} GB`:'keine NVIDIA-Grafikkarte'}.`;
}
function modelChoices(kind){
 const used=modelInUse(kind),busy=modelState.job.status==='running';
 return `${kind==='llm'?`<p class="muted">${esc(computerText())}</p>`:''}<ol class="model-list">${modelsOf(kind).map(m=>`<li class="hint"><div><strong>${esc(m.title)}${m.recommended&&modelsOf(kind).length>1?' <span class="pill">Empfohlen</span>':''}</strong><p>${esc(m.text)}</p><small>${esc(m.name)} · ${m.installed?'geladen':'Download '+modelSize(m)}</small></div><div class="actions">${
  modelLoading(m)?`<b role="status">${loadingText()}</b>`:used===m&&m.installed?kind==='embedding'?plainButton('modelOff','Ausschalten'):'<b>Ausgewählt</b>':m.installed?plainButton(`modelUse:${kind}|${m.name}`,'Benutzen','primary'):`<button type="button" data-act="${esc(`modelLoad:${kind}|${m.name}`)}" class="primary" ${busy?'disabled':''}>Laden und benutzen</button>`}</div></li>`).join('')}</ol><p class="muted">Die Dateien kommen aus dem Internet. Deine Daten werden dabei nicht übertragen, die App muss während des Ladens geöffnet bleiben.</p>`;
}
function drawModels(){
 const card=$('#modelCard'),dialog=document.querySelector('[data-model-kind]');
 if(card)card.innerHTML=modelRows();
 if(dialog&&$('#modal').open)dialog.innerHTML=modelChoices(dialog.dataset.modelKind);
}
async function useModel(kind,name){
 if(kind==='llm')await localApi('/api/models/select',{name});
 else if(kind==='embedding'){data.assistantPrefs={...assistantPrefs(),semantic:true};await save('Modell gewählt')}
 else{data.voicePrefs={...data.voicePrefs,[kind]:name};await save('Modell gewählt')}
}
// Läuft auch weiter, wenn jemand während des Ladens eine andere Seite öffnet.
async function refreshModels(){
 clearTimeout(modelPoll);const owner=data;
 try{
  modelState=await localApi('/api/models');if(owner!==data)return;
  if(modelWanted&&modelState.job.status==='done'&&modelState.job.name===modelWanted.name){const {kind,name}=modelWanted;modelWanted=null;await useModel(kind,name);notice('Das neue Modell ist geladen und wird jetzt benutzt.');return refreshModels()}
  if(modelState.job.status==='error'&&modelWanted){modelWanted=null;notice(modelState.job.detail)}
  drawModels();if(modelState.job.status==='running')modelPoll=setTimeout(refreshModels,2500);
 }catch(e){const card=$('#modelCard');if(card)card.innerHTML=settingsList('KI-Modelle',[settingsRow('Gerade nicht erreichbar',e.message,'')])}
}
function modelAction(key,value){
 const [kind,name]=(value||'').split('|'),run=async work=>{try{await work();await refreshModels()}catch(e){notice(e.message)}};
 const actions={
  modelChoose:()=>{if(modelState)infoDialog(MODEL_TASKS.find(t=>t[0]===value)[1],`<div data-model-kind="${esc(value)}">${modelChoices(value)}</div>`)},
  modelUse:()=>run(async()=>{await useModel(kind,name);notice('Gespeichert.')}),
  modelLoad:()=>run(async()=>{await localApi('/api/models/install',{kind,name,confirm:true});modelWanted={kind,name}}),
  modelOff:()=>run(async()=>{data.assistantPrefs={...assistantPrefs(),semantic:false};await save('Modell ausgeschaltet');const box=C.querySelector('[data-pref=semantic]');if(box)box.checked=false})
 };
 if(!actions[key])return false;
 actions[key]();return true;
}

'use strict';
// Verwaltung der lokalen KI- und Sprachmodelle.

let modelPoll=null;
function modelGroupSelection(models,kind,pref,semantic){
 if(kind==='llm')return models.find(m=>m.active)||null;
 if(kind==='embedding')return semantic?models.find(m=>m.installed)||null:null;
 return pref[kind]?models.find(m=>m.name===pref[kind])||null:models.find(m=>m.installed)||null;
}
function modelManagerMarkup(r,pref={},semantic=false,opened=new Set()){
 const busy=r.job.status==='running',labels={llm:'Ollama',whisper:'Whisper',piper:'Piper',embedding:'Semantische Suche'},roles={llm:'KI-Sprachmodell',whisper:'Sprache → Text',piper:'Text → Sprache',embedding:'Ollama · Embeddings'};
 const device=pref.device==='cuda'?'NVIDIA CUDA · float16':'CPU · int8';
 const groups=['llm','whisper','piper','embedding'].filter(kind=>r.models.some(m=>m.kind===kind));
 return `<div class="model-download" role="status"><div><strong>Downloadstatus</strong><span class="muted">${esc(r.job.detail||'Kein Download aktiv')}${r.job.name&&busy?' · '+esc(r.job.name):''}</span></div><span class="pill ${r.job.status==='error'?'warning':''}">${esc({idle:'Bereit',running:'Lädt',done:'Fertig',error:'Fehler'}[r.job.status]||'Unbekannt')}</span></div><div class="model-groups">${groups.map(kind=>{
 const models=r.models.filter(m=>m.kind===kind),active=modelGroupSelection(models,kind,pref,semantic),count=models.filter(m=>m.installed).length;
 const status=active?(active.installed?'Ausgewählt':'Nicht installiert'):kind==='embedding'&&!semantic?'Deaktiviert':'Nicht ausgewählt';
 const hardware=kind==='whisper'?' · '+device:kind==='piper'?' · CPU':'';
 return `<details class="model-group" data-model-group="${kind}" ${opened.has(kind)?'open':''}><summary><span class="model-group-title"><strong>${labels[kind]}</strong><small>${roles[kind]}</small></span><span class="model-current"><strong>${esc(active?.name||(kind==='embedding'&&!semantic?'Optional':'Kein Modell ausgewählt'))}</strong><small>${count} von ${models.length} installiert${hardware}</small></span><span class="pill model-state ${active&&!active.installed?'warning':''}">${status}</span><span class="model-chevron" aria-hidden="true"></span></summary><div class="model-group-body">${models.map(m=>{
 const selected=active?.name===m.name;
 return `<div class="item model-option"><div><strong>${esc(m.name)}</strong><small>${esc(m.description)} · ${esc(m.size)}</small></div><div class="actions"><span class="pill ${m.installed?'':'warning'}">${selected&&m.installed?'Ausgewählt':m.installed?'Installiert':'Fehlt'}</span>${m.installed?`<button data-model-select="${esc(kind)}|${esc(m.name)}" ${selected?'disabled':''}>Auswählen</button>`:`<button data-model-install="${esc(kind)}|${esc(m.name)}" ${busy?'disabled':''}>Installieren</button>`}</div></div>`
 }).join('')}${kind==='whisper'?`<div class="model-hardware"><label for="managerDevice">Hardwarebeschleunigung</label><select id="managerDevice"><option value="cpu" ${pref.device!=='cuda'?'selected':''}>CPU · int8 (kompatibel)</option><option value="cuda" ${pref.device==='cuda'?'selected':''}>NVIDIA CUDA · float16</option></select><p class="muted">CUDA benötigt passende Treiber, CUDA und cuDNN. Bei Speicherproblemen kleinere Modelle wählen.</p></div>`:kind==='piper'?'<p class="muted model-hardware">Ausführung lokal auf der CPU.</p>':''}</div></details>`
 }).join('')}</div><details class="subnote"><summary>Hinweise zu Installation und Datenschutz</summary><p>Modelle werden nur nach ausdrücklicher Bestätigung aus dem Internet geladen. Danach erfolgt die Verarbeitung lokal. Den lokalen Dienst während eines Downloads nicht beenden.</p></details>`;
}
async function modelManager(){
 const container=$('#modelManager'),owner=data;if(!container)return;
 clearTimeout(modelPoll);
 const request=Symbol();container.modelRequest=request;
 const valid=()=>page==='Assistent & Sprache'&&owner===data&&$('#modelManager')===container&&container.modelRequest===request;
 try{
  const r=await localApi('/api/models');if(!valid())return;
  const pref=data.voicePrefs||{},semantic=typeof assistantPrefs==='function'&&assistantPrefs().semantic,busy=r.job.status==='running';
  const signature=JSON.stringify([r,pref,semantic]);
  if(container.modelSignature!==signature){
   const opened=new Set([...container.querySelectorAll('details[data-model-group][open]')].map(e=>e.dataset.modelGroup));
   const previous=document.activeElement,focusWithin=previous&&container.contains(previous),focusedGroup=focusWithin?previous.closest('[data-model-group]')?.dataset.modelGroup:null,focusedId=focusWithin?previous.id:null,focusedModel=focusWithin?(previous.dataset.modelSelect||previous.dataset.modelInstall):null;
   container.innerHTML=modelManagerMarkup(r,pref,semantic,opened);container.modelSignature=signature;
   const device=container.querySelector('#managerDevice');if(device)device.onchange=async e=>{if(owner!==data)return;data.voicePrefs||={};data.voicePrefs.device=e.target.value;await save();modelManager()};
   container.querySelectorAll('[data-model-install]').forEach(b=>b.onclick=async()=>{if(owner!==data)return;const [kind,name]=b.dataset.modelInstall.split('|');if(!confirm(name+' jetzt aus dem Internet herunterladen? Je nach Modell werden mehrere GB benötigt.'))return;b.disabled=true;try{await localApi('/api/models/install',{kind,name,confirm:true});if(owner===data)modelManager()}catch(e){if(owner===data){b.disabled=false;notice(e.message)}}});
   container.querySelectorAll('[data-model-select]').forEach(b=>b.onclick=async()=>{if(owner!==data)return;const [kind,name]=b.dataset.modelSelect.split('|');b.disabled=true;try{if(kind==='llm'){await localApi('/api/models/select',{name})}else if(kind==='embedding'&&typeof assistantPrefs==='function'){data.assistantPrefs={...assistantPrefs(),semantic:true};await save();const box=C.querySelector('[data-pref=semantic]');if(box)box.checked=true}else{data.voicePrefs||={};data.voicePrefs[kind]=name;await save()}if(owner===data){notice('Modell ausgewählt.');modelManager()}}catch(e){if(owner===data){b.disabled=false;notice(e.message)}}});
   if(focusWithin){const controls=[...container.querySelectorAll('[data-model-select],[data-model-install]')];const target=(focusedId&&document.getElementById(focusedId))||controls.find(e=>!e.disabled&&(e.dataset.modelSelect||e.dataset.modelInstall)===focusedModel)||(focusedGroup&&container.querySelector('[data-model-group="'+focusedGroup+'"] summary'));target?.focus({preventScroll:true})}
  }
  if(busy)modelPoll=setTimeout(modelManager,2500);
 }catch(e){if(valid()){container.modelSignature=null;container.textContent='Lokalen Server über start.cmd starten. '+e.message}}
}

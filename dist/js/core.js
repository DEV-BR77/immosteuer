'use strict';
// Gemeinsame Helfer: Formatierung, Dialoge, Zugriff auf den lokalen Server, Farbschema.

const $=s=>document.querySelector(s), C=$('#content'), euro=n=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(n||0), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), id=()=>crypto.randomUUID();

const notice=(t)=>{let e=$('#toast');e.textContent=t;e.style.display='block';setTimeout(()=>e.style.display='none',4000)};const list=()=>data.entries.filter(e=>e.date.startsWith(year)&&(!filter||e.object===filter));const sums=es=>({inc:es.filter(e=>e.kind==='Einnahme').reduce((s,e)=>s+Number(e.amount),0),cost:es.filter(e=>e.kind==='Ausgabe').reduce((s,e)=>s+Number(e.amount),0)});const name=o=>data.objects.find(x=>x.id===o)?.name||'Übergreifend';const opts=(a,v)=>a.map(x=>`<option value="${esc(x.value??x)}" ${String(x.value??x)===String(v)?'selected':''}>${esc(x.label??x)}</option>`).join('');const objopts=(v)=>opts([{value:'',label:'Übergreifend'},...data.objects.map(o=>({value:o.id,label:o.name}))],v);const objfilter=()=>`<select id="filter">${opts([{value:'',label:'Alle Objekte'},...data.objects.map(o=>({value:o.id,label:o.name}))],filter)}</select>`;
const card=(label,value,detail)=>`<div class="card kpi"><div class="label">${label}</div><div class="value">${value}</div><div class="muted">${detail}</div></div>`;const heading=(t,a='')=>`<div class="toolbar"><h2 style="margin:0">${t}</h2><div class="actions">${a}</div></div>`;const btn=(a,t,primary=false)=>`<button data-act="${a}" class="${primary?'primary':''}">${t}</button>`;

// Knöpfe der Seite stehen neben den Reitern, damit der Inhalt oben beginnt.
const pageActions=html=>{$('#pageActions').innerHTML=html};

function field(k,l,v,type='number'){return `<div><label for="${k}">${l}</label><input id="${k}" type="${type}" min="0" step="any" value="${esc(v)}"></div>`}
function download(n,s,t='text/plain'){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:t}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function modal(title,html,fn){$('#modal').classList.remove('wide-dialog');$('#modalcontent').innerHTML=`<h2>${title}</h2>${html}<div class="actions" style="margin-top:20px;justify-content:end"><button type="button" id="cancel">Abbrechen</button><button type="submit" class="primary">Speichern</button></div>`;$('#cancel').onclick=()=>$('#modal').close();$('#modalform').onsubmit=e=>{e.preventDefault();if(fn(new FormData(e.target))===false)return;$('#modal').close();save();render()};$('#modal').showModal()}
const input=(name,label,type='text',value='')=>`<div><label>${label}</label><input name="${name}" type="${type}" value="${esc(value)}" required ${type==='number'?'min="0" step="0.01"':''}></div>`;

const apiAvailable=()=>location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname);
async function localApi(path,body,timeout=20000){if(!apiAvailable())throw Error('Lokalen Server über start.cmd starten (nicht die HTML-Datei direkt öffnen).');const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);try{const r=await fetch(path,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:controller.signal});let result;try{result=await r.json()}catch{throw Error('Lokale ImmoSteuer-API nicht verfügbar. Server starten.')}if(!r.ok)throw Object.assign(Error(result.error||'Lokale Anfrage fehlgeschlagen.'),{status:r.status});return result}finally{clearTimeout(timer)}}

// Hell oder dunkel. Ohne eigene Wahl gilt die Einstellung von Windows.
const THEME_ICONS={light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',dark:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'};
const systemDark=()=>!!window.matchMedia?.('(prefers-color-scheme: dark)').matches;
function setTheme(theme,store=true){
 if(!['system','light','dark'].includes(theme))theme='system';
 document.documentElement.setAttribute('data-theme',theme);if(store)try{localStorage.setItem('immosteuer-theme',theme)}catch{}
 const dark=theme==='dark'||theme==='system'&&systemDark(),button=$('#theme'),label=dark?'Helle Ansicht einschalten':'Dunkle Ansicht einschalten';
 button.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${THEME_ICONS[dark?'light':'dark']}</svg>`;button.title=label;button.setAttribute('aria-label',label);
 button.onclick=()=>setTheme(dark?'light':'dark');
}
if(document.documentElement){
 let saved='system';try{saved=localStorage.getItem('immosteuer-theme')||'system'}catch{}setTheme(saved,false);
 window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(document.documentElement.getAttribute('data-theme')==='system')setTheme('system',false)});
}

'use strict';
// Fehlt ein Teil der App, funktioniert sie nur halb. Deshalb lädt die Seite dann bis zu dreimal neu und meldet es, wenn das nicht hilft.
(()=>{
 const key='immosteuer-neu-geladen',tries=()=>Number(sessionStorage.getItem(key)||0);let failed=false;
 window.addEventListener('error',e=>{
  if(e.target?.tagName!=='SCRIPT'||failed)return;failed=true;
  if(tries()<3){sessionStorage.setItem(key,tries()+1);setTimeout(()=>location.reload(),500);return}
  window.addEventListener('load',()=>{document.body.textContent='Die App wurde nicht vollständig geladen. Bitte prüfe, ob das Startfenster noch offen ist, und drücke dann F5.'});
 },true);
 window.addEventListener('load',()=>{if(!failed)sessionStorage.removeItem(key)});
})();

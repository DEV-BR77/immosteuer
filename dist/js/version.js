'use strict';
// Kennung dieses Stands. Bei jedem Teststand hochzählen; der Server liest dieselbe Datei beim Start.
const APP_VERSION='0.4.0 · Teststand 10';

// Meldet, wenn der laufende Server nicht zu den Dateien dieser Oberfläche passt.
async function checkVersion(){
 const box=$('#versionWarning');
 try{
  const server=await localApi('/api/config'),same=server.version===APP_VERSION&&!server.outdated;
  box.hidden=same;
  if(!same)box.textContent=server.version&&server.version!==APP_VERSION&&!server.outdated?`Diese Seite (${APP_VERSION}) passt nicht zum Server (${server.version}). Bitte die Seite mit Strg+F5 neu laden.`:`Der laufende Server ist veraltet (${server.version||'ältere Version'}). Bitte start.cmd noch einmal öffnen, er wird dann ersetzt.`;
 }catch{box.hidden=true}
}

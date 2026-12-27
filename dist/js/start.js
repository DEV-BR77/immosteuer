'use strict';
// Startet die Oberfläche. Muss als letzte Datei geladen werden.

$('#appVersion').textContent=APP_VERSION;
if(document.documentElement){checkVersion();startUpdateCheck();setInterval(checkVersion,60000);startScreen();setInterval(()=>{if(vaultKey)refreshLegalMonitor()},60000)}else render();
$('#modalClose').onclick=()=>$('#modal').close();
$('#assistantQuick').onclick=()=>{if(vaultKey||!document.documentElement)openQuickAssistant()};
$('#assistantClose').onclick=closeQuickAssistant;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&quickOpen&&!$('#modal').open)closeQuickAssistant()});

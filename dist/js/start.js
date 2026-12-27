'use strict';
// Startet die Oberfläche. Muss als letzte Datei geladen werden.

$('#appVersion').textContent=APP_VERSION;
if(document.documentElement){checkVersion();setInterval(checkVersion,60000);startScreen();setInterval(()=>{if(vaultKey)automaticAnalysisTick()},30*60*1000);setInterval(()=>{if(vaultKey)refreshLegalMonitor(page==='Einstellungen'||page==='Steueranalyse')},60000)}else{runAutomaticAnalysis('Teststart');render()};
$('#assistantQuick').onclick=()=>{if(vaultKey||!document.documentElement)openQuickAssistant()};
$('#assistantClose').onclick=closeQuickAssistant;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&quickOpen&&!$('#modal').open)closeQuickAssistant()});

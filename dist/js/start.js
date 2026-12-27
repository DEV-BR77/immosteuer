'use strict';
// Startet die Oberfläche. Muss als letzte Datei geladen werden.

if(document.documentElement){vaultScreen();setInterval(()=>{if(vaultKey)automaticAnalysisTick()},30*60*1000);setInterval(()=>{if(vaultKey)refreshLegalMonitor(page==='Einstellungen'||page==='Steueranalyse')},60000)}else{runAutomaticAnalysis('Teststart');render()};
$('#assistantQuick').onclick=()=>{if(vaultKey||!document.documentElement)openQuickAssistant()};
$('#assistantClose').onclick=closeQuickAssistant;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&quickOpen&&!$('#modal').open)closeQuickAssistant()});

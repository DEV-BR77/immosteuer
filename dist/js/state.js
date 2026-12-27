'use strict';
// Datenbestand im Arbeitsspeicher, Speichern, aktuelle Seite und Menü.

const demo=makeDemo();
let data;
try{const old=document.documentElement?null:JSON.parse(localStorage.getItem('immosteuer-v1'));const pureOld=old&&old.objects?.length===3&&old.objects.every((o,i)=>o.id===['a','b','c'][i])&&old.entries?.length===192&&old.entries.every(e=>['Miete','Objektkosten'].includes(e.label))&&!old.docs?.length&&!old.templates?.length&&old.profile==='offen';data=document.documentElement?emptyPortfolio():!old||pureOld?demo:old}catch{data=demo}
data.analysisFacts||={};data.vehicles||=[];data.master||={};
const save=(reason='Daten geändert')=>{try{runAutomaticAnalysis(reason);delete data.autoAnalysisError}catch(e){data.autoAnalysisError='Automatische Prüfung fehlgeschlagen. Daten wurden separat gespeichert.';console.error('Automatische Steuerprüfung:',e)}refreshAnalysisBadge();if(!document.documentElement)return localStorage.setItem('immosteuer-v1',JSON.stringify(data));if(vaultKey&&data.personalTax&&!personalRefreshBusy)setTimeout(()=>{if(vaultKey)refreshPersonalModels()},0);return enqueueVaultSave()};
let page='Übersicht', year='2026', filter='';
const tabs=[['Übersicht','◫'],['Objekte & Wohnungen','⌂'],['Buchungen','▤'],['Kontoauszüge','▥'],['Fahrzeuge','▰'],['Stammdaten','▦'],['Dokumentenarchiv','▧'],['Mietdokumente','✎'],['Steueranalyse','◈'],['KI-Assistent','✳'],['Szenariorechner','∑'],['Einstellungen','⚙']];

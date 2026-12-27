'use strict';
// Datenbestand im Arbeitsspeicher, Speichern, aktuelle Seite.

const demo=makeDemo();
let data;
try{const old=document.documentElement?null:JSON.parse(localStorage.getItem('immosteuer-v1'));const pureOld=old&&old.objects?.length===3&&old.objects.every((o,i)=>o.id===['a','b','c'][i])&&old.entries?.length===192&&old.entries.every(e=>['Miete','Objektkosten'].includes(e.label))&&!old.docs?.length&&!old.templates?.length&&old.profile==='offen';data=document.documentElement?emptyPortfolio():!old||pureOld?demo:old}catch{data=demo}
data.analysisFacts||={};data.vehicles||=[];data.master||={};
const save=(reason='Daten geändert')=>{try{runAutomaticAnalysis(reason);delete data.autoAnalysisError}catch(e){data.autoAnalysisError='Automatische Prüfung fehlgeschlagen. Daten wurden separat gespeichert.';console.error('Automatische Steuerprüfung:',e)}if(!document.documentElement)return localStorage.setItem('immosteuer-v1',JSON.stringify(data));if(vaultKey&&data.personalTax&&!personalRefreshBusy)setTimeout(()=>{if(vaultKey)refreshPersonalModels()},0);return enqueueVaultSave()};
let page='Übersicht', year=String(new Date().getFullYear()), filter='';

// Die App arbeitet mit dem laufenden Jahr. Ist dafür noch nichts eingetragen, bleibt das letzte Jahr mit Daten sichtbar, zum Beispiel Anfang Januar.
function dataYears(){
 const years=new Set([...data.entries.filter(e=>!e.planned),...(data.bankRows||[])].map(x=>String(x.date).slice(0,4)));
 for(const [y,houses] of Object.entries(data.houseYears||{}))if(Object.values(houses).some(h=>Object.values(h).some(filled)))years.add(y);
 return [...years].filter(y=>/^\d{4}$/.test(y)).sort();
}
function defaultYear(){const now=today().slice(0,4),years=dataYears().filter(y=>y<=now);return years.includes(now)||!years.length?now:years.at(-1)}
const TAX_PAGES=['Steuern sparen','Steueranalyse','Szenariorechner','Fahrzeuge'];
// Nur bei den Steuern ist ein anderes Jahr sinnvoll, zum Beispiel für die Erklärung des Vorjahres.
function yearChoices(){
 if(!TAX_PAGES.includes(page))return [];const now=today().slice(0,4),next=String(Number(now)+1);
 return [...new Set([...Object.keys(yearRules).filter(y=>y<=next),...dataYears(),now,year])].sort().reverse().map(y=>({value:y,label:y>now?y+' (Vorschau)':y}));
}
function renderYear(){const choices=yearChoices();$('#yearBox').innerHTML=choices.length>1?`<label class="year-pick">Jahr <select id="year">${opts(choices,year)}</select></label>`:''}

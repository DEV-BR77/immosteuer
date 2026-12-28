'use strict';
// Seitenaufbau, Menüwechsel und Aktionen der Schaltflächen.

const PAGES={
 'Einstieg':()=>welcomeUI(),'Einrichtung':()=>setupUI(),'Haus':()=>houseUI(),'Übersicht':()=>homeUI(),'Hinweise':()=>hintsUI(),
 'Häuser':()=>objectsUI(),'Mieter':()=>tenantsUI(),'Nebenkosten':()=>chargesUI(),'Schreiben':()=>lettersUI(),
 'Buchungen':()=>bookingsUI(),'Lieferanten':()=>suppliersUI(),'Kontoauszüge':()=>bankUI(),'Mieteingänge':()=>rentUI(),'Auswertung':()=>reportsUI(),
 'Dokumente':()=>archiveUI(),'Dokument anlernen':()=>learnUI(),
 'Steuern sparen':()=>taxUI(),'Anlage V':()=>formUI(),'Spielraum':()=>marginUI(),'Vergleiche':()=>comparisonsUI(),'Persönliche Abzüge':()=>personalUI(),'Bescheide':()=>assessmentsUI(),'Gesetze & Urteile':()=>legalUI(),'Fahrtenbuch':()=>logbookUI(),'Fahrzeuge':()=>vehiclesUI(),
 'Stammdaten':()=>masterDataUI()
};
// Unterseiten ohne eigenen Reiter nennen ihren Namen selbst, sonst steht oben der Menüpunkt.
const PAGE_TITLES={'Einrichtung':'Einrichtung','Dokument anlernen':'Dokument hinzufügen','Persönliche Abzüge':'Persönliche Abzüge','Stammdaten':'Alle Tabellen'};
function renderNavigation(){updateQuickButton();$('#title').textContent=PAGE_TITLES[page]||sectionOf(page)?.name||page;$('#nav').innerHTML=navMarkup();$('#subnav').innerHTML=subnavMarkup()}
function render(){renderNavigation();renderStoreSwitch();renderYear();pageActions('');(SETTINGS_PAGES[page]||PAGES[page])()}

const closeModal=()=>{if($('#modal').open)$('#modal').close()};
// Öffnen einer Seite aus einer Schaltfläche heraus
const PAGE_ACTIONS={tax:'Steuern sparen',vehiclesOpen:'Fahrzeuge',suppliersOpen:'Lieferanten',legalOpen:'Gesetze & Urteile',bankOpen:'Kontoauszüge',archiveOpen:'Dokumente',masterOpen:'Stammdaten',profileOpen:'Mein Profil',objects:'Häuser'};
const ACTIONS={
 legalManual:()=>legalManualUI(),legalInspect:v=>{closeModal();legalInspectUI(v)},legalReview:async v=>{closeModal();await legalReviewUI(v)},assessmentReview:v=>assessmentReviewUI(v),
 ownerNew:()=>ownerUI(''),ownerEdit:v=>ownerUI(v),ownerDelete:v=>deleteOwner(v),houseShares:v=>sharesUI(v),
 bankImport:()=>openBankImport(),bankMatch:v=>bankMatch(v),csvImport:()=>openCSV(),
 bankUnlink:async v=>{const row=(data.bankRows||[]).find(x=>x.id===v);if(row&&confirm('Nur die Zuordnung lösen?')){delete row.entryId;await save();render()}},
 importDoc:()=>{closeModal();current=null;go('Dokument anlernen');$('#upload').click()},bookdoc:v=>bookingFromDoc(v),
 initialImport:()=>initialImportUI(),masterNew:()=>editMaster(masterTab,-1),masterEdit:v=>editMaster(masterTab,Number(v)),
 tenantNew:()=>editMaster('Mieter',-1),tenantEdit:v=>editMaster('Mieter',masterRows('Mieter').findIndex(r=>r['Mieter-ID']===v)),contractEdit:v=>editMaster('Mietverträge',masterRows('Mietverträge').findIndex(r=>r['Vertrag-ID']===v)),
 legacyImport:()=>importLegacy(),legacyDelete:()=>deleteLegacy(),browserVaultDelete:()=>deleteBrowserVault(),vaultLock:()=>lockVault(),
 passwordChange:()=>changePasswordUI(),recoveryNew:()=>recoveryUI(),vaultBackup:()=>exportVaultBackup(),vaultRestore:()=>restoreVaultUI(),vaultBackupConfig:()=>chooseBackupFolder(),backupNow:()=>runAutoBackup(true),
 enrichDemo:()=>{if(!canEnrichDemo(data))return notice('Das geht nur, solange die Demo unverändert ist.');addDemoCosts(data);save();go('Übersicht')},
 reset:async()=>{
  if(prompt('Alle deine Häuser, Buchungen, Fahrzeuge und Dokumente werden gelöscht. Ohne Sicherung lassen sie sich nicht wiederherstellen. Die Demo bleibt erhalten. Tippe LÖSCHEN ein, um fortzufahren.')!=='LÖSCHEN')return;
  try{await replaceVault(emptyPortfolio());current=null;letterDraft=null;go(startPage());notice('Alles gelöscht. Du kannst neu beginnen.')}catch(e){notice('Löschen fehlgeschlagen: '+e.message)}
 },
 addvehicle:()=>editVehicle(''),editvehicle:v=>editVehicle(v),
 delvehicle:v=>{if(logbookOf(v,true).length)return notice('Zu diesem Fahrzeug gibt es ein Fahrtenbuch. Hebe es auf und trag beim Fahrzeug das Verkaufsdatum ein.');if(data.entries.some(e=>e.vehicleId===v))return notice('Zu diesem Fahrzeug gibt es noch Buchungen. Entferne dort zuerst das Fahrzeug.');if(confirm('Fahrzeug löschen?')){data.vehicles=data.vehicles.filter(x=>x.id!==v);save();render()}},
 addobj:()=>addHouse(),unitNumbers:v=>unitNumbers(v),unit:v=>addUnit(v),categoryReview:()=>categoryReviewUI(),addentry:()=>entryUI(''),editentry:v=>entryUI(v),
 unlinkdoc:v=>{if(!confirm('Den Beleg von dieser Buchung lösen? Beide bleiben erhalten.'))return;const e=data.entries.find(x=>x.id===v);if(e)delete e.docId;closeModal();save();render()},
 delentry:v=>{const x=data.entries.find(e=>e.id===v);if(!x||!confirm(`Diese Buchung löschen? ${showDate(x.date)}, ${x.label}, ${euro(x.amount)}`))return;releaseBankRow(x);data.entries=data.entries.filter(e=>e!==x);closeModal();save();render()},
 csv:()=>{
  const rows=[['Datum','Objekt','Wohnung','Art','Kategorie','Beschreibung','Betrag','Dokument-ID','Dokument','Lieferant'],...listStates.bookings.shown.map(x=>[x.date,name(x.object),x.unit,x.kind,x.category,x.label,x.amount,x.docId||'',data.docs.find(d=>d.id===x.docId)?.name||'',entrySupplier(x)])];
  download('buchungen-'+today()+'.csv','\uFEFF'+rows.map(r=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(';')).join('\n'),'text/csv');
 },
 view:async v=>{
  const d=data.docs.find(x=>x.id===v);if(!d)return;
  if(d.generated&&d.legalMeta)return openLegalArchive(d);
  if(d.generated)return openLetter(letterOf(d));
  const file=await getBlob(v)||demoInvoice(d);if(!file)return notice('Die Datei fehlt.');
  closeModal();current={...d,fields:structuredClone(d.fields),file};go('Dokument anlernen');
 },
 deldoc:async v=>{
  if(data.entries.some(e=>e.docId===v))return notice('Dieser Beleg gehört zu einer Buchung. Löse ihn dort zuerst.');
  if(!confirm('Dokument löschen?'))return;
  data.docs=data.docs.filter(x=>x.id!==v);if(data.assessmentReviews)delete data.assessmentReviews[v];data.letters=(data.letters||[]).filter(x=>x.id!==v);
  await save();if(!vaultError)await delBlob(v).catch(e=>notice('Datei nicht gelöscht: '+e.message));render();
 }
};
async function act(action){
 const [key,...rest]=action.split(':'),value=rest.join(':');
 if([onboardingAction,setupAction,taxAction,formAction,assessmentAction,vehicleAction,logbookAction,priceAction,hintsAction,marginAction,legalAction,rentAction,letterAction,chargeAction,modelAction].some(handle=>handle(key,value)))return;
 if(PAGE_ACTIONS[key])return go(PAGE_ACTIONS[key]);
 await ACTIONS[key]?.(value);
}
// Eine Jahresauswahl gilt nur im selben Menüpunkt. keepYear: Angaben für das gewählte Jahr ergänzen und zurückkehren.
function go(p,keepYear=false){
 if(letterDraft?.dirty&&!confirm('Das Schreiben ist nicht gespeichert. Trotzdem verlassen?'))return;
 letterDraft=null;
 const section=sectionOf(p)?.name;if(!keepYear&&(section==='Start'||section!==sectionOf(page)?.name))year=defaultYear();
 // Eine Auswahl wie „Diese Buchungen“ gilt nur für den einen Besuch.
 for(const state of Object.values(listStates))state.only=null;
 page=p;setupOpen=null;setupReturn='';setupSaid='';render();refreshAssistantPage();window.scrollTo(0,0);
}
document.addEventListener('click',e=>{if(document.documentElement&&!vaultKey)return;const p=e.target.closest('[data-page]'),b=e.target.closest('[data-act]');if(p)go(p.dataset.page);if(b)act(b.dataset.act)});
document.addEventListener('change',e=>{if(document.documentElement&&!vaultKey)return;if(e.target.id==='year'){year=e.target.value;render()}});

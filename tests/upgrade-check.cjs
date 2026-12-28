'use strict';
// Legt mit der alten Version Daten an, aktualisiert über den Knopf in der App und prüft danach, ob alles noch da ist.
// Aufruf: node tests/upgrade-check.cjs create|update|verify http://127.0.0.1:8765 [Version], Passwort in CHECK_PASSWORD
const assert=require('node:assert');
const {chromium}=require(process.env.PLAYWRIGHT||'playwright-core');
const [,,phase,url,version]=process.argv,password=process.env.CHECK_PASSWORD;
// Jeder Schritt steht mit Uhrzeit im Protokoll, und ein hängender Schritt beendet die Prüfung mit Fehler.
let step='Browser starten';const at=name=>{step=name;console.log(new Date().toISOString().slice(11,19),name)};
setTimeout(()=>{console.error('Hängt bei: '+step);process.exit(1)},(phase==='update'?18:6)*60000).unref();
const file='Beleg aus der alten Version äöü';
(async()=>{
 const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'msedge'}),errors=[],p=await browser.newPage();
 p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.stack||e.message));p.on('dialog',d=>d.accept());
 const login=async()=>{await p.goto(url);await p.fill('#vaultPassword',password);await p.click('#vaultForm button[type=submit]');await p.waitForSelector('#nav button',{timeout:20000})};
 // Bis 0.8.2 fehlte unter Windows manchmal ein Teil der Seite. Dort hilft neu laden, die neue Version muss ohne auskommen.
 const loginOld=async()=>{try{await login()}catch{console.log('Alte Version nicht vollständig geladen, zweiter Versuch');errors.length=0;await login()}};
 const actions={
  async create(){
   await p.goto(url);await p.click('#startReal');await p.fill('#vaultPassword',password);await p.fill('#vaultRepeat',password);await p.click('#vaultForm button[type=submit]');
   await p.waitForSelector('#recoveryKept');await p.check('#recoveryKept');await p.click('#recoveryDone');await p.click('#audienceAll');await p.waitForSelector('#nav button');
   // Der Demobestand als eigene Daten: Häuser, Mieter, Buchungen, Fahrzeuge, Bank und Nebenkosten auf einmal.
   await p.evaluate(async text=>{const audience=data.audience;data=makeDemo();data.audience=audience;data.demoVersion=0;await putBlob('alt',new File([text],'alt.txt',{type:'text/plain'}));data.docs.push({id:'alt',name:'alt.txt',type:'Rechnung',object:'a',date:'2026-05-04',fields:[{name:'Lieferant',value:'Alt GmbH'}],textByPage:{1:text}});await save();await vaultQueue;if(vaultError)throw vaultError},file);
  },
  async update(){
   at('Anmelden');await loginOld();at('Nach Update suchen');await p.evaluate(()=>checkForUpdate());await p.click('#updateNow');at('Update starten');await p.click('#updateStart');at('Auf neue Version warten');
   // Das Fenster lädt neu, sobald die neue Version läuft. Ein geänderter Installer kann einige Minuten brauchen.
   const end=Date.now()+15*60000;let now='';
   while(Date.now()<end){now=await fetch(url+'/api/config',{signal:AbortSignal.timeout(5000)}).then(r=>r.json()).then(c=>c.version).catch(()=>'');if(now===version)break;await new Promise(r=>setTimeout(r,2000))}
   assert.strictEqual(now,version);errors.length=0;
  },
  async verify(){
   await login();
   const found=await p.evaluate(async()=>{return {file:await (await getBlob('alt')).text(),entries:data.entries.length,houses:data.objects.length,vehicles:data.vehicles.length,tenants:masterRows('Mieter').length,bank:data.bankRows.length,sum:Math.round(data.entries.reduce((n,e)=>n+Number(e.amount),0)*100)}});
   assert.strictEqual(found.file,file);assert(found.entries>1000&&found.houses===8&&found.vehicles===2&&found.tenants===32&&found.bank===2&&found.sum>0,JSON.stringify(found));
   const pages=await p.evaluate(()=>MENU.flatMap(m=>m.pages.flatMap(x=>[x.page,...(x.also||[]).filter(n=>n!=='Haus')])));
   for(const x of pages){await p.evaluate(x=>go(x),x);await p.waitForTimeout(100);assert((await p.textContent('#content')).trim().length>10,x+' is empty')}
   await p.evaluate(async()=>{data.objects[0].name='Nach dem Update';await save();await vaultQueue;if(vaultError)throw vaultError});
   await p.goto(url);await p.reload();await p.waitForSelector('#nav button, #vaultForm');
   console.log(`${pages.length} Seiten, ${found.entries} Buchungen`);
  }
 };
 try{await actions[phase]();assert.deepStrictEqual(errors,[]);console.log('OK  '+phase)}
 catch(e){console.error('Anzeige:',(await p.innerText('body').catch(()=>'')).slice(0,1500),errors);throw e}
 finally{at('Browser schließen');if(await Promise.race([browser.close().then(()=>false),new Promise(r=>setTimeout(()=>r(true),15000))]))console.log('Der Prüf-Browser ließ sich nicht schließen.')}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)});

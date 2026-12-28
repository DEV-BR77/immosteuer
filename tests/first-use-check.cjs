'use strict';
// Bedient die laufende App im echten Browser wie beim ersten Mal: Demo, alle Seiten, eigene Daten, Beleg lesen, neu anmelden.
// Aufruf: node tests/first-use-check.cjs http://127.0.0.1:8765 (braucht playwright-core und Edge oder CHROME_PATH)
const assert=require('node:assert'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT||'playwright-core');
const url=process.argv[2]||'http://127.0.0.1:8765',password='Test-'+crypto.randomUUID();
const invoice='<body style="font:22px Arial;padding:40px"><h1>Muster Baumarkt GmbH</h1><p>Rechnung Nr. RE-2026-4711</p><p>Rechnungsdatum: 14.03.2026</p><p>Farbe und Pinsel</p><p>88123 Wandfarbe 2 Stk 59,50 119,00</p><p><b>Gesamtbetrag 119,00 EUR</b></p></body>';
(async()=>{
 const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'msedge'}),errors=[];let last;
 const open=async()=>{const p=await (await browser.newContext({viewport:{width:1280,height:850}})).newPage();p.setDefaultTimeout(60000);last=p;p.on('pageerror',e=>errors.push(e.stack||e.message));await p.goto(url);return p};
 const step=text=>console.log('OK  '+text);
 try{
  let p=await open();
  await p.click('#startDemo');await p.click('#audienceAll');await p.waitForSelector('.kpi-row');step('Demo öffnet sich');
  const pages=await p.evaluate(()=>MENU.flatMap(m=>m.pages.flatMap(x=>[x.page,...(x.also||[]).filter(n=>n!=='Haus')])));
  assert(pages.length>15,'pages: '+pages);
  for(const x of pages){await p.evaluate(x=>go(x),x);await p.waitForTimeout(150);assert((await p.textContent('#content')).trim().length>10,x+' is empty')}
  assert.deepStrictEqual(errors,[]);step(pages.length+' Seiten ohne Fehler');
  const sheet=await browser.newPage();await sheet.setContent(invoice);const files=[['pdf','application/pdf',await sheet.pdf()],['png','image/png',await sheet.screenshot()]];await sheet.close();
  for(const [ending,mimeType,buffer] of files){
   await p.evaluate(()=>go('Dokument anlernen'));await p.setInputFiles('#upload',{name:'Rechnung.'+ending,mimeType,buffer});
   await p.waitForFunction(()=>/4711/.test(docText)&&/119,00/.test(docText));if(ending==='pdf'){await p.waitForFunction(()=>current?.items?.length);assert.deepStrictEqual(await p.evaluate(()=>current.items.map(i=>[i.article,i.label,i.qty,i.price])),[['88123','Wandfarbe',2,59.5]])}await p.evaluate(()=>{current=null});step('Beleg gelesen: '+ending);
  }
  await p.evaluate(()=>act('view:demo-re-101'));await p.waitForFunction(()=>/M-101/.test(docText)&&document.querySelectorAll('.item-row').length===2);await p.evaluate(()=>{current=null});step('Elektronische Rechnung geöffnet');
  await p.context().close();
  p=await open();await p.waitForSelector('#nav button, #startReal, #vaultForm');
  if(await p.locator('#startReal').count())await p.click('#startReal');
  await p.fill('#vaultPassword',password);await p.fill('#vaultRepeat',password);await p.click('#vaultForm button[type=submit]');
  await p.waitForSelector('#recoveryKept');await p.check('#recoveryKept');await p.click('#recoveryDone');await p.waitForSelector('#audienceAll');await p.click('#audienceAll');step('Eigene Daten mit Passwort und Schlüssel');
  await p.evaluate(async()=>{data.objects.push({id:'t',name:'Testweg 1',units:['EG']});await save()});await p.context().close();
  p=await open();await p.fill('#vaultPassword',password);await p.click('#vaultForm button[type=submit]');await p.waitForSelector('#nav button');
  assert.strictEqual(await p.evaluate(()=>name('t')),'Testweg 1');assert.deepStrictEqual(errors,[]);step('Nach neuer Anmeldung ist alles da');
 }catch(e){console.error('Anzeige:',await last?.innerText('body').catch(()=>''),errors);throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});

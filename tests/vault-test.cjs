const fs=require('fs'),vm=require('vm'),crypto=require('crypto').webcrypto,assert=require('assert');
const code=require('./load-app.cjs').read('js/vault.js');
const sandbox={crypto,TextEncoder,TextDecoder,Uint8Array,btoa,atob,console};
vm.createContext(sandbox);const section=code.slice(code.indexOf("const BROWSER_VAULT="),code.indexOf('function enqueueVaultSave()'));
vm.runInContext(section,sandbox);
const recovery=require('./load-app.cjs').read('js/recovery.js');vm.runInContext(recovery.slice(0,recovery.indexOf('async function storeRecovery')),sandbox);
(async()=>{
 const result=await vm.runInContext('(async()=>{const salt=crypto.getRandomValues(new Uint8Array(16)),key=await deriveVaultKey("test-password-123",salt),wrong=await deriveVaultKey("wrong-password-123",salt);const a=await vaultEncrypt(new TextEncoder().encode("Musterbeleg"),"archive:test",key),b=await vaultEncrypt(new TextEncoder().encode("Musterbeleg"),"archive:test",key);let rejected=false,scopeRejected=false;try{await vaultDecrypt(a,"archive:test",wrong)}catch{rejected=true}try{await vaultDecrypt(a,"archive:other",key)}catch{scopeRejected=true}return {text:new TextDecoder().decode(await vaultDecrypt(a,"archive:test",key)),random:a.iv!==b.iv,rejected,scopeRejected}})()',sandbox);
 assert.equal(result.text,'Musterbeleg');assert(result.random&&result.rejected&&result.scopeRejected);console.log('AES-GCM vault roundtrip, unique IV, wrong key and scope rejection OK');
 const run=code=>vm.runInContext(code,sandbox);
 const code=run('newRecoveryCode()');assert(/^([0-9A-HJKMNP-TV-Z]{5}-){4}[0-9A-HJKMNP-TV-Z]{5}$/.test(code));assert.notEqual(code,run('newRecoveryCode()'));
 assert.equal(run('readRecoveryCode("oil00-aaaaa aaaaa-aaaaa-aaaaa")'),'01100'+'A'.repeat(20));assert.equal(run('readRecoveryCode("zu kurz")'),'');
 const ok=await run(`(async()=>{const raw=crypto.getRandomValues(new Uint8Array(32)),code=newRecoveryCode(),box=await wrapRecovery(raw,code),back=await openRecovery(box,' '+code.toLowerCase()+' ');let wrong='';try{await openRecovery(box,newRecoveryCode())}catch(e){wrong=e.message}return {same:toB64(raw)===toB64(back),wrong}})()`);
 assert(ok.same&&ok.wrong.includes('passt nicht'));console.log('Recovery key opens the data key, wrong keys do not');
 // Ein Passwort mit 25 passenden Zeichen öffnet die Sicherung weiterhin als Passwort.
 const kind=await run(`(async()=>{const password='A'.repeat(25),salt=new Uint8Array(16),raw=crypto.getRandomValues(new Uint8Array(32)),code=newRecoveryCode(),metadata={recovery:await wrapRecovery(raw,code)},right=await vaultEncrypt(raw,'metadata',await deriveVaultKey(password,salt)),a=await openBackup(metadata,password,salt),b=await openBackup(metadata,code,salt);await vaultDecrypt(right,'metadata',a.key);return [a.byCode,b.byCode].join()})()`);
 assert.equal(kind,'false,true');
})().catch(e=>{console.error(e);process.exit(1)});

// Sperren und Wechseln zwischen Demo und eigenen Daten läuft bis zum Ende durch.
(async()=>{
 const nodes={},node=()=>({innerHTML:'',textContent:'',value:'',style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains:()=>false},setAttribute(){},addEventListener(){},querySelectorAll:()=>[],querySelector:()=>null,close(){},showModal(){}});
 const ctx={console,document:{querySelector:s=>nodes[s]||=node(),querySelectorAll:()=>[],addEventListener(){},createElement:node},localStorage:{getItem:()=>null,setItem(){}},location:{protocol:'file:',hostname:''},crypto,setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,queueMicrotask,structuredClone,TextEncoder,TextDecoder,Uint8Array,URL,Blob,AbortController};
 ctx.window={scrollTo(){},addEventListener(){}};vm.createContext(ctx);require('./load-app.cjs').loadApp(ctx);
 assert.equal(await vm.runInContext(`demoMode=true;vaultKey={};data.objects=[{id:'x',units:[]}];lockVault(()=>[vaultKey,demoMode,data.objects.length].join())`,ctx),',false,0');console.log('Locking and switching data sets OK');
})().catch(e=>{console.error(e);process.exit(1)});

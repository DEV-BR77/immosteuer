const fs=require('fs'),vm=require('vm'),crypto=require('crypto').webcrypto,assert=require('assert');
const code=fs.readFileSync(require('path').join(__dirname,'../dist/app.js'),'utf8');
const sandbox={crypto,TextEncoder,TextDecoder,Uint8Array,btoa,atob,console};
vm.createContext(sandbox);const section=code.slice(code.indexOf("const BROWSER_VAULT="),code.indexOf('function enqueueVaultSave()'));
vm.runInContext(section,sandbox);
(async()=>{
 const result=await vm.runInContext('(async()=>{const salt=crypto.getRandomValues(new Uint8Array(16)),key=await deriveVaultKey("test-password-123",salt),wrong=await deriveVaultKey("wrong-password-123",salt);const a=await vaultEncrypt(new TextEncoder().encode("Musterbeleg"),"archive:test",key),b=await vaultEncrypt(new TextEncoder().encode("Musterbeleg"),"archive:test",key);let rejected=false,scopeRejected=false;try{await vaultDecrypt(a,"archive:test",wrong)}catch{rejected=true}try{await vaultDecrypt(a,"archive:other",key)}catch{scopeRejected=true}return {text:new TextDecoder().decode(await vaultDecrypt(a,"archive:test",key)),random:a.iv!==b.iv,rejected,scopeRejected}})()',sandbox);
 assert.equal(result.text,'Musterbeleg');assert(result.random&&result.rejected&&result.scopeRejected);console.log('AES-GCM vault roundtrip, unique IV, wrong key and scope rejection OK');
})().catch(e=>{console.error(e);process.exit(1)});

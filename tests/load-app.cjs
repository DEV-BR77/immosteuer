// Quelltexte der Oberfläche in der Reihenfolge, in der index.html sie lädt.
const fs=require('fs'),path=require('path'),vm=require('vm');
const dist=path.join(__dirname,'../dist');
const files=[...fs.readFileSync(path.join(dist,'index.html'),'utf8').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).filter(f=>f!=='js/load-guard.js'); // braucht einen echten Browser
exports.files=files;
exports.read=name=>fs.readFileSync(path.join(dist,name),'utf8');
// Die Beispieldaten gelten für 2026. Mit fester Uhr prüfen die Tests auch später dasselbe.
const CLOCK=`{const Real=Date;globalThis.Date=class extends Real{constructor(...a){super(...(a.length?a:['2026-12-27T12:00:00']))}}}`;
exports.loadApp=context=>{vm.runInContext(CLOCK,context);for(const name of files)vm.runInContext(exports.read(name),context,{filename:name})};

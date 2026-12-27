// Quelltexte der Oberfläche in der Reihenfolge, in der index.html sie lädt.
const fs=require('fs'),path=require('path'),vm=require('vm');
const dist=path.join(__dirname,'../dist');
const files=[...fs.readFileSync(path.join(dist,'index.html'),'utf8').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
exports.files=files;
exports.read=name=>fs.readFileSync(path.join(dist,name),'utf8');
exports.loadApp=context=>{for(const name of files)vm.runInContext(exports.read(name),context,{filename:name})};

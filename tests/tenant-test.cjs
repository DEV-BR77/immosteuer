// Mieter mit Wohnung anlegen, Wohnung mit neuem Haus anlegen.
const {loadApp}=require('./load-app.cjs');
const assert=require('assert'),vm=require('vm'),crypto=require('crypto');
const nodes=new Map(),get=x=>{if(!nodes.has(x))nodes.set(x,{innerHTML:'',textContent:'',value:'',style:{},dataset:{},classList:{add(){},remove(){}},addEventListener(){},querySelector:get,querySelectorAll(){return []},showModal(){},show(){},close(){},focus(){}});return nodes.get(x)};
let answer=true;
const context={console,crypto,document:{querySelector:get,querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem:()=>null,setItem(){},removeItem(){}},URL,Blob,TextEncoder,TextDecoder,setTimeout:()=>0,clearTimeout(){},FormData:function(form){return {get:k=>form[k]??null}},btoa,atob,confirm:()=>answer,fetch:()=>Promise.reject(Error('no network'))};
context.window=context;context.scrollTo=()=>{};vm.createContext(context);loadApp(context);
const run=code=>vm.runInContext(code,context);
run('data=emptyPortfolio()');
const submit=(open,form)=>{run(open);get('#toast').textContent='';get('#modalform').onsubmit({preventDefault(){},target:form})};
const count=k=>run(`masterRows('${k}').length`),message=()=>get('#toast').textContent;

submit('addUnit()',{unit:'EG'});assert.strictEqual(run('data.objects.length'),0);assert(message().includes('neue Haus'));
submit('addUnit()',{unit:'EG',newHouse:'Hofweg 2'});submit('addUnit()',{unit:'OG',house:run('data.objects[0].id')});
assert.deepStrictEqual([...run('data.objects[0].units')],['EG','OG']);assert.strictEqual(count('Häuser'),1);assert.strictEqual(count('Wohnungen'),2);
const eg=run("masterRows('Wohnungen')[0]['Wohnungs-ID']"),tenant=(key,last,extra)=>submit("editMaster('Mieter',-1)",{field0:key,field1:'',field2:last,field3:'',field4:'',field5:'',...extra});

tenant('m1','Beispiel',{home:eg});assert.strictEqual(count('Mieter'),0);assert(message().includes('Mietbeginn'));
tenant('m1','Beispiel',{home:eg,homeStart:'2025-01-01',homeRent:'500.50'});
assert.strictEqual(run("tenantHomes('m1')"),'Hofweg 2 / EG');assert.strictEqual(run("masterRows('Mietverträge')[0]['Kaltmiete EUR']"),500.5);assert.strictEqual(run("masterRows('Mietverträge')[0]['Nebenkosten EUR']"),null);
assert(run("activeContract(data.objects[0].id,'EG','2025-06')"));
answer=false;tenant('m2','Zweite',{home:eg,homeStart:'2025-02-01'});assert.strictEqual(count('Mieter'),1);assert.strictEqual(count('Mietverträge'),1);
answer=true;tenant('m2','Zweite',{home:eg});assert.strictEqual(count('Mietverträge'),1);assert.strictEqual(run("tenantHomes('m2')"),'Hofweg 2 / EG');
run("masterRows('Mietverträge')[0]['Mietende (optional)']='2025-12-31'");tenant('m3','Dritte',{home:eg,homeStart:'2026-01-01'});
assert.strictEqual(count('Mietverträge'),2);assert.strictEqual(run("tenantHomes('m1')"),'');assert(run("activeContract(data.objects[0].id,'EG','2026-02')"));
tenant('m4','Ohne',{});assert.strictEqual(run("tenantHomes('m4')"),'');assert.strictEqual(count('Mietverträge'),2);
console.log('Mieter ok');

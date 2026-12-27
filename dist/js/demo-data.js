'use strict';
// Fiktiver Musterbestand und leerer Bestand.

const rentMatrix=[[450,475,500,525],[480,510,550,590],[460,490,530,570],[500,525,560,600],[455,495,540,585],[470,520,565,595],[485,515,545,575],[450,500,550,600]];
const streetNames=['Lindenstraße 8','Parkweg 12','Gartenstraße 3','Birkenweg 4','Bergstraße 15','Eichenallee 7','Bachstraße 21','Rosenweg 9'];
// Beispieldaten passend zum Profil: ohne Gewerbe keine Fahrzeuge, nur angestellt keine Häuser.
function makeDemo(audience){
 const d=fullDemo();if(!audience||audience.business||!Object.values(audience).some(Boolean))return d;
 d.vehicles=[];d.entries=d.entries.filter(e=>!e.vehicleId);if(audience.landlord)return d;
 d.objects=[];d.entries=[];d.master={};d.bankRows=[];d.bankCoverage=[];d.houseYears={};d.ownerTax={};d.charges={};
 const add=(date,kind,category,label,amount,supplier='')=>d.entries.push({id:id(),date,object:'',unit:'',kind,category,label,amount,supplier,demo:true,planned:false});
 for(let m=1;m<=12;m++)add(`2026-${String(m).padStart(2,'0')}-28`,'Einnahme','Sonstige Einnahme','Nettogehalt · Muster',2850);
 add('2026-02-10','Ausgabe','Arbeitsmittel und Ausstattung','Bürostuhl · Muster',249,'Muster-Möbelhaus');add('2026-05-19','Ausgabe','Arbeitsmittel und Ausstattung','Fachbuch · Muster',59.9,'Muster-Buchhandlung');add('2026-09-03','Ausgabe','Beratung und Büro','Fortbildung · Muster',420,'Muster-Akademie');
 return d;
}
// Vermieter, Mieter und laufende Verträge zu den Musterwohnungen, alle Namen erfunden.
function addDemoTenants(d){
 const first=['Anna','Ben','Clara','David','Eva','Felix','Greta','Hannes'],last=['Musterfrau','Beispiel','Probst','Testmann'];
 const table=d.master={'Vermieter':[{'Vermieter-ID':'V-001',Typ:'Privatperson','Name / Firma':'Erika Muster','Straße und Hausnummer':'Musterweg 1',PLZ:'12345',Ort:'Musterstadt'}],'Häuser':[],'Wohnungen':[],'Mieter':[],'Mietverträge':[],'Vertragspartner':[]};
 for(const [i,o] of d.objects.entries()){
  o.ownerId='V-001';table['Häuser'].push({'Haus-ID':o.id,'Vermieter-ID':'V-001',Bezeichnung:o.name,Baujahr:1958+i*7,Bundesland:i<5?'Hessen':'Bayern',Erwerbsdatum:`${i===7?2025:2012+i}-0${1+i}-01`,'Kaufpreis EUR':310000+i*18000,'Nebenkosten Kauf EUR':27000+i*1500,'Grundstücksanteil %':20,'Entfernung km':6+i*3});
  for(const y of [2026,2027])((d.houseYears||={})[y]||={})[o.id]={interest:3900+i*260,trips:12};
  for(const [j,unit] of o.units.entries()){
   const no=String(i*4+j+1).padStart(3,'0'),rent=rentMatrix[i][j];
   table['Wohnungen'].push({'Wohnungs-ID':'W-'+no,'Haus-ID':o.id,Bezeichnung:unit,'Fläche m²':46+i*2+j*7});
   table['Mieter'].push({'Mieter-ID':'M-'+no,Vorname:first[i],'Nachname / Firma':last[j]});
   table['Mietverträge'].push({'Vertrag-ID':'MV-'+no,'Wohnungs-ID':'W-'+no,Mietbeginn:`${2018+i%6}-0${1+j*2}-01`,'Mietende (optional)':'','Kaltmiete EUR':rent,'Nebenkosten EUR':null,'Kaution EUR':rent*3});
   table['Vertragspartner'].push({'Vertrag-ID':'MV-'+no,'Mieter-ID':'M-'+no,Rolle:'Hauptmieter'});
  }
 }
 // Eine Wohnung ist günstig an die Familie vermietet, damit die Demo auch dazu einen Hinweis zeigt.
 Object.assign(table['Mietverträge'][3],{Angehörige:true,'Übliche Miete EUR':840});
}
function fullDemo(){const d={ownerTax:{'V-001':{income:140000,filing:'single'}},master:{},vehicles:[],objects:streetNames.map((name,i)=>({id:String.fromCharCode(97+i),name,units:['WE 01','WE 02','WE 03','WE 04']})),entries:[],docs:[],templates:[],reviews:{},profile:'offen',analysisFacts:{},demoVersion:2};for(let y of [2026,2027])for(let m=1;m<=12;m++)for(let [i,o] of d.objects.entries())for(let [j,u] of o.units.entries())d.entries.push({id:id(),date:`${y}-${String(m).padStart(2,'0')}-01`,object:o.id,unit:u,kind:'Einnahme',category:'Kaltmiete',label:y===2027?'Miete · Planung':'Miete · Muster',amount:rentMatrix[i][j],demo:true,planned:y===2027});addDemoTenants(d);addDemoCosts(d);addDemoBank(d);addDemoCharges(d);return d}
// Eine Nebenkostenabrechnung ist fast fertig: Kosten und Vorauszahlungen stehen, die Briefe fehlen noch.
function addDemoCharges(d){
 const costs=[[1,'Grundsteuer','Grundsteuer','area'],[2,'Wasser','Gebäudebetrieb','persons'],[13,'Versicherungen','Versicherung','area']].map(([type,label,category,key])=>{const es=d.entries.filter(e=>e.object==='a'&&e.kind==='Ausgabe'&&e.category===category&&!e.planned&&e.date.startsWith('2026'));return {id:'demo-'+type,type,label,key,cents:Math.round(es.reduce((n,e)=>n+e.amount,0)*100),entries:es.map(e=>e.id)}});
 d.charges={2026:{a:{costs,skipped:[],vacant:{},prepaid:{'MV-001':54000,'MV-002':60000,'MV-003':66000,'MV-004':66000},people:{'MV-001':{count:1},'MV-002':{count:2},'MV-003':{count:2},'MV-004':{count:3}}}}};
}
// Im Dezember 2026 kommen drei Mieten vom Konto: Eine passt sicher, eine zahlt jemand anderes, und eine fehlt.
function addDemoBank(d){
 d.entries=d.entries.filter(e=>!(e.object==='c'&&e.date==='2026-12-01'&&['WE 01','WE 02','WE 03'].includes(e.unit)));
 const row=(day,cents,party,label)=>({id:id(),account:'Mietkonto',date:`2026-12-${day}`,cents,party,label,reference:''});
 d.bankRows=[row('02',rentMatrix[2][0]*100,'Clara Musterfrau','Miete Dezember'),row('03',rentMatrix[2][1]*100,'Jobcenter Musterstadt','Miete Clara Beispiel 12/2026')];
 d.bankCoverage=[{account:'Mietkonto',from:'2026-12-01',to:'2026-12-31'}];
}
function addDemoCosts(d){
 if(d.demoCostVersion===1)return;
 d.vehicles=[{id:'demo-pkw',name:'Muster-Pkw',type:'Pkw',purchaseDate:'2025-12-01',price:40000,listPrice:40000,life:6,share:70,demo:true},{id:'demo-werkstatt',name:'Muster-Werkstattwagen',type:'Werkstattwagen (2 Sitze)',purchaseDate:'2025-12-01',price:25000,listPrice:25000,life:9,share:100,demo:true}];
 function expense(y,m,object,category,label,amount,supplier,vehicleId=''){d.entries.push({id:id(),date:`${y}-${String(m).padStart(2,'0')}-15`,object,unit:'',kind:'Ausgabe',category,label,amount,supplier,vehicleId,demo:true,planned:y===2027})}
 for(const v of d.vehicles)expense(2025,12,'','Fahrzeuganschaffung',v.name,v.price,'Muster-Autohaus',v.id);
 // Nur im Vorjahr gebucht: Die Demo zeigt daran, wie die App fehlende Kosten findet.
 expense(2025,10,'b','Heizung','Heizungswartung · Muster',240,'Muster-Heizungsbau');
 for(const y of [2026,2027])for(let m=1;m<=12;m++){
  for(const [i,o] of d.objects.entries()){
   expense(y,m,o.id,'Gebäudebetrieb','Allgemeinstrom / Wasser',95+i*7,'Muster-Versorgung');
   if(m%3===0){expense(y,m,o.id,'Grundsteuer','Grundsteuer',135+i*10,'Muster-Gemeinde');expense(y,m,o.id,'Reparatur','Material / Instandhaltung',180+i*35+m*8,'Muster-Baumarkt')}
   if(m===1)expense(y,m,o.id,'Versicherung','Gebäudeversicherung',730+i*45,'Muster-Versicherung');
  }
  for(const [i,v] of d.vehicles.entries()){
   expense(y,m,'','Fahrzeug – Kraftstoff','Tankquittung · '+v.name,i?210:180,'Muster-Tankstelle',v.id);
   if(m===1){expense(y,m,'','Fahrzeug – Versicherung','Jahresversicherung · '+v.name,i?850:1100,'Muster-Versicherung',v.id);expense(y,m,'','Fahrzeug – Kfz-Steuer','Kfz-Steuer · '+v.name,i?220:190,'Muster-Finanzverwaltung',v.id)}
   if(m===6||m===11)expense(y,m,'','Fahrzeug – Wartung / Reparatur','Werkstatt · '+v.name,i?480:390,'Muster-Werkstatt',v.id);
  }
 }
 d.logbook=demoTrips('demo-pkw');addDemoInvoices(d);
 d.demoCostVersion=1;
}
// Erfundene Rechnungen, an denen die Demo den Preisvergleich zeigt.
function addDemoInvoices(d){
 const invoice=(key,date,supplier,items)=>{
  const list=items.map(([article,label,qty,unit,price])=>({article,ean:'',label,qty,unit,price,total:Math.round(qty*price*100)/100})),net=list.reduce((n,i)=>n+i.total,0),tax=Math.round(net*19)/100,money=n=>n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
  d.docs.push({id:'demo-re-'+key,name:`Rechnung ${key} · Muster`,type:'Rechnung',object:'c',date,demo:true,itemBasis:'net',itemsSource:'invoice',items:list,textByPage:{},fields:Object.entries({Rechnungsnummer:'M-'+key,Datum:date.split('-').reverse().join('.'),Lieferant:supplier,Netto:money(net),Umsatzsteuer:money(tax),Brutto:money(net+tax)}).map(([name,value])=>({name,value,box:null}))});
  d.entries.push({id:id(),date,object:'c',unit:'',kind:'Ausgabe',category:'Reparatur',label:'Material · Muster',amount:Math.round((net+tax)*100)/100,supplier,docId:'demo-re-'+key,demo:true,planned:false});
 };
 invoice('101','2026-03-12','Muster-Baumarkt GmbH',[['4711200','Wandfarbe weiß matt 10 l',4,'Stück',29.9],['4711310','Abdeckvlies 25 m²',2,'Rolle',18.5]]);
 invoice('102','2026-07-03','Farben Beispiel GmbH',[['FB-1010','Profi Wandfarbe weiß matt 10 l',3,'Stück',26.4],['FB-2200','Malerkrepp 50 m',6,'Rolle',3.2]]);
 invoice('103','2026-11-18','Muster-Baumarkt GmbH',[['4711200','Wandfarbe weiß matt 10 l',2,'Stück',34.5],['4711310','Abdeckvlies 25 m²',1,'Rolle',17.9]]);
}
// Die Demo hat keine echten Dateien. Beim Öffnen entsteht daraus eine elektronische Rechnung.
function demoInvoice(d){
 if(!d.demo||!d.items)return null;const field=name=>esc(d.fields.find(f=>f.name===name)?.value||''),number=name=>parseMoney(field(name)).toFixed(2);
 return new File([`<Invoice><ID>${field('Rechnungsnummer')}</ID><IssueDate>${d.date}</IssueDate><AccountingSupplierParty><Party><PartyName><Name>${field('Lieferant')}</Name></PartyName></Party></AccountingSupplierParty><TaxTotal><TaxAmount>${number('Umsatzsteuer')}</TaxAmount></TaxTotal><LegalMonetaryTotal><TaxExclusiveAmount>${number('Netto')}</TaxExclusiveAmount><TaxInclusiveAmount>${number('Brutto')}</TaxInclusiveAmount></LegalMonetaryTotal>${d.items.map(i=>`<InvoiceLine><InvoicedQuantity unitCode="${esc(i.unit)}">${i.qty}</InvoicedQuantity><LineExtensionAmount>${i.total}</LineExtensionAmount><Item><Name>${esc(i.label)}</Name><SellersItemIdentification><ID>${esc(i.article)}</ID></SellersItemIdentification></Item></InvoiceLine>`).join('')}</Invoice>`],d.name+'.xml',{type:'text/xml'});
}
// Ein Jahr Fahrtenbuch: jede Woche eine geschäftliche Runde und ein paar private Kilometer.
function demoTrips(vehicleId){
 const trips=[];let km=1240;
 for(let week=0;week<51;week++){
  const day=new Date(Date.UTC(2026,0,5+week*7)).toISOString().slice(0,10),add=(kind,length,place='',reason='')=>{trips.push({id:id(),vehicleId,date:day,kind,startKm:km,endKm:km+length,place,reason,createdAt:day+'T18:00:00.000Z',demo:true});km+=length};
  add('business',170+week%5*18,`${streetNames[week%streetNames.length]} und zurück`,week%3?'Mieter treffen, Haus kontrollieren':'Handwerker einweisen');add('private',55+week%4*12);
 }
 return trips;
}
function canEnrichDemo(d){return d.demoVersion===2&&!d.demoCostVersion&&d.objects.length===8&&d.objects.every((o,i)=>o.name===streetNames[i]&&o.id===String.fromCharCode(97+i)&&o.units.join(',')==='WE 01,WE 02,WE 03,WE 04')&&d.entries.length===768&&d.entries.every(e=>e.demo===true)&&!d.docs.length&&!d.templates.length&&!(d.vehicles||[]).length}
function emptyPortfolio(){return {master:{},objects:[],entries:[],docs:[],templates:[],vehicles:[],reviews:{},profile:'offen',analysisFacts:{},demoVersion:0}}

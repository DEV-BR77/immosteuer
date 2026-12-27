// Rechnungspositionen, elektronische Rechnungen und Preisvergleich. Alle Belege sind erfunden.
const vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const nodes=new Map(),node=()=>({innerHTML:'',textContent:'',value:'',style:{},classList:{add(){},remove(){}},addEventListener(){},querySelector(){return node()},querySelectorAll(){return []},showModal(){this.open=true},close(){this.open=false},focus(){}});
const get=x=>{if(!nodes.has(x))nodes.set(x,node());return nodes.get(x)};
const context={console,crypto,document:{querySelector:get,addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},window:{scrollTo(){}},location:{protocol:'file:',hostname:''},Intl,Date,setTimeout,clearTimeout,queueMicrotask,structuredClone,URL,Blob,TextDecoder,confirm:()=>true};
vm.createContext(context);require('./load-app.cjs').loadApp(context);
const run=s=>vm.runInContext(s,context),call=(fn,...a)=>JSON.parse(run(`JSON.stringify(${fn}(${a.map(x=>JSON.stringify(x)).join(',')})??null)`)),short=i=>[i.article||i.ean,i.label,i.qty,i.unit,i.price,i.total];

// Verschiedene Schreibweisen einer Zeile.
const line=text=>{const i=call('readItemLine',text);return i&&short(i)};
assert.deepStrictEqual(line('1 4711234 Wandfarbe weiß 10 l 2 Stk 24,99 € 49,98 €'),['4711234','Wandfarbe weiß 10 l',2,'Stück',24.99,49.98]);
assert.deepStrictEqual(line('3 Stück Pinsel Set 5,00 15,00 A'),['','Pinsel Set',3,'Stück',5,15]);
assert.deepStrictEqual(line('4006381333931 Laminat Eiche 12,5 m² 9,90 123,75'),['4006381333931','Laminat Eiche',12.5,'m²',9.9,123.75]);
assert.deepStrictEqual(line('2 Montagearbeit 1,50 Std 60,00 EUR 90,00 EUR 19%'),['','Montagearbeit',1.5,'Stunde',60,90]);
assert.deepStrictEqual(line('Fliesenkleber 25 kg 4 Sack 20,00 10% 72,00'),['','Fliesenkleber 25 kg',4,'Sack',18,72]);
for(const text of ['Rechnungsdatum 12.03.2026 Kunde 4711','Netto 100,00 19,00 119,00','Lieferung 3 Stk 5,00 16,00','DE12 3456 7890 1,00'])assert.strictEqual(line(text),null,text);
const text='Nordlicht Baustoffe GmbH\nPos Artikel Menge Preis Summe\n1 4711234 Wandfarbe weiß 10 l 2 Stk 24,99 49,98\n2 88001 1 Stk 50,02 50,02\nBohrhammer Leihgerät\nZwischensumme 100,00\n19% MwSt 19,00\nGesamtbetrag 119,00';
const items=call('readItems',text);assert.deepStrictEqual(items.map(short),[['4711234','Wandfarbe weiß 10 l',2,'Stück',24.99,49.98],['88001','Bohrhammer Leihgerät',1,'Stück',50.02,50.02]]);
assert.strictEqual(call('itemBasis',items,100,119),'net');assert.strictEqual(call('itemBasis',items,84.03,100),'gross');assert.strictEqual(call('itemBasis',items,50,60),'');
assert.strictEqual(call('textRows',[{str:'9,98',transform:[8,0,0,8,300,700.4]},{str:'Kelle',transform:[8,0,0,8,40,700]},{str:'Kopf',transform:[8,0,0,8,40,760]}]),'Kopf\nKelle 9,98');

// Elektronische Rechnungen in beiden Formaten.
const ubl=`<?xml version="1.0"?><ubl:Invoice xmlns:ubl="u" xmlns:cac="a" xmlns:cbc="b"><!-- x --><cbc:ID>R-1</cbc:ID><cbc:IssueDate>2026-05-04</cbc:IssueDate><cac:AccountingSupplierParty><cac:Party><cac:PartyLegalEntity><cbc:RegistrationName>Muster &amp; Söhne GmbH</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty><cac:TaxTotal><cbc:TaxAmount currencyID="EUR">19.00</cbc:TaxAmount></cac:TaxTotal><cac:LegalMonetaryTotal><cbc:TaxExclusiveAmount>100.00</cbc:TaxExclusiveAmount><cbc:TaxInclusiveAmount>1119.00</cbc:TaxInclusiveAmount></cac:LegalMonetaryTotal><cac:InvoiceLine><cbc:InvoicedQuantity unitCode="H87">4</cbc:InvoicedQuantity><cbc:LineExtensionAmount>100.00</cbc:LineExtensionAmount><cac:Item><cbc:Name>Wandfarbe weiss 10 l</cbc:Name><cac:SellersItemIdentification><cbc:ID>F-10</cbc:ID></cac:SellersItemIdentification></cac:Item><cac:Price><cbc:PriceAmount>25</cbc:PriceAmount></cac:Price></cac:InvoiceLine></ubl:Invoice>`;
const u=call('readEInvoice',ubl);assert.deepStrictEqual(u.fields,{Rechnungsnummer:'R-1',Datum:'04.05.2026',Lieferant:'Muster & Söhne GmbH',Netto:'100,00',Umsatzsteuer:'19,00',Brutto:'1.119,00'});assert.deepStrictEqual(u.items.map(short),[['F-10','Wandfarbe weiss 10 l',4,'Stück',25,100]]);
const cii=`<rsm:CrossIndustryInvoice><rsm:ExchangedDocument><ram:ID>Z-9</ram:ID><ram:IssueDateTime><udt:DateTimeString format="102">20260601</udt:DateTimeString></ram:IssueDateTime></rsm:ExchangedDocument><rsm:SupplyChainTradeTransaction><ram:IncludedSupplyChainTradeLineItem><ram:SpecifiedTradeProduct><ram:GlobalID schemeID="0160">4006381333931</ram:GlobalID><ram:Name>Laminat</ram:Name></ram:SpecifiedTradeProduct><ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="MTK">10</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery><ram:SpecifiedLineTradeSettlement><ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>80.00</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation></ram:SpecifiedLineTradeSettlement></ram:IncludedSupplyChainTradeLineItem><ram:ApplicableHeaderTradeAgreement><ram:SellerTradeParty><ram:Name>Boden AG</ram:Name></ram:SellerTradeParty></ram:ApplicableHeaderTradeAgreement><ram:ApplicableHeaderTradeSettlement><ram:SpecifiedTradeSettlementHeaderMonetarySummation><ram:TaxBasisTotalAmount>80.00</ram:TaxBasisTotalAmount><ram:TaxTotalAmount>15.20</ram:TaxTotalAmount><ram:GrandTotalAmount>95.20</ram:GrandTotalAmount></ram:SpecifiedTradeSettlementHeaderMonetarySummation></ram:ApplicableHeaderTradeSettlement></rsm:SupplyChainTradeTransaction></rsm:CrossIndustryInvoice>`;
const z=call('readEInvoice',cii);assert.deepStrictEqual([z.fields.Lieferant,z.fields.Datum,z.fields.Brutto],['Boden AG','01.06.2026','95,20']);assert.deepStrictEqual(z.items.map(short),[['4006381333931','Laminat',10,'m²',8,80]]);
for(const bad of ['<!DOCTYPE a><a/>','<a><b></a>','<Order/>','kein xml'])assert.throws(()=>call('readEInvoice',bad),undefined,bad);

// Vergleich: gleicher Artikel beim selben Lieferanten, Netto und Brutto umgerechnet, andere Lieferanten nach Bestätigung.
const doc=(id,supplier,date,net,gross,basis,...list)=>({id,name:id,type:'Rechnung',date,itemBasis:basis,itemsSource:'checked',fields:[['Lieferant',supplier],['Netto',net],['Brutto',gross]].map(([name,value])=>({name,value})),items:list.map(([article,label,qty,total,unit='Stück'])=>({article,label,qty,total,unit,price:total/qty,ean:''}))});
context.docs=[doc('a','Nord GmbH','2026-03-01','100,00','119,00','net',['77','Wandfarbe weiß matt 10 l',4,100]),doc('b','Nord GmbH','2026-12-01','100,84','120,00','gross',['77','Wandfarbe weiß matt 10 l',3,120]),doc('c','Süd AG','2026-06-01','16,81','20,00','gross',['X9','Süd Wandfarbe weiß matt 10 l',1,20]),doc('d','Süd AG','2026-06-02','8,40','10,00','gross',['X8','Wandfarbe weiß matt 5 l',1,10])];
run(`demoMode=true;data=emptyPortfolio();data.audience={landlord:true};data.docs=docs;go('Lieferanten')`);
let list=call('articles');assert.strictEqual(list.length,3);const paint=list.find(a=>a.last.supplier==='Nord GmbH');
assert.deepStrictEqual([paint.last.price,Math.round(paint.before.price*100)/100,Math.round(paint.change*1000)/1000],[40,29.75,.345]);
// 10 l wird vorgeschlagen, 5 l nicht. Nach dem Zusammenlegen ist Süd am günstigsten, Trennen stellt alles wieder her.
const pairs=call('articlePairs');assert.strictEqual(pairs.length,1);const key=[pairs[0].a.key,pairs[0].b.key].sort().join('||');
run(`act(${JSON.stringify('articleApart:'+key)})`);assert.strictEqual(call('articlePairs').length,0);run('data.articlesApart=[]');
run(`act(${JSON.stringify('articleSame:'+key)})`);list=call('articles');assert.strictEqual(list.length,2);const joined=list.find(a=>a.list.length===3);assert.strictEqual(joined.best.supplier,'Süd AG');
assert(run(`(()=>{const l=[];priceHints((...x)=>l.push(x[2]));return l.join()})()`).includes('1 Artikel war zuletzt deutlich teurer'));
run(`act(${JSON.stringify('article:'+joined.key)})`);assert(get('#modalcontent').innerHTML.includes('Süd AG</b> am günstigsten'));
run(`act(${JSON.stringify('articleSplit:'+joined.key)})`);assert.strictEqual(call('articles').length,3);
assert.deepStrictEqual(call('supplierRows').map(s=>[s.name,s.receipts]),[['Nord GmbH',2],['Süd AG',2]]);
// Alte Belege ohne Positionen lassen sich nachträglich lesen.
context.old={id:'o',name:'o',type:'Rechnung',fields:[{name:'Netto',value:'100,00'},{name:'Brutto',value:'119,00'}],textByPage:{1:text}};run(`data.docs=[old];act('pricesRead')`);assert.deepStrictEqual([call('articles').length,run('data.docs[0].itemBasis'),run('unreadReceipts().length')],[2,'net',0]);
// Verschiedene Steuersätze: aus der elektronischen Rechnung je Position, sonst kein Vergleich.
assert.strictEqual(call('readEInvoice',ubl.replace('<cbc:Name>','<cac:ClassifiedTaxCategory><cbc:Percent>7</cbc:Percent></cac:ClassifiedTaxCategory><cbc:Name>')).items[0].vat,7);
const mixed=doc('m','Nord GmbH','2026-11-01','200,00','226,00','net',['7','Pflanzerde',1,100],['19','Pinsel',1,100]);mixed.items[0].vat=7;
context.docs=[mixed,doc('n','Nord GmbH','2026-05-01','100,00','119,00','net',['19','Pinsel',1,100])];run('data.docs=docs');
list=call('articles');const [soil,brush]=['Pflanzerde','Pinsel'].map(l=>list.find(a=>a.label===l));assert.deepStrictEqual([soil.last.price,soil.last.unclear,brush.last.unclear,brush.before??null,brush.change],[107,false,true,null,null]);
// Gelesene Positionen gelten erst als geprüft, wenn sie bestätigt wurden, und werden beim Öffnen nicht neu gelesen.
context.kept={items:[{label:'A',qty:1,total:5}],itemsSource:'read',textByPage:{1:text}};run('suggestItems(kept)');assert.deepStrictEqual([context.kept.items.length,context.kept.itemsSource],[1,'read']);
console.log('Positionen und Preisvergleich: ok');

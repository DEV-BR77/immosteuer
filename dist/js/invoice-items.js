'use strict';
// Rechnungspositionen: aus dem Text eines Belegs oder aus einer elektronischen Rechnung (XRechnung, ZUGFeRD).
// Position: {article, ean, label, qty, unit, price, total}. itemBasis am Beleg sagt, ob die Preise ohne (net) oder mit Umsatzsteuer (gross) sind.

const ITEM_UNITS=[['Stück',/^(?:stk|st|stck|stück|pcs?|ea)\.?$/i],['m²',/^(?:m²|m2|qm)$/i],['m³',/^(?:m³|m3|cbm)$/i],['m',/^(?:m|lfm|lfdm|mtr)\.?$/i],['kg',/^kg$/i],['t',/^to?$/],['l',/^(?:l|ltr|liter)\.?$/i],['Stunde',/^(?:std|h|stunden?)\.?$/i],['Packung',/^(?:pkg|pck|pack|packung|pak|ve|pa)\.?$/i],['Rolle',/^(?:rolle|rollen|rol|rll)\.?$/i],['Eimer',/^eimer$/i],['Sack',/^(?:sack|säcke)$/i],['Dose',/^dosen?$/i],['Set',/^(?:set|satz)$/i],['Paar',/^paar$/i],['Karton',/^(?:karton|ktn|krt)\.?$/i],['pauschal',/^(?:psch|pausch|pauschal)\.?$/i]];
const itemUnit=text=>ITEM_UNITS.find(([,re])=>re.test(text||''))?.[0]||'';
const UNIT_CODES={H87:'Stück',C62:'Stück',EA:'Stück',PCE:'Stück',MTR:'m',MTK:'m²',MTQ:'m³',KGM:'kg',TNE:'t',LTR:'l',HUR:'Stunde',DAY:'Tag',MON:'Monat',SET:'Set',PR:'Paar',LS:'pauschal',XPK:'Packung',XPA:'Packung',XCT:'Karton',XBG:'Sack',XRO:'Rolle',XBJ:'Eimer'};
const roundCents=n=>Math.round((n+Number.EPSILON)*100)/100;
const validEan=code=>/^\d{8}$|^\d{13}$/.test(code)&&[...code].reverse().reduce((n,d,i)=>n+Number(d)*(i%2?3:1),0)%10===0;

// ---- Text ----
const ITEM_MONEY=/^-?(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}$|^-?\d+\.\d{2}$/,ITEM_NUMBER=/^\d+(?:\.\d{3})*(?:,\d{1,3})?$|^\d+\.\d{1,2}$/;
const NO_ITEM=/^(?:zwischensumme|gesamt|netto|brutto|summe|mwst|ust|umsatzsteuer|mehrwertsteuer|rabatt|skonto|rechnungsbetrag|warenwert|zu zahlen|übertrag|anzahlung|restbetrag|endbetrag|zahlbetrag|bar|karte|ec-)/i;
const itemNumber=text=>Number(/^\d+\.\d{1,2}$/.test(text)?text:text.replace(/\./g,'').replace(',','.'));
// Eine Zeile zählt nur als Position, wenn Menge × Einzelpreis den Zeilenbetrag ergibt. So wird keine Summe und kein Datum verwechselt.
function readItemLine(line){
 const words=line.normalize('NFKC').replace(/(\d)\s*(?:€|EUR)(?=\s|$)/g,'$1').replace(/(\d)\s+%/g,'$1%').trim().split(/\s+/).flatMap(w=>{const m=w.match(/^(\d+(?:,\d+)?)([a-zäöü²³]+\.?|x)$/i);return m&&(itemUnit(m[2])==='Stück'||m[2]==='x')?[m[1],m[2]]:[w]}),used=new Set();
 let end=words.length-1;while(end>0&&/^(?:[A-Z*]|€|EUR|\d{1,2}(?:,\d+)?%|19|7)$/.test(words[end])&&words.slice(0,end).filter(w=>ITEM_MONEY.test(w)).length>1)used.add(end--);
 if(end<2||!ITEM_MONEY.test(words[end]))return null;
 const total=itemNumber(words[end].replace('-',''));if(!(total>0)||words[end].startsWith('-'))return null;used.add(end);
 const less=words.flatMap((w,i)=>i<end&&/^-?\d+(?:,\d+)?%$/.test(w)?[{i,off:sum=>sum*Number(w.replace(/[-%]/g,'').replace(',','.'))/100}]:i<end&&ITEM_MONEY.test(w)?[{i,off:()=>itemNumber(w.replace('-',''))}]:[]);
 let hit=null;
 for(const cut of [null,...less]){
  for(let p=end-1;p>0&&!hit;p--){
   if(!ITEM_MONEY.test(words[p])||words[p].startsWith('-')||cut?.i===p)continue;
   const price=itemNumber(words[p]);
   for(let q=p-1;q>=0&&!hit;q--){
    if(!ITEM_NUMBER.test(words[q])||cut?.i===q)continue;
    for(const qty of new Set([itemNumber(words[q]),Number(words[q].replace(',','.'))]))if(qty>0&&Math.abs(qty*price-(cut?cut.off(qty*price):0)-total)<=.011+qty*.0051){hit={q,p,qty};if(cut)used.add(cut.i);break}
   }
  }
  if(hit)break;
 }
 if(!hit)return null;
 used.add(hit.q);used.add(hit.p);
 let unit='Stück';for(const i of [hit.q+1,hit.q-1])if(itemUnit(words[i])&&!used.has(i)){unit=itemUnit(words[i]);used.add(i);break}
 words.forEach((w,i)=>{if(/^(?:€|EUR|x|×|à|je)$/i.test(w))used.add(i)});
 if(!used.has(0)&&/^\d{1,3}[.)]?$/.test(words[0]))used.add(0);
 let article='',ean='';const rest=[];
 words.forEach((w,i)=>{if(used.has(i))return;if(validEan(w)&&w.length===13&&!ean)ean=w;else if(!article&&!rest.length&&/^(?=(?:\D*\d){4})[A-Z0-9][A-Z0-9./-]*$/.test(w))article=w;else rest.push(w)});
 return {article,ean,label:rest.join(' ').replace(/^[-–:|]+|[-–:|]+$/g,'').trim(),qty:hit.qty,unit,price:roundCents(total/hit.qty),total};
}
function readItems(text){
 const lines=String(text||'').split('\n').map(l=>l.trim()).filter(Boolean).slice(0,600),items=[],plain=line=>line&&/\p{L}{3,}/u.test(line)&&!/\d,\d{2}(?!\d)/.test(line)&&!NO_ITEM.test(line)?line.slice(0,120):'';
 for(const [i,line] of lines.entries()){
  if(NO_ITEM.test(line))continue;const item=readItemLine(line);if(!item)continue;
  // Bei manchen Rechnungen steht die Bezeichnung in der Zeile davor oder dahinter.
  if(!/\p{L}{3,}/u.test(item.label))item.label=plain(lines[i-1])||plain(lines[i+1]);
  if(item.label&&!NO_ITEM.test(item.label))items.push(item);
 }
 return items.slice(0,200);
}
// Zeilen einer PDF-Seite so, wie man sie liest: gleiche Höhe gehört zusammen, von links nach rechts.
function textRows(items){
 const rows=[];
 for(const item of items){if(!item.str?.trim())continue;const x=item.transform[4],y=item.transform[5],size=Math.hypot(item.transform[2],item.transform[3])||8,row=rows.find(r=>Math.abs(r.y-y)<size*.4);if(row)row.parts.push([x,item.str]);else rows.push({y,parts:[[x,item.str]]})}
 return rows.sort((a,b)=>b.y-a.y).map(r=>r.parts.sort((a,b)=>a[0]-b[0]).map(p=>p[1].trim()).join(' ')).join('\n');
}
// Ob die Preise mit oder ohne Umsatzsteuer sind, verrät die Summe.
function itemBasis(items,net,gross){
 const sum=items.reduce((n,i)=>n+i.total,0),near=x=>typeof x==='number'&&x>0&&Math.abs(sum-x)<=.02+items.length*.01;return near(gross)&&near(net)?'gross':near(net)?'net':near(gross)?'gross':'';
}

// ---- Elektronische Rechnung ----
// Kleiner Leser für die beiden festen Formate. Eigene Dokumenttypen und Verweise nach außen sind nicht erlaubt.
function parseXml(source){
 const text=String(source).replace(/^\uFEFF/,'').replace(/<!--[\s\S]*?-->/g,'').replace(/<\?[\s\S]*?\?>/g,'');if(/<!DOCTYPE|<!ENTITY/i.test(text)||text.length>20e6)throw Error('Diese XML-Datei ist nicht erlaubt.');
 const plain=s=>s.replace(/&(?:#(\d+)|#x([\da-f]+)|(lt|gt|amp|quot|apos));/gi,(m,d,h,n)=>n?{lt:'<',gt:'>',amp:'&',quot:'"',apos:"'"}[n.toLowerCase()]:String.fromCodePoint(Math.min(0x10ffff,d?Number(d):parseInt(h,16)))),root={name:'',attrs:{},text:'',children:[]},stack=[root];
 for(const m of text.matchAll(/<!\[CDATA\[([\s\S]*?)\]\]>|<\/([^\s>]+)\s*>|<([^\s/>!]+)((?:\s+[^\s=>/]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g)){
  const top=stack.at(-1);
  if(m[1]!==undefined)top.text+=m[1];else if(m[6]!==undefined)top.text+=plain(m[6]);
  else if(m[2]){if(stack.length<2||stack.pop().name!==m[2].split(':').pop())throw Error('Die XML-Datei ist beschädigt.')}
  else{const node={name:m[3].split(':').pop(),attrs:Object.fromEntries([...m[4].matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(a=>[a[1].split(':').pop(),plain(a[2]??a[3])])),text:'',children:[]};top.children.push(node);if(!m[5]){if(stack.length>100)throw Error('Die XML-Datei ist beschädigt.');stack.push(node)}}
 }
 if(stack.length!==1||root.children.length!==1)throw Error('Die XML-Datei ist beschädigt.');return root.children[0];
}
const xmlAll=(node,path)=>path.split('/').reduce((list,name)=>list.flatMap(n=>n.children.filter(c=>c.name===name)),node?[node]:[]);
const xmlNode=(node,path)=>xmlAll(node,path)[0],xmlText=(node,...paths)=>{for(const p of paths){const t=xmlNode(node,p)?.text.trim();if(t)return t}return ''};
const germanMoney=text=>text===''||!Number.isFinite(Number(text))?'':Number(text).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
const germanDate=text=>{const m=text.match(/^(\d{4})-?(\d{2})-?(\d{2})/);return m?`${m[3]}.${m[2]}.${m[1]}`:''};
function readEInvoice(source){
 const root=parseXml(source),row=(line,qtyPath,totalPath,vatPath,pick)=>{const rate=xmlText(line,vatPath),quantity=xmlNode(line,qtyPath),qty=Number(quantity?.text),total=Number(xmlText(line,totalPath));return qty>0&&total>0&&pick.label?[{...pick,qty,unit:UNIT_CODES[quantity.attrs.unitCode]||quantity.attrs.unitCode||'Stück',price:roundCents(total/qty),total,...(rate!==''&&Number(rate)>=0?{vat:Number(rate)}:{})}]:[]},ean=(line,path)=>{const code=xmlText(line,path);return validEan(code)?code:''};
 let fields,items;
 if(root.name==='Invoice'){
  const seller=xmlNode(root,'AccountingSupplierParty/Party'),sum=xmlNode(root,'LegalMonetaryTotal');
  fields={Rechnungsnummer:xmlText(root,'ID'),Datum:germanDate(xmlText(root,'IssueDate')),Lieferant:xmlText(seller,'PartyLegalEntity/RegistrationName','PartyName/Name'),Netto:germanMoney(xmlText(sum,'TaxExclusiveAmount')),Umsatzsteuer:germanMoney(xmlText(root,'TaxTotal/TaxAmount')),Brutto:germanMoney(xmlText(sum,'TaxInclusiveAmount'))};
  items=xmlAll(root,'InvoiceLine').flatMap(l=>row(l,'InvoicedQuantity','LineExtensionAmount','Item/ClassifiedTaxCategory/Percent',{article:xmlText(l,'Item/SellersItemIdentification/ID'),ean:ean(l,'Item/StandardItemIdentification/ID'),label:xmlText(l,'Item/Name','Item/Description')}));
 }else if(root.name==='CrossIndustryInvoice'){
  const deal=xmlNode(root,'SupplyChainTradeTransaction'),sum=xmlNode(deal,'ApplicableHeaderTradeSettlement/SpecifiedTradeSettlementHeaderMonetarySummation');
  fields={Rechnungsnummer:xmlText(root,'ExchangedDocument/ID'),Datum:germanDate(xmlText(root,'ExchangedDocument/IssueDateTime/DateTimeString')),Lieferant:xmlText(deal,'ApplicableHeaderTradeAgreement/SellerTradeParty/Name'),Netto:germanMoney(xmlText(sum,'TaxBasisTotalAmount')),Umsatzsteuer:germanMoney(xmlText(sum,'TaxTotalAmount')),Brutto:germanMoney(xmlText(sum,'GrandTotalAmount'))};
  items=xmlAll(deal,'IncludedSupplyChainTradeLineItem').flatMap(l=>row(l,'SpecifiedLineTradeDelivery/BilledQuantity','SpecifiedLineTradeSettlement/SpecifiedTradeSettlementLineMonetarySummation/LineTotalAmount','SpecifiedLineTradeSettlement/ApplicableTradeTax/RateApplicablePercent',{article:xmlText(l,'SpecifiedTradeProduct/SellerAssignedID'),ean:ean(l,'SpecifiedTradeProduct/GlobalID'),label:xmlText(l,'SpecifiedTradeProduct/Name')}));
 }else throw Error('Das ist keine elektronische Rechnung. Lesbar sind XRechnung und ZUGFeRD.');
 for(const [k,v] of Object.entries(fields))if(!v)delete fields[k];
 return {fields,items:items.map(i=>({...i,label:i.label.replace(/\s+/g,' ').slice(0,160)})),basis:'net'};
}
const isXmlFile=f=>/xml/i.test(f.type||'')||/\.xml$/i.test(f.name||'');
const decodeXml=bytes=>{const head=new TextDecoder('latin1').decode(bytes.slice(0,200)),name=head.match(/encoding=["']([\w-]+)/i)?.[1]||'utf-8';return new TextDecoder(name).decode(bytes)};
// Eine ZUGFeRD-Rechnung ist ein PDF mit derselben Rechnung als Anhang.
async function embeddedInvoice(document){
 try{for(const file of Object.values(await document.getAttachments()||{}))if(/\.xml$/i.test(file.filename||''))return readEInvoice(decodeXml(file.content))}catch(e){console.warn('ZUGFeRD:',e.message)}return null;
}
// Eine XRechnung hat kein Bild. Die App zeigt sie als einfache Liste.
const invoiceRows=x=>[...Object.entries(x.fields).map(([k,v])=>`${k}: ${v}`),'',...x.items.map(i=>`${i.qty.toLocaleString('de-DE')} ${i.unit}  ${[i.article,i.label].filter(Boolean).join('  ')}  ${euro(i.price)}  ${euro(i.total)}`)];

// ---- Positionen am Beleg ----
const docAmount=(doc,name)=>parseMoney((doc.fields||[]).find(f=>f.name===name)?.value||'');
function suggestItems(doc){
 // Gespeicherte Positionen bleiben, wie sie sind. Neu gelesen wird nur beim Einlesen und auf Wunsch.
 if(doc.items&&(doc.itemsSource!=='read'||!doc.newImport))return;
 const read=doc.eInvoice;if(read)return Object.assign(doc,{items:read.items,itemBasis:read.basis,itemsSource:'invoice'});
 const pages=Object.keys(doc.textByPage||{}),rows=pages.map(p=>doc.rowsByPage?.[p]||doc.textByPage[p]).join('\n'),items=readItems(rows||doc.extractedText);
 Object.assign(doc,{items,itemBasis:itemBasis(items,docAmount(doc,'Netto'),docAmount(doc,'Brutto')),itemsSource:'read'});
}
const ITEM_BASIS=[{value:'',label:'Unklar'},{value:'gross',label:'Mit Umsatzsteuer'},{value:'net',label:'Ohne Umsatzsteuer'}];
function showItems(){
 const box=$('#itemList');if(!box)return;const doc=current,items=doc?.items||[],sum=items.reduce((n,i)=>n+(Number(i.total)||0),0),goal=doc&&(doc.itemBasis==='net'?docAmount(doc,'Netto'):docAmount(doc,'Brutto')),fits=typeof goal==='number'&&Math.abs(sum-goal)<=.02+items.length*.01;
 box.innerHTML=`${items.length?`<p class="muted">Bitte mit dem Beleg vergleichen. Menge und Summe ergeben den Einzelpreis.</p>${items.map((i,n)=>`<div class="item-row"><input data-item="${n}:label" aria-label="Bezeichnung" value="${esc(i.label)}"><label>Artikelnummer<input data-item="${n}:article" value="${esc(i.article||i.ean||'')}"></label><label>Menge<input data-item="${n}:qty" type="number" min="0" step="any" value="${esc(i.qty)}"></label><label>Einheit<select data-item="${n}:unit">${opts([...new Set([...ITEM_UNITS.map(u=>u[0]),i.unit])],i.unit)}</select></label><label>Summe in €<input data-item="${n}:total" type="number" min="0" step="0.01" value="${esc(i.total)}"></label><button type="button" data-item-remove="${n}" aria-label="Position ${esc(i.label)} entfernen">×</button></div>`).join('')}
 <p>${euro(sum)} zusammen. ${fits?'Das passt zum Beleg.':typeof goal==='number'?`Auf dem Beleg stehen ${euro(goal)}. Versand, Rabatt oder eine Position können fehlen.`:''}</p><div><label for="itemBasis">Preise auf dem Beleg</label><select id="itemBasis">${opts(ITEM_BASIS,doc.itemBasis||'')}</select></div>`:'<p class="muted">Keine Positionen erkannt. Du brauchst sie nur für den Preisvergleich.</p>'}<div class="actions"><button type="button" id="itemAdd">+ Position</button>${items.length||!doc?.textByPage&&!doc?.extractedText?'':'<button type="button" id="itemRead">Positionen lesen</button>'}${items.length&&doc.itemsSource==='read'?'<button type="button" id="itemOk">Positionen stimmen</button>':''}</div>`;
 const touch=()=>{doc.itemsSource='checked'};
 box.querySelectorAll('[data-item]').forEach(e=>e.onchange=()=>{const [n,key]=e.dataset.item.split(':'),i=items[n];touch();if(key==='article')Object.assign(i,validEan(e.value.trim())?{ean:e.value.trim(),article:''}:{article:e.value.trim(),ean:''});else i[key]=['qty','total'].includes(key)?Math.max(0,Number(e.value)||0):e.value.trim();if(i.qty>0)i.price=roundCents(i.total/i.qty);showItems()});
 box.querySelectorAll('[data-item-remove]').forEach(e=>e.onclick=()=>{items.splice(Number(e.dataset.itemRemove),1);touch();showItems()});
 $('#itemAdd').onclick=()=>{if(!current)return notice('Öffne zuerst ein Dokument.');(current.items||=[]).push({article:'',ean:'',label:'',qty:1,unit:'Stück',price:0,total:0});current.itemsSource='checked';showItems()};
 if($('#itemOk'))$('#itemOk').onclick=()=>{touch();showItems();notice('Geprüft. Bitte noch speichern.')};
 if($('#itemRead'))$('#itemRead').onclick=()=>{delete doc.items;suggestItems(doc);showItems();if(!doc.items.length)notice('In diesem Beleg wurden keine Positionen erkannt.')};
 if($('#itemBasis'))$('#itemBasis').onchange=e=>{doc.itemBasis=e.target.value;touch();showItems()};
}

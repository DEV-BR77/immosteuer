'use strict';
// Lieferanten und Preise: vergleicht, was du für denselben Artikel bezahlt hast. Nur eigene Belege, keine Suche im Internet.
// data.articleLinks: {schlüssel: anderer schlüssel} für „derselbe Artikel“, data.articlesApart: ["a||b"] für „nicht derselbe“.

const PRICE_JUMP=.1,PRICE_HINT_DAYS=60;
const articleKey=(i,supplier)=>i.ean?'e:'+i.ean:i.article?`a:${supplierName(supplier)}|${i.article.toLowerCase()}`:`n:${plainText(i.label).replace(/[^\p{L}\p{N},.]+/gu,' ').trim()}|${i.unit}`;
function linkedKey(key){const seen=new Set();while(data.articleLinks?.[key]&&!seen.has(key)){seen.add(key);key=data.articleLinks[key]}return key}
// Der Steuersatz steht bei elektronischen Rechnungen an der Position. Sonst gilt der Satz des Belegs, aber nur, wenn alles denselben hat.
const VAT_RATES=[0,5,7,16,19];
function receiptVat(net,gross){return net>0&&gross>=net?VAT_RATES.find(r=>Math.abs(net*(1+r/100)-gross)<=.03):undefined}
// Alle Käufe mit Preis je Einheit, für den Vergleich immer mit Umsatzsteuer.
function purchases(){
 return data.docs.filter(d=>!d.generated&&d.items?.length&&d.type==='Rechnung').flatMap(d=>{
  const supplier=(d.fields||[]).find(f=>/^(lieferant|aussteller|firma)$/i.test(f.name))?.value?.trim()||'Unbekannt',net=docAmount(d,'Netto'),gross=docAmount(d,'Brutto'),common=receiptVat(net,gross),vat=i=>d.itemBasis==='net'?i.vat??common:0;
  return d.items.filter(i=>i.label&&i.qty>0&&i.total>0).map(i=>({key:linkedKey(articleKey(i,supplier)),own:articleKey(i,supplier),label:i.label,unit:i.unit,qty:i.qty,price:i.total/i.qty*(1+(vat(i)||0)/100),supplier,date:docDate(d)||'',docId:d.id,unclear:!d.itemBasis||vat(i)===undefined,checked:d.itemsSource!=='read'}));
 });
}
function articles(){
 const groups=new Map();for(const p of purchases()){if(!groups.has(p.key))groups.set(p.key,[]);groups.get(p.key).push(p)}
 return [...groups].map(([key,all])=>{
  // Verglichen wird nur in derselben Einheit wie beim letzten Kauf und nur, wenn die Umsatzsteuer klar ist.
  const list=all.sort((a,b)=>b.date.localeCompare(a.date)),last=list[0],same=list.filter(p=>p.unit===last.unit&&(p===last||!p.unclear&&!last.unclear)),before=same.find(p=>p.docId!==last.docId),best=same.reduce((a,b)=>b.price<a.price-.004?b:a,last);
  return {id:key,key,label:last.label,unit:last.unit,list,last,before,best,change:before?last.price/before.price-1:null,suppliers:new Set(list.map(p=>supplierName(p.supplier))).size};
 });
}
// Ähnliche Bezeichnungen bei verschiedenen Lieferanten. Zahlen wie „10 l“ müssen gleich sein, sonst ist es eine andere Größe.
const articleWords=label=>new Set(plainText(label).match(/\p{L}{3,}/gu)||[]),articleSizes=label=>(plainText(label).match(/\d+(?:[.,]\d+)?/g)||[]).map(n=>Number(n.replace(',','.'))).sort((a,b)=>a-b).join('|');
function likeness(a,b){const x=articleWords(a),y=articleWords(b),both=[...x].filter(w=>y.has(w)).length;return both?both/Math.min(x.size,y.size):0}
const pairKey=(a,b)=>[a,b].sort().join('||');
function articlePairs(list=articles()){
 const apart=new Set(data.articlesApart||[]),pairs=[];
 for(const [i,a] of list.entries())for(const b of list.slice(i+1)){
  if(a.unit!==b.unit||supplierName(a.last.supplier)===supplierName(b.last.supplier)||apart.has(pairKey(a.key,b.key))||articleSizes(a.label)!==articleSizes(b.label))continue;
  const score=likeness(a.label,b.label);if(score>=.6&&[...articleWords(a.label)].filter(w=>articleWords(b.label).has(w)).length>1)pairs.push({a,b,score});
 }
 return pairs.sort((x,y)=>y.score-x.score).slice(0,3);
}
const unitPrice=p=>`${euro(p.price)} je ${p.unit}`;
function supplierRows(){
 const now=thisYear(),rows=new Map(),row=name=>{const key=supplierName(name)||plainText(name);if(!rows.has(key))rows.set(key,{id:key,name,now:0,before:0,receipts:0,last:''});return rows.get(key)};
 for(const e of data.entries){const name=entrySupplier(e);if(!name||e.planned||e.kind!=='Ausgabe')continue;const r=row(name);if(e.date.startsWith(String(now)))r.now+=Number(e.amount);if(e.date.startsWith(String(now-1)))r.before+=Number(e.amount);if(e.date>r.last)r.last=e.date}
 for(const d of data.docs){const name=!d.generated&&d.type==='Rechnung'&&(d.fields||[]).find(f=>/^(lieferant|aussteller|firma)$/i.test(f.name))?.value?.trim();if(!name)continue;const r=row(name),day=docDate(d)||'';r.receipts++;if(day>r.last)r.last=day}
 return [...rows.values()];
}
const unreadReceipts=()=>data.docs.filter(d=>!d.generated&&d.type==='Rechnung'&&!d.items&&(d.extractedText||Object.keys(d.textByPage||{}).length));
function suppliersUI(){
 pageActions(btn('importDoc','+ Beleg',true));
 const list=articles(),pairs=articlePairs(list),unread=unreadReceipts(),now=thisYear();
 C.innerHTML=`<div class="setup">${unread.length?`<div class="card line-card"><div><h2>Preise aus vorhandenen Belegen</h2><p>${countOf(unread.length,'Rechnung ist','Rechnungen sind')} noch nicht nach Positionen durchsucht.</p></div>${btn('pricesRead','Jetzt durchsuchen',true)}</div>`:''}
 ${pairs.length?`<div class="card"><h2>Ist das derselbe Artikel?</h2><p>Dann vergleicht die App die Preise miteinander.</p>${pairs.map(({a,b})=>`<div class="tip"><div><strong>${esc(a.label)}</strong><small>${esc(a.last.supplier)}, ${unitPrice(a.last)}</small><strong>${esc(b.label)}</strong><small>${esc(b.last.supplier)}, ${unitPrice(b.last)}</small></div><span></span><div class="actions">${plainButton('articleSame:'+pairKey(a.key,b.key),'Ja')}${plainButton('articleApart:'+pairKey(a.key,b.key),'Nein')}</div></div>`).join('')}</div>`:''}
 <div class="card"><h2>Artikel und Preise</h2>${listMarkup('articles','Artikel oder Lieferant suchen')}<p class="muted">Preise mit Umsatzsteuer, aus deinen Belegen. Versandkosten und Mengenrabatte sind nicht herausgerechnet.</p></div>
 <div class="card"><h2>Lieferanten</h2>${listMarkup('suppliers','Lieferant suchen')}</div></div>`;
 mountList('articles',{rows:list,noun:'Artikel',empty:'Noch keine Artikel. Lies eine Rechnung ein, dann stehen die Positionen hier.',search:a=>a.list.map(p=>p.supplier+' '+p.label).join(' '),
  filters:[{key:'show',label:'Alle Artikel',choices:[{value:'more',label:'Zuletzt teurer'},{value:'other',label:'Anderswo günstiger'}],match:(a,x)=>x==='more'?a.change>.005:supplierName(a.best.supplier)!==supplierName(a.last.supplier)}],
  columns:[{key:'label',label:'Artikel',value:a=>a.label,html:a=>`${esc(a.label)}<small>${countOf(a.list.length,'Kauf','Käufe')}</small>`},{key:'last',label:'Zuletzt',num:true,value:a=>a.last.price,html:a=>`${esc(unitPrice(a.last))}<small>${esc(a.last.supplier)}, ${showDate(a.last.date)||'ohne Datum'}${a.last.unclear?', Umsatzsteuer unklar':''}</small>`},
   {key:'change',label:'Änderung',num:true,value:a=>a.change??-9,text:a=>a.change===null?'–':Math.abs(a.change)<.005?'gleich':(a.change>0?'+':'−')+percent(Math.abs(a.change*100))},{key:'best',label:'Am günstigsten',num:true,value:a=>a.best.price,html:a=>a.last.unclear?'–':a.best===a.last?'zuletzt':`${esc(euro(a.best.price))}<small>${esc(a.best.supplier)}, ${showDate(a.best.date)||'ohne Datum'}</small>`}],
  actions:a=>plainButton('article:'+a.key,'Verlauf'),sort:'label'});
 mountList('suppliers',{rows:supplierRows(),noun:'Lieferanten',empty:'Noch kein Lieferant. Er erscheint, sobald eine Buchung oder ein Beleg einen nennt.',columns:[{key:'name',label:'Lieferant',value:s=>s.name},moneyColumn('now','Ausgaben '+now,s=>s.now),moneyColumn('before','Ausgaben '+(now-1),s=>s.before),{key:'receipts',label:'Belege',num:true,value:s=>s.receipts},dateColumn('last','Zuletzt',s=>s.last)],
  actions:s=>plainButton('supplierEntries:'+s.id,'Buchungen'),sort:'now',dir:-1});
}
function articleUI(key){
 const all=articles(),a=all.find(x=>x.key===key);if(!a)return;
 const clear=a.list.filter(p=>p.unit===a.unit&&!p.unclear),cheapest=[...new Set(clear.map(p=>supplierName(p.supplier)))].map(s=>clear.find(p=>supplierName(p.supplier)===s)).sort((x,y)=>x.price-y.price),others=all.filter(x=>x!==a&&x.unit===a.unit).sort((x,y)=>likeness(y.label,a.label)-likeness(x.label,a.label)),linked=[...new Set(a.list.map(p=>p.own))].length>1;
 const text=cheapest.length>1?`Zuletzt war <b>${esc(cheapest[0].supplier)}</b> am günstigsten, ${esc(unitPrice(cheapest[0]))}. Bei ${esc(cheapest.at(-1).supplier)} waren es ${esc(unitPrice(cheapest.at(-1)))}.`:a.before?`Beim letzten Kauf ${Math.abs(a.change)<.005?'war der Preis gleich':`war der Artikel ${percent(Math.abs(a.change*100))} ${a.change>0?'teurer':'günstiger'} als davor`}.`:a.list.length>1?'Diese Käufe lassen sich nicht vergleichen, weil die Umsatzsteuer oder die Einheit nicht zusammenpasst.':'Bisher gibt es nur einen Kauf. Mit dem nächsten Beleg kann die App vergleichen.';
 infoDialog(a.label,`<p>${text}</p><div class="tablewrap"><table><thead><tr><th>Datum</th><th>Lieferant</th><th class="num">Menge</th><th class="num">Preis</th><th></th></tr></thead><tbody>${a.list.map(p=>`<tr><td>${showDate(p.date)||'–'}</td><td>${esc(p.supplier)}${p.label===a.label?'':`<small>${esc(p.label)}</small>`}</td><td class="num">${p.qty.toLocaleString('de-DE')} ${esc(p.unit)}</td><td class="num">${euro(p.price)}${p.unclear?'<small>Umsatzsteuer unklar</small>':!p.checked?'<small>gelesen, nicht geprüft</small>':''}</td><td>${plainButton('view:'+p.docId,'Beleg')}</td></tr>`).join('')}</tbody></table></div>
 ${others.length?`<div><label for="articleOther">Derselbe Artikel hat noch einen anderen Namen?</label><select id="articleOther">${opts([{value:'',label:'Artikel auswählen'},...others.slice(0,200).map(x=>({value:x.key,label:`${x.label}, ${x.last.supplier}`}))],'')}</select><div class="actions" style="margin-top:8px"><button type="button" id="articleJoin">Zusammenlegen</button></div></div>`:''}`,linked?plainButton('articleSplit:'+a.key,'Wieder trennen'):'');
 if($('#articleJoin'))$('#articleJoin').onclick=()=>{const other=$('#articleOther').value;if(!other)return notice('Wähle zuerst einen Artikel aus.');joinArticles(a.key,other);closeModal();save();render()};
}
function joinArticles(a,b){a=linkedKey(a);b=linkedKey(b);if(a!==b)(data.articleLinks||={})[b]=a}
function readOldReceipts(){let found=0;const list=unreadReceipts();for(const d of list){suggestItems(d);found+=d.items.length}return {receipts:list.length,found}}
function priceHints(add){
 const since=dayPlus(-PRICE_HINT_DAYS),list=articles().filter(a=>a.last.date>=since&&(a.change>=PRICE_JUMP||supplierName(a.best.supplier)!==supplierName(a.last.supplier)&&a.last.price>=a.best.price*(1+PRICE_JUMP)));
 if(list.length)add('todo','preise:'+list.map(a=>a.last.docId).sort().at(-1),`${countOf(list.length,'Artikel war','Artikel waren')} zuletzt deutlich teurer`,`${listNames(list.map(a=>a.label))}. Vergleiche die Preise, bevor du nachkaufst.`,'suppliersOpen','Vergleichen');
}
function priceAction(key,value){
 const actions={
  article:()=>articleUI(value),
  articleSame:()=>{joinArticles(...value.split('||'));save();render()},
  articleApart:()=>{(data.articlesApart||=[]).push(value);save();render()},
  articleSplit:()=>{for(const own of new Set(articles().find(a=>a.key===value)?.list.map(p=>p.own)))delete data.articleLinks?.[own];closeModal();save();render()},
  pricesRead:()=>{const r=readOldReceipts();save();render();notice(r.found?`${countOf(r.found,'Position','Positionen')} gefunden. Bitte im Beleg prüfen.`:'In diesen Belegen wurden keine Positionen erkannt.')},
  supplierEntries:()=>{const s=supplierRows().find(x=>x.id===value);if(s)openList('bookings','Buchungen',{only:{label:s.name,ids:data.entries.filter(e=>supplierName(entrySupplier(e))===supplierName(s.name)).map(e=>e.id)}})}
 };
 if(!Object.hasOwn(actions,key))return false;actions[key]();return true;
}

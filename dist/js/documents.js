'use strict';
// Belege öffnen, Texterkennung, Vorlagen und Feldvorschläge.

let current=null,pdf=null,sourceImage=null,pg=1,pages=1,textItems=[],docText='',selected=null,drawing=null,worker=null,ocrLib=null,pdfLib=null,loadToken=0;

// Das Feld, dem der nächste im Beleg markierte Bereich zugeordnet wird.
let activeField='';
function learnUI(){
 const doc=current;activeField='';
 C.innerHTML=`<div class="card" style="margin-bottom:17px"><div class="toolbar"><div class="actions"><label class="muted" style="margin:0" for="upload">PDF, Scan oder XRechnung</label><input id="upload" type="file" accept="application/pdf,image/*,.xml,text/xml,application/xml"></div><div class="actions">${demoMode?'<button type="button" id="demoDoc">Musterrechnung öffnen</button>':''}</div></div><div id="status" class="progress" aria-live="polite">${doc?'Dokument wird geladen …':'Datei auswählen. Die App liest den Beleg selbst aus.'}</div></div>
 <div class="split"><div class="card"><div class="toolbar"><h2 id="docName" style="margin:0">${esc(doc?.name||'Dokumentvorschau')}</h2><div class="actions"><button type="button" id="prev" aria-label="Vorige Seite">‹</button><span id="pageNum">–</span><button type="button" id="next" aria-label="Nächste Seite">›</button></div></div><div class="viewer"><div class="paper" id="paper"><canvas id="canvas" width="800" height="1050"></canvas><div id="regions"></div></div></div><details><summary>Ausgelesener Seitentext</summary><textarea id="fullText" readonly aria-label="Ausgelesener Seitentext"></textarea><div class="actions" style="margin-top:8px"><button type="button" id="readPage">Seite auslesen</button><button type="button" id="forceOcr">Texterkennung wiederholen</button></div></details></div>
 <div class="card"><h2>Erkannte Angaben</h2><div id="receiptInfo"></div><div class="fields"><div><label for="docType">Dokumenttyp</label><select id="docType">${opts(['Rechnung','Steuerbescheid','Mietvertrag','Bankbeleg','Mahnung','Mietanpassung','Zahlungsvereinbarung','Sonstiges'],doc?.type||'Rechnung')}</select></div><div><label for="docObject">Objekt</label><select id="docObject">${objopts(doc?.object||'')}</select></div><div><label for="docDate">Belegdatum</label><input type="date" id="docDate" value="${esc(docDate(doc||{}))}"></div></div>
 <p class="muted" id="fieldHint">Stimmt etwas nicht? Feld anklicken und den Wert eintippen oder links im Beleg einen Rahmen darum ziehen. Die App merkt sich das für diesen Lieferanten.</p><div id="fieldList"></div><details><summary>Weiteres Feld</summary><div class="formrow"><input id="newField" aria-label="Name des Feldes" placeholder="z. B. Steuernummer"><button type="button" id="addField">Hinzufügen</button></div></details><details><summary>Positionen für den Preisvergleich</summary><div id="itemList"></div></details>
 <div class="actions" style="margin-top:15px"><button type="button" id="saveDocBook" class="primary">Speichern und buchen</button><button type="button" id="saveDoc">Nur speichern</button></div></div></div>`;
 $('#upload').onchange=e=>{const f=e.target.files[0];if(f){current={id:id(),name:f.name,type:'Rechnung',object:'',fields:baseFields(),file:f,newImport:true};openDocument()}};
 if(demoMode)$('#demoDoc').onclick=()=>{current={id:id(),name:'Musterrechnung – fiktiv',type:'Rechnung',object:data.objects[0]?.id||'',fields:baseFields(),file:null,demo:true,newImport:true};openDocument()};
 $('#prev').onclick=()=>{if(pg>1){pg--;showPage()}};$('#next').onclick=()=>{if(pg<pages){pg++;showPage()}};
 $('#readPage').onclick=()=>readPage();$('#forceOcr').onclick=()=>readPage(true);
 $('#docType').onchange=()=>{if(current)current.type=$('#docType').value};$('#docObject').onchange=()=>{if(current)current.object=$('#docObject').value};$('#docDate').onchange=()=>{if(current)current.date=$('#docDate').value};
 $('#addField').onclick=()=>{if(!current)return notice('Öffne zuerst ein Dokument.');const n=$('#newField').value.trim();if(n&&!current.fields.some(f=>f.name===n)){current.fields.push({name:n,value:'',box:null});$('#newField').value='';activeField=n;showFields()}};
 $('#saveDoc').onclick=()=>saveReceipt(false);$('#saveDocBook').onclick=()=>saveReceipt(true);
 setupPointer();showFields();showItems();
 if(current)openDocument();else{const ctx=$('#canvas').getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,800,1050);ctx.fillStyle='#81959a';ctx.font='24px sans-serif';ctx.textAlign='center';ctx.fillText('Dokument auswählen',400,500)}
}
async function saveReceipt(book){
 if(!current)return notice('Kein Dokument geöffnet.');if(current.demo&&!current.file)return notice('Die Musterrechnung lässt sich nicht speichern. Öffne dafür eine eigene Testdatei.');
 const twin=duplicateReceipt(current);if(twin&&!confirm(`Diese Rechnung gibt es schon: „${twin.name}“. Trotzdem speichern?`))return;
 try{
  await putBlob(current.id,current.file);const {file,newImport,eInvoice,rowsByPage,...d}=current;if(d.type!=='Rechnung'&&d.itemsSource==='read'){delete d.items;delete d.itemsSource;delete d.itemBasis}else if(d.items){d.items=d.items.filter(i=>i.label&&i.qty>0);if(d.items.length)d.itemsSource='checked'}
  d.extractedText=Object.keys(current.textByPage||{}).length?Object.entries(current.textByPage).map(([p,t])=>'Seite '+p+':\n'+t).join('\n\n'):'';
  data.docs=data.docs.filter(x=>x.id!==d.id);data.docs.push(d);rememberReceipt(d,receiptText(d));
  await save('Dokument gespeichert');notice('Beleg gespeichert.');go('Dokumente');if(book)bookingFromDoc(d.id);
 }catch(e){notice('Speichern fehlgeschlagen: '+e.message)}
}
// Einem Feld den markierten Bereich zuordnen und nur den Wert daraus übernehmen.
async function assignRegion(){
 const f=current?.fields.find(x=>x.name===activeField);if(!f)return notice('Bitte zuerst rechts das passende Feld anklicken, dann markieren.');
 f.box={...selected,page:pg};f.value=cleanFieldValue(f.name,await extract(f.box));f.suggested=false;selected=null;fieldChanged(f);showFields();drawRegions();
 status(f.value?f.name+' übernommen. Bitte kurz prüfen.':'Dort wurde kein Text erkannt. Bitte den Wert eintippen.');
}
function fieldChanged(f){if(/^(?:rechnungs|beleg)?datum$/i.test(f.name)&&isoDate(f.value)){current.date=isoDate(f.value);$('#docDate').value=current.date}}
const receiptText=d=>Object.entries(d.textByPage||{}).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('\n');
const baseFields=()=>['Rechnungsnummer','Datum','Lieferant','Netto','Umsatzsteuer','Brutto'].map(name=>({name,value:'',box:null}));const status=s=>{if($('#status'))$('#status').textContent=s};
async function openDocument(){let token=++loadToken;pdf=null;sourceImage=null;pg=1;pages=1;selected=null;$('#docName').textContent=current.name;$('#docType').value=current.type;$('#docObject').value=current.object||'';$('#docDate').value=docDate(current);showFields();status('Dokument wird vorbereitet …');try{if(current.demo&&!current.file){await showPage();await suggestFields();return}let f=current.file;if(isXmlFile(f)){current.eInvoice=readEInvoice(decodeXml(new Uint8Array(await f.arrayBuffer())))}else if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){if(!pdfLib){let local=await engineAssets();pdfLib=await import(local?'/vendor/pdfjs/pdf.min.mjs':'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');pdfLib.GlobalWorkerOptions.workerSrc=local?'/vendor/pdfjs/pdf.worker.min.mjs':'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs'}let bytes=await f.arrayBuffer();pdf=await pdfLib.getDocument({data:bytes}).promise;pages=pdf.numPages;if(current.newImport)current.eInvoice=await embeddedInvoice(pdf)}else{sourceImage=await createImageBitmap(f)}if(token!==loadToken||page!=='Dokument anlernen')return;await showPage();if(current.newImport){await readDocument(token);if(token!==loadToken)return;current.newImport=false}else if(docText)status('Gespeicherter Beleg.')}catch(e){status('Dokument konnte nicht geladen werden: '+e.message)}}
const itemsText=items=>items.map(i=>(i.str||'')+(i.hasEOL?'\n':' ')).join('').trim();
// Alle Seiten auslesen, denn der Rechnungsbetrag steht oft erst auf der letzten. Scans höchstens drei Seiten, das dauert je Seite einige Sekunden.
async function readDocument(token){
 const doc=current;doc.textByPage||={};
 if(!docText)await readPage(false,false);
 for(let p=2;p<=Math.min(pages,10);p++){
  if(token!==loadToken||doc!==current)return;
  const sheet=await pdf.getPage(p),content=await sheet.getTextContent();let text=itemsText(content.items);if(text)(doc.rowsByPage||={})[p]=textRows(content.items);
  if(!text&&p<=3){
   status(`Seite ${p} von ${pages} wird gelesen …`);const view=sheet.getViewport({scale:1.75}),canvas=document.createElement('canvas');canvas.width=view.width;canvas.height=view.height;
   await sheet.render({canvasContext:canvas.getContext('2d'),viewport:view}).promise;try{text=await ocr(canvas)}catch(e){console.warn('OCR Seite',p,e.message)}
  }
  if(text)doc.textByPage[p]=text;
 }
 if(token===loadToken&&doc===current)await suggestFields();
}
async function showPage(){if(page!=='Dokument anlernen')return;let cv=$('#canvas'),ctx=cv.getContext('2d');textItems=[];docText='';selected=null;$('#pageNum').textContent=`${pg} / ${pages}`;$('#prev').disabled=pg===1;$('#next').disabled=pg===pages;try{if(current.demo&&!current.file){cv.width=800;cv.height=1050;ctx.fillStyle='#fff';ctx.fillRect(0,0,800,1050);ctx.fillStyle='#142c37';ctx.font='bold 34px sans-serif';ctx.fillText('MUSTER · BAU & SERVICE',54,82);ctx.font='18px sans-serif';let rows=[['Baumarkt Muster GmbH',54,135],['Rechnungsnummer: 2026-1042',54,240],['Rechnungsdatum: 18.12.2026',54,275],['Material und Reparatur',54,385],['Netto',450,600],['420,00 EUR',620,600],['Umsatzsteuer',450,640],['79,80 EUR',620,640],['Gesamtbetrag',450,695],['499,80 EUR',620,695]];for(let [s,x,y] of rows){ctx.fillText(s,x,y);textItems.push({s,x:x/800,y:(y-20)/1050,w:ctx.measureText(s).width/800,h:24/1050})}ctx.fillStyle='#60767c';ctx.fillText('Fiktive Testrechnung – keine echte Forderung',54,970);docText=rows.map(r=>r[0]).join('\n')}else if(!pdf&&current.eInvoice){let rows=invoiceRows(current.eInvoice);cv.width=1000;cv.height=Math.max(1050,90+rows.length*30);ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.fillStyle='#142c37';ctx.font='18px sans-serif';rows.forEach((s,i)=>{let y=60+i*30;ctx.fillText(s,40,y,920);if(s)textItems.push({s,x:40/cv.width,y:(y-20)/cv.height,w:Math.min(920,ctx.measureText(s).width)/cv.width,h:24/cv.height})});docText=rows.join('\n')}else if(pdf){let p=await pdf.getPage(pg),vw=p.getViewport({scale:1.75});cv.width=vw.width;cv.height=vw.height;await p.render({canvasContext:ctx,viewport:vw}).promise;let t=await p.getTextContent();textItems=t.items.filter(i=>i.str).map(i=>{let tr=pdfLib.Util.transform(vw.transform,i.transform),h=Math.hypot(tr[2],tr[3]);return {s:i.str,x:tr[4]/cv.width,y:(tr[5]-h)/cv.height,w:(i.width*vw.scale)/cv.width,h:h/cv.height}});docText=itemsText(t.items);if(docText)(current.rowsByPage||={})[pg]=textRows(t.items)}else if(sourceImage){let scale=Math.min(1,2200/Math.max(sourceImage.width,sourceImage.height));cv.width=sourceImage.width*scale;cv.height=sourceImage.height*scale;ctx.drawImage(sourceImage,0,0,cv.width,cv.height)}if(docText){current.textByPage||={};current.textByPage[pg]=docText}$('#fullText').value=docText;drawRegions();if(!docText)status('Diese Seite ist ein Bild und wird erst per Texterkennung lesbar.')}catch(e){status('Seitenfehler: '+e.message)}}
function showFields(){
 const box=$('#fieldList');if(!box)return;const fs=current?.fields||[];
 box.innerHTML=fs.map((f,i)=>`<div class="fieldbox ${f.name===activeField?'active':''}" data-box="${i}"><div class="toolbar" style="margin-bottom:6px"><label style="margin:0" for="receiptField${i}">${esc(f.name)}</label><small>${f.box?'Im Beleg markiert':f.suggested?'Erkannt':''}</small></div><div class="formrow" style="margin:0"><input id="receiptField${i}" data-field="${i}" value="${esc(f.value)}" placeholder="Nicht erkannt"><button type="button" data-remove="${i}" aria-label="Feld ${esc(f.name)} entfernen">×</button></div></div>`).join('');
 box.querySelectorAll('[data-field]').forEach(e=>{const f=fs[Number(e.dataset.field)];
  e.onfocus=()=>{activeField=f.name;box.querySelectorAll('[data-box]').forEach(x=>x.classList.toggle('active',x.dataset.box===e.dataset.field))};
  e.oninput=()=>{f.value=e.value;f.suggested=false;f.box=null;fieldChanged(f)}});
 box.querySelectorAll('[data-remove]').forEach(e=>e.onclick=()=>{fs.splice(Number(e.dataset.remove),1);showFields();drawRegions()});
}
function drawRegions(){if(!$('#regions'))return;let arr=(current?.fields||[]).filter(f=>f.box?.page===pg).map(f=>({...f.box,label:f.name}));if(selected)arr.push({...selected,label:'Markierung',active:true});$('#regions').innerHTML=arr.map(r=>`<div class="region ${r.active?'current':''}" style="left:${r.x*100}%;top:${r.y*100}%;width:${r.w*100}%;height:${r.h*100}%">${esc(r.label)}</div>`).join('')}
function setupPointer(){let paper=$('#paper'),point=e=>{let r=paper.getBoundingClientRect();return{x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))}};paper.onpointerdown=e=>{if(!current)return;e.preventDefault();paper.setPointerCapture(e.pointerId);drawing=point(e);selected=null};paper.onpointermove=e=>{if(!drawing)return;let p=point(e);selected={x:Math.min(drawing.x,p.x),y:Math.min(drawing.y,p.y),w:Math.abs(p.x-drawing.x),h:Math.abs(p.y-drawing.y)};drawRegions()};paper.onpointerup=()=>{drawing=null;if(!selected)return;if(selected.w<.005||selected.h<.005){selected=null;drawRegions()}else assignRegion()};paper.onpointercancel=()=>{drawing=null}}
async function ocr(canvas){let local=await engineAssets();if(!ocrLib){ocrLib=await import(local?'/vendor/tesseract/tesseract.esm.min.js':'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.esm.min.js');ocrLib=ocrLib.createWorker?ocrLib:ocrLib.default}if(!worker){worker=await ocrLib.createWorker('deu+eng',1,{...(local?{workerPath:'/vendor/tesseract/worker.min.js',corePath:'/vendor/tesseract/core',langPath:'/vendor/tesseract/lang',workerBlobURL:false}:{}),logger:m=>status('OCR: '+m.status+' '+Math.round((m.progress||0)*100)+'%')})}let r=await worker.recognize(canvas);return r.data.text.trim()}
async function extract(box){let found=textItems.filter(t=>{let a=Math.max(0,Math.min(t.x+t.w,box.x+box.w)-Math.max(t.x,box.x)),b=Math.max(0,Math.min(t.y+t.h,box.y+box.h)-Math.max(t.y,box.y));return a*b>Math.min(t.w*t.h,box.w*box.h)*.45});if(found.length&&found.every(t=>t.x>=box.x-.006&&t.x+t.w<=box.x+box.w+.006))return found.map(t=>t.s).join(' ');if(current.demo&&found.length)return found.map(t=>t.s).join(' ');try{let cv=$('#canvas'),crop=document.createElement('canvas'),x=Math.floor(box.x*cv.width),y=Math.floor(box.y*cv.height);crop.width=Math.max(1,Math.floor(box.w*cv.width));crop.height=Math.max(1,Math.floor(box.h*cv.height));crop.getContext('2d').drawImage(cv,x,y,crop.width,crop.height,0,0,crop.width,crop.height);let t=await ocr(crop);status('OCR abgeschlossen; bitte Wert kontrollieren.');return t}catch(e){status('OCR nicht verfügbar: '+e.message);return found.map(t=>t.s).join(' ')}}
async function readPage(force=false,suggest=true){if(!current)return notice('Öffne zuerst ein Dokument.');if(docText&&!force){$('#fullText').value=docText;current.textByPage||={};current.textByPage[pg]=docText;await suggestFields();return}const target=current,token=loadToken,whichPage=pg;try{const result=await ocr($('#canvas'));if(target!==current||token!==loadToken||whichPage!==pg||page!=='Dokument anlernen')return;docText=result;current.textByPage||={};current.textByPage[pg]=docText;$('#fullText').value=docText;if(suggest)await suggestFields()}catch(e){if(target===current&&page==='Dokument anlernen')status('OCR nicht verfügbar: '+e.message)}}

function parseInvoiceFields(raw){
 const text=String(raw||'').normalize('NFKC').replace(/\s+/g,' ').trim(),heading=text.slice(0,420),fields={},warnings=[];
 const found=(name,re)=>{const m=text.match(re);if(m?.[1])fields[name]=m[1].trim();};
 const money='(-?(?:\\d{1,3}(?:\\.\\d{3})+|\\d+)[,.]\\d{2})',currency='(?:EUR|\u20ac)?\\s*';
 const labeled=(name,label)=>found(name,new RegExp(label+'\\s*:?\\s*'+currency+money+'(?![\\d%])','i'));
 let vendor='';
 if(/hornbach\s+baumarkt\s+ag/i.test(heading)&&/lieferschein\s*\/\s*rechnung|auslieferungs\s*[- ]?nr/i.test(text)){
  vendor='HORNBACH';fields.Lieferant='HORNBACH Baumarkt AG';
  found('Auslieferungsnummer',/Auslieferungs\s*[- ]?\s*Nr\.?\s*[:#]?\s*(\d{5,})/i);
  found('Auftragsnummer',/Auftrags\s*[- ]?\s*Nr\.?\s*[:#]?\s*(\d{5,})/i);
  const totals=text.match(new RegExp('Summe\\s+Lieferschein\\s+'+currency+money+'\\s+'+money+'\\s+(\\d{1,2}(?:[,.]\\d{1,2})?)\\s*%\\s+'+money,'i'));
  if(totals){fields.Brutto=totals[1];fields.Netto=totals[2];fields['USt-Satz']=totals[3]+' %';fields.Umsatzsteuer=totals[4]}
  else {warnings.push('HORNBACH-Summenblock nicht eindeutig erkannt; Beträge bitte kontrollieren.')}
  labeled('Restbetrag','Restbetrag');labeled('Anzahlung','geleistete Anzahlung');
 }else if(/globus\s+hitseller\s+gmbh/i.test(heading)&&/Rechnungsbetrag|Beleg\s*\(/i.test(text)){
  vendor='GLOBUS';fields.Lieferant='GLOBUS hitseller GmbH';
  found('Belegnummer',/Beleg\s*(?:\(\d+\))?\s*[:#]?\s*(ROS\s+\d{4,}|\d{4,})/i);
  found('Bestellnummer',/Bestell\s*[- ]?\s*Nr\.?\s*[:#]?\s*([A-Z]*\d{4,})/i);
  labeled('Brutto','Rechnungsbetrag Brutto');labeled('Netto','Rechnungsbetrag Netto');found('Vorauszahlungsdatum',/Vorabzahlung\s+vom\s+(\d{1,2}\.\d{1,2}\.\d{4})/i);
  const tax=text.match(new RegExp('(\\d{1,2}(?:[,.]\\d{1,2})?)\\s*%\\s+Umsatzsteuer\\s*\\(\\s*'+money+'\\s*(?:EUR|\u20ac)?\\s+aus\\s+'+money,'i'));
  if(tax){fields['USt-Satz']=tax[1]+' %';fields.Umsatzsteuer=tax[2];if(fields.Brutto&&parseMoney(fields.Brutto)!==parseMoney(tax[3]))warnings.push('Abweichender Bruttobetrag im Steuerhinweis.')}
 }else{
  labeled('Netto','\\b(?:Nettobetrag|Netto|Summe netto|Zwischensumme)');labeled('Umsatzsteuer','(?:Umsatzsteuerbetrag|Umsatzsteuer|Mehrwertsteuer|MwSt\\.?|USt\\.?)(?:\\s*\\(?\\d{1,2}(?:[,.]\\d{1,2})?\\s*%\\)?)?');
  if(!fields.Umsatzsteuer)labeled('Umsatzsteuer','\\d{1,2}(?:[,.]\\d{1,2})?\\s*%\\s*(?:Umsatzsteuer|MwSt\\.?|USt\\.?)');
  labeled('Brutto','(?:Gesamtbetrag|Rechnungsbetrag|Bruttobetrag|Zahlbetrag|Endbetrag|Gesamtsumme|Rechnungssumme|Zu zahlen(?:der Betrag)?|Summe brutto|Brutto)');
 }
 found('Rechnungsnummer',/(?:Rechnungsnummer|Rechnungs?\s*-?\s*Nr\.?|Rechnung(?=\s+[A-Z]*-?\d+[\d/-]*\s))\s*[:#]?\s*((?=[A-Z/-]*\d)[A-Z0-9][A-Z0-9/-]{2,})/i);
 found('Datum',/(?:Liefer\s*[-/]\s*)?(?:Rechnungsdatum|Rechnung\s+vom)\s*:?\s*(\d{1,2}\.\d{1,2}\.\d{4}|\d{4}-\d{2}-\d{2})/i);
 if(!vendor&&!fields.Datum)found('Datum',/\bDatum\s*:?\s*(\d{1,2}\.\d{1,2}\.\d{4}|\d{4}-\d{2}-\d{2})/i);
 if(/(?:Paypal.Konto\s+eingezogen|Rechnungsbetrag\s+wurde\s+\u00fcber\s+PayPal\s+bezahlt)/i.test(text))fields.Zahlungsart='PayPal (laut Beleg)';
 if(fields.Brutto&&fields.Netto&&fields.Umsatzsteuer){const g=parseMoney(fields.Brutto),n=parseMoney(fields.Netto),t=parseMoney(fields.Umsatzsteuer);if([g,n,t].every(v=>typeof v==='number')&&Math.abs(Math.round(g*100)-Math.round(n*100)-Math.round(t*100))>1)warnings.push('Netto + Umsatzsteuer stimmt nicht mit Brutto überein.')}
 return {vendor,fields,warnings};
}
async function suggestFields(){
 const doc=current,text=doc&&receiptText(doc);if(!text)return status('Es wurde kein Text erkannt. Bitte die Werte eintippen.');
 const result=readReceipt(text),conflicts=[];
 const put=(name,value)=>{let f=doc.fields.find(x=>x.name===name);if(!f){f={name,value:'',box:null};doc.fields.push(f)}if(!f.value||f.suggested){f.value=value;f.suggested=true;if(!doc.date)fieldChanged(f)}else if(f.value.trim()!==value.trim())conflicts.push(name)};
 // Eine elektronische Rechnung nennt ihre Werte selbst, sie gehen vor.
 for(const [name,value] of Object.entries({...result.fields,...doc.eInvoice?.fields}))put(name,value);
 // Gemerkte Bereiche nur dort, wo der Text nichts liefert.
 const open=Object.entries(result.boxes).filter(([name,box])=>box.page<=pages&&!doc.fields.find(f=>f.name===name)?.value);
 if(open.length){const shown=pg;for(const p of [...new Set(open.map(([,box])=>box.page))]){if(pg!==p){pg=p;await showPage()}for(const [name,box] of open.filter(([,b])=>b.page===p)){const value=cleanFieldValue(name,await extract(box));if(doc!==current)return;if(value)put(name,value)}}if(pg!==shown){pg=shown;await showPage()}}
 if(result.type&&doc.newImport){doc.type=result.type;$('#docType').value=result.type}
 const suggestion=bookingSuggestion(result.fields.Lieferant);if(suggestion.object&&!doc.object){doc.object=suggestion.object;$('#docObject').value=suggestion.object}
 suggestItems(doc);showFields();showItems();
 const known=result.supplier?`<strong>${esc(result.supplier.name)}</strong> wiedererkannt. <button type="button" class="linklike" id="supplierForget">Gemerktes vergessen</button>`:result.fields.Lieferant?`<strong>${esc(result.fields.Lieferant)}</strong> ist neu. Beim Speichern merkt sich die App, wo die Angaben stehen.`:'Lieferant nicht erkannt. Bitte einmal eintragen, die App merkt ihn sich beim Speichern.';
 $('#receiptInfo').innerHTML=`<div class="note">${known}</div>`;if(result.supplier)$('#supplierForget').onclick=()=>{forgetSupplier(result.supplier.id);save();$('#receiptInfo').innerHTML='<div class="note">Vergessen. Beim nächsten Speichern lernt die App diesen Lieferanten neu.</div>'};
 const twin=duplicateReceipt(doc),missing=doc.fields.filter(f=>!f.value).map(f=>f.name);
 status([twin?`Achtung: Diese Rechnung gibt es schon („${twin.name}“).`:'',missing.length?'Nicht gefunden: '+missing.join(', ')+'.':'Alle Felder gefunden.',...result.warnings,conflicts.length?'Von dir eingetragene Werte bleiben: '+conflicts.join(', ')+'.':'',doc.eInvoice?'Elektronische Rechnung gelesen.':'',doc.type==='Rechnung'&&doc.items?.length?countOf(doc.items.length,'Position','Positionen')+' erkannt.':'','Bitte kurz prüfen.'].filter(Boolean).join(' '));
}

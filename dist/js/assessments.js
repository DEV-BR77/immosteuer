'use strict';
// Steuerbescheid prüfen: Werte mit der eigenen Rechnung vergleichen, Einspruchsfrist ausrechnen, Einspruch vorbereiten.
// Gespeichert in data.assessmentReviews[dokument]: {year, fingerprint, date, arrived, owner, filing, status, parameters:{year, rows}, result}

const ASSESSMENT_FIELDS=[
 {key:'rental',label:'Einkünfte aus Vermietung und Verpachtung',find:/eink[üu]nfte\s+aus\s+vermietung/i,more:'Das Finanzamt rechnet mit mehr Einkünften aus Vermietung. Oft hat es Kosten gestrichen oder anders verteilt.',less:'Das Finanzamt rechnet mit weniger Einkünften aus Vermietung. Das ist gut für dich, aber prüfe, ob etwas vergessen wurde.'},
 {key:'trade',label:'Einkünfte aus Gewerbebetrieb',find:/eink[üu]nfte\s+aus\s+gewerbebetrieb/i},
 {key:'employment',label:'Einkünfte aus nichtselbstständiger Arbeit',find:/eink[üu]nfte\s+aus\s+nicht\s?selbst/i},
 {key:'afa',label:'Gebäude-AfA',old:true},{key:'interest',label:'Schuldzinsen',old:true},
 {key:'special',label:'Sonderausgaben',find:/sonderausgaben(?!.*pauschbetrag)/i,more:'Das Finanzamt erkennt mehr Sonderausgaben an als erwartet.',less:'Das Finanzamt erkennt weniger Sonderausgaben an als erwartet.'},
 {key:'taxable',label:'Zu versteuerndes Einkommen',find:/zu\s+versteuerndes\s+einkommen/i},
 {key:'tariff',label:'Tarifliche Einkommensteuer',computed:true,find:/(?:grund|splitting)(?:tarif|tabelle)|tarifliche\s+einkommensteuer/i},
 {key:'assessed',label:'Festgesetzte Einkommensteuer',find:/festgesetzte\s+einkommensteuer|^\s*festgesetzt\b/i,first:true},
 {key:'prepaid',label:'Schon gezahlte Steuer',find:/abzug\s+vom\s+lohn|steuerabzug|bereits\s+getilgt/i,first:true,more:'Es wurde mehr angerechnet als erwartet.',less:'Es wurde weniger angerechnet als erwartet. Prüfe Lohnsteuerbescheinigung und Vorauszahlungen.'},
 {key:'balance',label:'Nachzahlung (Erstattung mit Minus)'}
];
const ASSESSMENT_FLAGS=[
 {key:'preliminary',label:'Vorläufig in einzelnen Punkten',find:/vorläufig|§\s*165\b/i,text:'Wegen dieser Punkte brauchst du meistens keinen eigenen Einspruch. Ändert sich dort etwas, passt das Finanzamt den Bescheid von selbst an.'},
 {key:'review',label:'Vorbehalt der Nachprüfung',find:/vorbehalt.{0,30}nachprüfung|§\s*164\b/is,text:'Das Finanzamt kann den ganzen Bescheid noch ändern. Auch du kannst bis dahin eine Änderung beantragen.'},
 {key:'changes',label:'Abweichung von deiner Erklärung',find:/abweich\w*\s+von\s+(?:ihrer|der|den)|nicht\s+(?:berücksichtigt|anerkannt|abzugsfähig|abziehbar)/i,text:'Im Text nennt das Finanzamt einen Grund, warum es etwas anders rechnet. Lies diese Stelle zuerst.'}
];
const ASSESSMENT_STATES={offen:'Noch offen',passt:'Geprüft, passt',einspruch:'Einspruch eingelegt'};
// Grundsteuer, Gewerbesteuer und Kfz-Steuer haben eigene Bescheide mit eigenen Regeln.
const isAssessment=d=>(d.type==='Steuerbescheid'||/steuerbescheid/i.test(d.name||''))&&!/grund(?:erwerb)?steuer|gewerbesteuer|kfz|kraftfahrzeug/i.test(d.name||'');
function assessmentFingerprint(d){const text=JSON.stringify([d.id,d.type,d.name,d.date,d.fields,d.extractedText]);let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);return (hash>>>0).toString(16)+':'+text.length}
const assessmentReview=d=>{const r=data.assessmentReviews?.[d.id];return r?.fingerprint===assessmentFingerprint(d)?r:null};

// Bundesweite Feiertage. Feiertage einzelner Länder fehlen, die Frist steht dann höchstens einen Tag zu früh da, nie zu spät.
function publicHoliday(day){
 const y=Number(day.slice(0,4)),a=y%19,b=Math.floor(y/100),c=y%100,d=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30,e=(32+2*(b%4)+2*Math.floor(c/4)-d-c%4)%7,f=d+e-7*Math.floor((a+11*d+22*e)/451)+114,easter=`${y}-${String(Math.floor(f/31)).padStart(2,'0')}-${String(f%31+1).padStart(2,'0')}`;
 return ['01-01','05-01','10-03','12-25','12-26'].includes(day.slice(5))||[-2,1,39,50].some(n=>addDays(easter,n)===day);
}
const addDays=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
const nextWorkday=day=>{while([0,6].includes(new Date(day+'T00:00:00Z').getUTCDay())||publicHoliday(day))day=addDays(day,1);return day};
// Ein Bescheid gilt am vierten Tag als angekommen, bis Ende 2024 am dritten. Danach läuft ein Monat. Beides endet nie an einem Wochenende oder Feiertag.
function objectionDeadline(sent,arrivedLater=''){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(sent||''))return null;
 const assumed=nextWorkday(addDays(sent,sent>='2025-01-01'?4:3)),arrived=arrivedLater>assumed?arrivedLater:assumed,[y,m,d]=arrived.split('-').map(Number),last=new Date(Date.UTC(y,m+1,0)).getUTCDate();
 return {arrived,end:nextWorkday(new Date(Date.UTC(y,m,Math.min(d,last))).toISOString().slice(0,10))};
}
const daysLeft=day=>Math.round((Date.parse(day)-Date.parse(today()))/86400000);
const longDate=day=>new Date(day+'T12:00:00').toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'});

// Liest Werte aus dem erkannten Text. Sie sind nur ein Vorschlag und stehen so gekennzeichnet im Formular.
function readAssessment(text){
 const rows=String(text||'').split('\n').map(l=>l.trim()).filter(Boolean),number=/(?<![\d.,])(-?\s?\d{1,3}(?:\.\d{3})+|-?\s?\d+)(?:,(\d{2}))?(?![\d.,]*\d)/g,values={};
 const amounts=line=>[...line.replace(/§+\s*\d+\w*|\b\d{1,2}\.\d{1,2}\.\d{4}\b|\d+(?:,\d+)?\s*%/g,' ').matchAll(number)].filter(m=>!/^(19|20)\d\d$/.test(m[0].trim())).map(m=>Number(m[1].replace(/[.\s]/g,'')+(m[2]?'.'+m[2]:'')));
 for(const f of ASSESSMENT_FIELDS){
  if(!f.find)continue;
  for(const [i,line] of rows.entries()){
   const hit=line.match(f.find);if(!hit)continue;
   const found=amounts(line.slice(hit.index+hit[0].length)),list=found.length?found:/[a-zäöü]{4}/i.test(rows[i+1]||'')?[]:amounts(rows[i+1]||'');
   if(list.length){values[f.key]=f.first?list[0]:list.at(-1);break}
  }
 }
 const year=text.match(/bescheid\s+(?:für\s+)?(?:das\s+jahr\s+)?(20\d\d)|(?:für|veranlagungszeitraum|steuerjahr:?)\s+(20\d\d)\s+(?:über|zur)?\s*einkommensteuer/i),date=text.match(/(?:datum|bescheid\s+vom|\bvom)\D{0,12}(\d{1,2})\.(\d{1,2})\.(20\d\d)/i);
 return {values,year:year?.[1]||year?.[2]||'',date:date?`${date[3]}-${date[2].padStart(2,'0')}-${date[1].padStart(2,'0')}`:'',filing:/splitting(?:tarif|tabelle|verfahren)/i.test(text)?'joint':/grund(?:tarif|tabelle)/i.test(text)?'single':''};
}
// Was die App selbst erwartet: der Anteil des Vermieters am Ergebnis der Anlage V. Bei gemeinsamer Erklärung zählt auch der Teil des Partners.
function expectedRental(owner,filing,y){
 if(ownerProfile(owner).startsWith('Gewerb')||ownerProfile(owner).startsWith('GmbH'))return null;
 let sum=0,known=false;
 for(const house of ownerHouses(owner)){const form=taxForm(house,y);if(!form.entries)continue;known=true;sum+=filing==='joint'&&house.spouses?form.result:form.owners.length?form.owners.find(o=>o.id===owner)?.amount||0:form.result}
 return known?sum:null;
}
const computedTariff=(taxable,filing,y)=>filled(taxable)&&globalThis.ImmoTaxTariffs[y]?incomeTax(Number(taxable),filing==='joint',y):null;
function compareAssessment({year:y,filing,values}){
 const rows=ASSESSMENT_FIELDS.flatMap(f=>{
  const assessed=amountIn(values[f.key]?.assessed),expected=f.computed?computedTariff(values.taxable?.assessed,filing,y):amountIn(values[f.key]?.expected);
  if(assessed===null&&(expected===null||f.computed))return [];
  const difference=assessed===null||expected===null?null:Math.round((assessed-expected)*100)/100;
  // Bescheide rechnen mit vollen Euro. Ein Unterschied unter einem Euro ist nur gerundet.
  return [{field:f.key,label:f.label,expected,assessed,difference,status:difference===null?'Wert fehlt':Math.abs(difference)<1.01?'Gleich':'Abweichung'}];
 });
 const rental=rows.find(r=>r.field==='rental'&&r.status==='Abweichung'),taxable=amountIn(values.taxable?.assessed);
 const effect=rental&&taxable!==null&&globalThis.ImmoTaxTariffs[y]?incomeTax(taxable,filing==='joint',y)-incomeTax(Math.max(0,taxable-rental.difference),filing==='joint',y):null;
 return {year:y,rows,effect,differences:rows.filter(r=>r.status==='Abweichung').length,incomplete:rows.filter(r=>r.status==='Wert fehlt').length};
}
const amountIn=v=>filled(v)&&Number.isFinite(Number(v))?Number(v):null;

const assessmentYear=d=>documentAnalysisYear(d)||readAssessment(aiDocText(d)).year;
const assessmentDate=d=>assessmentReview(d)?.date||docDate(d)||readAssessment(aiDocText(d)).date;
const assessmentDeadline=d=>objectionDeadline(assessmentDate(d),assessmentReview(d)?.arrived);
const assessmentSettled=d=>['passt','einspruch'].includes(assessmentReview(d)?.status);
function assessmentState(d){
 const r=assessmentReview(d);if(!r)return 'Noch nicht geprüft';if(r.status&&r.status!=='offen')return ASSESSMENT_STATES[r.status];
 const {differences,incomplete}=r.result;return differences?countOf(differences,'Abweichung','Abweichungen'):incomplete?'Geprüft, Werte fehlen noch':'Keine Abweichung gefunden';
}
function deadlineText(d){
 const limit=assessmentDeadline(d);if(!limit)return 'Datum fehlt';const left=daysLeft(limit.end);
 return left<0?`abgelaufen am ${showDate(limit.end)}`:`${showDate(limit.end)}${assessmentSettled(d)?'':left===0?', heute':left===1?', morgen':`, noch ${left} Tage`}`;
}
function assessmentsUI(){
 const rows=data.docs.filter(d=>!d.generated&&isAssessment(d));
 pageActions(btn('importDoc','+ Bescheid',true));
 C.innerHTML=`<div class="card">${listMarkup('assessments','Bescheide durchsuchen')}</div>`;
 mountList('assessments',{rows,noun:'Bescheide',empty:'Noch kein Steuerbescheid. Füge ihn als PDF oder Foto hinzu und wähle als Dokumenttyp „Steuerbescheid“. Die App vergleicht ihn dann mit deinen Zahlen und nennt die Einspruchsfrist.',columns:[{key:'year',label:'Steuerjahr',value:d=>assessmentYear(d)||'Offen'},{key:'name',label:'Bescheid',value:d=>d.name},{key:'state',label:'Stand',value:assessmentState},{key:'end',label:'Einspruch bis',value:d=>assessmentDeadline(d)?.end||'',html:d=>esc(deadlineText(d))}],
  actions:d=>btn('assessmentReview:'+d.id,'Prüfen')+btn('view:'+d.id,'Öffnen'),sort:'year',dir:-1});
}
function assessmentHints(add){
 for(const d of data.docs.filter(d=>!d.generated&&isAssessment(d)&&!assessmentSettled(d))){
  const limit=assessmentDeadline(d),y=assessmentYear(d),title=`Steuerbescheid${y?' '+y:''}`;
  if(!limit)add('todo','bescheid:'+d.id,title+' prüfen','Trag das Datum des Bescheids ein, dann rechnet die App die Einspruchsfrist aus.','assessmentReview:'+d.id,'Prüfen');
  else if(limit.end>=today())add('watch','bescheid:'+d.id,`${title}: Einspruch bis ${showDate(limit.end)}`,daysLeft(limit.end)?`Es ${daysLeft(limit.end)===1?'bleibt noch 1 Tag':`bleiben noch ${daysLeft(limit.end)} Tage`}. Danach lässt sich ein Fehler meist nicht mehr korrigieren.`:'Heute ist der letzte Tag.','assessmentReview:'+d.id,'Prüfen',{found:`Bescheid vom ${showDate(assessmentDate(d))}`});
 }
}

let assessmentForm=null;
function assessmentReviewUI(key){
 const d=data.docs.find(x=>x.id===key&&isAssessment(x));if(!d)return notice('Der Steuerbescheid ist nicht mehr da.');
 const old=assessmentReview(d),read=readAssessment(aiDocText(d)),owner=old?.owner&&owners().some(o=>o.id===old.owner)?old.owner:currentOwner(),values={};
 for(const f of ASSESSMENT_FIELDS){const r=old?.parameters?.rows?.find(x=>x.field===f.key);values[f.key]={expected:r?.expected??'',assessed:r?.assessed??read.values[f.key]??'',read:!r&&filled(read.values[f.key])}}
 assessmentForm={key,year:old?.year||read.year||documentAnalysisYear(d)||String(Number(today().slice(0,4))-1),owner,filing:old?.filing||read.filing||ownerTax(owner).filing||'single',date:old?.date||docDate(d)||read.date,arrived:old?.arrived||'',values,ownRental:!filled(values.rental.expected),result:null};
 if(old)assessmentForm.result=compareAssessment(assessmentForm);
 drawAssessment();
}
function readAssessmentForm(){
 const s=assessmentForm;
 for(const key of ['year','owner','filing','date','arrived']){const field=$('#as_'+key);if(field?.value!==undefined&&(field.value||key==='arrived'||key==='date'))s[key]=field.value}
 for(const f of ASSESSMENT_FIELDS)for(const side of ['expected','assessed']){const field=$(`#as_${side}_${f.key}`);if(!field||field.disabled||field.value===undefined)continue;if(String(s.values[f.key][side])!==field.value){if(f.key==='rental'&&side==='expected')s.ownRental=false;s.values[f.key][side]=field.value}}
}
function deadlineMarkup(s){
 const limit=objectionDeadline(s.date,s.arrived);if(!limit)return '<p class="note">Trag das Datum des Bescheids ein. Dann steht hier, bis wann du Einspruch einlegen kannst.</p>';
 const left=daysLeft(limit.end),late=left<0;
 return `<div class="note ${left<=7?'caution':''}"><b>${late?'Die Einspruchsfrist ist abgelaufen':'Einspruch möglich bis '+longDate(limit.end)}</b>${late?`, am ${longDate(limit.end)}.`:left===0?'. Das ist heute.':`. ${left===1?'Das ist morgen.':`Das sind noch ${left} Tage.`}`}<br>Der Bescheid gilt am ${showDate(limit.arrived)} als angekommen, danach läuft ein Monat. Feiertage einzelner Bundesländer sind nicht eingerechnet. <a href="https://www.gesetze-im-internet.de/ao_1977/__122.html" target="_blank" rel="noopener noreferrer">§ 122</a> und <a href="https://www.gesetze-im-internet.de/ao_1977/__355.html" target="_blank" rel="noopener noreferrer">§ 355 Abgabenordnung</a></div>`;
}
function assessmentResult(s,text){
 const r=s.result;if(!r)return '';
 const off=r.rows.filter(x=>x.status==='Abweichung'),direction=x=>x.difference>0?'höher':'niedriger';
 const explain=x=>{const f=ASSESSMENT_FIELDS.find(f=>f.key===x.field);
  if(x.field==='tariff')return 'Die App rechnet die Steuer aus dem zu versteuernden Einkommen nach. Ein Unterschied kommt oft von Elterngeld, Kurzarbeitergeld, Abfindungen oder einer falschen Auswahl „Allein“ oder „Zusammen“.';
  return `${x.difference>0?f.more||'':f.less||''}${x.field==='rental'&&r.effect?` Das macht bei der Steuer etwa ${aboutEuro(Math.abs(r.effect)).replace('etwa ','')} aus.`:''}`};
 // Meldungen, die zu den eigenen Daten passen. Ob sie für diesen Bescheid gelten, entscheidet kein Programm.
 const news=off.some(x=>x.field==='rental')?(legalState?.items||[]).filter(x=>legalRelevant(x)&&newsMatch(x)).slice(0,3):[];
 const flags=ASSESSMENT_FLAGS.filter(f=>f.find.test(text)),missing=r.rows.filter(x=>x.status==='Wert fehlt');
 return `<h3>${off.length?countOf(off.length,'Abweichung','Abweichungen')+' gefunden':'Keine Abweichung gefunden'}</h3>
 ${off.map(x=>`<div class="tip"><div><strong>${esc(x.label)}</strong><small>Bescheid ${euro(x.assessed)}, erwartet ${euro(x.expected)}. ${esc(explain(x))}</small></div><b class="tip-sum">${euro(Math.abs(x.difference))}<small>${direction(x)}</small></b><span></span></div>`).join('')}
 ${r.rows.some(x=>x.status==='Gleich')?`<p>Stimmt überein: ${esc(r.rows.filter(x=>x.status==='Gleich').map(x=>x.label).join(', '))}.</p>`:''}${missing.length?`<p class="muted">Nicht verglichen, weil ein Wert fehlt: ${esc(missing.map(x=>x.label).join(', '))}.</p>`:''}
 ${filled(s.values.tariff.assessed)&&!globalThis.ImmoTaxTariffs[s.year]?`<p class="muted">Für ${esc(s.year)} hat die App keinen Steuertarif. Die Steuer rechnet sie deshalb nicht nach.</p>`:''}
 ${flags.length?`<h3>Das steht außerdem im Bescheid</h3>${flags.map(f=>`<p><b>${esc(f.label)}:</b> ${esc(f.text)}</p>`).join('')}`:''}
 ${news.length?`<h3>Meldungen, die dazu passen könnten</h3>${news.map(x=>`<div class="tip"><div><strong>${esc(legalTitle(x))}</strong><small>Prüfe selbst, ob sie für dein Steuerjahr und deinen Fall gilt.</small></div><span></span>${plainButton('newsCheck:'+x.id,'Prüfen')}</div>`).join('')}`:''}
 <div class="actions">${plainButton('assessmentDone:passt','Passt, erledigt')}${plainButton('assessmentObjection','Einspruch vorbereiten',off.length?'primary':'')}${plainButton('assessmentDone:einspruch','Einspruch ist eingelegt')}</div>
 <p class="muted">Eine Abweichung ist noch kein Fehler des Finanzamts. Lies zuerst die Erläuterungen am Ende des Bescheids. Bei größeren Beträgen frag deine Steuerberatung.</p>`;
}
function drawAssessment(){
 const s=assessmentForm,d=data.docs.find(x=>x.id===s.key),m=$('#modal'),list=owners(),now=Number(today().slice(0,4)),years=[...new Set([s.year,...Array.from({length:7},(_,i)=>String(now-i))])].sort().reverse();
 if(s.ownRental){const own=expectedRental(s.owner,s.filing,s.year);s.values.rental.expected=own??'';s.values.rental.own=own!==null}else s.values.rental.own=false;
 const cell=(f,side)=>{const v=s.values[f.key][side];if(f.computed&&side==='expected'){const n=computedTariff(s.values.taxable.assessed,s.filing,s.year);return `<span class="num">${n===null?'rechnet die App':euro(n)}</span><small>selbst gerechnet</small>`}
  return `<input id="as_${side}_${f.key}" aria-label="${esc(f.label)}, ${side==='expected'?'erwartet':'im Bescheid'}" type="number" step="0.01" value="${esc(v)}">${side==='assessed'&&s.values[f.key].read?'<small>gelesen, bitte prüfen</small>':side==='expected'&&s.values[f.key].own?'<small>aus der Anlage V</small>':''}`};
 m.classList.add('wide-dialog');
 $('#modalcontent').innerHTML=`<h2>Bescheid prüfen: ${esc(d.name)}</h2><div class="fields">
 <div><label for="as_year">Steuerjahr</label><select id="as_year">${opts(years,s.year)}</select></div><div><label for="as_date">Datum des Bescheids</label><input id="as_date" type="date" value="${esc(s.date)}"></div>
 ${list.length>1?`<div><label for="as_owner">Bescheid für</label><select id="as_owner">${opts(list.map(o=>({value:o.id,label:o.name})),s.owner)}</select></div>`:''}<div><label for="as_filing">Steuererklärung</label><select id="as_filing">${opts(FILING,s.filing)}</select></div>
 <div><label for="as_arrived">Kam erst später an (optional)</label><input id="as_arrived" type="date" value="${esc(s.arrived)}"></div></div>
 <div id="assessmentLimit">${deadlineMarkup(s)}</div>
 <p>Vergleiche die Zahlen mit deinem Bescheid. Unter „Erwartet“ steht, was du erklärt hast. Den Wert für die Vermietung schlägt die App aus deinen Buchungen vor, überschreibe ihn, wenn du etwas anderes erklärt hast. Was du nicht weißt, bleibt leer.</p>
 <div class="tablewrap"><table class="assessment"><thead><tr><th>Wert</th><th>Erwartet in €</th><th>Im Bescheid in €</th></tr></thead><tbody>${ASSESSMENT_FIELDS.filter(f=>!f.old||filled(s.values[f.key].expected)||filled(s.values[f.key].assessed)).map(f=>`<tr><td>${esc(f.label)}</td><td>${cell(f,'expected')}</td><td>${cell(f,'assessed')}</td></tr>`).join('')}</tbody></table></div>
 <details><summary>Erkannter Text des Bescheids</summary><pre class="doc-text">${esc(aiDocText(d)||'Kein Text erkannt. Öffne das Original und trag die Werte ein.')}</pre></details>
 <div class="actions">${plainButton('assessmentClose','Schließen')}${plainButton('assessmentCheck','Werte stimmen, jetzt prüfen','primary')}</div><div id="assessmentResult" class="setup" aria-live="polite">${assessmentResult(s,aiDocText(d))}</div>`;
 $('#modalform').onsubmit=e=>{e.preventDefault();assessmentAction('assessmentCheck')};
 for(const key of ['year','date','owner','filing','arrived']){const field=$('#as_'+key);if(field)field.onchange=()=>{readAssessmentForm();s.result=null;drawAssessment()}}
 if(!m.open)m.showModal();
}
function storeAssessment(status){
 const s=assessmentForm,d=data.docs.find(x=>x.id===s.key),rows=ASSESSMENT_FIELDS.map(f=>({field:f.key,expected:amountIn(s.values[f.key].expected),assessed:amountIn(s.values[f.key].assessed)})).filter(r=>r.expected!==null||r.assessed!==null);
 data.assessmentReviews||={};const before=assessmentReview(d);
 data.assessmentReviews[s.key]={year:s.year,fingerprint:assessmentFingerprint(d),date:s.date,arrived:s.arrived,owner:s.owner,filing:s.filing,status:status||before?.status||'offen',parameters:{year:s.year,rows:s.ownRental?rows.map(r=>r.field==='rental'?{...r,expected:null}:r):rows},result:{differences:s.result.differences,incomplete:s.result.incomplete}};
 return save('Steuerbescheid geprüft');
}
function objectionLetter(s){
 const row=owners().find(o=>o.id===s.owner)?.row||{},all=s.result.rows.filter(r=>r.status==='Abweichung'),off=all.length>1?all.filter(r=>r.field!=='tariff'):all,joint=s.filing==='joint',we=joint?'wir':'ich',number=row['Steuernummer (optional)'];
 return {type:'Einspruch',object:'',unit:'',sender:lines(row['Name / Firma'],row['Straße und Hausnummer'],[row.PLZ,row.Ort].filter(Boolean).join(' '),row.Telefon,row['E-Mail']),recipient:'',date:today(),subject:`Einspruch gegen den Einkommensteuerbescheid ${s.year}${s.date?` vom ${showDate(s.date)}`:''}`,
  text:`${number?`Steuernummer: ${number}\n\n`:''}Sehr geehrte Damen und Herren,\n\ngegen den oben genannten Bescheid ${joint?'legen wir':'lege ich'} Einspruch ein.\n\n${off.length?`Begründung:\nDer Bescheid weicht in ${off.length===1?'diesem Punkt':'diesen Punkten'} von ${joint?'unseren':'meinen'} Unterlagen ab:`:'Die Begründung reiche'+(joint?'n wir':' ich')+' nach.'}`,
  tables:off.length?[{head:['Wert','Nach '+(joint?'unseren':'meinen')+' Unterlagen','Im Bescheid'],rows:off.map(r=>[r.label,euro(r.expected),euro(r.assessed)])}]:[],
  closing:`${off.length?`[Hier kurz erklären, warum, und Belege nennen.]\n\nBitte prüfen Sie den Bescheid und ändern Sie ihn. `:''}Bitte bestätigen Sie ${joint?'uns':'mir'} den Eingang dieses Schreibens.\n\nMit freundlichen Grüßen\n\n\n${row['Name / Firma']||''}`};
}
function assessmentAction(key,value){
 const known=key==='assessmentCheck'||key==='assessmentDone'||key==='assessmentObjection'||key==='assessmentClose';if(!known)return false;
 const m=$('#modal');if(key==='assessmentClose'){m.close();return true}
 readAssessmentForm();const s=assessmentForm;
 if(key==='assessmentCheck'){
  if(!ASSESSMENT_FIELDS.some(f=>filled(s.values[f.key].assessed))){notice('Trag mindestens einen Wert aus dem Bescheid ein.');return true}
  for(const f of ASSESSMENT_FIELDS)s.values[f.key].read=false;
  s.result=compareAssessment(s);storeAssessment();drawAssessment();render();$('#assessmentResult').scrollIntoView?.({block:'start'});return true;
 }
 s.result||=compareAssessment(s);
 if(key==='assessmentDone'){storeAssessment(value);m.close();render();notice(value==='passt'?'Als erledigt gespeichert.':'Gespeichert. Hebe den Nachweis auf, dass der Einspruch angekommen ist.');return true}
 storeAssessment();const letter=objectionLetter(s);m.close();openLetter(letter);return true;
}

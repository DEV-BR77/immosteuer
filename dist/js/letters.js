'use strict';
// Schreiben an Mieter: Die App füllt den Brief aus Vertrag, Mieter, Vermieter und Zahlungen aus.
// Lesen, bei Bedarf ändern, drucken. Verschickt wird nichts.

// Ein Brief: {docId?, type, object, unit, sender, recipient, date, subject, text, tables:[{head,rows,sum}], closing}
let letterDraft=null;
const LETTER_CHOICES=[
 ['reminder','Zahlungserinnerung','Fehlende Mieten stehen schon drin.'],
 ['raise','Mieterhöhung','Mit Prüfung von Wartezeit und Obergrenze.'],
 ['rates','Ratenzahlung','Aus einem offenen Betrag wird ein fertiger Zahlungsplan.'],
 ['free','Eigenes Schreiben','Anschrift und Anrede sind ausgefüllt, den Text schreibst du.']
];
const lines=(...parts)=>parts.flat().map(p=>String(p??'').trim()).filter(Boolean).join('\n');
function letterSender(house){
 const row=masterRows('Vermieter').find(r=>r['Vermieter-ID']===houseOwner(data.objects.find(o=>o.id===house)||{}))||{};
 return {name:row['Name / Firma']||'',text:lines(row['Name / Firma'],row['Straße und Hausnummer'],[row.PLZ,row.Ort].filter(Boolean).join(' '),row.Telefon,row['E-Mail'])};
}
function letterRecipient(contract){
 const flat=rentFlat(contract),house=masterRows('Häuser').find(r=>r['Haus-ID']===flat['Haus-ID'])||{},own=contractTenants(contract).map(t=>t.Korrespondenzadresse).find(filled);
 return lines(rentNames(contract),own?own.split(/\s*[,;]\s*/):[house['Straße und Hausnummer']||name(flat['Haus-ID']),[house.PLZ,house.Ort].filter(Boolean).join(' ')]);
}
// Rahmen für jedes Schreiben an einen Mieter.
function makeLetter(contract,type,subject,text,{tables=[],closing='',sign=''}={}){
 const flat=rentFlat(contract),sender=letterSender(flat['Haus-ID']);
 return {type,object:flat['Haus-ID'],unit:flat.Bezeichnung,sender:sender.text,recipient:letterRecipient(contract),date:today(),subject,text:`Guten Tag ${rentNames(contract).join(' und ')},\n\n${text}`,tables,closing:lines(closing)+(closing?'\n\n':'')+'Mit freundlichen Grüßen\n\n\n'+sender.name+(sign?`\n\n\n${sign}: ______________________________\nDatum, Unterschrift`:'')};
}
const homeText=contract=>{const flat=rentFlat(contract);return `${name(flat['Haus-ID'])}, ${flat.Bezeichnung}`};

function reminderLetter(contract,months,deadline){
 const open=months.reduce((sum,m)=>sum+m.openCents,0),known=months.every(m=>m.month);
 return makeLetter(contract,'Zahlungserinnerung',`Zahlungserinnerung für die Wohnung ${homeText(contract)}`,
  `für Ihre Wohnung ist nach meinen Unterlagen noch Miete offen, insgesamt ${euro(open/100)}.`,
  {tables:known?[{head:['Monat','Miete','Bezahlt','Offen'],rows:months.map(m=>[monthName(m.month),euro(m.expectedCents/100),euro(m.confirmedCents/100),euro(m.openCents/100)]),sum:['Summe','','',euro(open/100)]}]:[],
   closing:`Bitte überweisen Sie den offenen Betrag bis zum ${showDate(deadline)} auf das bekannte Mietkonto.\n\nHaben Sie inzwischen bezahlt, betrachten Sie dieses Schreiben bitte als erledigt. Stimmt etwas nicht, melden Sie sich gern bei mir.`});
}
// Gleich hohe Raten, übrige Cent kommen in die ersten. Der 31. wird in kurzen Monaten zum letzten Tag.
function ratePlan(cents,count,first){
 const [y,m,d]=first.split('-').map(Number),base=Math.floor(cents/count);
 return Array.from({length:count},(_,i)=>{const last=new Date(y,m+i,0).getDate();return {date:new Date(y,m-1+i,Math.min(d,last),12).toLocaleDateString('sv'),cents:base+(i<cents-base*count?1:0)}});
}
function ratesLetter(contract,cents,count,first){
 const plan=ratePlan(cents,count,first);
 return makeLetter(contract,'Ratenzahlung',`Vorschlag zur Ratenzahlung für die Wohnung ${homeText(contract)}`,
  `für Ihre Wohnung sind noch ${euro(cents/100)} offen. Ich schlage vor, dass Sie den Betrag in ${count} Raten bezahlen:`,
  {tables:[{head:['Rate','Fällig am','Betrag'],rows:plan.map((r,i)=>[String(i+1),showDate(r.date),euro(r.cents/100)]),sum:['Summe','',euro(cents/100)]}],
   closing:'Die laufende Miete zahlen Sie bitte weiter wie vereinbart.\n\nSind Sie einverstanden, schicken Sie mir dieses Schreiben bitte unterschrieben zurück.',sign:'Einverstanden'});
}

// Mieterhöhung bis zur ortsüblichen Vergleichsmiete, §§ 558 bis 558b BGB. Gerechnet ab dem Tag, an dem der Brief ankommt.
const RAISE_REASONS=[{value:'mirror',label:'Mietspiegel',hint:'Name, Jahr und Spanne je m², zum Beispiel „Mietspiegel 2026, 8,10 bis 9,40 € je m²“'},{value:'homes',label:'Drei vergleichbare Wohnungen',hint:'Je Wohnung Anschrift, Lage im Haus, Größe und Kaltmiete'},{value:'report',label:'Gutachten oder Mietdatenbank',hint:'Woher die Auskunft stammt und was sie für diese Wohnung nennt. Bitte beilegen'}];
const shiftDate=(date,months)=>{const [y,m,d]=date.split('-').map(Number),last=new Date(y,m+months,0).getDate();return new Date(y,m-1+months,Math.min(d,last),12).toLocaleDateString('sv')};
// known: frühere Miete und letzte Erhöhung laut Vermieter. Die App kennt nur Änderungen, die in ihr eingetragen wurden.
const raiseRecorded=(contract,until='9999')=>rentTerms(contract).slice(1).some(t=>t.from<=until);
function raiseLimits(contract,percent,on=today(),known={}){
 const terms=rentTerms(contract),colds=terms.filter((t,i)=>!i||t.cold!==terms[i-1].cold),last=known.last||colds.at(-1).from;
 // Zustimmung frühestens ein Jahr nach der letzten Änderung verlangen, neue Miete frühestens nach 15 Monaten und ab dem dritten Monat nach Zugang.
 const askFrom=shiftDate(last,12),wait=shiftDate(last,15),third=shiftDate(on.slice(0,7)+'-01',3),month=wait.slice(8)==='01'?wait:shiftDate(wait.slice(0,7)+'-01',1);
 const from=month>third?month:third,before=shiftDate(from,-36),base=known.base||(terms.filter(t=>t.from<=before).at(-1)||terms[0]).cold;
 return {last,before:before>contract.Mietbeginn?before:contract.Mietbeginn,askFrom,from,base,now:colds.at(-1).cold,max:Math.floor(toCents(base)*(100+percent)/100)/100};
}
function raiseLetter(contract,{rent,usual,reason,detail,from}){
 const now=Number(contract['Kaltmiete EUR']),costs=amountOf(contract['Nebenkosten EUR'])||0,title=RAISE_REASONS.find(r=>r.value===reason).label;
 const until=new Date(from+'T12:00:00');until.setDate(0);
 return makeLetter(contract,'Mieterhöhung',`Bitte um Zustimmung zur Mieterhöhung für die Wohnung ${homeText(contract)}`,
  `die Kaltmiete für Ihre Wohnung beträgt zurzeit ${euro(now)} im Monat. Sie liegt unter der ortsüblichen Vergleichsmiete von ${euro(usual)}. Ich bitte Sie deshalb nach § 558 BGB, einer Erhöhung zuzustimmen:`,
  {tables:[{head:['Im Monat','Bisher',`Ab ${showDate(from)}`],rows:[['Kaltmiete',euro(now),euro(rent)],...(costs?[['Nebenkosten',euro(costs),euro(costs)]]:[])],sum:['Gesamt',euro(now+costs),euro(rent+costs)]}],
   closing:`Begründung (${title}):\n${detail}\n\nBitte schicken Sie mir Ihre Zustimmung bis zum ${until.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})}. Stimmen Sie zu, zahlen Sie die neue Miete ab dem ${showDate(from)}.`,sign:'Ich stimme zu'});
}

const letterContracts=()=>masterRows('Mietverträge').filter(c=>rentNames(c).length&&masterRows('Wohnungen').some(u=>u['Wohnungs-ID']===c['Wohnungs-ID'])).sort((a,b)=>contractEnded(a)-contractEnded(b)||rentWho(a).localeCompare(rentWho(b),'de'));
const tenantSelect=(contracts,chosen)=>`<div class="wide"><label for="letterTenant">Mieter</label><select id="letterTenant" name="tenant">${opts(contracts.map(c=>({value:c['Vertrag-ID'],label:rentWho(c)})),chosen||'')}</select></div>`;
const letterError=text=>{notice(text);return false};
// Dialog mit den wenigen Angaben, die die App nicht kennen kann. fields(contract) zeigt, was für diesen Mieter gilt.
function letterDialog(title,contracts,chosen,fields,create){
 const list=contracts||letterContracts();if(!list.length)return notice('Dafür braucht die App einen Mieter mit Mietvertrag.');
 modal(title,`<div class="fields">${tenantSelect(list,chosen)}</div><div class="fields" id="letterFields"></div>`,f=>{const letter=create(rentContract(f.get('tenant')),f);if(!letter)return false;setTimeout(()=>openLetter(letter));return true});
 const select=$('#letterTenant'),draw=()=>{$('#letterFields').innerHTML=fields(rentContract(select.value))};select.onchange=draw;
 if(list.some(c=>c['Vertrag-ID']===chosen))select.value=chosen;else select.value=list[0]['Vertrag-ID'];draw();
 $('#modalform button[type=submit]').textContent='Schreiben erstellen';
}
const lateFor=(contract,late=lateRents(rentSafe()))=>late.filter(m=>m.tenancyId===contract['Vertrag-ID']).sort((a,b)=>a.month.localeCompare(b.month));
const moneyInput=(key,label,value='',hint='')=>`<div><label>${label}${hint?`<small>${esc(hint)}</small>`:''}</label><input name="${key}" type="number" min="0.01" step="0.01" value="${esc(value)}" required></div>`;
const dateInput=(key,label,value)=>`<div><label>${label}</label><input name="${key}" type="date" value="${esc(value)}" required></div>`;
const LETTER_DIALOGS={
 reminder(chosen){
  const late=lateRents(rentSafe()),has=c=>late.some(m=>m.tenancyId===c['Vertrag-ID']);
  letterDialog('Zahlungserinnerung',letterContracts().sort((a,b)=>has(b)-has(a)),chosen,c=>{const months=lateFor(c,late);return (months.length?`<div class="wide">${calcRows([...months.map(m=>[monthName(m.month),'',euro(m.openCents/100)]),['Offen','',euro(months.reduce((n,m)=>n+m.openCents,0)/100)]])}</div>`:`<p class="muted wide">Bei diesem Mieter erkennt die App keine fehlende Miete. Trag den offenen Betrag selbst ein.</p>${moneyInput('open','Offener Betrag in €')}`)+dateInput('deadline','Bezahlen bis',dayPlus(10))},
   (c,f)=>{const months=lateFor(c,late);return f.get('deadline')<=today()?letterError('Das Datum liegt nicht in der Zukunft.'):reminderLetter(c,months.length?months:[{openCents:toCents(f.get('open'))}],f.get('deadline'))});
 },
 rates(chosen){
  const late=lateRents(rentSafe());
  letterDialog('Ratenzahlung',letterContracts().sort((a,b)=>lateFor(b,late).length-lateFor(a,late).length),chosen,c=>{const open=lateFor(c,late).reduce((n,m)=>n+m.openCents,0);return moneyInput('open','Offener Betrag in €',open?open/100:'')+`<div><label>Anzahl der Raten</label><select name="count">${opts([2,3,4,5,6,8,10,12],3)}</select></div>`+dateInput('first','Erste Rate am',nextMonth(today().slice(0,7))+'-01')},
   (c,f)=>f.get('first')<today()?letterError('Die erste Rate liegt in der Vergangenheit.'):ratesLetter(c,toCents(f.get('open')),Number(f.get('count')),f.get('first')));
 },
 raise(chosen){
  const running=letterContracts().filter(c=>!contractEnded(c)&&amountOf(c['Kaltmiete EUR']));
  if(!running.length)return notice('Dafür braucht die App einen laufenden Mietvertrag mit Kaltmiete.');
  letterDialog('Mieterhöhung',running,chosen,c=>{
   const arrives=dayPlus(3),w=raiseLimits(c,15,arrives),wide=raiseLimits(c,20,arrives),known=raiseRecorded(c,w.before),since=known?'mehr als vor drei Jahren':`mehr als ${euro(w.base)} am ${showDate(w.before)}`;
   if(w.askFrom>arrives)return `<p class="wide note caution">Das geht erst ab dem ${showDate(w.askFrom)}. Nach dem Einzug oder der letzten Erhöhung am ${showDate(w.last)} muss mindestens ein Jahr vergehen.</p>`;
   return `<div class="wide">${calcRows([['Kaltmiete jetzt','',euro(w.now)],['Höchstens in angespannten Wohnungsmärkten','15 % '+since,euro(w.max)],['Höchstens sonst','20 % '+since,euro(wide.max)],['Gilt frühestens ab','',showDate(w.from)]])}</div>
   ${dateInput('arrives','Der Brief ist beim Mieter am',arrives)}
   ${known?'':moneyInput('base',`Kaltmiete am ${showDate(w.before)} in €`,'','Daraus ergibt sich die Obergrenze. Hat sich nichts geändert, trag die jetzige Miete ein')}${raiseRecorded(c)?'':`<div><label>Letzte Mieterhöhung am<small>Leer lassen, wenn es seit dem Einzug keine gab</small></label><input name="last" type="date" max="${today()}"></div>`}
   <div><label>Ist der Wohnungsmarkt angespannt?<small>Steht in einer Verordnung deines Bundeslands, die Gemeinde weiß es</small></label><select name="percent">${opts([{value:15,label:'Ja oder weiß ich nicht: 15 %'},{value:20,label:'Nein: 20 %'}])}</select></div>
   ${moneyInput('usual','Ortsübliche Kaltmiete in €','','Für diese Wohnung im Monat, zum Beispiel aus dem Mietspiegel')}${moneyInput('rent','Neue Kaltmiete in €')}
   <div><label>Womit begründest du sie?</label><select name="reason">${opts(RAISE_REASONS)}</select></div>
   <div class="wide"><label>Angaben zur Begründung<small>${RAISE_REASONS.map(r=>`${r.label}: ${r.hint}`).map(esc).join('<br>')}</small></label><textarea name="detail" rows="3" required></textarea></div>
   <p class="muted wide">Gilt nicht bei Staffel- oder Indexmiete. Gibt es für die Gemeinde einen qualifizierten Mietspiegel, müssen seine Werte im Brief stehen, auch wenn du anders begründest. <a href="https://www.gesetze-im-internet.de/bgb/__558.html" target="_blank" rel="noopener">§ 558 BGB</a></p>`},
   (c,f)=>{
    const arrives=f.get('arrives'),known={base:Number(f.get('base'))||0,last:f.get('last')||''};
    if(!arrives)return letterError('Für diese Wohnung ist es noch zu früh.');
    if(arrives<today())return letterError('Der Brief kann nicht in der Vergangenheit ankommen.');
    if(known.base&&toCents(known.base)!==toCents(c['Kaltmiete EUR'])&&!known.last&&!raiseRecorded(c))return letterError('Die Miete hat sich geändert. Bitte trag ein, wann die letzte Erhöhung war.');
    const limit=raiseLimits(c,Number(f.get('percent')),arrives,known);
    if(limit.askFrom>arrives)return letterError(`Der Brief darf erst ab dem ${showDate(limit.askFrom)} ankommen, ein Jahr nach der letzten Erhöhung.`);
    const rent=Number(f.get('rent')),usual=Number(f.get('usual')),detail=String(f.get('detail')||'').trim();
    if(rent<=limit.now)return letterError('Die neue Miete muss über der jetzigen liegen.');
    if(rent>limit.max)return letterError(`Mehr als ${euro(limit.max)} sind nicht erlaubt.`);
    if(rent>usual)return letterError('Die neue Miete darf nicht über der ortsüblichen Miete liegen.');
    if(!detail)return letterError('Bitte die Begründung angeben. Ohne sie ist die Erhöhung unwirksam.');
    return raiseLetter(c,{rent,usual,reason:f.get('reason'),detail,from:limit.from});
   });
 },
 free(chosen){letterDialog('Eigenes Schreiben',null,chosen,()=>'<div class="wide"><label>Betreff</label><input name="subject" required></div>',(c,f)=>makeLetter(c,'Schreiben',String(f.get('subject')).trim(),''))}
};

const isLetter=d=>d.generated&&!d.legalMeta;
function openLetter(letter){go('Schreiben');if(page!=='Schreiben'||letterDraft)return;letterDraft=letter;render()}
// Entwürfe aus früheren Versionen bestehen nur aus Text.
const letterOf=doc=>({...(doc.letter?structuredClone(doc.letter):{type:doc.type,object:doc.object,sender:'',recipient:'',date:doc.date,subject:'',text:doc.generatedText||'',tables:[],closing:'',plain:true}),docId:doc.id});
const tableText=t=>[t.head,...t.rows,...(t.sum?[t.sum]:[])].map(r=>r.filter(Boolean).join(' · ')).join('\n');
const letterText=l=>[l.sender,l.recipient,showDate(l.date),l.subject,l.text,...l.tables.map(tableText),l.closing].filter(Boolean).join('\n\n');
const numCol=(t,i)=>i&&!t.left?.includes(i)?'num':'';
const letterTable=t=>`<table>${t.title?`<caption>${esc(t.title)}</caption>`:''}<thead><tr>${t.head.map((c,i)=>`<th class="${numCol(t,i)}">${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r=>`<tr>${r.map((c,i)=>`<td class="${numCol(t,i)}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>${t.sum?`<tfoot><tr>${t.sum.map((c,i)=>`<th class="${numCol(t,i)}">${esc(c)}</th>`).join('')}</tr></tfoot>`:''}</table>`;
const LETTER_PRINT='@page{size:A4;margin:20mm 20mm 18mm 25mm}body{font:11pt/1.45 Arial,sans-serif;color:#000;margin:0}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;margin:0 0 5mm}.sender{font-size:9.5pt;text-align:right}.recipient{min-height:32mm}.date{text-align:right}h1{font-size:12pt;margin:8mm 0 6mm}table{width:100%;border-collapse:collapse;margin:0 0 6mm;font-size:9.5pt}caption{text-align:left;font-weight:bold;padding:0 0 2mm}th,td{text-align:left;vertical-align:top;padding:1.5mm 2mm 1.5mm 0;border-bottom:.2mm solid #999}tr{break-inside:avoid}.num{text-align:right}td:not(.num)+td.num,th.num+th:not(.num),td.num+td:not(.num){padding-left:3mm}pre{orphans:3;widows:3}';
const letterPage=l=>`<!doctype html><html lang="de"><meta charset="utf-8"><title>${esc(letterName(l))}</title><style>${LETTER_PRINT}</style><body>${l.plain?`<pre>${esc(l.text)}</pre>`:`<pre class="sender">${esc(l.sender)}</pre><pre class="recipient">${esc(l.recipient)}</pre><pre class="date">${showDate(l.date)}</pre><h1>${esc(l.subject)}</h1><pre>${esc(l.text)}</pre>${l.tables.map(letterTable).join('')}<pre class="closing">${esc(l.closing)}</pre>`}</body></html>`;
const letterName=l=>[l.type,l.recipient.split('\n')[0]||(l.object?name(l.object):''),l.date].filter(Boolean).join(', ');
// Der Druckdialog von Windows kann auch „Als PDF speichern“.
const printLetter=letter=>printPage(letterName(letter),letterPage(letter));
function printPage(name,html){
 const frame=document.createElement('iframe'),title=document.title;frame.className='print-frame';frame.setAttribute('aria-hidden','true');frame.srcdoc=html;
 frame.onload=()=>{document.title=name;frame.contentWindow.onafterprint=()=>{document.title=title;setTimeout(()=>frame.remove())};frame.contentWindow.focus();frame.contentWindow.print()};
 document.querySelectorAll('.print-frame').forEach(old=>old.remove());document.body.append(frame);
}
function readLetter(){
 for(const key of ['sender','recipient','date','subject','text','closing']){const field=$('#letter-'+key);if(field)letterDraft[key]=field.value}
 return letterDraft;
}
async function storeLetter(){
 const letter=readLetter(),{docId,dirty,...content}=letter,key=docId||id(),old=data.docs.find(d=>d.id===key),text=letter.plain?letter.text:letterText(letter);
 const doc={...old,id:key,name:old&&letter.plain?old.name:letterName(letter),type:letter.type,object:letter.object||'',unit:letter.unit||'',date:letter.date,fields:old?.fields||[],generated:true,generatedText:text,extractedText:text,...(letter.plain?{}:{letter:structuredClone(content)})};
 if(old)Object.assign(old,doc);else data.docs.push(doc);letter.docId=key;letter.dirty=false;await save('Schreiben gespeichert');return !vaultError;
}
function letterEditor(){
 const l=letterDraft,area=(key,label,rows)=>`<div><label for="letter-${key}">${label}</label><textarea id="letter-${key}" rows="${rows}">${esc(l[key])}</textarea></div>`,rowsOf=text=>Math.min(18,Math.max(3,String(text).split('\n').reduce((n,line)=>n+1+Math.floor(line.length/95),1)));
 pageActions(btn('letterClose','Zurück')+btn('letterSave','Speichern')+btn('letterPrint','Drucken oder als PDF speichern',true));
 const empty=!l.plain&&(!l.sender||!l.recipient);
 C.innerHTML=`<div class="setup"><p class="lead">Lies das Schreiben durch und ändere, was nicht passt. Die App verschickt nichts.</p>${empty?`<div class="note caution">${l.sender?l.type==='Einspruch'?'Trag die Anschrift des Finanzamts ein. Sie steht oben auf dem Bescheid.':'Die Anschrift des Mieters fehlt.':'Dein Name und deine Anschrift fehlen. '+btn('profileOpen','Vermieter eintragen')}</div>`:''}<div class="card letter">${l.plain?area('text','Text',18):`<div class="fields">${area('recipient','An',4)}${area('sender','Von',4)}<div><label for="letter-date">Datum</label><input type="date" id="letter-date" value="${esc(l.date)}"></div></div><div><label for="letter-subject">Betreff</label><input id="letter-subject" value="${esc(l.subject)}"></div>${area('text','Text',rowsOf(l.text))}${l.tables.map(t=>`<div class="tablewrap letter-table">${letterTable(t)}</div>`).join('')}${area('closing',l.tables.length?'Text danach':'Schluss',rowsOf(l.closing))}`}</div></div>`;
 $('.letter').oninput=()=>{readLetter();letterDraft.dirty=true};
}
function lettersUI(){
 if(letterDraft)return letterEditor();
 const rows=data.docs.filter(isLetter);
 C.innerHTML=`<div class="setup">${letterContracts().length?`<div class="tiles letter-tiles">${LETTER_CHOICES.map(([key,title,text])=>`<button type="button" class="tile" data-act="letterNew:${key}"><strong>${title}</strong><span>${text}</span></button>`).join('')}</div>`:`<div class="card"><h2>Noch kein Mietvertrag</h2><p>Lege zuerst einen Mieter mit Wohnung an. Dann füllt die App deine Schreiben selbst aus.</p>${btn('tenantNew','+ Mieter',true)}</div>`}<div class="card"><h2>Deine Schreiben</h2>${listMarkup('letters','Schreiben suchen')}</div></div>`;
 mountList('letters',{rows,noun:'Schreiben',empty:'Noch keine Schreiben.',period:d=>d.date,filters:[valueFilter('type','Art',rows,d=>d.type),objectFilter(d=>d.object),unitFilter(d=>d.unit)],search:d=>d.generatedText,columns:[dateColumn('date','Datum',d=>d.date),{key:'type',label:'Art',value:d=>d.type},{key:'name',label:'Mieter',value:d=>d.letter?.recipient.split('\n')[0]||d.name},{key:'object',label:'Objekt',value:d=>d.object?name(d.object):''},{key:'unit',label:'Wohnung',value:d=>d.unit||''}],actions:d=>btn('view:'+d.id,'Öffnen')+btn('deldoc:'+d.id,'Löschen'),sort:'date',dir:-1});
}
function letterAction(key,value){
 const actions={
  letterNew:()=>{const [kind,...rest]=value.split(':');LETTER_DIALOGS[kind]?.(rest.join(':'))},
  letterClose:()=>go('Schreiben'),
  letterSave:async()=>{if(await storeLetter())notice('Gespeichert. Du findest es hier und unter Dokumente.')},
  letterPrint:async()=>{if(await storeLetter())printLetter(letterDraft)}
 };
 if(!actions[key])return false;
 actions[key]();return true;
}

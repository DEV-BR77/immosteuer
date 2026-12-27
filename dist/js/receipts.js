'use strict';
// Belege selbst auslesen: Lieferant am Text erkennen, gemerkte Fundstellen anwenden, Korrekturen merken.
// Alles bleibt ein Vorschlag, bis der Beleg gespeichert wird.

const RECEIPT_TYPES=['Rechnung','Bankbeleg','Mahnung','Sonstiges'];
const MONEY='-?(?:\\d{1,3}(?:\\.\\d{3})+|\\d+)[,.]\\d{2}(?![\\d%]|\\.\\d)',DATE='\\d{1,2}\\.\\d{1,2}\\.\\d{4}|\\d{4}-\\d{2}-\\d{2}',CODE='[A-Za-z0-9][A-Za-z0-9/._-]*\\d[A-Za-z0-9/_-]*|\\d';
const FIELD_KINDS={money:`(?<![\\d.,])(?:${MONEY})`,date:`(?<![\\d.])(?:${DATE})(?!\\d)`,code:`(?<![A-Za-z0-9])(?:${CODE})(?![A-Za-z0-9])`};
function fieldKind(name){
 if(/datum/i.test(name))return 'date';
 if(/^(?:lieferant|aussteller|firma)$/i.test(name)||/zahlungsart|ust-satz/i.test(name))return '';
 if(/netto|brutto|betrag|summe|umsatzsteuer$|mwst|anzahlung/i.test(name))return 'money';
 return /nummer|nr\b|kennzeichen|zeichen|konto/i.test(name)?'code':'';
}
const flatText=text=>String(text||'').normalize('NFKC').replace(/\s+/g,' ').trim();
const sameValue=(kind,a,b)=>kind==='money'?parseMoney(a)!==''&&parseMoney(a)===parseMoney(b):kind==='date'?!!isoDate(a)&&isoDate(a)===isoDate(b):String(a).trim().toLowerCase()===String(b).trim().toLowerCase();
const isoDate=value=>docDate({fields:[{name:'Datum',value:String(value).trim()}]});

// Aus einem markierten Bereich nur den Wert übernehmen, nicht die Beschriftung davor.
function cleanFieldValue(name,raw){
 const text=flatText(raw),kind=fieldKind(name);if(!text)return '';
 if(kind==='money'||kind==='date'){const hits=text.match(new RegExp(FIELD_KINDS[kind],'g'));return hits?.length?hits.at(-1):text}
 const afterLabel=text.replace(/^[\p{L}][\p{L}\s./()-]{1,40}[:#]\s*(?=\S)/u,'');
 if(kind!=='code')return afterLabel.trim();
 const codes=[...afterLabel.matchAll(new RegExp(FIELD_KINDS.code,'g'))].map(m=>m[0]).filter(v=>!isoDate(v));
 return codes.length===1?codes[0]:afterLabel.replace(/^(?:[\p{L}-]+\.?\s*){0,3}(?:nummer|nr\.?|no\.?)\s*[:#]?\s*(?=\S*\d)/iu,'').trim();
}

// Eine Fundstelle ist die Beschriftung vor dem Wert und der wievielte passende Wert danach gemeint ist.
function readRule(text,rule){
 const label=rule.label.split(' ').map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s*'),places=[...text.matchAll(new RegExp('(?<![\\p{L}\\p{N}])'+label,'giu'))];
 const place=places.at(rule.last?-1:0);if(!place)return '';
 const rest=text.slice(place.index+place[0].length,place.index+place[0].length+160),hits=[...rest.matchAll(new RegExp(FIELD_KINDS[rule.kind],'g'))],hit=hits[rule.skip||0];
 // Eine Nummer steht direkt hinter der Beschriftung, sonst würde irgendeine spätere Zahl genommen.
 if(!hit||rule.kind==='code'&&!rule.skip&&/[\p{L}\p{N}]{2,}/u.test(rest.slice(0,hit.index)))return '';
 return hit[0];
}
function learnRule(raw,name,value){
 const text=flatText(raw),kind=fieldKind(name);if(!kind||!String(value).trim())return null;
 for(const hit of text.matchAll(new RegExp(FIELD_KINDS[kind],'g'))){
  if(!sameValue(kind,hit[0],value))continue;
  const words=text.slice(Math.max(0,hit.index-160),hit.index).trim().split(' ');
  for(let end=words.length;end>Math.max(0,words.length-12);end--){
   if(!/\p{L}{2,}/u.test(words[end-1])||/\d/.test(words[end-1]))continue;
   for(const size of [3,2,1]){
    const part=words.slice(Math.max(0,end-size),end);if(part.some(w=>/\d/.test(w))||/^(?:EUR|€)$/i.test(part.join(' ')))continue;
    for(const last of [false,true])for(let skip=0;skip<5;skip++){
     const rule={kind,label:part.join(' '),...(skip?{skip}:{}),...(last?{last}:{})};
     if(sameValue(kind,readRule(text,rule),value))return rule;
    }
   }
  }
 }
 return null;
}

// Merkmale, die einen Lieferanten eindeutig machen. Eigene Angaben aus den Stammdaten zählen nicht.
const COMMON_DOMAINS=/(?:^|\.)(?:gmail|googlemail|gmx|web|t-online|outlook|hotmail|yahoo|icloud|paypal|posteo|freenet)\.[a-z]+$/;
const ownValues=()=>Object.values(data.master?.Vermieter||[]).flatMap(row=>Object.values(row)).map(v=>flatText(v).toLowerCase()).filter(v=>v.length>3);
function supplierKeys(raw){
 const text=flatText(raw),keys=new Set(),add=(kind,value)=>keys.add(kind+':'+value.replace(/\s/g,'').toLowerCase());
 for(const m of text.matchAll(/\bDE(?:\s?\d){20}(?!\s?\d)/g))add('iban',m[0]);
 for(const m of text.matchAll(/\bDE(?:\s?\d){9}(?!\s?\d)/g))add('ust',m[0]);
 for(const m of text.matchAll(/\bHR\s?([AB])\s*:?\s*(\d{2,})/g))add('hr',m[1]+m[2]);
 for(const m of text.toLowerCase().matchAll(/(?:www\.|@)((?:[a-z0-9äöü-]+\.)+[a-z]{2,})/g))if(!COMMON_DOMAINS.test(m[1]))add('web',m[1]);
 const own=ownValues().map(v=>v.replace(/\s/g,''));
 return [...keys].filter(k=>!own.some(v=>v.includes(k.slice(k.indexOf(':')+1))));
}
const LEGAL_FORM='(?:GmbH(?:\\s*&\\s*Co\\.?\\s*KG(?:aA)?)?|mbH|AG(?:\\s*&\\s*Co\\.?\\s*KG(?:aA)?)?|KG(?:aA)?|OHG|UG(?:\\s*\\(haftungsbeschränkt\\))?|e\\.\\s?K\\.|SE|eG|GbR)';
const supplierName=name=>flatText(name).replace(new RegExp('\\s+'+LEGAL_FORM+'(?=\\s|$).*$','i'),'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function detectCompany(raw){
 const found=new Map(),own=ownValues();
 for(const line of String(raw||'').normalize('NFKC').split(/\n|[|•·]| {3,}/))for(const m of line.matchAll(new RegExp('((?:[A-ZÄÖÜ0-9][\\p{L}\\p{N}&.\'’+-]*[ ,]+(?:(?:und|&|für|der|die) )?){1,6})('+LEGAL_FORM+')(?=[\\s,.;:)]|$)','gu'))){
  const name=flatText(m[1].replace(/^(?:Firma|An|Rechnung|Lieferant|Verkäufer)\s+/,'')+' '+m[2]),key=supplierName(name);
  if(key.length<2||own.some(v=>supplierName(v)===key))continue;
  found.set(key,{name:found.get(key)?.name||name,count:(found.get(key)?.count||0)+1});
 }
 return [...found.values()].sort((a,b)=>b.count-a.count)[0]?.name||'';
}
function findSupplier(raw,suppliers=data.suppliers||[]){
 const text=' '+flatText(raw).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ')+' ',keys=supplierKeys(raw),company=supplierName(detectCompany(raw));
 const rated=suppliers.map(s=>{
  const name=supplierName(s.name),at=name.length>2?text.indexOf(' '+name+' '):-1,shared=s.keys.filter(k=>keys.includes(k)).length;
  // Steht vorher eine andere Firma, ist der Name z. B. nur eine Marke in der Artikelliste.
  const named=at>=0&&(!company||company===name||at<text.indexOf(' '+company+' '));
  return {supplier:s,score:shared*2+(named?3:0),company:company===name};
 }).filter(x=>x.score>0);
 // Ein gemeinsames Merkmal allein genügt nicht, wenn der Beleg eine andere Firma nennt.
 return rated.filter(x=>x.score>2||!company).sort((a,b)=>b.score-a.score||Number(b.company)-Number(a.company)||String(b.supplier.updated).localeCompare(String(a.supplier.updated)))[0]?.supplier||null;
}
// Früher gespeicherte Vorlagen gelten weiter, wenn ihr Name im Beleg steht.
function findTemplate(raw){const text=' '+flatText(raw).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ')+' ';return (data.templates||[]).find(t=>{const name=supplierName(t.name);return name.length>3&&text.includes(' '+name+' ')})||null}

// Ohne bekannte Beschriftung helfen eindeutige Angaben: das einzige Datum und drei Beträge, bei denen Netto + 19 % oder 7 % = Brutto aufgeht.
function readGeneric(raw){
 const generic=parseInvoiceFields(raw),fields=generic.fields,all=kind=>[...flatText(raw).matchAll(new RegExp(FIELD_KINDS[kind],'g'))].map(m=>m[0]);
 if(!fields.Datum){const dates=new Map(all('date').map(d=>[isoDate(d),d]));if(dates.size===1)fields.Datum=[...dates.values()][0]}
 if(!fields.Brutto&&!fields.Netto&&!fields.Umsatzsteuer){
  const amounts=new Map(all('money').slice(0,200).map(v=>[Math.round(parseMoney(v)*100),v])),sets=[];
  for(const net of amounts.keys())for(const rate of [19,7]){const exact=Math.round(net*rate/100);for(const tax of [exact-1,exact,exact+1])if(net>0&&tax>0&&amounts.has(tax)&&amounts.has(net+tax))sets.push([net,tax,net+tax])}
  const best=sets.sort((a,b)=>b[2]-a[2])[0];if(best)[fields.Netto,fields.Umsatzsteuer,fields.Brutto]=best.map(c=>amounts.get(c));
 }
 return generic;
}
function readReceipt(raw){
 const text=flatText(raw),generic=readGeneric(raw),supplier=findSupplier(raw),fields={...generic.fields},learned=[];
 if(supplier){
  fields.Lieferant=supplier.name;
  for(const [name,rule] of Object.entries(supplier.rules||{})){const value=readRule(text,rule);if(value){fields[name]=value;learned.push(name)}}
 }else fields.Lieferant||=detectCompany(raw);
 if(!fields.Lieferant)delete fields.Lieferant;
 const template=supplier?null:findTemplate(raw),boxes={...Object.fromEntries((template?.fields||[]).filter(f=>f.box).map(f=>[f.name,f.box])),...(supplier?.boxes||{})};
 return {supplier,template,fields,learned,boxes,type:supplier?.type||template?.type||'',warnings:generic.warnings};
}

// Nach dem Speichern: Fundstellen merken, die die allgemeine Erkennung nicht oder falsch liefert.
function rememberReceipt(doc,raw){
 const supplierField=(doc.fields||[]).find(f=>/^(?:lieferant|aussteller|firma)$/i.test(f.name))?.value?.trim();
 if(!supplierField||!RECEIPT_TYPES.includes(doc.type))return null;
 const list=data.suppliers||=[],shared=data.sharedSupplierKeys||=[],text=flatText(raw);
 let s=list.find(x=>supplierName(x.name)===supplierName(supplierField));
 if(!s)list.push(s={id:id(),name:supplierField,keys:[],rules:{},boxes:{}});
 s.name=supplierField;s.type=doc.type;s.updated=new Date().toISOString();
 for(const key of supplierKeys(raw)){
  const others=list.filter(x=>x!==s&&x.keys.includes(key));
  // Steht dasselbe Merkmal bei zwei Lieferanten, ist es wahrscheinlich das eigene. Es zählt dann nicht mehr.
  if(others.length){others.forEach(x=>x.keys=x.keys.filter(k=>k!==key));shared.push(key)}
  else if(!shared.includes(key)&&!s.keys.includes(key)&&s.keys.length<12)s.keys.push(key);
 }
 s.keys=s.keys.filter(k=>!shared.includes(k));
 const generic=readGeneric(raw).fields;
 for(const f of doc.fields){
  const kind=fieldKind(f.name);if(!kind||!f.value?.trim())continue;
  if(s.rules[f.name]&&sameValue(kind,readRule(text,s.rules[f.name]),f.value)){delete s.boxes[f.name];continue}
  if(!s.rules[f.name]&&generic[f.name]&&sameValue(kind,generic[f.name],f.value))continue;
  const rule=learnRule(raw,f.name,f.value);
  if(rule){s.rules[f.name]=rule;delete s.boxes[f.name]}
  else{delete s.rules[f.name];if(f.box)s.boxes[f.name]=f.box}
 }
 return s;
}
function forgetSupplier(supplierId){data.suppliers=(data.suppliers||[]).filter(s=>s.id!==supplierId)}

// Vorschläge für die Buchung aus den letzten bestätigten Buchungen dieses Lieferanten.
function bookingSuggestion(supplier){
 const key=supplierName(supplier||'');if(!key)return {};
 const past=data.entries.filter(e=>!e.planned&&supplierName(entrySupplier(e))===key).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);if(!past.length)return {};
 const agreed=name=>past.slice(0,3).every(e=>(e[name]||'')===(past[0][name]||''))?past[0][name]||'':'';
 const kind=agreed('kind')||'Ausgabe',category=past.find(e=>e.kind===kind&&isFixedCategory(e.category,kind))?.category||'',object=agreed('object');
 return {kind,category,object,unit:object?agreed('unit'):'',vehicleId:agreed('vehicleId'),count:past.length};
}
function duplicateReceipt(doc){
 const value=(d,re)=>(d.fields||[]).find(f=>re.test(f.name))?.value?.trim().toLowerCase()||'',number=value(doc,/^(?:rechnungs|beleg)nummer$/i),supplier=supplierName(value(doc,/^lieferant$/i));
 return number&&supplier?data.docs.find(d=>d.id!==doc.id&&value(d,/^(?:rechnungs|beleg)nummer$/i)===number&&supplierName(value(d,/^lieferant$/i))===supplier):null;
}

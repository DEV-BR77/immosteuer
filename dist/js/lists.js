'use strict';
// Gemeinsame Liste: Suche über alle Spalten, Filter und Sortieren per Klick auf die Überschrift.
// Spalte: {key,label,value(row) zum Sortieren, text(row) zum Anzeigen und Suchen, html(row) statt text, num}

const listStates={};
const listState=(key,sort,dir=1)=>listStates[key]||={q:'',sort,dir,period:null,from:'',to:'',picks:{},shown:[]};
// Zeitraum. Ohne Buchungen im laufenden Jahr beginnt die Liste mit dem letzten Jahr, damit im Januar nichts verschwunden wirkt.
const thisYear=()=>Number(today().slice(0,4));
const usualPeriod=()=>defaultYear()===String(thisYear())?'year':'last';
const PERIODS=()=>[{value:'month',label:'Dieser Monat'},{value:'year',label:`Jahr ${thisYear()}`},{value:'last',label:`Jahr ${thisYear()-1}`},{value:'all',label:'Alle Zeiträume'},{value:'custom',label:'Von … bis …'}];
function inPeriod(date,state){
 const {period,from,to}=state;if(period==='all')return true;if(period==='none')return !date;if(!date)return false;
 if(period==='custom')return (!from||date>=from)&&(!to||date<=to);
 return date.startsWith(period==='month'?today().slice(0,7):String(period==='last'?thisYear()-1:thisYear()));
}
const dateColumn=(key,label,value)=>({key,label,value,text:row=>showDate(value(row))});
const moneyColumn=(key,label,value,sign='')=>({key,label,value,text:row=>(sign&&value(row)>0?'+':'')+euro(value(row)),num:true});
const plainText=text=>String(text??'').toLocaleLowerCase('de').replace(/\s+/g,' ');
const cellText=(column,row)=>String((column.text||column.value)(row)??'');
const compareValues=(a,b)=>typeof a==='number'&&typeof b==='number'?a-b:String(a??'').localeCompare(String(b??''),'de',{numeric:true,sensitivity:'base'});
// filters: [{key,label,choices,match(row,wert)}]; period: Datum einer Zeile
function filterRows({columns,rows,search,filters=[],period},state){
 const words=plainText(state.q).split(' ').filter(Boolean),column=columns.find(c=>c.key===state.sort)||columns[0];
 // plainText macht aus geschützten Leerzeichen in Beträgen gewöhnliche.
 return rows.filter(row=>(!period||inPeriod(period(row),state))&&filters.every(f=>!state.picks[f.key]||f.match(row,state.picks[f.key]))&&(!words.length||(all=>words.every(w=>all.includes(w)))(plainText([...columns.map(c=>cellText(c,row)),search?.(row)].join(' ')))))
  .sort((a,b)=>compareValues(column.value(a),column.value(b))*state.dir);
}
function listTable(config,state){
 const {columns,rows,actions,empty='Noch nichts eingetragen.'}=config,shown=state.shown=filterRows(config,state);
 const head=c=>{const active=state.sort===c.key;return `<th class="${c.num?'num':''}" aria-sort="${active?(state.dir===1?'ascending':'descending'):'none'}"><button type="button" class="sort-button" data-sort="${esc(c.key)}">${esc(c.label)}<span aria-hidden="true">${active?(state.dir===1?'↑':'↓'):'↕'}</span></button></th>`};
 if(!rows.length)return `<div class="empty">${esc(empty)}</div>`;
 return `<div class="tablewrap list-table"><table><thead><tr>${columns.map(head).join('')}${actions?'<th><span class="visually-hidden">Aktionen</span></th>':''}</tr></thead><tbody>${shown.map(row=>`<tr>${columns.map(c=>`<td class="${c.num?'num':''}">${c.html?c.html(row):esc(cellText(c,row))||'–'}</td>`).join('')}${actions?`<td><div class="row-actions">${actions(row)}</div></td>`:''}</tr>`).join('')}</tbody></table>${shown.length?'':'<div class="empty">Dazu wurde nichts gefunden. Vielleicht ist ein Filter gesetzt.</div>'}</div>`;
}
const listMarkup=(key,placeholder='Suchen')=>`<div class="filterbar" id="${key}Bar" data-placeholder="${esc(placeholder)}"></div><div id="${key}Rows"></div>`;
// Eine schmale Zeile: Suche, Auswahlfelder, die ihren Namen selbst nennen, rechts Anzahl und Summe.
const pickField=(name,label,choices,value,active)=>`<select data-pick="${esc(name)}" aria-label="${esc(label)}" class="${active?'active':''}">${opts(choices,value)}</select>`;
function filterBar(key,{filters=[],period,undated,start=usualPeriod},state,placeholder){
 const custom=state.period==='custom',date=(name,label)=>custom?`<input type="date" data-pick="${name}" aria-label="${label}" value="${esc(state[name])}">`:'';
 return `<input type="search" id="${key}Search" aria-label="${esc(placeholder)}" placeholder="${esc(placeholder)}" value="${esc(state.q)}">${period?pickField('period','Zeitraum',[...PERIODS(),...(undated?[{value:'none',label:'Ohne Datum'}]:[])],state.period,state.period!==start())+date('from','Von')+date('to','Bis'):''}${filters.map(f=>pickField(f.key,f.label,[{value:'',label:f.label},...f.choices],state.picks[f.key]||'',!!state.picks[f.key])).join('')}<button type="button" class="linklike" id="${key}Reset">Zurücksetzen</button><span class="list-count" id="${key}Count" role="status"></span>`;
}
// Bei einem Filter mit nur einer Auswahl gibt es nichts zu filtern.
function mountList(key,{sort,dir=1,onDraw,...config}){
 const {start=usualPeriod,noun='Einträge',summary}=config;
 config.filters=(config.filters||[]).filter(f=>f.choices.length>1);
 const state=listState(key,sort,dir),box=$(`#${key}Rows`),bar=$(`#${key}Bar`),fresh=()=>config.period?start():null;state.period??=fresh();
 const touched=()=>!!state.q||state.period!==fresh()||Object.values(state.picks).some(Boolean);
 const draw=()=>{box.innerHTML=listTable(config,state);$(`#${key}Reset`).hidden=!touched();$(`#${key}Count`).textContent=[`${state.shown.length} ${noun}`,summary?.(state.shown)].filter(Boolean).join(' · ');onDraw?.(state.shown)};
 const drawBar=()=>{bar.innerHTML=filterBar(key,config,state,bar.dataset?.placeholder||'');bar.hidden=!config.rows.length};
 bar.oninput=e=>{if(e.target.type==='search'){state.q=e.target.value;draw()}};
 bar.onchange=e=>{
  const name=e.target.dataset.pick;if(!name)return;
  if(['period','from','to'].includes(name))state[name]=e.target.value;else state.picks[name]=e.target.value;
  if(name!=='from'&&name!=='to')drawBar();draw();
 };
 bar.onclick=e=>{if(e.target.id!==key+'Reset')return;Object.assign(state,{q:'',period:fresh(),from:'',to:'',picks:{}});drawBar();draw()};
 box.onclick=e=>{
  const button=e.target.closest('[data-sort]');if(!button)return;const next=button.dataset.sort;
  state.dir=state.sort===next?-state.dir:1;state.sort=next;draw();box.querySelector(`[data-sort="${CSS.escape(next)}"]`)?.focus();
 };
 drawBar();draw();
}
// Häufige Filter: Objekt und alle vorkommenden Werte einer Spalte
const objectFilter=object=>({key:'object',label:'Objekt',choices:[...data.objects.map(o=>({value:o.id,label:o.name})),{value:'-',label:'Ohne Objekt'}],match:(row,v)=>v==='-'?!data.objects.some(o=>o.id===object(row)):object(row)===v});
const valueFilter=(key,label,rows,value)=>({key,label,choices:[...new Set(rows.map(value).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de')),match:(row,v)=>value(row)===v});

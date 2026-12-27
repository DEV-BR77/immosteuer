'use strict';
// Gemeinsame Liste: Suche über alle Spalten, Filter und Sortieren per Klick auf die Überschrift.
// Spalte: {key,label,value(row) zum Sortieren, text(row) zum Anzeigen und Suchen, html(row) statt text, num}

const listStates={};
const listState=(key,sort,dir=1)=>listStates[key]||={q:'',sort,dir,period:'',from:'',to:'',picks:{},only:null,shown:[]};
// Ohne Zeitraum zeigt die Liste alles. Die Jahre rücken von selbst weiter.
const thisYear=()=>Number(today().slice(0,4));
const PERIODS=()=>[{value:'month',label:'Dieser Monat'},{value:String(thisYear()),label:String(thisYear())},{value:String(thisYear()-1),label:String(thisYear()-1)},{value:'custom',label:'Von … bis …'}];
function inPeriod(date,{period,from,to}){
 if(!period||period==='custom'&&!from&&!to)return true;if(!date)return false;
 if(period==='custom')return (!from||date>=from)&&(!to||date<=to);
 return date.startsWith(period==='month'?today().slice(0,7):period);
}
// Öffnet eine Liste mit gesetzten Filtern. only zeigt genau diese Zeilen, zum Beispiel die Buchungen hinter einem Betrag.
function openList(key,target,{sort='date',dir=-1,...filters}={}){
 go(target);Object.assign(listState(key,sort,dir),{q:'',period:'',from:'',to:'',picks:{},only:null,...filters});render();
}
const dateColumn=(key,label,value)=>({key,label,value,text:row=>showDate(value(row))});
const moneyColumn=(key,label,value,sign='')=>({key,label,value,text:row=>(sign&&value(row)>0?'+':'')+euro(value(row)),num:true});
const plainText=text=>String(text??'').toLocaleLowerCase('de').replace(/\s+/g,' ');
const cellText=(column,row)=>String((column.text||column.value)(row)??'');
const compareValues=(a,b)=>typeof a==='number'&&typeof b==='number'?a-b:String(a??'').localeCompare(String(b??''),'de',{numeric:true,sensitivity:'base'});
// filters: [{key,label,choices,after,match(row,wert)}]; choices ist eine Liste oder eine Funktion der gesetzten Filter.
// after: Der Filter erscheint erst, wenn der andere gesetzt ist. hide(row,picks): Zeilen, die nur auf Wunsch erscheinen.
const choicesOf=(filter,state)=>filter.after&&!state.picks[filter.after]?[]:typeof filter.choices==='function'?filter.choices(state.picks):filter.choices;
function filterRows({columns,rows,search,filters=[],period,hide},state){
 const words=plainText(state.q).split(' ').filter(Boolean),column=columns.find(c=>c.key===state.sort)||columns[0];
 // plainText macht aus geschützten Leerzeichen in Beträgen gewöhnliche.
 return rows.filter(row=>(!state.only||state.only.ids.includes(row.id))&&!hide?.(row,state.picks)&&(!period||inPeriod(period(row),state))&&filters.every(f=>!state.picks[f.key]||f.match(row,state.picks[f.key]))&&(!words.length||(all=>words.every(w=>all.includes(w)))(plainText([...columns.map(c=>cellText(c,row)),search?.(row)].join(' ')))))
  .sort((a,b)=>compareValues(column.value(a),column.value(b))*state.dir);
}
function listTable(config,state){
 const {columns,rows,actions,empty='Noch nichts eingetragen.'}=config,shown=state.shown=filterRows(config,state);
 const head=c=>{const active=state.sort===c.key;return `<th class="${c.num?'num':''}" aria-sort="${active?(state.dir===1?'ascending':'descending'):'none'}"><button type="button" class="sort-button" data-sort="${esc(c.key)}">${esc(c.label)}<span aria-hidden="true">${active?(state.dir===1?'↑':'↓'):'↕'}</span></button></th>`};
 if(!rows.length)return `<div class="empty">${esc(empty)}</div>`;
 return `<div class="tablewrap list-table"><table><thead><tr>${columns.map(head).join('')}${actions?'<th><span class="visually-hidden">Aktionen</span></th>':''}</tr></thead><tbody>${shown.map(row=>`<tr>${columns.map(c=>`<td class="${c.num?'num':['object','unit','name'].includes(c.key)?'keep':''}">${c.html?c.html(row):esc(cellText(c,row))||'–'}</td>`).join('')}${actions?`<td><div class="row-actions">${actions(row)}</div></td>`:''}</tr>`).join('')}</tbody></table>${shown.length?'':'<div class="empty">Dazu wurde nichts gefunden.</div>'}</div>`;
}
const listMarkup=(key,placeholder='Suchen')=>`<div class="filterbar" id="${key}Bar" data-placeholder="${esc(placeholder)}"></div><div id="${key}Rows"></div>`;
// Eine schmale Zeile: Suche, Auswahlfelder, die ihren Namen selbst nennen, rechts Anzahl und Summe. Ein gesetzter Filter hat ein × zum Entfernen.
const clearButton=(name,label)=>`<button type="button" data-clear="${esc(name)}" aria-label="Filter ${esc(label)} entfernen">×</button>`;
const pickField=(name,label,choices,value)=>`<span class="pick ${value?'on':''}"><select data-pick="${esc(name)}" aria-label="${esc(label)}">${opts([{value:'',label},...choices],value||'')}</select>${value?clearButton(name,label):''}</span>`;
function filterBar(key,{filters=[],period},state,placeholder){
 const date=(name,label)=>state.period==='custom'?`<input type="date" data-pick="${name}" aria-label="${label}" value="${esc(state[name])}">`:'';
 const picks=filters.map(f=>{const choices=choicesOf(f,state),value=state.picks[f.key];return choices.length>1||value?pickField(f.key,f.label,choices,value):''}).join('');
 return `<input type="search" id="${key}Search" aria-label="${esc(placeholder)}" placeholder="${esc(placeholder)}" value="${esc(state.q)}">${state.only?`<span class="pick on only"><b>${esc(state.only.label)}</b>${clearButton('only',state.only.label)}</span>`:''}${period?pickField('period','Zeitraum',PERIODS(),state.period)+date('from','Von')+date('to','Bis'):''}${picks}<span class="list-count" id="${key}Count" role="status"></span>`;
}
function mountList(key,{sort,dir=1,onDraw,...config}){
 const {noun='Einträge',summary}=config,state=listState(key,sort,dir),box=$(`#${key}Rows`),bar=$(`#${key}Bar`);
 const draw=()=>{box.innerHTML=listTable(config,state);$(`#${key}Count`).textContent=[`${state.shown.length} ${noun}`,summary?.(state.shown)].filter(Boolean).join(' · ');onDraw?.(state.shown)};
 const drawBar=()=>{bar.innerHTML=filterBar(key,config,state,bar.dataset?.placeholder||'');bar.hidden=!config.rows.length};
 const set=(name,value)=>{
  if(name==='only')state.only=null;else if(['period','from','to'].includes(name))state[name]=value;
  else{state.picks[name]=value;for(const f of config.filters||[])if(f.after===name)delete state.picks[f.key]}
  if(name==='period'&&value!=='custom')state.from=state.to='';
 };
 bar.oninput=e=>{if(e.target.type==='search'){state.q=e.target.value;draw()}};
 bar.onchange=e=>{const name=e.target.dataset.pick;if(!name)return;set(name,e.target.value);if(name!=='from'&&name!=='to')drawBar();draw()};
 bar.onclick=e=>{const name=e.target.closest('[data-clear]')?.dataset.clear;if(!name)return;set(name,'');drawBar();draw();bar.querySelector(`[data-pick="${CSS.escape(name)}"]`)?.focus()};
 box.onclick=e=>{
  const button=e.target.closest('[data-sort]');if(!button)return;const next=button.dataset.sort;
  state.dir=state.sort===next?-state.dir:1;state.sort=next;draw();box.querySelector(`[data-sort="${CSS.escape(next)}"]`)?.focus();
 };
 drawBar();draw();
}
// Häufige Filter: Objekt, Wohnung im gewählten Objekt und alle vorkommenden Werte einer Spalte
const objectFilter=object=>({key:'object',label:'Objekt',choices:[...data.objects.map(o=>({value:o.id,label:o.name})),{value:'-',label:'Ohne Objekt'}],match:(row,v)=>v==='-'?!data.objects.some(o=>o.id===object(row)):object(row)===v});
const unitFilter=unit=>({key:'unit',label:'Wohnung',after:'object',choices:picks=>data.objects.find(o=>o.id===picks.object)?.units||[],match:(row,v)=>unit(row)===v});
const valueFilter=(key,label,rows,value)=>({key,label,choices:[...new Set(rows.map(value).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de')),match:(row,v)=>value(row)===v});

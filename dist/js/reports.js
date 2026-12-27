'use strict';
// Auswertung: Einnahmen und Ausgaben je Monat, Haus, Kostenart und Lieferant.

const shareRow=(title,amount,max)=>`<li class="share"><div><span>${esc(title)}</span><b>${roundEuro(amount)}</b></div><div class="meter" aria-hidden="true"><i style="width:${max?amount/max*100:0}%"></i></div></li>`;
const shareCard=(title,rows,empty)=>`<div class="card"><h2>${title}</h2>${rows.length?`<ol>${rows.map(([label,amount])=>shareRow(label,amount,rows[0][1])).join('')}</ol>`:`<p class="muted">${empty}</p>`}</div>`;
function reportsUI(){
 const view=yearView(),running=runningEntries(view),groups=new Map();
 for(const e of running.filter(e=>e.kind==='Ausgabe'))groups.set(e.category,(groups.get(e.category)||0)+Number(e.amount));
 const categories=[...groups].sort((a,b)=>b[1]-a[1]),suppliers=supplierTotals(running).filter(g=>g.supplier!=='Nicht zugeordnet').slice(0,10).map(g=>[g.supplier,g.total]);
 const rows=[...data.objects.map(o=>[o.name,sums(running.filter(e=>e.object===o.id)),o]),['Ohne Haus',sums(running.filter(e=>!data.objects.some(o=>o.id===e.object)))]].filter(([,s,o])=>o||s.inc||s.cost);
 C.innerHTML=`<div class="setup">${cashNumbers(view)}<div class="card">${monthChart(view)}</div>
 ${rows.length?`<div class="card"><h2>Je Haus</h2><div class="tablewrap"><table><thead><tr><th>Haus</th><th class="num">Einnahmen</th><th class="num">Ausgaben</th><th class="num">Überschuss</th></tr></thead><tbody>${rows.map(([title,s,o])=>`<tr><td>${o?plainButton('houseOpen:'+o.id,title,'linklike'):title}</td><td class="num">${euro(s.inc)}</td><td class="num">${euro(s.cost)}</td><td class="num">${euro(s.inc-s.cost)}</td></tr>`).join('')}</tbody></table></div></div>`:''}
 <div class="two-cards even">${shareCard('Wofür das Geld ausgegeben wurde',categories,'Noch keine Ausgaben gebucht.')}${shareCard('An wen es ging',suppliers,'Trag bei einer Buchung den Lieferanten ein, dann steht er hier.')}</div>
 <p class="muted">Ohne Zinsen, Tilgung, Hauskauf, Fahrzeugkauf und Kautionen. Es zählt nur, was gebucht ist.</p></div>`;
}

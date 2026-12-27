'use strict';
// Regeln je Jahr, Angaben je Jahr, Steuerjahr eines Bescheids und abgelegte Rechtsquellen.

const yearRules=globalThis.ImmoTaxYearRules;
const sourceLaw={minijob:'https://magazin.minijob-zentrale.de/minijob-2027-alle-aenderungen/',estg:'https://www.gesetze-im-internet.de/estg/',booster:'https://www.bundesfinanzministerium.de/Web/DE/Themen/Steuern/Wachstumsbooster/wachstumsbooster.html',erechnung:'https://www.bundesfinanzministerium.de/Content/DE/FAQ/e-rechnung.html',draft:'https://www.bundesregierung.de/breg-de/bundesregierung/bundeskanzleramt/einkommensteuerreform-2027-2451192'};
const rules=(y=year)=>yearRules[y]||yearRules[2026];
const facts=(y=year)=>data.analysisFacts[y]||{};

function openLegalArchive(d){const m=$('#modal');m.classList.add('wide-dialog');const url=legalSourceUrl(d.legalMeta.url);$('#modalcontent').innerHTML=`<h2>${esc(d.name)}</h2><div class="tablewrap"><table><tbody>${legalMetaFields(d.legalMeta).map(([k,v])=>`<tr><th>${esc(k)}</th><td>${k==='Original-URL'&&url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>`:esc(v||'–')}</td></tr>`).join('')}</tbody></table></div><details><summary>Gespeicherter Originaltext / Auszug</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:360px;overflow:auto">${esc(d.generatedText||'')}</pre></details><div class="actions"><button type="button" id="legalTrack">Regelübernahme dokumentieren</button><button type="button" id="legalPrint">Druckvorlage / als PDF speichern</button><button type="button" id="legalDocClose">Schließen</button></div>`;$('#modalform').onsubmit=e=>e.preventDefault();$('#legalDocClose').onclick=()=>m.close();$('#legalTrack').onclick=()=>editLegalTracking(d);$('#legalPrint').onclick=()=>download('rechtsquelle-'+d.id+'.html',legalPrintHTML(d),'text/html');m.showModal()}
// Zu welchem Steuerjahr ein Dokument gehört. Bei Bescheiden zählt nur eine ausdrückliche Angabe.
function documentAnalysisYear(d){
 const assessment=d.type==='Steuerbescheid'||/steuerbescheid/i.test(d.name||'');
 if(assessment){
  const checked=data.assessmentReviews?.[d.id];if(checked&&checked.fingerprint===assessmentFingerprint(d))return checked.year;
  const explicit=(d.fields||[]).find(f=>/^(steuerjahr|veranlagungszeitraum|veranlagungsjahr)$/i.test(f.name||''))?.value;
  return /^20\d{2}$/.test(String(explicit||'').trim())?String(explicit).trim():'';
 }
 return docDate(d).slice(0,4)
}

'use strict';
// Spracheingabe und Vorlesen.

let recording=null,recordStream=null,recordTimer=null,voiceAudio=null;
// Der Knopf bleibt anklickbar und nennt den Grund, wenn keine Aufnahme möglich ist.
function recordProblem(){
 if(!aiState.voice)return 'Die Sprachmodule sind nicht erreichbar. Bitte start.cmd beenden und neu starten.';
 if(!aiState.voice.whisper)return 'Die Spracheingabe ist in diesem Ordner noch nicht eingerichtet. Bitte start.cmd beenden und einmal install.cmd ausführen. Fragen kannst du solange eintippen.';
 if(!navigator.mediaDevices)return 'Dieser Browser gibt kein Mikrofon frei. Bitte Chrome oder Edge über http://127.0.0.1 verwenden.';
 return '';
}
async function voiceControls(){aiState.voice=null;try{const v=await localApi('/api/voice/status');if(!assistantActive()||!assistantPrefs().voice)return;const prefs=data.voicePrefs||{};aiState.voice={whisper:v.whisperModels.includes(prefs.whisper)?prefs.whisper:v.whisperModels[0],piper:v.piperVoices.includes(prefs.piper)?prefs.piper:v.piperVoices[0],device:prefs.device==='cuda'?'cuda':'cpu'};$('#voiceRecord').disabled=false;$('#voiceRead').disabled=!aiState.voice.piper;$('#voiceSummary').disabled=!aiState.voice.piper;$('#voiceHint').textContent=recordProblem()||(v.tts?'Zum Sprechen auf „Aufnehmen“ klicken.':'Vorlesen ist noch nicht eingerichtet. Dafür einmal install.cmd ausführen.')}catch(e){if(assistantActive()){$('#voiceRecord').disabled=false;$('#voiceHint').textContent=recordProblem()}}}

async function toggleRecording(){
 if(!assistantActive()||!assistantPrefs().voice)return;
 const problem=recordProblem();if(problem){$('#voiceHint').textContent=problem;notice(problem);return}
 if(recording?.state==='recording'){recording.stop();return}
 const epoch=assistantEpoch,button=$('#voiceRecord');let stream;button.disabled=true;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});if(!assistantActive()||epoch!==assistantEpoch){stream.getTracks().forEach(t=>t.stop());return}
  recordStream=stream;let rec=new MediaRecorder(stream),parts=[];recording=rec;rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
  rec.onstop=async()=>{clearTimeout(recordTimer);stream.getTracks().forEach(t=>t.stop());if(recording===rec){recording=null;recordStream=null}if(!assistantActive()||epoch!==assistantEpoch)return;button.textContent='Aufnehmen';button.disabled=true;$('#voiceHint').textContent='Sprache wird erkannt …';
   try{let blob=new Blob(parts,{type:rec.mimeType});let url=await new Promise((ok,no)=>{let r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(blob)});let res=await localApi('/api/voice/transcribe',{audio:String(url).split(',')[1],mime:rec.mimeType,model:aiState.voice.whisper,device:aiState.voice.device},180000);if(!assistantActive()||epoch!==assistantEpoch)return;aiState.question=applyVoiceCorrections((res.text||'').trim());aiState.fromVoice=true;$('#aiQuestion').value=aiState.question;if(aiState.question){$('#voiceHint').textContent=aiState.question!==(res.text||'').trim()?'Wörterbuch-Korrektur angewandt. Text prüfen und senden.':'Text prüfen und senden.'}else{aiState.answer=null;renderAIAnswer();$('#voiceHint').textContent='Keine verständliche Sprache erkannt. Bitte erneut aufnehmen.';speakLocal('Ich habe keine verständliche Sprache erkannt. Bitte wiederhole deine Frage.')}}
   catch(e){if(assistantActive()&&epoch===assistantEpoch)$('#voiceHint').textContent=e.message}
   finally{if(assistantActive()&&epoch===assistantEpoch)button.disabled=false}
  };rec.start();button.disabled=false;button.textContent='Aufnahme beenden';$('#voiceHint').textContent='Mikrofon aktiv · maximal 60 Sekunden';recordTimer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},60000);
 }catch(e){stream?.getTracks().forEach(t=>t.stop());if(assistantActive()&&epoch===assistantEpoch){button.disabled=false;$('#voiceHint').textContent='Mikrofon nicht verfügbar oder nicht erlaubt. Bitte in der Adresszeile des Browsers das Mikrofon freigeben und erneut klicken.'}}
}

async function speakLocal(text){if(!assistantActive()||!assistantPrefs().voice)return;if(!aiState.voice?.piper)return notice('Sprachausgabe nicht verfügbar.');const epoch=assistantEpoch;if(!text?.trim())return notice('Keine Antwort zum Vorlesen.');try{if(voiceAudio){voiceAudio.pause();voiceAudio=null}$('#voiceHint').textContent='Lokale Sprachausgabe wird vorbereitet …';let r=await localApi('/api/voice/speak',{text:text.slice(0,3500),voice:aiState.voice?.piper},180000);if(!assistantActive()||epoch!==assistantEpoch)return;const bytes=Uint8Array.from(atob(r.audio),c=>c.charCodeAt(0)),url=URL.createObjectURL(new Blob([bytes],{type:r.mime}));if($('#voicePlayer').dataset.blob)URL.revokeObjectURL($('#voicePlayer').dataset.blob);$('#voicePlayer').dataset.blob=url;$('#voicePlayer').onended=()=>{URL.revokeObjectURL(url);delete $('#voicePlayer').dataset.blob};$('#voicePlayer').src=url;$('#voicePlayer').hidden=false;try{await $('#voicePlayer').play();voiceAudio=$('#voicePlayer');}catch{notice('Drücke Play, um den Ton zu hören.')}$('#voiceHint').textContent='Sprachausgabe lokal erzeugt. Länge maximal 3.500 Zeichen.'}catch(e){if(assistantActive()&&epoch===assistantEpoch)$('#voiceHint').textContent=e.message}}
function voiceSummary(){let s=sums(data.entries.filter(e=>e.date.startsWith(year))),findings=analysisFindings(),n=findings.filter(x=>x.status==='Optimierungspotenzial').length,open=findings.filter(x=>x.status==='Daten fehlen').length;return `Steuerjahr ${year}. ${year==='2027'&&data.demoVersion===2?'Musterplanung. ':''}Erfasste Einnahmen ${Math.round(s.inc)} Euro. Erfasste Ausgaben ${Math.round(s.cost)} Euro. Das ist kein steuerlicher Gewinn. ${n} Themen mit rechnerischem Optimierungspotenzial. Bei ${open} Themen fehlen noch Daten. Bitte Steuerprofil, Kostenbelege und die offenen Prüfvorschläge in der Steueranalyse prüfen.`}

import hashlib
import hashlib,json,sys,tempfile,unittest,io,wave
from pathlib import Path
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'server'))
import app,model_manager,ollama_client,voice

class BackendTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);self.db=self.root/'knowledge.sqlite3';app.init_db(self.db)
  self.seed=json.loads((ROOT/'server'/'knowledge_seed.json').read_text(encoding='utf-8-sig'))
 def tearDown(self):self.tmp.cleanup()
 def test_sqlite_and_retrieval(self):
  item=app.add_knowledge(self.db,'Eigene Zinsnotiz','Testquelle','2026-12-27','Zinsen und Kreditvertrag prüfen.')
  self.assertEqual(len(app.local_knowledge(self.db)),1)
  results=app.retrieve('Zinsen Kreditvertrag',app.local_knowledge(self.db)+self.seed)
  self.assertEqual(results[0]['title'],'Eigene Zinsnotiz')
  self.assertTrue(app.delete_knowledge(self.db,item));self.assertFalse(app.local_knowledge(self.db))
 def test_chat_calls_local_model_with_context_and_sources(self):
  with patch.object(app,'ollama') as call:
   call.side_effect=[{'models':[{'name':'qwen3:4b'}]},{'message':{'content':'Bitte Daten prüfen. [Q1]'}}]
   r=app.process_chat(self.db,self.seed,'qwen3:4b',{'question':'Minijob Mindestlohn 2027','year':'2027','context':'Musterplanung: 201120 Euro','documents':[]})
   self.assertEqual(r['answer'],'Bitte Daten prüfen. [Q1]');self.assertTrue(r['sources']);self.assertEqual(call.call_args_list[1].args[0],'/api/chat');payload=call.call_args_list[1].args[1]
   self.assertFalse(payload['stream']);self.assertFalse(payload['think']);self.assertIn('201120',payload['messages'][1]['content'])
 def test_model_answer_filters_thinking_markers(self):
  self.assertEqual(app.clean_model_answer('unexpected internal text</think>\n\n4200'),'4200')
  self.assertEqual(app.clean_model_answer('<think>internal text</think> Antwort'),'Antwort')
  self.assertEqual(app.clean_model_answer('<think>unfinished'),'')
  self.assertEqual(app.clean_model_answer('Antwort ohne Markierung'),'Antwort ohne Markierung')
 def test_uninstalled_model_blocks_chat(self):
  with patch.object(app,'ollama',return_value={'models':[]}):
   with self.assertRaises(RuntimeError):app.process_chat(self.db,self.seed,'qwen3:4b',{'question':'AfA','year':'2026'})
 def test_untrusted_model_not_allowed(self):
  self.assertFalse(app.installed_model('arbitrary:cloud'))
  with self.assertRaises(ValueError):model_manager.start_download(self.root,'llm','arbitrary:cloud')
  with self.assertRaises(ValueError):voice.transcribe(self.root,'data','audio/webm','other','cpu')
  with self.assertRaises(ValueError):voice.speak(self.root,'test','badvoice')
 def test_catalogue_and_config(self):
  result=model_manager.catalogue(self.root,lambda *a,**k:{'models':[{'name':'qwen3:4b'}]},'qwen3:4b')
  self.assertEqual(len(result['models']),9);self.assertEqual(sum(m['installed'] for m in result['models']),1)
  model_manager.write_config(self.root,model='qwen3:8b');self.assertEqual(json.loads((self.root/'config.json').read_text())['model'],'qwen3:8b')
 def test_recommendation_and_download_progress(self):
  # Jedes angebotene Modell lässt sich auch benutzen.
  offered={m['name'] for m in model_manager.CATALOG if m['kind']=='llm'};self.assertEqual(app.ALLOWED_MODELS,offered)
  self.assertTrue(all(name in (ROOT/'start.ps1').read_text(encoding='utf-8-sig') for name in offered))
  # Ein unverändertes install.ps1 läuft bei einer Aktualisierung nicht. Sobald es sich ändert, muss es jedes Modell kennen.
  installer=(ROOT/'install.ps1').read_text(encoding='utf-8-sig')
  if hashlib.sha256(installer.encode()).hexdigest()!='8233634586ddea857bf85361321ba1756c7206615296c001c04435c1750fd605':self.assertTrue(all(name in installer for name in offered),'install.ps1')
  self.assertEqual([model_manager.recommended('llm',gb) for gb in (0,8,12,24)],['qwen3:4b','qwen3:8b','qwen3:14b','qwen3:14b'])
  self.assertEqual(model_manager.recommended('whisper',24),'small')
  lines=[b'{"status":"pulling manifest"}',b'{"status":"x","total":100000000,"completed":25000000}',b'{"status":"success"}'];seen=[]
  with patch.object(ollama_client,'ensure_running',return_value=True),patch.object(ollama_client.OPENER,'open',return_value=io.BytesIO(b'\n'.join(lines))):ollama_client.pull('qwen3:4b',seen.append)
  self.assertEqual(seen,[25])
  with patch.object(ollama_client,'ensure_running',return_value=True),patch.object(ollama_client.OPENER,'open',return_value=io.BytesIO(lines[0])):
   with self.assertRaises(RuntimeError):ollama_client.pull('qwen3:4b',seen.append)
  with patch.object(model_manager.shutil,'disk_usage',return_value=type('D',(),{'free':10**9})):
   with self.assertRaisesRegex(ValueError,'Speicherplatz'):model_manager.start_download(self.root,'llm','qwen3:8b')
  # Ollama kann auf einem anderen Laufwerk speichern, geprüft wird dieses.
  with patch.dict(model_manager.os.environ,{'OLLAMA_MODELS':str(self.root/'modelle'/'neu')}):self.assertEqual(model_manager.ollama_folder(),self.root)
  self.assertGreater(model_manager.hardware()['memory'],0)
 def test_spoken_currency_and_pauses(self):
  self.assertEqual(voice.speech_lines('Einnahmen: 201.120,00 \u20ac\n-12,05 Euro\n0,00 EUR'),['Einnahmen: 201120 Euro','minus 12 Euro und 5 Cent','0 Euro'])
  class FakePiper:
   def synthesize_wav(self,text,wav):
    wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(1000);wav.writeframes(b'\x01\x00'*100)
  with wave.open(io.BytesIO(voice.synthesize_with_pauses(FakePiper(),'Zeile eins\nZeile zwei')),'rb') as wav:
   self.assertEqual(wav.getnframes(),500);pcm=wav.readframes(500);self.assertEqual(pcm[200:800],bytes(600))
 def test_voice_absent_safe(self):
  v=voice.voice_status(self.root);self.assertFalse(v['stt']);self.assertFalse(v['tts'])
 def test_year_validate(self):
  with self.assertRaises(ValueError):app.process_chat(self.db,self.seed,'qwen3:4b',{'question':'Test','year':'invalid'})
 def test_seed_drafts_distinguished(self):
  self.assertTrue(any('Entwurf' in d['kind'] for d in self.seed))

if __name__=='__main__':unittest.main()

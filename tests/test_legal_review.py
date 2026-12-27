import sys,unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import app
from legal_review import screen_text,compare_assessment
from legal_monitor import parse_source,SOURCES

class LegalReviewTests(unittest.TestCase):
 def test_text_evidence(self):
  source='BFH IX R 12/24. Gebäudeabschreibung nach § 7 EStG. Schuldzinsen für Vermietung. Rechtsbehelfsbelehrung und Vorbehalt der Nachprüfung.'
  r=screen_text(source);self.assertIn('IX R 12/24',r['case_ids']);self.assertIn('§ 7 EStG',r['citations']);self.assertTrue(any(x['topic']=='Gebäudeabschreibung (AfA)' for x in r['signals']));self.assertTrue(any(x['label']=='Vorbehalt der Nachprüfung' for x in r['flags']));self.assertNotIn('deadline',r)
 def test_feed_preview(self):
  raw=b'<rss><channel><item><title>Schuldzinsen</title><link>https://www.bundesfinanzhof.de/de/test/</link><description><![CDATA[<p>Vermietung</p><script>hidden</script>]]></description></item></channel></rss>'
  r=parse_source('rss',SOURCES['bfh'][1],raw)[0];self.assertEqual(r['preview'],'Vermietung');self.assertTrue(r['signals'])
 def test_assessment_partial_and_signed(self):
  p={'year':'2026','confirmed':True,'text':'Vorläufigkeit und Rechtsbehelfsbelehrung','rows':[{'field':'rental','expected':1000,'assessed':1200},{'field':'afa','expected':500,'assessed':None},{'field':'balance','expected':-100,'assessed':-120}]}
  r=compare_assessment(p);self.assertEqual(r['differences'],2);self.assertEqual(r['incomplete'],1);self.assertEqual(r['rows'][2]['difference'],-20);self.assertNotIn('total',r)
  for bad in [{**p,'confirmed':False},{**p,'year':'2026-01-01'},{**p,'rows':p['rows']+[p['rows'][0]]}]:
   with self.assertRaises(ValueError):compare_assessment(bad)
 def test_explanation_uses_local_text_only(self):
  with patch.object(app,'installed_model',return_value=True),patch.object(app,'ollama',return_value={'message':{'content':'Ungeprüfte Zusammenfassung'}}) as f:
   r=app.explain_legal_text('qwen3:4b',{'title':'Öffentliches Testurteil','text':'§ 7 EStG, Gebäudeabschreibung'});self.assertEqual(f.call_args.args[0],'/api/chat');self.assertIn('Gebäudeabschreibung',f.call_args.args[1]['messages'][1]['content']);self.assertEqual(r['model'],'qwen3:4b');self.assertNotIn('tools',f.call_args.args[1])

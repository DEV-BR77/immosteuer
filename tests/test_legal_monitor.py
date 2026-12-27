import tempfile,unittest,sys,threading,time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from legal_monitor import LegalMonitor,parse_source,SOURCES,fetch,digest
RSS=b'<rss version="2.0"><channel><item><title>Musterveroeffentlichung</title><link>https://www.bundesfinanzhof.de/de/test/</link><pubDate>Testdatum</pubDate><description>Text</description></item></channel></rss>'
STATUTE=b'<html><body><div class="jnnorm"><div class="jnhtml">'+b'Muster Gesetzestext. '*12+b'</div></div></body></html>'
BG=b'<html><body><a href="/test">BGBl. 2026 I Nr. 1 Mustergesetz</a></body></html>'
class MonitorTests(unittest.TestCase):
    def test_parser(self):
        self.assertEqual(len(parse_source('rss',SOURCES['bfh'][1],RSS)),1)
        self.assertEqual(len(parse_source('statute',SOURCES['estg-6'][1],STATUTE)),1)
        self.assertEqual(len(parse_source('publication',SOURCES['bgbl'][1],BG)),1)
        with self.assertRaises(ValueError):parse_source('statute',SOURCES['estg-6'][1],b'<html>Access denied</html>')
        with self.assertRaises(ValueError):fetch('https://example.com/private')
    def test_opt_in_and_review(self):
        with tempfile.TemporaryDirectory() as d:
            seen=[];version=['first']
            def fake(url):
                seen.append(url);kind=next(v[2] for v in SOURCES.values() if v[1]==url)
                if kind=='rss':return RSS
                if kind=='publication':return BG
                return STATUTE.replace(b'Muster',version[0].encode())
            m=LegalMonitor(Path(d)/'public.json',fake)
            with self.assertRaises(ValueError):m.request_check()
            self.assertEqual(seen,[])
            with self.assertRaises(ValueError):m.configure({'enabled':True,'days':7,'portfolio':'not allowed'})
            m.configure({'enabled':True,'days':7})
            for _ in range(100):
                if not m.status()['running']:break
                time.sleep(.025)
            s=m.status();self.assertEqual(len(seen),len(SOURCES));self.assertTrue(all(u in {v[1] for v in SOURCES.values()} for u in seen));self.assertEqual(len(s['items']),3)
            m.request_check()
            while m.status()['running']:time.sleep(.02)
            self.assertEqual(len(m.status()['items']),3)
            version[0]='second';m.request_check()
            while m.status()['running']:time.sleep(.02)
            s=m.status();self.assertGreater(len(s['items']),3);self.assertTrue(all(x['review']=='Offen' for x in s['items']))
            item=s['items'][0];m.review({'id':item['id'],'classification':'Entwurf','valid_from':'','valid_to':'','confirm':True})
            self.assertEqual(m.status()['items'][0]['review'],'Manuell eingeordnet')
            with self.assertRaises(ValueError):m.review({'id':item['id'],'classification':'Verkündet','valid_from':'','valid_to':'','confirm':True})
            m.configure({'enabled':False,'days':7})
            self.assertFalse(LegalMonitor(Path(d)/'public.json',fake).status()['enabled'])
    def test_errors_not_success(self):
        with tempfile.TemporaryDirectory() as d:
            def failed(url):raise OSError()
            m=LegalMonitor(Path(d)/'p.json',failed);m.configure({'enabled':True,'days':7})
            while m.status()['running']:time.sleep(.02)
            status=m.status();self.assertTrue(all('last_success' not in v for v in status['sources'].values()));self.assertFalse(status['items'])
if __name__=='__main__':unittest.main()

from unittest.mock import patch
import ssl,tempfile,unittest,sys,threading,time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from urllib.error import HTTPError,URLError
from legal_monitor import LegalMonitor,OfficialRedirect,parse_source,SOURCES,failure_reason,fetch,iso_date
from legal_review import rental_topics
RSS=b'<rss version="2.0"><channel><item><title>Musterveroeffentlichung</title><link>https://www.bundesfinanzhof.de/de/test/</link><pubDate>Testdatum</pubDate><description>Text</description></item></channel></rss>'
STATUTE=b'<html><body><div class="jnnorm"><div class="jnhtml">'+b'Muster Gesetzestext. '*12+b'</div></div></body></html>'
BG='<html><body><h3>BGBl. 2026 I Nr. 423 vom 23.12.2026</h3><a href="/bgbl/1/2026/423/VO.html">Gesetz zur Fortentwicklung des Wohngeldgesetzes</a><a href="/bgbl/1/2026/423/VO.html">Mehr</a></body></html>'.encode()
DECISIONS='''<table><tr><th>Aktenzeichen</th></tr>
<tr><td><a href="/de/entscheidung/entscheidungen-online/detail/STRE202610231/">IX R 1/25</a></td><td>V</td><td>IX. Senat</td><td>14.10.2026</td><td>17.12.2026</td><td><a href="/de/entscheidung/entscheidungen-online/detail/STRE202610231/">Verbilligte Vermietung einer Wohnung</a></td></tr></table>'''.encode()
def sample(url,statute=STATUTE):
    kind=next(v[2] for v in SOURCES.values() if v[1]==url)
    return {'rss':RSS,'publication':BG,'decisions':DECISIONS}.get(kind,statute)
def finish(monitor):
    while monitor.status()['running']:time.sleep(.02)
    return monitor.status()
class MonitorTests(unittest.TestCase):
    def test_missing_root_certificate_is_checked_by_windows(self):
        import legal_monitor
        import io
        url=SOURCES['bmf'][1]
        class Distrusts:
            def open(self,req,timeout=0):raise URLError(ssl.SSLCertVerificationError('unable to get local issuer certificate'))
        def security_check(req):raise HTTPError(req.full_url,503,'',None,io.BytesIO(b'<title>Security Check</title>'))
        saved=legal_monitor.OPENER,legal_monitor.windows_open
        try:
            legal_monitor.OPENER=Distrusts()
            legal_monitor.windows_open=lambda req:io.BytesIO(RSS)
            self.assertEqual(fetch(url),RSS)
            legal_monitor.windows_open=lambda req:None
            with self.assertRaises(URLError) as caught:fetch(url)
            self.assertIn('Sicherheitszertifikat',failure_reason(caught.exception))
            legal_monitor.windows_open=security_check
            with self.assertRaises(ValueError) as caught:fetch(url)
            self.assertEqual(str(caught.exception),legal_monitor.BROWSER_ONLY)
        finally:legal_monitor.OPENER,legal_monitor.windows_open=saved
    def test_decision(self):
        import legal_monitor
        url='https://www.bundesfinanzhof.de/de/entscheidung/entscheidungen-online/detail/STRE202620123/'
        page='<html><body class="x"><nav>Menü</nav><div class="m-decisions"><div class="m-article__header"><h1>Urteil vom 1.1.2026, IX R 1/25</h1><p>ECLI:DE:BFH:2026:U.010126.IXR1.25.0</p></div><div class="m-article__body"><p>1. Leitsatz</p><script>x()</script><p>'+'Text '*40+'</p></div></div></body></html>'
        with patch.object(legal_monitor,'read_page',return_value=page.encode()) as read:
            text=legal_monitor.fetch_decision(url)['text']
            self.assertIn('1. Leitsatz\n',text);self.assertNotIn('Menü',text);self.assertNotIn('x()',text)
            for bad in ('http'+url[5:],'https://example.com/STRE202620123',url+'?a=1',None):
                with self.assertRaises(ValueError):legal_monitor.fetch_decision(bad)
            self.assertEqual(read.call_count,1);read.return_value=b'<html>Security</html>'
            with self.assertRaises(ValueError):legal_monitor.fetch_decision(url)
    def test_parser(self):
        self.assertEqual(len(parse_source('rss',SOURCES['bfh'][1],RSS)),1)
        self.assertEqual(len(parse_source('statute',SOURCES['estg-6'][1],STATUTE)),1)
        self.assertEqual(len(parse_source('publication',SOURCES['bgbl'][1],BG)),1)
        with self.assertRaises(ValueError):parse_source('statute',SOURCES['estg-6'][1],b'<html>Access denied</html>')
        with self.assertRaises(ValueError):fetch('https://example.com/private')
    def test_opt_in_and_review(self):
        with tempfile.TemporaryDirectory() as d:
            seen=[];version=['first']
            def fake(url):seen.append(url);return sample(url,STATUTE.replace(b'Muster',version[0].encode()))
            m=LegalMonitor(Path(d)/'public.json',fake)
            with self.assertRaises(ValueError):m.request_check()
            self.assertEqual(seen,[])
            with self.assertRaises(ValueError):m.configure({'enabled':True,'days':7,'portfolio':'not allowed'})
            m.configure({'enabled':True,'days':7})
            for _ in range(100):
                if not m.status()['running']:break
                time.sleep(.025)
            s=m.status();self.assertEqual(len(seen),len(SOURCES));self.assertTrue(all(u in {v[1] for v in SOURCES.values()} for u in seen));self.assertEqual(len(s['items']),4)
            m.request_check()
            while m.status()['running']:time.sleep(.02)
            self.assertEqual(len(m.status()['items']),4)
            version[0]='second';m.request_check()
            while m.status()['running']:time.sleep(.02)
            s=m.status();self.assertGreater(len(s['items']),4);self.assertTrue(all(x['review']=='Offen' for x in s['items']))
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
    def test_real_page_formats(self):
        law=parse_source('publication',SOURCES['bgbl'][1],BG)
        self.assertEqual([(x['title'],x['reference'],x['published'],x['url']) for x in law],[('Gesetz zur Fortentwicklung des Wohngeldgesetzes','BGBl. 2026 I Nr. 423','2026-12-23','https://www.recht.bund.de/bgbl/1/2026/423/VO.html')])
        case=parse_source('decisions',SOURCES['bfh-urteile'][1],DECISIONS)
        self.assertEqual([(x['title'],x['reference'],x['published']) for x in case],[('Verbilligte Vermietung einer Wohnung','IX R 1/25','2026-12-17')])
        news=b'<rss xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>'+b'<item><title>Grundsteuer</title><link>https://www.bundesfinanzhof.de/de/a/</link><pubDate>Thu, 10 Dec 2026 10:57:00 +0100</pubDate><description></description><content:encoded>&lt;p&gt;Langer Text&lt;/p&gt;</content:encoded></item>'*2+b'</channel></rss>'
        items=parse_source('rss',SOURCES['bfh'][1],news)
        self.assertEqual([(x['published'],x['preview']) for x in items],[('2026-12-10','Langer Text')])
        for kind in ('rss','publication','decisions'):
            with self.assertRaises(ValueError):parse_source(kind,SOURCES['bfh'][1],b'<rss></rss>')
    def test_dates_and_reasons(self):
        self.assertEqual([iso_date(x) for x in ('1.2.2026','2026-12-23T10:00:00Z','31.02.2026','Testdatum','')],['2026-02-01','2026-12-23','','',''])
        self.assertIn('404',failure_reason(HTTPError('https://x',404,'',{},None)))
        self.assertIn('nicht rechtzeitig',failure_reason(TimeoutError()))
        self.assertIn('nicht rechtzeitig',failure_reason(URLError(TimeoutError())))
        self.assertIn('Zertifikat'.lower(),failure_reason(URLError(ssl.SSLCertVerificationError())).lower())
        self.assertIn('abgebrochen',failure_reason(ConnectionResetError()))
        self.assertEqual(failure_reason(URLError('x')),'Keine Verbindung zur Seite.')
    def test_security_check_is_not_bypassed(self):
        import io,legal_monitor
        class Blocked:
            def open(self,req,timeout):raise HTTPError(req.full_url,503,'x',{},io.BytesIO(b'<title>Security Check</title>'))
        before,legal_monitor.OPENER=legal_monitor.OPENER,Blocked()
        try:
            with self.assertRaisesRegex(ValueError,'keine automatischen Abfragen'):fetch(SOURCES['bmf'][1])
        finally:legal_monitor.OPENER=before
    def test_silent_host_is_asked_once(self):
        import urllib.error
        asked=[]
        def silent(url):asked.append(url);raise urllib.error.URLError('timed out')
        with tempfile.TemporaryDirectory() as d:
            m=LegalMonitor(Path(d)/'x.json',silent);m.state['enabled']=True;m.check()
            self.assertEqual(len(asked),len({u.split('/')[2] for u in asked}))
            self.assertTrue(all(x['reason']=='Keine Verbindung zur Seite.' for x in m.status()['sources'].values()))
            # Die Einstellung bleibt nach einem Neustart erhalten.
            self.assertTrue(LegalMonitor(Path(d)/'x.json',silent).status()['enabled'])
    def test_redirect_stays_official(self):
        with self.assertRaises(ValueError):OfficialRedirect().redirect_request(None,None,302,'',{},'https://example.com/')
        with self.assertRaises(ValueError):OfficialRedirect().redirect_request(None,None,302,'',{},'http://www.recht.bund.de/')
    def test_rental_topics(self):
        self.assertEqual(rental_topics('Bundesfinanzhof hält Hessisches Grundsteuergesetz für verfassungsgemäß'),['Grundsteuer'])
        self.assertEqual(rental_topics('Umsatzsteuer bei Prepaid-Guthaben','Die Wohnung wird nur einmal erwähnt.'),[])
    def test_seen_and_next_check(self):
        with tempfile.TemporaryDirectory() as d:
            broken=[True]
            def fake(url):
                if broken[0] and url==SOURCES['bmf'][1]:raise ValueError('Quelle zu groß.')
                return sample(url)
            m=LegalMonitor(Path(d)/'p.json',fake);self.assertFalse(m.due())
            m.configure({'enabled':True,'days':30});s=finish(m)
            self.assertEqual(s['sources']['bmf']['reason'],'Quelle zu groß.');self.assertFalse(m.due())
            m.state['last_attempt']='2026-01-01T00:00:00+00:00';self.assertTrue(m.due())
            broken[0]=False;m.request_check();s=finish(m);self.assertFalse(m.due())
            law=next(x for x in s['items'] if x['source']=='bfh-urteile');self.assertIn('Vermietung',law['topics'])
            m.mark_seen({'ids':[law['id']]})
            self.assertEqual([x['id'] for x in m.status()['items'] if x.get('seen')],[law['id']])
            before=m.state['last_attempt'];m.configure({'enabled':True,'days':7});self.assertEqual(m.state['last_attempt'],before)
            with self.assertRaises(ValueError):m.mark_seen({'ids':'alle'})
if __name__=='__main__':unittest.main()

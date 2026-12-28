"""Opt-in monitor of fixed public official sources. No portfolio data or model calls."""
from __future__ import annotations
from datetime import datetime, timezone
from html.parser import HTMLParser
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, build_opener, ProxyHandler, HTTPRedirectHandler
from xml.etree import ElementTree as ET
import hashlib, io, json, os, re, socket, ssl, subprocess, sys, threading, time
from legal_review import rental_topics, screen_text

SOURCES = {
    'bmf': ('BMF – Steuern', 'https://www.bundesfinanzministerium.de/SiteGlobals/Functions/RSSFeed/DE/Steuern/RSSSteuern.xml', 'rss'),
    'bfh': ('BFH – Pressemitteilungen', 'https://www.bundesfinanzhof.de/de/news.rss', 'rss'),
    'bfh-urteile': ('BFH – Entscheidungen', 'https://www.bundesfinanzhof.de/de/entscheidungen/entscheidungen-online/', 'decisions'),
    'bgbl': ('Bundesgesetzblatt', 'https://www.recht.bund.de/', 'publication'),
    **{f'estg-{p}': (f'EStG § {p}', f'https://www.gesetze-im-internet.de/estg/__{p}.html', 'statute') for p in ('4','6','7','7b','7g','7h','7i','9','10','11','11a','11b','12','15','21','23','32a','35a','40')},
    **{f'ao-{p}': (f'AO § {p}', f'https://www.gesetze-im-internet.de/ao_1977/__{p}.html', 'statute') for p in ('157','164','165','355')},
    'estdv-82b': ('EStDV § 82b', 'https://www.gesetze-im-internet.de/estdv_1955/__82b.html', 'statute'),
    **{f'ustg-{p}': (f'UStG § {p}', f'https://www.gesetze-im-internet.de/ustg_1980/__{p}.html', 'statute') for p in ('4','9','15','19')},
    'gewstg-9': ('GewStG § 9','https://www.gesetze-im-internet.de/gewstg/__9.html','statute'),
    **{f'grstg-{p}': (f'GrStG § {p}', f'https://www.gesetze-im-internet.de/grstg_1973/__{p}.html', 'statute') for p in ('33','34')},
    'grestg-1': ('GrEStG § 1', 'https://www.gesetze-im-internet.de/grestg_1983/__1.html', 'statute'),
    **{f'bgb-{p}': (f'BGB § {p}', f'https://www.gesetze-im-internet.de/bgb/__{p}.html', 'statute') for p in ('558','559')},
    'betrkv-2': ('BetrKV § 2', 'https://www.gesetze-im-internet.de/betrkv/__2.html', 'statute'),
    'heizkostenv-7': ('HeizkostenV § 7', 'https://www.gesetze-im-internet.de/heizkostenv/__7.html', 'statute')
}
# Für Menschen lesbare Seite, wenn die Quelle selbst eine Datei für Programme ist.
PAGES={'bmf':'https://www.bundesfinanzministerium.de/Web/DE/Themen/Steuern/_VollstaendigeListe/vollstaendige-liste.html','bfh':'https://www.bundesfinanzhof.de/'}
HOSTS={urlsplit(x[1]).hostname for x in SOURCES.values()}
MAX_BYTES=5_000_000
MAX_NEW=40 # je Quelle und Abruf; Quellen nennen die neuesten zuerst
BROWSER_ONLY='Diese Seite lässt keine automatischen Abfragen zu. Neue Meldungen liest du dort über den Link.'
KINDS={'Ungeklärt','Entwurf','Verkündet','Gerichtsentscheidung','Verwaltungsinformation','Nicht relevant'}

class OfficialRedirect(HTTPRedirectHandler):
    # Weiterleitungen nur innerhalb der festen amtlichen Adressen.
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        target=urlsplit(newurl)
        if target.scheme!='https' or target.hostname not in HOSTS or target.port not in (None,443):raise ValueError('Die Quelle leitet auf eine fremde Adresse weiter.')
        return super().redirect_request(req,fp,code,msg,headers,newurl)
OPENER=build_opener(ProxyHandler({}),OfficialRedirect())
def windows_open(req):
    """Holt die Seite über curl.exe aus Windows, das Zertifikate mit Windows selbst prüft.

    Windows kennt mehr Stammzertifikate als Python, weil es fehlende bei Microsoft nachschlägt. Die Prüfung bleibt vollständig:
    Lehnt Windows die Seite ab, liefert curl nichts und die Funktion gibt None zurück. Weiterleitungen folgt sie nicht."""
    curl=Path(os.environ.get('SystemRoot',r'C:\Windows'))/'System32'/'curl.exe'
    if sys.platform!='win32' or not curl.is_file():return None
    command=[str(curl),'--disable','--silent','--proto','=https','--noproxy','*','--max-time','20','--max-filesize',str(MAX_BYTES),'--write-out','%{stderr}%{http_code}']
    for name,value in req.header_items():command+=['--header',f'{name}: {value}']
    try:done=subprocess.run([*command,req.full_url],stdin=subprocess.DEVNULL,capture_output=True,timeout=30,creationflags=subprocess.CREATE_NO_WINDOW)
    except (OSError,subprocess.SubprocessError):return None
    if done.returncode:return None
    code=int(done.stderr.strip() or 0);body=io.BytesIO(done.stdout)
    if code!=200:raise HTTPError(req.full_url,code,'',None,body)
    return body
def open_checked(req):
    try:return OPENER.open(req,timeout=20)
    except HTTPError:raise
    except URLError as error:
        if not isinstance(error.reason,ssl.SSLCertVerificationError):raise
        res=windows_open(req)
        if res is None:raise
        return res
def now():return datetime.now(timezone.utc).isoformat()
def digest(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
def clean(s):return ' '.join((s or '').split())
def public_url(base,value):
    u=urljoin(base,value or '')
    p=urlsplit(u)
    if p.scheme!='https' or p.hostname not in HOSTS or p.username or p.password or p.port not in (None,443):return base
    return u[:2000]
def iso_date(value):
    m=re.search(r'\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b',value or '')
    try:
        if m:return datetime(int(m[3]),int(m[2]),int(m[1])).date().isoformat()
        if re.match(r'\d{4}-\d{2}-\d{2}',value or ''):return datetime.fromisoformat(value[:10]).date().isoformat()
        return parsedate_to_datetime(value).date().isoformat()
    except (TypeError,ValueError,IndexError):return ''
def failure_reason(error):
    if isinstance(error,HTTPError) and error.code in (403,429,503):return f'Die Seite nimmt gerade keine Abfragen an (Fehler {error.code}).'
    if isinstance(error,HTTPError):return f'Die Seite antwortet mit Fehler {error.code}.'
    cause=error.reason if isinstance(error,URLError) else error
    if isinstance(cause,ssl.SSLCertVerificationError):return 'Das Sicherheitszertifikat der Seite ließ sich auf diesem Rechner nicht prüfen.'
    if isinstance(cause,TimeoutError):return 'Die Seite hat nicht rechtzeitig geantwortet.'
    if isinstance(cause,socket.gaierror):return 'Die Adresse der Seite wurde nicht gefunden. Besteht eine Internetverbindung?'
    if isinstance(cause,ConnectionError):return 'Die Seite hat die Verbindung abgebrochen.'
    if isinstance(error,(TimeoutError,URLError,OSError)):return 'Keine Verbindung zur Seite.'
    if isinstance(error,ET.ParseError):return 'Die Seite liefert kein lesbares Format.'
    return str(error)[:200] if isinstance(error,ValueError) and str(error) else 'Die Seite ließ sich nicht lesen.'
def fetch(url):
    if url not in {x[1] for x in SOURCES.values()}:raise ValueError('Quelle nicht freigegeben.')
    return read_page(url)
def read_page(url):
    req=Request(url,headers={'User-Agent':'ImmoSteuer-Rechtsmonitor/1.0','Accept':'application/rss+xml, application/xml, text/html'})
    try:res=open_checked(req)
    except HTTPError as error:
        # Eine Sicherheitsabfrage für Menschen wird nicht umgangen. Die Oberfläche verweist auf die Seite selbst.
        if b'Security Check' in error.read(2000):raise ValueError(BROWSER_ONLY) from None
        raise
    with res:
        raw=res.read(MAX_BYTES+1)
        if len(raw)>MAX_BYTES:raise ValueError('Quelle zu groß.')
        return raw

class VisibleText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.stack=[];self.statute=[];self.all=[];self.link=None;self.links=[];self.rows=[];self.row=None
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if tag in ('area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'):return
        self.stack.append((tag,attrs.get('class','')))
        if tag=='a':self.link=[attrs.get('href',''),[]]
        if tag=='tr':self.row={'text':[],'links':[]};self.rows.append(self.row)
    def handle_endtag(self,tag):
        if tag=='a' and self.link:
            found=(self.link[0],clean(' '.join(self.link[1])));self.links.append(found);self.link=None
            if self.row:self.row['links'].append(found)
        if tag=='tr':self.row=None
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0]==tag:
                self.stack=self.stack[:i];break
    def handle_data(self,text):
        if any(t in ('script','style','noscript') for t,c in self.stack):return
        self.all.append(text)
        if self.row:self.row['text'].append(text)
        if any('jnhtml' in c.split() or 'jnnorm' in c.split() for t,c in self.stack):self.statute.append(text)
        if self.link:self.link[1].append(text)
class DecisionText(VisibleText):
    """Only the article of a decision page, one paragraph per line."""
    PARTS={'m-article__header','m-article__intro','m-article__body'}
    def __init__(self):super().__init__();self.parts=[];self.decision=False
    def handle_starttag(self,tag,attrs):
        super().handle_starttag(tag,attrs)
        if 'm-decisions' in (dict(attrs).get('class') or '').split():self.decision=True
        if tag in ('p','h1','h2','h3','li','br'):self.parts.append('\n')
    def handle_data(self,text):
        super().handle_data(text)
        if not any(t in ('script','style','noscript') for t,_ in self.stack) and any(self.PARTS&set((c or '').split()) for _,c in self.stack):self.parts.append(text.replace('\n',' '))
DECISION_URL=re.compile(r'https://www\.bundesfinanzhof\.de/de/entscheidung(?:en)?/entscheidungen-online/detail/STRE\d{9}/?')
def fetch_decision(url):
    """Loads the text of one BFH decision after a click. The text is only shown for reading, it never changes a rule."""
    if not isinstance(url,str) or not DECISION_URL.fullmatch(url):raise ValueError('Bitte den Link zu einer einzelnen Entscheidung des Bundesfinanzhofs angeben.')
    try:raw=read_page(url)
    except OSError as error:raise ValueError(failure_reason(error)) from None
    parser=DecisionText();parser.feed(raw.decode('utf-8','replace'));parser.close()
    text='\n'.join(line for line in map(clean,''.join(parser.parts).splitlines()) if line)
    if not parser.decision or 'ECLI:DE:BFH:' not in text or not 100<=len(text)<=120000:raise ValueError('Der Text ließ sich nicht sicher lesen. Öffne das Original und kopiere den Abschnitt von Hand.')
    return {'text':text,'url':url}
def local_name(node):return node.tag.rsplit('}',1)[-1] if isinstance(node.tag,str) else ''
def entry(title,url,published,preview,version,reference=''):
    return {'title':title,'url':url,'published':published,'version':version,'preview':preview,'reference':reference,'signals':screen_text(title+' '+preview,'preview')['signals']}
def parse_source(kind,url,raw):
    if kind=='rss':
        if b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper():raise ValueError('Unzulässiges XML.')
        out=[];seen=set()
        for item in ET.fromstring(raw).iter():
            if local_name(item) not in ('item','entry'):continue
            field=lambda *names:next((c for n in names for c in item if local_name(c)==n),None)
            text=lambda *names:clean(getattr(field(*names),'text',''))
            title=text('title')[:500];anchor=field('link');link=public_url(url,text('link') or (anchor.get('href','') if anchor is not None else ''))
            if not title or link in seen:continue
            seen.add(link);stamp=text('pubDate','date','updated','published')
            body=text('encoded') or text('description','summary','content')
            plain=VisibleText();plain.feed(body);preview=clean(' '.join(plain.all))[:6000]
            out.append(entry(title,link,iso_date(stamp),preview,digest(title+'|'+link+'|'+stamp+'|'+body[:16000])))
        if not out:raise ValueError('Die Quelle enthält gerade keine Meldungen.')
        return out[:100]
    parser=VisibleText();parser.feed(raw.decode('utf-8','replace'))
    if kind=='statute':
        text=clean(' '.join(parser.statute))
        if len(text)<100:raise ValueError('Gesetzestext konnte nicht eindeutig erkannt werden.')
        return [{'title':'Gesetzestext – Änderung zur fachlichen Prüfung','url':url,'published':'','version':digest(text),'preview':text[:2000],'signals':screen_text(text[:120000],'preview')['signals']}]
    if kind=='decisions':
        out=[]
        for row in parser.rows:
            links=[(public_url(url,href),title) for href,title in row['links'] if re.search(r'/entscheidungen-online/detail/STRE\d+',href)]
            title=max((t for _,t in links),key=len,default='')
            if not title:continue
            text=clean(' '.join(row['text']));case=re.search(r'\b[IVX]+\s+[A-Z]{1,2}\s+\d+/\d{2}\b',text)
            # Die Zeile nennt Entscheidung und Veröffentlichung. Die Veröffentlichung ist immer das spätere Datum.
            published=max(map(iso_date,re.findall(r'\d{2}\.\d{2}\.\d{4}',text)),default='')
            out.append(entry(title[:500],links[0][0],published,'',digest(links[0][0]),case.group(0) if case else ''))
        if not out:raise ValueError('Die Liste der Entscheidungen ist anders aufgebaut als erwartet.')
        return out[:100]
    laws={};page=clean(' '.join(parser.all))
    for href,title in parser.links:
        m=re.search(r'/bgbl/([12])/(\d{4})/(\d+[a-z]?)(?:/|$)',urlsplit(public_url(url,href)).path)
        if m and not title.startswith('BGBl') and len(title)>len(laws.get(m.groups(),('',''))[1]):laws[m.groups()]=(public_url(url,href),title)
    out=[]
    for (part,year,number),(link,title) in laws.items():
        reference=f"BGBl. {year} {'I' if part=='1' else 'II'} Nr. {number}"
        date=re.search(re.escape(reference)+r'\s+vom\s+(\d{1,2}\.\d{1,2}\.\d{4})',page)
        out.append(entry(title[:500],link,iso_date(date.group(1)) if date else '','',digest(link),reference))
    if not out:raise ValueError('Die Liste der Gesetze ist anders aufgebaut als erwartet.')
    return out[:100]

class LegalMonitor:
    def __init__(self,path:Path,fetcher=fetch):
        self.path=path;self.fetcher=fetcher;self.lock=threading.RLock();self.running=False;self.stop_event=threading.Event()
        self.state={'enabled':False,'days':7,'last_attempt':None,'sources':{},'items':[]}
        if path.exists():
            try:
                loaded=json.loads(path.read_text(encoding='utf-8'))
                if isinstance(loaded,dict):self.state.update(loaded)
            except (OSError,ValueError):pass
    def persist(self):
        self.path.parent.mkdir(parents=True,exist_ok=True)
        tmp=self.path.with_suffix('.tmp')
        tmp.write_text(json.dumps(self.state,ensure_ascii=False),encoding='utf-8')
        os.replace(tmp,self.path)
    def status(self):
        with self.lock:
            state=json.loads(json.dumps(self.state))
            state['running']=self.running
            # Bei jedem Abruf neu bestimmt, damit bessere Suchwörter auch für ältere Meldungen gelten.
            for item in state['items']:item['topics']=rental_topics(item['title'],item.get('preview',''))
            state['catalogue']=[{'id':k,'name':v[0],'url':PAGES.get(k,v[1]),'kind':v[2]} for k,v in SOURCES.items()]
            return state
    def configure(self,body):
        if set(body)!={'enabled','days'} or type(body['enabled']) is not bool or type(body['days']) is not int or not 1<=body['days']<=30:raise ValueError('Abstand von 1 bis 30 Tagen erforderlich.')
        with self.lock:
            switched_on=body['enabled'] and not self.state['enabled']
            self.state.update(body);self.persist()
        if switched_on:self.request_check()
        return self.status()
    def request_check(self):
        with self.lock:
            if not self.state['enabled']:raise ValueError('Bitte zuerst die Suche nach neuen Meldungen einschalten.')
            if self.running:return self.status()
            self.running=True
            self.state['last_attempt']=now()
            try:self.persist()
            except OSError:self.running=False;raise
            threading.Thread(target=self.check,name='legal-monitor-fetch',daemon=True).start()
        return self.status()
    def check(self):
        unreachable={}
        try:
            for sid,(name,url,kind) in SOURCES.items():
                with self.lock:
                    if not self.state['enabled'] or self.stop_event.is_set():break
                host=urlsplit(url).hostname
                try:
                    # Antwortet eine Adresse gar nicht, nicht bei jedem Paragrafen erneut warten.
                    if host in unreachable:raise unreachable[host]
                    entries=parse_source(kind,url,self.fetcher(url))
                except Exception as error:
                    if isinstance(error,OSError) and not isinstance(error,HTTPError):unreachable[host]=error
                    with self.lock:
                        row=self.state['sources'].setdefault(sid,{})
                        row.update({'status':'Fehlgeschlagen','reason':failure_reason(error),'attempt':now()});self.persist()
                    continue
                with self.lock:
                    row=self.state['sources'].setdefault(sid,{})
                    versions=list(row.get('versions',[]))
                    known=set(versions);baseline=not row.get('last_success')
                    for e in entries[:MAX_NEW]:
                        if e['version'] not in known and not(kind=='statute' and baseline):
                            key=digest(sid+'|'+e['version'])
                            self.state['items'].append({**e,'id':key,'source':sid,'source_name':name,'kind':kind,'found':now(),'review':'Offen','classification':'Ungeklärt','valid_from':'','valid_to':''})
                        if e['version'] not in known:versions.append(e['version']);known.add(e['version'])
                    row.update({'status':'Erfolgreich','reason':'','attempt':now(),'last_success':now(),'versions':versions[-500:]})
                    self.state['items']=self.state['items'][-500:]
                    self.persist()
        finally:
            with self.lock:self.running=False
    def review(self,body):
        # Legal metadata only; no personal information or arbitrary notes.
        if set(body)!={'id','classification','valid_from','valid_to','confirm'} or body['confirm'] is not True:raise ValueError('Prüfung ausdrücklich bestätigen.')
        code=body['classification'];a=body['valid_from'];b=body['valid_to']
        if code not in KINDS or not isinstance(a,str) or not isinstance(b,str):raise ValueError('Ungültiger Prüfstatus.')
        for d in (a,b):
            if d:
                try:datetime.strptime(d,'%Y-%m-%d')
                except ValueError:raise ValueError('Gültigkeitsdatum ungültig.') from None
        if a and b and b<a:raise ValueError('Gültigkeitsende vor Beginn.')
        if code=='Verkündet' and not a:raise ValueError('Inkrafttreten anhand Originalquelle bestätigen.')
        if code=='Ungeklärt':raise ValueError('Ungeklärter Eintrag bleibt offen.')
        with self.lock:
            entry=next((x for x in self.state['items'] if x['id']==body['id']),None)
            if not entry:raise ValueError('Unbekannter Eintrag.')
            entry.update({'classification':code,'valid_from':a,'valid_to':b,'review':'Manuell eingeordnet','reviewed_at':now()})
            self.persist();return self.status()
    def mark_seen(self,body):
        if set(body)!={'ids'} or not isinstance(body['ids'],list) or len(body['ids'])>500:raise ValueError('Ungültige Meldungen.')
        with self.lock:
            for item in self.state['items']:
                if item['id'] in body['ids']:item['seen']=item.get('seen') or now()
            self.persist();return self.status()
    def due(self):
        with self.lock:
            last,sources=self.state.get('last_attempt'),self.state['sources']
            if not self.state['enabled']:return False
            if not last or not set(SOURCES)<=set(sources):return True
            # Nach einem Fehler am nächsten Tag noch einmal versuchen, sonst im gewählten Abstand.
            days=1 if any(sources[k].get('status')!='Erfolgreich' for k in SOURCES) else self.state['days']
            try:return (datetime.now(timezone.utc)-datetime.fromisoformat(last)).total_seconds()>=days*86400
            except ValueError:return True
    def start(self):
        def loop():
            while not self.stop_event.is_set():
                if self.due():
                    try:self.request_check()
                    except Exception:pass
                self.stop_event.wait(60)
        threading.Thread(target=loop,name='legal-monitor-scheduler',daemon=True).start()
    def stop(self):self.stop_event.set()

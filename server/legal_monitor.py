"""Opt-in monitor of fixed public official sources. No portfolio data or model calls."""
from __future__ import annotations
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, build_opener, ProxyHandler, HTTPRedirectHandler
from xml.etree import ElementTree as ET
import hashlib, json, os, re, threading, time
from legal_review import screen_text

SOURCES = {
    'bmf': ('BMF – Steuern', 'https://www.bundesfinanzministerium.de/SiteGlobals/Functions/RSSFeed/DE/Steuern/RSSSteuern.xml', 'rss'),
    'bfh': ('BFH – Entscheidungen', 'https://www.bundesfinanzhof.de/de/precedent.rss', 'rss'),
    'bgbl': ('Bundesgesetzblatt – Veröffentlichungen', 'https://recht.bund.de/', 'publication'),
    **{f'estg-{p}': (f'EStG § {p}', f'https://www.gesetze-im-internet.de/estg/__{p}.html', 'statute') for p in ('4','6','7','7g','9','10','12','21','32a','35a','40')},
    **{f'ao-{p}': (f'AO § {p}', f'https://www.gesetze-im-internet.de/ao_1977/__{p}.html', 'statute') for p in ('157','164','165','355')},
    'ustg-15': ('UStG § 15', 'https://www.gesetze-im-internet.de/ustg_1980/__15.html','statute'),
    'gewstg-9': ('GewStG § 9','https://www.gesetze-im-internet.de/gewstg/__9.html','statute')
}
HOSTS={urlsplit(x[1]).hostname for x in SOURCES.values()}
MAX_BYTES=2_000_000
KINDS={'Ungeklärt','Entwurf','Verkündet','Gerichtsentscheidung','Verwaltungsinformation','Nicht relevant'}

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*a,**kw): return None
OPENER=build_opener(ProxyHandler({}),NoRedirect())
def now():return datetime.now(timezone.utc).isoformat()
def digest(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
def clean(s):return ' '.join((s or '').split())
def public_url(base,value):
    u=urljoin(base,value or '')
    p=urlsplit(u)
    if p.scheme!='https' or p.hostname not in HOSTS or p.username or p.password or p.port not in (None,443):return base
    return u[:2000]
def fetch(url):
    if url not in {x[1] for x in SOURCES.values()}:raise ValueError('Quelle nicht freigegeben.')
    req=Request(url,headers={'User-Agent':'ImmoSteuer-Rechtsmonitor/1.0','Accept':'application/rss+xml, application/xml, text/html'})
    with OPENER.open(req,timeout=12) as res:
        raw=res.read(MAX_BYTES+1)
        if len(raw)>MAX_BYTES:raise ValueError('Quelle zu groß.')
        return raw

class VisibleText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.stack=[];self.statute=[];self.all=[];self.link=None;self.links=[]
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if tag in ('area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'):return
        self.stack.append((tag,attrs.get('class','')))
        if tag=='a':self.link=[attrs.get('href',''),[]]
    def handle_endtag(self,tag):
        if tag=='a' and self.link:
            self.links.append((self.link[0],clean(' '.join(self.link[1]))));self.link=None
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0]==tag:
                self.stack=self.stack[:i];break
    def handle_data(self,text):
        if any(t in ('script','style','noscript') for t,c in self.stack):return
        self.all.append(text)
        if any('jnhtml' in c.split() or 'jnnorm' in c.split() for t,c in self.stack):self.statute.append(text)
        if self.link:self.link[1].append(text)
def parse_source(kind,url,raw):
    if kind=='rss':
        if b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper():raise ValueError('Unzulässiges XML.')
        root=ET.fromstring(raw);out=[]
        for item in root.findall('.//item')[:100]:
            title=clean(item.findtext('title'))[:500];link=public_url(url,item.findtext('link') or '')
            stamp=clean(item.findtext('pubDate'))[:150]
            # Version includes the public description without storing HTML or executing it.
            version=digest(title+'|'+link+'|'+stamp+'|'+clean(item.findtext('description'))[:16000])
            if title:
                plain=VisibleText();plain.feed(item.findtext('description') or '');preview=clean(' '.join(plain.all))[:2000];out.append({'title':title,'url':link,'published':stamp,'version':version,'preview':preview,'signals':screen_text(title+' '+preview,'preview')['signals']})
        if not out:raise ValueError('RSS enthält keine lesbaren Einträge.')
        return out
    parser=VisibleText();parser.feed(raw.decode('utf-8','replace'))
    if kind=='statute':
        text=clean(' '.join(parser.statute))
        if len(text)<100:raise ValueError('Gesetzestext konnte nicht eindeutig erkannt werden.')
        return [{'title':'Gesetzestext – Änderung zur fachlichen Prüfung','url':url,'published':'','version':digest(text),'preview':text[:2000],'signals':screen_text(text[:120000],'preview')['signals']}]
    out=[]
    for href,title in parser.links:
        if re.search(r'BGBl\.?\s*20\d{2}\s+[IVX]+\s+Nr\.',title,re.I):
            link=public_url(url,href)
            if link==url:continue
            out.append({'title':title[:500],'url':link,'published':'','version':digest(link+'|'+title),'preview':'','signals':screen_text(title,'preview')['signals']})
    if not out:raise ValueError('Veröffentlichungen im Seitenformat nicht erkannt.')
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
            state['catalogue']=[{'id':k,'name':v[0],'url':v[1],'kind':v[2]} for k,v in SOURCES.items()]
            return state
    def configure(self,body):
        if set(body)!={'enabled','days'} or type(body['enabled']) is not bool or type(body['days']) is not int or not 1<=body['days']<=30:raise ValueError('Intervall 1–30 Tage; Online-Abruf ausdrücklich aktivieren.')
        with self.lock:
            self.state.update(body);self.persist()
        if body['enabled']:self.request_check()
        return self.status()
    def request_check(self):
        with self.lock:
            if not self.state['enabled']:raise ValueError('Öffentlichen Online-Abruf zuerst aktivieren.')
            if self.running:return self.status()
            self.running=True
            self.state['last_attempt']=now()
            try:self.persist()
            except OSError:self.running=False;raise
            threading.Thread(target=self.check,name='legal-monitor-fetch',daemon=True).start()
        return self.status()
    def check(self):
        try:
            for sid,(name,url,kind) in SOURCES.items():
                with self.lock:
                    if not self.state['enabled'] or self.stop_event.is_set():break
                try:entries=parse_source(kind,url,self.fetcher(url))
                except Exception:
                    with self.lock:
                        row=self.state['sources'].setdefault(sid,{})
                        row.update({'status':'Abruf oder Format fehlgeschlagen','attempt':now()});self.persist()
                    continue
                with self.lock:
                    row=self.state['sources'].setdefault(sid,{})
                    versions=list(row.get('versions',[]))
                    known=set(versions);baseline=not row.get('last_success')
                    for e in entries:
                        if e['version'] not in known and not(kind=='statute' and baseline):
                            key=digest(sid+'|'+e['version'])
                            self.state['items'].append({**e,'id':key,'source':sid,'source_name':name,'kind':kind,'found':now(),'review':'Offen','classification':'Ungeklärt','valid_from':'','valid_to':''})
                        if e['version'] not in known:versions.append(e['version']);known.add(e['version'])
                    row.update({'status':'Erfolgreich','attempt':now(),'last_success':now(),'versions':versions[-500:]})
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
    def start(self):
        def loop():
            while not self.stop_event.is_set():
                with self.lock:
                    last=self.state.get('last_attempt');due=not last
                    if last:
                        try:due=(datetime.now(timezone.utc)-datetime.fromisoformat(last)).total_seconds()>=self.state['days']*86400
                        except ValueError:due=True
                    enabled=self.state['enabled']
                if enabled and due:
                    try:self.request_check()
                    except Exception:pass
                self.stop_event.wait(60)
        threading.Thread(target=loop,name='legal-monitor-scheduler',daemon=True).start()
    def stop(self):self.stop_event.set()

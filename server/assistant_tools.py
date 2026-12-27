"""Allowlisted, deterministic LLM tools. Never execute arbitrary SQL or write business data."""
from __future__ import annotations
from decimal import Decimal, ROUND_HALF_UP, InvalidOperation
import re

LIMIT=10_000
KINDS={'Einnahme','Ausgabe'}
YEAR_RULES={'2024':(538,12.41),'2025':(556,12.82),'2026':(603,13.90),'2027':(633,14.60)}

def text(x, cap=300):return x.strip()[:cap] if isinstance(x,str) else ''
def money(x):
    if isinstance(x,bool):raise ValueError('Numerischer Betrag erforderlich.')
    try:
        v=Decimal(str(x));
        if not v.is_finite() or v<0 or v>Decimal('1000000000'):raise ValueError('Betrag außerhalb zulässiger Grenzen.')
        return v.quantize(Decimal('.01'),rounding=ROUND_HALF_UP)
    except (InvalidOperation,TypeError):raise ValueError('Numerischer Betrag erforderlich.') from None

def pct(x):
    v=money(x)
    if v>100:raise ValueError('Prozentsatz muss zwischen 0 und 100 liegen.')
    return v/100

def number(x):return float(x.quantize(Decimal('.01'),rounding=ROUND_HALF_UP))
def year_of(x,default):
    y=str(x or default)
    if not re.fullmatch(r'20\d\d',y):raise ValueError('Ungültiges Steuerjahr.')
    return y

def schema(name,description,props,required=()):
    return {'type':'function','function':{'name':name,'description':description,'parameters':{'type':'object','properties':props,'required':list(required),'additionalProperties':False}}}
S={'type':'string'};N={'type':'number','minimum':0};Y={'type':'string','description':'Steuerjahr im Format JJJJ'}
TOOLS=[
 schema('portfolio_summary','Berechnet bestätigte Buchungssummen und separat geplante Einnahmen pro Jahr/Objekt/Wohnung; Zahlungssaldo ist kein Gewinn.',{'year':Y,'object':{'type':'string','description':'Eindeutiger Objektname oder ID; leer für alle'},'unit':S,'sort_by':{'type':'string','enum':['income','cost','balance','name']}}),
 schema('list_transactions','Sucht erfasste Buchungen; geplante Zahlungen separat gekennzeichnet. Keine Änderung.',{'year':Y,'object':S,'unit':S,'month':{'type':'integer','minimum':1,'maximum':12},'kind':{'type':'string','enum':['Einnahme','Ausgabe']},'query':S}),
 schema('search_documents','Sucht nur freigegebene Dokumentmetadaten und optional semantische Auszüge; öffnet keine Dateien.',{'query':S,'object':S,'type':S},['query']),
 schema('tax_findings','Liest die automatisch berechneten Prüfergebnisse des aktuell gewählten Steuerjahrs aus.',{'topic':S}),
 schema('calculate_staff','Rechnet ein ausdrücklich angegebenes Personal-Szenario. Fehlende Angaben erfragen, keine Werte erfinden. Steuereffekt nur Modell.',{'year':Y,'gross_monthly':N,'employer_rate':N,'employee_rate':N,'tax_rate':N,'extra_annual':N,'saved_annual':N,'monthly_hours':N},['gross_monthly','employer_rate','employee_rate','tax_rate','extra_annual','saved_annual','monthly_hours']),
 schema('compare_tax_structure','Vergleicht zwei vom Nutzer vorgegebene effektive Steuerquoten anhand verifizierter bzw. ausdrücklich hypothetischer Einnahmen, Kosten und AfA. Kein Rechtsformwechsel.',{'income':N,'cost':N,'afa':N,'private_rate':N,'trade_rate':N,'switch_cost':N},['income','cost','afa','private_rate','trade_rate','switch_cost']),
 schema('prepare_rental_letter','Bereitet ausschließlich einen sichtbaren Vorschlag zum Öffnen des Mietdokument-Editors vor. Nie eine Mahnung senden, Rückstand behaupten oder Miete erhöhen.',{'type':{'type':'string','enum':['Mahnung','Mietanpassung','Zahlungsvereinbarung']},'object':S,'unit':S},['type','object','unit'])]
TOOL_NAMES={x['function']['name'] for x in TOOLS}

class ToolContext:
    def __init__(self, snapshot, default_year, semantic_search=None):
        self.default_year=default_year;self.semantic_search=semantic_search;self.proposals=[]
        self.enabled=isinstance(snapshot,dict) and snapshot.get('enabled') is True
        self.objects=[];self.entries=[];self.docs=[];self.findings=[];self.complete=False;self.demo=False
        if not self.enabled:return
        self.complete=snapshot.get('complete') is True;self.demo=snapshot.get('demo') is True
        for key,maxlen in [('objects',1000),('entries',LIMIT),('docs',2000),('findings',100)]:
            value=snapshot.get(key,[])
            if not isinstance(value,list) or len(value)>maxlen or any(not isinstance(x,dict) for x in value):raise ValueError('Ungültiger oder zu großer Daten-Snapshot: '+key)
        seen=set()
        for o in snapshot.get('objects',[]):
            oid=text(o.get('id'),100);name=text(o.get('name'))
            if not oid or not name or oid in seen:raise ValueError('Ungültiges Objekt im Snapshot.')
            seen.add(oid);units=o.get('units',[])
            if not isinstance(units,list) or len(units)>1000:raise ValueError('Ungültige Einheiten.')
            self.objects.append({'id':oid,'name':name,'units':[text(u,100) for u in units if text(u,100)]})
        for e in snapshot.get('entries',[]):
            d=text(e.get('date'),10);kind=e.get('kind')
            if not re.fullmatch(r'20\d\d-\d\d-\d\d',d) or kind not in KINDS:raise ValueError('Ungültige Buchung im Snapshot.')
            self.entries.append({'date':d,'object':text(e.get('object'),100),'unit':text(e.get('unit'),100),'kind':kind,'category':text(e.get('category')),'label':text(e.get('label')),'amount':money(e.get('amount')),'planned':e.get('planned') is True,'docId':text(e.get('docId'),100)})
        for d in snapshot.get('docs',[]):
            self.docs.append({k:text(d.get(k),300 if k in ('title','fields') else 100) for k in ('id','title','type','object','date','fields')})
        for f in snapshot.get('findings',[]):
            self.findings.append({k:text(f.get(k),2000) for k in ('title','status','finding','action','model','missing','source')})

    def obj(self, value):
        value=text(value).casefold()
        if not value:return None
        exact=[o for o in self.objects if value in (o['id'].casefold(),o['name'].casefold())]
        if len(exact)==1:return exact[0]
        matches=[o for o in self.objects if value in o['name'].casefold()]
        if len(matches)==1:return matches[0]
        raise ValueError('Objekt nicht eindeutig gefunden. Bitte genauen Objektnamen nennen.')

    def _entries(self,args):
        y=year_of(args.get('year'),self.default_year);obj=self.obj(args.get('object'))
        unit=text(args.get('unit'),100)
        if unit and (not obj or unit.casefold() not in [u.casefold() for u in obj['units']]):raise ValueError('Wohnung nur mit eindeutigem Objekt angeben.')
        month=args.get('month')
        if month is not None and (isinstance(month,bool) or not isinstance(month,int) or not 1<=month<=12):raise ValueError('Monat muss 1 bis 12 sein.')
        kind=args.get('kind')
        if kind is not None and kind not in KINDS:raise ValueError('Unbekannte Buchungsart.')
        q=text(args.get('query')).casefold()
        rows=[e for e in self.entries if e['date'].startswith(y) and (not obj or e['object']==obj['id']) and (not unit or e['unit'].casefold()==unit.casefold()) and (month is None or e['date'][5:7]==f'{month:02}') and (not kind or e['kind']==kind) and (not q or q in (e['category']+' '+e['label']).casefold())]
        return y,obj,unit,rows

    @staticmethod
    def totals(rows):
        sums={}
        for p,flag in [('actual',False),('planned',True)]:
            inc=sum((x['amount'] for x in rows if x['kind']=='Einnahme' and x['planned']==flag),Decimal(0));cost=sum((x['amount'] for x in rows if x['kind']=='Ausgabe' and x['planned']==flag),Decimal(0))
            sums[p]={'income':number(inc),'recorded_cost':number(cost),'cash_balance':number(inc-cost),'count':sum(x['planned']==flag for x in rows)}
        return sums

    def execute(self,name,args):
        if name not in TOOL_NAMES:raise ValueError('Funktion nicht freigegeben.')
        if not isinstance(args,dict):raise ValueError('Ungültige Funktionsargumente.')
        spec=next(x['function']['parameters'] for x in TOOLS if x['function']['name']==name)
        if set(args)-set(spec['properties']) or any(k not in args for k in spec['required']):raise ValueError('Unzulässige oder fehlende Funktionsargumente.')
        for key,value in args.items():
            rule=spec['properties'][key];typ=rule['type']
            valid=(isinstance(value,str) and len(value)<=300) if typ=='string' else (isinstance(value,int) and not isinstance(value,bool)) if typ=='integer' else (isinstance(value,(int,float)) and not isinstance(value,bool))
            if not valid or ('enum' in rule and value not in rule['enum']):raise ValueError('Ungültiger Argumenttyp: '+key)
        if name not in ('calculate_staff','compare_tax_structure') and not self.enabled:raise ValueError('App-Daten nicht freigegeben. Kontextfreigabe aktivieren.')
        if name=='portfolio_summary':
            y,obj,unit,rows=self._entries(args);groups=[]
            for o in ([obj] if obj else self.objects):
                group=[e for e in rows if e['object']==o['id']];groups.append({'object':o['name'],**self.totals(group)})
            if not obj:
                group=[e for e in rows if not any(o['id']==e['object'] for o in self.objects)]
                if group:groups.append({'object':'Übergreifend / nicht zugeordnet',**self.totals(group)})
            sort=args.get('sort_by','name')
            if sort not in ('name','income','cost','balance'):raise ValueError('Ungültige Sortierung.')
            groups.sort(key=lambda g:g['object'] if sort=='name' else g['actual'][{'income':'income','cost':'recorded_cost','balance':'cash_balance'}[sort]],reverse=sort!='name')
            return {'year':y,'object':obj['name'] if obj else 'Gesamtportfolio','unit':unit,'snapshot_complete':self.complete,'demo':self.demo,'totals':self.totals(rows),'objects':groups[:30],'more_objects':max(0,len(groups)-30),'note':'Erfasste Ausgaben können unvollständig sein. Keine steuerliche Gewinnberechnung; Planung ist kein Ist-Zahlungseingang.'}
        if name=='list_transactions':
            y,obj,unit,rows=self._entries(args);rows=sorted(rows,key=lambda x:x['date'],reverse=True)
            out=[{**e,'amount':number(e['amount']),'object':next((o['name'] for o in self.objects if o['id']==e['object']),'Übergreifend')} for e in rows[:30]]
            return {'year':y,'count':len(rows),'totals':self.totals(rows),'transactions':out,'truncated':len(rows)>30,'snapshot_complete':self.complete,'note':'Nur erfasste Daten; Planung separat.'}
        if name=='search_documents':
            q=text(args.get('query'),300).casefold();obj=self.obj(args.get('object'));typ=text(args.get('type')).casefold()
            rows=[d for d in self.docs if (not q or q in ' '.join(d.values()).casefold()) and (not obj or d['object']==obj['id']) and (not typ or typ==d['type'].casefold())]
            return {'count':len(rows),'documents':rows[:25],'truncated':len(rows)>25,'snapshot_complete':self.complete,'note':'Metadatensuche. Semantische Textquellen werden separat im Quellenkontext bereitgestellt.'}
        if name=='tax_findings':
            q=text(args.get('topic')).casefold();return {'year':self.default_year,'findings':[f for f in self.findings if not q or q in (f['title']+' '+f['finding']).casefold()][:15],'note':'Prüfergebnisse sind Hinweise, keine bestätigten Einsparungen.'}
        if name=='calculate_staff':
            y=year_of(args.get('year'),self.default_year);w=money(args['gross_monthly']);ag=pct(args['employer_rate']);employee=pct(args['employee_rate']);tax=pct(args['tax_rate']);extra=money(args['extra_annual']);saved=money(args['saved_annual']);hours=money(args['monthly_hours']);gross=w*12;cost=gross*(1+ag)+extra;difference=cost-saved;tax_effect=difference*tax;hr=w/hours if hours else Decimal('0');rule=YEAR_RULES.get(y)
            return {'year':y,'gross_annual':number(gross),'annual_employer_cost':number(cost),'saved_external_cost':number(saved),'tax_effect_model':number(tax_effect),'extra_cost_after_model_tax':number(difference-tax_effect),'employee_net_model':number(gross*(1-employee)),'hourly_gross':number(hr),'minijob_limit':rule[0] if rule else None,'above_minijob_limit':bool(rule and w>Decimal(str(rule[0]))),'below_general_minimum_wage':bool(rule and hours and hr<Decimal(str(rule[1]))),'assumptions':args,'note':'Vereinfachte Modellrechnung; individuelle Abgaben, Arbeitsrecht und steuerliche Abzugsfähigkeit prüfen.'}
        if name=='compare_tax_structure':
            inc=money(args['income']);cost=money(args['cost']);afa=money(args['afa']);private=pct(args['private_rate']);trade=pct(args['trade_rate']);switch=money(args['switch_cost']);basis=inc-cost-afa;ta=max(Decimal(0),basis)*private;tb=max(Decimal(0),basis)*trade
            return {'model_tax_basis':number(basis),'private_cash_after_model_tax':number(inc-cost-ta),'trade_cash_after_model_tax':number(inc-cost-tb),'trade_minus_private_in_switch_year':number(ta-tb-switch),'assumptions':args,'note':'Rechenmodell, keine Einkommensteuer-Veranlagung oder Empfehlung. Wechselsteuern, Gewerbesteueranrechnung, stille Reserven separat prüfen.'}
        if name=='prepare_rental_letter':
            obj=self.obj(args['object']);unit=text(args['unit']);typ=args['type']
            if not obj or unit not in obj['units'] or typ not in ('Mahnung','Mietanpassung','Zahlungsvereinbarung'):raise ValueError('Dokumenttyp, eindeutiges Objekt und Wohnung erforderlich.')
            if len(self.proposals)>=3:raise ValueError('Maximal drei Entwurfsvorschläge pro Anfrage.')
            proposal={'action':'open_letter_editor','type':typ,'objectId':obj['id'],'objectName':obj['name'],'unit':unit};self.proposals.append(proposal)
            return {'proposal':proposal,'note':'Nur Editor vorbereiten. Keine Forderung, Mietänderung, Versendung oder Datenänderung ausgeführt. Nutzer prüft und bestätigt selbst.'}
        raise ValueError('Funktion nicht freigegeben.')

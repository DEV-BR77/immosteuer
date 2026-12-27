"""Read-only, bounded XLSX intake for the ImmoSteuer initial-data template."""
from __future__ import annotations
import base64, binascii, io, re, zipfile, posixpath
from datetime import datetime, timedelta
from decimal import Decimal, InvalidOperation
from xml.etree import ElementTree as ET

SCHEMA={
    'Vermieter':'Vermieter-ID|Typ|Name / Firma|Straße und Hausnummer|PLZ|Ort|E-Mail|Telefon|Steuernummer (optional)|USt-IdNr. (optional)',
    'Häuser':'Haus-ID|Vermieter-ID|Bezeichnung|Straße und Hausnummer|PLZ|Ort|Erwerbsdatum|Gebäudewert EUR|Grundstückswert EUR',
    'Wohnungen':'Wohnungs-ID|Haus-ID|Bezeichnung|Etage|Fläche m²|Zimmer|Kaltmiete EUR|Nebenkosten EUR',
    'Mieter':'Mieter-ID|Vorname|Nachname / Firma|E-Mail|Telefon|Korrespondenzadresse',
    'Mietverträge':'Vertrag-ID|Wohnungs-ID|Mietbeginn|Mietende (optional)|Kaltmiete EUR|Nebenkosten EUR|Kaution EUR',
    'Vertragspartner':'Vertrag-ID|Mieter-ID|Rolle',
    'Fahrzeuge':'Fahrzeug-ID|Vermieter-ID|Bezeichnung|Fahrzeugart|Kennzeichen (optional)|Anschaffungsdatum|Anschaffungskosten EUR|Bruttolistenpreis EUR|Nutzungsdauer Jahre|Einkünftebezogene Nutzung %',
    'Lieferanten':'Lieferanten-ID|Name / Firma|Straße und Hausnummer|PLZ|Ort|E-Mail|Telefon',
    'Buchungen':'Buchungs-ID|Zahlungsdatum|Haus-ID (optional)|Wohnungs-ID (optional)|Fahrzeug-ID (optional)|Art|Kategorie|Beschreibung|Betrag EUR|Lieferanten-ID (optional)|Belegreferenz (optional)'
}
N={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
REL='{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'
def read_xml(z,name):
    b=z.read(name)
    if b'<!DOCTYPE' in b.upper() or b'<!ENTITY' in b.upper():raise ValueError('Unzulässiges XML.')
    return ET.fromstring(b)
def col_index(value):
    m=re.fullmatch(r'([A-Z]{1,3})[1-9][0-9]*',value or '')
    if not m:raise ValueError('Ungültige Zellreferenz.')
    k=0
    for ch in m[1]:k=k*26+ord(ch)-64
    return k-1
def read_rows(z,path,strings,width):
    result=[]
    root=read_xml(z,path)
    for row in root.findall('m:sheetData/m:row',N):
        if len(result)>10001:raise ValueError('Maximal 10.000 Zeilen je Reiter.')
        vals=['']*width
        for c in row.findall('m:c',N):
            n=col_index(c.get('r'))
            if c.find('m:f',N) is not None:raise ValueError('Formeln sind in Importtabellen nicht erlaubt.')
            t=c.get('t');v=c.findtext('m:v',default='',namespaces=N)
            if t=='inlineStr':v=''.join(x.text or '' for x in c.findall('.//m:t',N))
            elif t=='s':v=strings[int(v)]
            elif t in ('e','b'):raise ValueError('Fehler- oder Wahrheitswert im Import.')
            if len(v)>1000:raise ValueError('Maximal 1000 Zeichen pro Zelle.')
            if n>=width:
                if v.strip():raise ValueError('Unerwartete Spalte.')
            else:vals[n]=v.strip()
        if any(vals):result.append((row.get('r','?'),vals))
    return result
def as_date(v,offset=False):
    if not v:return ''
    try:
        if re.fullmatch(r'\d{4}-\d{2}-\d{2}',v):return datetime.strptime(v,'%Y-%m-%d').date().isoformat()
        serial=Decimal(v)
        if serial!=serial.to_integral_value() or not 1<=serial<=100000:raise ValueError()
        return ((datetime(1904,1,1) if offset else datetime(1899,12,30))+timedelta(days=int(serial))).date().isoformat()
    except (InvalidOperation,ValueError,OverflowError):raise ValueError('Ungültiges Datum: JJJJ-MM-TT oder Excel-Datum.')
def numeric(v):
    if not v:return None
    try:
        d=Decimal(v)
        if not d.is_finite() or not 0<=d<=1000000000:raise ValueError()
        return float(d)
    except (InvalidOperation,ValueError):raise ValueError('Ungültige positive Zahl.')
def parse_workbook(encoded):
    if not isinstance(encoded,str) or len(encoded)>10_000_000:raise ValueError('XLSX zu groß.')
    try:raw=base64.b64decode(encoded,validate=True)
    except binascii.Error:raise ValueError('Ungültiges Dateiformat.') from None
    try:
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            infos=z.infolist()
            if len(infos)>500 or sum(x.file_size for x in infos)>50_000_000:raise ValueError('Arbeitsmappe zu groß.')
            if len({x.filename for x in infos})!=len(infos) or any(x.filename.startswith('/') or '..' in x.filename.split('/') or 'vbaProject' in x.filename or 'externalLinks' in x.filename for x in infos):raise ValueError('Unzulässige XLSX-Struktur.')
            book=read_xml(z,'xl/workbook.xml')
            props=book.find('m:workbookPr',N);offset=props is not None and props.get('date1904') in ('1','true')
            rels={x.get('Id'):x.get('Target') for x in read_xml(z,'xl/_rels/workbook.xml.rels') if x.get('TargetMode')!='External'}
            strings=[]
            if 'xl/sharedStrings.xml' in z.namelist():
                strings=[''.join(t.text or '' for t in x.findall('.//m:t',N)) for x in read_xml(z,'xl/sharedStrings.xml').findall('m:si',N)]
            sheets={}
            for sh in book.findall('m:sheets/m:sheet',N):
                name=sh.get('name')
                if name=='Anleitung':continue
                if name not in SCHEMA:raise ValueError('Unbekannter Reiter: '+name)
                if name in sheets:raise ValueError('Doppelter Reiter.')
                target=rels[sh.get(REL)]
                path=posixpath.normpath(target.lstrip('/') if target.startswith('/') else posixpath.join('xl',target))
                if not path.startswith('xl/worksheets/'):raise ValueError('Ungültiges Tabellenziel.')
                headers=SCHEMA[name].split('|')
                rows=read_rows(z,path,strings,len(headers))
                if not rows or rows[0][0]!='1' or rows[0][1]!=headers:raise ValueError('Spaltenüberschriften stimmen nicht: '+name)
                sheets[name]=[]
                for no,values in rows[1:]:
                    record=dict(zip(headers,values))
                    try:
                        for k,v in record.items():
                            if 'datum' in k.lower() or k.startswith(('Mietbeginn','Mietende')):record[k]=as_date(v,offset)
                            elif ' EUR' in k or k in ('Fläche m²','Zimmer','Nutzungsdauer Jahre','Einkünftebezogene Nutzung %'):record[k]=numeric(v)
                    except ValueError as e:raise ValueError(f'{name}, Zeile {no}: {e}') from None
                    sheets[name].append(record)
            if set(sheets)!=set(SCHEMA):raise ValueError('Die Arbeitsmappe muss alle Vorlagenreiter enthalten.')
    except (zipfile.BadZipFile,ET.ParseError,KeyError,IndexError,TypeError):raise ValueError('Beschädigte oder nicht unterstützte XLSX-Datei.') from None
    validate(sheets)
    return sheets
def validate(s):
    ids={}
    for name in SCHEMA:
        primary=SCHEMA[name].split('|')[0]
        if name=='Vertragspartner':continue
        keys=[r[primary] for r in s[name]]
        if any(not re.fullmatch(r'[A-Za-z0-9_-]{1,64}',k) for k in keys) or len(set(keys))!=len(keys):raise ValueError(name+': IDs fehlen, sind ungültig oder doppelt.')
        ids[name]=set(keys)
    def ref(name,row,key,table,optional=False):
        if not row[key] and optional:return
        if row[key] not in ids[table]:raise ValueError(f'{name}, {next(iter(row.values()))}: {key} „{row[key]}“ gibt es im Reiter {table} nicht.' if row[key] else f'{name}, {next(iter(row.values()))}: {key} fehlt.')
    for row in s['Häuser']:ref('Häuser',row,'Vermieter-ID','Vermieter')
    for row in s['Wohnungen']:ref('Wohnungen',row,'Haus-ID','Häuser')
    for row in s['Mietverträge']:
        ref('Mietverträge',row,'Wohnungs-ID','Wohnungen')
        if not row['Mietbeginn'] or row['Mietende (optional)'] and row['Mietende (optional)']<row['Mietbeginn']:raise ValueError('Ungültiger Mietzeitraum.')
    pairs=set()
    for row in s['Vertragspartner']:
        ref('Vertragspartner',row,'Vertrag-ID','Mietverträge');ref('Vertragspartner',row,'Mieter-ID','Mieter')
        pair=(row['Vertrag-ID'],row['Mieter-ID'])
        if pair in pairs:raise ValueError('Doppelter Vertragspartner.')
        pairs.add(pair)
    for row in s['Fahrzeuge']:
        ref('Fahrzeuge',row,'Vermieter-ID','Vermieter')
        if not row['Anschaffungsdatum'] or row['Anschaffungskosten EUR'] is None or not row['Nutzungsdauer Jahre'] or row['Einkünftebezogene Nutzung %'] is None or row['Einkünftebezogene Nutzung %']>100:raise ValueError('Fahrzeugdaten unvollständig oder ungültig.')
    unit_house={r['Wohnungs-ID']:r['Haus-ID'] for r in s['Wohnungen']}
    for row in s['Buchungen']:
        for key,table in [('Haus-ID (optional)','Häuser'),('Wohnungs-ID (optional)','Wohnungen'),('Fahrzeug-ID (optional)','Fahrzeuge'),('Lieferanten-ID (optional)','Lieferanten')]:ref('Buchungen',row,key,table,True)
        if row['Wohnungs-ID (optional)'] and row['Haus-ID (optional)'] and unit_house[row['Wohnungs-ID (optional)']]!=row['Haus-ID (optional)']:raise ValueError('Wohnungs- und Haus-ID widersprechen sich.')
        if row['Art'] not in ('Einnahme','Ausgabe') or row['Betrag EUR'] is None or not row['Zahlungsdatum']:raise ValueError('Buchung: Art, Datum und Betrag erforderlich.')
    for name,key in [('Vermieter','Name / Firma'),('Häuser','Bezeichnung'),('Wohnungen','Bezeichnung'),('Mieter','Nachname / Firma'),('Fahrzeuge','Bezeichnung'),('Lieferanten','Name / Firma')]:
        if any(not r[key] for r in s[name]):raise ValueError(name+': '+key+' fehlt.')

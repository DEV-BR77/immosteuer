"""Deterministic legal screening and confirmed assessment comparison, not legal advice."""
from decimal import Decimal as D
import re
from tax_core import decimal, num

TOPICS={
 'Vermietung & Einkunftsart':r'vermiet|verpacht|anlage\s*v\b|§\s*21\b|gewerblich',
 'Gebäudeabschreibung (AfA)':r'abschreib|nutzungsdauer|gebäudewert|anschaffungskosten|\bafa\b|§\s*7\b',
 'Finanzierung & Schuldzinsen':r'schuldzins|darlehen|finanzierung|zinsen',
 'Reparatur & Modernisierung':r'erhaltungsaufwand|modernisier|herstellungskosten|instandsetz',
 'Fahrzeug & Fahrten':r'fahrzeug|fahrtenbuch|dienstwagen|kraftfahrzeug|privatnutzung',
 'Personal & Fremdleistungen':r'minijob|arbeitsverhältnis|arbeitslohn|arbeitgeber|sozialversicher',
 'Private Entnahmen & Sonderausgaben':r'sonderausgab|vorsorge|kinderbetreuung|krankenversicher|pflegeversicher|privatentnahme',
 'Investitionen & § 7g':r'investitionsabzugsbetrag|sonderabschreibung|§\s*7g\b',
 'Umsatzsteuer & E-Rechnung':r'umsatzsteuer|vorsteuer|e-rechnung|ustg',
 'Gewerbesteuer & Strukturwechsel':r'gewerbesteuer|gewerbesteuerkürzung|rechtsformwechsel|gewstg',
 'Steuerbescheide & Verfahren':r'steuerbescheid|rechtsbehelf|einspruch|nachprüfung|vorläufig|festsetzungsfrist',
}
# Woran eine Meldung für Vermieter erkennbar ist. Nur ein Suchwort, keine Aussage zur Rechtslage.
RENTAL_TOPICS={
 'Vermietung':r'vermiet|verpacht|einkunftserzielungsabsicht|§\s*21\b[^.]{0,20}estg',
 'Mieter und Mietrecht':r'mietrecht|mietpreis|mieterhöh|mietspiegel|mietverh|wohnraum|betriebskosten|heizkosten|kündigungsschutz',
 'Haus und Grundstück':r'grundstück|immobili|gebäude|wohnung|eigenheim',
 'Grundsteuer':r'grundsteuer',
 'Kauf und Verkauf':r'grunderwerb|privates veräußerungsgeschäft|private veräußerungsgeschäfte|spekulationsfrist|gewerbliche[rn]? grundstückshandel',
 'Abschreibung und Reparaturen':r'gebäude-?afa|absetzung(?:en)? für abnutzung|restnutzungsdauer|anschaffungsnah|erhaltungsaufw|denkmal|§\s*7b\b|§\s*7[hi]\b',
}
def rental_topics(title,text=''):
    # Im Titel reicht ein Treffer. Im Text braucht es zwei, sonst zählt jede beiläufige Erwähnung.
    return [name for name,pattern in RENTAL_TOPICS.items() if re.search(pattern,title,re.I) or len(re.findall(pattern,text,re.I))>1]

ASSESSMENT_FIELDS={
 'rental':'Einkünfte Vermietung/Verpachtung','trade':'Einkünfte Gewerbebetrieb','employment':'Einkünfte nichtselbstständige Arbeit','afa':'Gebäude-AfA','interest':'Schuldzinsen','special':'Sonderausgaben','taxable':'Zu versteuerndes Einkommen','tariff':'Tarifliche Einkommensteuer','assessed':'Festgesetzte Einkommensteuer','prepaid':'Angerechnete Zahlungen','balance':'Abrechnung (Nachzahlung + / Erstattung −)'}
FLAGS={'Rechtsbehelfsbelehrung':r'rechtsbehelfsbelehrung|einspruch','Vorbehalt der Nachprüfung':r'vorbehalt.{0,30}nachprüfung|§\s*164\b','Vorläufigkeit':r'vorläufig|§\s*165\b','Erläuterungen / Abweichungen':r'erläuterung|abweichung|nicht berücksichtigt','Änderung / Aufhebung':r'änderungsbescheid|geändert|aufgehoben'}

def evidence(text,pattern):
    m=re.search(pattern,text,re.I|re.S)
    if not m:return None
    a=max(0,m.start()-65);b=min(len(text),m.end()+90)
    return ' '.join(text[a:b].split())

def screen_text(text,level='full'):
    if not isinstance(text,str) or len(text)>120000:raise ValueError('Text bis 120.000 Zeichen erforderlich.')
    if level not in ('preview','full'):raise ValueError('Unbekannter Textumfang.')
    signals=[{'topic':topic,'excerpt':e} for topic,pat in TOPICS.items() if (e:=evidence(text,pat))]
    # Identifiers are verbatim text matches, never confirmation of legal status.
    citations=list(dict.fromkeys(m.group(0) for m in re.finditer(r'§{1,2}\s*\d+[a-z]?(?:\s*Abs\.?\s*\d+)?(?:\s*(?:EStG|AO|UStG|GewStG|FGO))?',text,re.I)))[:30]
    cases=list(dict.fromkeys(m.group(0) for m in re.finditer(r'\b(?:[IVX]{1,5}|[1-9]\d?)\s+[A-Z]{1,3}\s+\d{1,5}/\d{2,4}\b',text)))[:15]
    flags=[{'label':k,'excerpt':e} for k,p in FLAGS.items() if (e:=evidence(text,p))]
    return {'level':level,'signals':signals,'citations':citations,'case_ids':cases,'flags':flags,'note':'Textsignale, keine juristisch bestätigte Auslegung. Fundstellen, Geltungszeitraum, Rechtskraft, Sachverhalt und Übertragbarkeit am Original prüfen. Keine Fristberechnung.'}

def compare_assessment(body):
    if not isinstance(body,dict) or set(body)!={'year','rows','confirmed','text'} or body['confirmed'] is not True:raise ValueError('Zuordnung zum Veranlagungsjahr, geprüfte Werte und Bestätigung erforderlich.')
    y=str(body['year']);rows=body['rows'];text=body['text']
    if not re.fullmatch(r'20\d{2}',y) or not isinstance(rows,list) or len(rows)>len(ASSESSMENT_FIELDS):raise ValueError('Ungültiger Veranlagungszeitraum oder Wertebestand.')
    result=[];seen=set()
    for r in rows:
        if not isinstance(r,dict) or set(r)!={'field','expected','assessed'} or r['field'] not in ASSESSMENT_FIELDS or r['field'] in seen:raise ValueError('Ungültiges oder doppeltes Vergleichsfeld.')
        seen.add(r['field']);a=decimal(r['expected'],signed=True) if r['expected'] is not None else None;b=decimal(r['assessed'],signed=True) if r['assessed'] is not None else None
        if a is None and b is None:continue
        diff=b-a if a is not None and b is not None else None
        result.append({'field':r['field'],'label':ASSESSMENT_FIELDS[r['field']],'expected':num(a) if a is not None else None,'assessed':num(b) if b is not None else None,'difference':num(diff) if diff is not None else None,'status':'Wert fehlt' if diff is None else 'Abweichung' if diff else 'Gleich'})
    screening=screen_text(text)
    return {'year':y,'rows':result,'differences':sum(r['status']=='Abweichung' for r in result),'incomplete':sum(r['status']=='Wert fehlt' for r in result),'flags':screening['flags'],'note':'Erklärungs-/Sollwerte gegen bestätigte Bescheidwerte vergleichen. Beträge sind getrennte Größen; Differenzen werden nicht summiert. Kein festgestellter Fehler, kein Fristbeginn und keine Einspruchsempfehlung. Bekanntgabe und Rechtsbehelfsbelehrung im Original zeitnah prüfen.'}

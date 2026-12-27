"""Canonical, deterministic income-tax and scenario calculations (no IO, no AI).
All input values are explicit assumptions; legal classification is outside this module.
"""
from decimal import Decimal as D, ROUND_FLOOR, ROUND_HALF_UP, InvalidOperation

from pathlib import Path
import json

RULES=json.loads(Path(__file__).with_name('tax_rules.json').read_text(encoding='utf-8'))
VERSION=RULES['version']
BMF=RULES['sources']['tariff_2024_2025']
ESTG=RULES['sources']['tariff_2026']
TARIFFS=RULES['tariffs']
EMPLOYMENT_RULES={y:(v['limit'],str(v['min'])) for y,v in RULES['employment'].items()}

def decimal(value, *, signed=False):
    if isinstance(value,bool) or not isinstance(value,(int,float,str,D)) or isinstance(value,str) and not value.strip():raise ValueError('Betrag fehlt oder ist ungültig.')
    try:
        v=D(str(value))
        if not v.is_finite() or abs(v)>D('1000000000') or (v<0 and not signed):raise ValueError('Betrag außerhalb zulässiger Grenzen.')
        return v.quantize(D('.01'),rounding=ROUND_HALF_UP)
    except (InvalidOperation,TypeError):raise ValueError('Ungültiger numerischer Betrag.') from None

def num(v):return float(v.quantize(D('.01'),rounding=ROUND_HALF_UP))
def ratio(v):
    v=decimal(v)
    if v>100:raise ValueError('Prozentsatz muss zwischen 0 und 100 liegen.')
    return v/100

def _get(p,keys):
    if not isinstance(p,dict) or set(p)!=set(keys):raise ValueError('Genau die benötigten Modellparameter angeben.')
    return p

def staff_model(p):
    _get(p,('year','gross_monthly','employer_rate','employee_rate','tax_rate','extra_annual','saved_annual','monthly_hours'))
    y=str(p['year']);rule=EMPLOYMENT_RULES.get(y)
    if rule is None:raise ValueError('Steuerjahr nicht unterstützt.')
    w=decimal(p['gross_monthly']);ag=ratio(p['employer_rate']);employee=ratio(p['employee_rate']);tax=ratio(p['tax_rate']);extra=decimal(p['extra_annual']);saved=decimal(p['saved_annual']);hours=decimal(p['monthly_hours'])
    gross=w*12;cost=gross*(1+ag)+extra;difference=cost-saved;effect=difference*tax;hr=w/hours if hours else None
    return {'version':VERSION,'year':y,'gross_annual':num(gross),'annual_employer_cost':num(cost),'saved_external_cost':num(saved),'tax_effect_model':num(effect),'extra_cost_after_model_tax':num(difference-effect),'employee_net_model':num(gross*(1-employee)),'hourly_gross':num(hr) if hr is not None else None,'minijob_limit':rule[0],'above_minijob_limit':w>D(rule[0]),'below_general_minimum_wage':hr is not None and hr<D(rule[1]),'minimum_wage':float(rule[1]),'assumptions':p,'note':'Vereinfachte Modellrechnung; individuelle Abgaben, Arbeitsrecht und steuerliche Abzugsfähigkeit prüfen.'}

def structure_model(p):
    _get(p,('income','cost','afa','private_rate','trade_rate','switch_cost'))
    inc=decimal(p['income']);cost=decimal(p['cost']);afa=decimal(p['afa']);private=ratio(p['private_rate']);trade=ratio(p['trade_rate']);switch=decimal(p['switch_cost']);basis=inc-cost-afa
    ta=max(D(0),basis)*private;tb=max(D(0),basis)*trade
    return {'version':VERSION,'model_tax_basis':num(basis),'private_cash_after_model_tax':num(inc-cost-ta),'trade_cash_after_model_tax':num(inc-cost-tb),'trade_minus_private_in_switch_year':num(ta-tb-switch),'assumptions':p,'note':'Rechenmodell, keine Einkommensteuer-Veranlagung oder Empfehlung. Wechselsteuern, Gewerbesteueranrechnung, stille Reserven separat prüfen.'}

def _tariff(zve,tariff_year):
    basic,zone2,zone3,a,b,c,d,e=TARIFFS[tariff_year];x=max(D(0),zve).to_integral_value(rounding=ROUND_FLOOR)
    if x<=basic:return 0
    if x<=zone2:
        y=(x-basic)/10000;tax=(D(a)*y+1400)*y
    elif x<=zone3:
        z=(x-zone2)/10000;tax=(D(b)*z+2397)*z+D(c)
    elif x<=277825:tax=D('.42')*x-D(d)
    else:tax=D('.45')*x-D(e)
    return int(tax.to_integral_value(rounding=ROUND_FLOOR))

def income_model(p):
    _get(p,('year','assessment','employment','rental','trade','self_employment','other_regular','deductions','additional_deduction','tax_prepaid'))
    y=str(p['year']);tariff_year='2026' if y=='2027' else y
    if tariff_year not in TARIFFS:raise ValueError('Steuerjahr nicht unterstützt.')
    mode=p['assessment']
    if mode not in ('single','joint'):raise ValueError('Veranlagungsart nicht unterstützt.')
    # These are net *taxable income category amounts*, not gross salaries nor cash balances.
    types={k:decimal(p[k],signed=True) for k in ('employment','rental','trade','self_employment','other_regular')}
    deductions=decimal(p['deductions']);extra=decimal(p['additional_deduction']);prepaid=decimal(p['tax_prepaid']);total=sum(types.values(),D(0));base=max(D(0),total-deductions);alternative=max(D(0),base-extra)
    def tariff(amount):return 2*_tariff(amount/2,tariff_year) if mode=='joint' else _tariff(amount,tariff_year)
    before=tariff(base);after=tariff(alternative)
    return {'version':VERSION,'year':y,'tariff_year':tariff_year,'planning':y=='2027','assessment':mode,'income_types':{k:num(v) for k,v in types.items()},'sum_income_model':num(total),'deductions_model':num(deductions),'taxable_income_model':num(base),'tariff_tax':before,'tax_prepaid':num(prepaid),'tariff_minus_prepaid_model':num(D(before)-prepaid),'additional_deduction':num(extra),'alternative_taxable_income_model':num(alternative),'alternative_tariff_tax':after,'incremental_tax_difference':before-after,'source':BMF if y in ('2024','2025') else ESTG,'limitations':['Eingaben sind bereits steuerlich abgegrenzte Einkünfte, nicht Bruttolohn, Umsatz oder Zahlungssaldo.','Abzüge, Verlustverrechnung und Splitting-Berechtigung müssen zuvor geprüft sein. Keine doppelte Berücksichtigung.','Nur tarifliche Einkommensteuer; kein Soli, keine Kirchensteuer, kein Progressionsvorbehalt, keine Gewerbesteueranrechnung, keine besonderen Tarif-/Kapitalertragstatbestände oder Steuerermäßigungen.','Differenz nach Vorauszahlungen ist keine verbindliche Erstattung oder Nachzahlung.']+(['2027 als Planung mit Tarif 2026; künftige Gesetzesänderungen nicht unterstellt.'] if y=='2027' else [])}

def calculate(body):
    if not isinstance(body,dict):raise ValueError('Ungültiges Rechenmodell.')
    _get(body,('model','parameters'))
    model=body['model'];p=body['parameters']
    if model=='staff':return staff_model(p)
    if model=='structure':return structure_model(p)
    if model=='income':return income_model(p)
    if model=='scenarios':
        _get(p,('structure','staff'))
        return {'version':VERSION,'structure':structure_model(p['structure']),'staff':staff_model(p['staff'])}
    raise ValueError('Unbekanntes Rechenmodell.')

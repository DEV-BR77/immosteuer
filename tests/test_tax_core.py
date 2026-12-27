import sys,unittest
from pathlib import Path
from decimal import Decimal as D
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import tax_core as core
from assistant_tools import ToolContext

class TaxCoreTests(unittest.TestCase):
 def sample(self,**changes):
  return dict(year='2026',assessment='single',employment=45000,rental=16000,trade=0,self_employment=0,other_regular=0,deductions=6000,additional_deduction=1000,tax_prepaid=7000,**{})|changes
 def test_browser_catalogue_generated(self):
  from scripts.generate_tax_rules import generate, ROOT
  self.assertEqual((ROOT/'dist'/'tax-year-rules.js').read_text(encoding='utf-8'),generate())
 def test_browser_catalogue_served(self):
  import app,threading,urllib.request
  with app.ThreadingHTTPServer(('127.0.0.1',0),app.Handler) as server:
   worker=threading.Thread(target=server.serve_forever,daemon=True);worker.start()
   try:
    with urllib.request.urlopen(f'http://127.0.0.1:{server.server_port}/tax-year-rules.js',timeout=3) as r:self.assertIn(b'ImmoTaxYearRules',r.read())
   finally:server.shutdown();worker.join()
 def test_tariff_zones(self):
  # Published BMF table 2.5.2: basic allowance, end of first progression, linear zones.
  for y,basic,zone2,at_zone,at_100k in [('2024',11784,17005,991,31363),('2025',12096,17443,1015,31088),('2026',12348,17799,1034,30864)]:
   self.assertEqual(core._tariff(D(basic),y),0);self.assertEqual(core._tariff(D(zone2),y),at_zone);self.assertEqual(core._tariff(D(100000),y),at_100k)
   self.assertEqual(core._tariff(D(100000)+D('.99'),y),at_100k)
 def test_no_tax_below_allowance(self):
  self.assertEqual(core.income_model(self.sample(employment=12000,rental=0,deductions=0))['tariff_tax'],0)
 def test_combined_and_deduction(self):
  r=core.income_model(self.sample());self.assertEqual(r['sum_income_model'],61000);self.assertEqual(r['taxable_income_model'],55000);self.assertEqual(r['tariff_tax'],12347);self.assertEqual(r['tariff_minus_prepaid_model'],5347);self.assertGreater(r['incremental_tax_difference'],0);self.assertEqual(r['incremental_tax_difference'],r['tariff_tax']-r['alternative_tariff_tax'])
 def test_joint_and_negative_model(self):
  r=core.income_model(self.sample(assessment='joint',employment=80000,rental=0,deductions=0));self.assertEqual(r['tariff_tax'],14418)
  r=core.income_model(self.sample(rental=-16000));self.assertEqual(r['sum_income_model'],29000)
 def test_2027_explicit_planning(self):
  r=core.income_model(self.sample(year='2027'));self.assertTrue(r['planning']);self.assertEqual(r['tariff_year'],'2026')
 def test_invalid(self):
  for change in (dict(year='2028'),dict(assessment='unknown'),dict(deductions=-1),dict(employment=True),dict(additional_deduction=float('nan')),dict(tax_prepaid='')):
   with self.assertRaises(ValueError):core.income_model(self.sample(**change))
  bad=self.sample();del bad['rental']
  with self.assertRaises(ValueError):core.income_model(bad)
 def test_same_core_for_assistant_and_api(self):
  ctx=ToolContext({'enabled':False},'2026');p=self.sample();self.assertEqual(ctx.execute('calculate_income_tax',p),core.calculate({'model':'income','parameters':p}))
  p=dict(year='2026',gross_monthly=603,employer_rate=31.17,employee_rate=3.6,tax_rate=30,extra_annual=150,saved_annual=1500,monthly_hours=40)
  self.assertEqual(ctx.execute('calculate_staff',p),core.calculate({'model':'staff','parameters':p}))
  p=dict(income=100000,cost=30000,afa=10000,private_rate=30,trade_rate=32,switch_cost=1000)
  self.assertEqual(ctx.execute('compare_tax_structure',p),core.calculate({'model':'structure','parameters':p}))

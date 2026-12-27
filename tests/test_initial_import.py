import json
import base64, io, unittest, zipfile, sys
from pathlib import Path
from xml.etree import ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'server'))
from initial_import import parse_workbook, validate, SCHEMA, N
TEMPLATE=ROOT/'docs'/'ImmoSteuer-Stammdatenimport.xlsx'
def workbook(rows):
    out=io.BytesIO()
    with zipfile.ZipFile(TEMPLATE) as src,zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as dst:
        for i in src.infolist():
            b=src.read(i.filename)
            for name,data in rows.items():
                idx=list(SCHEMA).index(name)+2
                if i.filename!=f'xl/worksheets/sheet{idx}.xml':continue
                root=ET.fromstring(b); sd=root.find('m:sheetData',N)
                for n,vals in enumerate(data,2):
                    row=ET.SubElement(sd,'{'+N['m']+'}row',{'r':str(n)})
                    for j,v in enumerate(vals):
                        cell=ET.SubElement(row,'{'+N['m']+'}c',{'r':chr(65+j)+str(n),'t':'inlineStr'})
                        txt=ET.SubElement(ET.SubElement(cell,'{'+N['m']+'}is'),'{'+N['m']+'}t');txt.text=v
                b=ET.tostring(root,encoding='utf-8')
            dst.writestr(i.filename,b)
    return base64.b64encode(out.getvalue()).decode()
class ImportTests(unittest.TestCase):
    def test_blank(self):
        actual=parse_workbook(base64.b64encode(TEMPLATE.read_bytes()).decode())
        self.assertEqual(list(actual),list(SCHEMA))
        self.assertTrue(all(not v for v in actual.values()))
    def test_valid(self):
        data={'Vermieter':[['V-001','Privat','Mustervermieter']],'Häuser':[['H-001','V-001','Musterhaus']],'Wohnungen':[['W-001','H-001','WE 01','','50','2','500','100']],'Mieter':[['M-001','Max','Muster']],'Mietverträge':[['MV-001','W-001','2026-01-01','','500','100','1500']],'Vertragspartner':[['MV-001','M-001','Mieter']],'Fahrzeuge':[['F-001','V-001','Muster-Pkw','Pkw','','2025-12-01','40000','45000','6','70']],'Buchungen':[['B-001','2026-01-01','H-001','W-001','','Einnahme','Kaltmiete','Miete','500']]}
        result=parse_workbook(workbook(data))
        self.assertEqual(result['Buchungen'][0]['Betrag EUR'],500)
        self.assertEqual(result['Mietverträge'][0]['Mietbeginn'],'2026-01-01')
        self.assertEqual(result['Fahrzeuge'][0]['Einkünftebezogene Nutzung %'],70)
        data['Buchungen'][0][3]='W-999'
        with self.assertRaises(ValueError):parse_workbook(workbook(data))
    def test_duplicate(self):
        with self.assertRaises(ValueError):parse_workbook(workbook({'Mieter':[['M-001','A','B'],['M-001','C','D']]}))

    def test_shipped_files_can_be_imported(self):
        docs=Path(__file__).resolve().parents[1]/'docs'
        read=lambda name:parse_workbook(base64.b64encode((docs/name).read_bytes()).decode())
        self.assertFalse(any(read('ImmoSteuer-Stammdatenimport.xlsx').values()))
        # import-test.cjs works with this copy.
        expected=json.loads((Path(__file__).parent/'import-example.json').read_text(encoding='utf-8'))
        self.assertEqual(read('ImmoSteuer-Stammdatenimport-Beispiel.xlsx'),expected)

    def test_unknown_reference_names_the_row(self):
        rows=json.loads((Path(__file__).parent/'import-example.json').read_text(encoding='utf-8'))
        rows['Wohnungen'][1]['Haus-ID']='H-9'
        with self.assertRaisesRegex(ValueError,'Wohnungen, W-002: Haus-ID „H-9“'):validate(rows)


if __name__=='__main__':unittest.main()

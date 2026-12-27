import copy,sys,unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import app
from assistant_tools import ToolContext

class ToolTests(unittest.TestCase):
 def setUp(self):
  self.snapshot={'enabled':True,'complete':True,'demo':True,'objects':[{'id':'one','name':'Gartenstraße 3','units':['EG']}], 'entries':[{'date':'2026-01-01','kind':'Einnahme','object':'one','unit':'EG','amount':550},{'date':'2026-01-02','kind':'Ausgabe','object':'one','amount':100},{'date':'2027-01-01','kind':'Einnahme','object':'one','unit':'EG','amount':600,'planned':True}]}
  self.ctx=ToolContext(self.snapshot,'2026')
 def test_exact_and_planned(self):
  r=self.ctx.execute('portfolio_summary',{'object':'Gartenstraße 3'});self.assertEqual(r['totals']['actual']['cash_balance'],450)
  r=self.ctx.execute('portfolio_summary',{'year':'2027'});self.assertEqual(r['totals']['actual']['income'],0);self.assertEqual(r['totals']['planned']['income'],600)
 def test_reject(self):
  for name,args in [('portfolio_summary',{'object':123}),('portfolio_summary',{'object':'Unknown'}),('delete_all',{}),('portfolio_summary',{'year':2026})]:
   with self.assertRaises(ValueError):self.ctx.execute(name,args)
  with self.assertRaises(ValueError):ToolContext({'enabled':False},'2026').execute('portfolio_summary',{})
 def test_proposal_only(self):
  before=copy.deepcopy(self.snapshot);r=self.ctx.execute('prepare_rental_letter',{'type':'Mahnung','object':'one','unit':'EG'});self.assertEqual(r['proposal']['action'],'open_letter_editor');self.assertEqual(self.snapshot,before)
 def test_loop(self):
  calls=[]
  def fake(path,request,**kwargs):
   calls.append(copy.deepcopy(request));return {'message':{'tool_calls':[{'function':{'name':'portfolio_summary','arguments':{'object':'one'}}}]}} if len(calls)==1 else {'message':{'content':'450 Euro'}}
  answer,trace,proposals=app.call_tools('qwen3:4b',{'messages':[{'role':'user','content':'Saldo?'}]},self.ctx,fake)
  self.assertEqual(answer,'450 Euro');self.assertEqual(trace[0]['result']['totals']['actual']['cash_balance'],450);self.assertEqual(proposals,[]);self.assertEqual(calls[1]['messages'][-1]['role'],'tool')
 def test_semantic(self):
  items=[{'title':'Zinsen','source':'Test','as_of':'2026','content':'Zinsaufwand prüfen.'},{'title':'Obst','source':'Test','as_of':'2026','content':'Apfel und Birne.'}]
  with patch.object(app,'local_embedding_available',return_value=True),patch.object(app,'ollama',return_value={'embeddings':[[1,0],[1,0],[0,1]]}):
   self.assertEqual(app.semantic_retrieve('Kreditkosten',items)[0]['title'],'Zinsen')
  with patch.object(app,'local_embedding_available',return_value=False):self.assertIsNone(app.semantic_retrieve('Kreditkosten',items))

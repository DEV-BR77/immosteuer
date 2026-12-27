import base64,json,sqlite3,sys,tempfile,threading,unittest,urllib.error,urllib.request
from contextlib import closing
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from vault_store import VaultStore,VaultConflict

def b64(raw):return base64.b64encode(raw).decode()
def envelope(text):return {'iv':b64(b'i'*12),'ciphertext':b64(text.encode().ljust(16,b'.'))}
def metadata(text):return {'version':1,'salt':b64(b's'*16),'payload':envelope(text)}
def file(text):return {'payload':envelope(text)}

class VaultStoreTests(unittest.TestCase):
    def setUp(self):
        self.dir=tempfile.TemporaryDirectory();self.addCleanup(self.dir.cleanup)
        self.path=Path(self.dir.name)/'data'/'vault.sqlite3';self.store=VaultStore(self.path)

    def test_roundtrip_survives_restart(self):
        self.assertEqual(self.store.read(),{'revision':0,'metadata':None})
        self.assertEqual(self.store.save({'revision':0,'metadata':metadata('eins')}),{'revision':1})
        self.store.put_file({'key':'doc','file':file('beleg')})
        again=VaultStore(self.path)
        self.assertEqual(again.read(),{'revision':1,'metadata':metadata('eins')})
        self.assertEqual(again.get_file({'key':'doc'}),{'file':file('beleg')})
        self.assertEqual(again.get_file({'key':'fehlt'}),{'file':None})

    def test_start_without_changes_leaves_the_file_alone(self):
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/'vault.sqlite3';VaultStore(path);before=path.read_bytes()
            VaultStore(path);self.assertEqual(path.read_bytes(),before)

    def test_stale_window_cannot_overwrite(self):
        self.store.save({'revision':0,'metadata':metadata('eins')})
        self.store.save({'revision':1,'metadata':metadata('zwei')})
        for revision in (0,1):
            with self.assertRaises(VaultConflict):self.store.save({'revision':revision,'metadata':metadata('alt')})
        self.assertEqual(self.store.read()['metadata'],metadata('zwei'))

    def test_replace_is_all_or_nothing(self):
        self.store.save({'revision':0,'metadata':metadata('alt')});self.store.put_file({'key':'alt','file':file('alt')})
        with self.assertRaises(ValueError):self.store.replace({'revision':1,'metadata':metadata('neu'),'files':{'a':file('a'),'b':{'payload':'Klartext'}}})
        with self.assertRaises(VaultConflict):self.store.replace({'revision':0,'metadata':metadata('neu'),'files':{}})
        self.assertEqual(self.store.read(),{'revision':1,'metadata':metadata('alt')})
        self.assertIsNotNone(self.store.get_file({'key':'alt'})['file'])
        self.store.replace({'revision':1,'metadata':metadata('neu'),'files':{'neu':file('neu')}})
        self.assertIsNone(self.store.get_file({'key':'alt'})['file'])
        self.assertEqual(self.store.get_file({'key':'neu'}),{'file':file('neu')})

    def test_recovery_key_stays_until_the_password_changes(self):
        wrapped={'salt':b64(b'r'*16),'payload':envelope('schluessel')}
        self.store.save({'revision':0,'metadata':{**metadata('eins'),'recovery':wrapped}})
        self.store.save({'revision':1,'metadata':metadata('zwei')})
        self.assertEqual(self.store.read()['metadata'],{**metadata('zwei'),'recovery':wrapped})
        with self.assertRaises(ValueError):self.store.save({'revision':2,'metadata':{**metadata('x'),'recovery':{'salt':'','payload':envelope('x')}}})
        self.assertEqual(self.store.read()['revision'],2)
        self.store.replace({'revision':2,'metadata':{**metadata('drei'),'salt':b64(b'n'*16)},'files':{}})
        self.assertNotIn('recovery',self.store.read()['metadata'])

    def test_vault_of_the_previous_version_opens_in_both(self):
        path=Path(self.dir.name)/'alt.sqlite3'
        with closing(sqlite3.connect(path)) as con,con:
            con.execute('CREATE TABLE vault (id INTEGER PRIMARY KEY CHECK (id=1), revision INTEGER NOT NULL, salt BLOB NOT NULL, iv BLOB NOT NULL, ciphertext BLOB NOT NULL, updated_at TEXT NOT NULL)')
            con.execute('CREATE TABLE files (key TEXT PRIMARY KEY, iv BLOB NOT NULL, ciphertext BLOB NOT NULL)')
            con.execute("INSERT INTO vault VALUES (1,7,?,?,?,'')",(b's'*16,b'i'*12,b'alt'.ljust(16,b'.')));con.execute('PRAGMA user_version=1')
        self.assertEqual(VaultStore(path).read(),{'revision':7,'metadata':metadata('alt')})
        with closing(sqlite3.connect(path)) as con:self.assertEqual(con.execute('PRAGMA user_version').fetchone()[0],1,'the old app still opens it')

    def test_rejects_anything_but_envelopes(self):
        extra=metadata('x');extra['payload']['klartext']='Miete'
        for bad in (None,{},{'version':2,'salt':b64(b's'*16),'payload':envelope('x')},extra,{**metadata('x'),'salt':'kein base64!'}):
            with self.assertRaises(ValueError):self.store.save({'revision':0,'metadata':bad})
        for key in ('',None,'x'*201):
            with self.assertRaises(ValueError):self.store.put_file({'key':key,'file':file('x')})
        with self.assertRaises(ValueError):self.store.save({'metadata':metadata('x')})

    def test_newer_database_is_not_touched(self):
        with closing(sqlite3.connect(self.path)) as con:con.execute('PRAGMA user_version=99')
        with self.assertRaises(RuntimeError):VaultStore(self.path)

    def test_http_routes(self):
        import app
        with app.ThreadingHTTPServer(('127.0.0.1',0),app.Handler) as server:
            server.vault=self.store;server.demo=VaultStore(Path(self.dir.name)/'demo.sqlite3');base=f'http://127.0.0.1:{server.server_port}'
            threading.Thread(target=server.serve_forever,daemon=True).start()
            opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
            def call(path,body=None,**headers):
                data=None if body is None else json.dumps(body).encode()
                with opener.open(urllib.request.Request(base+path,data=data,headers={'Content-Type':'application/json',**headers}),timeout=20) as r:return json.load(r)
            def status(*args,**headers):
                with self.assertRaises(urllib.error.HTTPError) as caught:call(*args,**headers)
                caught.exception.close();return caught.exception.code
            try:
                self.assertEqual(call('/api/vault'),{'revision':0,'metadata':None})
                self.assertEqual(call('/api/vault/save',{'revision':0,'metadata':metadata('eins')}),{'revision':1})
                self.assertEqual(status('/api/vault/save',{'revision':0,'metadata':metadata('alt')}),409)
                self.assertEqual(status('/api/vault/save',{'revision':1,'metadata':{}}),400)
                self.assertEqual(status('/api/vault/save',{'revision':1,'metadata':metadata('fremd')},Origin='https://example.org'),403)
                self.assertEqual(status('/api/vault',Host='example.org'),403)
                for name in ('/js/core.js','/tax-year-rules.js'):
                    with opener.open(base+name,timeout=20) as r:self.assertEqual(r.headers.get_content_type(),'text/javascript')
                self.assertEqual(status('/js/../../server/app.py'),404);self.assertEqual(status('/js/%2e%2e/index.html'),404)
                # Documents may exceed the 13 MB limit of the other routes.
                big={'payload':{'iv':b64(b'i'*12),'ciphertext':b64(bytes(app.MAX_BODY))}}
                self.assertEqual(call('/api/vault/file/put',{'key':'gross','file':big}),{'stored':True})
                self.assertEqual(call('/api/vault/file/get',{'key':'gross'}),{'file':big})
                self.assertEqual(call('/api/vault/file/delete',{'key':'gross'}),{'deleted':True})
                # Demo and own data never mix.
                self.assertEqual(call('/api/demo'),{'revision':0,'metadata':None})
                self.assertEqual(call('/api/demo/replace',{'revision':0,'metadata':metadata('demo'),'files':{'d':file('demo')}}),{'revision':1})
                self.assertEqual(call('/api/vault/file/get',{'key':'d'}),{'file':None})
                self.assertEqual(call('/api/demo/delete',{}),{'revision':0})
                self.assertEqual(call('/api/demo'),{'revision':0,'metadata':None});self.assertEqual(call('/api/demo/file/get',{'key':'d'}),{'file':None})
                self.assertEqual(call('/api/vault')['metadata'],metadata('eins'));self.assertEqual(status('/api/vault/delete',{}),404)
                with opener.open(base+'/ImmoSteuer-Stammdatenimport.xlsx',timeout=20) as r:self.assertEqual(r.read(2),b'PK')
                self.assertEqual(status('/README.md'),404)
            finally:server.shutdown()

if __name__=='__main__':unittest.main()

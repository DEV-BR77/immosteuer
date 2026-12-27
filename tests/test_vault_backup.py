import tempfile,unittest,sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from vault_backup import write_backup
class VaultBackupTests(unittest.TestCase):
    def test_rotation(self):
        with tempfile.TemporaryDirectory() as d:
            other=Path(d)/'not-my-file.txt';other.write_text('leave me')
            body={'directory':d,'keep':2,'backup':{'format':'immosteuer-vault-backup-v1','metadata':{'version':1,'salt':'salt','payload':{'iv':'iv','ciphertext':'data'}},'files':{}}}
            for i in range(3):write_backup(body)
            self.assertEqual(len(list(Path(d).glob('immosteuer-vault-backup-*.json'))),2)
            self.assertTrue(other.exists())
            body['backup']['metadata']['payload']['plain']='not encrypted'
            with self.assertRaises(ValueError):write_backup(body)
    def test_backup_larger_than_default_body_limit(self):
        import app,threading,urllib.request,urllib.error
        payload={'version':1,'salt':'salt','payload':{'iv':'iv','ciphertext':'x'*(app.MAX_BODY+1)}}
        with tempfile.TemporaryDirectory() as d, app.ThreadingHTTPServer(('127.0.0.1',0),app.Handler) as server:
            threading.Thread(target=server.serve_forever,daemon=True).start()
            def post(path):
                data=json.dumps({'directory':d,'keep':2,'backup':{'format':'immosteuer-vault-backup-v1','metadata':payload,'files':{}}}).encode()
                return urllib.request.build_opener(urllib.request.ProxyHandler({})).open(urllib.request.Request(f'http://127.0.0.1:{server.server_port}{path}',data=data,headers={'Content-Type':'application/json'}),timeout=30)
            try:
                with post('/api/vault/backup') as response:self.assertEqual(response.status,200)
                # Other routes keep the small limit; the server may drop the connection before the body is read.
                with self.assertRaises(OSError):post('/api/tax/calculate')
            finally:server.shutdown()
if __name__=='__main__':unittest.main()

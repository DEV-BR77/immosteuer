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
if __name__=='__main__':unittest.main()

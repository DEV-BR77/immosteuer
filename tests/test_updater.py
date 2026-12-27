import hashlib
import io
import json
import shutil
import sqlite3
import sys
import tempfile
import unittest
import urllib.error
import zipfile
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import updater


def tree(folder,version,extra=()):
    for name in updater.REQUIRED|set(extra):
        path=folder/name;path.parent.mkdir(parents=True,exist_ok=True);path.write_text(f'{name} {version}',encoding='utf-8')
    (folder/'dist/js/version.js').write_text(f"const APP_VERSION='{version}';",encoding='utf-8')


def package(folder,extra=None):
    out=io.BytesIO()
    with zipfile.ZipFile(out,'w') as z:
        for path in folder.rglob('*'):
            if path.is_file():z.write(path,'ImmoSteuer/'+path.relative_to(folder).as_posix())
        for name,text in (extra or {}).items():z.writestr(name,text)
    return out.getvalue()


class UpdaterTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
        base=Path(self.tmp.name);self.root=base/'app';self.new=base/'new'
        tree(self.root,'0.4.0 · Teststand 9',['server/gone.py','dist/vendor/ocr.js','notiz.txt'])
        tree(self.new,'0.4.1',['server/added.py'])
        (self.root/'data').mkdir()
        with closing(sqlite3.connect(self.root/'data/vault.sqlite3')) as con,con:con.execute('create table t(x)');con.execute("insert into t values('meins')")

    def release(self,blob,**changes):
        asset={'name':updater.ASSET,'digest':'sha256:'+hashlib.sha256(blob).hexdigest(),'browser_download_url':updater.DOWNLOAD_PREFIX+'v0.4.1/'+updater.ASSET}
        return {'tag_name':'v0.4.1','body':'Neu','assets':[{**asset,**changes.pop('asset',{})}],**changes}

    def find(self,release):
        with patch.object(updater,'fetch',return_value=io.BytesIO(json.dumps(release).encode())):return updater.find_release(self.root)

    def prepare(self,blob,release=None):
        found=self.find(release or self.release(blob))
        with patch.object(updater,'fetch',return_value=io.BytesIO(blob)):return updater.prepare(found,self.root)

    def program(self):
        return {p.relative_to(self.root).as_posix():p.read_bytes() for p in self.root.rglob('*') if p.is_file() and 'data' not in p.relative_to(self.root).parts}

    def test_offers_only_newer_checked_releases(self):
        self.assertEqual(self.find(self.release(b'x'))['version'],'0.4.1')
        self.assertIsNotNone(self.find(self.release(b'x',tag_name='v0.4.0')),'release replaces the test build')
        for changes in ({'tag_name':'v0.3.9'},{'prerelease':True},{'draft':True},{'tag_name':'neu'},{'assets':[]},{'asset':{'digest':None}},{'asset':{'browser_download_url':'https://example.org/ImmoSteuer.zip'}}):
            self.assertIsNone(self.find(self.release(b'x',**changes)),changes)
        tree(self.root,'0.4.0 · Beta 1');self.assertIsNotNone(self.find(self.release(b'x',tag_name='v0.4.0')),'release replaces the beta')
        tree(self.root,'0.4.1');self.assertIsNone(self.find(self.release(b'x')))
        missing=urllib.error.HTTPError(updater.RELEASE_API,404,'Not Found',{},io.BytesIO())
        with patch.object(updater,'fetch',side_effect=missing):self.assertIsNone(updater.find_release(self.root),'no release yet is no error')

    def test_slow_download_ends(self):
        blob=package(self.new)
        with patch.object(updater,'MAX_SECONDS',-1),self.assertRaisesRegex(ValueError,'zu lange'):self.prepare(blob)
        self.assertFalse((self.root/'data/update/ImmoSteuer.zip').exists());self.assertIn("'0.4.0",(self.root/'dist/js/version.js').read_text(encoding='utf-8'))

    def test_update_keeps_data_and_can_be_undone(self):
        before=self.program();result=self.prepare(package(self.new));self.assertEqual(self.program(),before)
        with closing(sqlite3.connect(Path(result['backup'])/'vault.sqlite3')) as con:self.assertEqual(con.execute('select x from t').fetchone()[0],'meins')
        updater.apply(self.root);after=self.program()
        self.assertEqual(updater.local_version(self.root),((0,4,1),False));self.assertIn('server/added.py',after);self.assertNotIn('server/gone.py',after)
        self.assertIn('dist/vendor/ocr.js',after);self.assertIn('notiz.txt',after);self.assertTrue((self.root/'data/vault.sqlite3').is_file())
        updater.rollback(self.root);self.assertEqual(self.program(),before)

    def test_power_loss_never_leaves_a_partial_rollback_source(self):
        shutil.copytree(self.new,self.root/'data/update/new')
        old=self.root/'data/update/old'
        with patch.object(updater.shutil,'copy2',side_effect=OSError('Strom weg')),self.assertRaises(OSError):updater.apply(self.root)
        self.assertFalse(old.exists())
        updater.apply(self.root);self.assertTrue(old.exists())
        with patch.object(updater.shutil,'rmtree'):updater.finish(self.root/'data','done')
        self.assertFalse(old.exists())
        updater.finish(self.root/'data','done');self.assertEqual([p.name for p in (self.root/'data/update').iterdir() if p.is_dir()],[])

    def test_rejects_changed_or_unsafe_downloads(self):
        good=package(self.new);before=self.program()
        with self.assertRaisesRegex(ValueError,'beschädigt'):self.prepare(good+b'x',self.release(good))
        for name in ('ImmoSteuer/../../boese.txt','ImmoSteuer/data/vault.sqlite3','ImmoSteuer/.venv/x','ImmoSteuer/C:/x'):
            with self.assertRaisesRegex(ValueError,'unerlaubte'):self.prepare(package(self.new,{name:'x'}))
        with self.assertRaisesRegex(ValueError,'beschädigt'):self.prepare(b'kein zip')
        tree(self.new,'9.9.9')
        with self.assertRaisesRegex(ValueError,'Versionsnummer'):self.prepare(package(self.new))
        shutil.rmtree(self.new/'server')
        with self.assertRaisesRegex(ValueError,'unvollständig'):self.prepare(package(self.new))
        self.assertEqual(self.program(),before)

    def test_leaves_git_folders_alone(self):
        (self.root/'.git').mkdir()
        with self.assertRaisesRegex(ValueError,'Git'):self.prepare(package(self.new))


if __name__=='__main__':
    unittest.main()

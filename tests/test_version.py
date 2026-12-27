import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import app


class VersionTests(unittest.TestCase):
    def test_server_reports_the_version_of_the_interface(self):
        self.assertRegex(app.STARTED_VERSION,r'^\d+\.\d+\.\d+')
        self.assertIn(app.STARTED_VERSION,(app.DIST/'js'/'version.js').read_text(encoding='utf-8'))

    def test_changed_server_files_are_noticed(self):
        self.assertEqual(app.server_fingerprint(),app.STARTED_FINGERPRINT)
        with patch.object(Path,'read_bytes',return_value=b'neu'):self.assertNotEqual(app.server_fingerprint(),app.STARTED_FINGERPRINT)


if __name__=='__main__':
    unittest.main()

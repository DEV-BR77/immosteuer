import gzip
import io
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

from scripts import download_ocr


class OCRDownloadTest(unittest.TestCase):
    def test_language_download_fallback_and_resume(self):
        file = 'tesseract/lang/deu.traineddata.gz'
        urls = download_ocr.ASSETS[file]
        payload = gzip.compress(bytes(range(256)) * 20)
        calls = []

        def opener(url, timeout):
            calls.append(url)
            if url == urls[0]:
                raise HTTPError(url, 404, 'Not Found', None, None)
            return io.BytesIO(payload)

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            with patch.object(download_ocr, 'ASSETS', {file: urls}):
                download_ocr.download(root, opener)
                self.assertEqual((root / file).read_bytes(), payload)
                self.assertEqual(calls, list(urls))
                download_ocr.download(root, opener)
                self.assertEqual(calls, list(urls))
                self.assertTrue((root / 'installed.json').is_file())


if __name__ == '__main__':
    unittest.main()

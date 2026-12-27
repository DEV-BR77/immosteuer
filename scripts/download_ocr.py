"""One-time dependency download; only fixed public asset URLs, no document uploads."""
from pathlib import Path
import gzip
import json
import shutil
import urllib.request

ROOT = Path(__file__).resolve().parents[1] / 'dist' / 'vendor'
ASSETS = {
    'pdfjs/pdf.min.mjs': 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs',
    'pdfjs/pdf.worker.min.mjs': 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs',
    'tesseract/tesseract.esm.min.js': 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.esm.min.js',
    'tesseract/worker.min.js': 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',
}
for f in ('tesseract-core', 'tesseract-core-simd', 'tesseract-core-lstm', 'tesseract-core-simd-lstm'):
    for suffix in ('.wasm.js', '.wasm'):
        ASSETS['tesseract/core/' + f + suffix] = 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.0.0/' + f + suffix

for lang in ('deu', 'eng'):
    package = f'@tesseract.js-data/{lang}@1.0.0/4.0.0_best_int/{lang}.traineddata.gz'
    ASSETS[f'tesseract/lang/{lang}.traineddata.gz'] = (
        'https://cdn.jsdelivr.net/npm/' + package,
        'https://unpkg.com/' + package,
    )


def valid(path, file):
    if not path.is_file() or path.stat().st_size <= 100:
        return False
    if file.endswith('.gz'):
        try:
            with gzip.open(path, 'rb') as stream:
                while stream.read(1024 * 1024):
                    pass
        except (OSError, EOFError):
            return False
    return True


def download(root=ROOT, opener=urllib.request.urlopen):
    for file, sources in ASSETS.items():
        path = root / file
        path.parent.mkdir(parents=True, exist_ok=True)
        if valid(path, file):
            continue
        tmp = path.with_name(path.name + '.partial')
        for url in (sources,) if isinstance(sources, str) else sources:
            print('Lade ' + file, flush=True)
            try:
                with opener(url, timeout=120) as response, tmp.open('wb') as out:
                    shutil.copyfileobj(response, out)
                if not valid(tmp, file):
                    raise RuntimeError('Download unvollstaendig oder ungueltig')
                tmp.replace(path)
                break
            except (OSError, RuntimeError) as error:
                tmp.unlink(missing_ok=True)
                print(f'Download fehlgeschlagen: {url} ({error})', flush=True)
        else:
            raise RuntimeError('Datei konnte nicht geladen werden: ' + file)
    (root / 'installed.json').write_text(json.dumps({
        'assets': list(ASSETS), 'pdfjs': '4.10.38', 'tesseract': '5.1.1', 'core': '5.0.0',
    }, indent=2), encoding='utf-8')
    print('PDF/OCR-Dateien lokal gespeichert.')


if __name__ == '__main__':
    download()

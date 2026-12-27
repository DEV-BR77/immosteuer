"""One-time dependency download; only fixed public asset URLs, no document uploads."""
from pathlib import Path
import urllib.request, json, shutil
ROOT=Path(__file__).resolve().parents[1]/'dist'/'vendor'
ASSETS={
 'pdfjs/pdf.min.mjs':'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs',
 'pdfjs/pdf.worker.min.mjs':'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs',
 'tesseract/tesseract.esm.min.js':'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.esm.min.js',
 'tesseract/worker.min.js':'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',
}
for f in ('tesseract-core','tesseract-core-simd','tesseract-core-lstm','tesseract-core-simd-lstm'):
    for suffix in ('.wasm.js','.wasm'):
        ASSETS['tesseract/core/'+f+suffix]='https://cdn.jsdelivr.net/npm/tesseract.js-core@5.0.0/'+f+suffix
for lang in ('deu','eng'):
    ASSETS[f'tesseract/lang/{lang}.traineddata.gz']=f'https://tessdata.projectnaptha.com/4.0.0_best_int/{lang}.traineddata.gz'
for file,url in ASSETS.items():
    path=ROOT/file;path.parent.mkdir(parents=True,exist_ok=True)
    if path.is_file() and path.stat().st_size>100:continue
    print('Lade '+file,flush=True)
    tmp=path.with_name(path.name+'.partial')
    with urllib.request.urlopen(url,timeout=120) as r,tmp.open('wb') as out:shutil.copyfileobj(r,out)
    if tmp.stat().st_size<100:raise RuntimeError('Download unvollständig: '+file)
    tmp.replace(path)
(ROOT/'installed.json').write_text(json.dumps({'assets':list(ASSETS),'pdfjs':'4.10.38','tesseract':'5.1.1','core':'5.0.0'},indent=2),encoding='utf-8')
print('PDF/OCR-Dateien lokal gespeichert.')

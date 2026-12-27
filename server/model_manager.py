"""Explicit, allowlisted model downloads. Network access only after user initiates installation."""
from __future__ import annotations
import ctypes, json, os, shutil, subprocess, sys, threading, time
from pathlib import Path
from ollama_client import pull
from voice import WHISPER_MODELS, PIPER_VOICES, voice_status

# text: für Laien. gb: Größe des Downloads. need: ab so viel Grafikspeicher in GB läuft das Modell flüssig.
CATALOG=[
    {'kind':'llm','name':'qwen3:4b','title':'Schnell','gb':2.5,'need':0,'text':'Läuft auf fast jedem Rechner.'},
    {'kind':'llm','name':'qwen3:8b','title':'Gründlich','gb':5.2,'need':7.5,'text':'Bessere Antworten. Ohne Grafikkarte mit 8 GB Speicher deutlich langsamer.'},
    {'kind':'llm','name':'qwen3:14b','title':'Sehr gründlich','gb':9.3,'need':11.5,'text':'Nur sinnvoll mit einer Grafikkarte ab 12 GB Speicher.'},
    {'kind':'whisper','name':'small','title':'Schnell','gb':0.5,'need':0,'text':'Reicht für normale Fragen.'},
    {'kind':'whisper','name':'medium','title':'Genauer','gb':1.5,'need':5.5,'text':'Versteht Namen und Fachwörter besser, braucht länger.'},
    {'kind':'whisper','name':'large-v3','title':'Am genauesten','gb':3,'need':9.5,'text':'Nur sinnvoll mit einer starken Grafikkarte.'},
    {'kind':'piper','name':'de_DE-thorsten-medium','title':'Normal','gb':0.06,'need':0,'text':'Deutsche Männerstimme.'},
    {'kind':'piper','name':'de_DE-thorsten-high','title':'Natürlicher','gb':0.11,'need':0,'text':'Dieselbe Stimme, klingt feiner und startet etwas später.'},
    {'kind':'embedding','name':'embeddinggemma:latest','title':'Ähnliche Begriffe finden','gb':0.6,'need':0,'text':'Findet in Dokumenten auch verwandte Wörter.'}
]
LOCK=threading.Lock()
JOB={'status':'idle','kind':'','name':'','detail':'','percent':None}

def job_status():
    with LOCK:return dict(JOB)

def set_job(**kwargs):
    with LOCK:JOB.update(kwargs)

def memory_gb():
    try:
        if sys.platform!='win32':return os.sysconf('SC_PAGE_SIZE')*os.sysconf('SC_PHYS_PAGES')/2**30
        class Status(ctypes.Structure):
            _fields_=[('length',ctypes.c_ulong),('load',ctypes.c_ulong)]+[(name,ctypes.c_ulonglong) for name in ('total','free','page_total','page_free','virtual_total','virtual_free','extended')]
        status=Status(length=ctypes.sizeof(Status))
        return status.total/2**30 if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status)) else 0
    except (OSError,ValueError,AttributeError):return 0

def graphics_gb():
    """Memory of the largest NVIDIA card. Other cards cannot be read reliably and count as none."""
    try:out=subprocess.run(['nvidia-smi','--query-gpu=memory.total','--format=csv,noheader,nounits'],capture_output=True,text=True,timeout=10,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0)).stdout
    except (OSError,subprocess.SubprocessError):return 0
    return max([int(x) for x in out.split() if x.isdigit()],default=0)/1024

HARDWARE={}
def hardware():
    if not HARDWARE:HARDWARE.update(memory=round(memory_gb()),graphics=round(graphics_gb(),1))
    return dict(HARDWARE)

def recommended(kind,graphics):
    """The most thorough language model that runs smoothly. Speech runs on the processor by default, where the small model fits best."""
    fits=[m['name'] for m in CATALOG if m['kind']==kind and m['need']<=graphics]
    return fits[-1] if kind=='llm' else fits[0]

def catalogue(root: Path, ollama, selected):
    vs=voice_status(root)
    try:local=[x.get('name') for x in ollama('/api/tags',timeout=3).get('models',[]) if not x.get('remote_model') and not x.get('remote_host')]
    except (OSError,ValueError):local=[]
    installed={'llm':local,'embedding':local,'whisper':vs['whisperModels'],'piper':vs['piperVoices']}
    computer=hardware()
    return {'hardware':computer,'models':[{**m,'recommended':m['name']==recommended(m['kind'],computer['graphics']),'installed':m['name'] in installed[m['kind']], 'active':m['kind']=='llm' and m['name']==selected} for m in CATALOG],'job':job_status()}

def download_voice(root: Path, kind: str, name: str):
    from huggingface_hub import snapshot_download, hf_hub_download
    voice=root/'voice';voice.mkdir(parents=True,exist_ok=True)
    if kind=='whisper' and name in WHISPER_MODELS:
        target=voice/('whisper-'+name)
        snapshot_download(repo_id='Systran/faster-whisper-'+name,local_dir=str(target),allow_patterns=['*.bin','*.json','*.txt','*.model'])
        if not (target/'model.bin').is_file() or not (target/'config.json').is_file():raise RuntimeError('Modell-Download unvollständig')
    elif kind=='piper' and name in PIPER_VOICES:
        quality=name.rsplit('-',1)[1]
        for suffix in ('.onnx','.onnx.json'):
            file=hf_hub_download(repo_id='rhasspy/piper-voices',revision='v1.0.0',filename=f'de/de_DE/thorsten/{quality}/{name}{suffix}')
            target=voice/(name+suffix)
            temp=voice/(name+suffix+'.partial');shutil.copyfile(file,temp);temp.replace(target)
    else:raise ValueError('Modell nicht in der erlaubten Liste.')

def ollama_folder():
    # Ollama legt Modelle in einem eigenen Ordner ab, der auf einem anderen Laufwerk liegen kann.
    folder=Path(os.environ.get('OLLAMA_MODELS') or Path.home()/'.ollama')
    return next((f for f in (folder,*folder.parents) if f.exists()),Path.home())

def folder_size(folder):
    try:return sum(f.stat().st_size for f in folder.rglob('*') if f.is_file())
    except OSError:return 0

def start_download(root:Path, kind:str,name:str):
    model=next((m for m in CATALOG if m['kind']==kind and m['name']==name),None)
    if not model:raise ValueError('Modell nicht in der erlaubten Liste.')
    if shutil.disk_usage(ollama_folder() if kind in ('llm','embedding') else root).free<(model['gb']+1)*1e9:raise ValueError(f"Zu wenig Speicherplatz. Das Modell braucht {str(model['gb']).replace('.',',')} GB.")
    with LOCK:
        if JOB['status']=='running':raise ValueError('Ein Download läuft bereits.')
        JOB.update(status='running',kind=kind,name=name,detail='Wird geladen …',percent=None)
    finished=threading.Event()
    def watch():
        # Die Bibliothek nennt keinen Fortschritt, der Ordner wächst aber sichtbar mit.
        while not finished.wait(2):set_job(percent=min(99,int(folder_size(root/'voice'/('whisper-'+name))/model['gb']/1e7)))
    def run():
        try:
            if kind in ('llm','embedding'):pull(name,lambda percent:set_job(percent=percent))
            else:
                if kind=='whisper':threading.Thread(target=watch,daemon=True).start()
                download_voice(root,kind,name)
            finished.set();set_job(status='done',detail='Fertig geladen.',percent=100)
        except Exception:
            finished.set();set_job(status='error',detail='Der Download hat nicht geklappt. Prüfe Internet und Speicherplatz und versuche es noch einmal.',percent=None)
    thread=threading.Thread(target=run,daemon=True);thread.start();return job_status()

def read_config(root:Path):
    try:config=json.loads((root/'config.json').read_text(encoding='utf-8-sig'))
    except (OSError,ValueError):return {}
    return config if isinstance(config,dict) else {}

def write_config(root:Path,**changes):
    root.mkdir(parents=True,exist_ok=True)
    temp=root/'config.tmp';temp.write_text(json.dumps({**read_config(root),**changes},indent=2),encoding='utf-8');temp.replace(root/'config.json')

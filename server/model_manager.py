"""Explicit, allowlisted model downloads. Network access only after user initiates installation."""
from __future__ import annotations
import json, shutil, threading, time
from pathlib import Path
from voice import WHISPER_MODELS, PIPER_VOICES, voice_status

CATALOG=[{'kind':'embedding','name':'embeddinggemma:latest','size':'mehrere hundert MB','description':'Lokale semantische Suche; optional'},{'kind':'llm','name':'qwen3:4b','size':'ca. 2,5 GB','description':'Kompaktes Standardmodell'},{'kind':'llm','name':'qwen3:8b','size':'ca. 5,2 GB','description':'Bessere Qualität, höherer Speicherbedarf'}, {'kind':'whisper','name':'small','size':'ca. 0,5 GB','description':'Schnelle deutsche Spracherkennung'}, {'kind':'whisper','name':'medium','size':'ca. 1,5 GB','description':'Höhere Erkennungsqualität'}, {'kind':'whisper','name':'large-v3','size':'ca. 3 GB','description':'Hohe Qualität; GPU empfohlen'}, {'kind':'piper','name':'de_DE-thorsten-medium','size':'ca. 63 MB','description':'Deutsche Stimme, schnelle CPU-Ausgabe'}, {'kind':'piper','name':'de_DE-thorsten-high','size':'ca. 110 MB','description':'Deutsche Stimme, höhere Qualität'}]
LOCK=threading.Lock()
JOB={'status':'idle','kind':'','name':'','detail':''}

def job_status():
    with LOCK:return dict(JOB)

def set_job(**kwargs):
    with LOCK:JOB.update(kwargs)

def catalogue(root: Path, ollama, selected):
    vs=voice_status(root)
    try:local=[x.get('name') for x in ollama('/api/tags',timeout=3).get('models',[]) if not x.get('remote_model') and not x.get('remote_host')]
    except (OSError,ValueError):local=[]
    installed={'llm':local,'embedding':local,'whisper':vs['whisperModels'],'piper':vs['piperVoices']}
    return {'models':[{**m,'installed':m['name'] in installed[m['kind']], 'active':m['kind']=='llm' and m['name']==selected} for m in CATALOG],'job':job_status()}

def download_voice(root: Path, kind: str, name: str):
    from huggingface_hub import snapshot_download, hf_hub_download
    voice=root/'voice';voice.mkdir(parents=True,exist_ok=True)
    if kind=='whisper' and name in WHISPER_MODELS:
        set_job(detail='Whisper-Dateien herunterladen und lokal speichern …')
        target=voice/('whisper-'+name)
        snapshot_download(repo_id='Systran/faster-whisper-'+name,local_dir=str(target),allow_patterns=['*.bin','*.json','*.txt','*.model'])
        if not (target/'model.bin').is_file() or not (target/'config.json').is_file():raise RuntimeError('Modell-Download unvollständig')
    elif kind=='piper' and name in PIPER_VOICES:
        quality=name.rsplit('-',1)[1]
        for suffix in ('.onnx','.onnx.json'):
            set_job(detail='Piper-Stimme herunterladen: '+suffix)
            file=hf_hub_download(repo_id='rhasspy/piper-voices',revision='v1.0.0',filename=f'de/de_DE/thorsten/{quality}/{name}{suffix}')
            target=voice/(name+suffix)
            temp=voice/(name+suffix+'.partial');shutil.copyfile(file,temp);temp.replace(target)
    else:raise ValueError('Modell nicht in der erlaubten Liste.')

def start_download(root:Path, kind:str,name:str,ollama):
    if not any(m['kind']==kind and m['name']==name for m in CATALOG):raise ValueError('Modell nicht in der erlaubten Liste.')
    with LOCK:
        if JOB['status']=='running':raise ValueError('Ein Download läuft bereits.')
        JOB.update(status='running',kind=kind,name=name,detail='Download wird vorbereitet …')
    def run():
        try:
            if kind in ('llm','embedding'):
                set_job(detail='Ollama lädt das Modell. Je nach Verbindung kann dies länger dauern …')
                response=ollama('/api/pull',{'model':name,'stream':False},timeout=7200)
                if response.get('status')!='success':raise RuntimeError('Ollama meldet keinen erfolgreichen Download')
            else:download_voice(root,kind,name)
            set_job(status='done',detail='Download abgeschlossen. Modellliste aktualisiert.')
        except Exception:
            set_job(status='error',detail='Download fehlgeschlagen. Internet, Speicherplatz und installierte Voraussetzungen prüfen; Details werden aus Datenschutzgründen nicht protokolliert.')
    thread=threading.Thread(target=run,daemon=True);thread.start();return job_status()

def read_config(root:Path):
    try:config=json.loads((root/'config.json').read_text(encoding='utf-8-sig'))
    except (OSError,ValueError):return {}
    return config if isinstance(config,dict) else {}

def write_config(root:Path,**changes):
    root.mkdir(parents=True,exist_ok=True)
    temp=root/'config.tmp';temp.write_text(json.dumps({**read_config(root),**changes},indent=2),encoding='utf-8');temp.replace(root/'config.json')

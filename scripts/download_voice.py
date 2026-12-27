import argparse,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from model_manager import download_voice
p=argparse.ArgumentParser();p.add_argument('--data',type=Path,required=True);p.add_argument('--whisper',required=True);p.add_argument('--piper',required=True);a=p.parse_args()
download_voice(a.data,'whisper',a.whisper)
download_voice(a.data,'piper',a.piper)
print('Sprachmodelle lokal gespeichert.')

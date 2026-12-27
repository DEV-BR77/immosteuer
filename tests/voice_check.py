"""Speaks a sentence and lets the installed recognition write it down. Needs the models from install.cmd."""
import base64
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'server'))
from voice import speak, transcribe, voice_status

data=ROOT/'data'
status=voice_status(data)
print(status)
assert status['stt'] and status['tts'],'Sprachmodelle fehlen'
audio=speak(data,'Zeige die Einnahmen für das Haus in der Lindenstraße.','de_DE-thorsten-medium')
text=transcribe(data,audio if isinstance(audio,str) else base64.b64encode(audio).decode(),'audio/wav')
print(text)
assert 'einnahmen' in text.lower(),text

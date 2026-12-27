"""Speaks a sentence and lets the installed recognition write it down. Needs the models from install.cmd."""
import base64
import sys
from difflib import SequenceMatcher
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'server'))
from voice import speak, transcribe, voice_status

data=ROOT/'data'
status=voice_status(data)
print(status)
assert status['stt'] and status['tts'],'Sprachmodelle fehlen'
SENTENCE='Zeige die Einnahmen für das Haus in der Lindenstraße.'
audio=speak(data,SENTENCE,'de_DE-thorsten-medium')
text=transcribe(data,audio if isinstance(audio,str) else base64.b64encode(audio).decode(),'audio/wav')
print(text)
# The synthetic voice sounds slightly different every time, so a single misheard word is fine.
assert SequenceMatcher(None,SENTENCE.lower(),text.lower()).ratio()>0.85,text

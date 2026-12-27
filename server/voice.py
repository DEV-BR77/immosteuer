"""Offline voice helpers. Optional dependencies, no cloud or background recording."""
from __future__ import annotations
import base64, binascii, io, os, re, tempfile, threading, wave
from pathlib import Path
import importlib.util

LOCK=threading.Lock()
WHISPER_MODELS=('small','medium','large-v3')
PIPER_VOICES=('de_DE-thorsten-medium','de_DE-thorsten-high')
_whisper=None
_whisper_key=None
_piper=None
_piper_key=None

def voice_status(root: Path):
    voice=root/'voice'
    whisper_available=importlib.util.find_spec('faster_whisper') is not None
    piper_available=importlib.util.find_spec('piper_tts') is not None or importlib.util.find_spec('piper') is not None
    models=[m for m in WHISPER_MODELS if whisper_available and (voice/('whisper-'+m)/'model.bin').is_file() and (voice/('whisper-'+m)/'config.json').is_file()]
    voices=[v for v in PIPER_VOICES if piper_available and (voice/(v+'.onnx')).is_file() and (voice/(v+'.onnx.json')).is_file()]
    return {'stt':bool(models),'tts':bool(voices),'whisperModels':models,'piperVoices':voices,'devices':['cpu','cuda']}

def transcribe(root: Path, encoded: str, mime: str, model='small', device='cpu'):
    global _whisper,_whisper_key
    if model not in WHISPER_MODELS or device not in ('cpu','cuda'):raise ValueError('Unzulässiges Sprachmodell oder Gerät.')
    if model not in voice_status(root)['whisperModels']:raise RuntimeError('Sprachmodell fehlt. install.cmd -WhisperModel '+model+' ausführen.')
    suffix={'audio/webm':'.webm','audio/ogg':'.ogg','audio/wav':'.wav','audio/mp4':'.m4a'}.get(mime.split(';')[0])
    if not suffix or not isinstance(encoded,str) or len(encoded)>12_000_000:raise ValueError('Ungültiges Audioformat oder Aufnahme zu groß.')
    try:content=base64.b64decode(encoded,validate=True)
    except (ValueError,binascii.Error):raise ValueError('Ungültiges Audio') from None
    if not content or len(content)>8_000_000:raise ValueError('Aufnahme zu groß oder leer.')
    with LOCK, tempfile.TemporaryDirectory(prefix='immosteuer-voice-') as tmp:
        f=Path(tmp)/('recording'+suffix);f.write_bytes(content)
        from faster_whisper import WhisperModel
        try:
            if _whisper is None or _whisper_key!=(model,device):
                _whisper=None;_whisper_key=None
                _whisper=WhisperModel(str(root/'voice'/('whisper-'+model)),device=device,compute_type='int8' if device=='cpu' else 'float16',local_files_only=True)
                _whisper_key=(model,device)
            segments,_=_whisper.transcribe(str(f),language='de',vad_filter=True,beam_size=3,without_timestamps=True,condition_on_previous_text=False,clip_timestamps='0,60')
            return ' '.join(s.text.strip() for s in segments).strip()
        except Exception as e:raise RuntimeError('Lokale Spracherkennung fehlgeschlagen. Bei CUDA: NVIDIA-Treiber, CUDA/cuDNN und freien VRAM prüfen oder CPU wählen.') from e

def speech_lines(text):
    """Prepare German currency for speech, while retaining cents if nonzero."""
    def money(match):
        sign, whole, cents = match.groups()
        amount = whole.replace('.', '').replace(' ', '').replace('\u00a0', '').replace('\u202f', '')
        prefix = 'minus ' if sign in ('-', '−') else ''
        return prefix + amount + ' Euro' + (' und ' + str(int(cents)) + ' Cent' if cents and int(cents) else '')
    text = re.sub(r'(?<![\w.,])([−-]?)(\d{1,3}(?:[. \u00a0\u202f]\d{3})+|\d+)(?:,(\d{2}))?\s*(?:€|EUR\b|Euro\b)', money, text, flags=re.IGNORECASE)
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    return lines[:47] + [' '.join(lines[47:])] if len(lines) > 48 else lines


def synthesize_with_pauses(model, text, pause_seconds=0.30):
    """Join independently synthesized lines with actual PCM silence."""
    output = io.BytesIO()
    with wave.open(output, 'wb') as wav:
        for index, line in enumerate(speech_lines(text)):
            part = io.BytesIO()
            with wave.open(part, 'wb') as segment:
                model.synthesize_wav(line, segment)
            part.seek(0)
            with wave.open(part, 'rb') as segment:
                if index == 0:
                    wav.setnchannels(segment.getnchannels())
                    wav.setsampwidth(segment.getsampwidth())
                    wav.setframerate(segment.getframerate())
                else:
                    wav.writeframes(b'\x00' * (int(wav.getframerate() * pause_seconds) * wav.getnchannels() * wav.getsampwidth()))
                wav.writeframes(segment.readframes(segment.getnframes()))
    return output.getvalue()


def speak(root: Path, text: str, voice='de_DE-thorsten-medium'):
    global _piper,_piper_key
    if voice not in PIPER_VOICES:raise ValueError('Unzulässige Stimme.')
    if voice not in voice_status(root)['piperVoices']:raise RuntimeError('Piper-Stimme fehlt. install.cmd erneut ausführen.')
    if not isinstance(text,str) or not text.strip() or len(text)>3500:raise ValueError('Text muss 1 bis 3.500 Zeichen enthalten.')
    with LOCK:
        try:from piper_tts import PiperVoice
        except ImportError:from piper import PiperVoice
        if _piper is None or _piper_key!=voice:
            _piper=PiperVoice.load(str(root/'voice'/(voice+'.onnx')));_piper_key=voice
        return base64.b64encode(synthesize_with_pauses(_piper, text)).decode('ascii')

"""Talk to the local Ollama service and start it without a window when it is not running."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

OLLAMA_URL = 'http://127.0.0.1:11434'
PATHS = {'/api/tags', '/api/chat', '/api/pull', '/api/embed'}
START_WAIT = 30
START_LOCK = threading.Lock()


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())


def request(path: str, payload: dict | None = None, timeout: float = 5) -> dict:
    if path not in PATHS:
        raise ValueError('Unbekannte Ollama-Operation')
    body = None if payload is None else json.dumps(payload, ensure_ascii=False).encode()
    req = urllib.request.Request(OLLAMA_URL + path, data=body, headers={'Content-Type': 'application/json'})
    with OPENER.open(req, timeout=timeout) as response:
        return json.load(response)


def pull(name: str, progress) -> None:
    """Download a model. progress(percent) is called while the largest file is loading."""
    if not ensure_running():
        raise RuntimeError('Ollama antwortet nicht')
    body = json.dumps({'model': name, 'stream': True}).encode()
    req = urllib.request.Request(OLLAMA_URL + '/api/pull', data=body, headers={'Content-Type': 'application/json'})
    last = {}
    with OPENER.open(req, timeout=600) as response:  # the timeout applies to each read, not to the whole download
        for line in response:
            last = json.loads(line)
            if last.get('error'):
                raise RuntimeError('Ollama meldet einen Fehler')
            if last.get('total', 0) > 50_000_000:
                progress(int(100 * last.get('completed', 0) / last['total']))
    if last.get('status') != 'success':
        raise RuntimeError('Ollama meldet keinen erfolgreichen Download')


def is_running() -> bool:
    try:
        request('/api/tags', timeout=3)
        return True
    except (OSError, ValueError):
        return False


def find_ollama() -> str | None:
    candidates = [shutil.which('ollama')]
    for variable, folder in (('LOCALAPPDATA', 'Programs/Ollama'), ('ProgramFiles', 'Ollama')):
        if os.environ.get(variable):
            candidates.append(str(Path(os.environ[variable]) / folder / 'ollama.exe'))
    return next((path for path in candidates if path and Path(path).is_file()), None)


def ensure_running(wait: float = START_WAIT) -> bool:
    """Start Ollama in the background if needed. Return whether it answers."""
    if is_running():
        return True
    with START_LOCK:  # several requests may notice the missing service at once
        if is_running():
            return True
        program = find_ollama()
        if not program:
            return False
        try:
            subprocess.Popen([program, 'serve'], env={**os.environ, 'OLLAMA_HOST': '127.0.0.1:11434'},
                             stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                             creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        except OSError:
            return False
        deadline = time.monotonic() + wait
        while time.monotonic() < deadline:
            if is_running():
                return True
            time.sleep(0.5)
        return False


def connection_lost(error: OSError) -> bool:
    """True when the service is gone; a timeout or an HTTP error is not a reason to restart it."""
    reason = getattr(error, 'reason', error)
    return isinstance(reason, ConnectionError)


def ollama(path: str, payload: dict | None = None, timeout: float = 5) -> dict:
    """Like request, but repeat the call once if Ollama was closed before or during it."""
    try:
        return request(path, payload, timeout)
    except OSError as error:
        if payload is None or not connection_lost(error) or not ensure_running():
            raise
        return request(path, payload, timeout)

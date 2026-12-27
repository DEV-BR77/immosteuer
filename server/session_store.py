"""Keep an already unlocked session across a page reload.

The browser wraps the vault key with a secret that only its tab knows. This process holds the wrapped key in memory
only, never on disk. Neither side can open the vault alone, and nothing remains once the server stops.
"""
from __future__ import annotations

import re
import threading
import time

MAX_IDLE = 8 * 3600
TOKEN = re.compile(r'[A-Za-z0-9+/=]{16,200}')


class SessionStore:
    def __init__(self, clock=time.monotonic):
        self._clock = clock
        self._lock = threading.Lock()
        self._sessions: dict[str, tuple[dict, float]] = {}

    def _expire(self):
        now = self._clock()
        self._sessions = {key: value for key, value in self._sessions.items() if now - value[1] < MAX_IDLE}

    @staticmethod
    def _check(value) -> str:
        if not isinstance(value, str) or not TOKEN.fullmatch(value):
            raise ValueError('Ungültige Sitzung.')
        return value

    def put(self, body: dict) -> dict:
        wrapped = body.get('wrapped')
        if not isinstance(wrapped, dict) or set(wrapped) != {'iv', 'ciphertext'}:
            raise ValueError('Ungültige Sitzung.')
        key, value = self._check(body.get('id')), {name: self._check(text) for name, text in wrapped.items()}
        with self._lock:
            self._expire()
            if len(self._sessions) >= 20:  # far more than one person opens; drop the oldest
                self._sessions.pop(min(self._sessions, key=lambda k: self._sessions[k][1]))
            self._sessions[key] = (value, self._clock())
        return {'stored': True}

    def get(self, body: dict) -> dict:
        key = self._check(body.get('id'))
        with self._lock:
            self._expire()
            found = self._sessions.get(key)
            if found:
                self._sessions[key] = (found[0], self._clock())
        return {'wrapped': found[0] if found else None}

    def delete(self, body: dict) -> dict:
        with self._lock:
            return {'deleted': self._sessions.pop(self._check(body.get('id')), None) is not None}

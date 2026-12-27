"""Encrypted vault in a local SQLite file.

The browser encrypts and decrypts. This module only ever sees ciphertext; it never receives the password or key.
"""
from __future__ import annotations

import base64
import binascii
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

SCHEMA_VERSION = 1
MAX_KEY = 200


class VaultConflict(Exception):
    """The vault was changed elsewhere since the caller last read it."""


def _decode(value, name: str) -> bytes:
    if not isinstance(value, str) or not value:
        raise ValueError(f'Ungültiges Tresorfeld: {name}')
    try:
        return base64.b64decode(value, validate=True)
    except (binascii.Error, ValueError):
        raise ValueError(f'Ungültiges Tresorfeld: {name}') from None


def _encode(value: bytes) -> str:
    return base64.b64encode(value).decode('ascii')


def _envelope(value) -> tuple[bytes, bytes]:
    if not isinstance(value, dict) or set(value) != {'iv', 'ciphertext'}:
        raise ValueError('Ungültiger verschlüsselter Umschlag.')
    iv, ciphertext = _decode(value['iv'], 'iv'), _decode(value['ciphertext'], 'ciphertext')
    if len(iv) != 12 or len(ciphertext) < 16:  # AES-GCM nonce and authentication tag
        raise ValueError('Ungültiger verschlüsselter Umschlag.')
    return iv, ciphertext


def _metadata(value) -> tuple[bytes, bytes, bytes]:
    if not isinstance(value, dict) or set(value) != {'version', 'salt', 'payload'} or value['version'] != 1:
        raise ValueError('Ungültige Tresor-Metadaten.')
    salt = _decode(value['salt'], 'salt')
    if len(salt) != 16:
        raise ValueError('Ungültige Tresor-Metadaten.')
    return (salt, *_envelope(value['payload']))


def _file(value) -> tuple[bytes, bytes]:
    if not isinstance(value, dict) or set(value) != {'payload'}:
        raise ValueError('Ungültige Archivdatei.')
    return _envelope(value['payload'])


def _key(value) -> str:
    if not isinstance(value, str) or not 0 < len(value) <= MAX_KEY:
        raise ValueError('Ungültige Dokument-ID.')
    return value


class VaultStore:
    def __init__(self, path: Path):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with closing(self._connect()) as con, con:
            version = con.execute('PRAGMA user_version').fetchone()[0]
            if version > SCHEMA_VERSION:
                raise RuntimeError('Der Datentresor stammt aus einer neueren ImmoSteuer-Version.')
            con.execute('CREATE TABLE IF NOT EXISTS vault (id INTEGER PRIMARY KEY CHECK (id=1), revision INTEGER NOT NULL, salt BLOB NOT NULL, iv BLOB NOT NULL, ciphertext BLOB NOT NULL, updated_at TEXT NOT NULL)')
            con.execute('CREATE TABLE IF NOT EXISTS files (key TEXT PRIMARY KEY, iv BLOB NOT NULL, ciphertext BLOB NOT NULL)')
            if version != SCHEMA_VERSION:  # writing it at every start would change the file for nothing
                con.execute(f'PRAGMA user_version={SCHEMA_VERSION}')

    def _connect(self) -> sqlite3.Connection:
        con = sqlite3.connect(self.path, timeout=15)
        con.execute('PRAGMA secure_delete=ON')
        return con

    def read(self) -> dict:
        with closing(self._connect()) as con:
            row = con.execute('SELECT revision,salt,iv,ciphertext FROM vault').fetchone()
        if not row:
            return {'revision': 0, 'metadata': None}
        revision, salt, iv, ciphertext = row
        return {'revision': revision, 'metadata': {'version': 1, 'salt': _encode(salt), 'payload': {'iv': _encode(iv), 'ciphertext': _encode(ciphertext)}}}

    def _write_metadata(self, con, body) -> int:
        base = body.get('revision')
        if not isinstance(base, int) or isinstance(base, bool):
            raise ValueError('Tresorstand fehlt.')
        row = con.execute('SELECT revision FROM vault').fetchone()
        if (row[0] if row else 0) != base:
            raise VaultConflict('Der Datentresor wurde in einem anderen Fenster geändert. Bitte die Seite neu laden.')
        salt, iv, ciphertext = _metadata(body.get('metadata'))
        con.execute('INSERT OR REPLACE INTO vault (id,revision,salt,iv,ciphertext,updated_at) VALUES (1,?,?,?,?,?)',
                    (base + 1, salt, iv, ciphertext, datetime.now(timezone.utc).isoformat()))
        return base + 1

    def _transaction(self, action):
        with closing(self._connect()) as con, con:
            con.execute('BEGIN IMMEDIATE')
            return action(con)

    def save(self, body: dict) -> dict:
        """Store the encrypted data set if nobody else changed it in the meantime."""
        return {'revision': self._transaction(lambda con: self._write_metadata(con, body))}

    def replace(self, body: dict) -> dict:
        """Replace data set and all documents together, or change nothing."""
        files = body.get('files')
        if not isinstance(files, dict):
            raise ValueError('Ungültige Archivdateien.')
        rows = [(_key(key), *_file(value)) for key, value in files.items()]

        def action(con):
            revision = self._write_metadata(con, body)
            con.execute('DELETE FROM files')
            con.executemany('INSERT INTO files (key,iv,ciphertext) VALUES (?,?,?)', rows)
            return revision
        return {'revision': self._transaction(action)}

    def clear(self) -> dict:
        """Remove data set and documents. Only offered for the demo store."""
        def action(con):
            con.execute('DELETE FROM files')
            con.execute('DELETE FROM vault')
        self._transaction(action)
        return {'revision': 0}

    def put_file(self, body: dict) -> dict:
        row = (_key(body.get('key')), *_file(body.get('file')))
        self._transaction(lambda con: con.execute('INSERT OR REPLACE INTO files (key,iv,ciphertext) VALUES (?,?,?)', row))
        return {'stored': True}

    def get_file(self, body: dict) -> dict:
        with closing(self._connect()) as con:
            row = con.execute('SELECT iv,ciphertext FROM files WHERE key=?', (_key(body.get('key')),)).fetchone()
        return {'file': {'payload': {'iv': _encode(row[0]), 'ciphertext': _encode(row[1])}} if row else None}

    def delete_file(self, body: dict) -> dict:
        key = _key(body.get('key'))
        return {'deleted': self._transaction(lambda con: con.execute('DELETE FROM files WHERE key=?', (key,)).rowcount == 1)}

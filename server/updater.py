"""Look for a new release, prepare it, swap the program files and go back if the new version does not start.

Order of an update: the server downloads and checks the release and saves the data (prepare), then exits with RESTART.
start.ps1 calls "apply", starts the new version and calls "rollback" if it does not answer.
The folder data/ with vault, models and settings is never replaced.
"""
from __future__ import annotations

import hashlib
import json
import re
import shutil
import sqlite3
import sys
import time
import urllib.error
import urllib.request
import zipfile
from contextlib import closing
from pathlib import Path, PurePosixPath
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
RELEASE_API = 'https://api.github.com/repos/DEV-BR77/immosteuer/releases/latest'
DOWNLOAD_PREFIX = 'https://github.com/DEV-BR77/immosteuer/releases/download/'
REDIRECT_HOSTS = {'github.com', 'objects.githubusercontent.com', 'release-assets.githubusercontent.com'}
ASSET = 'ImmoSteuer.zip'
MAX_DOWNLOAD = 100_000_000
MAX_UNPACKED = 300_000_000
MAX_SECONDS = 480  # for the whole download, the app waits ten minutes
RESTART = 42  # exit code that asks start.ps1 to swap the version
KEEP = {'data', '.venv', '.git'}  # never read from a release, never touched
REQUIRED = {'start.ps1', 'start.cmd', 'install.ps1', 'server/app.py', 'dist/index.html', 'dist/js/version.js'}
VERSION = re.compile(r"APP_VERSION='(\d+)\.(\d+)\.(\d+)([^']*)'")


class CheckedRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        target = urlsplit(newurl)
        if target.scheme != 'https' or target.hostname not in REDIRECT_HOSTS:
            raise ValueError('Der Download verweist auf eine unbekannte Adresse.')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


OPENER = urllib.request.build_opener(CheckedRedirect())


def fetch(url: str, timeout: int):
    # Only a neutral program name is sent, no version, settings or data.
    return OPENER.open(urllib.request.Request(url, headers={'User-Agent': 'ImmoSteuer', 'Accept': '*/*'}), timeout=timeout)


def local_version(root: Path = ROOT) -> tuple[tuple[int, int, int], bool]:
    """Version number and whether it is a test build, which counts as older than the release of the same number."""
    match = VERSION.search((root / 'dist/js/version.js').read_text(encoding='utf-8'))
    if not match:
        raise ValueError('Die Version ist nicht lesbar.')
    return tuple(int(x) for x in match.groups()[:3]), bool(match[4].strip())


def find_release(root: Path = ROOT) -> dict | None:
    """The latest release if it is newer than this folder, otherwise None."""
    try:
        with fetch(RELEASE_API, 10) as response:
            release = json.loads(response.read(2_000_000))
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return None  # only pre-releases so far
        raise
    tag = re.fullmatch(r'v(\d+)\.(\d+)\.(\d+)', str(release.get('tag_name', '')))
    if not tag or release.get('draft') or release.get('prerelease'):
        return None
    number, (current, testing) = tuple(int(x) for x in tag.groups()), local_version(root)
    if number < current or (number == current and not testing):
        return None
    asset = next((a for a in release.get('assets', []) if a.get('name') == ASSET), None)
    digest = re.fullmatch(r'sha256:([0-9a-f]{64})', str((asset or {}).get('digest', '')))
    if not asset or not digest or not str(asset.get('browser_download_url', '')).startswith(DOWNLOAD_PREFIX):
        return None  # without a checksum nothing is offered
    return {'version': '.'.join(tag.groups()), 'notes': str(release.get('body') or '')[:4000],
            'url': asset['browser_download_url'], 'sha256': digest[1]}


def download(release: dict, target: Path) -> None:
    checksum, size, end = hashlib.sha256(), 0, time.monotonic() + MAX_SECONDS
    with fetch(release['url'], 60) as response, target.open('wb') as out:
        while block := response.read1(1 << 16):
            size += len(block)
            if time.monotonic() > end:
                raise ValueError('Der Download dauert zu lange. Es wurde nichts geändert. Bitte später noch einmal versuchen.')
            if size > MAX_DOWNLOAD:
                raise ValueError('Der Download ist zu groß.')
            checksum.update(block)
            out.write(block)
    if checksum.hexdigest() != release['sha256']:
        raise ValueError('Der Download ist beschädigt oder verändert. Es wurde nichts geändert.')


def unpack(archive: Path, target: Path, version: str) -> None:
    with zipfile.ZipFile(archive) as z:
        files = [i for i in z.infolist() if not i.is_dir()]
        tops = {PurePosixPath(i.filename).parts[0] for i in files}
        prefix = 1 if len(tops) == 1 else 0  # releases contain one folder
        if len(files) > 5000 or sum(i.file_size for i in files) > MAX_UNPACKED:
            raise ValueError('Die neue Version ist unerwartet groß.')
        for info in files:
            parts = PurePosixPath(info.filename).parts[prefix:]
            if not parts or '..' in parts or '\\' in info.filename or ':' in info.filename or info.filename.startswith('/') or parts[0] in KEEP:
                raise ValueError('Die neue Version enthält unerlaubte Dateien.')
            path = target.joinpath(*parts)
            path.parent.mkdir(parents=True, exist_ok=True)
            with z.open(info) as source, path.open('wb') as out:
                shutil.copyfileobj(source, out)
    if any(not (target / name).is_file() for name in REQUIRED):
        raise ValueError('Die neue Version ist unvollständig.')
    if '.'.join(map(str, local_version(target)[0])) != version:
        raise ValueError('Die Versionsnummer passt nicht zum Download.')


def save_data(data: Path, target: Path) -> None:
    """Consistent copies of all databases, checked before anything else happens."""
    target.mkdir(parents=True)
    for source in data.glob('*.sqlite3'):
        with closing(sqlite3.connect(source)) as old, closing(sqlite3.connect(target / source.name)) as copy:
            old.backup(copy)
            if copy.execute('PRAGMA integrity_check').fetchone()[0] != 'ok':
                raise ValueError('Die Sicherung der Daten ist fehlgeschlagen. Es wurde nichts geändert.')
    if (data / 'config.json').is_file():
        shutil.copy2(data / 'config.json', target / 'config.json')


def prepare(release: dict, root: Path = ROOT, data: Path | None = None) -> dict:
    data = data or root / 'data'
    if (root / '.git').exists():
        raise ValueError('Dieser Ordner wird mit Git verwaltet. Bitte dort mit Git aktualisieren.')
    work = data / 'update'
    for name in ('new', 'old'):
        shutil.rmtree(work / name, ignore_errors=True)
    work.mkdir(parents=True, exist_ok=True)
    archive = work / ASSET
    try:
        download(release, archive)
        unpack(archive, work / 'new', release['version'])
    except zipfile.BadZipFile:
        raise ValueError('Der Download ist beschädigt. Es wurde nichts geändert.') from None
    finally:
        archive.unlink(missing_ok=True)
    backup = data / 'sicherung-vor-update' / time.strftime('%Y-%m-%d_%H-%M-%S')
    save_data(data, backup)
    for older in sorted(backup.parent.iterdir())[:-3]:
        shutil.rmtree(older, ignore_errors=True)
    return {'version': release['version'], 'backup': str(backup)}


def program_files(folder: Path) -> set[Path]:
    """Files that belong to the program. Downloaded PDF and OCR libraries stay."""
    found = set()
    for entry in folder.iterdir():
        if entry.name in KEEP:
            continue
        for path in [entry] if entry.is_file() else entry.rglob('*'):
            relative = path.relative_to(folder)
            if path.is_file() and relative.parts[:2] != ('dist', 'vendor') and '__pycache__' not in relative.parts:
                found.add(relative)
    return found


def swap(source: Path, root: Path, remove: set[Path]) -> None:
    for relative in program_files(source):
        target = root / relative
        content = (source / relative).read_bytes()
        # Windows keeps reading a running start.cmd, so unchanged files are left alone.
        if target.is_file() and target.read_bytes() == content:
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(content)
    for relative in remove:
        (root / relative).unlink(missing_ok=True)
    for cache in (root / 'server').rglob('__pycache__'):
        shutil.rmtree(cache, ignore_errors=True)


def apply(root: Path = ROOT, data: Path | None = None) -> None:
    work = (data or root / 'data') / 'update'
    new, old = work / 'new', work / 'old'
    if any(not (new / name).is_file() for name in REQUIRED):
        raise ValueError('Es ist keine neue Version vorbereitet.')
    # Only folders the new version also has are tidied up, so a file someone added at the top stays.
    folders = {p.name for p in new.iterdir() if p.is_dir()}
    current = {p for p in program_files(root) if len(p.parts) == 1 or p.parts[0] in folders}
    # start.ps1 rolls back whenever "old" exists. Renaming makes it appear and disappear as a whole, even if the power fails.
    copy = work / 'old-incomplete'
    shutil.rmtree(old, ignore_errors=True)
    shutil.rmtree(copy, ignore_errors=True)
    (work / 'added.json').write_text(json.dumps([p.as_posix() for p in program_files(new) - current]), encoding='utf-8')
    for relative in current:
        (copy / relative).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(root / relative, copy / relative)
    copy.rename(old)
    swap(new, root, {p for p in current - program_files(new) if len(p.parts) > 1})


def rollback(root: Path = ROOT, data: Path | None = None) -> None:
    work = (data or root / 'data') / 'update'
    if not (work / 'old').is_dir():
        return  # nothing was replaced yet
    swap(work / 'old', root, {Path(p) for p in json.loads((work / 'added.json').read_text(encoding='utf-8'))})


def finish(data: Path, result: str) -> None:
    work = data / 'update'
    if (work / 'old').is_dir():
        shutil.rmtree(work / 'old-finished', ignore_errors=True)
        (work / 'old').rename(work / 'old-finished')
    for name in ('new', 'old-finished', 'old-incomplete'):
        shutil.rmtree(work / name, ignore_errors=True)
    (work / 'result.txt').write_text(result, encoding='utf-8')


if __name__ == '__main__':
    command, root = sys.argv[1], Path(sys.argv[2])
    try:
        if command == 'apply':
            apply(root)
        elif command == 'rollback':
            rollback(root)
        elif command in ('done', 'failed'):
            finish(root / 'data', command)
        else:
            raise ValueError('Unbekannter Schritt.')
    except (OSError, ValueError) as error:
        sys.exit(f'Aktualisierung: {error}')

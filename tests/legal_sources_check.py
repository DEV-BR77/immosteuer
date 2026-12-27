"""Reads every official source once over the internet. Needs a network, so it is not part of the unit tests."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'server'))
sys.stdout.reconfigure(encoding='utf-8')
from legal_monitor import SOURCES, failure_reason, fetch, parse_source

failed = 0
for key, (name, url, kind) in SOURCES.items():
    try:
        entries = parse_source(kind, url, fetch(url))
        if not entries:
            raise ValueError('Keine Einträge gefunden.')
        print(f'ok     {key:12} {len(entries):3} {entries[0]["published"]} {entries[0]["title"][:90]}')
    except Exception as error:
        failed += 1
        print(f'FEHLER {key:12} {failure_reason(error)} [{type(error).__name__}: {error}]')
sys.exit(1 if failed else 0)

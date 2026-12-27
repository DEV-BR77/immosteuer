"""Reads the news sources once over the internet and fails when a page has a new layout.

Not part of the unit tests. Some official pages refuse GitHub computers; that is reported but is no error in the app.
The statute pages do not answer GitHub at all and are left out here."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'server'))
sys.stdout.reconfigure(encoding='utf-8')
from legal_monitor import BROWSER_ONLY, SOURCES, failure_reason, fetch, fetch_decision, parse_source

failed = 0
for key, (name, url, kind) in SOURCES.items():
    if kind == 'statute':
        continue
    try:
        entries = parse_source(kind, url, fetch(url))
        if not entries:
            raise ValueError('Keine Einträge gefunden.')
        print(f'ok     {key:12} {len(entries):3} {entries[0]["published"]} {entries[0]["title"][:90]}')
    except OSError as error:
        print(f'gesperrt {key:12} {failure_reason(error)}')
    except Exception as error:
        if str(error) == BROWSER_ONLY:
            print(f'gesperrt {key:12} {error}')
            continue
        failed += 1
        print(f'FEHLER {key:12} {failure_reason(error)} [{type(error).__name__}: {error}]')
try:
    newest = parse_source('decisions', SOURCES['bfh-urteile'][1], fetch(SOURCES['bfh-urteile'][1]))[0]['url']
    print(f'ok     Entscheidung {len(fetch_decision(newest)["text"])} Zeichen, {newest}')
except Exception as error:
    failed += 1
    print(f'FEHLER Entscheidung {error}')
sys.exit(1 if failed else 0)

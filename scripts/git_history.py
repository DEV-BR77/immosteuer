"""Generate human-readable Git-history snapshot from commits and refs (not push events)."""
import argparse,subprocess,json,os
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--output',type=Path,default=ROOT/'docs'/'GIT-HISTORY.md');p.add_argument('--event-summary',action='store_true');args=p.parse_args()
def git(*args):return subprocess.check_output(['git','-C',str(ROOT),*args],encoding='utf-8',errors='replace')
records=git('log','--all','--topo-order','--date=short','--format=%h%x1f%ad%x1f%D%x1f%s%x1f%p%x1f%b%x1e').split('\x1e')
lines=['# Git-Änderungshistorie','', 'Generiert aus den vorhandenen Git-Referenzen. Ein Push-Zeitpunkt ist nicht in einem normalen Commit gespeichert; Push-/PR-Ereignisse stehen in GitHub Actions.','', f'Snapshot auf Basis von HEAD `{git("rev-parse","--short","HEAD").strip()}` (vor dem Speichern dieser Datei).', '', '## Branches / Release-Tags / Referenzen','', '```text',git('for-each-ref','--format=%(refname:short) %(if)%(*objectname)%(then)%(*objectname:short)%(else)%(objectname:short)%(end) %(subject)','refs/heads','refs/remotes','refs/tags').strip(),'```','', '## Commits und Merges','']
for record in records:
    record=record.strip('\n\r')
    if not record:continue
    fields=record.split('\x1f',5)
    if len(fields)!=6:continue
    sha,date,refs,subject,parents,body=fields; lines+= [f'### `{sha}` · {date} — {subject}', '']
    if len(parents.split())>1:lines+=[f'Merge-Parents: `{parents}`','']
    if refs:lines+=[f'Referenzen: `{refs}`','']
    if body.strip():lines +=[body.strip(),'']
if args.event_summary:
    event_file=os.getenv('GITHUB_EVENT_PATH')
    if event_file and Path(event_file).is_file():
        event=json.loads(Path(event_file).read_text(encoding='utf-8'));lines+=['## Auslösendes GitHub-Ereignis','',f'- Ereignis: `{os.getenv("GITHUB_EVENT_NAME", "unbekannt")}`',f'- Ref: `{os.getenv("GITHUB_REF", "unbekannt")}`',f'- Commit: `{os.getenv("GITHUB_SHA", "unbekannt")}`']
        for c in event.get('commits',[]):lines+=[f'- `{str(c.get("id",""))[:8]}` — {str(c.get("message","")).splitlines()[0] if c.get("message") else ""}']
        pr=event.get('pull_request');
        if pr:lines+=[f'- PR #{event.get("number","?")}: {pr.get("title", "")}']
        lines+=['']
args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text('\n'.join(lines)+'\n',encoding='utf-8');print(args.output)
if args.event_summary and os.getenv('GITHUB_STEP_SUMMARY'):
    with open(os.environ['GITHUB_STEP_SUMMARY'],'a',encoding='utf-8') as f:f.write('\n'.join(lines)+'\n')

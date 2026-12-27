"""Store already encrypted backups in an explicitly chosen local directory."""
from pathlib import Path
from datetime import datetime, timezone
import json,re,uuid
PATTERN=re.compile(r'immosteuer-vault-backup-\d{8}T\d{12}Z-[0-9a-f]{8}\.json')
def write_backup(body):
    location=body.get('directory');keep=body.get('keep');backup=body.get('backup')
    if not isinstance(location,str) or not location.strip() or len(location)>1000:raise ValueError('Absoluten Sicherungspfad angeben.')
    target=Path(location).expanduser()
    if not target.is_absolute() or not target.is_dir():raise ValueError('Sicherungsordner muss bereits existieren.')
    if not isinstance(keep,int) or isinstance(keep,bool) or not 1<=keep<=100:raise ValueError('Zwischen 1 und 100 Versionen.')
    if not isinstance(backup,dict) or backup.get('format')!='immosteuer-vault-backup-v1':raise ValueError('Ungültige verschlüsselte Sicherung.')
    metadata=backup.get('metadata');files=backup.get('files')
    def envelope(x):return isinstance(x,dict) and set(x)=={'iv','ciphertext'} and all(isinstance(v,str) for v in x.values())
    if not isinstance(metadata,dict) or set(metadata)-{'recovery'}!={'version','salt','payload'} or metadata.get('version')!=1 or not isinstance(metadata.get('salt'),str) or not envelope(metadata.get('payload')):raise ValueError('Ungültige Metadaten.')
    recovery=metadata.get('recovery',{'salt':'','payload':metadata['payload']})
    if not isinstance(recovery,dict) or set(recovery)!={'salt','payload'} or not isinstance(recovery['salt'],str) or not envelope(recovery['payload']):raise ValueError('Ungültige Metadaten.')
    if not isinstance(files,dict) or any(not isinstance(v,dict) or set(v)!={'payload'} or not envelope(v['payload']) for v in files.values()):raise ValueError('Ungültige Archivdaten.')
    # Never overwrite arbitrary files; rotate only exact own backup filename format.
    target=target.resolve();stamp=datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ');name=f'immosteuer-vault-backup-{stamp}-{uuid.uuid4().hex[:8]}.json'
    dest=target/name;temp=target/(name+'.tmp')
    with temp.open('x',encoding='utf-8') as f:json.dump(backup,f,ensure_ascii=False,separators=(',',':'));f.flush()
    temp.replace(dest)
    existing=sorted((p for p in target.iterdir() if PATTERN.fullmatch(p.name) and p.is_file() and not p.is_symlink()),key=lambda p:p.name,reverse=True)
    for old in existing[keep:]:
        # Exact parent and pattern guard; no recursive operation.
        if old.parent==target and PATTERN.fullmatch(old.name) and not old.is_symlink():old.unlink()
    return {'filename':name,'versions':min(len(existing),keep)}

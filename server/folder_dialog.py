"""Ask for a folder with the operating system's own dialog, which can also create one."""
import json
import subprocess
import sys
import threading

LOCK=threading.Lock()
TIMEOUT=600
# Runs in its own process: Tk needs a main thread, the server answers from worker threads.
DIALOG="""
import json,sys,tkinter
from tkinter import filedialog
root=tkinter.Tk();root.withdraw();root.attributes('-topmost',True);root.update()
options={'parent':root,'title':'Ordner f\u00fcr die Sicherung ausw\u00e4hlen','mustexist':True}
if sys.argv[1]:options['initialdir']=sys.argv[1]
print(json.dumps(filedialog.askdirectory(**options) or ''))
"""

def choose_folder(start=''):
    """Return the chosen path, or an empty string when the person cancels."""
    if not isinstance(start,str) or len(start)>1000 or '\0' in start:raise ValueError('Ungültiger Startordner.')
    if not LOCK.acquire(blocking=False):raise ValueError('Das Auswahlfenster ist bereits geöffnet. Bitte in der Taskleiste nachsehen.')
    try:
        flags=getattr(subprocess,'CREATE_NO_WINDOW',0)
        run=subprocess.run([sys.executable,'-c',DIALOG,start],capture_output=True,text=True,timeout=TIMEOUT,creationflags=flags)
        if run.returncode:raise RuntimeError('Das Auswahlfenster ließ sich nicht öffnen.')
        return json.loads(run.stdout)
    except subprocess.TimeoutExpired:raise RuntimeError('Das Auswahlfenster wurde nach 10 Minuten geschlossen.') from None
    except (OSError,json.JSONDecodeError):raise RuntimeError('Das Auswahlfenster ließ sich nicht öffnen.') from None
    finally:LOCK.release()

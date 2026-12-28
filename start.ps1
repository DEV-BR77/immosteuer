param([switch]$NoBrowser,[int]$Port=0,[switch]$RememberPort)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
. (Join-Path $root 'scripts\common.ps1')
$proc=$null
# Time limits in seconds. A step of an update that hangs is ended and the previous version comes back.
$updaterLimit=120
$installerLimit=480
function Start-Server {
    $started=Start-Process -FilePath $python -ArgumentList @('server/app.py','--port',"$Port",'--model',$model,'--parent-pid',"$PID",'--supervised') -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardError $stderr -RedirectStandardOutput $stdout -PassThru
    $null=$started.Handle # keeps ExitCode readable after the process has ended
    for($i=0;$i -lt 60;$i++){
        Start-Sleep -Milliseconds 500
        try{if((Invoke-RestMethod "$url/api/health" -TimeoutSec 3).backend){return $started}}catch{}
        if($started.HasExited){
            if($started.ExitCode -eq 42){return $started} # an update was requested right after the start
            $detail=Get-Content -LiteralPath $stderr -Tail 12 -ErrorAction SilentlyContinue
            if($detail){Write-Host ($detail -join [Environment]::NewLine) -ForegroundColor Yellow}
            throw "Server konnte nicht starten. Details: $stderr. Bei Portproblemen: .\start.cmd -Port 18765 -RememberPort"
        }
    }
    Stop-Process -Id $started.Id -Force -ErrorAction SilentlyContinue
    throw 'Server nicht erreichbar.'
}
function Invoke-Limited([string]$File,[string]$Arguments,[int]$Seconds,[string]$What) {
    $step=Start-Process -FilePath $File -ArgumentList $Arguments -WorkingDirectory $root -NoNewWindow -PassThru
    $null=$step.Handle # keeps ExitCode readable after the process has ended
    if(!$step.WaitForExit($Seconds*1000)){
        & cmd.exe /c "taskkill /PID $($step.Id) /T /F >nul 2>&1"
        throw "$What hat zu lange gedauert und wurde abgebrochen."
    }
    if($step.ExitCode -ne 0){throw "$What ist fehlgeschlagen."}
}
function Invoke-Updater([string]$Step,[string]$Script) {
    Invoke-Limited $python "`"$Script`" $Step `"$root`"" $updaterLimit $(if($Step -eq 'apply'){'Das Einspielen der neuen Version'}else{'Das Aufräumen nach der Aktualisierung'})
}
function Save-Reason([string]$Text) {
    try{[IO.File]::WriteAllText((Join-Path $root 'data\update\reason.txt'),$Text)}catch{}
}
function Update-Version {
    # The current updater is kept aside: after a failed swap it must still be able to restore the old version.
    $updater=Join-Path $root 'data\update\updater.py'
    Copy-Item -LiteralPath (Join-Path $root 'server\updater.py') -Destination $updater -Force
    $installer=(Get-FileHash (Join-Path $root 'install.ps1')).Hash
    Write-Host 'Neue Version wird eingespielt. Bitte dieses Fenster offen lassen ...' -ForegroundColor Cyan
    try {
        Invoke-Updater 'apply' $updater
        if((Get-FileHash (Join-Path $root 'install.ps1')).Hash -ne $installer){
            Write-Host 'Neue Bestandteile werden eingerichtet ...'
            Invoke-Limited 'powershell.exe' "-NoLogo -NoProfile -ExecutionPolicy Bypass -File `"$(Join-Path $root 'install.ps1')`" -NoLaunch -Model $model" $installerLimit 'Das Einrichten neuer Bestandteile'
        }
        $started=Start-Server
        Invoke-Updater 'done' $updater
        Write-Host 'Die neue Version läuft.' -ForegroundColor Green
    } catch {
        $reason=$_.Exception.Message
        Write-Host "$reason Die vorige Version wird wiederhergestellt ..." -ForegroundColor Yellow
        Invoke-Updater 'rollback' $updater
        Save-Reason $reason
        Invoke-Updater 'failed' $updater
        $started=Start-Server
    }
    return $started
}
try {
    $python=Join-Path $root '.venv\Scripts\python.exe'
    if(!(Test-Path -LiteralPath $python)){$python=Find-Python}
    if(!$python){throw 'Erst install.cmd ausführen.'}
    $model='qwen3:4b';$configPath=Join-Path $root 'data\config.json'
    if(Test-Path -LiteralPath $configPath){$cfg=Get-Content -Raw -Encoding UTF8 $configPath|ConvertFrom-Json;if($cfg.model -in @('qwen3:4b','qwen3:8b','qwen3:14b')){$model=$cfg.model};if($Port -eq 0 -and $cfg.port){$Port=[int]$cfg.port}}
    if($Port -eq 0){$Port=8765}
    if($Port -lt 1024 -or $Port -gt 65535){throw 'Ungültiger Port.'}
    $ollama=Find-Ollama
    if(Test-Ollama){Write-Host "Ollama ist erreichbar."}elseif($ollama){try{Start-Ollama $ollama}catch{Write-Warning $_.Exception.Message}}else{Write-Warning 'Ollama fehlt - ohne KI verfügbar. install.cmd ausführen.'}
    $url="http://127.0.0.1:$Port"
    try{$ready=Invoke-RestMethod "$url/api/health" -TimeoutSec 3}catch{$ready=$null}
    if($ready -and $ready.backend -eq $true){
        # Ein alter Server kennt neue Funktionen und nachinstallierte Pakete nicht. Deshalb immer ersetzen.
        if($ready.folder -and $ready.folder.TrimEnd('\') -ne $root.TrimEnd('\')){throw "Auf Port $Port läuft ImmoSteuer aus einem anderen Ordner: $($ready.folder). Bitte dort das Startfenster schließen oder hier start.cmd -Port 18765 verwenden."}
        Write-Host 'ImmoSteuer läuft noch und wird neu gestartet ...'
        Stop-ImmoSteuer $Port
    }
    $logDir=Join-Path $root 'data'
    New-Item -ItemType Directory -Force $logDir | Out-Null
    $stderr=Join-Path $logDir 'server-start.err.log'
    $stdout=Join-Path $logDir 'server-start.out.log'
    # An update that was cut off, for example by switching off the computer, is undone first.
    if(Test-Path -LiteralPath (Join-Path $root 'data\update\old')){
        Write-Host 'Eine unterbrochene Aktualisierung wird zurückgenommen ...' -ForegroundColor Yellow
        $updater=Join-Path $root 'data\update\updater.py'
        Invoke-Updater 'rollback' $updater
        Save-Reason 'Die Aktualisierung wurde unterbrochen.'
        Invoke-Updater 'failed' $updater
    }
    $proc=Start-Server
    if($RememberPort){
        $settings=@{}
        if(Test-Path -LiteralPath $configPath){
            $old=Get-Content -Raw -Encoding UTF8 $configPath | ConvertFrom-Json
            foreach($property in $old.PSObject.Properties){$settings[$property.Name]=$property.Value}
        }
        $settings['port']=$Port
        if(!$settings.ContainsKey('model')){$settings['model']=$model}
        $settings | ConvertTo-Json -Depth 10 | Set-Content -Encoding UTF8 $configPath
    }
    Write-Host "ImmoSteuer: $url - zum Beenden Strg+C drücken." -ForegroundColor Green
    if(!$NoBrowser){Start-Process $url}
    while($true){
        $proc.WaitForExit()
        if($proc.ExitCode -ne 42){break}
        $proc=Update-Version
    }
} catch {Write-Host "Start fehlgeschlagen: $($_.Exception.Message)" -ForegroundColor Red;exit 1}
finally {if($proc -and !$proc.HasExited){Stop-Process -Id $proc.Id -ErrorAction SilentlyContinue}}

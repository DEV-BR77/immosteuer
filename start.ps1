param([switch]$NoBrowser,[int]$Port=0,[switch]$RememberPort)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
. (Join-Path $root 'scripts\common.ps1')
$proc=$null
try {
    $python=Join-Path $root '.venv\Scripts\python.exe'
    if(!(Test-Path -LiteralPath $python)){$python=Find-Python}
    if(!$python){throw 'Erst install.cmd ausführen.'}
    $model='qwen3:4b';$configPath=Join-Path $root 'data\config.json'
    if(Test-Path -LiteralPath $configPath){$cfg=Get-Content -Raw -Encoding UTF8 $configPath|ConvertFrom-Json;if($cfg.model -in @('qwen3:4b','qwen3:8b')){$model=$cfg.model};if($Port -eq 0 -and $cfg.port){$Port=[int]$cfg.port}}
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
    $proc=Start-Process -FilePath $python -ArgumentList @('server/app.py','--port',"$Port",'--model',$model,'--parent-pid',"$PID") -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardError $stderr -RedirectStandardOutput $stdout -PassThru
    for($i=0;$i -lt 30;$i++){Start-Sleep -Milliseconds 500;try{$ready=Invoke-RestMethod "$url/api/health" -TimeoutSec 3;if($ready.backend){break}}catch{};if($proc.HasExited){$detail=Get-Content -LiteralPath $stderr -Tail 12 -ErrorAction SilentlyContinue; if($detail){Write-Host ($detail -join [Environment]::NewLine) -ForegroundColor Yellow};throw "Server konnte nicht starten. Details: $stderr. Bei Portproblemen: .\start.cmd -Port 18765 -RememberPort"}}
    if(!$ready -or !$ready.backend){throw 'Server nicht erreichbar.'}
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
    Wait-Process -Id $proc.Id
} catch {Write-Host "Start fehlgeschlagen: $($_.Exception.Message)" -ForegroundColor Red;exit 1}
finally {if($proc -and !$proc.HasExited){Stop-Process -Id $proc.Id -ErrorAction SilentlyContinue}}

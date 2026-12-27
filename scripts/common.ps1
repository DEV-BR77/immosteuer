# Shared Windows setup functions. No permanent execution-policy changes.
function Find-Python {
    # Without Python, Windows offers a Store placeholder that writes to stderr. With 'Stop' that would abort the installation.
    $ErrorActionPreference='Continue'
    foreach ($candidate in @((Get-Command python.exe -ErrorAction SilentlyContinue).Source, "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe", "$env:ProgramFiles\Python312\python.exe")) {
        if (!$candidate -or !(Test-Path -LiteralPath $candidate)) { continue }
        $result = & $candidate -c 'import sys; assert sys.version_info >= (3,10); print(sys.executable)' 2>$null
        if ($LASTEXITCODE -eq 0 -and $result) { return [string]($result | Select-Object -Last 1) }
    }
    if (Get-Command py.exe -ErrorAction SilentlyContinue) {
        $result=& py -3 -c 'import sys; assert sys.version_info >= (3,10); print(sys.executable)' 2>$null
        if ($LASTEXITCODE -eq 0 -and $result) { return [string]($result | Select-Object -Last 1) }
    }
    return $null
}
function Find-Ollama {
    foreach ($candidate in @((Get-Command ollama.exe -ErrorAction SilentlyContinue).Source, "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe", "$env:ProgramFiles\Ollama\ollama.exe")) {
        if ($candidate -and (Test-Path -LiteralPath $candidate)) {return $candidate}
    }
    return $null
}
function Refresh-Path {
    $env:Path=[Environment]::GetEnvironmentVariable('Path','Machine')+';'+[Environment]::GetEnvironmentVariable('Path','User')+';'+$env:Path
}
function Install-WithWinget([string]$Id) {
    if (!(Get-Command winget.exe -ErrorAction SilentlyContinue)) {throw 'winget fehlt. App-Installer aus dem Microsoft Store installieren oder die manuelle Anleitung in README beachten.'}
    & winget install --id $Id --exact --accept-package-agreements --accept-source-agreements --silent
    if ($LASTEXITCODE -ne 0) {throw "winget konnte $Id nicht installieren (Code $LASTEXITCODE)."}
    Refresh-Path
}
function Test-Ollama {
    try { $null=Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 3; return $true } catch {return $false}
}
function Start-Ollama([string]$Exe) {
    if (Test-Ollama) {return}
    $env:OLLAMA_HOST='127.0.0.1:11434'
    Start-Process -FilePath $Exe -ArgumentList 'serve' -WindowStyle Hidden
    for ($i=0;$i -lt 30;$i++) {Start-Sleep -Seconds 1;if(Test-Ollama){return}}
    throw 'Ollama startet nicht. Bitte Ollama in Windows öffnen und wiederholen.'
}
function Close-OllamaWindow {
    # The setup of Ollama opens its own app window. ImmoSteuer only needs the service, which Start-Ollama runs without a window.
    for ($i=0;$i -lt 20 -and !(Get-Process 'ollama app' -ErrorAction SilentlyContinue);$i++) {Start-Sleep -Milliseconds 500}
    Get-Process 'ollama app','ollama' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
}
function Stop-ImmoSteuer([int]$Port) {
    # Only stops a process that listens on this port and was started as our server.
    $owners=@(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique)
    foreach ($owner in $owners) {
        $process=Get-CimInstance Win32_Process -Filter "ProcessId=$owner"
        if (!$process -or $process.CommandLine -notmatch 'server[\\/]app\.py') {throw "Port $Port ist von einem anderen Programm belegt. Bitte start.cmd -Port 18765 verwenden."}
        Stop-Process -Id $owner -Force
    }
    for ($i=0;$i -lt 20;$i++) {
        if (!(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)) {return}
        Start-Sleep -Milliseconds 250
    }
    throw 'Der alte ImmoSteuer-Server ließ sich nicht beenden. Bitte Windows neu starten und start.cmd erneut öffnen.'
}

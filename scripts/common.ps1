# Shared Windows setup functions. No permanent execution-policy changes.
function Find-Python {
    # Without Python, Windows offers a Store placeholder that writes to stderr. With 'Stop' that would abort the installation.
    $ErrorActionPreference='Continue'
    foreach ($candidate in @((Get-Command python.exe -ErrorAction SilentlyContinue).Source, "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe", "$env:ProgramFiles\Python312\python.exe", "$env:LOCALAPPDATA\ImmoSteuer\Python312\python.exe")) {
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
    # winget is missing or fails on some computers. What counts is that the program is there afterwards, otherwise it is downloaded directly.
    $isPython=$Id -like 'Python.*'
    $name=if($isPython){'Python'}else{'Ollama'}
    if (Get-Command winget.exe -ErrorAction SilentlyContinue) {
        try {& winget install --id $Id --exact --source winget --accept-package-agreements --accept-source-agreements --silent;$reason="Code $LASTEXITCODE"} catch {$reason=$_.Exception.Message}
    } else {$reason='winget fehlt'}
    Refresh-Path
    if ($(if($isPython){Find-Python}else{Find-Ollama})) {return}
    Write-Host "Der Windows-Paketmanager konnte $name nicht installieren ($reason). $name wird jetzt direkt geladen ..." -ForegroundColor Yellow
    if($isPython){Install-PythonDirect}else{Install-OllamaDirect}
    Refresh-Path
}
function Get-Download([string]$Url,[string]$File) {
    # curl.exe is part of Windows 10 and 11 and much faster than Invoke-WebRequest for large files.
    & "$env:SystemRoot\System32\curl.exe" --fail --location --retry 3 --connect-timeout 30 --progress-bar --output $File $Url
    if ($LASTEXITCODE -ne 0) {throw "Download fehlgeschlagen (Code $LASTEXITCODE): $Url. Bitte Internetverbindung prüfen und install.cmd noch einmal starten."}
}
function Install-PythonDirect {
    # The official Python package of the Python project on nuget.org. It only needs unpacking: no setup, no administrator rights, no conflict with other Python versions.
    $base=Join-Path $env:LOCALAPPDATA 'ImmoSteuer'
    $target=Join-Path $base 'Python312'
    $work=Join-Path $base 'download'
    if (Test-Path -LiteralPath $work) {Remove-Item -LiteralPath $work -Recurse -Force}
    New-Item -ItemType Directory -Force $work | Out-Null
    try {
        $file=Join-Path $work 'python.zip'
        Get-Download 'https://api.nuget.org/v3-flatcontainer/python/3.12.10/python.3.12.10.nupkg' $file
        if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne '0eb85c2dfccccf1b17352de4c397f69194035b7d37149eacc16f1147d93de3b8') {throw 'Der Python-Download ist unvollständig oder verändert. Bitte install.cmd noch einmal starten.'}
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        [IO.Compression.ZipFile]::ExtractToDirectory($file,(Join-Path $work 'files'))
        if (Test-Path -LiteralPath $target) {Remove-Item -LiteralPath $target -Recurse -Force}
        Move-Item -LiteralPath (Join-Path $work 'files\tools') -Destination $target
    } finally {Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue}
}
function Install-OllamaDirect {
    $file=Join-Path $env:TEMP 'ImmoSteuer-OllamaSetup.exe'
    try {
        Get-Download 'https://ollama.com/download/OllamaSetup.exe' $file
        $signature=Get-AuthenticodeSignature -LiteralPath $file
        if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'O="?Ollama') {throw 'Der Ollama-Download ist nicht gültig signiert und wird nicht ausgeführt.'}
        Write-Host 'Ollama wird eingerichtet. Das dauert einige Minuten ...'
        $setup=Start-Process -FilePath $file -ArgumentList '/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART' -PassThru
        $null=$setup.Handle # keeps ExitCode readable after the process has ended
        $setup.WaitForExit() # not -Wait: that would also wait for the Ollama window, which stays open
        if ($setup.ExitCode -ne 0) {throw "Ollama konnte nicht eingerichtet werden (Code $($setup.ExitCode)). Bitte von https://ollama.com/download/windows installieren und install.cmd noch einmal starten."}
    } finally {Remove-Item -LiteralPath $file -Force -ErrorAction SilentlyContinue}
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

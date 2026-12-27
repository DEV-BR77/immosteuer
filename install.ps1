param([ValidateSet('qwen3:4b','qwen3:8b')][string]$Model='qwen3:4b', [ValidateSet('small','medium','large-v3')][string]$WhisperModel='small', [ValidateSet('de_DE-thorsten-medium','de_DE-thorsten-high')][string]$PiperVoice='de_DE-thorsten-medium',[switch]$SkipVoice,[switch]$SkipOcrAssets,[switch]$NoLaunch)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
. (Join-Path $root 'scripts\common.ps1')
try {
    Write-Host '=== ImmoSteuer - Installation ===' -ForegroundColor Cyan
    $python=Find-Python
    if(!$python){Write-Host 'Python 3.12 installieren ...';Install-WithWinget 'Python.Python.3.12';$python=Find-Python}
    if(!$python){throw 'Python 3.10+ konnte nicht gefunden werden.'}
    $ollama=Find-Ollama
    if(!$ollama){Write-Host 'Ollama installieren ...';Install-WithWinget 'Ollama.Ollama';$ollama=Find-Ollama;Close-OllamaWindow}
    if(!$ollama){throw 'Ollama konnte nicht gefunden werden. Siehe https://ollama.com/download/windows'}
    $venv=Join-Path $root '.venv\Scripts\python.exe'
    if(!(Test-Path -LiteralPath $venv)){& $python -m venv (Join-Path $root '.venv');if($LASTEXITCODE -ne 0){throw 'Virtuelle Python-Umgebung konnte nicht erstellt werden.'}}
    Start-Ollama $ollama
    Write-Host "Lokales LLM herunterladen: $Model"
    & $ollama pull $Model
    if($LASTEXITCODE -ne 0){throw 'Ollama-Modell konnte nicht geladen werden.'}
    # PyAV 19 removed metadata_errors, still required by faster-whisper 1.2.1.
    # Model download manager needs huggingface_hub; voice dependencies are installed by default.
    & $venv -m pip install 'huggingface_hub>=0.26,<2' 'faster-whisper>=1.1,<2' 'av>=11,<19' 'piper-tts>=1.3,<2'
    if($LASTEXITCODE -ne 0){throw 'Sprachpakete konnten nicht installiert werden. Python 3.12 x64 empfohlen.'}
    if(!$SkipVoice){
        Write-Host "Offline-Sprachmodelle herunterladen: $WhisperModel / $PiperVoice"
        & $venv (Join-Path $root 'scripts\download_voice.py') --data (Join-Path $root 'data') --whisper $WhisperModel --piper $PiperVoice
        if($LASTEXITCODE -ne 0){throw 'Sprachmodelle konnten nicht geladen werden. Nachinstallation in Einstellungen möglich.'}
    }
    if(!$SkipOcrAssets){
        Write-Host 'PDF- und OCR-Bibliotheken lokal bereitstellen ...'
        & $venv (Join-Path $root 'scripts\download_ocr.py')
        if($LASTEXITCODE -ne 0){throw 'PDF/OCR-Dateien konnten nicht geladen werden. Installation erneut starten.'}
    }
    New-Item -ItemType Directory -Force (Join-Path $root 'data') | Out-Null
    $configPath=Join-Path $root 'data\config.json'
    $config=@{port=8765}
    if(Test-Path -LiteralPath $configPath){try{$existing=Get-Content -Raw -Encoding UTF8 $configPath|ConvertFrom-Json;foreach($property in $existing.PSObject.Properties){$config[$property.Name]=$property.Value}}catch{}}
    $config['model']=$Model
    $config|ConvertTo-Json|Set-Content -Encoding UTF8 $configPath
    Write-Host 'Installation abgeschlossen. Weitere Modelle: Einstellungen > KI- und Sprachmodelle verwalten.' -ForegroundColor Green
    if(!$NoLaunch){& (Join-Path $root 'start.ps1')}
} catch {Write-Host "Installation fehlgeschlagen: $($_.Exception.Message)" -ForegroundColor Red;exit 1}

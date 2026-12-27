param([int]$Port=0)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
. (Join-Path $root 'scripts\common.ps1')
try {
    $configPath=Join-Path $root 'data\config.json'
    if($Port -eq 0 -and (Test-Path -LiteralPath $configPath)){$cfg=Get-Content -Raw -Encoding UTF8 $configPath|ConvertFrom-Json;if($cfg.port){$Port=[int]$cfg.port}}
    if($Port -eq 0){$Port=8765}
    Stop-ImmoSteuer $Port
    Write-Host "ImmoSteuer ist beendet (Port $Port)." -ForegroundColor Green
    Start-Sleep -Seconds 2
} catch {Write-Host "Beenden fehlgeschlagen: $($_.Exception.Message)" -ForegroundColor Red;exit 1}

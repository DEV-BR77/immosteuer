# Runs only on Windows (GitHub Actions) after install.cmd: Ollama starts without a window and comes back after being closed.
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$port=18798
$url="http://127.0.0.1:$port"
function Stop-Ollama { Get-Process 'ollama app','ollama' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep -Seconds 2 }
function Prepare { Invoke-RestMethod "$url/api/assistant/prepare" -Method Post -ContentType 'application/json' -Body '{}' -TimeoutSec 170 }
function Assert($Condition,[string]$What) { if(!$Condition){throw "FAILED: $What"};Write-Host "OK: $What" }

if(Get-Process 'ollama app' -ErrorAction SilentlyContinue){Write-Warning 'The window of Ollama is still open after the installation.'}else{Write-Host 'OK: no Ollama window after the installation'}
Stop-Ollama
$python=Join-Path $root '.venv\Scripts\python.exe'
$server=Start-Process -FilePath $python -ArgumentList 'server/app.py','--port',"$port" -WorkingDirectory $root -WindowStyle Hidden -PassThru
for($i=0;$i -lt 40;$i++){try{$health=Invoke-RestMethod "$url/api/health" -TimeoutSec 5;break}catch{Start-Sleep -Milliseconds 500}}
Assert ($health.backend -and !$health.ollama) 'app runs, Ollama is closed'

$time=Measure-Command {$state=Prepare}
Assert $state.ready "opening the assistant started Ollama and loaded the model ($([int]$time.TotalSeconds) s)"
$windows=@(Get-Process 'ollama*' | Where-Object {$_.MainWindowHandle -ne [IntPtr]::Zero})
Assert ($windows.Count -eq 0) 'Ollama has no window'

Stop-Ollama
$question=[Text.Encoding]::UTF8.GetBytes('{"question":"Antworte nur mit Ja.","year":"2026","context":"","documents":[],"tools":false,"semantic":false}')
$time=Measure-Command {$answer=Invoke-RestMethod "$url/api/chat" -Method Post -ContentType 'application/json; charset=utf-8' -Body $question -TimeoutSec 280}
Assert $answer.answer "question answered although Ollama had been closed ($([int]$time.TotalSeconds) s)"
Stop-Process -Id $server.Id -Force

# Runs only on Windows (GitHub Actions): a leftover old server, replacing it, closing the window, the folder dialog.
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$port=18799
$url="http://127.0.0.1:$port"
$old=Join-Path ([IO.Path]::GetTempPath()) 'immosteuer-old'

function Listener { (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess }
function Wait-Until([scriptblock]$Condition,[string]$What,[int]$Seconds=60) {
    for($i=0;$i -lt $Seconds*2;$i++){if(& $Condition){Write-Host "OK: $What";return};Start-Sleep -Milliseconds 500}
    Get-ChildItem (Join-Path $root 'data') -Filter 'server-start.*' -ErrorAction SilentlyContinue | ForEach-Object {Write-Host "--- $($_.Name)";Get-Content $_.FullName}
    throw "FAILED: $What"
}
function Config { try{Invoke-RestMethod "$url/api/config" -TimeoutSec 3}catch{$null} }
function Start-App { Start-Process -FilePath (Join-Path $root 'start.cmd') -ArgumentList '-NoBrowser','-Port',"$port" -PassThru }

$expected=[regex]::Match((Get-Content -Raw -Encoding UTF8 (Join-Path $root 'dist\js\version.js')),"APP_VERSION='([^']+)'").Groups[1].Value

# 1. The server of an earlier version keeps running without a window, like after closing the start window.
git -C $root worktree add --force $old 39a6a84
if($LASTEXITCODE -ne 0){throw 'Old version not available.'}
$orphan=Start-Process -FilePath (Get-Command python.exe).Source -ArgumentList 'server/app.py','--port',"$port" -WorkingDirectory $old -WindowStyle Hidden -PassThru
Wait-Until {Config} 'old server is running'
if((Config).version){throw 'The old server should not know its version.'}

# 2. start.cmd replaces it.
$first=Start-App
Wait-Until {(Config).version -eq $expected -and !(Config).outdated} "start.cmd replaced the old server, version $expected"
if(!$orphan.HasExited){throw 'The old server is still running.'}

# 3. Opening start.cmd again replaces our own server too.
$before=Listener
$second=Start-App
Wait-Until {$now=Listener;$now -and $now -ne $before -and (Config).version -eq $expected} 'second start.cmd started a new server'
Wait-Until {$first.HasExited -or !(Get-CimInstance Win32_Process -Filter "ParentProcessId=$($first.Id) AND Name='powershell.exe'")} 'first start window has finished'

# 4. The folder dialog opens in front, cancelling returns an empty path.
Add-Type -Namespace Native -Name Window -MemberDefinition '[DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern IntPtr FindWindow(string c,string t);[DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);'
$title="Ordner f$([char]0xFC)r die Sicherung ausw$([char]0xE4)hlen"
$request=Start-Job -ArgumentList $url {param($url) Invoke-RestMethod "$url/api/folder/choose" -Method Post -ContentType 'application/json' -Body '{"start":""}' -TimeoutSec 90 | ConvertTo-Json -Compress}
Wait-Until {[Native.Window]::FindWindow([NullString]::Value,$title) -ne [IntPtr]::Zero} 'folder dialog is open' 30
Start-Sleep -Seconds 2
try{
    Add-Type -AssemblyName System.Windows.Forms,System.Drawing
    $size=[Windows.Forms.SystemInformation]::VirtualScreen
    $image=New-Object Drawing.Bitmap $size.Width,$size.Height
    [Drawing.Graphics]::FromImage($image).CopyFromScreen($size.Location,[Drawing.Point]::Empty,$size.Size)
    $image.Save((Join-Path $root 'folder-dialog.png'))
}catch{Write-Warning "No screenshot: $_"}
[void][Native.Window]::PostMessage([Native.Window]::FindWindow([NullString]::Value,$title),0x10,[IntPtr]::Zero,[IntPtr]::Zero)
$answer=$request | Wait-Job -Timeout 30 | Receive-Job
if($answer -ne '{"directory":""}'){throw "Unexpected answer of the folder dialog: $answer"}
Write-Host 'OK: cancelling the dialog returns no folder'

# 5. Closing the start window ends the server.
$window=Get-CimInstance Win32_Process -Filter "ParentProcessId=$($second.Id) AND Name='powershell.exe'"
if(!$window){throw 'Start window not found.'}
Stop-Process -Id $window.ProcessId -Force
Wait-Until {!(Listener)} 'server stopped with the start window' 20

# 6. stop.cmd ends a server without a window; two servers never share the port.
$orphan=Start-Process -FilePath (Get-Command python.exe).Source -ArgumentList 'server/app.py','--port',"$port" -WorkingDirectory $root -WindowStyle Hidden -PassThru
Wait-Until {Config} 'server without window is running'
$twin=Start-Process -FilePath (Get-Command python.exe).Source -ArgumentList 'server/app.py','--port',"$port" -WorkingDirectory $root -WindowStyle Hidden -PassThru
Wait-Until {$twin.HasExited} 'a second server on the same port is refused' 20
Start-Process -FilePath (Join-Path $root 'stop.cmd') -ArgumentList '-Port',"$port" -Wait
Wait-Until {!(Listener) -and $orphan.HasExited} 'stop.cmd ended the server' 20
git -C $root worktree remove --force $old

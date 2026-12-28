# Runs only on Windows (GitHub Actions): update a copy of the app from a local release feed, then survive a broken release.
$ErrorActionPreference='Stop'
$repo=Split-Path $PSScriptRoot -Parent
$base=Join-Path ([IO.Path]::GetTempPath()) "immosteuer-update-$PID"
$app=Join-Path $base 'Immo Steuer' # a blank in the path like on many computers
$feed=Join-Path $base 'feed'
$port=18797;$feedPort=18796
$url="http://127.0.0.1:$port";$feedUrl="http://127.0.0.1:$feedPort"
$python=Join-Path $repo '.venv\Scripts\python.exe'
$utf8=New-Object Text.UTF8Encoding $false

function Wait-Until([scriptblock]$Condition,[string]$What,[int]$Seconds=90) {
    $end=(Get-Date).AddSeconds($Seconds)
    while((Get-Date) -lt $end){if(& $Condition){Write-Host "OK: $What";return};Start-Sleep -Milliseconds 500}
    Get-ChildItem (Join-Path $app 'data') -Include 'server-start.*','window*.log' -Recurse -Depth 0 -ErrorAction SilentlyContinue | ForEach-Object {Write-Host "--- $($_.Name)";Get-Content $_.FullName}
    throw "FAILED: $What"
}
function Assert([bool]$Condition,[string]$What) { if(!$Condition){throw "FAILED: $What"};Write-Host "OK: $What" }
function Edit([string]$File,[string]$Pattern,[string]$Value) {
    $text=[IO.File]::ReadAllText($File);$changed=[regex]::Replace($text,$Pattern,$Value)
    if(![regex]::IsMatch($text,$Pattern)){throw "Nothing to change in $File"}
    [IO.File]::WriteAllText($File,$changed,$utf8)
}
function Copy-App([string]$Target,[string]$Version) {
    New-Item -ItemType Directory -Force $Target | Out-Null
    git -C $repo archive --format=zip -o "$base\source.zip" HEAD
    Expand-Archive "$base\source.zip" $Target -Force
    Edit "$Target\dist\js\version.js" "APP_VERSION='[^']+'" "APP_VERSION='$Version'"
    Edit "$Target\server\updater.py" "RELEASE_API = '[^']+'" "RELEASE_API = '$feedUrl/latest.json'"
    Edit "$Target\start.ps1" 'installerLimit=\d+' 'installerLimit=25'
    Edit "$Target\server\updater.py" "DOWNLOAD_PREFIX = '[^']+'" "DOWNLOAD_PREFIX = '$feedUrl/'"
}
function Publish([string]$Folder,[string]$Version) {
    $zip=Join-Path $feed 'ImmoSteuer.zip'
    Remove-Item $zip -ErrorAction SilentlyContinue
    & $python -c "import shutil,sys;shutil.make_archive(sys.argv[1],'zip',sys.argv[2],'ImmoSteuer')" (Join-Path $feed 'ImmoSteuer') $Folder
    $hash=(Get-FileHash $zip).Hash.ToLower()
    $release=@{tag_name="v$Version";body='Test';assets=@(@{name='ImmoSteuer.zip';digest="sha256:$hash";browser_download_url="$feedUrl/ImmoSteuer.zip"})}
    [IO.File]::WriteAllText((Join-Path $feed 'latest.json'),($release|ConvertTo-Json -Depth 5),$utf8)
}
function Open-Window([string]$Log) {
    # Like a double click, but what the window shows can be read when something fails.
    $line='/c ""{0}" -NoBrowser -Port {1} > "{2}" 2>&1"' -f (Join-Path $app 'start.cmd'),$port,(Join-Path $app "data\$Log")
    Start-Process -FilePath cmd.exe -ArgumentList $line -PassThru
}
function Config { try{Invoke-RestMethod "$url/api/config" -TimeoutSec 3}catch{$null} }
function Post([string]$Path) { Invoke-RestMethod "$url$Path" -Method Post -ContentType 'application/json' -Body '{}' -TimeoutSec 120 }

New-Item -ItemType Directory -Force $feed | Out-Null
$server=Start-Process -FilePath $python -ArgumentList '-m','http.server',"$feedPort",'--bind','127.0.0.1','--directory',"`"$feed`"" -WindowStyle Hidden -PassThru
$window=$null
try {
    Copy-App $app '0.4.0 · Beta 1'
    & $python -m venv (Join-Path $app '.venv')
    New-Item -ItemType Directory -Force "$app\dist\vendor","$app\data" | Out-Null
    Set-Content "$app\dist\vendor\marker.js" 'keep'
    Copy-App "$base\good\ImmoSteuer" '0.4.0'
    [IO.File]::WriteAllText("$base\good\ImmoSteuer\install.ps1",'param([switch]$NoLaunch,[string]$Model) Set-Content (Join-Path $PSScriptRoot "data\installed.txt") $Model',$utf8)
    Set-Content "$base\good\ImmoSteuer\server\brand_new.py" '# new'
    Publish "$base\good" '0.4.0'

    # 1. The app offers and installs the new version, the start window stays the same.
    $window=Open-Window 'window1.log'
    Wait-Until {(Config).version -like '0.4.0*Beta 1'} 'the beta is running'
    Assert ((Invoke-RestMethod "$url/api/update").release.version -eq '0.4.0') 'new version is offered'
    $vault=(Get-FileHash "$app\data\vault.sqlite3").Hash
    $done=Post '/api/update/install'
    Wait-Until {(Config).version -eq '0.4.0'} 'version 0.4.0 is running'
    Wait-Until {(Invoke-RestMethod "$url/api/update" -TimeoutSec 5).result -eq 'done'} 'the app reports the update' 30
    Assert ((Get-FileHash "$app\data\vault.sqlite3").Hash -eq $vault -and (Test-Path "$($done.backup)\vault.sqlite3")) 'data unchanged and saved'
    Assert ((Test-Path "$app\dist\vendor\marker.js") -and (Test-Path "$app\server\brand_new.py")) 'libraries kept, new files added'
    Assert ((Get-Content "$app\data\installed.txt") -eq 'qwen3:4b') 'changed installer was run'

    # 2. A release that does not start is taken back.
    Copy-App "$base\bad\ImmoSteuer" '9.9.10'
    [IO.File]::WriteAllText("$base\bad\ImmoSteuer\server\app.py",'raise SystemExit("broken")',$utf8)
    Copy-Item "$base\good\ImmoSteuer\install.ps1" "$base\bad\ImmoSteuer\install.ps1" -Force
    Set-Content "$base\bad\ImmoSteuer\server\only_in_bad.py" '# bad'
    Publish "$base\bad" '9.9.10'
    Assert ((Post '/api/update/check').release.version -eq '9.9.10') 'broken version is offered'
    [void](Post '/api/update/install')
    Wait-Until {!(Config)} 'server stopped for the update'
    Wait-Until {(Config).version -eq '0.4.0'} 'version 0.4.0 is back'
    Wait-Until {(Invoke-RestMethod "$url/api/update" -TimeoutSec 5).result -eq 'failed'} 'the app reports the failed update' 30
    Assert (!(Test-Path "$app\server\only_in_bad.py") -and (Test-Path "$app\server\brand_new.py")) 'files of the broken version are gone'

    # 3. A step that hangs is ended after its time limit, together with everything it started.
    Remove-Item "$base\bad" -Recurse -Force
    Copy-App "$base\bad\ImmoSteuer" '9.9.11'
    [IO.File]::WriteAllText("$base\bad\ImmoSteuer\install.ps1",'param([switch]$NoLaunch,[string]$Model) ping.exe -n 900 127.0.0.1',$utf8)
    Publish "$base\bad" '9.9.11'
    Assert ((Post '/api/update/check').release.version -eq '9.9.11') 'version with a hanging installer is offered'
    [void](Post '/api/update/install')
    Wait-Until {Get-Process ping -ErrorAction SilentlyContinue} 'the installer hangs'
    Wait-Until {(Config).version -eq '0.4.0'} 'version 0.4.0 is back after the time limit'
    Wait-Until {(Invoke-RestMethod "$url/api/update" -TimeoutSec 5).result -eq 'failed'} 'the app reports the failed update' 30
    $reason=(Invoke-RestMethod "$url/api/update").reason;Write-Host $reason
    Assert ($reason -match 'zu lange gedauert' -and !(Get-Process ping -ErrorAction SilentlyContinue)) 'reason is shown, nothing keeps running'
    Assert ((Get-FileHash "$app\data\vault.sqlite3").Hash -eq $vault) 'data still unchanged'

    # 4. An update interrupted half way, for example by switching off the computer, is undone at the next start.
    & (Join-Path $app 'stop.cmd') -Port $port
    Wait-Until {!(Config)} 'server stopped' 20
    & $python -c "import sys;sys.path.insert(0,sys.argv[1]+'/server');import updater,shutil;from pathlib import Path;r=Path(sys.argv[1]);shutil.copytree(sys.argv[2],r/'data/update/new');shutil.copy(r/'server/updater.py',r/'data/update/updater.py');updater.apply(r)" $app "$base\bad\ImmoSteuer"
    if($LASTEXITCODE -ne 0){throw 'Could not prepare the interrupted update.'}
    $window=Open-Window 'window2.log'
    Wait-Until {(Config).version -eq '0.4.0'} 'interrupted update was undone'
} finally {
    if(Test-Path (Join-Path $app 'stop.cmd')){& (Join-Path $app 'stop.cmd') -Port $port}
    Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue
}

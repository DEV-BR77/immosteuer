# Runs only on Windows (GitHub Actions): install the current release, enter data, update to the given package like the button in the app does.
param([Parameter(Mandatory)][string]$Package,[Parameter(Mandatory)][string]$Version,[int]$Rounds=1)
$ErrorActionPreference='Stop'
$base=Join-Path $env:RUNNER_TEMP 'upgrade';$feed=Join-Path $base 'feed';$app=Join-Path $base 'Immo Steuer\ImmoSteuer'
$port=8765;$url="http://127.0.0.1:$port";$feedUrl='http://127.0.0.1:18796'
$utf8=New-Object Text.UTF8Encoding $false
$env:PLAYWRIGHT="$env:RUNNER_TEMP\browser\node_modules\playwright-core"
$env:CHECK_PASSWORD='Test-'+[guid]::NewGuid()

function Edit([string]$File,[string]$Pattern,[string]$Value) {
    $text=[IO.File]::ReadAllText($File)
    if(![regex]::IsMatch($text,$Pattern)){throw "Nothing to change in $File"}
    [IO.File]::WriteAllText($File,[regex]::Replace($text,$Pattern,$Value),$utf8)
}
function Config { try{Invoke-RestMethod "$url/api/config" -TimeoutSec 3}catch{$null} }
function Wait-Until([scriptblock]$Condition,[string]$What,[int]$Seconds) {
    $end=(Get-Date).AddSeconds($Seconds)
    while((Get-Date) -lt $end){if(& $Condition){Write-Host "OK: $What";return};Start-Sleep 1}
    Get-ChildItem "$app\data" -File | Where-Object Name -match 'log$' | ForEach-Object {Write-Host "--- $($_.Name)";Get-Content $_.FullName}
    throw "FAILED: $What"
}

New-Item -ItemType Directory -Force $feed | Out-Null
curl.exe -sSfL -o "$base\old.zip" https://github.com/DEV-BR77/immosteuer/releases/latest/download/ImmoSteuer.zip
if($LASTEXITCODE -ne 0){throw 'Download of the current release failed'}
Expand-Archive "$base\old.zip" (Split-Path $app)
$old=[regex]::Match([IO.File]::ReadAllText("$app\dist\js\version.js"),"APP_VERSION='([^']+)'").Groups[1].Value
if($old -eq $Version){Write-Host "$Version is already the current release.";exit 0}
Edit "$app\server\updater.py" "RELEASE_API = '[^']+'" "RELEASE_API = '$feedUrl/latest.json'"
Edit "$app\server\updater.py" "DOWNLOAD_PREFIX = '[^']+'" "DOWNLOAD_PREFIX = '$feedUrl/'"

# The package as it would be released: without the word for a pre-release in its version.
Expand-Archive $Package "$base\new"
Edit "$base\new\ImmoSteuer\dist\js\version.js" "APP_VERSION='[^']+'" "APP_VERSION='$Version'"
python -c "import shutil,sys;shutil.make_archive(sys.argv[1],'zip',sys.argv[2],'ImmoSteuer')" "$feed\ImmoSteuer" "$base\new"
$release=@{tag_name="v$Version";body='Test';assets=@(@{name='ImmoSteuer.zip';digest="sha256:$((Get-FileHash "$feed\ImmoSteuer.zip").Hash.ToLower())";browser_download_url="$feedUrl/ImmoSteuer.zip"})}
[IO.File]::WriteAllText("$feed\latest.json",($release|ConvertTo-Json -Depth 5),$utf8)
$server=Start-Process python -ArgumentList '-m','http.server','18796','--bind','127.0.0.1','--directory',"`"$feed`"" -WindowStyle Hidden -PassThru
try {
    cmd /c "`"$app\install.cmd`" -NoLaunch < nul"
    if($LASTEXITCODE -ne 0){throw 'install.cmd failed'}
    robocopy $app "$base\fresh" /MIR /XD .venv voice vendor /NFL /NDL /NJH /NJS /NP | Out-Null
  foreach($round in 1..$Rounds){
    Write-Host "=== Update $round of $Rounds"
    if($round -gt 1){
        cmd /c "`"$app\stop.cmd`" < nul"
        robocopy "$base\fresh" $app /MIR /XD .venv voice vendor /NFL /NDL /NJH /NJS /NP | Out-Null
        if($LASTEXITCODE -ge 8){throw 'Could not go back to the old version'}
    }
    Start-Process cmd.exe -ArgumentList "/c `"`"$app\start.cmd`" -NoBrowser > `"$app\data\window.log`" 2>&1`""
    Wait-Until {(Config).version -eq $old} "version $old is running" 90
    node tests\upgrade-check.cjs create $url
    if($LASTEXITCODE -ne 0){throw 'Entering the data failed'}
    node tests\upgrade-check.cjs update $url $Version
    if($LASTEXITCODE -ne 0){
        Get-ChildItem "$app\data" -File | Where-Object Name -match 'log$' | ForEach-Object {Write-Host "--- $($_.Name)";Get-Content $_.FullName -Tail 60}
        Get-ChildItem "$app\data\update" -ErrorAction SilentlyContinue | Out-Host
        Config | Out-Host
        throw 'The update failed'
    }
    node tests\upgrade-check.cjs verify $url
    if($LASTEXITCODE -ne 0){throw 'The data did not survive'}
    Get-Content "$app\data\window.log" -Encoding UTF8 | Select-Object -Last 8
  }
} finally {
    if(Test-Path "$app\stop.cmd"){cmd /c "`"$app\stop.cmd`" < nul"}
    Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue
}

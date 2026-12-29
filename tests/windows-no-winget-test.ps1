# Runs only on Windows (GitHub Actions): install.cmd on a computer without Python and with a winget that is missing or fails.
param([ValidateSet('fails','missing')][string]$Winget='fails')
$ErrorActionPreference='Stop'
if(!$env:GITHUB_ACTIONS){throw 'This test changes PATH and removes the Python launcher. Only for GitHub Actions.'}
$root=Split-Path $PSScriptRoot -Parent
. (Join-Path $root 'scripts\common.ps1')
function Assert($Condition,[string]$What) { if(!$Condition){throw "FAILED: $What"};Write-Host "OK: $What" }

# Every folder on PATH with a Python, a winget or an Ollama disappears, also for Refresh-Path.
function Remove-Tools([string]$Path) {
    $keep=foreach($folder in ($Path -split ';')){
        if(!$folder -or $folder -like '*WindowsApps*'){continue}
        $tools=@('python.exe','winget.exe','ollama.exe' | Where-Object {Test-Path -LiteralPath (Join-Path $folder $_)})
        if($tools.Count -eq 0){$folder}
    }
    return $keep -join ';'
}
Remove-Item "$env:SystemRoot\py.exe" -Force -ErrorAction SilentlyContinue
$fake=''
if($Winget -eq 'fails'){
    # where.exe does not know these arguments and ends with an error, just like a broken winget.
    $fake=Join-Path $env:RUNNER_TEMP 'fake';New-Item -ItemType Directory -Force $fake | Out-Null
    Copy-Item "$env:SystemRoot\System32\where.exe" (Join-Path $fake 'winget.exe')
}
foreach($scope in 'Machine','User'){[Environment]::SetEnvironmentVariable('Path',(Remove-Tools ([Environment]::GetEnvironmentVariable('Path',$scope))),$scope)}
$env:Path=(Remove-Tools $env:Path)
if($fake){$env:Path="$fake;$env:Path"}
if(Test-Path "$env:ProgramFiles\Python312"){Rename-Item "$env:ProgramFiles\Python312" 'Python312-hidden'}

Assert (!(Find-Python)) 'no Python before the installation'
Assert (!(Find-Ollama)) 'no Ollama before the installation'
Assert ([bool](Get-Command winget.exe -ErrorAction SilentlyContinue) -eq ($Winget -eq 'fails')) "winget: $Winget"
cmd /c "`"$root\install.cmd`" -NoLaunch < nul"
Assert ($LASTEXITCODE -eq 0) 'install.cmd finished'
$base=& (Join-Path $root '.venv\Scripts\python.exe') -c 'import sys; print(sys.base_prefix)'
Assert ($base -eq "$env:LOCALAPPDATA\ImmoSteuer\Python312") "the app uses the downloaded Python ($base)"
Assert (Find-Ollama) 'Ollama is installed'
Assert (!(Test-Path "$env:LOCALAPPDATA\ImmoSteuer\download")) 'no leftovers of the download'

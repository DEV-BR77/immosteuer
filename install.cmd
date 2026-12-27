@echo off
setlocal
if not exist "%~dp0install.ps1" (
  echo Bitte zuerst die ZIP-Datei entpacken: Rechtsklick auf die ZIP-Datei, "Alle extrahieren".
  echo Danach install.cmd im entpackten Ordner starten.
  pause
  exit /b 1
)
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1" %*
if errorlevel 1 pause

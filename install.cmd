@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "STUDIO_PS=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
if exist "%STUDIO_PS%" goto run
where.exe pwsh.exe >nul 2>&1
if errorlevel 1 goto missing
set "STUDIO_PS=pwsh.exe"
:run
"%STUDIO_PS%" -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1" %*
exit /b %errorlevel%
:missing
>&2 echo BuatanMalaysia AI by Hex requires Windows PowerShell 5.1 or PowerShell 7.
exit /b 1

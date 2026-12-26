@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist server.js (
  echo Please extract the zip file first, then run this file in the extracted folder.
  pause
  exit /b 1
)
set "NODE="
for /f "delims=" %%N in ('where node 2^>nul') do if not defined NODE set "NODE=%%N"
if not defined NODE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE=%ProgramFiles%\nodejs\node.exe"
for %%D in (C D E F G H) do if not defined NODE if exist "%%D:\node.exe" set "NODE=%%D:\node.exe"
for %%D in (C D E F G H) do if not defined NODE if exist "%%D:\nodejs\node.exe" set "NODE=%%D:\nodejs\node.exe"
if not defined NODE (
  echo Node.js was not found. Install the LTS version from https://nodejs.org and run this file again.
  pause
  exit /b 1
)
set "CFDIR=%LOCALAPPDATA%\VirtualTown"
set "CLOUDFLARED=%CFDIR%\cloudflared.exe"
if exist "%CLOUDFLARED%" goto run
if exist "%~dp0cloudflared.exe" (
  set "CLOUDFLARED=%~dp0cloudflared.exe"
  goto run
)
if not exist "%CFDIR%" mkdir "%CFDIR%"
set "CFTMP=%CFDIR%\download-%RANDOM%%RANDOM%.tmp"
echo Downloading cloudflared from Cloudflare, about 56 MB. This happens only once.
curl.exe -fL -o "%CFTMP%" https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe
if errorlevel 1 goto failed
move /y "%CFTMP%" "%CLOUDFLARED%" >nul
if errorlevel 1 goto failed
goto run
:failed
echo.
echo Download failed. Please send a screenshot of this window.
echo Folder: %CFDIR%
pause
exit /b 1
:run
if exist "node_modules\ws\package.json" if exist "node_modules\qrcode\package.json" goto start
echo Installing required packages. This happens only once and needs the internet.
for %%I in ("%NODE%") do set "PATH=%%~dpI;%PATH%"
call npm ci --omit=dev --no-audit --no-fund
if not errorlevel 1 goto start
echo.
echo Package install failed. Check the internet connection and run this file again.
pause
exit /b 1
:start
"%NODE%" server.js --open --online
pause

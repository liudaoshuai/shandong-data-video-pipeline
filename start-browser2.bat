@echo off
rem ============================================================
rem  Muse remote browser 2 - NEW account (wallpaper account)
rem  Double-click this file to start the browser for the NEW
rem  Xiaohongshu account. It first closes the currently running
rem  Chrome, then starts Chrome with its own separate profile in
rem  C:\musebrowser\profile2 and opens the local debug port 9222
rem  (localhost only, by design). The old account's profile in
rem  C:\musebrowser\profile is NOT touched.
rem ============================================================
set BASE=C:\musebrowser
set CHROME=

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe
if not defined CHROME if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe
if not defined CHROME if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" set CHROME=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe

if not defined CHROME (
  echo.
  echo  Google Chrome was not found on this computer.
  echo  Please run install-browser.bat first, then try again.
  echo.
  pause
  exit /b 1
)

rem Close the currently running Chrome so the debug port frees up.
taskkill /F /IM chrome.exe >nul 2>&1
ping -n 6 127.0.0.1 >nul

if not exist "%BASE%\profile2" mkdir "%BASE%\profile2"
if not exist "%BASE%\inbox" mkdir "%BASE%\inbox"

start "" "%CHROME%" --user-data-dir="%BASE%\profile2" --remote-debugging-port=9222 --no-first-run --no-default-browser-check --window-size=1280,900 --window-position=0,0 https://creator.xiaohongshu.com
exit /b 0

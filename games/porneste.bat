@echo off
cd /d "%~dp0"
set PORT=8765
start "" "http://localhost:%PORT%/index.html"
where python >nul 2>nul && (python -m http.server %PORT% --bind 127.0.0.1) || (py -m http.server %PORT% --bind 127.0.0.1)
pause

@echo off
cd /d "%~dp0"
echo PC: http://localhost:8731/
echo iPhone: use Safari on the same network:
powershell -NoProfile -Command "Get-NetIPConfiguration | Where-Object {$_.IPv4DefaultGateway} | ForEach-Object { 'http://' + $_.IPv4Address.IPAddress + ':8731/' }"
echo Press Ctrl+C to stop.
python -m http.server 8731 --bind 0.0.0.0
pause

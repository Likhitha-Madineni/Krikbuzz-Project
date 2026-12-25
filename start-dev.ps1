# Starts both Krikbuzz Live Backend (8080) and Frontend (5173) in separate windows
Start-Process powershell -ArgumentList '-NoExit', '-Command', 'cd D:\krikbuzz-live\backend; Write-Host "Krikbuzz Backend (port 8080) - DO NOT CLOSE" -ForegroundColor Green; mvn spring-boot:run'
Start-Process powershell -ArgumentList '-NoExit', '-Command', 'cd D:\krikbuzz-live\frontend; Write-Host "Krikbuzz Frontend (port 5173) - DO NOT CLOSE" -ForegroundColor Cyan; npm run dev'
Write-Host "Launched both Backend and Frontend in separate PowerShell windows!" -ForegroundColor Green

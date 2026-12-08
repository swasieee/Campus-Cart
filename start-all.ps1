$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$javac = (Get-Command javac -ErrorAction SilentlyContinue).Source
$java = (Get-Command java -ErrorAction SilentlyContinue).Source
if (-not $javac -or (Test-Path "C:\Program Files\Java\jdk-27.0.1.0.3\bin\javac.exe")) {
    $javac = "C:\Program Files\Java\jdk-27.0.1.0.3\bin\javac.exe"
    $java = "C:\Program Files\Java\jdk-27.0.1.0.3\bin\java.exe"
}

Write-Host "Compiling Java core-service..."
New-Item -ItemType Directory -Force -Path "$root\core-service\out" | Out-Null
& $javac -d "$root\core-service\out" "$root\core-service\src\main\java\com\campusexchange\*.java"

Write-Host "Starting core-service (port 8080)..."
$coreProc = Start-Process -FilePath $java -ArgumentList "-cp", "$root\core-service\out", "com.campusexchange.Main" -WorkingDirectory "$root\core-service" -PassThru -NoNewWindow

Write-Host "Starting engine-service (port 8000)..."
$engineProc = Start-Process -FilePath "$root\engine-service\.venv\Scripts\python.exe" -ArgumentList "-m", "uvicorn", "main:app", "--port", "8000" -WorkingDirectory "$root\engine-service" -PassThru -NoNewWindow

Write-Host "Starting frontend (port 5173)..."
$frontProc = Start-Process -FilePath "npm.cmd" -ArgumentList "run", "dev" -WorkingDirectory "$root\frontend" -PassThru -NoNewWindow

Write-Host ""
Write-Host "Campus-Cart is running:"
Write-Host "  Frontend:       http://localhost:5173"
Write-Host "  Core API:       http://localhost:8080/health"
Write-Host "  Engine Service: http://localhost:8000/health"
Write-Host "Press Ctrl+C to stop."

try {
    Wait-Process -Id $coreProc.Id, $engineProc.Id, $frontProc.Id
} finally {
    foreach ($p in @($coreProc, $engineProc, $frontProc)) {
        if ($p -and -not $p.HasExited) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue }
    }
}

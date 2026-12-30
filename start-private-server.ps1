# Dedicated Private College Server Launcher (Windows)
# Builds the React frontend if needed, then hosts ONLY your college on your Wi-Fi / LAN.
$ErrorActionPreference = "Stop"

if (-not (Test-Path ".env")) {
  Copy-Item ".env.example" ".env"
  Write-Host "Created .env from .env.example — edit COLLEGE_NAME and PRIVATE_INVITE_CODE anytime." -ForegroundColor Yellow
}

if (-not (Test-Path "frontend/dist/index.html")) {
  Write-Host "Building frontend bundle..." -ForegroundColor Cyan
  Push-Location "frontend"
  npm install
  npm run build
  Pop-Location
}

Write-Host "Starting Dedicated Private College Server on College Wi-Fi LAN..." -ForegroundColor Green
node server.mjs --lan

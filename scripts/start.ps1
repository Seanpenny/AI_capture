param(
    [switch]$Docker
)

if ($Docker) {
    Write-Host "Starting full stack with Docker..."
    docker compose up --build -d
    Write-Host "Backend: http://localhost:8000"
    Write-Host "Frontend: http://localhost:80"
    exit
}

Write-Host "Starting development backend..."
Set-Location backend

if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
    Write-Host "Created .env from .env.example"
}

if (-not (Test-Path venv)) {
    python -m venv venv
    & .\venv\Scripts\Activate.ps1
    pip install -r requirements.txt
}
else {
    & .\venv\Scripts\Activate.ps1
}

Write-Host "Starting backend on http://localhost:8000 ..."
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

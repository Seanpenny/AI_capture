#!/bin/bash
set -e

echo "=== EMP Capturing AI - Start Script ==="

if [ "$1" = "docker" ]; then
    echo "Starting full stack with Docker..."
    docker compose up --build -d
    echo "Backend: http://localhost:8000"
    echo "Frontend: http://localhost:80"
    echo "Run 'docker compose logs -f' to follow logs."
    exit 0
fi

echo "Starting development backend..."
cd backend
if [ ! -f .env ]; then
    cp .env.example .env
    echo "Created .env from .env.example - edit it with your settings."
fi

if [ ! -d "venv" ]; then
    python -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
fi

source venv/bin/activate
echo "Starting backend on http://localhost:8000 ..."
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

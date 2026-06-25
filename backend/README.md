# EMP Capturing AI Backend

Production-hardened backend for medical form AI extraction, validation, and approval.

## Architecture

- **FastAPI** — async Python web framework
- **PostgreSQL** — primary database (SQLite fallback for development)
- **SQLModel / SQLAlchemy** — ORM with Alembic migrations
- **Celery + Redis** — background worker queue for OCR/extraction tasks
- **EasyOCR / PaddleOCR** — local OCR engines
- **LangChain** — modular extraction pipeline with rule-based and LLM agents
- **JWT auth** — access + refresh tokens, bcrypt passwords, role-based access
- **Structured logging** — JSON logs with request tracking

## Quick Start

### Prerequisites

- Python 3.11+
- PostgreSQL 15+ (or use SQLite for dev)
- Redis 7+ (for worker queue)

### Local Development

```powershell
# Clone and enter backend
cd backend

# Create virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your settings (or keep defaults for SQLite)

# Run the server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Docker

From the project root:

```powershell
docker compose up --build -d
```

### Default Login

- Email: `admin@example.com`
- Password: `password123`

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `SECRET_KEY` | JWT signing secret | required |
| `DATABASE_URL` | PostgreSQL connection | `sqlite:///./app.db` |
| `REDIS_URL` | Redis connection | `redis://localhost:6379/0` |
| `BACKEND_CORS_ORIGINS` | Allowed CORS origins | `http://localhost:5173` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT access token TTL | 1440 |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Refresh token TTL | 7 |
| `LOG_LEVEL` | Logging level | INFO |
| `OCR_ENGINE` | OCR backend | easyocr |

## API Endpoints

### Auth
- `POST /api/auth/login` — Login, returns access + refresh tokens
- `POST /api/auth/refresh` — Refresh access token
- `GET /api/auth/me` — Current user info

### Batches
- `GET /api/batches` — List batches
- `POST /api/batches/generate-demo` — Create demo batch
- `GET /api/batches/{id}` — Batch details

### Documents
- `GET /api/documents` — List documents
- `GET /api/documents/{id}` — Document with fields, OCR, validation
- `POST /api/documents/{id}/process` — Run extraction pipeline
- `PATCH /api/documents/{id}/fields` — Update field value
- `POST /api/documents/{id}/approve` — Approve document

### Queue & Reports
- `GET /api/queue` — Pending documents
- `GET /api/reports/summary` — Aggregate metrics
- `GET /api/audit` — Audit log entries
- `GET /api/health` — System health

### Admin
- `GET /api/users` — List users
- `GET /api/settings` — System settings

## Project Structure

```
backend/
├── app/
│   ├── main.py              # FastAPI app, middleware, startup
│   ├── routes.py            # API route handlers
│   ├── models.py            # SQLModel database models
│   ├── database.py          # DB engine, session, init
│   ├── auth.py              # JWT auth, role guards
│   ├── schemas.py           # Pydantic request/response schemas
│   ├── audit.py             # Audit logging utilities
│   ├── worker.py            # Celery task definitions
│   └── services/
│       ├── ocr_service.py         # OCR engine abstraction
│       ├── langchain_pipeline.py  # Field extraction pipeline
│       ├── form_generator.py      # Demo form image generator
│       ├── validation_service.py  # Field validation rules
│       └── confidence_service.py  # Confidence scoring
├── storage/
│   ├── forms/               # Generated form images
│   └── thumbnails/          # Thumbnail previews
├── .env                     # Environment variables
├── requirements.txt
└── README.md
```

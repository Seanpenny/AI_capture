import os
import uuid
import logging
import structlog
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from dotenv import load_dotenv

from .database import init_db, get_session
from .routes import router, seed_default_data

load_dotenv()

structlog.configure(
    processors=[
        structlog.stdlib.filter_by_level,
        structlog.stdlib.add_logger_name,
        structlog.stdlib.add_log_level,
        structlog.stdlib.PositionalArgumentsFormatter(),
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        structlog.processors.JSONRenderer(),
    ],
    context_class=dict,
    logger_factory=structlog.stdlib.LoggerFactory(),
    cache_logger_on_first_use=True,
)

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = structlog.get_logger()

app = FastAPI(
    title="EMP Capturing AI Backend",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

cors_origins = os.getenv("BACKEND_CORS_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in cors_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

storage_path = Path(__file__).resolve().parents[1] / "storage"
storage_path.mkdir(parents=True, exist_ok=True)
(storage_path / "forms").mkdir(exist_ok=True)
(storage_path / "thumbnails").mkdir(exist_ok=True)
app.mount("/storage", StaticFiles(directory=str(storage_path)), name="storage")

app.include_router(router, prefix="/api")

from .websocket import ws_queue_updates

@app.websocket("/ws/queue")
async def queue_websocket(websocket):
    await ws_queue_updates(websocket)


@app.middleware("http")
async def logging_middleware(request: Request, call_next):
    request_id = str(uuid.uuid4())[:8]
    with structlog.contextvars.bound_contextvars(request_id=request_id):
        logger.info("request_start", method=request.method, path=request.url.path)
        try:
            response = await call_next(request)
            logger.info("request_end", method=request.method, path=request.url.path, status=response.status_code)
        except Exception as e:
            logger.error("request_error", method=request.method, path=request.url.path, error=str(e))
            response = JSONResponse(status_code=500, content={"detail": "Internal server error", "request_id": request_id})
    response.headers["X-Request-ID"] = request_id
    return response


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("unhandled_exception", path=request.url.path, error=str(exc))
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "path": request.url.path},
    )


@app.on_event("startup")
def on_startup():
    init_db()
    for session in get_session():
        seed_default_data(session)
        break
    logger.info("application_started", version="1.0.0")

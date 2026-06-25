"""Single-entry server: Redis + Celery worker + FastAPI in one process."""
import os, sys, time, subprocess, threading, logging, signal
from pathlib import Path

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(name)s] %(levelname)s: %(message)s")
logger = logging.getLogger("server")

REDIS_DIR = Path(os.environ.get("REDIS_DIR", ""))
if not REDIS_DIR.is_dir():
    REDIS_DIR = Path(__file__).resolve().parents[1] / ".redis"
    if not REDIS_DIR.is_dir():
        REDIS_DIR = None

redis_proc = None
celery_proc = None

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")


def find_redis():
    cands = [
        Path(os.environ.get("REDIS_DIR", "")),
        Path(__file__).resolve().parents[1] / ".redis",
        Path(r"C:\Users\webbr\AppData\Local\Temp\opencode\redis"),
    ]
    for d in cands:
        exe = d / "redis-server.exe"
        if exe.is_file():
            conf = d / "redis.windows.conf"
            return str(exe), str(conf) if conf.is_file() else None
    return None, None


def start_redis():
    global redis_proc
    exe, conf = find_redis()
    if not exe:
        logger.warning("redis-server.exe not found — skipping Redis start")
        return
    try:
        import redis
        r = redis.Redis(host="localhost", port=6379, db=0, protocol=2)
        r.ping()
        logger.info("Redis already running")
        return
    except Exception:
        pass
    cmd = [exe]
    if conf:
        cmd.append(conf)
    redis_proc = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    logger.info(f"Started Redis (PID {redis_proc.pid})")
    for i in range(15):
        try:
            import redis
            r = redis.Redis(host="localhost", port=6379, db=0, protocol=2)
            r.ping()
            logger.info("Redis ready")
            return
        except Exception:
            time.sleep(1)
    logger.warning("Redis failed to respond in 15s")


def start_celery_worker():
    global celery_proc
    backend_dir = str(Path(__file__).resolve().parent)
    env = os.environ.copy()
    env["PYTHONPATH"] = backend_dir + os.pathsep + env.get("PYTHONPATH", "")
    celery_proc = subprocess.Popen(
        [sys.executable, "-m", "celery", "-A", "app.worker", "worker", "--pool=solo", "--loglevel=warning"],
        cwd=backend_dir, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    logger.info(f"Started Celery worker (PID {celery_proc.pid})")


def cleanup(signum=None, frame=None):
    logger.info("Shutting down ...")
    for p in (celery_proc, redis_proc):
        if p and p.poll() is None:
            p.terminate()
            try:
                p.wait(timeout=5)
            except subprocess.TimeoutExpired:
                p.kill()
    sys.exit(0)


signal.signal(signal.SIGINT, cleanup)
signal.signal(signal.SIGTERM, cleanup)


if __name__ == "__main__":
    start_redis()
    threading.Thread(target=start_celery_worker, daemon=True).start()
    time.sleep(2)

    logger.info("Starting FastAPI on http://localhost:8000")
    logger.info("API docs at http://localhost:8000/api/docs")

    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=False)

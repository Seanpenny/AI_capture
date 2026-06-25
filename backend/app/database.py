import os
from pathlib import Path
from sqlmodel import SQLModel, create_engine, Session
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "")

if DATABASE_URL and DATABASE_URL.startswith("postgresql"):
    engine = create_engine(DATABASE_URL, echo=False, pool_size=10, max_overflow=20)
else:
    db_path = Path(__file__).resolve().parents[1] / "app.db"
    sqlite_url = os.getenv("SQLITE_URL", f"sqlite:///{db_path}")
    engine = create_engine(sqlite_url, echo=False, connect_args={"check_same_thread": False})


def get_session():
    with Session(engine) as session:
        yield session


def init_db():
    SQLModel.metadata.create_all(engine)

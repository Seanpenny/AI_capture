import os
import pytest
from fastapi.testclient import TestClient
from sqlmodel import SQLModel, create_engine, Session

os.environ["SECRET_KEY"] = "test_secret_key"
os.environ["ACCESS_TOKEN_EXPIRE_MINUTES"] = "1440"

from app.database import get_session
from app.main import app
from app.models import User, Role
from app.auth import get_password_hash


@pytest.fixture(scope="session")
def test_engine():
    engine = create_engine("sqlite:///./test.db", connect_args={"check_same_thread": False})
    SQLModel.metadata.create_all(engine)
    return engine


@pytest.fixture
def session(test_engine):
    with Session(test_engine) as session:
        yield session
        session.rollback()


@pytest.fixture
def client(session):
    def override_get_session():
        yield session
    app.dependency_overrides[get_session] = override_get_session
    with TestClient(app) as c:
        yield c
    app.dependency_overrides = {}


@pytest.fixture
def admin_token(client, session):
    role = session.exec(__import__("sqlmodel").select(Role).where(Role.name == "admin")).first()
    if not role:
        role = Role(name="admin", permissions="{}")
        session.add(role)
        session.commit()
        session.refresh(role)
    user = session.exec(__import__("sqlmodel").select(User).where(User.email == "admin@test.com")).first()
    if not user:
        user = User(
            name="Admin Test",
            email="admin@test.com",
            password_hash=get_password_hash("password123"),
            role_id=role.id,
            role_name="admin",
        )
        session.add(user)
        session.commit()
        session.refresh(user)
    resp = client.post("/api/auth/login", json={"email": "admin@test.com", "password": "password123"})
    return resp.json()["access_token"]


@pytest.fixture
def viewer_token(client, session):
    role = session.exec(__import__("sqlmodel").select(Role).where(Role.name == "viewer")).first()
    if not role:
        role = Role(name="viewer", permissions="{}")
        session.add(role)
        session.commit()
        session.refresh(role)
    user = session.exec(__import__("sqlmodel").select(User).where(User.email == "viewer@test.com")).first()
    if not user:
        user = User(
            name="Viewer Test",
            email="viewer@test.com",
            password_hash=get_password_hash("password123"),
            role_id=role.id,
            role_name="viewer",
        )
        session.add(user)
        session.commit()
        session.refresh(user)
    resp = client.post("/api/auth/login", json={"email": "viewer@test.com", "password": "password123"})
    return resp.json()["access_token"]

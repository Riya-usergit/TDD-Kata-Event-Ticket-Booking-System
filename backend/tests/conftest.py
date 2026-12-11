"""Shared pytest fixtures using an isolated file-backed SQLite database."""

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.database import Base, create_db_engine, get_db
from app.main import create_app
from app.models import User
from app.security import create_access_token, hash_password


@pytest.fixture()
def db_session(tmp_path: Path) -> Generator[Session, None, None]:
    """Provide a clean file-backed SQLite session for each test."""
    db_file = tmp_path / "test_events.db"
    engine = create_db_engine(f"sqlite:///{db_file}")
    TestingSessionLocal = sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
    )
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient wired to the isolated test database."""
    app = create_app(seed_on_startup=False, serve_frontend=False)

    def override_get_db() -> Generator[Session, None, None]:
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def regular_user(db_session: Session) -> User:
    """Create and persist a standard user in the test database."""
    user = User(
        name="Regular User",
        email="user@example.com",
        hashed_password=hash_password("UserPass123!"),
        role="user",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def second_user(db_session: Session) -> User:
    """Create and persist a second standard user in the test database."""
    user = User(
        name="Second User",
        email="second@example.com",
        hashed_password=hash_password("UserPass123!"),
        role="user",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def admin_user(db_session: Session) -> User:
    """Create and persist an admin user in the test database."""
    admin = User(
        name="Admin User",
        email="admin@example.com",
        hashed_password=hash_password("AdminPass123!"),
        role="admin",
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    return admin


@pytest.fixture()
def user_headers(regular_user: User) -> dict[str, str]:
    """Return Bearer auth headers for regular_user."""
    token = create_access_token(
        user_id=regular_user.id,
        email=regular_user.email,
        role=regular_user.role,
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def second_user_headers(second_user: User) -> dict[str, str]:
    """Return Bearer auth headers for second_user."""
    token = create_access_token(
        user_id=second_user.id,
        email=second_user.email,
        role=second_user.role,
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def admin_headers(admin_user: User) -> dict[str, str]:
    """Return Bearer auth headers for admin_user."""
    token = create_access_token(
        user_id=admin_user.id,
        email=admin_user.email,
        role=admin_user.role,
    )
    return {"Authorization": f"Bearer {token}"}

"""SQLAlchemy database engine, session factory, and declarative base."""

from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings


def normalize_database_url(database_url: str) -> str:
    """Normalize Render/Heroku postgres URLs to SQLAlchemy's psycopg v3 dialect."""
    url = database_url.strip()
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


def create_db_engine(database_url: str):
    """Create a SQLAlchemy engine configured for SQLite or PostgreSQL."""
    normalized = normalize_database_url(database_url)
    if normalized.startswith("sqlite"):
        return create_engine(normalized, connect_args={"check_same_thread": False}, future=True)
    return create_engine(normalized, pool_pre_ping=True, future=True)


engine = create_db_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


class Base(DeclarativeBase):
    """Base class for all ORM models."""


def get_db() -> Generator[Session, None, None]:
    """Yield a database session per request and close it afterward."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

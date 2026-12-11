"""Direct unit tests for security helpers, exception handlers, and edge cases."""

from datetime import UTC, datetime, timedelta

from pathlib import Path

import jwt
from fastapi.testclient import TestClient

from app.config import settings
from app.database import normalize_database_url
from app.main import create_app
from app.security import create_access_token, decode_access_token, hash_password, verify_password


def test_password_hashing_and_verification() -> None:
    hashed = hash_password("MyStrongPass123!")
    assert hashed != "MyStrongPass123!"
    assert verify_password("MyStrongPass123!", hashed) is True
    assert verify_password("WrongPass", hashed) is False


def test_jwt_create_decode_and_expired_token() -> None:
    token = create_access_token(user_id=42, email="unit@example.com", role="admin")
    decoded = decode_access_token(token)
    assert decoded is not None
    assert decoded["sub"] == "42"
    assert decoded["email"] == "unit@example.com"
    assert decoded["role"] == "admin"

    expired_token = jwt.encode(
        {
            "sub": "42",
            "exp": datetime.now(UTC) - timedelta(minutes=5),
        },
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    assert decode_access_token(expired_token) is None
    assert decode_access_token("malformed.token") is None


def test_global_unexpected_exception_handler_returns_clean_500() -> None:
    app = create_app(seed_on_startup=False, serve_frontend=False)

    @app.get("/api/test-crash")
    def crash_route() -> None:
        raise RuntimeError("Simulated unexpected failure")

    with TestClient(app, raise_server_exceptions=False) as client:
        res = client.get("/api/test-crash")
        assert res.status_code == 500
        assert res.json() == {"detail": "An unexpected internal server error occurred."}


def test_normalize_database_url_for_render_postgres_and_sqlite() -> None:
    assert normalize_database_url("sqlite:///./event_booking.db") == "sqlite:///./event_booking.db"
    assert (
        normalize_database_url("postgres://user:pass@host:5432/db")
        == "postgresql+psycopg://user:pass@host:5432/db"
    )
    assert (
        normalize_database_url("postgresql://user:pass@host:5432/db")
        == "postgresql+psycopg://user:pass@host:5432/db"
    )
    assert (
        normalize_database_url("postgresql+psycopg://user:pass@host:5432/db")
        == "postgresql+psycopg://user:pass@host:5432/db"
    )


def test_spa_static_serving_and_api_404_isolation(tmp_path: Path) -> None:
    dist_dir = tmp_path / "dist"
    assets_dir = dist_dir / "assets"
    assets_dir.mkdir(parents=True)
    (dist_dir / "index.html").write_text("<html><body>EventHub SPA</body></html>", encoding="utf-8")
    (assets_dir / "app.js").write_text("console.log('ok');", encoding="utf-8")

    app = create_app(seed_on_startup=False, static_dir=dist_dir)
    with TestClient(app) as client:
        root_res = client.get("/")
        assert root_res.status_code == 200
        assert "EventHub SPA" in root_res.text

        spa_route = client.get("/my-bookings")
        assert spa_route.status_code == 200
        assert "EventHub SPA" in spa_route.text

        asset_res = client.get("/assets/app.js")
        assert asset_res.status_code == 200
        assert "console.log('ok');" in asset_res.text

        missing_api = client.get("/api/does-not-exist")
        assert missing_api.status_code == 404
        assert missing_api.json()["detail"] == "Not Found"

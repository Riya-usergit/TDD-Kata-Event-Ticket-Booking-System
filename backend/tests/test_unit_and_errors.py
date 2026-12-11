"""Direct unit tests for security helpers, exception handlers, and edge cases."""

from datetime import UTC, datetime, timedelta

import jwt
from fastapi.testclient import TestClient

from app.config import settings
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
    app = create_app(seed_on_startup=False)

    @app.get("/api/test-crash")
    def crash_route() -> None:
        raise RuntimeError("Simulated unexpected failure")

    with TestClient(app, raise_server_exceptions=False) as client:
        res = client.get("/api/test-crash")
        assert res.status_code == 500
        assert res.json() == {"detail": "An unexpected internal server error occurred."}

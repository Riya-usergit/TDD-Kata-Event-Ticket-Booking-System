"""TDD tests for user registration, login, and JWT authentication."""

from fastapi.testclient import TestClient


def test_health_check(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_register_user_success(client: TestClient) -> None:
    payload = {
        "name": "Alice Johnson",
        "email": "alice@example.com",
        "password": "Password123!",
    }
    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 201
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "alice@example.com"
    assert data["user"]["name"] == "Alice Johnson"
    assert data["user"]["role"] == "user"
    assert "password" not in data["user"]
    assert "hashed_password" not in data["user"]


def test_register_duplicate_email_case_insensitive_rejected(client: TestClient) -> None:
    payload = {
        "name": "Alice Johnson",
        "email": "Alice@Example.com",
        "password": "Password123!",
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    second = client.post(
        "/api/auth/register",
        json={
            "name": "Alice Two",
            "email": "alice@example.com",
            "password": "AnotherPassword1!",
        },
    )
    assert second.status_code == 409
    assert "already registered" in second.json()["detail"].lower()


def test_register_validation_errors(client: TestClient) -> None:
    bad_email = client.post(
        "/api/auth/register",
        json={"name": "Bob", "email": "not-an-email", "password": "Password123!"},
    )
    assert bad_email.status_code == 422

    short_password = client.post(
        "/api/auth/register",
        json={"name": "Bob", "email": "bob@example.com", "password": "123"},
    )
    assert short_password.status_code == 422

    blank_name = client.post(
        "/api/auth/register",
        json={"name": "   ", "email": "bob@example.com", "password": "Password123!"},
    )
    assert blank_name.status_code == 422


def test_register_cannot_escalate_to_admin(client: TestClient) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Sneaky User",
            "email": "sneaky@example.com",
            "password": "Password123!",
            "role": "admin",
        },
    )
    assert response.status_code == 201
    assert response.json()["user"]["role"] == "user"


def test_login_success_and_me_endpoint(client: TestClient) -> None:
    client.post(
        "/api/auth/register",
        json={
            "name": "Charlie",
            "email": "charlie@example.com",
            "password": "SecretPass99",
        },
    )

    login_response = client.post(
        "/api/auth/login",
        json={"email": "CHARLIE@example.com", "password": "SecretPass99"},
    )
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]
    assert login_response.json()["user"]["email"] == "charlie@example.com"

    me_response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_response.status_code == 200
    assert me_response.json()["email"] == "charlie@example.com"
    assert me_response.json()["name"] == "Charlie"


def test_login_invalid_credentials(client: TestClient) -> None:
    client.post(
        "/api/auth/register",
        json={
            "name": "Charlie",
            "email": "charlie@example.com",
            "password": "SecretPass99",
        },
    )

    wrong_pw = client.post(
        "/api/auth/login",
        json={"email": "charlie@example.com", "password": "WrongPassword"},
    )
    assert wrong_pw.status_code == 401

    unknown_email = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "SecretPass99"},
    )
    assert unknown_email.status_code == 401


def test_me_requires_valid_token(client: TestClient) -> None:
    no_token = client.get("/api/auth/me")
    assert no_token.status_code == 401

    bad_token = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer invalid.jwt.token"},
    )
    assert bad_token.status_code == 401

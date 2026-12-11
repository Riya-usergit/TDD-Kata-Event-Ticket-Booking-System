"""Authentication and user registration business logic."""

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import User
from app.schemas import AuthResponse, UserCreate, UserLogin, UserRead
from app.security import create_access_token, hash_password, verify_password


def register_user(db: Session, payload: UserCreate) -> AuthResponse:
    """Create a new standard user account and return an auth token."""
    existing = db.scalar(select(User).where(User.email == payload.email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered.",
        )

    user = User(
        name=payload.name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        role="user",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return build_auth_response(user)


def authenticate_user(db: Session, payload: UserLogin) -> AuthResponse:
    """Verify user credentials and issue a JWT access token."""
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return build_auth_response(user)


def build_auth_response(user: User) -> AuthResponse:
    """Build an AuthResponse containing a fresh JWT for the given user."""
    token = create_access_token(user_id=user.id, email=user.email, role=user.role)
    return AuthResponse(
        access_token=token,
        token_type="bearer",
        user=UserRead.model_validate(user),
    )

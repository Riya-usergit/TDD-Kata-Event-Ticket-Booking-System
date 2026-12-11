"""Pydantic schemas for request validation and response serialization."""

from datetime import UTC, datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StrictInt, field_serializer, field_validator


class UserCreate(BaseModel):
    """Payload for registering a new user account."""

    model_config = ConfigDict(extra="ignore")

    name: str = Field(..., min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)

    @field_validator("name")
    @classmethod
    def validate_non_blank_name(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Name cannot be blank.")
        return stripped

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class UserLogin(BaseModel):
    """Payload for user login."""

    email: EmailStr
    password: str = Field(..., min_length=1)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class UserRead(BaseModel):
    """Public user representation (never exposes password hashes)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    role: str
    created_at: datetime


class AuthResponse(BaseModel):
    """Response returned upon successful registration or login."""

    access_token: str
    token_type: str = "bearer"
    user: UserRead


def _strip_non_blank(value: str, field_name: str) -> str:
    stripped = value.strip()
    if not stripped:
        raise ValueError(f"{field_name} cannot be blank.")
    return stripped


def _to_utc_iso(dt: datetime) -> str:
    aware = dt.replace(tzinfo=UTC) if dt.tzinfo is None else dt.astimezone(UTC)
    return aware.isoformat()


class EventBase(BaseModel):
    """Shared validation rules for creating and updating events."""

    name: str = Field(..., min_length=1, max_length=200)
    venue: str = Field(..., min_length=1, max_length=200)
    category: str = Field(..., min_length=1, max_length=80)
    date_time: datetime
    ticket_price: float = Field(..., ge=0)
    seats_available: int = Field(..., ge=0)
    description: str = Field(default="", max_length=2000)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _strip_non_blank(value, "Event name")

    @field_validator("venue")
    @classmethod
    def validate_venue(cls, value: str) -> str:
        return _strip_non_blank(value, "Venue")

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str) -> str:
        return _strip_non_blank(value, "Category")

    @field_validator("ticket_price")
    @classmethod
    def round_price(cls, value: float) -> float:
        return round(float(value), 2)


class EventCreate(EventBase):
    """Payload for creating a new event (event_code auto-generated if omitted)."""

    event_code: str | None = Field(default=None, max_length=64)

    @field_validator("event_code")
    @classmethod
    def validate_optional_event_code(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _strip_non_blank(value, "Event code")


class EventUpdate(EventBase):
    """Payload for updating an existing event."""

    event_code: str = Field(..., min_length=1, max_length=64)

    @field_validator("event_code")
    @classmethod
    def validate_event_code(cls, value: str) -> str:
        return _strip_non_blank(value, "Event code")


class EventCodeResponse(BaseModel):
    """Response carrying a freshly generated unique event code."""

    event_code: str


class EventRead(BaseModel):
    """Serialized event representation."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: float
    seats_available: int
    description: str
    created_at: datetime
    updated_at: datetime

    @field_serializer("date_time", "created_at", "updated_at")
    def serialize_utc_datetime(self, dt: datetime) -> str:
        return _to_utc_iso(dt)


class AddSeatsRequest(BaseModel):
    """Payload for adding available seats to an event."""

    seats: StrictInt = Field(..., ge=1, le=100000)


class BookingCreate(BaseModel):
    """Payload for booking tickets for an event."""

    tickets: StrictInt = Field(..., ge=1, le=10000)


class BookingEventSummary(BaseModel):
    """Compact event details embedded in booking responses."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: float

    @field_serializer("date_time")
    def serialize_utc_datetime(self, dt: datetime) -> str:
        return _to_utc_iso(dt)


class BookingRead(BaseModel):
    """Serialized booking record."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: float
    booked_at: datetime
    status: str
    cancelled_at: datetime | None = None
    event: BookingEventSummary

    @field_serializer("booked_at", "cancelled_at")
    def serialize_utc_datetime(self, dt: datetime | None) -> str | None:
        return _to_utc_iso(dt) if dt is not None else None

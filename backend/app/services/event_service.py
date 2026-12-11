"""Event management, search, and validation business logic."""

from datetime import UTC, datetime, time
import secrets

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models import Event, to_utc_naive, utc_now
from app.schemas import EventCreate, EventUpdate


def generate_unique_event_code(db: Session, category: str = "GEN") -> str:
    """Generate a unique human-readable event code not present in the database."""
    letters = "".join(ch for ch in category.upper() if ch.isalpha())
    prefix = (letters[:3] or "GEN").ljust(3, "X")
    for _ in range(20):
        candidate = f"EVT-{prefix}-{secrets.token_hex(2).upper()}"
        existing = db.scalar(select(Event).where(func.lower(Event.event_code) == candidate.lower()))
        if existing is None:
            return candidate
    return f"EVT-{prefix}-{secrets.token_hex(4).upper()}"


def _ensure_unique_event_code(
    db: Session, event_code: str, exclude_event_id: int | None = None
) -> None:
    """Reject duplicate event codes (case-insensitive) across events."""
    query = select(Event).where(func.lower(Event.event_code) == event_code.lower())
    if exclude_event_id is not None:
        query = query.where(Event.id != exclude_event_id)
    existing = db.scalar(query)
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Event code '{event_code}' already exists.",
        )


def _parse_date_bound(raw: str, is_end: bool) -> datetime:
    """Parse ISO date (YYYY-MM-DD) or full ISO datetime into naive UTC."""
    raw_clean = raw.strip()
    if len(raw_clean) == 10 and raw_clean[4] == "-" and raw_clean[7] == "-":
        try:
            parsed_date = datetime.strptime(raw_clean, "%Y-%m-%d").date()
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Invalid date format: '{raw}'. Use ISO YYYY-MM-DD or full ISO datetime.",
            ) from exc
        bound_time = time(23, 59, 59, 999999) if is_end else time(0, 0, 0)
        return datetime.combine(parsed_date, bound_time)

    try:
        parsed_dt = datetime.fromisoformat(raw_clean.replace("Z", "+00:00"))
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Invalid datetime format: '{raw}'.",
        ) from exc
    return to_utc_naive(parsed_dt)


def get_event_or_404(db: Session, event_id: int) -> Event:
    """Fetch an event by ID or raise 404 Not Found."""
    event = db.scalar(select(Event).where(Event.id == event_id))
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event with id {event_id} not found.",
        )
    return event


def create_event(db: Session, payload: EventCreate) -> Event:
    """Create a new event after verifying or generating a unique event_code."""
    code = (
        payload.event_code
        if payload.event_code is not None
        else generate_unique_event_code(db, payload.category)
    )
    _ensure_unique_event_code(db, code)

    event = Event(
        event_code=code,
        name=payload.name,
        venue=payload.venue,
        category=payload.category,
        date_time=to_utc_naive(payload.date_time),
        ticket_price=payload.ticket_price,
        seats_available=payload.seats_available,
        description=payload.description,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def list_events(db: Session, include_past: bool = False) -> list[Event]:
    """Return upcoming events (or all events when include_past=True) sorted chronologically."""
    query = select(Event)
    if not include_past:
        query = query.where(Event.date_time > utc_now())
    query = query.order_by(Event.date_time.asc(), Event.id.asc())
    return list(db.scalars(query).all())


def search_events(
    db: Session,
    *,
    q: str | None = None,
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    include_past: bool = False,
) -> list[Event]:
    """Filter events by name, venue, category, date range, price range, or keyword."""
    query = select(Event)
    if not include_past:
        query = query.where(Event.date_time > utc_now())

    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.where(
            or_(
                Event.name.ilike(term),
                Event.venue.ilike(term),
                Event.event_code.ilike(term),
                Event.category.ilike(term),
            )
        )
    if name and name.strip():
        query = query.where(Event.name.ilike(f"%{name.strip()}%"))
    if venue and venue.strip():
        query = query.where(Event.venue.ilike(f"%{venue.strip()}%"))
    if category and category.strip():
        query = query.where(func.lower(Event.category) == category.strip().lower())

    parsed_start = _parse_date_bound(start_date, is_end=False) if start_date and start_date.strip() else None
    parsed_end = _parse_date_bound(end_date, is_end=True) if end_date and end_date.strip() else None
    if parsed_start and parsed_end and parsed_start > parsed_end:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="start_date cannot be after end_date.",
        )
    if parsed_start is not None:
        query = query.where(Event.date_time >= parsed_start)
    if parsed_end is not None:
        query = query.where(Event.date_time <= parsed_end)

    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="min_price cannot exceed max_price.",
        )
    if min_price is not None:
        query = query.where(Event.ticket_price >= min_price)
    if max_price is not None:
        query = query.where(Event.ticket_price <= max_price)

    query = query.order_by(Event.date_time.asc(), Event.id.asc())
    return list(db.scalars(query).all())


def update_event(db: Session, event_id: int, payload: EventUpdate) -> Event:
    """Update an existing event's details while enforcing unique event_code."""
    event = get_event_or_404(db, event_id)
    _ensure_unique_event_code(db, payload.event_code, exclude_event_id=event.id)

    event.event_code = payload.event_code
    event.name = payload.name
    event.venue = payload.venue
    event.category = payload.category
    event.date_time = to_utc_naive(payload.date_time)
    event.ticket_price = payload.ticket_price
    event.seats_available = payload.seats_available
    event.description = payload.description
    event.updated_at = datetime.now(UTC).replace(tzinfo=None)

    db.commit()
    db.refresh(event)
    return event


def delete_event(db: Session, event_id: int) -> None:
    """Delete an existing event by ID."""
    event = get_event_or_404(db, event_id)
    db.delete(event)
    db.commit()


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    """Increase available seat inventory for an existing event."""
    event = get_event_or_404(db, event_id)
    event.seats_available += seats
    event.updated_at = utc_now()
    db.commit()
    db.refresh(event)
    return event

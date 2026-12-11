"""Event management and search endpoints (/api/events/*)."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_admin
from app.models import Event, User
from app.schemas import AddSeatsRequest, EventCodeResponse, EventCreate, EventRead, EventUpdate
from app.services import event_service

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("", response_model=list[EventRead])
def list_upcoming_events(
    include_past: bool = Query(default=False),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Event]:
    """List upcoming events (or all events if include_past=true)."""
    return event_service.list_events(db, include_past=include_past)


@router.get("/search", response_model=list[EventRead])
def search_events(
    q: str | None = Query(default=None),
    name: str | None = Query(default=None),
    venue: str | None = Query(default=None),
    category: str | None = Query(default=None),
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    include_past: bool = Query(default=False),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Event]:
    """Search events by name, venue, category, date range, price range, or keyword."""
    return event_service.search_events(
        db,
        q=q,
        name=name,
        venue=venue,
        category=category,
        start_date=start_date,
        end_date=end_date,
        min_price=min_price,
        max_price=max_price,
        include_past=include_past,
    )


@router.get("/generate-code", response_model=EventCodeResponse)
def generate_event_code(
    category: str = Query(default="concert"),
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> EventCodeResponse:
    """Generate a unique event code suggestion (Admin only)."""
    return EventCodeResponse(event_code=event_service.generate_unique_event_code(db, category))


@router.get("/{event_id}", response_model=EventRead)
def get_event(
    event_id: int,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Event:
    """Retrieve a single event by ID."""
    return event_service.get_event_or_404(db, event_id)


@router.post("", response_model=EventRead, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Event:
    """Create a new event (Admin only)."""
    return event_service.create_event(db, payload)


@router.put("/{event_id}", response_model=EventRead)
def update_event(
    event_id: int,
    payload: EventUpdate,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Event:
    """Update an existing event's details (Admin only)."""
    return event_service.update_event(db, event_id, payload)


@router.delete("/{event_id}")
def delete_event(
    event_id: int,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Delete an event by ID (Admin only)."""
    event_service.delete_event(db, event_id)
    return {"message": "Event deleted successfully."}


@router.post("/{event_id}/add-seats", response_model=EventRead)
def add_event_seats(
    event_id: int,
    payload: AddSeatsRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Event:
    """Add seats to an existing event (Admin only)."""
    return event_service.add_seats(db, event_id, payload.seats)

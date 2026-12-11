"""Booking and cancellation endpoints (/api/events/:id/book, /api/bookings/*)."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Booking, User
from app.schemas import BookingCreate, BookingRead
from app.services import booking_service

router = APIRouter(prefix="/api", tags=["bookings"])


@router.post(
    "/events/{event_id}/book",
    response_model=BookingRead,
    status_code=status.HTTP_201_CREATED,
)
def book_event_tickets(
    event_id: int,
    payload: BookingCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Booking:
    """Book one or more tickets for an upcoming event."""
    return booking_service.book_tickets(db, current_user, event_id, payload.tickets)


@router.get("/bookings/me", response_model=list[BookingRead])
def get_my_bookings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Booking]:
    """List all bookings made by the currently authenticated user."""
    return booking_service.list_user_bookings(db, current_user.id)


@router.post("/bookings/{booking_id}/cancel", response_model=BookingRead)
def cancel_my_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Booking:
    """Cancel a confirmed booking before the event starts."""
    return booking_service.cancel_booking(db, current_user, booking_id)

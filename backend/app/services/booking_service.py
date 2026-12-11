"""Ticket booking and cancellation business logic."""

from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.models import Booking, Event, User, utc_now
from app.services.event_service import get_event_or_404


def book_tickets(db: Session, user: User, event_id: int, tickets: int) -> Booking:
    """Book tickets for an upcoming event, atomically decrementing available seats."""
    event = get_event_or_404(db, event_id)
    now = utc_now()

    if event.date_time <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot book tickets for an event that has already started or passed.",
        )

    if tickets > event.seats_available:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Not enough seats available. Only {event.seats_available} seat(s) left.",
        )

    # Conditional atomic update prevents race-condition overselling
    stmt = (
        update(Event)
        .where(Event.id == event_id, Event.seats_available >= tickets)
        .values(seats_available=Event.seats_available - tickets, updated_at=now)
    )
    result = db.execute(stmt)
    if result.rowcount == 0:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Not enough seats available to complete this booking.",
        )

    total_price = round(float(event.ticket_price) * tickets, 2)
    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=tickets,
        total_price=total_price,
        booked_at=now,
        status="confirmed",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)

    # Eagerly load event summary for serialization
    loaded = db.scalar(
        select(Booking).options(joinedload(Booking.event)).where(Booking.id == booking.id)
    )
    assert loaded is not None
    return loaded


def list_user_bookings(db: Session, user_id: int) -> list[Booking]:
    """Return all bookings belonging to the given user, newest first."""
    query = (
        select(Booking)
        .options(joinedload(Booking.event))
        .where(Booking.user_id == user_id)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
    )
    return list(db.scalars(query).all())


def cancel_booking(db: Session, user: User, booking_id: int) -> Booking:
    """Cancel a confirmed booking owned by user before event start and restore seats."""
    booking = db.scalar(
        select(Booking).options(joinedload(Booking.event)).where(Booking.id == booking_id)
    )
    if booking is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Booking with id {booking_id} not found.",
        )

    if booking.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only cancel bookings that you created.",
        )

    if booking.status == "cancelled":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Booking is already cancelled.",
        )

    now = utc_now()
    if booking.event.date_time <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot cancel a booking after the event has already started.",
        )

    booking.status = "cancelled"
    booking.cancelled_at = now
    booking.event.seats_available += booking.tickets
    booking.event.updated_at = now

    db.commit()
    db.refresh(booking)
    return booking

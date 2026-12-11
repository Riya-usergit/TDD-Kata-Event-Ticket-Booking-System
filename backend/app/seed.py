"""Idempotent database seed helper for demo admin, standard user, and sample events."""

from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.models import Event, User, utc_now
from app.security import hash_password


def seed_initial_data(db: Session) -> None:
    """Ensure default accounts and starter upcoming events exist in an empty DB."""
    admin = db.scalar(select(User).where(User.email == settings.default_admin_email.lower()))
    if admin is None:
        db.add(
            User(
                name=settings.default_admin_name,
                email=settings.default_admin_email.lower(),
                hashed_password=hash_password(settings.default_admin_password),
                role="admin",
            )
        )

    demo_user = db.scalar(select(User).where(User.email == "demo@eventhub.com"))
    if demo_user is None:
        db.add(
            User(
                name="Alex Rivera",
                email="demo@eventhub.com",
                hashed_password=hash_password("User@123"),
                role="user",
            )
        )

    event_count = db.scalar(select(func.count(Event.id))) or 0
    if event_count == 0:
        now = utc_now()
        sample_events = [
            Event(
                event_code="EVT-CON-101",
                name="Neon Horizons Synthwave Tour",
                venue="O2 Apollo Arena",
                category="concert",
                date_time=now + timedelta(days=7, hours=3),
                ticket_price=68.00,
                seats_available=120,
                description="An immersive audio-visual live synthwave showcase with full lighting rig.",
            ),
            Event(
                event_code="EVT-TECH-202",
                name="Cloud & AI Systems Summit 2027",
                venue="Metro Convention Center",
                category="conference",
                date_time=now + timedelta(days=14, hours=1),
                ticket_price=149.00,
                seats_available=85,
                description="Full-day engineering conference on distributed systems, TDD, and applied AI.",
            ),
            Event(
                event_code="EVT-SPT-303",
                name="Premier City Derby Finals",
                venue="Riverside National Stadium",
                category="sports",
                date_time=now + timedelta(days=21, hours=5),
                ticket_price=95.50,
                seats_available=4,
                description="Championship final match under the floodlights. Limited seats remaining!",
            ),
            Event(
                event_code="EVT-THT-404",
                name="The Glass Orchestra",
                venue="Royal Lyric Theatre",
                category="theatre",
                date_time=now + timedelta(days=28, hours=2),
                ticket_price=54.00,
                seats_available=60,
                description="Critically acclaimed contemporary drama with live chamber accompaniment.",
            ),
            Event(
                event_code="EVT-CON-505",
                name="Midnight Acoustic Sessions",
                venue="Blue Note Jazz Hall",
                category="concert",
                date_time=now + timedelta(days=35, hours=4),
                ticket_price=42.00,
                seats_available=0,
                description="Intimate acoustic evening featuring emerging indie and jazz vocalists.",
            ),
            Event(
                event_code="EVT-CONF-606",
                name="DesignCraft Frontend Workshop",
                venue="Foundry Innovation Hub",
                category="conference",
                date_time=now + timedelta(days=42, hours=0),
                ticket_price=79.00,
                seats_available=45,
                description="Hands-on workshop covering accessible UI architecture and design systems.",
            ),
        ]
        db.add_all(sample_events)

    db.commit()

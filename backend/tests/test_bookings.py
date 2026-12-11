"""TDD tests for ticket booking, add-seats, user bookings, and cancellation business rules."""

from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import Event


def future_iso(days: int = 10) -> str:
    return (datetime.now(UTC) + timedelta(days=days)).isoformat()


def past_iso(days: int = 1) -> str:
    return (datetime.now(UTC) - timedelta(days=days)).isoformat()


def create_event(
    client: TestClient,
    admin_headers: dict[str, str],
    *,
    code: str = "EVT-BK-1",
    price: float = 50.0,
    seats: int = 10,
    date_time: str | None = None,
) -> dict:
    payload = {
        "event_code": code,
        "name": f"Event {code}",
        "venue": "Main Hall",
        "category": "concert",
        "date_time": date_time or future_iso(10),
        "ticket_price": price,
        "seats_available": seats,
        "description": "Test event",
    }
    res = client.post("/api/events", json=payload, headers=admin_headers)
    assert res.status_code == 201
    return res.json()


def test_booking_and_seat_endpoints_require_auth(client: TestClient) -> None:
    assert client.post("/api/events/1/book", json={"tickets": 1}).status_code == 401
    assert client.post("/api/events/1/add-seats", json={"seats": 10}).status_code == 401
    assert client.get("/api/bookings/me").status_code == 401
    assert client.post("/api/bookings/1/cancel").status_code == 401


def test_admin_can_add_seats_and_non_admin_forbidden(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    event = create_event(client, admin_headers, code="EVT-SEATS", seats=20)
    event_id = event["id"]

    forbidden = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 50},
        headers=user_headers,
    )
    assert forbidden.status_code == 403

    invalid_zero = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 0},
        headers=admin_headers,
    )
    assert invalid_zero.status_code == 422

    invalid_float = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 5.5},
        headers=admin_headers,
    )
    assert invalid_float.status_code == 422

    success = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 50},
        headers=admin_headers,
    )
    assert success.status_code == 200
    assert success.json()["seats_available"] == 70

    missing = client.post(
        "/api/events/99999/add-seats",
        json={"seats": 10},
        headers=admin_headers,
    )
    assert missing.status_code == 404


def test_book_tickets_success_decrements_seats_and_snapshots_price(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    event = create_event(client, admin_headers, code="EVT-BOOK-1", price=42.5, seats=10)
    event_id = event["id"]

    book_res = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 3},
        headers=user_headers,
    )
    assert book_res.status_code == 201
    booking = book_res.json()
    assert booking["event_id"] == event_id
    assert booking["tickets"] == 3
    assert booking["total_price"] == 127.5
    assert booking["status"] == "confirmed"
    assert "booked_at" in booking
    assert booking["event"]["event_code"] == "EVT-BOOK-1"

    # Seats available decreased by 3
    updated_event = client.get(f"/api/events/{event_id}", headers=user_headers).json()
    assert updated_event["seats_available"] == 7

    # Price change on event must not alter historical booking total_price
    client.put(
        f"/api/events/{event_id}",
        json={
            "event_code": "EVT-BOOK-1",
            "name": event["name"],
            "venue": event["venue"],
            "category": event["category"],
            "date_time": event["date_time"],
            "ticket_price": 99.0,
            "seats_available": 7,
            "description": event["description"],
        },
        headers=admin_headers,
    )
    my_bookings = client.get("/api/bookings/me", headers=user_headers).json()
    assert len(my_bookings) == 1
    assert my_bookings[0]["total_price"] == 127.5


def test_book_invalid_ticket_counts_and_oversell_rejected_without_changing_seats(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    event = create_event(client, admin_headers, code="EVT-VALID", seats=4)
    event_id = event["id"]

    for bad_payload in [{"tickets": 0}, {"tickets": -2}, {"tickets": 1.5}, {"tickets": True}]:
        res = client.post(f"/api/events/{event_id}/book", json=bad_payload, headers=user_headers)
        assert res.status_code == 422

    too_many = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 5},
        headers=user_headers,
    )
    assert too_many.status_code == 400
    assert "seats" in too_many.json()["detail"].lower()

    # Verify seats did not change
    after = client.get(f"/api/events/{event_id}", headers=user_headers).json()
    assert after["seats_available"] == 4


def test_cannot_book_past_event(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    past_event = create_event(
        client,
        admin_headers,
        code="EVT-OLD",
        seats=25,
        date_time=past_iso(1),
    )
    res = client.post(
        f"/api/events/{past_event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    )
    assert res.status_code == 400
    assert "started" in res.json()["detail"].lower() or "past" in res.json()["detail"].lower()

    refreshed = client.get(f"/api/events/{past_event['id']}", headers=user_headers).json()
    assert refreshed["seats_available"] == 25


def test_my_bookings_isolated_per_user(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
    second_user_headers: dict[str, str],
) -> None:
    event = create_event(client, admin_headers, code="EVT-ISO", seats=20)
    assert client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    ).status_code == 201
    assert client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 4},
        headers=second_user_headers,
    ).status_code == 201

    first_bookings = client.get("/api/bookings/me", headers=user_headers).json()
    second_bookings = client.get("/api/bookings/me", headers=second_user_headers).json()

    assert len(first_bookings) == 1
    assert first_bookings[0]["tickets"] == 2
    assert len(second_bookings) == 1
    assert second_bookings[0]["tickets"] == 4


def test_cancel_booking_restores_seats_and_prevents_double_cancel(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    event = create_event(client, admin_headers, code="EVT-CANCEL", seats=10)
    event_id = event["id"]

    booking = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 3},
        headers=user_headers,
    ).json()
    booking_id = booking["id"]
    assert client.get(f"/api/events/{event_id}", headers=user_headers).json()["seats_available"] == 7

    cancel_res = client.post(f"/api/bookings/{booking_id}/cancel", headers=user_headers)
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"
    assert client.get(f"/api/events/{event_id}", headers=user_headers).json()["seats_available"] == 10

    # Cancelling a second time must fail and not alter seats
    second_cancel = client.post(f"/api/bookings/{booking_id}/cancel", headers=user_headers)
    assert second_cancel.status_code == 400
    assert "already cancelled" in second_cancel.json()["detail"].lower()
    assert client.get(f"/api/events/{event_id}", headers=user_headers).json()["seats_available"] == 10


def test_only_booking_owner_can_cancel(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
    second_user_headers: dict[str, str],
) -> None:
    event = create_event(client, admin_headers, code="EVT-OWNER", seats=10)
    booking_id = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    ).json()["id"]

    other_user_cancel = client.post(
        f"/api/bookings/{booking_id}/cancel",
        headers=second_user_headers,
    )
    assert other_user_cancel.status_code == 403

    admin_cancel = client.post(
        f"/api/bookings/{booking_id}/cancel",
        headers=admin_headers,
    )
    assert admin_cancel.status_code == 403


def test_cannot_cancel_after_event_starts(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
    db_session: Session,
) -> None:
    event = create_event(client, admin_headers, code="EVT-STARTED", seats=10)
    event_id = event["id"]
    booking_id = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 2},
        headers=user_headers,
    ).json()["id"]

    # Simulate time passing so the event is now in the past
    db_event = db_session.get(Event, event_id)
    assert db_event is not None
    db_event.date_time = datetime.now(UTC).replace(tzinfo=None) - timedelta(minutes=5)
    db_session.commit()

    cancel_res = client.post(f"/api/bookings/{booking_id}/cancel", headers=user_headers)
    assert cancel_res.status_code == 400
    assert "started" in cancel_res.json()["detail"].lower()

    missing_cancel = client.post("/api/bookings/99999/cancel", headers=user_headers)
    assert missing_cancel.status_code == 404


def test_seed_initial_data_is_idempotent(db_session: Session) -> None:
    from app.seed import seed_initial_data

    seed_initial_data(db_session)
    seed_initial_data(db_session)

    events_count = db_session.query(Event).count()
    assert events_count == 6

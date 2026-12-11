"""TDD tests for protected Event CRUD, unique event code, and search endpoints."""

from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient


def future_iso(days: int = 10, hours: int = 0) -> str:
    return (datetime.now(UTC) + timedelta(days=days, hours=hours)).isoformat()


def past_iso(days: int = 2) -> str:
    return (datetime.now(UTC) - timedelta(days=days)).isoformat()


def make_event_payload(**overrides) -> dict:
    base = {
        "event_code": "EVT-2027-001",
        "name": "Symphony Under the Stars",
        "venue": "Grand Amphitheatre",
        "category": "concert",
        "date_time": future_iso(15),
        "ticket_price": 75.50,
        "seats_available": 100,
        "description": "An evening of classical music.",
    }
    base.update(overrides)
    return base


def test_events_endpoints_require_authentication(client: TestClient) -> None:
    assert client.get("/api/events").status_code == 401
    assert client.get("/api/events/search").status_code == 401
    assert client.post("/api/events", json=make_event_payload()).status_code == 401
    assert client.put("/api/events/1", json=make_event_payload()).status_code == 401
    assert client.delete("/api/events/1").status_code == 401


def test_non_admin_cannot_create_update_or_delete_event(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    create_res = client.post("/api/events", json=make_event_payload(), headers=user_headers)
    assert create_res.status_code == 403

    admin_create = client.post("/api/events", json=make_event_payload(), headers=admin_headers)
    assert admin_create.status_code == 201
    event_id = admin_create.json()["id"]

    update_res = client.put(
        f"/api/events/{event_id}",
        json=make_event_payload(name="Updated Name"),
        headers=user_headers,
    )
    assert update_res.status_code == 403

    delete_res = client.delete(f"/api/events/{event_id}", headers=user_headers)
    assert delete_res.status_code == 403


def test_admin_can_create_and_list_upcoming_events_only(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    upcoming_later = make_event_payload(
        event_code="EVT-LATER",
        name="Tech Summit 2027",
        category="conference",
        date_time=future_iso(20),
    )
    upcoming_sooner = make_event_payload(
        event_code="EVT-SOON",
        name="Jazz Night",
        category="concert",
        date_time=future_iso(5),
    )
    past_event = make_event_payload(
        event_code="EVT-PAST",
        name="Yesterday Play",
        category="theatre",
        date_time=past_iso(1),
    )

    assert client.post("/api/events", json=upcoming_later, headers=admin_headers).status_code == 201
    assert client.post("/api/events", json=upcoming_sooner, headers=admin_headers).status_code == 201
    assert client.post("/api/events", json=past_event, headers=admin_headers).status_code == 201

    list_res = client.get("/api/events", headers=user_headers)
    assert list_res.status_code == 200
    events = list_res.json()
    assert len(events) == 2
    assert [e["event_code"] for e in events] == ["EVT-SOON", "EVT-LATER"]


def test_unique_event_code_enforced_on_create_and_update(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    res1 = client.post(
        "/api/events",
        json=make_event_payload(event_code="EVT-UNIQ-1", name="Event One"),
        headers=admin_headers,
    )
    assert res1.status_code == 201
    event1_id = res1.json()["id"]

    # Creating another event with same code (even different case) must fail
    dup_res = client.post(
        "/api/events",
        json=make_event_payload(event_code="evt-uniq-1", name="Event Duplicate"),
        headers=admin_headers,
    )
    assert dup_res.status_code == 409
    assert "event code" in dup_res.json()["detail"].lower()

    res2 = client.post(
        "/api/events",
        json=make_event_payload(event_code="EVT-UNIQ-2", name="Event Two"),
        headers=admin_headers,
    )
    assert res2.status_code == 201
    event2_id = res2.json()["id"]

    # Updating event2 to use event1's code must fail
    conflict_update = client.put(
        f"/api/events/{event2_id}",
        json=make_event_payload(event_code="EVT-UNIQ-1", name="Event Two Renamed"),
        headers=admin_headers,
    )
    assert conflict_update.status_code == 409
    assert "event code" in conflict_update.json()["detail"].lower()

    # Updating event1 keeping its own code must succeed
    self_update = client.put(
        f"/api/events/{event1_id}",
        json=make_event_payload(event_code="EVT-UNIQ-1", name="Event One Updated", ticket_price=99.0),
        headers=admin_headers,
    )
    assert self_update.status_code == 200
    assert self_update.json()["name"] == "Event One Updated"
    assert self_update.json()["ticket_price"] == 99.0


def test_admin_can_delete_event_and_missing_returns_404(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    create_res = client.post(
        "/api/events",
        json=make_event_payload(event_code="EVT-DEL"),
        headers=admin_headers,
    )
    event_id = create_res.json()["id"]

    del_res = client.delete(f"/api/events/{event_id}", headers=admin_headers)
    assert del_res.status_code == 200

    events = client.get("/api/events", headers=user_headers).json()
    assert all(e["id"] != event_id for e in events)

    assert client.delete(f"/api/events/{event_id}", headers=admin_headers).status_code == 404
    assert (
        client.put(
            f"/api/events/{event_id}",
            json=make_event_payload(event_code="EVT-NEW"),
            headers=admin_headers,
        ).status_code
        == 404
    )


def test_search_events_by_name_venue_category_date_and_price(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    events = [
        make_event_payload(
            event_code="EVT-S1",
            name="Rock Legends Live",
            venue="Madison Arena",
            category="concert",
            date_time=future_iso(5),
            ticket_price=120.0,
        ),
        make_event_payload(
            event_code="EVT-S2",
            name="PyCon Developer Summit",
            venue="Tech Convention Center",
            category="conference",
            date_time=future_iso(12),
            ticket_price=45.0,
        ),
        make_event_payload(
            event_code="EVT-S3",
            name="City Marathon Finals",
            venue="Riverside Stadium",
            category="sports",
            date_time=future_iso(25),
            ticket_price=25.0,
        ),
        make_event_payload(
            event_code="EVT-S4",
            name="Hamlet Modern",
            venue="Madison Theatre",
            category="theatre",
            date_time=future_iso(30),
            ticket_price=80.0,
        ),
    ]
    for ev in events:
        assert client.post("/api/events", json=ev, headers=admin_headers).status_code == 201

    # Search by name (case-insensitive substring)
    by_name = client.get("/api/events/search?name=rock", headers=user_headers)
    assert by_name.status_code == 200
    assert [e["event_code"] for e in by_name.json()] == ["EVT-S1"]

    # Search by venue
    by_venue = client.get("/api/events/search?venue=madison", headers=user_headers)
    assert by_venue.status_code == 200
    assert [e["event_code"] for e in by_venue.json()] == ["EVT-S1", "EVT-S4"]

    # Search by category
    by_cat = client.get("/api/events/search?category=CONFERENCE", headers=user_headers)
    assert by_cat.status_code == 200
    assert [e["event_code"] for e in by_cat.json()] == ["EVT-S2"]

    # Search by price range
    by_price = client.get("/api/events/search?min_price=40&max_price=90", headers=user_headers)
    assert by_price.status_code == 200
    assert [e["event_code"] for e in by_price.json()] == ["EVT-S2", "EVT-S4"]

    # Search by date range
    start_dt = (datetime.now(UTC) + timedelta(days=10)).date().isoformat()
    end_dt = (datetime.now(UTC) + timedelta(days=27)).date().isoformat()
    by_date = client.get(
        f"/api/events/search?start_date={start_dt}&end_date={end_dt}",
        headers=user_headers,
    )
    assert by_date.status_code == 200
    assert [e["event_code"] for e in by_date.json()] == ["EVT-S2", "EVT-S3"]


def test_event_validation_rejects_negative_price_or_seats(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    neg_price = client.post(
        "/api/events",
        json=make_event_payload(event_code="EVT-BAD1", ticket_price=-5),
        headers=admin_headers,
    )
    assert neg_price.status_code == 422

    neg_seats = client.post(
        "/api/events",
        json=make_event_payload(event_code="EVT-BAD2", seats_available=-1),
        headers=admin_headers,
    )
    assert neg_seats.status_code == 422


def test_search_edge_cases_and_keyword_query(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    assert (
        client.post(
            "/api/events",
            json=make_event_payload(event_code="EVT-Q1", name="Acoustic Night", venue="Harbor Hall"),
            headers=admin_headers,
        ).status_code
        == 201
    )

    keyword_hit = client.get("/api/events/search?q=harbor", headers=user_headers)
    assert keyword_hit.status_code == 200
    assert len(keyword_hit.json()) == 1

    bad_price_range = client.get(
        "/api/events/search?min_price=100&max_price=20",
        headers=user_headers,
    )
    assert bad_price_range.status_code == 400

    bad_date_range = client.get(
        "/api/events/search?start_date=2028-05-10&end_date=2028-05-01",
        headers=user_headers,
    )
    assert bad_date_range.status_code == 400

    bad_date_format = client.get(
        "/api/events/search?start_date=not-a-date",
        headers=user_headers,
    )
    assert bad_date_format.status_code == 422


def test_admin_can_auto_generate_unique_event_code(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    # Non-admin cannot generate codes
    assert client.get("/api/events/generate-code", headers=user_headers).status_code == 403

    gen_res = client.get("/api/events/generate-code?category=concert", headers=admin_headers)
    assert gen_res.status_code == 200
    generated_code = gen_res.json()["event_code"]
    assert generated_code.startswith("EVT-CON-")

    # Creating an event without event_code auto-generates a unique code
    payload = make_event_payload(name="Auto-Coded Event")
    del payload["event_code"]
    create_res = client.post("/api/events", json=payload, headers=admin_headers)
    assert create_res.status_code == 201
    assert create_res.json()["event_code"].startswith("EVT-")

    # Blank whitespace event_code is still rejected
    blank_res = client.post(
        "/api/events",
        json=make_event_payload(event_code="   "),
        headers=admin_headers,
    )
    assert blank_res.status_code == 422

from datetime import datetime, timedelta


def event_payload(title="New Event"):
    start = datetime.now() + timedelta(days=7)
    end = start + timedelta(hours=2)
    return {
        "title": title,
        "description": "Created from test",
        "start_time": start.isoformat(),
        "end_time": end.isoformat(),
        "location": "USV",
        "category": "Conferinte",
        "organizer": "Ignored for organizers",
        "max_participants": 20,
    }


def test_public_events_show_only_approved_events(client, seed_data):
    response = client.get("/events/?limit=100")

    assert response.status_code == 200
    titles = {event["title"] for event in response.json()}
    assert "Approved Event" in titles
    assert "Other Organizer Event" in titles
    assert "Pending Event" not in titles


def test_student_cannot_create_event(client, seed_data, auth_headers):
    response = client.post(
        "/events/",
        json=event_payload(),
        headers=auth_headers("student"),
    )

    assert response.status_code == 403


def test_organizer_creates_pending_own_event(client, seed_data, auth_headers):
    response = client.post(
        "/events/",
        json=event_payload("Organizer Pending"),
        headers=auth_headers("organizer"),
    )

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "pending"
    assert body["organizer"] == "Organizer One"


def test_admin_creates_approved_event(client, seed_data, auth_headers):
    response = client.post(
        "/events/",
        json=event_payload("Admin Approved"),
        headers=auth_headers("admin"),
    )

    assert response.status_code == 200
    assert response.json()["status"] == "approved"


def test_admin_can_approve_and_reject_events(client, seed_data, auth_headers):
    pending_id = seed_data["pending_event"].id

    approve = client.patch(
        f"/events/{pending_id}/approve",
        headers=auth_headers("admin"),
    )
    assert approve.status_code == 200
    assert approve.json()["status"] == "approved"

    reject = client.patch(
        f"/events/{pending_id}/reject",
        headers=auth_headers("admin"),
    )
    assert reject.status_code == 200
    assert reject.json()["status"] == "rejected"


def test_organizer_manage_list_contains_only_own_events(client, seed_data, auth_headers):
    response = client.get("/events/manage/list", headers=auth_headers("organizer"))

    assert response.status_code == 200
    titles = {event["title"] for event in response.json()}
    assert "Approved Event" in titles
    assert "Pending Event" in titles
    assert "Other Organizer Event" not in titles


def test_admin_manage_list_contains_all_events(client, seed_data, auth_headers):
    response = client.get("/events/manage/list", headers=auth_headers("admin"))

    assert response.status_code == 200
    assert len(response.json()) == 3


def test_organizer_cannot_edit_other_organizer_event(client, seed_data, auth_headers):
    response = client.put(
        f"/events/{seed_data['other_event'].id}",
        json={"title": "Should Not Work"},
        headers=auth_headers("organizer"),
    )

    assert response.status_code == 403


def test_organizer_edit_sends_event_back_to_pending(client, seed_data, auth_headers):
    response = client.put(
        f"/events/{seed_data['approved_event'].id}",
        json={"title": "Edited Event"},
        headers=auth_headers("organizer"),
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Edited Event"
    assert response.json()["status"] == "pending"

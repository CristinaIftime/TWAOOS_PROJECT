def test_student_can_register_for_approved_event(client, seed_data, auth_headers):
    response = client.post(
        "/registrations/",
        json={
            "event_id": seed_data["approved_event"].id,
            "participant_name": "Ignored",
            "participant_email": "ignored@student.usv.ro",
        },
        headers=auth_headers("student"),
    )

    assert response.status_code == 200
    body = response.json()
    assert body["participant_email"] == "student@student.usv.ro"
    assert body["status"] == "registered"


def test_student_cannot_register_for_pending_event(client, seed_data, auth_headers):
    response = client.post(
        "/registrations/",
        json={
            "event_id": seed_data["pending_event"].id,
            "participant_name": "Student One",
            "participant_email": "student@student.usv.ro",
        },
        headers=auth_headers("student"),
    )

    assert response.status_code == 400


def test_non_student_cannot_register(client, seed_data, auth_headers):
    response = client.post(
        "/registrations/",
        json={
            "event_id": seed_data["approved_event"].id,
            "participant_name": "Organizer",
            "participant_email": "organizer@usv.ro",
        },
        headers=auth_headers("organizer"),
    )

    assert response.status_code == 403


def test_duplicate_registration_is_rejected(client, seed_data, auth_headers):
    payload = {
        "event_id": seed_data["approved_event"].id,
        "participant_name": "Student One",
        "participant_email": "student@student.usv.ro",
    }
    headers = auth_headers("student")

    first = client.post("/registrations/", json=payload, headers=headers)
    second = client.post("/registrations/", json=payload, headers=headers)

    assert first.status_code == 200
    assert second.status_code == 400


def test_full_event_places_student_on_waitlist(client, seed_data, auth_headers):
    approved_id = seed_data["approved_event"].id

    first = client.post(
        "/registrations/",
        json={
            "event_id": approved_id,
            "participant_name": "Student One",
            "participant_email": "student@student.usv.ro",
        },
        headers=auth_headers("student"),
    )
    second = client.post(
        "/registrations/",
        json={
            "event_id": approved_id,
            "participant_name": "Student Two",
            "participant_email": "other.student@student.usv.ro",
        },
        headers=auth_headers("other_student"),
    )

    assert first.status_code == 200
    assert second.status_code == 200
    assert second.json()["status"] == "registered"

    # Capacity is 2. A newly registered third student is created on the fly.
    register = client.post(
        "/auth/register-student",
        json={
            "full_name": "Third Student",
            "email": "third@student.usv.ro",
            "password": "student123",
        },
    )
    token = register.json()["access_token"]
    third = client.post(
        "/registrations/",
        json={
            "event_id": approved_id,
            "participant_name": "Third Student",
            "participant_email": "third@student.usv.ro",
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    assert third.status_code == 200
    assert third.json()["status"] == "waitlist"


def test_registered_student_can_leave_feedback(client, seed_data, auth_headers):
    client.post(
        "/registrations/",
        json={
            "event_id": seed_data["approved_event"].id,
            "participant_name": "Student One",
            "participant_email": "student@student.usv.ro",
        },
        headers=auth_headers("student"),
    )

    response = client.post(
        "/feedback/",
        json={
            "event_id": seed_data["approved_event"].id,
            "participant_email": "student@student.usv.ro",
            "rating": 5,
            "comment": "Great event",
        },
        headers=auth_headers("student"),
    )

    assert response.status_code == 200
    assert response.json()["rating"] == 5


def test_unregistered_student_cannot_leave_feedback(client, seed_data, auth_headers):
    response = client.post(
        "/feedback/",
        json={
            "event_id": seed_data["approved_event"].id,
            "participant_email": "student@student.usv.ro",
            "rating": 5,
            "comment": "Great event",
        },
        headers=auth_headers("student"),
    )

    assert response.status_code == 403


def test_duplicate_feedback_is_rejected(client, seed_data, auth_headers):
    headers = auth_headers("student")
    client.post(
        "/registrations/",
        json={
            "event_id": seed_data["approved_event"].id,
            "participant_name": "Student One",
            "participant_email": "student@student.usv.ro",
        },
        headers=headers,
    )
    payload = {
        "event_id": seed_data["approved_event"].id,
        "participant_email": "student@student.usv.ro",
        "rating": 5,
        "comment": "Great event",
    }

    first = client.post("/feedback/", json=payload, headers=headers)
    second = client.post("/feedback/", json=payload, headers=headers)

    assert first.status_code == 200
    assert second.status_code == 400


def test_statistics_count_registrations_waitlist_and_feedback(client, seed_data, auth_headers):
    event_id = seed_data["approved_event"].id
    student_headers = auth_headers("student")
    other_headers = auth_headers("other_student")

    client.post(
        "/registrations/",
        json={
            "event_id": event_id,
            "participant_name": "Student One",
            "participant_email": "student@student.usv.ro",
        },
        headers=student_headers,
    )
    client.post(
        "/registrations/",
        json={
            "event_id": event_id,
            "participant_name": "Student Two",
            "participant_email": "other.student@student.usv.ro",
        },
        headers=other_headers,
    )
    client.post(
        "/feedback/",
        json={
            "event_id": event_id,
            "participant_email": "student@student.usv.ro",
            "rating": 5,
            "comment": "Excellent",
        },
        headers=student_headers,
    )
    client.post(
        "/feedback/",
        json={
            "event_id": event_id,
            "participant_email": "other.student@student.usv.ro",
            "rating": 3,
            "comment": "Ok",
        },
        headers=other_headers,
    )

    response = client.get(
        f"/events/{event_id}/statistics",
        headers=auth_headers("organizer"),
    )

    assert response.status_code == 200
    body = response.json()
    assert body["registered_count"] == 2
    assert body["waitlist_count"] == 0
    assert body["feedback_count"] == 2
    assert body["average_rating"] == 4.0

def test_login_success_returns_user_and_token(client, seed_data):
    response = client.post(
        "/auth/login",
        json={"email": "student@student.usv.ro", "password": "student123"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["access_token"]
    assert body["user"]["email"] == "student@student.usv.ro"
    assert body["user"]["role"] == "student"


def test_login_rejects_wrong_password(client, seed_data):
    response = client.post(
        "/auth/login",
        json={"email": "student@student.usv.ro", "password": "wrong-password"},
    )

    assert response.status_code == 401


def test_me_returns_current_user(client, seed_data, auth_headers):
    response = client.get("/auth/me", headers=auth_headers("organizer"))

    assert response.status_code == 200
    assert response.json()["email"] == "organizer@usv.ro"
    assert response.json()["role"] == "organizer"


def test_student_registration_requires_student_domain(client):
    response = client.post(
        "/auth/register-student",
        json={
            "full_name": "Bad Domain",
            "email": "bad@usv.ro",
            "password": "student123",
        },
    )

    assert response.status_code == 400


def test_student_registration_creates_student_account(client):
    response = client.post(
        "/auth/register-student",
        json={
            "full_name": "New Student",
            "email": "new.student@student.usv.ro",
            "password": "student123",
        },
    )

    assert response.status_code == 200
    assert response.json()["user"]["role"] == "student"

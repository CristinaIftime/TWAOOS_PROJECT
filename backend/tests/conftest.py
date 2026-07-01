import os
import sys
from datetime import datetime, timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["SECRET_KEY"] = "test-secret"

from app.core.security import hash_password
from app.db.database import Base, get_db
from app.main import app
from app.models.event import Event
from app.models.feedback import Feedback
from app.models.registration import Registration
from app.models.user import User

engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


def future_dt(days=1, hour=10):
    return (datetime.now() + timedelta(days=days)).replace(
        hour=hour,
        minute=0,
        second=0,
        microsecond=0,
    )


@pytest.fixture()
def db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client(db):
    return TestClient(app)


@pytest.fixture()
def seed_data(db):
    admin = User(
        full_name="Admin Test",
        email="admin@usv.ro",
        password_hash=hash_password("admin123"),
        role="admin",
    )
    organizer = User(
        full_name="Organizer One",
        email="organizer@usv.ro",
        password_hash=hash_password("organizer123"),
        role="organizer",
    )
    other_organizer = User(
        full_name="Organizer Two",
        email="other@usv.ro",
        password_hash=hash_password("organizer123"),
        role="organizer",
    )
    student = User(
        full_name="Student One",
        email="student@student.usv.ro",
        password_hash=hash_password("student123"),
        role="student",
    )
    other_student = User(
        full_name="Student Two",
        email="other.student@student.usv.ro",
        password_hash=hash_password("student123"),
        role="student",
    )

    db.add_all([admin, organizer, other_organizer, student, other_student])
    db.flush()

    approved_event = Event(
        title="Approved Event",
        description="Published event",
        start_time=future_dt(2, 10),
        end_time=future_dt(2, 12),
        location="USV",
        category="Conferinte",
        organizer=organizer.full_name,
        organizer_id=organizer.id,
        max_participants=2,
        status="approved",
    )
    pending_event = Event(
        title="Pending Event",
        description="Waiting approval",
        start_time=future_dt(3, 10),
        end_time=future_dt(3, 12),
        location="USV",
        category="Workshop-uri",
        organizer=organizer.full_name,
        organizer_id=organizer.id,
        max_participants=10,
        status="pending",
    )
    other_event = Event(
        title="Other Organizer Event",
        description="Belongs to another organizer",
        start_time=future_dt(4, 10),
        end_time=future_dt(4, 12),
        location="USV",
        category="Concursuri",
        organizer=other_organizer.full_name,
        organizer_id=other_organizer.id,
        max_participants=10,
        status="approved",
    )

    db.add_all([approved_event, pending_event, other_event])
    db.commit()

    return {
        "admin": admin,
        "organizer": organizer,
        "other_organizer": other_organizer,
        "student": student,
        "other_student": other_student,
        "approved_event": approved_event,
        "pending_event": pending_event,
        "other_event": other_event,
    }


def login(client, email, password):
    response = client.post("/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200
    return response.json()["access_token"]


@pytest.fixture()
def auth_headers(client, seed_data):
    def _headers(role):
        credentials = {
            "admin": ("admin@usv.ro", "admin123"),
            "organizer": ("organizer@usv.ro", "organizer123"),
            "other_organizer": ("other@usv.ro", "organizer123"),
            "student": ("student@student.usv.ro", "student123"),
            "other_student": ("other.student@student.usv.ro", "student123"),
        }
        email, password = credentials[role]
        token = login(client, email, password)
        return {"Authorization": f"Bearer {token}"}

    return _headers

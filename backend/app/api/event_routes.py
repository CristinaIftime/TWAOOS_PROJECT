import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session
from sqlalchemy import asc, desc

from app.db.database import get_db
from app.models.event import Event
from app.schemas.event import EventCreate, EventResponse, EventUpdate
from datetime import datetime, timedelta, timezone

from sqlalchemy import asc, desc, func
from app.models.registration import Registration
from app.models.feedback import Feedback

from app.models.user import User
from app.core.security import get_current_user, require_roles

router = APIRouter(prefix="/events", tags=["Events"])


def _escape_ics_text(value: str | None) -> str:
    if not value:
        return ""

    return (
        value.replace("\\", "\\\\")
        .replace(";", "\\;")
        .replace(",", "\\,")
        .replace("\r\n", "\\n")
        .replace("\n", "\\n")
    )


def _format_ics_datetime(value: datetime) -> str:
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    else:
        value = value.astimezone(timezone.utc)

    return value.strftime("%Y%m%dT%H%M%SZ")


def _safe_filename(value: str) -> str:
    normalized = "".join(
        character.lower() if character.isalnum() else "-"
        for character in value.strip()
    )
    normalized = "-".join(part for part in normalized.split("-") if part)
    return normalized or "eveniment"


def _google_datetime(value: datetime) -> str:
    return value.replace(tzinfo=None).isoformat()


@router.post("/", response_model=EventResponse)
def create_event(
    event: EventCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("organizer", "admin"))
):
    event_data = event.model_dump()

    if current_user.role == "organizer":
        event_data["organizer_id"] = current_user.id
        event_data["organizer"] = current_user.full_name
        event_data["status"] = "pending"
    else:
        event_data["status"] = "approved"

        if event.organizer_id is not None:
            organizer = db.query(User).filter(User.id == event.organizer_id).first()

            if organizer is None:
                raise HTTPException(status_code=404, detail="Organizer not found")

            if organizer.role != "organizer":
                raise HTTPException(
                    status_code=400,
                    detail="Selected user is not an organizer"
                )

            event_data["organizer"] = organizer.full_name

    db_event = Event(**event_data)

    db.add(db_event)
    db.commit()
    db.refresh(db_event)

    return db_event


@router.get("/manage/list", response_model=list[EventResponse])
def get_manage_events(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("organizer", "admin"))
):
    query = db.query(Event)

    if current_user.role == "organizer":
        query = query.filter(Event.organizer_id == current_user.id)

    return query.order_by(asc(Event.start_time)).all()


@router.get("/", response_model=list[EventResponse])
def get_events(
    category: str | None = None,
    location: str | None = None,
    organizer: str | None = None,
    start_from: datetime | None = None,
    end_until: datetime | None = None,
    sort_by: str | None = "start_time",
    order: str | None = "asc",
    skip: int = 0,
    limit: int = 10,
    db: Session = Depends(get_db)
):
    query = db.query(Event).filter(Event.status == "approved")

    if category:
        query = query.filter(Event.category.ilike(f"%{category}%"))

    if location:
        query = query.filter(Event.location.ilike(f"%{location}%"))

    if organizer:
        query = query.filter(Event.organizer.ilike(f"%{organizer}%"))

    if start_from:
        query = query.filter(Event.start_time >= start_from)

    if end_until:
        query = query.filter(Event.end_time <= end_until)

    sort_column = getattr(Event, sort_by, Event.start_time)

    if order == "desc":
        query = query.order_by(desc(sort_column))
    else:
        query = query.order_by(asc(sort_column))

    query = query.offset(skip).limit(limit)

    return query.all()


@router.get("/{event_id}/calendar")
def download_event_calendar(event_id: int, db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    start_time = event.start_time
    end_time = event.end_time or start_time + timedelta(hours=1)
    description_parts = [event.description or ""]

    if event.organizer:
        description_parts.append(f"Organizator: {event.organizer}")

    description_text = "\n".join(description_parts)
    ics_content = "\r\n".join(
        [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//USV Events//Calendar//RO",
            "BEGIN:VEVENT",
            f"UID:event-{event.id}@usv-events",
            f"DTSTAMP:{_format_ics_datetime(datetime.now(timezone.utc))}",
            f"DTSTART:{_format_ics_datetime(start_time)}",
            f"DTEND:{_format_ics_datetime(end_time)}",
            f"SUMMARY:{_escape_ics_text(event.title)}",
            f"LOCATION:{_escape_ics_text(event.location)}",
            f"DESCRIPTION:{_escape_ics_text(description_text)}",
            "END:VEVENT",
            "END:VCALENDAR",
            "",
        ]
    )
    filename = f"{_safe_filename(event.title)}.ics"

    return Response(
        content=ics_content,
        media_type="text/calendar",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/{event_id}/google-calendar")
def add_event_to_google_calendar(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("student"))
):
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    if not current_user.google_access_token:
        raise HTTPException(
            status_code=400,
            detail="Pentru adaugarea directa in Google Calendar este necesara autentificarea cu contul Google USV.",
        )

    start_time = event.start_time
    end_time = event.end_time or start_time + timedelta(hours=1)
    description_parts = [event.description or ""]

    if event.organizer:
        description_parts.append(f"Organizator: {event.organizer}")

    payload = {
        "summary": event.title,
        "description": "\n".join(description_parts),
        "location": event.location,
        "start": {
            "dateTime": _google_datetime(start_time),
            "timeZone": "Europe/Bucharest",
        },
        "end": {
            "dateTime": _google_datetime(end_time),
            "timeZone": "Europe/Bucharest",
        },
    }
    request = Request(
        "https://www.googleapis.com/calendar/v3/calendars/primary/events",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {current_user.google_access_token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urlopen(request, timeout=10) as response:
            google_event = json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        if exc.code in (401, 403):
            raise HTTPException(
                status_code=400,
                detail="Autentificarea Google nu mai este valida. Te rugam sa te autentifici din nou cu contul Google USV.",
            ) from exc

        raise HTTPException(
            status_code=400,
            detail="Evenimentul nu a putut fi adaugat in Google Calendar.",
        ) from exc
    except URLError as exc:
        raise HTTPException(
            status_code=503,
            detail="Google Calendar API nu este disponibil momentan.",
        ) from exc

    return {
        "message": "Evenimentul a fost adaugat in Google Calendar.",
        "google_event_link": google_event.get("htmlLink"),
    }


@router.get("/{event_id}/statistics")
def get_event_statistics(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("organizer", "admin"))
):
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    if current_user.role == "organizer" and event.organizer_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only view your own event statistics")

    registered_count = (
        db.query(Registration)
        .filter(
            Registration.event_id == event_id,
            Registration.status == "registered"
        )
        .count()
    )

    waitlist_count = (
        db.query(Registration)
        .filter(
            Registration.event_id == event_id,
            Registration.status == "waitlist"
        )
        .count()
    )

    feedback_count = (
        db.query(Feedback)
        .filter(Feedback.event_id == event_id)
        .count()
    )

    average_rating = (
        db.query(func.avg(Feedback.rating))
        .filter(Feedback.event_id == event_id)
        .scalar()
    )

    return {
        "event_id": event_id,
        "title": event.title,
        "max_participants": event.max_participants,
        "registered_count": registered_count,
        "waitlist_count": waitlist_count,
        "feedback_count": feedback_count,
        "average_rating": round(float(average_rating), 2) if average_rating else None
    }


@router.get("/{event_id}", response_model=EventResponse)
def get_event_by_id(event_id: int, db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    return event

@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    event_update: EventUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("organizer", "admin"))
):
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    if current_user.role == "organizer" and event.organizer_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only edit your own events")

    update_data = event_update.model_dump(exclude_unset=True)

    if current_user.role == "organizer":
        update_data.pop("organizer_id", None)
        update_data.pop("organizer", None)

    for field, value in update_data.items():
        setattr(event, field, value)

    if current_user.role == "organizer":
        event.status = "pending"

    db.commit()
    db.refresh(event)

    return event


@router.patch("/{event_id}/approve", response_model=EventResponse)
def approve_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    event.status = "approved"
    db.commit()
    db.refresh(event)

    return event


@router.patch("/{event_id}/reject", response_model=EventResponse)
def reject_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    event.status = "rejected"
    db.commit()
    db.refresh(event)

    return event


@router.delete("/{event_id}")
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    db.query(Feedback).filter(Feedback.event_id == event_id).delete()
    db.query(Registration).filter(Registration.event_id == event_id).delete()
    db.delete(event)
    db.commit()

    return {"message": "Event deleted successfully"}

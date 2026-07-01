from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.event import Event
from app.models.registration import Registration
from app.models.user import User
from app.schemas.registration import RegistrationCreate, RegistrationResponse
from app.core.security import get_current_user, require_roles

router = APIRouter(prefix="/registrations", tags=["Registrations"])


@router.post("/", response_model=RegistrationResponse)
def create_registration(
    registration: RegistrationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("student"))
):
    event = db.query(Event).filter(Event.id == registration.event_id).first()

    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    if event.status != "approved":
        raise HTTPException(status_code=400, detail="Event is not available for registration")

    existing_registration = (
        db.query(Registration)
        .filter(
            Registration.event_id == registration.event_id,
            Registration.participant_email == current_user.email
        )
        .first()
    )

    if existing_registration:
        raise HTTPException(
            status_code=400,
            detail="Participant is already registered for this event"
        )

    registered_count = (
        db.query(Registration)
        .filter(
            Registration.event_id == registration.event_id,
            Registration.status == "registered"
        )
        .count()
    )

    status = "registered"

    if event.max_participants is not None and registered_count >= event.max_participants:
        status = "waitlist"

    db_registration = Registration(
        event_id=registration.event_id,
        participant_name=current_user.full_name,
        participant_email=current_user.email,
        status=status
    )

    db.add(db_registration)
    db.commit()
    db.refresh(db_registration)

    return db_registration


@router.get("/me", response_model=list[RegistrationResponse])
def get_my_registrations(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("student"))
):
    return (
        db.query(Registration)
        .filter(Registration.participant_email == current_user.email)
        .all()
    )


@router.get("/event/{event_id}", response_model=list[RegistrationResponse])
def get_registrations_for_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("organizer", "admin"))
):
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    if current_user.role == "organizer" and event.organizer_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only view registrations for your own events")

    return db.query(Registration).filter(Registration.event_id == event_id).all()


@router.patch("/{registration_id}/approve", response_model=RegistrationResponse)
def approve_registration(
    registration_id: int,
    db: Session = Depends(get_db)
):
    registration = (
        db.query(Registration)
        .filter(Registration.id == registration_id)
        .first()
    )

    if registration is None:
        raise HTTPException(status_code=404, detail="Registration not found")

    if registration.status != "waitlist":
        raise HTTPException(status_code=400, detail="Registration is not on the waitlist")

    registration.status = "registered"
    db.commit()
    db.refresh(registration)

    return registration


@router.delete("/{registration_id}")
def delete_registration(
    registration_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    registration = (
        db.query(Registration)
        .filter(Registration.id == registration_id)
        .first()
    )

    if registration is None:
        raise HTTPException(status_code=404, detail="Registration not found")

    event = db.query(Event).filter(Event.id == registration.event_id).first()
    can_delete = (
        current_user.role == "admin"
        or registration.participant_email == current_user.email
        or (
            current_user.role == "organizer"
            and event is not None
            and event.organizer_id == current_user.id
        )
    )

    if not can_delete:
        raise HTTPException(status_code=403, detail="You cannot cancel this registration")

    db.delete(registration)
    db.commit()

    return {"message": "Registration cancelled successfully"}

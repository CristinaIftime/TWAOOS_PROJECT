from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.event import Event
from app.models.feedback import Feedback
from app.schemas.feedback import FeedbackCreate, FeedbackResponse
from app.models.registration import Registration
from app.models.user import User
from app.core.security import require_roles

router = APIRouter(prefix="/feedback", tags=["Feedback"])


@router.post("/", response_model=FeedbackResponse)
def create_feedback(
    feedback: FeedbackCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("student"))
):
    event = db.query(Event).filter(Event.id == feedback.event_id).first()

    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    registration = (
        db.query(Registration)
        .filter(
            Registration.event_id == feedback.event_id,
            Registration.participant_email == current_user.email,
            Registration.status == "registered"
        )
        .first()
    )

    if registration is None:
        raise HTTPException(
            status_code=403,
            detail="Only registered participants can leave feedback"
        )

    existing_feedback = (
        db.query(Feedback)
        .filter(
            Feedback.event_id == feedback.event_id,
            Feedback.participant_email == current_user.email
        )
        .first()
    )

    if existing_feedback:
        raise HTTPException(
            status_code=400,
            detail="Participant already submitted feedback for this event"
        )

    db_feedback = Feedback(
        event_id=feedback.event_id,
        participant_email=current_user.email,
        rating=feedback.rating,
        comment=feedback.comment
    )

    db.add(db_feedback)
    db.commit()
    db.refresh(db_feedback)

    return db_feedback


@router.get("/event/{event_id}", response_model=list[FeedbackResponse])
def get_feedback_for_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("organizer", "admin"))
):
    event = db.query(Event).filter(Event.id == event_id).first()

    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    if current_user.role == "organizer" and event.organizer_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only view feedback for your own events")

    return db.query(Feedback).filter(Feedback.event_id == event_id).all()

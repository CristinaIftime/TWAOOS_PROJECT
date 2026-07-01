from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserResponse

from app.models.event import Event
from app.schemas.event import EventResponse
from app.core.security import hash_password, require_roles

router = APIRouter(prefix="/users", tags=["Users"])


@router.post("/", response_model=UserResponse)
def create_user(
    user: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    existing_user = (
        db.query(User)
        .filter(User.email == user.email)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="User with this email already exists"
        )

    db_user = User(
        full_name=user.full_name,
        email=user.email,
        password_hash=hash_password(user.password),
        role=user.role
    )

    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    return db_user


@router.get("/", response_model=list[UserResponse])
def get_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    return db.query(User).all()

@router.get("/{user_id}/events", response_model=list[EventResponse])
def get_events_by_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("organizer", "admin"))
):
    user = db.query(User).filter(User.id == user_id).first()

    if user is None:
        raise HTTPException(status_code=404, detail="User not found")

    if user.role != "organizer":
        raise HTTPException(
            status_code=400,
            detail="Selected user is not an organizer"
        )

    if current_user.role == "organizer" and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="You can only view your own events")

    return db.query(Event).filter(Event.organizer_id == user_id).all()


@router.get("/{user_id}", response_model=UserResponse)
def get_user_by_id(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    user = db.query(User).filter(User.id == user_id).first()

    if user is None:
        raise HTTPException(status_code=404, detail="User not found")

    return user


@router.delete("/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    user = db.query(User).filter(User.id == user_id).first()

    if user is None:
        raise HTTPException(status_code=404, detail="User not found")

    if user.role != "organizer":
        raise HTTPException(status_code=400, detail="Only organizers can be deleted here")

    db.query(Event).filter(Event.organizer_id == user_id).update(
        {Event.organizer_id: None},
        synchronize_session=False
    )
    db.delete(user)
    db.commit()

    return {"message": "Organizer deleted successfully"}

from pydantic import BaseModel
from datetime import datetime


class EventCreate(BaseModel):
    title: str
    description: str | None = None
    start_time: datetime
    end_time: datetime
    location: str
    category: str | None = None
    organizer: str
    cover_image_url: str | None = None
    max_participants: int | None = None
    organizer_id: int | None = None


class EventResponse(EventCreate):
    id: int
    status: str = "pending"

    class Config:
        from_attributes = True

class EventUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    start_time: datetime | None = None
    end_time: datetime | None = None
    location: str | None = None
    category: str | None = None
    organizer: str | None = None
    cover_image_url: str | None = None
    max_participants: int | None = None
    organizer_id: int | None = None


class EventStatusUpdate(BaseModel):
    status: str

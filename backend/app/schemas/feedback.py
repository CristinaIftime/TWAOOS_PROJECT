from pydantic import BaseModel, EmailStr, Field
from datetime import datetime


class FeedbackCreate(BaseModel):
    event_id: int
    participant_email: EmailStr
    rating: int = Field(..., ge=1, le=5)
    comment: str | None = None


class FeedbackResponse(BaseModel):
    id: int
    event_id: int
    participant_email: EmailStr
    rating: int
    comment: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True
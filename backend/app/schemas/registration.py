from pydantic import BaseModel, EmailStr
from datetime import datetime


class RegistrationCreate(BaseModel):
    event_id: int
    participant_name: str
    participant_email: EmailStr


class RegistrationResponse(BaseModel):
    id: int
    event_id: int
    participant_name: str
    participant_email: EmailStr
    status: str
    registered_at: datetime

    class Config:
        from_attributes = True
from sqlalchemy import Column, Integer, String, DateTime, Text

from app.db.database import Base

from sqlalchemy import ForeignKey
from sqlalchemy.orm import relationship


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)

    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)

    location = Column(String(255), nullable=False)
    category = Column(String(100), nullable=True)

    organizer = Column(String(255), nullable=False)
    cover_image_url = Column(String(500), nullable=True)

    max_participants = Column(Integer, nullable=True)
    status = Column(String(50), nullable=False, default="pending")

    organizer_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    organizer_user = relationship("User")

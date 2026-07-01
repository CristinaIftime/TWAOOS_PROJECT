from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship

from app.db.database import Base


class Registration(Base):
    __tablename__ = "registrations"

    id = Column(Integer, primary_key=True, index=True)

    event_id = Column(Integer, ForeignKey("events.id"), nullable=False)

    participant_name = Column(String(255), nullable=False)
    participant_email = Column(String(320), nullable=False)

    status = Column(String(50), nullable=False, default="registered")
    registered_at = Column(DateTime, server_default=func.now())

    event = relationship("Event")





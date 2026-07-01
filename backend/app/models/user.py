from sqlalchemy import Column, Integer, String, DateTime, Text, func

from app.db.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    full_name = Column(String(255), nullable=False)
    email = Column(String(320), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False)
    google_access_token = Column(Text, nullable=True)

    created_at = Column(DateTime, server_default=func.now())

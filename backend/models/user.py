from sqlalchemy import Column, String, DateTime, func
from backend.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True)
    auth_id = Column(String, unique=True, nullable=False)
    name = Column(String, nullable=False)
    blood_group = Column(String, default="Unknown")
    medical_notes = Column(String, default="")
    profile_photo = Column(String, nullable=True)
    qr_unique_id = Column(String, unique=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

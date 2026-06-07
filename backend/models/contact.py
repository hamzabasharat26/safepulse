from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Uuid, func
from backend.database import Base

class EmergencyContact(Base):
    __tablename__ = "emergency_contacts"

    id = Column(String, primary_key=True)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    relation = Column(String, nullable=False)
    encrypted_email = Column(String, nullable=False)
    encrypted_phone = Column(String, nullable=False)
    order_index = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

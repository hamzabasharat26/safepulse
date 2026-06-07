from sqlalchemy import Column, String, DateTime, ForeignKey, Boolean, Float, func
from backend.database import Base

class Alert(Base):
    __tablename__ = "alerts"

    id = Column(String, primary_key=True)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    alert_type = Column(String, nullable=False) # 'scan', 'message', 'callback', 'location'
    location_lat = Column(Float, nullable=True)
    location_lng = Column(Float, nullable=True)
    stranger_note = Column(String, nullable=True)
    stranger_phone = Column(String, nullable=True)
    stranger_ip = Column(String, nullable=True)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

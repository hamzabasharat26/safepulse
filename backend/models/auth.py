from sqlalchemy import Column, String, DateTime, ForeignKey, UniqueConstraint, Uuid, func
from backend.database import Base

class FCMToken(Base):
    __tablename__ = "fcm_tokens"

    id = Column(String, primary_key=True)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token = Column(String, nullable=False)
    platform = Column(String, nullable=False) # 'android', 'ios', 'web'
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("user_id", "token", name="uq_user_token"),
    )

from sqlalchemy import Column, ForeignKey, String

from .base import BaseModel


class AdminAuditEvent(BaseModel):
    __tablename__ = "admin_audit_events"

    actor_id = Column(ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    actor_name = Column(String(320), nullable=False)
    actor_email = Column(String(320), nullable=False)
    actor_role = Column(String(40), nullable=False)
    method = Column(String(10), nullable=False)
    action = Column(String(120), nullable=False)
    resource = Column(String(255), nullable=False)
    target_id = Column(String(100), nullable=True)

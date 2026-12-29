import uuid
from datetime import datetime

from pydantic import BaseModel


class AdminAuditEventResponse(BaseModel):
    id: uuid.UUID
    actor_name: str
    actor_email: str
    actor_role: str
    method: str
    action: str
    resource: str
    target_id: str | None = None
    created_at: datetime | None = None


class AdminAuditPageResponse(BaseModel):
    events: list[AdminAuditEventResponse]
    total_count: int
    offset: int
    limit: int

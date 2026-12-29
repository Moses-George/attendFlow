from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from core.auth import get_current_user
from core.database import get_async_db
from models.admin_audit import AdminAuditEvent
from models.user import User
from routes.admin import _require_admin
from schemas.admin_audit import AdminAuditEventResponse, AdminAuditPageResponse

router = APIRouter(prefix="/api/admin/audit-trail", tags=["Admin audit"])


@router.get("", response_model=AdminAuditPageResponse)
async def list_admin_audit_events(
    request: Request,
    search: str | None = Query(default=None, max_length=200),
    method: str | None = Query(
        default=None,
        pattern="^(POST|PUT|PATCH|DELETE)$",
    ),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_admin(request, current_user, ("school_admin", "it_admin"))
    filters = []
    if method:
        filters.append(AdminAuditEvent.method == method)
    if search and search.strip():
        term = f"%{search.strip()}%"
        filters.append(
            or_(
                AdminAuditEvent.actor_name.ilike(term),
                AdminAuditEvent.actor_email.ilike(term),
                AdminAuditEvent.actor_role.ilike(term),
                AdminAuditEvent.action.ilike(term),
                AdminAuditEvent.resource.ilike(term),
                AdminAuditEvent.target_id.ilike(term),
            )
        )

    total_count = await db.scalar(
        select(func.count(AdminAuditEvent.id)).where(*filters)
    ) or 0
    events = (
        await db.scalars(
            select(AdminAuditEvent)
            .where(*filters)
            .order_by(AdminAuditEvent.created_at.desc(), AdminAuditEvent.id.desc())
            .offset(offset)
            .limit(limit)
        )
    ).all()
    return AdminAuditPageResponse(
        events=[
            AdminAuditEventResponse(
                id=event.id,
                actor_name=event.actor_name,
                actor_email=event.actor_email,
                actor_role=event.actor_role,
                method=event.method,
                action=event.action,
                resource=event.resource,
                target_id=event.target_id,
                created_at=event.created_at,
            )
            for event in events
        ],
        total_count=total_count,
        offset=offset,
        limit=limit,
    )

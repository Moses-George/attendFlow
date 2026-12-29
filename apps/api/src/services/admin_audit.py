from sqlalchemy import event
from sqlalchemy.orm import Session

from models.admin_audit import AdminAuditEvent


def record_admin_audit_event(session: Session) -> None:
    context = session.info.get("admin_audit_context")
    if (
        not context
        or session.info.get("admin_audit_recorded")
        or session.info.get("admin_audit_pending")
    ):
        return

    session.add(AdminAuditEvent(**context))
    session.info["admin_audit_pending"] = True


def mark_admin_audit_committed(session: Session) -> None:
    if session.info.pop("admin_audit_pending", False):
        session.info["admin_audit_recorded"] = True


def clear_admin_audit_pending(session: Session) -> None:
    session.info.pop("admin_audit_pending", None)


event.listen(Session, "before_commit", record_admin_audit_event)
event.listen(Session, "after_commit", mark_admin_audit_committed)
event.listen(Session, "after_rollback", clear_admin_audit_pending)

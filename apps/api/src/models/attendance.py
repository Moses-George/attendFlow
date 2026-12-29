from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Index, String, UniqueConstraint

from .base import BaseModel


class AttendanceSession(BaseModel):
    __tablename__ = "attendance_sessions"

    course_offering_id = Column(
        ForeignKey("course_offerings.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    lecturer_id = Column(ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    starts_at = Column(DateTime(timezone=True), nullable=False)
    ends_at = Column(DateTime(timezone=True), nullable=False)
    room = Column(String(160), nullable=True)
    status = Column(String(20), nullable=False, default="scheduled", server_default="scheduled")


class AttendanceRecord(BaseModel):
    __tablename__ = "attendance_records"
    __table_args__ = (
        UniqueConstraint(
            "attendance_session_id",
            "student_id",
            name="uq_attendance_records_session_student",
        ),
        Index("ix_attendance_records_session_status", "attendance_session_id", "status"),
    )

    attendance_session_id = Column(
        ForeignKey("attendance_sessions.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    student_id = Column(ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    status = Column(String(20), nullable=False)
    checked_in_at = Column(DateTime(timezone=True), nullable=True)


class AttendanceCodeAttempt(BaseModel):
    __tablename__ = "attendance_code_attempts"
    __table_args__ = (
        Index("ix_attendance_code_attempts_student_time", "student_id", "created_at"),
    )

    attendance_session_id = Column(
        ForeignKey("attendance_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_id = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    accepted = Column(Boolean, nullable=False, default=False, server_default="false")


class AttendanceAuditEvent(BaseModel):
    __tablename__ = "attendance_audit_events"

    attendance_session_id = Column(
        ForeignKey("attendance_sessions.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    actor_id = Column(ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    subject_student_id = Column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    action = Column(String(40), nullable=False)

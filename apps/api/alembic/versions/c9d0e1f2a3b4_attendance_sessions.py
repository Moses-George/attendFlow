"""Add lecturer sessions and student attendance records.

Revision ID: c9d0e1f2a3b4
Revises: b8c9d0e1f2a3
Create Date: 2026-12-29 15:10:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c9d0e1f2a3b4"
down_revision: Union[str, Sequence[str], None] = "b8c9d0e1f2a3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _base_columns() -> list[sa.Column]:
    return [
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=True,
        ),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),
    ]


def upgrade() -> None:
    op.create_table(
        "attendance_sessions",
        sa.Column("course_offering_id", sa.UUID(), nullable=False),
        sa.Column("lecturer_id", sa.UUID(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("starts_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ends_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("room", sa.String(length=160), nullable=True),
        sa.Column("status", sa.String(length=20), server_default="scheduled", nullable=False),
        *_base_columns(),
        sa.ForeignKeyConstraint(
            ["course_offering_id"], ["course_offerings.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(["lecturer_id"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_attendance_sessions_course_offering_id",
        "attendance_sessions",
        ["course_offering_id"],
    )
    op.create_index("ix_attendance_sessions_lecturer_id", "attendance_sessions", ["lecturer_id"])

    op.create_table(
        "attendance_records",
        sa.Column("attendance_session_id", sa.UUID(), nullable=False),
        sa.Column("student_id", sa.UUID(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("checked_in_at", sa.DateTime(timezone=True), nullable=True),
        *_base_columns(),
        sa.ForeignKeyConstraint(
            ["attendance_session_id"], ["attendance_sessions.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(["student_id"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "attendance_session_id",
            "student_id",
            name="uq_attendance_records_session_student",
        ),
    )
    op.create_index(
        "ix_attendance_records_attendance_session_id",
        "attendance_records",
        ["attendance_session_id"],
    )
    op.create_index("ix_attendance_records_student_id", "attendance_records", ["student_id"])
    op.create_index(
        "ix_attendance_records_session_status",
        "attendance_records",
        ["attendance_session_id", "status"],
    )

    op.create_table(
        "attendance_code_attempts",
        sa.Column("attendance_session_id", sa.UUID(), nullable=False),
        sa.Column("student_id", sa.UUID(), nullable=False),
        sa.Column("accepted", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        *_base_columns(),
        sa.ForeignKeyConstraint(
            ["attendance_session_id"], ["attendance_sessions.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["student_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_attendance_code_attempts_attendance_session_id",
        "attendance_code_attempts",
        ["attendance_session_id"],
    )
    op.create_index(
        "ix_attendance_code_attempts_student_id",
        "attendance_code_attempts",
        ["student_id"],
    )
    op.create_index(
        "ix_attendance_code_attempts_student_time",
        "attendance_code_attempts",
        ["student_id", "created_at"],
    )

    op.create_table(
        "attendance_audit_events",
        sa.Column("attendance_session_id", sa.UUID(), nullable=False),
        sa.Column("actor_id", sa.UUID(), nullable=False),
        sa.Column("subject_student_id", sa.UUID(), nullable=True),
        sa.Column("action", sa.String(length=40), nullable=False),
        *_base_columns(),
        sa.ForeignKeyConstraint(
            ["attendance_session_id"], ["attendance_sessions.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(["actor_id"], ["users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["subject_student_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_attendance_audit_events_attendance_session_id",
        "attendance_audit_events",
        ["attendance_session_id"],
    )
    op.create_index("ix_attendance_audit_events_actor_id", "attendance_audit_events", ["actor_id"])


def downgrade() -> None:
    op.drop_index("ix_attendance_audit_events_actor_id", table_name="attendance_audit_events")
    op.drop_index(
        "ix_attendance_audit_events_attendance_session_id",
        table_name="attendance_audit_events",
    )
    op.drop_table("attendance_audit_events")
    op.drop_index(
        "ix_attendance_code_attempts_student_time",
        table_name="attendance_code_attempts",
    )
    op.drop_index(
        "ix_attendance_code_attempts_student_id",
        table_name="attendance_code_attempts",
    )
    op.drop_index(
        "ix_attendance_code_attempts_attendance_session_id",
        table_name="attendance_code_attempts",
    )
    op.drop_table("attendance_code_attempts")
    op.drop_index("ix_attendance_records_session_status", table_name="attendance_records")
    op.drop_index("ix_attendance_records_student_id", table_name="attendance_records")
    op.drop_index(
        "ix_attendance_records_attendance_session_id",
        table_name="attendance_records",
    )
    op.drop_table("attendance_records")
    op.drop_index("ix_attendance_sessions_lecturer_id", table_name="attendance_sessions")
    op.drop_index(
        "ix_attendance_sessions_course_offering_id",
        table_name="attendance_sessions",
    )
    op.drop_table("attendance_sessions")

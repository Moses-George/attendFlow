"""Add role-specific user profiles.

Revision ID: c3d4e5f6a7b8
Revises: b2c3d4e5f6a7
Create Date: 2026-12-26 00:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c3d4e5f6a7b8"
down_revision: Union[str, Sequence[str], None] = "b2c3d4e5f6a7"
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
        "student_profiles",
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("matric_number", sa.String(length=50), nullable=True),
        sa.Column("department", sa.String(length=120), nullable=True),
        sa.Column("programme", sa.String(length=160), nullable=True),
        sa.Column("study_level", sa.String(length=30), nullable=True),
        sa.Column("admission_year", sa.Integer(), nullable=True),
        *_base_columns(),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", name="uq_student_profiles_user_id"),
        sa.UniqueConstraint(
            "matric_number", name="uq_student_profiles_matric_number"
        ),
    )
    op.create_table(
        "lecturer_profiles",
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("staff_number", sa.String(length=50), nullable=True),
        sa.Column("department", sa.String(length=120), nullable=True),
        sa.Column("academic_title", sa.String(length=80), nullable=True),
        sa.Column("office_location", sa.String(length=120), nullable=True),
        *_base_columns(),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", name="uq_lecturer_profiles_user_id"),
        sa.UniqueConstraint(
            "staff_number", name="uq_lecturer_profiles_staff_number"
        ),
    )
    op.create_table(
        "admin_profiles",
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("staff_number", sa.String(length=50), nullable=True),
        sa.Column("department", sa.String(length=120), nullable=True),
        sa.Column("job_title", sa.String(length=100), nullable=True),
        *_base_columns(),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", name="uq_admin_profiles_user_id"),
        sa.UniqueConstraint("staff_number", name="uq_admin_profiles_staff_number"),
    )

    op.execute(
        """
        INSERT INTO student_profiles (id, user_id)
        SELECT id, id FROM users
        WHERE roles::jsonb @> '["student"]'::jsonb
        """
    )
    op.execute(
        """
        INSERT INTO lecturer_profiles (id, user_id)
        SELECT id, id FROM users
        WHERE roles::jsonb @> '["lecturer"]'::jsonb
        """
    )
    op.execute(
        """
        INSERT INTO admin_profiles (id, user_id)
        SELECT id, id FROM users
        WHERE roles::jsonb @> '["admin"]'::jsonb
        """
    )


def downgrade() -> None:
    op.drop_table("admin_profiles")
    op.drop_table("lecturer_profiles")
    op.drop_table("student_profiles")

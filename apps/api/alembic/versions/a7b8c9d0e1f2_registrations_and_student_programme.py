"""Add imported course registrations and student programme session fields.

Revision ID: a7b8c9d0e1f2
Revises: f6a7b8c9d0e1
Create Date: 2026-12-29 11:10:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a7b8c9d0e1f2"
down_revision: Union[str, Sequence[str], None] = "f6a7b8c9d0e1"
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
    op.add_column(
        "student_profiles",
        sa.Column("entry_academic_session", sa.String(length=9), nullable=True),
    )
    op.add_column(
        "student_profiles",
        sa.Column("programme_duration_years", sa.Integer(), nullable=True),
    )
    op.execute(
        """
        UPDATE student_profiles
        SET entry_academic_session =
            CAST(admission_year AS VARCHAR) || '/' ||
            CAST(admission_year + 1 AS VARCHAR)
        WHERE admission_year IS NOT NULL
        """
    )
    op.drop_column("student_profiles", "admission_year")

    op.create_table(
        "registration_import_batches",
        sa.Column("academic_period_id", sa.UUID(), nullable=False),
        sa.Column("uploaded_by_id", sa.UUID(), nullable=False),
        sa.Column("file_name", sa.String(length=255), nullable=False),
        sa.Column("status", sa.String(length=20), server_default="preview", nullable=False),
        sa.Column("total_rows", sa.Integer(), server_default="0", nullable=False),
        sa.Column("ready_rows", sa.Integer(), server_default="0", nullable=False),
        sa.Column("error_rows", sa.Integer(), server_default="0", nullable=False),
        sa.Column("created_registrations", sa.Integer(), server_default="0", nullable=False),
        *_base_columns(),
        sa.ForeignKeyConstraint(
            ["academic_period_id"], ["academic_periods.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(["uploaded_by_id"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_registration_import_batches_academic_period_id",
        "registration_import_batches",
        ["academic_period_id"],
    )
    op.create_table(
        "registration_import_rows",
        sa.Column("batch_id", sa.UUID(), nullable=False),
        sa.Column("row_number", sa.Integer(), nullable=False),
        sa.Column("matric_number", sa.String(length=50), nullable=False),
        sa.Column("course_code", sa.String(length=30), nullable=False),
        sa.Column("student_id", sa.UUID(), nullable=True),
        sa.Column("course_offering_id", sa.UUID(), nullable=True),
        sa.Column("outcome", sa.String(length=30), nullable=False),
        sa.Column("issue", sa.String(length=500), nullable=True),
        *_base_columns(),
        sa.ForeignKeyConstraint(["batch_id"], ["registration_import_batches.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["student_id"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(
            ["course_offering_id"], ["course_offerings.id"], ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_registration_import_rows_batch_id",
        "registration_import_rows",
        ["batch_id"],
    )
    op.create_table(
        "student_course_registrations",
        sa.Column("student_id", sa.UUID(), nullable=False),
        sa.Column("course_offering_id", sa.UUID(), nullable=False),
        sa.Column("import_batch_id", sa.UUID(), nullable=False),
        *_base_columns(),
        sa.ForeignKeyConstraint(["student_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["course_offering_id"], ["course_offerings.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(
            ["import_batch_id"], ["registration_import_batches.id"], ondelete="RESTRICT"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "student_id",
            "course_offering_id",
            name="uq_student_course_registrations_student_offering",
        ),
    )
    op.create_index(
        "ix_student_course_registrations_student_id",
        "student_course_registrations",
        ["student_id"],
    )
    op.create_index(
        "ix_student_course_registrations_course_offering_id",
        "student_course_registrations",
        ["course_offering_id"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_student_course_registrations_course_offering_id",
        table_name="student_course_registrations",
    )
    op.drop_index(
        "ix_student_course_registrations_student_id",
        table_name="student_course_registrations",
    )
    op.drop_table("student_course_registrations")
    op.drop_index("ix_registration_import_rows_batch_id", table_name="registration_import_rows")
    op.drop_table("registration_import_rows")
    op.drop_index(
        "ix_registration_import_batches_academic_period_id",
        table_name="registration_import_batches",
    )
    op.drop_table("registration_import_batches")
    op.add_column(
        "student_profiles",
        sa.Column("admission_year", sa.Integer(), nullable=True),
    )
    op.execute(
        """
        UPDATE student_profiles
        SET admission_year = CAST(SUBSTRING(entry_academic_session, 1, 4) AS INTEGER)
        WHERE entry_academic_session IS NOT NULL
        """
    )
    op.drop_column("student_profiles", "programme_duration_years")
    op.drop_column("student_profiles", "entry_academic_session")

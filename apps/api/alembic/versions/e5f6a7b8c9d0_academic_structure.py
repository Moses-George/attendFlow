"""Add academic structure, course offerings, lecturer assignments, and profile links.

Revision ID: e5f6a7b8c9d0
Revises: d4e5f6a7b8c9
Create Date: 2026-12-28 07:15:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e5f6a7b8c9d0"
down_revision: Union[str, Sequence[str], None] = "d4e5f6a7b8c9"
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
        "faculties",
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("slug", sa.String(length=160), nullable=False),
        sa.Column("code", sa.String(length=20), nullable=False),
        sa.Column("description", sa.String(length=500), nullable=True),
        sa.Column("is_active", sa.Boolean(), server_default="true", nullable=False),
        *_base_columns(),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name"),
        sa.UniqueConstraint("slug"),
        sa.UniqueConstraint("code"),
    )
    op.create_index("ix_faculties_slug", "faculties", ["slug"], unique=True)

    op.create_table(
        "departments",
        sa.Column("faculty_id", sa.UUID(), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("slug", sa.String(length=160), nullable=False),
        sa.Column("code", sa.String(length=20), nullable=False),
        sa.Column("description", sa.String(length=500), nullable=True),
        sa.Column("is_active", sa.Boolean(), server_default="true", nullable=False),
        *_base_columns(),
        sa.ForeignKeyConstraint(["faculty_id"], ["faculties.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name"),
        sa.UniqueConstraint("slug"),
        sa.UniqueConstraint("code"),
    )
    op.create_index("ix_departments_faculty_id", "departments", ["faculty_id"], unique=False)
    op.create_index("ix_departments_slug", "departments", ["slug"], unique=True)

    op.create_table(
        "academic_years",
        sa.Column("label", sa.String(length=30), nullable=False),
        sa.Column("start_date", sa.Date(), nullable=True),
        sa.Column("end_date", sa.Date(), nullable=True),
        sa.Column("is_current", sa.Boolean(), server_default="false", nullable=False),
        *_base_columns(),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("label"),
    )

    op.create_table(
        "academic_periods",
        sa.Column("academic_year_id", sa.UUID(), nullable=False),
        sa.Column("semester", sa.String(length=30), nullable=False),
        sa.Column("start_date", sa.Date(), nullable=False),
        sa.Column("end_date", sa.Date(), nullable=False),
        sa.Column("registration_open", sa.Boolean(), server_default="true", nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default="false", nullable=False),
        *_base_columns(),
        sa.ForeignKeyConstraint(
            ["academic_year_id"], ["academic_years.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "academic_year_id", "semester", name="uq_academic_periods_year_semester"
        ),
    )
    op.create_index(
        "ix_academic_periods_academic_year_id",
        "academic_periods",
        ["academic_year_id"],
        unique=False,
    )

    op.create_table(
        "course_offerings",
        sa.Column("department_id", sa.UUID(), nullable=False),
        sa.Column("academic_period_id", sa.UUID(), nullable=False),
        sa.Column("code", sa.String(length=30), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("level", sa.String(length=20), nullable=False),
        sa.Column("credit_units", sa.Integer(), server_default="3", nullable=False),
        sa.Column("status", sa.String(length=30), server_default="active", nullable=False),
        *_base_columns(),
        sa.ForeignKeyConstraint(
            ["academic_period_id"], ["academic_periods.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(
            ["department_id"], ["departments.id"], ondelete="RESTRICT"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "code", "academic_period_id", name="uq_course_offerings_code_period"
        ),
    )
    op.create_index(
        "ix_course_offerings_academic_period_id",
        "course_offerings",
        ["academic_period_id"],
        unique=False,
    )
    op.create_index(
        "ix_course_offerings_code", "course_offerings", ["code"], unique=False
    )
    op.create_index(
        "ix_course_offerings_department_id",
        "course_offerings",
        ["department_id"],
        unique=False,
    )

    op.create_table(
        "lecturer_assignments",
        sa.Column("course_offering_id", sa.UUID(), nullable=False),
        sa.Column("lecturer_id", sa.UUID(), nullable=False),
        sa.Column(
            "role", sa.String(length=40), server_default="Lead lecturer", nullable=False
        ),
        sa.Column("reason", sa.String(length=500), nullable=True),
        sa.Column("assigned_by_id", sa.UUID(), nullable=True),
        sa.Column("is_active", sa.Boolean(), server_default="true", nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("revoked_by_id", sa.UUID(), nullable=True),
        *_base_columns(),
        sa.ForeignKeyConstraint(
            ["assigned_by_id"], ["users.id"], ondelete="SET NULL"
        ),
        sa.ForeignKeyConstraint(
            ["course_offering_id"], ["course_offerings.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["lecturer_id"], ["users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["revoked_by_id"], ["users.id"], ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_lecturer_assignments_course_offering_id",
        "lecturer_assignments",
        ["course_offering_id"],
        unique=False,
    )
    op.create_index(
        "ix_lecturer_assignments_lecturer_id",
        "lecturer_assignments",
        ["lecturer_id"],
        unique=False,
    )

    for table in ("student_profiles", "lecturer_profiles", "admin_profiles"):
        op.add_column(table, sa.Column("faculty", sa.String(length=160), nullable=True))
        op.add_column(table, sa.Column("faculty_id", sa.UUID(), nullable=True))
        op.add_column(table, sa.Column("department_id", sa.UUID(), nullable=True))
        op.create_foreign_key(
            f"fk_{table}_faculty_id",
            table,
            "faculties",
            ["faculty_id"],
            ["id"],
            ondelete="SET NULL",
        )
        op.create_foreign_key(
            f"fk_{table}_department_id",
            table,
            "departments",
            ["department_id"],
            ["id"],
            ondelete="SET NULL",
        )


def downgrade() -> None:
    for table in ("admin_profiles", "lecturer_profiles", "student_profiles"):
        op.drop_constraint(f"fk_{table}_department_id", table, type_="foreignkey")
        op.drop_constraint(f"fk_{table}_faculty_id", table, type_="foreignkey")
        op.drop_column(table, "department_id")
        op.drop_column(table, "faculty_id")
        op.drop_column(table, "faculty")

    op.drop_index("ix_lecturer_assignments_lecturer_id", table_name="lecturer_assignments")
    op.drop_index(
        "ix_lecturer_assignments_course_offering_id", table_name="lecturer_assignments"
    )
    op.drop_table("lecturer_assignments")

    op.drop_index("ix_course_offerings_department_id", table_name="course_offerings")
    op.drop_index("ix_course_offerings_code", table_name="course_offerings")
    op.drop_index(
        "ix_course_offerings_academic_period_id", table_name="course_offerings"
    )
    op.drop_table("course_offerings")

    op.drop_index("ix_academic_periods_academic_year_id", table_name="academic_periods")
    op.drop_table("academic_periods")

    op.drop_table("academic_years")

    op.drop_index("ix_departments_slug", table_name="departments")
    op.drop_index("ix_departments_faculty_id", table_name="departments")
    op.drop_table("departments")

    op.drop_index("ix_faculties_slug", table_name="faculties")
    op.drop_table("faculties")

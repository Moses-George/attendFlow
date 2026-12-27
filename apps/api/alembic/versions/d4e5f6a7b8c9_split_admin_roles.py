"""Split legacy admin role into department_admin, school_admin, and it_admin.

Revision ID: d4e5f6a7b8c9
Revises: c3d4e5f6a7b8
Create Date: 2026-12-28 00:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d4e5f6a7b8c9"
down_revision: Union[str, Sequence[str], None] = "c3d4e5f6a7b8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _mapped_admin_role(job_title: str | None) -> str:
    title = (job_title or "").strip().lower()
    if any(keyword in title for keyword in ("school", "institution")):
        return "school_admin"
    if any(keyword in title for keyword in ("it", "dpo", "privacy", "security")):
        return "it_admin"
    return "department_admin"


def upgrade() -> None:
    bind = op.get_bind()
    users = sa.table(
        "users",
        sa.column("id", sa.UUID()),
        sa.column("roles", sa.JSON()),
    )
    admin_profiles = sa.table(
        "admin_profiles",
        sa.column("user_id", sa.UUID()),
        sa.column("job_title", sa.String()),
    )

    rows = bind.execute(
        sa.select(users.c.id, users.c.roles, admin_profiles.c.job_title).select_from(
            users.outerjoin(admin_profiles, admin_profiles.c.user_id == users.c.id)
        )
    ).all()

    for user_id, roles, job_title in rows:
        if not isinstance(roles, list) or "admin" not in roles:
            continue
        replacement = _mapped_admin_role(job_title)
        updated_roles = list(
            dict.fromkeys(replacement if role == "admin" else role for role in roles)
        )
        bind.execute(
            users.update().where(users.c.id == user_id).values(roles=updated_roles)
        )


def downgrade() -> None:
    bind = op.get_bind()
    users = sa.table(
        "users",
        sa.column("id", sa.UUID()),
        sa.column("roles", sa.JSON()),
    )
    split_roles = {"department_admin", "school_admin", "it_admin"}

    rows = bind.execute(sa.select(users.c.id, users.c.roles)).all()
    for user_id, roles in rows:
        if not isinstance(roles, list):
            continue
        if not any(role in split_roles for role in roles):
            continue
        updated_roles = list(
            dict.fromkeys("admin" if role in split_roles else role for role in roles)
        )
        bind.execute(
            users.update().where(users.c.id == user_id).values(roles=updated_roles)
        )

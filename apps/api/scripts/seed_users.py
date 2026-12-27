import asyncio
import getpass
import sys
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.engine import make_url
from sqlalchemy.exc import IntegrityError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from core.auth import hash_password_async
from core.config import settings
from core.database import AsyncSessionLocal, async_engine
from models.user import User
from schemas.user import (
    AdminProfileData,
    LecturerProfileData,
    StudentProfileData,
    has_admin_role,
)
from services.profiles import sync_role_profiles

SEED_USERS: tuple[
    tuple[str, str, str | None, str, tuple[str, ...]], ...
] = (
    ("student@attendflow.test", "Sam", None, "Student", ("student",)),
    ("lecturer@attendflow.test", "Lee", None, "Lecturer", ("lecturer",)),
    ("admin@attendflow.test", "Ari", None, "DeptAdmin", ("department_admin",)),
    ("school-admin@attendflow.test", "Nora", None, "SchoolAdmin", ("school_admin",)),
    ("it-admin@attendflow.test", "Bola", None, "ITAdmin", ("it_admin",)),
    (
        "lecturer-admin@attendflow.test",
        "Taylor",
        "Morgan",
        "Staff",
        ("lecturer", "department_admin"),
    ),
)


def confirm_database_target() -> None:
    database_url = make_url(settings.DATABASE_URL)
    host = database_url.host or "local socket"
    database = database_url.database or "(unknown)"
    print("This creates development/test accounts, including an administrator.")
    print("Do not run this script against a production database.")
    print(f"Configured database: host={host}, database={database}")
    if input('Type "SEED" to continue: ').strip() != "SEED":
        raise SystemExit("Seeding cancelled.")


def prompt_for_password() -> str:
    password = getpass.getpass("Shared password for the seeded accounts: ")
    confirmation = getpass.getpass("Confirm shared password: ")
    if password != confirmation:
        raise SystemExit("The passwords do not match.")
    if not 10 <= len(password) <= 128:
        raise SystemExit("Password must be between 10 and 128 characters.")
    return password


async def seed_users() -> None:
    confirm_database_target()
    password = prompt_for_password()
    created: list[tuple[str, str, str | None, str, tuple[str, ...]]] = []
    skipped: list[str] = []

    async with AsyncSessionLocal() as db:
        for email, first_name, middle_name, last_name, roles in SEED_USERS:
            existing = await db.scalar(
                select(User.id).where(func.lower(User.email) == email.lower())
            )
            if existing is None:
                created.append((email, first_name, middle_name, last_name, roles))
            else:
                skipped.append(email)

        if created:
            users = []
            for email, first_name, middle_name, last_name, roles in created:
                user = User(
                    email=email,
                    password=await hash_password_async(password),
                    first_name=first_name,
                    middle_name=middle_name,
                    last_name=last_name,
                    roles=list(roles),
                    is_active=True,
                )
                sync_role_profiles(
                    user,
                    roles,
                    student_profile=(
                        StudentProfileData(
                            matric_number="AF/2026/0001",
                            department="Computer Science",
                            programme="Computer Science",
                            study_level="100",
                            admission_year=2026,
                        )
                        if "student" in roles
                        else None
                    ),
                    lecturer_profile=(
                        LecturerProfileData(
                            staff_number="LEC-1001"
                            if email == "lecturer@attendflow.test"
                            else "LEC-1002",
                            department="Computer Science",
                            academic_title="Lecturer",
                            office_location="Science Block",
                        )
                        if "lecturer" in roles
                        else None
                    ),
                    admin_profile=(
                        AdminProfileData(
                            staff_number={
                                "admin@attendflow.test": "ADM-1001",
                                "lecturer-admin@attendflow.test": "ADM-1002",
                                "school-admin@attendflow.test": "ADM-1003",
                                "it-admin@attendflow.test": "ADM-1004",
                            }.get(email),
                            department=(
                                "School Administration"
                                if "school_admin" in roles
                                else "IT & Privacy Operations"
                                if "it_admin" in roles
                                else "Computer Science"
                            ),
                            job_title=(
                                "School Administrator"
                                if "school_admin" in roles
                                else "IT Administrator"
                                if "it_admin" in roles
                                else "Department Administrator"
                            ),
                        )
                        if has_admin_role(list(roles))
                        else None
                    ),
                )
                users.append(user)
            db.add_all(users)
            try:
                await db.commit()
            except IntegrityError as error:
                await db.rollback()
                raise SystemExit(
                    "Unable to seed accounts; a conflicting account may already exist."
                ) from error

    for email, _, _, _, roles in created:
        print(f"Created {email} with roles: {', '.join(roles)}")
    for email in skipped:
        print(f"Skipped existing account: {email}")
    if not created:
        print("No new accounts were created.")
    print("Use the shared password entered above to sign in to each new account.")


async def main() -> None:
    try:
        await seed_users()
    finally:
        await async_engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())

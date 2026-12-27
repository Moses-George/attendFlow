import asyncio
import getpass
import sys
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from core.auth import hash_password_async
from core.database import AsyncSessionLocal, async_engine
from models.user import User
from schemas.user import AdminProfileData, AdminUserCreate
from services.profiles import sync_role_profiles


async def create_initial_admin() -> None:
    email = input("Initial administrator email: ").strip()
    password = getpass.getpass("Password (at least 10 characters): ")
    confirmation = getpass.getpass("Confirm password: ")
    if password != confirmation:
        raise SystemExit("The passwords do not match.")

    payload = AdminUserCreate(
        email=email,
        password=password,
        roles=["school_admin"],
        admin_profile=AdminProfileData(job_title="School Administrator"),
    )
    async with AsyncSessionLocal() as db:
        existing = await db.scalar(
            select(User.id).where(func.lower(User.email) == payload.email.lower())
        )
        if existing is not None:
            raise SystemExit("An account already exists for that email.")

        user = User(
            email=payload.email.lower(),
            password=await hash_password_async(payload.password),
            first_name=payload.first_name,
            middle_name=payload.middle_name,
            last_name=payload.last_name,
            roles=payload.roles,
        )
        sync_role_profiles(
            user,
            payload.roles,
            admin_profile=payload.admin_profile,
        )
        db.add(user)
        try:
            await db.commit()
        except IntegrityError as error:
            await db.rollback()
            raise SystemExit("Unable to create the initial administrator.") from error

    print("Initial administrator created.")


def main() -> None:
    try:
        asyncio.run(create_initial_admin())
    finally:
        asyncio.run(async_engine.dispose())


if __name__ == "__main__":
    main()

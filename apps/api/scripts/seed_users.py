import asyncio
import getpass
import sys
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.engine import make_url
from sqlalchemy.exc import IntegrityError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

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
from seed_academics import (
    ACADEMIC_CATALOG,
    ensure_default_academic_calendar,
    ensure_faculties_and_departments,
    slugify,
)
from services.profiles import sync_role_profiles

# Fixed name pool for deterministic, realistic seeded users
DEPT_ADMIN_NAMES = [
    ("Ifeoma", "Eze"),
    ("Kemi", "Adebayo"),
    ("Chinedu", "Okoro"),
    ("Fatima", "Sani"),
    ("Tunde", "Balogun"),
    ("Ngozi", "Okafor"),
    ("Yusuf", "Ibrahim"),
    ("Adaeze", "Nwosu"),
    ("Seun", "Olatunji"),
    ("Aisha", "Mohammed"),
    ("Emeka", "Uche"),
    ("Funke", "Adeyemi"),
    ("Damilola", "Fashola"),
    ("Halima", "Bello"),
    ("Segun", "Ajayi"),
    ("Chioma", "Nnamdi"),
    ("Ibrahim", "Musa"),
    ("Rukayat", "Lawal"),
    ("Gbenga", "Ojo"),
    ("Ebere", "Kalu"),
    ("Sadiq", "Garba"),
    ("Oluchi", "Obi"),
    ("Bamidele", "Coker"),
]

LECTURER_FIRST_NAMES = [
    "Chidi", "Ngozi", "Amina", "David", "Grace", "Samuel", "Zainab", "Victor",
    "Patience", "Oluwaseun", "Kabir", "Esther", "Michael", "Blessing", "Tariq",
    "Hannah", "Peter", "Khadijah", "Joseph", "Deborah", "Isaac", "Mariam", "Paul",
]
LECTURER_LAST_NAMES = [
    "Okafor", "Nnamdi", "Yusuf", "Adeyemi", "Okon", "Ojo", "Bello", "Eze",
    "Nwosu", "Lawal", "Ibrahim", "Balogun", "Sani", "Chukwu", "Williams",
    "Akpan", "Danjuma", "Fola", "Mensah", "Akinola", "Suleiman", "Igwe", "Cole",
]
STUDENT_FIRST_NAMES = [
    "Tolu", "Amina", "Daniel", "Zainab", "Emeka", "Maryam", "Samuel", "Grace",
    "Chika", "Musa", "Femi", "Seyi", "Kola", "Nadia", "Bolu", "Tomi",
    "Ugo", "Hauwa", "Lola", "Sola", "Dapo", "Nneka", "Faruk", "Lekan",
]
STUDENT_LAST_NAMES = [
    "Adeyemi", "Bello", "Eze", "Yusuf", "Nwosu", "Lawal", "Ojo", "Okon",
    "Obi", "Ibrahim", "Oladipo", "Akin", "Taiwo", "Hassan", "Egbuna", "Oluwole",
    "Kalu", "Abubakar", "Ogunleye", "Babatunde", "Madu", "Sadiq", "Adedayo", "Udeh",
]


def confirm_database_target() -> None:
    database_url = make_url(settings.DATABASE_URL)
    host = database_url.host or "local socket"
    database = database_url.database or "(unknown)"
    print("This seeds faculties, departments, academic calendar, and test accounts:")
    print("  • 1 school_admin, 1 it_admin")
    print("  • 1 department_admin for EVERY department (23 total)")
    print("  • Lecturers & students across every department")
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
    password_hash = await hash_password_async(password)

    created_count = 0
    skipped_count = 0

    async with AsyncSessionLocal() as db:
        facs, depts, created_facs, created_depts = await ensure_faculties_and_departments(db)
        await ensure_default_academic_calendar(db)

        async def create_if_missing(
            *,
            email: str,
            first_name: str,
            last_name: str,
            roles: tuple[str, ...],
            student_profile: StudentProfileData | None = None,
            lecturer_profile: LecturerProfileData | None = None,
            admin_profile: AdminProfileData | None = None,
        ) -> bool:
            nonlocal created_count, skipped_count
            existing = await db.scalar(
                select(User.id).where(func.lower(User.email) == email.lower())
            )
            if existing is not None:
                skipped_count += 1
                return False

            user = User(
                email=email.lower(),
                password=password_hash,
                first_name=first_name,
                last_name=last_name,
                roles=list(roles),
                is_active=True,
            )
            sync_role_profiles(
                user,
                roles,
                student_profile=student_profile,
                lecturer_profile=lecturer_profile,
                admin_profile=admin_profile,
            )
            db.add(user)
            created_count += 1
            return True

        # 1. Exactly one school_admin and one it_admin
        await create_if_missing(
            email="school-admin@attendflow.test",
            first_name="Nora",
            last_name="Adeola",
            roles=("school_admin",),
            admin_profile=AdminProfileData(
                staff_number="ADM-SCH-001",
                faculty=None,
                department="School Administration",
                job_title="School Administrator",
            ),
        )
        await create_if_missing(
            email="it-admin@attendflow.test",
            first_name="Bola",
            last_name="Adeola",
            roles=("it_admin",),
            admin_profile=AdminProfileData(
                staff_number="ADM-IT-001",
                faculty=None,
                department="IT & Privacy Operations",
                job_title="IT Administrator",
            ),
        )

        # 2. Convenience default accounts linked to Computer Science / Information Technology
        csc_fac = facs["Information Technology"]
        csc_dept = depts["Computer Science"]

        await create_if_missing(
            email="student@attendflow.test",
            first_name="Sam",
            last_name="Student",
            roles=("student",),
            student_profile=StudentProfileData(
                matric_number="CSC/2026/0001",
                faculty=csc_fac.name,
                faculty_id=csc_fac.id,
                department=csc_dept.name,
                department_id=csc_dept.id,
                programme=csc_dept.name,
                entry_academic_session="2026/2027",
                programme_duration_years=4,
            ),
        )
        await create_if_missing(
            email="lecturer@attendflow.test",
            first_name="Lee",
            last_name="Lecturer",
            roles=("lecturer",),
            lecturer_profile=LecturerProfileData(
                staff_number="LEC-CSC-000",
                faculty=csc_fac.name,
                faculty_id=csc_fac.id,
                department=csc_dept.name,
                department_id=csc_dept.id,
                academic_title="Dr.",
                office_location="IT Block, Room 201",
            ),
        )
        await create_if_missing(
            email="admin@attendflow.test",
            first_name="Ari",
            last_name="Admin",
            roles=("department_admin",),
            admin_profile=AdminProfileData(
                staff_number="ADM-CSC-000",
                faculty=csc_fac.name,
                faculty_id=csc_fac.id,
                department=csc_dept.name,
                department_id=csc_dept.id,
                job_title="Department Administrator",
            ),
        )
        # Multi-role account for testing role switcher with confirmation modal
        await create_if_missing(
            email="lecturer-admin@attendflow.test",
            first_name="Taylor",
            last_name="Staff",
            roles=("lecturer", "department_admin"),
            lecturer_profile=LecturerProfileData(
                staff_number="LEC-CSC-999",
                faculty=csc_fac.name,
                faculty_id=csc_fac.id,
                department=csc_dept.name,
                department_id=csc_dept.id,
                academic_title="Dr.",
                office_location="IT Block, Room 208",
            ),
            admin_profile=AdminProfileData(
                staff_number="ADM-CSC-999",
                faculty=csc_fac.name,
                faculty_id=csc_fac.id,
                department=csc_dept.name,
                department_id=csc_dept.id,
                job_title="Department Administrator",
            ),
        )

        # 3. Every department gets at least 1 department_admin, lecturers, and students
        dept_index = 0
        for fac_data in ACADEMIC_CATALOG:
            faculty = facs[fac_data["name"]]
            for dept_data in fac_data["departments"]:
                dept = depts[dept_data["name"]]
                code = dept.code
                slug = slugify(dept.name)

                # Department Admin (skip creating duplicate default if Computer Science already has admin@)
                da_first, da_last = DEPT_ADMIN_NAMES[dept_index % len(DEPT_ADMIN_NAMES)]
                await create_if_missing(
                    email=f"admin.{slug}@attendflow.test",
                    first_name=da_first,
                    last_name=da_last,
                    roles=("department_admin",),
                    admin_profile=AdminProfileData(
                        staff_number=f"ADM-{code}-001",
                        faculty=faculty.name,
                        faculty_id=faculty.id,
                        department=dept.name,
                        department_id=dept.id,
                        job_title=f"Department Administrator — {dept.name}",
                    ),
                )

                # 2 lecturers per department
                for lec_idx in range(1, 3):
                    fn = LECTURER_FIRST_NAMES[(dept_index + lec_idx * 3) % len(LECTURER_FIRST_NAMES)]
                    ln = LECTURER_LAST_NAMES[(dept_index * 2 + lec_idx) % len(LECTURER_LAST_NAMES)]
                    await create_if_missing(
                        email=f"lecturer.{slug}.{lec_idx}@attendflow.test",
                        first_name=fn,
                        last_name=ln,
                        roles=("lecturer",),
                        lecturer_profile=LecturerProfileData(
                            staff_number=f"LEC-{code}-{lec_idx:03d}",
                            faculty=faculty.name,
                            faculty_id=faculty.id,
                            department=dept.name,
                            department_id=dept.id,
                            academic_title="Prof." if lec_idx == 1 else "Dr.",
                            office_location=f"{faculty.code} Block, Room {100 + dept_index * 2 + lec_idx}",
                        ),
                    )

                # 2 students per department (46 students + default student@)
                for stu_idx in range(1, 3):
                    fn = STUDENT_FIRST_NAMES[(dept_index + stu_idx * 5) % len(STUDENT_FIRST_NAMES)]
                    ln = STUDENT_LAST_NAMES[(dept_index * 3 + stu_idx) % len(STUDENT_LAST_NAMES)]
                    year = 2023 if stu_idx == 1 else 2024
                    await create_if_missing(
                        email=f"student.{slug}.{stu_idx}@attendflow.test",
                        first_name=fn,
                        last_name=ln,
                        roles=("student",),
                        student_profile=StudentProfileData(
                            matric_number=f"{code}/{year}/{stu_idx:04d}",
                            faculty=faculty.name,
                            faculty_id=faculty.id,
                            department=dept.name,
                            department_id=dept.id,
                            programme=dept.name,
                            entry_academic_session=f"{year}/{year + 1}",
                            programme_duration_years=4,
                        ),
                    )

                dept_index += 1

        try:
            await db.commit()
        except IntegrityError as error:
            await db.rollback()
            raise SystemExit(
                f"Unable to seed accounts due to a conflicting record: {error}"
            ) from error

    print(
        f"Faculties ready: {len(facs)} ({created_facs} created) | "
        f"Departments ready: {len(depts)} ({created_depts} created)"
    )
    print(f"Users created: {created_count} | Users skipped (already existed): {skipped_count}")
    print("Key accounts:")
    print("  • school-admin@attendflow.test  (school_admin)")
    print("  • it-admin@attendflow.test      (it_admin)")
    print("  • admin@attendflow.test         (department_admin — Computer Science)")
    print("  • lecturer-admin@attendflow.test (lecturer + department_admin — role switcher demo)")
    print("  • admin.<dept-slug>@attendflow.test for all 23 departments")


async def main() -> None:
    try:
        await seed_users()
    finally:
        await async_engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())

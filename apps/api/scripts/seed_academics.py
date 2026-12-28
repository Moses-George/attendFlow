import asyncio
import re
import sys
from datetime import date
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import AsyncSession

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from core.config import settings
from core.database import AsyncSessionLocal, async_engine
from models.academic import AcademicPeriod, AcademicYear, Department, Faculty

ACADEMIC_CATALOG: list[dict] = [
    {
        "name": "Applied Science",
        "code": "APS",
        "description": "Biological and life sciences programmes.",
        "departments": [
            {"name": "Bioscience", "code": "BIO"},
            {"name": "Biotechnology", "code": "BTC"},
            {"name": "Biomedicine", "code": "BMD"},
        ],
    },
    {
        "name": "Commerce",
        "code": "COM",
        "description": "Business, finance, management, and tourism programmes.",
        "departments": [
            {"name": "Business Administration", "code": "BAD"},
            {"name": "Business Management", "code": "BMG"},
            {"name": "Accounting", "code": "ACC"},
            {"name": "Marketing", "code": "MKT"},
            {"name": "Human Resource Management", "code": "HRM"},
            {"name": "Tourism", "code": "TRM"},
        ],
    },
    {
        "name": "Humanities",
        "code": "HUM",
        "description": "Psychology, design, communication, and foundation studies.",
        "departments": [
            {"name": "Psychology", "code": "PSY"},
            {"name": "Graphic Design", "code": "GRD"},
            {"name": "Communication", "code": "CMM"},
            {"name": "Foundation Programme", "code": "FND"},
        ],
    },
    {
        "name": "Information Technology",
        "code": "INF",
        "description": "Computing, software engineering, data, networking, and robotics.",
        "departments": [
            {"name": "Computer Science", "code": "CSC"},
            {"name": "Software Engineering", "code": "SWE"},
            {"name": "Data Science", "code": "DSC"},
            {"name": "Cybersecurity", "code": "CYB"},
            {"name": "Networking", "code": "NET"},
            {"name": "Robotics", "code": "ROB"},
        ],
    },
    {
        "name": "Law",
        "code": "LAW",
        "description": "Legal studies, commercial law, politics, and economics.",
        "departments": [
            {"name": "Legal Studies", "code": "LGS"},
            {"name": "Commercial Law", "code": "CML"},
            {"name": "Law and Politics", "code": "LWP"},
            {"name": "Law and Economics", "code": "LWE"},
        ],
    },
]


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")
    return slug


async def ensure_faculties_and_departments(
    db: AsyncSession,
) -> tuple[dict[str, Faculty], dict[str, Department], int, int]:
    faculties_by_name: dict[str, Faculty] = {}
    departments_by_name: dict[str, Department] = {}
    created_faculties = 0
    created_departments = 0

    for fac_data in ACADEMIC_CATALOG:
        fac_name = fac_data["name"]
        fac_slug = slugify(fac_name)
        faculty = await db.scalar(
            select(Faculty).where(func.lower(Faculty.name) == fac_name.lower())
        )
        if faculty is None:
            faculty = Faculty(
                name=fac_name,
                slug=fac_slug,
                code=fac_data["code"],
                description=fac_data.get("description"),
                is_active=True,
            )
            db.add(faculty)
            await db.flush()
            created_faculties += 1
        faculties_by_name[fac_name] = faculty

        for dept_data in fac_data["departments"]:
            dept_name = dept_data["name"]
            dept_slug = slugify(dept_name)
            dept = await db.scalar(
                select(Department).where(
                    func.lower(Department.name) == dept_name.lower()
                )
            )
            if dept is None:
                dept = Department(
                    faculty_id=faculty.id,
                    name=dept_name,
                    slug=dept_slug,
                    code=dept_data["code"],
                    is_active=True,
                )
                db.add(dept)
                await db.flush()
                created_departments += 1
            departments_by_name[dept_name] = dept

    return (
        faculties_by_name,
        departments_by_name,
        created_faculties,
        created_departments,
    )


async def ensure_default_academic_calendar(db: AsyncSession) -> tuple[int, int]:
    created_years = 0
    created_periods = 0

    year_specs = [
        ("2026/2027", date(2026, 10, 12), date(2027, 7, 23), True),
    ]
    years_by_label: dict[str, AcademicYear] = {}
    has_current = (
        await db.scalar(
            select(AcademicYear.id).where(AcademicYear.is_current.is_(True)).limit(1)
        )
    ) is not None

    for label, start, end, is_current in year_specs:
        year = await db.scalar(select(AcademicYear).where(AcademicYear.label == label))
        if year is None:
            year = AcademicYear(
                label=label,
                start_date=start,
                end_date=end,
                is_current=is_current and not has_current,
            )
            db.add(year)
            await db.flush()
            created_years += 1
        years_by_label[label] = year

    has_active_period = (
        await db.scalar(
            select(AcademicPeriod.id).where(AcademicPeriod.is_active.is_(True)).limit(1)
        )
    ) is not None

    current_year = years_by_label["2026/2027"]
    period = await db.scalar(
        select(AcademicPeriod).where(
            AcademicPeriod.academic_year_id == current_year.id,
            AcademicPeriod.semester == "Semester 1",
        )
    )
    if period is None:
        db.add(
            AcademicPeriod(
                academic_year_id=current_year.id,
                semester="Semester 1",
                start_date=date(2026, 10, 12),
                end_date=date(2027, 1, 29),
                registration_open=True,
                is_active=not has_active_period,
            )
        )
        created_periods += 1

    return created_years, created_periods


def confirm_target() -> None:
    url = make_url(settings.DATABASE_URL)
    print("This seeds faculties, departments, academic years, and the active period.")
    print(
        f"Configured database: host={url.host or 'local socket'}, database={url.database or '(unknown)'}"
    )
    if input('Type "SEED" to continue: ').strip() != "SEED":
        raise SystemExit("Academic seeding cancelled.")


async def seed_academics() -> None:
    confirm_target()
    try:
        async with AsyncSessionLocal() as db:
            facs, depts, created_facs, created_depts = (
                await ensure_faculties_and_departments(db)
            )
            created_years, created_periods = await ensure_default_academic_calendar(db)
            await db.commit()

        print(
            f"Faculties: {len(facs)} total ({created_facs} created) | "
            f"Departments: {len(depts)} total ({created_depts} created)"
        )
        print(
            f"Academic years created: {created_years} | Academic periods created: {created_periods}"
        )
    finally:
        await async_engine.dispose()


def main() -> None:
    asyncio.run(seed_academics())


if __name__ == "__main__":
    main()

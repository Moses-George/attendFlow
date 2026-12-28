import argparse
import asyncio
import sys
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from core.config import settings
from core.database import AsyncSessionLocal, async_engine
from models.academic import (
    AcademicPeriod,
    AcademicYear,
    CourseOffering,
    Department,
    LecturerAssignment,
)
from models.profiles import LecturerProfile
from models.user import User
from seed_academics import (
    ensure_default_academic_calendar,
    ensure_faculties_and_departments,
)

# Course catalog: heavy focus on Computer Science, plus representative courses
# across other departments for realistic multi-department scoping.
# Format: (department_name, code, title, level, credit_units, assign_mode)
# assign_mode: "round_robin" | "unassigned" | "co_teach"
COURSE_CATALOG: list[tuple[str, str, str, str, int, str]] = [
    # Computer Science (12 offerings across 100-400 levels)
    ("Computer Science", "CSC 101", "Introduction to Computing", "100", 3, "round_robin"),
    ("Computer Science", "CSC 102", "Problem Solving & Programming", "100", 3, "round_robin"),
    ("Computer Science", "CSC 201", "Data Structures & Algorithms", "200", 3, "round_robin"),
    ("Computer Science", "CSC 202", "Computer Architecture", "200", 3, "round_robin"),
    ("Computer Science", "CSC 301", "Operating Systems", "300", 3, "round_robin"),
    ("Computer Science", "CSC 302", "Database Management Systems", "300", 3, "co_teach"),
    ("Computer Science", "CSC 305", "Formal Languages & Automata", "300", 3, "round_robin"),
    ("Computer Science", "CSC 401", "Artificial Intelligence", "400", 3, "co_teach"),
    ("Computer Science", "CSC 403", "Computer Networks", "400", 3, "round_robin"),
    ("Computer Science", "CSC 405", "Machine Learning", "400", 3, "round_robin"),
    ("Computer Science", "CSC 407", "Compiler Construction", "400", 3, "unassigned"),
    ("Computer Science", "CSC 409", "Distributed Systems", "400", 3, "unassigned"),
    # Software Engineering
    ("Software Engineering", "SWE 201", "Software Requirements Engineering", "200", 3, "round_robin"),
    ("Software Engineering", "SWE 301", "Software Architecture & Design", "300", 3, "round_robin"),
    ("Software Engineering", "SWE 401", "Software Quality & Testing", "400", 3, "round_robin"),
    # Data Science
    ("Data Science", "DSC 201", "Foundations of Data Science", "200", 3, "round_robin"),
    ("Data Science", "DSC 301", "Statistical Modelling", "300", 3, "round_robin"),
    ("Data Science", "DSC 401", "Applied Deep Learning", "400", 3, "round_robin"),
    # Cybersecurity
    ("Cybersecurity", "CYB 201", "Fundamentals of Cybersecurity", "200", 3, "round_robin"),
    ("Cybersecurity", "CYB 301", "Network Defense & Cryptography", "300", 3, "round_robin"),
    ("Cybersecurity", "CYB 401", "Digital Forensics", "400", 3, "round_robin"),
    # Networking
    ("Networking", "NET 301", "Routing & Switching", "300", 3, "round_robin"),
    ("Networking", "NET 401", "Cloud Infrastructure", "400", 3, "round_robin"),
    # Applied Science
    ("Bioscience", "BIO 201", "Cell Biology & Genetics", "200", 3, "round_robin"),
    ("Biotechnology", "BTC 301", "Molecular Biotechnology", "300", 3, "round_robin"),
    ("Biomedicine", "BMD 301", "Medical Physiology", "300", 3, "round_robin"),
    # Commerce
    ("Business Administration", "BAD 201", "Principles of Management", "200", 3, "round_robin"),
    ("Accounting", "ACC 201", "Financial Accounting I", "200", 3, "round_robin"),
    ("Marketing", "MKT 301", "Digital Marketing Strategy", "300", 3, "round_robin"),
    # Humanities
    ("Psychology", "PSY 201", "Cognitive Psychology", "200", 3, "round_robin"),
    ("Communication", "CMM 201", "Media & Society", "200", 3, "round_robin"),
    # Law
    ("Legal Studies", "LGS 201", "Constitutional Law", "200", 3, "round_robin"),
    ("Commercial Law", "CML 301", "Law of Contract", "300", 3, "round_robin"),
]

SEMESTER_2_COURSE_CATALOG: list[tuple[str, str, str, str, int, str]] = [
    # Computer Science: broad coverage with the largest share of the new catalog.
    ("Computer Science", "CSC 103", "Digital Logic and Computer Organization", "100", 3, "round_robin"),
    ("Computer Science", "CSC 104", "Programming Fundamentals II", "100", 3, "round_robin"),
    ("Computer Science", "CSC 203", "Object-Oriented Programming", "200", 3, "round_robin"),
    ("Computer Science", "CSC 204", "Algorithms and Complexity", "200", 3, "co_teach"),
    ("Computer Science", "CSC 205", "Systems Analysis and Design", "200", 3, "round_robin"),
    ("Computer Science", "CSC 303", "Human-Computer Interaction", "300", 3, "round_robin"),
    ("Computer Science", "CSC 304", "Software Engineering", "300", 3, "co_teach"),
    ("Computer Science", "CSC 306", "Data Mining", "300", 3, "round_robin"),
    ("Computer Science", "CSC 308", "Web Application Development", "300", 3, "round_robin"),
    ("Computer Science", "CSC 402", "Mobile Application Development", "400", 3, "co_teach"),
    ("Computer Science", "CSC 404", "Information Security", "400", 3, "round_robin"),
    ("Computer Science", "CSC 406", "Parallel Computing", "400", 3, "round_robin"),
    ("Computer Science", "CSC 408", "Cloud Computing", "400", 3, "round_robin"),
    # Related computing departments.
    ("Software Engineering", "SWE 202", "Object-Oriented Software Design", "200", 3, "round_robin"),
    ("Software Engineering", "SWE 302", "Mobile Software Engineering", "300", 3, "co_teach"),
    ("Software Engineering", "SWE 402", "DevOps and Continuous Delivery", "400", 3, "round_robin"),
    ("Data Science", "DSC 202", "Probability and Statistical Inference", "200", 3, "round_robin"),
    ("Data Science", "DSC 302", "Data Visualization", "300", 3, "round_robin"),
    ("Data Science", "DSC 402", "Big Data Analytics", "400", 3, "co_teach"),
    ("Cybersecurity", "CYB 202", "Secure Software Development", "200", 3, "round_robin"),
    ("Cybersecurity", "CYB 302", "Incident Response and Handling", "300", 3, "round_robin"),
    ("Cybersecurity", "CYB 402", "Security Architecture and Governance", "400", 3, "co_teach"),
    ("Networking", "NET 302", "Wireless and Mobile Networks", "300", 3, "round_robin"),
    ("Networking", "NET 402", "Network Services and Management", "400", 3, "round_robin"),
    # Representative offerings across other faculties.
    ("Bioscience", "BIO 202", "Ecology and Environmental Biology", "200", 3, "round_robin"),
    ("Biotechnology", "BTC 302", "Bioinformatics", "300", 3, "round_robin"),
    ("Biomedicine", "BMD 302", "Clinical Biochemistry", "300", 3, "round_robin"),
    ("Business Administration", "BAD 202", "Organizational Behaviour", "200", 3, "round_robin"),
    ("Accounting", "ACC 202", "Financial Accounting II", "200", 3, "round_robin"),
    ("Marketing", "MKT 302", "Consumer Behaviour", "300", 3, "round_robin"),
    ("Psychology", "PSY 202", "Developmental Psychology", "200", 3, "round_robin"),
    ("Communication", "CMM 202", "Digital Media and Communication", "200", 3, "round_robin"),
    ("Legal Studies", "LGS 202", "Administrative Law", "200", 3, "round_robin"),
    ("Commercial Law", "CML 302", "Company and Partnership Law", "300", 3, "round_robin"),
]


def confirm_target(target_period: str) -> None:
    url = make_url(settings.DATABASE_URL)
    print(
        "This seeds course offerings and assigns them to department lecturers "
        f"for {target_period}."
    )
    print(f"Configured database: host={url.host or 'local socket'}, database={url.database or '(unknown)'}")
    if input('Type "SEED" to continue: ').strip() != "SEED":
        raise SystemExit("Course seeding cancelled.")


async def get_department_lecturers(
    db: AsyncSession, dept: Department
) -> list[User]:
    stmt = (
        select(User)
        .join(LecturerProfile, LecturerProfile.user_id == User.id)
        .where(
            User.is_active.is_(True),
            (LecturerProfile.department_id == dept.id)
            | (func.lower(LecturerProfile.department) == dept.name.lower()),
        )
        .order_by(User.email)
    )
    users = (await db.scalars(stmt)).all()
    return [u for u in users if "lecturer" in (u.roles or [])]


async def seed_courses(
    *, semester: str | None = None, skip_confirm: bool = False
) -> None:
    created_offerings = 0
    existing_offerings = 0
    created_assignments = 0
    skipped_unassigned = 0

    async with AsyncSessionLocal() as db:
        _, depts, _, _ = await ensure_faculties_and_departments(db)
        await ensure_default_academic_calendar(db)

        if semester is not None:
            year = await db.scalar(
                select(AcademicYear).where(AcademicYear.is_current.is_(True)).limit(1)
            )
            if year is None:
                raise SystemExit("No current academic year found. Run seed_academics.py first.")
            period = await db.scalar(
                select(AcademicPeriod)
                .options(selectinload(AcademicPeriod.academic_year))
                .where(
                    AcademicPeriod.academic_year_id == year.id,
                    AcademicPeriod.semester == f"Semester {semester}",
                )
            )
        else:
            period = await db.scalar(
                select(AcademicPeriod)
                .options(selectinload(AcademicPeriod.academic_year))
                .where(AcademicPeriod.is_active.is_(True))
                .order_by(
                    AcademicPeriod.updated_at.desc().nulls_last(),
                    AcademicPeriod.created_at.desc(),
                )
                .limit(1)
            )
        if period is None:
            if semester is not None:
                raise SystemExit(
                    f"Semester {semester} is not configured in the current academic year. "
                    "Configure its dates in Academic Setup first."
                )
            raise SystemExit(
                "No active academic period found. Run seed_academics.py first."
            )
        if period.semester not in ("Semester 1", "Semester 2"):
            raise SystemExit(f"Unsupported academic semester: {period.semester}")
        if not skip_confirm:
            confirm_target(
                f"{period.academic_year.label} · {period.semester}"
            )

        catalog = (
            SEMESTER_2_COURSE_CATALOG
            if period.semester == "Semester 2"
            else COURSE_CATALOG
        )

        # Cache department lecturers and round-robin indices
        dept_lecturers: dict[str, list[User]] = {}
        dept_cursor: dict[str, int] = {}

        for dept_name, code, title, level, units, assign_mode in catalog:
            dept = depts.get(dept_name)
            if dept is None:
                print(f"Skipping {code}: department '{dept_name}' not found.")
                continue

            offering = await db.scalar(
                select(CourseOffering).where(
                    CourseOffering.code == code,
                    CourseOffering.academic_period_id == period.id,
                )
            )
            if offering is None:
                offering = CourseOffering(
                    department_id=dept.id,
                    academic_period_id=period.id,
                    code=code,
                    title=title,
                    level=level,
                    credit_units=units,
                    status="active",
                )
                db.add(offering)
                await db.flush()
                created_offerings += 1
            else:
                existing_offerings += 1

            if assign_mode == "unassigned":
                skipped_unassigned += 1
                continue

            if dept_name not in dept_lecturers:
                dept_lecturers[dept_name] = await get_department_lecturers(db, dept)
                dept_cursor[dept_name] = 0

            lecturers = dept_lecturers[dept_name]
            if not lecturers:
                print(f"Warning: no lecturers found for {dept_name} ({code} left unassigned).")
                continue

            # Pick lead lecturer in round-robin order
            cursor = dept_cursor[dept_name]
            lead = lecturers[cursor % len(lecturers)]
            dept_cursor[dept_name] = cursor + 1

            to_assign: list[tuple[User, str]] = [(lead, "Lead lecturer")]
            if assign_mode == "co_teach" and len(lecturers) > 1:
                co = lecturers[(cursor + 1) % len(lecturers)]
                if co.id != lead.id:
                    to_assign.append((co, "Co-lecturer"))

            for lecturer, role in to_assign:
                already_assigned = await db.scalar(
                    select(LecturerAssignment.id).where(
                        LecturerAssignment.course_offering_id == offering.id,
                        LecturerAssignment.lecturer_id == lecturer.id,
                        LecturerAssignment.is_active.is_(True),
                    )
                )
                if already_assigned is None:
                    db.add(
                        LecturerAssignment(
                            course_offering_id=offering.id,
                            lecturer_id=lecturer.id,
                            role=role,
                            reason=f"Seeded {dept.code} teaching allocation",
                            is_active=True,
                        )
                    )
                    created_assignments += 1

        await db.commit()
    await async_engine.dispose()

    print(
        f"Course offerings: {created_offerings} created, {existing_offerings} already existed "
        f"({skipped_unassigned} intentionally unassigned)."
    )
    print(f"Lecturer assignments created: {created_assignments}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed course offerings for a semester.")
    parser.add_argument("--semester", choices=("1", "2"))
    parser.add_argument("--yes", action="store_true", help="Skip the confirmation prompt.")
    args = parser.parse_args()
    try:
        asyncio.run(seed_courses(semester=args.semester, skip_confirm=args.yes))
    except KeyboardInterrupt:
        raise SystemExit("\nCancelled.")


if __name__ == "__main__":
    main()

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from core.auth import get_current_user
from core.database import get_async_db
from models.academic import (
    AcademicPeriod,
    CourseOffering,
    Department,
    LecturerAssignment,
)
from models.registrations import StudentCourseRegistration
from models.user import User
from schemas.lecturer import (
    LecturerDashboardCourseResponse,
    LecturerDashboardResponse,
)

router = APIRouter(prefix="/api/lecturers", tags=["Lecturer workspace"])


def _require_lecturer(request: Request, user: User) -> None:
    if (
        "lecturer" not in (user.roles or [])
        or getattr(request.state, "active_role", None) != "lecturer"
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Select the lecturer workspace to continue.",
        )


def _empty_dashboard() -> LecturerDashboardResponse:
    return LecturerDashboardResponse(
        academic_year_label=None,
        semester=None,
        period_start_date=None,
        period_end_date=None,
        courses_count=0,
        registered_students_count=0,
        course_registrations_count=0,
        courses=[],
    )


@router.get("/dashboard", response_model=LecturerDashboardResponse)
async def get_lecturer_dashboard(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_lecturer(request, current_user)
    period = await db.scalar(
        select(AcademicPeriod)
        .options(selectinload(AcademicPeriod.academic_year))
        .where(AcademicPeriod.is_active.is_(True))
        .order_by(
            AcademicPeriod.updated_at.desc().nullslast(),
            AcademicPeriod.created_at.desc(),
        )
        .limit(1)
    )
    if period is None:
        return _empty_dashboard()

    course_rows = (
        await db.execute(
            select(CourseOffering, Department.name, LecturerAssignment.role)
            .join(
                LecturerAssignment,
                LecturerAssignment.course_offering_id == CourseOffering.id,
            )
            .join(Department, Department.id == CourseOffering.department_id)
            .where(
                CourseOffering.academic_period_id == period.id,
                CourseOffering.status == "active",
                LecturerAssignment.lecturer_id == current_user.id,
                LecturerAssignment.is_active.is_(True),
            )
            .order_by(CourseOffering.code)
        )
    ).all()

    offerings_by_id = {}
    for offering, department_name, role in course_rows:
        offerings_by_id.setdefault(
            offering.id, (offering, department_name, role)
        )
    offerings = list(offerings_by_id.values())
    if not offerings:
        return LecturerDashboardResponse(
            academic_year_label=period.academic_year.label,
            semester=period.semester,
            period_start_date=period.start_date,
            period_end_date=period.end_date,
            courses_count=0,
            registered_students_count=0,
            course_registrations_count=0,
            courses=[],
        )

    offering_ids = [offering.id for offering, _, _ in offerings]
    registration_counts = (
        await db.execute(
            select(
                StudentCourseRegistration.course_offering_id,
                func.count(StudentCourseRegistration.id),
                func.count(func.distinct(StudentCourseRegistration.student_id)),
            )
            .where(StudentCourseRegistration.course_offering_id.in_(offering_ids))
            .group_by(StudentCourseRegistration.course_offering_id)
        )
    ).all()
    counts_by_offering = {
        offering_id: (registration_count, student_count)
        for offering_id, registration_count, student_count in registration_counts
    }
    registered_students_count = await db.scalar(
        select(func.count(func.distinct(StudentCourseRegistration.student_id))).where(
            StudentCourseRegistration.course_offering_id.in_(offering_ids)
        )
    ) or 0

    courses = [
        LecturerDashboardCourseResponse(
            id=offering.id,
            code=offering.code,
            title=offering.title,
            department_name=department_name,
            level=offering.level,
            credit_units=offering.credit_units,
            role=role,
            registered_students=counts_by_offering.get(offering.id, (0, 0))[1],
            course_registrations=counts_by_offering.get(offering.id, (0, 0))[0],
        )
        for offering, department_name, role in offerings
    ]

    return LecturerDashboardResponse(
        academic_year_label=period.academic_year.label,
        semester=period.semester,
        period_start_date=period.start_date,
        period_end_date=period.end_date,
        courses_count=len(courses),
        registered_students_count=registered_students_count,
        course_registrations_count=sum(
            course.course_registrations for course in courses
        ),
        courses=courses,
    )

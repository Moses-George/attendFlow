import re
import uuid
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from core.auth import get_current_user
from core.database import get_async_db
from models.academic import AcademicPeriod, AcademicYear, CourseOffering, Department
from models.profiles import StudentProfile
from models.registrations import StudentCourseRegistration
from models.user import User
from routes.academic import _require_admin_role, _resolve_department_admin_dept_id
from schemas.registrations import (
    RegistrationCourseDetailResponse,
    RegistrationOverviewResponse,
    RegistrationOverviewStudentResponse,
    RegistrationStudentDetailResponse,
)
from schemas.user import ADMIN_ROLES

router = APIRouter(prefix="/api/admin/registrations", tags=["Student registrations"])


def _full_student_name(user: User) -> str:
    return " ".join(
        part
        for part in (user.first_name, user.middle_name, user.last_name)
        if part
    ) or user.email


def _academic_level_and_graduation(
    entry_session: str | None,
    duration: int | None,
    academic_year_label: str,
) -> tuple[str | None, str | None]:
    entry_match = re.fullmatch(r"(\d{4})/(\d{4})", entry_session or "")
    year_match = re.fullmatch(r"(\d{4})/(\d{4})", academic_year_label)
    if (
        entry_match is None
        or year_match is None
        or int(entry_match.group(2)) != int(entry_match.group(1)) + 1
        or int(year_match.group(2)) != int(year_match.group(1)) + 1
    ):
        return None, None

    entry_start = int(entry_match.group(1))
    selected_start = int(year_match.group(1))
    years_elapsed = selected_start - entry_start
    level = f"{(years_elapsed + 1) * 100} level" if years_elapsed >= 0 else None
    graduation_session = None
    if duration:
        graduation_start = entry_start + duration
        graduation_session = f"{graduation_start}/{graduation_start + 1}"
    return level, graduation_session


@router.get("/overview", response_model=RegistrationOverviewResponse)
async def get_registration_overview(
    request: Request,
    academic_year_id: uuid.UUID,
    semester: Literal["All", "Semester 1", "Semester 2"] = "All",
    search: str | None = Query(default=None, max_length=120),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user, ADMIN_ROLES)
    if active_role == "it_admin":
        raise HTTPException(status_code=403, detail="IT administrators cannot view registrations.")

    academic_year = await db.get(AcademicYear, academic_year_id)
    if academic_year is None:
        raise HTTPException(status_code=404, detail="Academic year not found.")
    periods = (
        await db.scalars(
            select(AcademicPeriod).where(
                AcademicPeriod.academic_year_id == academic_year.id
            )
        )
    ).all()
    department_id = (
        await _resolve_department_admin_dept_id(db, current_user)
        if active_role == "department_admin"
        else None
    )
    year_period_ids = [period.id for period in periods]
    selected_period_ids = [
        period.id
        for period in periods
        if semester == "All" or period.semester == semester
    ]
    if not selected_period_ids:
        return RegistrationOverviewResponse(
            academic_year_label=academic_year.label,
            semester_filter=semester,
            total_registrations=0,
            registered_students=0,
            courses_with_registrations=0,
            active_courses=0,
            matching_students=0,
            students=[],
            offset=offset,
            limit=limit,
        )

    registration_filters = [
        CourseOffering.academic_period_id.in_(selected_period_ids),
        CourseOffering.status == "active",
    ]
    if department_id is not None:
        registration_filters.append(CourseOffering.department_id == department_id)

    summary = (
        await db.execute(
            select(
                func.count(StudentCourseRegistration.id),
                func.count(func.distinct(StudentCourseRegistration.student_id)),
                func.count(func.distinct(CourseOffering.id)),
            )
            .select_from(StudentCourseRegistration)
            .join(
                CourseOffering,
                CourseOffering.id == StudentCourseRegistration.course_offering_id,
            )
            .where(*registration_filters)
        )
    ).one()
    active_course_query = select(func.count(CourseOffering.id)).where(
        CourseOffering.academic_period_id.in_(selected_period_ids),
        CourseOffering.status == "active",
    )
    if department_id is not None:
        active_course_query = active_course_query.where(
            CourseOffering.department_id == department_id
        )
    active_courses = await db.scalar(active_course_query) or 0

    student_search_filters = []
    search_term = search.strip() if search else ""
    if search_term:
        pattern = f"%{search_term}%"
        student_search_filters.append(
            or_(
                StudentProfile.matric_number.ilike(pattern),
                User.first_name.ilike(pattern),
                User.middle_name.ilike(pattern),
                User.last_name.ilike(pattern),
                StudentProfile.department.ilike(pattern),
            )
        )
    matching_students = await db.scalar(
        select(func.count(func.distinct(StudentCourseRegistration.student_id)))
        .select_from(StudentCourseRegistration)
        .join(User, User.id == StudentCourseRegistration.student_id)
        .join(StudentProfile, StudentProfile.user_id == User.id)
        .join(
            CourseOffering,
            CourseOffering.id == StudentCourseRegistration.course_offering_id,
        )
        .where(*registration_filters, *student_search_filters)
    ) or 0

    student_rows = (
        await db.execute(
            select(
                User.id.label("student_id"),
                StudentProfile.matric_number,
                User.first_name,
                User.middle_name,
                User.last_name,
                StudentProfile.department,
            )
            .select_from(StudentCourseRegistration)
            .join(User, User.id == StudentCourseRegistration.student_id)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .join(
                CourseOffering,
                CourseOffering.id == StudentCourseRegistration.course_offering_id,
            )
            .where(*registration_filters, *student_search_filters)
            .group_by(
                User.id,
                StudentProfile.matric_number,
                User.first_name,
                User.middle_name,
                User.last_name,
                StudentProfile.department,
            )
            .order_by(StudentProfile.matric_number.asc().nullslast(), User.id)
            .offset(offset)
            .limit(limit)
        )
    ).all()

    student_ids = [row.student_id for row in student_rows]
    semester_counts = {
        student_id: {"Semester 1": 0, "Semester 2": 0}
        for student_id in student_ids
    }
    credits_by_student = dict.fromkeys(student_ids, 0)
    if student_ids and year_period_ids:
        course_rows = (
            await db.execute(
                select(
                    StudentCourseRegistration.student_id,
                    AcademicPeriod.semester,
                    CourseOffering.credit_units,
                )
                .join(
                    CourseOffering,
                    CourseOffering.id == StudentCourseRegistration.course_offering_id,
                )
                .join(
                    AcademicPeriod,
                    AcademicPeriod.id == CourseOffering.academic_period_id,
                )
                .where(
                    StudentCourseRegistration.student_id.in_(student_ids),
                    CourseOffering.academic_period_id.in_(year_period_ids),
                    CourseOffering.status == "active",
                    *(
                        [CourseOffering.department_id == department_id]
                        if department_id is not None
                        else []
                    ),
                )
            )
        ).all()
        for student_id, period_semester, credit_units in course_rows:
            if period_semester in semester_counts[student_id]:
                semester_counts[student_id][period_semester] += 1
                credits_by_student[student_id] += credit_units

    return RegistrationOverviewResponse(
        academic_year_label=academic_year.label,
        semester_filter=semester,
        total_registrations=summary[0] or 0,
        registered_students=summary[1] or 0,
        courses_with_registrations=summary[2] or 0,
        active_courses=active_courses,
        matching_students=matching_students,
        students=[
            RegistrationOverviewStudentResponse(
                id=row.student_id,
                matric_number=row.matric_number,
                student_name=" ".join(
                    part
                    for part in (row.first_name, row.middle_name, row.last_name)
                    if part
                )
                or "Unnamed student",
                department=row.department,
                semester_1_registrations=semester_counts[row.student_id]["Semester 1"],
                semester_2_registrations=semester_counts[row.student_id]["Semester 2"],
                total_credits=credits_by_student[row.student_id],
            )
            for row in student_rows
        ],
        offset=offset,
        limit=limit,
    )


@router.get(
    "/students/{student_id}",
    response_model=RegistrationStudentDetailResponse,
)
async def get_student_registration_details(
    student_id: uuid.UUID,
    request: Request,
    academic_year_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user, ADMIN_ROLES)
    if active_role == "it_admin":
        raise HTTPException(status_code=403, detail="IT administrators cannot view registrations.")
    academic_year = await db.get(AcademicYear, academic_year_id)
    if academic_year is None:
        raise HTTPException(status_code=404, detail="Academic year not found.")
    department_id = (
        await _resolve_department_admin_dept_id(db, current_user)
        if active_role == "department_admin"
        else None
    )
    student = await db.scalar(
        select(User)
        .join(StudentProfile, StudentProfile.user_id == User.id)
        .options(selectinload(User.student_profile))
        .where(User.id == student_id)
    )
    if student is None or student.student_profile is None:
        raise HTTPException(status_code=404, detail="Registered student not found.")

    course_rows = (
        await db.execute(
            select(
                AcademicPeriod.semester,
                CourseOffering.code,
                CourseOffering.title,
                Department.name,
                CourseOffering.level,
                CourseOffering.credit_units,
                StudentCourseRegistration.created_at,
            )
            .select_from(StudentCourseRegistration)
            .join(
                CourseOffering,
                CourseOffering.id == StudentCourseRegistration.course_offering_id,
            )
            .join(
                AcademicPeriod,
                AcademicPeriod.id == CourseOffering.academic_period_id,
            )
            .join(Department, Department.id == CourseOffering.department_id)
            .where(
                StudentCourseRegistration.student_id == student_id,
                AcademicPeriod.academic_year_id == academic_year.id,
                CourseOffering.status == "active",
                *(
                    [CourseOffering.department_id == department_id]
                    if department_id is not None
                    else []
                ),
            )
            .order_by(AcademicPeriod.semester, CourseOffering.code)
        )
    ).all()
    if not course_rows:
        raise HTTPException(
            status_code=404,
            detail="No registrations found for this student in the selected academic year.",
        )

    semester_courses: dict[str, list[RegistrationCourseDetailResponse]] = {
        "Semester 1": [],
        "Semester 2": [],
    }
    for (
        semester_name,
        code,
        title,
        department_name,
        level,
        credit_units,
        registered_at,
    ) in course_rows:
        if semester_name in semester_courses:
            semester_courses[semester_name].append(
                RegistrationCourseDetailResponse(
                    code=code,
                    title=title,
                    department_name=department_name,
                    level=level,
                    credit_units=credit_units,
                    registered_at=registered_at,
                )
            )
    semester_1_credits = sum(
        course.credit_units for course in semester_courses["Semester 1"]
    )
    semester_2_credits = sum(
        course.credit_units for course in semester_courses["Semester 2"]
    )
    profile = student.student_profile
    level_in_selected_year, expected_graduation_session = (
        _academic_level_and_graduation(
            profile.entry_academic_session,
            profile.programme_duration_years,
            academic_year.label,
        )
    )

    return RegistrationStudentDetailResponse(
        id=student.id,
        matric_number=profile.matric_number,
        student_name=_full_student_name(student),
        department=profile.department,
        faculty=profile.faculty,
        programme=profile.programme,
        entry_academic_session=profile.entry_academic_session,
        programme_duration_years=profile.programme_duration_years,
        level_in_selected_year=level_in_selected_year,
        expected_graduation_session=expected_graduation_session,
        academic_year_label=academic_year.label,
        semester_1_courses=semester_courses["Semester 1"],
        semester_2_courses=semester_courses["Semester 2"],
        semester_1_credits=semester_1_credits,
        semester_2_credits=semester_2_credits,
        total_credits=semester_1_credits + semester_2_credits,
    )

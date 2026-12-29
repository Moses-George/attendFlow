import re
import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from core.auth import get_current_user
from core.database import get_async_db
from models.academic import (
    AcademicPeriod,
    AcademicYear,
    CourseOffering,
    Department,
    Faculty,
    LecturerAssignment,
)
from models.user import User
from models.registrations import StudentCourseRegistration
from routes.reference import serialize_faculty, serialize_period
from schemas.academic import (
    AcademicOverviewResponse,
    AcademicPeriodResponse,
    AcademicPeriodUpsert,
    AcademicYearCreate,
    AcademicYearResponse,
    CourseOfferingAssignmentBrief,
    CourseOfferingCreate,
    CourseOfferingLecturerAssignment,
    CourseOfferingResponse,
    CourseOfferingUpdate,
    LecturerAssignmentCreate,
    LecturerAssignmentCarryForwardRequest,
    LecturerAssignmentCarryForwardResponse,
    LecturerAssignmentCarryForwardSkipped,
    LecturerAssignmentResponse,
    LecturerAssignmentUpdate,
)
from schemas.user import ADMIN_ROLES, AdminRole

router = APIRouter(prefix="/api/academic", tags=["Academic Setup"])


def _full_name(user: User | None, include_title: bool = False) -> str:
    if user is None:
        return ""
    title = (
        user.lecturer_profile.academic_title
        if include_title and user.lecturer_profile
        else None
    )
    parts = [title, user.first_name, user.middle_name, user.last_name]
    name = " ".join(part.strip() for part in parts if part and part.strip())
    return name or user.email


def _require_admin_role(
    request: Request,
    user: User,
    allowed_roles: tuple[AdminRole, ...] = ("school_admin", "department_admin"),
) -> AdminRole:
    active_role = getattr(request.state, "active_role", None)
    if active_role not in allowed_roles or active_role not in user.roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission for this academic management action.",
        )
    return active_role


async def _resolve_department_admin_dept_id(
    db: AsyncSession, user: User
) -> uuid.UUID:
    profile = user.admin_profile
    if profile is not None and profile.department_id is not None:
        return profile.department_id
    if profile is not None and profile.department:
        dept_id = await db.scalar(
            select(Department.id).where(
                func.lower(Department.name) == profile.department.strip().lower()
            )
        )
        if dept_id is not None:
            return dept_id
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Your department administrator account is not linked to a department.",
    )


async def _get_previous_period(
    db: AsyncSession, academic_year: AcademicYear, semester: str
) -> AcademicPeriod | None:
    match = re.fullmatch(r"(\d{4})/(\d{4})", academic_year.label)
    if match is None:
        return None
    previous_label = f"{int(match.group(1)) - 1}/{int(match.group(2)) - 1}"
    previous_year = await db.scalar(
        select(AcademicYear).where(AcademicYear.label == previous_label)
    )
    if previous_year is None:
        return None
    return await db.scalar(
        select(AcademicPeriod)
        .options(selectinload(AcademicPeriod.academic_year))
        .where(
            AcademicPeriod.academic_year_id == previous_year.id,
            AcademicPeriod.semester == semester,
        )
    )


async def _copy_previous_period_offerings(
    db: AsyncSession, target_period: AcademicPeriod
) -> None:
    target_year = await db.get(AcademicYear, target_period.academic_year_id)
    if target_year is None:
        return

    previous_period = await _get_previous_period(
        db, target_year, target_period.semester
    )
    if previous_period is None:
        return

    previous_offerings = (
        await db.scalars(
            select(CourseOffering).where(
                CourseOffering.academic_period_id == previous_period.id,
                CourseOffering.status == "active",
            )
        )
    ).all()
    for offering in previous_offerings:
        db.add(
            CourseOffering(
                department_id=offering.department_id,
                academic_period_id=target_period.id,
                code=offering.code,
                title=offering.title,
                level=offering.level,
                credit_units=offering.credit_units,
                status="active",
            )
        )


def _serialize_offering(offering: CourseOffering) -> CourseOfferingResponse:
    active_assignments = [a for a in (offering.assignments or []) if a.is_active]
    period = offering.academic_period
    dept = offering.department
    return CourseOfferingResponse(
        id=offering.id,
        department_id=offering.department_id,
        department_name=dept.name if dept else "",
        department_code=dept.code if dept else "",
        faculty_id=dept.faculty_id if dept else uuid.UUID(int=0),
        faculty_name=dept.faculty.name if dept and dept.faculty else "",
        academic_period_id=offering.academic_period_id,
        academic_year_id=period.academic_year_id if period else uuid.UUID(int=0),
        academic_year_label=(
            period.academic_year.label if period and period.academic_year else ""
        ),
        semester=period.semester if period else "",
        code=offering.code,
        title=offering.title,
        level=offering.level,
        credit_units=offering.credit_units,
        status=offering.status,
        assignments=[
            CourseOfferingAssignmentBrief(
                id=a.id,
                lecturer_id=a.lecturer_id,
                lecturer_name=_full_name(a.lecturer, include_title=True),
                role=a.role,
            )
            for a in active_assignments
        ],
        created_at=offering.created_at,
    )


def _serialize_assignment(assignment: LecturerAssignment) -> LecturerAssignmentResponse:
    offering = assignment.course_offering
    dept = offering.department if offering else None
    period = offering.academic_period if offering else None
    return LecturerAssignmentResponse(
        id=assignment.id,
        course_offering_id=assignment.course_offering_id,
        course_code=offering.code if offering else "",
        course_title=offering.title if offering else "",
        department_id=offering.department_id if offering else uuid.UUID(int=0),
        department_name=dept.name if dept else "",
        academic_period_id=offering.academic_period_id if offering else uuid.UUID(int=0),
        academic_year_label=(
            period.academic_year.label if period and period.academic_year else ""
        ),
        semester=period.semester if period else "",
        lecturer_id=assignment.lecturer_id,
        lecturer_name=_full_name(assignment.lecturer, include_title=True),
        lecturer_email=assignment.lecturer.email if assignment.lecturer else "",
        role=assignment.role,
        reason=assignment.reason,
        is_active=assignment.is_active,
        assigned_by_name=_full_name(assignment.assigned_by) if assignment.assigned_by else None,
        revoked_by_name=_full_name(assignment.revoked_by) if assignment.revoked_by else None,
        revoked_at=assignment.revoked_at,
        updated_at=assignment.updated_at,
        created_at=assignment.created_at,
    )


@router.get("/overview", response_model=AcademicOverviewResponse)
async def get_academic_overview(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user, ADMIN_ROLES)

    faculties_stmt = (
        select(Faculty)
        .options(selectinload(Faculty.departments))
        .where(Faculty.is_active.is_(True))
        .order_by(Faculty.name)
    )
    faculties = (await db.scalars(faculties_stmt)).all()
    serialized_faculties = []
    if active_role == "department_admin":
        dept_id = await _resolve_department_admin_dept_id(db, current_user)
        for fac in faculties:
            matching_depts = [d for d in fac.departments if d.id == dept_id and d.is_active]
            if matching_depts:
                serialized_faculties.append(serialize_faculty(fac, departments=matching_depts))
    else:
        serialized_faculties = [serialize_faculty(f) for f in faculties]

    years = (
        await db.scalars(
            select(AcademicYear).order_by(
                AcademicYear.is_current.desc(),
                AcademicYear.label.desc(),
            )
        )
    ).all()

    current_period = await db.scalar(
        select(AcademicPeriod)
        .options(selectinload(AcademicPeriod.academic_year))
        .where(AcademicPeriod.is_active.is_(True))
        .order_by(
            AcademicPeriod.updated_at.desc().nulls_last(),
            AcademicPeriod.created_at.desc(),
        )
        .limit(1)
    )

    offerings_stmt = select(func.count(CourseOffering.id)).where(
        CourseOffering.status == "active"
    )
    if current_period is not None:
        offerings_stmt = offerings_stmt.where(
            CourseOffering.academic_period_id == current_period.id
        )
    if active_role == "department_admin":
        dept_id = await _resolve_department_admin_dept_id(db, current_user)
        offerings_stmt = offerings_stmt.where(CourseOffering.department_id == dept_id)
    active_offerings_count = int((await db.scalar(offerings_stmt)) or 0)

    return AcademicOverviewResponse(
        faculties_count=len(serialized_faculties),
        departments_count=sum(f.department_count for f in serialized_faculties),
        academic_years_count=len(years),
        active_offerings_count=active_offerings_count,
        faculties=serialized_faculties,
        academic_years=[AcademicYearResponse.model_validate(y) for y in years],
        current_period=serialize_period(current_period) if current_period else None,
    )


@router.post(
    "/years",
    response_model=AcademicYearResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_academic_year(
    payload: AcademicYearCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_admin_role(request, current_user, ("school_admin",))
    if payload.is_current:
        await db.execute(update(AcademicYear).values(is_current=False))
        await db.execute(update(AcademicPeriod).values(is_active=False))

    year = AcademicYear(
        label=payload.label.strip(),
        start_date=payload.start_date,
        end_date=payload.end_date,
        is_current=payload.is_current,
    )
    db.add(year)
    try:
        await db.commit()
    except IntegrityError as error:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An academic year with this label already exists.",
        ) from error
    await db.refresh(year)
    return AcademicYearResponse.model_validate(year)


@router.get("/periods", response_model=list[AcademicPeriodResponse])
async def list_academic_periods(
    academic_year_id: uuid.UUID | None = Query(default=None),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    stmt = (
        select(AcademicPeriod)
        .options(selectinload(AcademicPeriod.academic_year))
        .order_by(AcademicPeriod.is_active.desc(), AcademicPeriod.start_date.desc())
    )
    if academic_year_id is not None:
        stmt = stmt.where(AcademicPeriod.academic_year_id == academic_year_id)
    periods = (await db.scalars(stmt)).all()
    return [serialize_period(period) for period in periods]


async def _save_academic_period(
    payload: AcademicPeriodUpsert,
    db: AsyncSession,
    *,
    make_current: bool,
):
    year = await db.get(AcademicYear, payload.academic_year_id)
    if year is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Academic year not found.",
        )

    period = await db.scalar(
        select(AcademicPeriod)
        .options(selectinload(AcademicPeriod.academic_year))
        .where(
            AcademicPeriod.academic_year_id == payload.academic_year_id,
            AcademicPeriod.semester == payload.semester,
        )
    )
    if period is None:
        period = AcademicPeriod(
            academic_year_id=payload.academic_year_id,
            semester=payload.semester,
            start_date=payload.start_date,
            end_date=payload.end_date,
            registration_open=payload.registration_open,
            is_active=False,
        )
        db.add(period)
        await db.flush()
        await _copy_previous_period_offerings(db, period)
    else:
        period.start_date = payload.start_date
        period.end_date = payload.end_date
        period.registration_open = payload.registration_open

    if make_current:
        await db.execute(update(AcademicYear).values(is_current=False))
        await db.execute(update(AcademicPeriod).values(is_active=False))
        year.is_current = True
        period.is_active = True

    await db.commit()
    refreshed = await db.scalar(
        select(AcademicPeriod)
        .options(selectinload(AcademicPeriod.academic_year))
        .where(AcademicPeriod.id == period.id)
    )
    return serialize_period(refreshed)


@router.put("/periods", response_model=AcademicPeriodResponse)
async def save_academic_period(
    payload: AcademicPeriodUpsert,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_admin_role(request, current_user, ("school_admin",))
    return await _save_academic_period(payload, db, make_current=False)


@router.put("/periods/current", response_model=AcademicPeriodResponse)
async def save_current_academic_period(
    payload: AcademicPeriodUpsert,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_admin_role(request, current_user, ("school_admin",))
    return await _save_academic_period(payload, db, make_current=True)


@router.get("/offerings", response_model=list[CourseOfferingResponse])
async def list_course_offerings(
    request: Request,
    department_id: uuid.UUID | None = Query(default=None),
    academic_year_id: uuid.UUID | None = Query(default=None),
    academic_period_id: uuid.UUID | None = Query(default=None),
    semester: str | None = Query(default=None),
    level: str | None = Query(default=None),
    offering_status: str | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user)
    effective_dept_id = department_id
    if active_role == "department_admin":
        effective_dept_id = await _resolve_department_admin_dept_id(db, current_user)

    stmt = (
        select(CourseOffering)
        .join(AcademicPeriod, AcademicPeriod.id == CourseOffering.academic_period_id)
        .options(
            selectinload(CourseOffering.department).selectinload(Department.faculty),
            selectinload(CourseOffering.academic_period).selectinload(
                AcademicPeriod.academic_year
            ),
            selectinload(CourseOffering.assignments).selectinload(
                LecturerAssignment.lecturer
            ),
        )
        .order_by(CourseOffering.code)
    )

    if effective_dept_id is not None:
        stmt = stmt.where(CourseOffering.department_id == effective_dept_id)
    if academic_period_id is not None:
        stmt = stmt.where(CourseOffering.academic_period_id == academic_period_id)
    elif academic_year_id is not None:
        stmt = stmt.where(AcademicPeriod.academic_year_id == academic_year_id)
    if semester and semester != "All":
        stmt = stmt.where(AcademicPeriod.semester == semester)
    if level and level != "All":
        stmt = stmt.where(CourseOffering.level == level)
    if offering_status and offering_status not in ("All", "Needs lecturer"):
        stmt = stmt.where(CourseOffering.status == offering_status.lower())

    offerings = (await db.scalars(stmt)).all()
    term = search.strip().lower() if search else ""
    results: list[CourseOfferingResponse] = []
    for offering in offerings:
        if term and term not in f"{offering.code} {offering.title}".lower():
            continue
        if offering_status == "Needs lecturer":
            if any(a.is_active for a in offering.assignments):
                continue
        results.append(_serialize_offering(offering))
    return results


@router.post(
    "/offerings",
    response_model=CourseOfferingResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_course_offering(
    payload: CourseOfferingCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user)

    if active_role == "department_admin":
        own_dept_id = await _resolve_department_admin_dept_id(db, current_user)
        if payload.department_id is not None and payload.department_id != own_dept_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Department administrators can only create course offerings for their own department.",
            )
        target_dept_id = own_dept_id
    else:
        if payload.department_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Select a department for this course offering.",
            )
        target_dept_id = payload.department_id

    dept = await db.get(Department, target_dept_id)
    if dept is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found.",
        )

    if payload.academic_period_id is not None:
        period = await db.get(AcademicPeriod, payload.academic_period_id)
    else:
        period = await db.scalar(
            select(AcademicPeriod)
            .where(AcademicPeriod.is_active.is_(True))
            .order_by(AcademicPeriod.created_at.desc())
            .limit(1)
        )
    if period is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Configure an active academic period in Academic Setup first.",
        )

    offering = CourseOffering(
        department_id=target_dept_id,
        academic_period_id=period.id,
        code=payload.code.strip().upper(),
        title=payload.title.strip(),
        level=payload.level.strip(),
        credit_units=payload.credit_units,
        status="active",
    )
    db.add(offering)
    try:
        await db.flush()
    except IntegrityError as error:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A course offering with this code already exists for the selected semester.",
        ) from error

    lecturer_assignments = list(payload.lecturer_assignments)
    if payload.lecturer_id is not None:
        lecturer_assignments.append(
            CourseOfferingLecturerAssignment(
                lecturer_id=payload.lecturer_id,
                role=payload.assignment_role,
            )
        )
    if lecturer_assignments:
        lecturer_ids = [assignment.lecturer_id for assignment in lecturer_assignments]
        lecturers = (
            await db.scalars(select(User).where(User.id.in_(lecturer_ids)))
        ).all()
        lecturers_by_id = {lecturer.id: lecturer for lecturer in lecturers}
        if any(
            lecturer_id not in lecturers_by_id
            or "lecturer" not in (lecturers_by_id[lecturer_id].roles or [])
            for lecturer_id in lecturer_ids
        ):
            await db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more selected users do not have the lecturer role.",
            )
        for assignment in lecturer_assignments:
            db.add(
                LecturerAssignment(
                    course_offering_id=offering.id,
                    lecturer_id=assignment.lecturer_id,
                    role=assignment.role,
                    reason="Assigned on offering creation",
                    assigned_by_id=current_user.id,
                    is_active=True,
                )
            )

    await db.commit()
    loaded = await db.scalar(
        select(CourseOffering)
        .options(
            selectinload(CourseOffering.department).selectinload(Department.faculty),
            selectinload(CourseOffering.academic_period).selectinload(
                AcademicPeriod.academic_year
            ),
            selectinload(CourseOffering.assignments).selectinload(
                LecturerAssignment.lecturer
            ),
        )
        .where(CourseOffering.id == offering.id)
    )
    return _serialize_offering(loaded)


@router.patch("/offerings/{offering_id}", response_model=CourseOfferingResponse)
async def update_course_offering(
    offering_id: uuid.UUID,
    payload: CourseOfferingUpdate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user)
    offering = await db.scalar(
        select(CourseOffering)
        .options(
            selectinload(CourseOffering.department).selectinload(Department.faculty),
            selectinload(CourseOffering.academic_period).selectinload(
                AcademicPeriod.academic_year
            ),
            selectinload(CourseOffering.assignments).selectinload(
                LecturerAssignment.lecturer
            ),
        )
        .where(CourseOffering.id == offering_id)
    )
    if offering is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Course offering not found.",
        )
    if active_role == "department_admin":
        own_dept_id = await _resolve_department_admin_dept_id(db, current_user)
        if offering.department_id != own_dept_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Department administrators can only edit offerings in their own department.",
            )

    if payload.title is not None:
        offering.title = payload.title.strip()
    if payload.level is not None:
        offering.level = payload.level.strip()
    if payload.credit_units is not None:
        offering.credit_units = payload.credit_units
    if payload.status is not None:
        offering.status = payload.status

    await db.commit()
    await db.refresh(offering)
    return _serialize_offering(offering)


@router.delete("/offerings/{offering_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_course_offering(
    offering_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user)
    offering = await db.get(CourseOffering, offering_id)
    if offering is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Course offering not found.",
        )
    if active_role == "department_admin":
        own_dept_id = await _resolve_department_admin_dept_id(db, current_user)
        if offering.department_id != own_dept_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Department administrators can only remove offerings in their own department.",
            )
    student_registration = await db.scalar(
        select(StudentCourseRegistration.id)
        .where(StudentCourseRegistration.course_offering_id == offering_id)
        .limit(1)
    )
    if student_registration is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This offering has student registrations and cannot be deleted. Archive it instead.",
        )
    await db.delete(offering)
    await db.commit()


@router.get("/assignments", response_model=list[LecturerAssignmentResponse])
async def list_lecturer_assignments(
    request: Request,
    course_offering_id: uuid.UUID | None = Query(default=None),
    department_id: uuid.UUID | None = Query(default=None),
    academic_year_id: uuid.UUID | None = Query(default=None),
    academic_period_id: uuid.UUID | None = Query(default=None),
    role: str | None = Query(default=None),
    search: str | None = Query(default=None),
    include_history: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user)
    effective_dept_id = department_id
    if active_role == "department_admin":
        effective_dept_id = await _resolve_department_admin_dept_id(db, current_user)

    latest_activity = func.coalesce(
        LecturerAssignment.revoked_at,
        LecturerAssignment.updated_at,
        LecturerAssignment.created_at,
    )

    stmt = (
        select(LecturerAssignment)
        .join(CourseOffering, CourseOffering.id == LecturerAssignment.course_offering_id)
        .join(AcademicPeriod, AcademicPeriod.id == CourseOffering.academic_period_id)
        .options(
            selectinload(LecturerAssignment.course_offering)
            .selectinload(CourseOffering.department),
            selectinload(LecturerAssignment.course_offering)
            .selectinload(CourseOffering.academic_period)
            .selectinload(AcademicPeriod.academic_year),
            selectinload(LecturerAssignment.lecturer),
            selectinload(LecturerAssignment.assigned_by),
            selectinload(LecturerAssignment.revoked_by),
        )
        .order_by(latest_activity.desc(), LecturerAssignment.created_at.desc())
    )
    if not include_history:
        stmt = stmt.where(LecturerAssignment.is_active.is_(True))
    if course_offering_id is not None:
        stmt = stmt.where(LecturerAssignment.course_offering_id == course_offering_id)
    if effective_dept_id is not None:
        stmt = stmt.where(CourseOffering.department_id == effective_dept_id)
    if academic_year_id is not None:
        stmt = stmt.where(AcademicPeriod.academic_year_id == academic_year_id)
    if academic_period_id is not None:
        stmt = stmt.where(CourseOffering.academic_period_id == academic_period_id)
    if role and role != "All":
        stmt = stmt.where(LecturerAssignment.role == role)

    assignments = (await db.scalars(stmt)).all()
    term = search.strip().lower() if search else ""
    results: list[LecturerAssignmentResponse] = []
    for a in assignments:
        serialized = _serialize_assignment(a)
        if term:
            haystack = " ".join(
                filter(
                    None,
                    [
                        serialized.lecturer_name,
                        serialized.lecturer_email,
                        serialized.course_code,
                        serialized.course_title,
                        serialized.department_name,
                        serialized.role,
                    ],
                )
            ).lower()
            if term not in haystack:
                continue
        results.append(serialized)
    return results


@router.post(
    "/assignments/carry-forward",
    response_model=LecturerAssignmentCarryForwardResponse,
)
async def carry_forward_lecturer_assignments(
    payload: LecturerAssignmentCarryForwardRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user)
    current_year = await db.scalar(
        select(AcademicYear).where(AcademicYear.is_current.is_(True)).limit(1)
    )
    if current_year is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Set a current academic year before carrying forward lecturer assignments.",
        )

    stmt = (
        select(CourseOffering)
        .join(AcademicPeriod, AcademicPeriod.id == CourseOffering.academic_period_id)
        .options(
            selectinload(CourseOffering.academic_period).selectinload(
                AcademicPeriod.academic_year
            ),
            selectinload(CourseOffering.assignments).selectinload(
                LecturerAssignment.lecturer
            ),
        )
        .where(
            AcademicPeriod.academic_year_id == current_year.id,
            CourseOffering.status == "active",
        )
        .with_for_update()
        .order_by(CourseOffering.code)
    )
    if payload.course_offering_id is not None:
        stmt = stmt.where(CourseOffering.id == payload.course_offering_id)
    if active_role == "department_admin":
        own_dept_id = await _resolve_department_admin_dept_id(db, current_user)
        stmt = stmt.where(CourseOffering.department_id == own_dept_id)

    target_offerings = (await db.scalars(stmt)).all()
    if payload.course_offering_id is not None and not target_offerings:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active course offering not found in the current academic year.",
        )

    copied_offerings = 0
    copied_assignments = 0
    skipped: list[LecturerAssignmentCarryForwardSkipped] = []
    for offering in target_offerings:
        if any(assignment.is_active for assignment in offering.assignments):
            if payload.course_offering_id is not None:
                skipped.append(
                    LecturerAssignmentCarryForwardSkipped(
                        course_offering_id=offering.id,
                        course_code=offering.code,
                        reason="This offering already has active lecturer assignments.",
                    )
                )
            continue

        previous_period = await _get_previous_period(
            db, current_year, offering.academic_period.semester
        )
        if previous_period is None:
            skipped.append(
                LecturerAssignmentCarryForwardSkipped(
                    course_offering_id=offering.id,
                    course_code=offering.code,
                    reason="The matching semester is not configured in the previous academic year.",
                )
            )
            continue

        previous_offering = await db.scalar(
            select(CourseOffering)
            .options(
                selectinload(CourseOffering.assignments).selectinload(
                    LecturerAssignment.lecturer
                )
            )
            .where(
                CourseOffering.academic_period_id == previous_period.id,
                CourseOffering.department_id == offering.department_id,
                CourseOffering.code == offering.code,
                CourseOffering.status == "active",
            )
        )
        if previous_offering is None:
            skipped.append(
                LecturerAssignmentCarryForwardSkipped(
                    course_offering_id=offering.id,
                    course_code=offering.code,
                    reason="No matching course offering exists in the previous session.",
                )
            )
            continue

        previous_assignments = [
            assignment
            for assignment in previous_offering.assignments
            if assignment.is_active
        ]
        if not previous_assignments:
            skipped.append(
                LecturerAssignmentCarryForwardSkipped(
                    course_offering_id=offering.id,
                    course_code=offering.code,
                    reason="The previous-session offering has no active lecturer assignments.",
                )
            )
            continue

        invalid_lecturer = next(
            (
                assignment
                for assignment in previous_assignments
                if assignment.lecturer is None
                or not assignment.lecturer.is_active
                or "lecturer" not in (assignment.lecturer.roles or [])
            ),
            None,
        )
        if invalid_lecturer is not None:
            skipped.append(
                LecturerAssignmentCarryForwardSkipped(
                    course_offering_id=offering.id,
                    course_code=offering.code,
                    reason="A previously assigned lecturer is inactive or no longer has the lecturer role.",
                )
            )
            continue

        roles = [assignment.role for assignment in previous_assignments]
        if len(roles) != len(set(roles)):
            skipped.append(
                LecturerAssignmentCarryForwardSkipped(
                    course_offering_id=offering.id,
                    course_code=offering.code,
                    reason="Previous-session assignments contain duplicate roles and cannot be copied.",
                )
            )
            continue

        for assignment in previous_assignments:
            db.add(
                LecturerAssignment(
                    course_offering_id=offering.id,
                    lecturer_id=assignment.lecturer_id,
                    role=assignment.role,
                    reason=(
                        f"Carried forward from {previous_period.academic_year.label} "
                        f"{previous_period.semester}"
                    ),
                    assigned_by_id=current_user.id,
                    is_active=True,
                )
            )
        copied_offerings += 1
        copied_assignments += len(previous_assignments)

    if copied_assignments:
        await db.commit()
    return LecturerAssignmentCarryForwardResponse(
        academic_year_label=current_year.label,
        copied_offerings=copied_offerings,
        copied_assignments=copied_assignments,
        skipped=skipped,
    )


@router.post(
    "/assignments",
    response_model=LecturerAssignmentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_lecturer_assignment(
    payload: LecturerAssignmentCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user)
    offering = await db.scalar(
        select(CourseOffering)
        .where(CourseOffering.id == payload.course_offering_id)
        .with_for_update()
    )
    if offering is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Course offering not found.",
        )
    if active_role == "department_admin":
        own_dept_id = await _resolve_department_admin_dept_id(db, current_user)
        if offering.department_id != own_dept_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Department administrators can only assign lecturers to courses in their own department.",
            )

    lecturer = await db.get(User, payload.lecturer_id)
    if lecturer is None or "lecturer" not in (lecturer.roles or []):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected user does not have the lecturer role.",
        )

    existing = await db.scalar(
        select(LecturerAssignment.id).where(
            LecturerAssignment.course_offering_id == offering.id,
            LecturerAssignment.lecturer_id == lecturer.id,
            LecturerAssignment.is_active.is_(True),
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This lecturer is already actively assigned to that course offering.",
        )
    existing_role = await db.scalar(
        select(LecturerAssignment.id).where(
            LecturerAssignment.course_offering_id == offering.id,
            LecturerAssignment.role == payload.role,
            LecturerAssignment.is_active.is_(True),
        )
    )
    if existing_role is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="That assignment role is already filled for this course offering.",
        )

    assignment = LecturerAssignment(
        course_offering_id=offering.id,
        lecturer_id=lecturer.id,
        role=payload.role,
        reason=payload.reason,
        assigned_by_id=current_user.id,
        is_active=True,
    )
    db.add(assignment)
    await db.commit()

    loaded = await db.scalar(
        select(LecturerAssignment)
        .options(
            selectinload(LecturerAssignment.course_offering)
            .selectinload(CourseOffering.department),
            selectinload(LecturerAssignment.course_offering)
            .selectinload(CourseOffering.academic_period)
            .selectinload(AcademicPeriod.academic_year),
            selectinload(LecturerAssignment.lecturer),
            selectinload(LecturerAssignment.assigned_by),
            selectinload(LecturerAssignment.revoked_by),
        )
        .where(LecturerAssignment.id == assignment.id)
    )
    return _serialize_assignment(loaded)


@router.patch(
    "/assignments/{assignment_id}",
    response_model=LecturerAssignmentResponse,
)
async def update_lecturer_assignment(
    assignment_id: uuid.UUID,
    payload: LecturerAssignmentUpdate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user)
    assignment = await db.scalar(
        select(LecturerAssignment)
        .options(
            selectinload(LecturerAssignment.course_offering)
            .selectinload(CourseOffering.department),
            selectinload(LecturerAssignment.course_offering)
            .selectinload(CourseOffering.academic_period)
            .selectinload(AcademicPeriod.academic_year),
            selectinload(LecturerAssignment.lecturer),
            selectinload(LecturerAssignment.assigned_by),
            selectinload(LecturerAssignment.revoked_by),
        )
        .where(LecturerAssignment.id == assignment_id)
    )
    if assignment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lecturer assignment not found.",
        )
    if active_role == "department_admin":
        own_dept_id = await _resolve_department_admin_dept_id(db, current_user)
        if assignment.course_offering.department_id != own_dept_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Department administrators can only manage assignments in their own department.",
            )

    if payload.role is not None:
        await db.scalar(
            select(CourseOffering.id)
            .where(CourseOffering.id == assignment.course_offering_id)
            .with_for_update()
        )
        duplicate_role = await db.scalar(
            select(LecturerAssignment.id).where(
                LecturerAssignment.course_offering_id == assignment.course_offering_id,
                LecturerAssignment.role == payload.role,
                LecturerAssignment.is_active.is_(True),
                LecturerAssignment.id != assignment.id,
            )
        )
        if duplicate_role is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="That assignment role is already filled for this course offering.",
            )

    if payload.lecturer_id is not None and payload.lecturer_id != assignment.lecturer_id:
        new_lecturer = await db.get(User, payload.lecturer_id)
        if new_lecturer is None or "lecturer" not in (new_lecturer.roles or []):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Selected user does not have the lecturer role.",
            )
        duplicate = await db.scalar(
            select(LecturerAssignment.id).where(
                LecturerAssignment.course_offering_id == assignment.course_offering_id,
                LecturerAssignment.lecturer_id == new_lecturer.id,
                LecturerAssignment.is_active.is_(True),
                LecturerAssignment.id != assignment.id,
            )
        )
        if duplicate is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="That lecturer is already actively assigned to this course offering.",
            )
        assignment.lecturer_id = new_lecturer.id

    if payload.role is not None:
        assignment.role = payload.role
    if payload.reason is not None:
        assignment.reason = payload.reason
    assignment.assigned_by_id = current_user.id
    assignment.updated_at = datetime.now(UTC)

    await db.commit()
    reloaded = await db.scalar(
        select(LecturerAssignment)
        .options(
            selectinload(LecturerAssignment.course_offering)
            .selectinload(CourseOffering.department),
            selectinload(LecturerAssignment.course_offering)
            .selectinload(CourseOffering.academic_period)
            .selectinload(AcademicPeriod.academic_year),
            selectinload(LecturerAssignment.lecturer),
            selectinload(LecturerAssignment.assigned_by),
            selectinload(LecturerAssignment.revoked_by),
        )
        .where(LecturerAssignment.id == assignment.id)
    )
    return _serialize_assignment(reloaded)


@router.delete(
    "/assignments/{assignment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def revoke_lecturer_assignment(
    assignment_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user)
    assignment = await db.scalar(
        select(LecturerAssignment)
        .options(selectinload(LecturerAssignment.course_offering))
        .where(LecturerAssignment.id == assignment_id)
    )
    if assignment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lecturer assignment not found.",
        )
    if active_role == "department_admin":
        own_dept_id = await _resolve_department_admin_dept_id(db, current_user)
        if assignment.course_offering.department_id != own_dept_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Department administrators can only revoke assignments in their own department.",
            )

    assignment.is_active = False
    assignment.revoked_at = datetime.now(UTC)
    assignment.revoked_by_id = current_user.id
    await db.commit()

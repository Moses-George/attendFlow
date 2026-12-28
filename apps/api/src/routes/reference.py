import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from core.auth import get_current_user
from core.database import get_async_db
from models.academic import AcademicPeriod, AcademicYear, Department, Faculty
from models.profiles import AdminProfile, LecturerProfile
from models.user import User
from schemas.academic import (
    AcademicPeriodResponse,
    AcademicYearResponse,
    DepartmentResponse,
    DepartmentSummary,
    FacultyResponse,
    ReferenceAdminResponse,
    ReferenceLecturerResponse,
)
from schemas.user import ADMIN_ROLES, has_admin_role

router = APIRouter(prefix="/api/reference", tags=["Reference Data"])


def _full_name(user: User, academic_title: str | None = None) -> str:
    parts = [academic_title, user.first_name, user.middle_name, user.last_name]
    name = " ".join(part.strip() for part in parts if part and part.strip())
    return name or user.email


def _require_any_admin(request: Request, user: User) -> str:
    active_role = getattr(request.state, "active_role", None)
    if active_role not in ADMIN_ROLES or active_role not in user.roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access is required for this reference data.",
        )
    return active_role


def serialize_faculty(
    faculty: Faculty,
    departments: list[Department] | None = None,
) -> FacultyResponse:
    source_departments = departments if departments is not None else list(faculty.departments)
    active_departments = [dept for dept in source_departments if dept.is_active]
    return FacultyResponse(
        id=faculty.id,
        name=faculty.name,
        slug=faculty.slug,
        code=faculty.code,
        description=faculty.description,
        is_active=faculty.is_active,
        department_count=len(active_departments),
        departments=[DepartmentSummary.model_validate(dept) for dept in active_departments],
    )


def serialize_period(period: AcademicPeriod) -> AcademicPeriodResponse:
    return AcademicPeriodResponse(
        id=period.id,
        academic_year_id=period.academic_year_id,
        academic_year_label=period.academic_year.label if period.academic_year else "",
        semester=period.semester,
        start_date=period.start_date,
        end_date=period.end_date,
        registration_open=period.registration_open,
        is_active=period.is_active,
    )


@router.get("/faculties", response_model=list[FacultyResponse])
async def list_faculties(
    include_inactive: bool = Query(default=False),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    stmt = (
        select(Faculty)
        .options(selectinload(Faculty.departments))
        .order_by(Faculty.name)
    )
    if not include_inactive:
        stmt = stmt.where(Faculty.is_active.is_(True))
    faculties = (await db.scalars(stmt)).all()
    return [serialize_faculty(faculty) for faculty in faculties]


@router.get("/departments", response_model=list[DepartmentResponse])
async def list_departments(
    faculty_id: uuid.UUID | None = Query(default=None),
    include_inactive: bool = Query(default=False),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    stmt = (
        select(Department)
        .options(selectinload(Department.faculty))
        .order_by(Department.name)
    )
    if faculty_id is not None:
        stmt = stmt.where(Department.faculty_id == faculty_id)
    if not include_inactive:
        stmt = stmt.where(Department.is_active.is_(True))
    departments = (await db.scalars(stmt)).all()
    return [
        DepartmentResponse(
            id=dept.id,
            faculty_id=dept.faculty_id,
            faculty_name=dept.faculty.name if dept.faculty else None,
            faculty_code=dept.faculty.code if dept.faculty else None,
            name=dept.name,
            slug=dept.slug,
            code=dept.code,
            description=dept.description,
            is_active=dept.is_active,
        )
        for dept in departments
    ]


@router.get("/lecturers", response_model=list[ReferenceLecturerResponse])
async def list_lecturers(
    department_id: uuid.UUID | None = Query(default=None),
    faculty_id: uuid.UUID | None = Query(default=None),
    search: str | None = Query(default=None),
    request: Request = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    stmt = (
        select(User)
        .outerjoin(LecturerProfile, LecturerProfile.user_id == User.id)
        .where(User.is_active.is_(True))
        .order_by(User.first_name, User.last_name, User.email)
    )
    if department_id is not None:
        stmt = stmt.where(LecturerProfile.department_id == department_id)
    if faculty_id is not None:
        stmt = stmt.where(LecturerProfile.faculty_id == faculty_id)

    users = (await db.scalars(stmt)).all()
    term = search.strip().lower() if search else ""
    results: list[ReferenceLecturerResponse] = []
    for user in users:
        if "lecturer" not in (user.roles or []):
            continue
        profile = user.lecturer_profile
        full_name = _full_name(user, profile.academic_title if profile else None)
        if term and term not in f"{full_name} {user.email} {profile.staff_number if profile else ''}".lower():
            continue
        results.append(
            ReferenceLecturerResponse(
                id=user.id,
                email=user.email,
                full_name=full_name,
                academic_title=profile.academic_title if profile else None,
                staff_number=profile.staff_number if profile else None,
                faculty=profile.faculty if profile else None,
                faculty_id=profile.faculty_id if profile else None,
                department=profile.department if profile else None,
                department_id=profile.department_id if profile else None,
                office_location=profile.office_location if profile else None,
            )
        )
    return results


def _serialize_admin_user(user: User) -> ReferenceAdminResponse:
    profile = user.admin_profile
    return ReferenceAdminResponse(
        id=user.id,
        email=user.email,
        full_name=_full_name(user),
        roles=list(user.roles or []),
        staff_number=profile.staff_number if profile else None,
        job_title=profile.job_title if profile else None,
        faculty=profile.faculty if profile else None,
        faculty_id=profile.faculty_id if profile else None,
        department=profile.department if profile else None,
        department_id=profile.department_id if profile else None,
    )


@router.get("/admins", response_model=list[ReferenceAdminResponse])
async def list_all_admins(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_any_admin(request, current_user)
    users = (
        await db.scalars(
            select(User)
            .where(User.is_active.is_(True))
            .order_by(User.first_name, User.last_name, User.email)
        )
    ).all()
    return [_serialize_admin_user(u) for u in users if has_admin_role(list(u.roles or []))]


@router.get("/admins/department", response_model=list[ReferenceAdminResponse])
async def list_department_admins(
    request: Request,
    department_id: uuid.UUID | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_any_admin(request, current_user)
    effective_department_id = department_id
    if active_role == "department_admin":
        effective_department_id = (
            current_user.admin_profile.department_id
            if current_user.admin_profile
            else None
        )
        if effective_department_id is None:
            return []

    stmt = (
        select(User)
        .outerjoin(AdminProfile, AdminProfile.user_id == User.id)
        .where(User.is_active.is_(True))
        .order_by(User.first_name, User.last_name, User.email)
    )
    if effective_department_id is not None:
        stmt = stmt.where(AdminProfile.department_id == effective_department_id)
    users = (await db.scalars(stmt)).all()
    return [
        _serialize_admin_user(u)
        for u in users
        if "department_admin" in (u.roles or [])
    ]


@router.get("/admins/it", response_model=list[ReferenceAdminResponse])
async def list_it_admins(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_any_admin(request, current_user)
    users = (
        await db.scalars(
            select(User)
            .where(User.is_active.is_(True))
            .order_by(User.first_name, User.last_name, User.email)
        )
    ).all()
    return [
        _serialize_admin_user(u)
        for u in users
        if "it_admin" in (u.roles or [])
    ]


@router.get("/academic-years", response_model=list[AcademicYearResponse])
async def list_academic_years(
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    years = (
        await db.scalars(
            select(AcademicYear).order_by(
                AcademicYear.is_current.desc(),
                AcademicYear.label.desc(),
            )
        )
    ).all()
    return [AcademicYearResponse.model_validate(year) for year in years]


@router.get("/academic-period/current", response_model=AcademicPeriodResponse | None)
async def get_current_academic_period(
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    period = await db.scalar(
        select(AcademicPeriod)
        .options(selectinload(AcademicPeriod.academic_year))
        .where(AcademicPeriod.is_active.is_(True))
        .order_by(AcademicPeriod.updated_at.desc().nulls_last(), AcademicPeriod.created_at.desc())
        .limit(1)
    )
    if period is None:
        return None
    return serialize_period(period)

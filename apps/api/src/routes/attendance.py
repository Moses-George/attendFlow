import uuid
from datetime import UTC, datetime, timedelta
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import and_, delete, func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from core.auth import get_current_user
from core.database import get_async_db
from models.academic import (
    AcademicPeriod,
    AcademicYear,
    CourseOffering,
    Department,
    LecturerAssignment,
)
from models.attendance import (
    AttendanceAuditEvent,
    AttendanceCodeAttempt,
    AttendanceRecord,
    AttendanceSession,
)
from models.registrations import StudentCourseRegistration
from models.user import User
from schemas.attendance import (
    AttendanceRosterEntry,
    AttendanceRosterResponse,
    AttendanceSessionCreateRequest,
    AttendanceSessionIdResponse,
    LecturerSessionResponse,
    StudentAttendanceCourseResponse,
    StudentAttendanceDashboardResponse,
    StudentAttendanceHistoryResponse,
    StudentAttendanceRecordResponse,
    StudentCheckInRequest,
    StudentCheckInResponse,
    StudentLiveSessionResponse,
)
from services.attendance_codes import current_code, verify_code

lecturer_router = APIRouter(prefix="/api/lecturers", tags=["Lecturer attendance"])
student_router = APIRouter(prefix="/api/students", tags=["Student attendance"])

MAX_CODE_ATTEMPTS_PER_MINUTE = 8
SESSION_JOIN = (
    AttendanceSession,
    CourseOffering,
    AcademicPeriod,
    AcademicYear,
)


def _require_workspace(request: Request, user: User, role: str) -> None:
    if role not in (user.roles or []) or getattr(request.state, "active_role", None) != role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Select the {role.replace('_', ' ')} workspace to continue.",
        )


def _full_name(user: User) -> str:
    return " ".join(
        part
        for part in (user.first_name, user.middle_name, user.last_name)
        if part
    ) or user.email


async def _owned_session(
    db: AsyncSession,
    session_id: uuid.UUID,
    lecturer_id: uuid.UUID,
):
    row = (
        await db.execute(
            select(*SESSION_JOIN)
            .join(
                LecturerAssignment,
                and_(
                    LecturerAssignment.course_offering_id
                    == AttendanceSession.course_offering_id,
                    LecturerAssignment.lecturer_id == lecturer_id,
                    LecturerAssignment.is_active.is_(True),
                ),
            )
            .join(CourseOffering, CourseOffering.id == AttendanceSession.course_offering_id)
            .join(AcademicPeriod, AcademicPeriod.id == CourseOffering.academic_period_id)
            .join(AcademicYear, AcademicYear.id == AcademicPeriod.academic_year_id)
            .where(
                AttendanceSession.id == session_id,
                AttendanceSession.lecturer_id == lecturer_id,
            )
        )
    ).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Attendance session not found.")
    return row


async def _session_response(
    db: AsyncSession,
    row,
    counts_by_status: dict[str, int] | None = None,
    registered_count: int | None = None,
) -> LecturerSessionResponse:
    session, offering, period, academic_year = row
    now = datetime.now(UTC)
    effective_status = session.status
    if session.status == "open" and now >= session.ends_at:
        effective_status = "closed"

    if counts_by_status is None:
        counts = (
            await db.execute(
                select(AttendanceRecord.status, func.count(AttendanceRecord.id))
                .where(AttendanceRecord.attendance_session_id == session.id)
                .group_by(AttendanceRecord.status)
            )
        ).all()
        counts_by_status = {record_status: count for record_status, count in counts}
    if registered_count is None:
        registered_count = await db.scalar(
            select(func.count(StudentCourseRegistration.id)).where(
                StudentCourseRegistration.course_offering_id == offering.id
            )
        ) or 0

    code = None
    code_expires_at = None
    if effective_status == "open" and now >= session.starts_at:
        code, code_expires_at = current_code(session.id, now)

    return LecturerSessionResponse(
        id=session.id,
        course_offering_id=offering.id,
        course_code=offering.code,
        course_title=offering.title,
        academic_year_label=academic_year.label,
        semester=period.semester,
        title=session.title,
        starts_at=session.starts_at,
        ends_at=session.ends_at,
        room=session.room,
        status=effective_status,
        registered_count=registered_count,
        present_count=counts_by_status.get("present", 0),
        absent_count=counts_by_status.get("absent", 0),
        can_open=(
            session.status == "scheduled"
            and now >= session.starts_at
            and now < session.ends_at
        ),
        current_code=code,
        code_expires_at=code_expires_at,
    )


@lecturer_router.post(
    "/sessions",
    response_model=LecturerSessionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_attendance_session(
    payload: AttendanceSessionCreateRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_workspace(request, current_user, "lecturer")
    row = (
        await db.execute(
            select(CourseOffering, AcademicPeriod, AcademicYear)
            .join(
                LecturerAssignment,
                and_(
                    LecturerAssignment.course_offering_id == CourseOffering.id,
                    LecturerAssignment.lecturer_id == current_user.id,
                    LecturerAssignment.is_active.is_(True),
                ),
            )
            .join(AcademicPeriod, AcademicPeriod.id == CourseOffering.academic_period_id)
            .join(AcademicYear, AcademicYear.id == AcademicPeriod.academic_year_id)
            .where(
                CourseOffering.id == payload.course_offering_id,
                CourseOffering.status == "active",
                AcademicPeriod.is_active.is_(True),
            )
        )
    ).first()
    if row is None:
        raise HTTPException(
            status_code=403,
            detail="You are not actively assigned to this course offering.",
        )
    if payload.ends_at <= datetime.now(UTC):
        raise HTTPException(
            status_code=422,
            detail="The attendance window must end in the future.",
        )

    offering, period, academic_year = row
    session = AttendanceSession(
        course_offering_id=offering.id,
        lecturer_id=current_user.id,
        title=payload.title.strip(),
        starts_at=payload.starts_at,
        ends_at=payload.ends_at,
        room=payload.room.strip() or None if payload.room else None,
        status="scheduled",
    )
    db.add(session)
    await db.flush()
    db.add(
        AttendanceAuditEvent(
            attendance_session_id=session.id,
            actor_id=current_user.id,
            action="created",
        )
    )
    await db.commit()
    await db.refresh(session)
    return await _session_response(db, (session, offering, period, academic_year))


@lecturer_router.get("/sessions", response_model=list[LecturerSessionResponse])
async def list_lecturer_sessions(
    request: Request,
    course_offering_id: uuid.UUID | None = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_workspace(request, current_user, "lecturer")
    query = (
        select(*SESSION_JOIN)
        .join(
            LecturerAssignment,
            and_(
                LecturerAssignment.course_offering_id == AttendanceSession.course_offering_id,
                LecturerAssignment.lecturer_id == current_user.id,
                LecturerAssignment.is_active.is_(True),
            ),
        )
        .join(CourseOffering, CourseOffering.id == AttendanceSession.course_offering_id)
        .join(AcademicPeriod, AcademicPeriod.id == CourseOffering.academic_period_id)
        .join(AcademicYear, AcademicYear.id == AcademicPeriod.academic_year_id)
        .where(AttendanceSession.lecturer_id == current_user.id)
    )
    if course_offering_id is not None:
        query = query.where(AttendanceSession.course_offering_id == course_offering_id)
    rows = (await db.execute(query.order_by(AttendanceSession.starts_at.desc()).limit(100))).all()
    session_ids = [row[0].id for row in rows]
    offering_ids = {row[1].id for row in rows}
    registered_by_offering: dict[uuid.UUID, int] = {}
    counts_by_session: dict[uuid.UUID, dict[str, int]] = {}
    if offering_ids:
        registration_counts = (
            await db.execute(
                select(
                    StudentCourseRegistration.course_offering_id,
                    func.count(StudentCourseRegistration.id),
                )
                .where(StudentCourseRegistration.course_offering_id.in_(offering_ids))
                .group_by(StudentCourseRegistration.course_offering_id)
            )
        ).all()
        registered_by_offering = dict(registration_counts)
    if session_ids:
        record_counts = (
            await db.execute(
                select(
                    AttendanceRecord.attendance_session_id,
                    AttendanceRecord.status,
                    func.count(AttendanceRecord.id),
                )
                .where(AttendanceRecord.attendance_session_id.in_(session_ids))
                .group_by(
                    AttendanceRecord.attendance_session_id,
                    AttendanceRecord.status,
                )
            )
        ).all()
        for item_session_id, record_status, count in record_counts:
            counts_by_session.setdefault(item_session_id, {})[record_status] = count
    return [
        await _session_response(
            db,
            row,
            counts_by_session.get(row[0].id, {}),
            registered_by_offering.get(row[1].id, 0),
        )
        for row in rows
    ]


@lecturer_router.get("/sessions/{session_id}", response_model=LecturerSessionResponse)
async def get_lecturer_session(
    session_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_workspace(request, current_user, "lecturer")
    return await _session_response(
        db,
        await _owned_session(db, session_id, current_user.id),
    )


@lecturer_router.get(
    "/sessions/{session_id}/roster",
    response_model=AttendanceRosterResponse,
)
async def get_session_roster(
    session_id: uuid.UUID,
    request: Request,
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=25, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_workspace(request, current_user, "lecturer")
    session, offering, _, _ = await _owned_session(db, session_id, current_user.id)
    total = await db.scalar(
        select(func.count(StudentCourseRegistration.id)).where(
            StudentCourseRegistration.course_offering_id == offering.id
        )
    ) or 0
    rows = (
        await db.execute(
            select(User, AttendanceRecord)
            .join(
                StudentCourseRegistration,
                StudentCourseRegistration.student_id == User.id,
            )
            .outerjoin(
                AttendanceRecord,
                and_(
                    AttendanceRecord.attendance_session_id == session.id,
                    AttendanceRecord.student_id == User.id,
                ),
            )
            .where(StudentCourseRegistration.course_offering_id == offering.id)
            .order_by(User.last_name, User.first_name, User.email)
            .offset(offset)
            .limit(limit)
        )
    ).all()
    return AttendanceRosterResponse(
        students=[
            AttendanceRosterEntry(
                student_id=student.id,
                student_name=_full_name(student),
                matric_number=(
                    student.student_profile.matric_number
                    if student.student_profile
                    else None
                ),
                status=record.status if record else "not_marked",
                checked_in_at=record.checked_in_at if record else None,
            )
            for student, record in rows
        ],
        total=total,
        offset=offset,
        limit=limit,
    )


async def _transition_session(
    *,
    session_id: uuid.UUID,
    request: Request,
    current_user: User,
    db: AsyncSession,
    action: str,
) -> AttendanceSessionIdResponse:
    _require_workspace(request, current_user, "lecturer")
    session, _, _, _ = await _owned_session(db, session_id, current_user.id)
    now = datetime.now(UTC)

    if action == "open":
        if session.status != "scheduled":
            raise HTTPException(status_code=409, detail="Only a scheduled session can be opened.")
        if now < session.starts_at:
            raise HTTPException(status_code=409, detail="This session is not scheduled to start yet.")
        if now >= session.ends_at:
            raise HTTPException(status_code=409, detail="The attendance window has already ended.")
        session.status = "open"
    elif action == "close":
        if session.status != "open":
            raise HTTPException(status_code=409, detail="Only an open session can be closed.")
        session.status = "closed"
    elif action == "finalise":
        if session.status == "open" and now < session.ends_at:
            raise HTTPException(
                status_code=409,
                detail="Close the attendance window before finalising the register.",
            )
        if session.status not in {"closed", "open"}:
            raise HTTPException(
                status_code=409,
                detail="Only a closed session can be finalised.",
            )
        registrations = (
            await db.scalars(
                select(StudentCourseRegistration.student_id).where(
                    StudentCourseRegistration.course_offering_id
                    == session.course_offering_id
                )
            )
        ).all()
        existing_students = set(
            (
                await db.scalars(
                    select(AttendanceRecord.student_id).where(
                        AttendanceRecord.attendance_session_id == session.id
                    )
                )
            ).all()
        )
        db.add_all(
            AttendanceRecord(
                attendance_session_id=session.id,
                student_id=student_id,
                status="absent",
            )
            for student_id in registrations
            if student_id not in existing_students
        )
        session.status = "finalised"
    else:
        if session.status != "scheduled":
            raise HTTPException(
                status_code=409,
                detail="Only a scheduled session can be cancelled.",
            )
        session.status = "cancelled"

    db.add(
        AttendanceAuditEvent(
            attendance_session_id=session.id,
            actor_id=current_user.id,
            action=action,
        )
    )
    await db.commit()
    return AttendanceSessionIdResponse(id=session.id, status=session.status)


@lecturer_router.post(
    "/sessions/{session_id}/open",
    response_model=AttendanceSessionIdResponse,
)
async def open_attendance_session(
    session_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    return await _transition_session(
        session_id=session_id,
        request=request,
        current_user=current_user,
        db=db,
        action="open",
    )


@lecturer_router.post(
    "/sessions/{session_id}/close",
    response_model=AttendanceSessionIdResponse,
)
async def close_attendance_session(
    session_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    return await _transition_session(
        session_id=session_id,
        request=request,
        current_user=current_user,
        db=db,
        action="close",
    )


@lecturer_router.post(
    "/sessions/{session_id}/finalise",
    response_model=AttendanceSessionIdResponse,
)
async def finalise_attendance_session(
    session_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    return await _transition_session(
        session_id=session_id,
        request=request,
        current_user=current_user,
        db=db,
        action="finalise",
    )


@lecturer_router.post(
    "/sessions/{session_id}/cancel",
    response_model=AttendanceSessionIdResponse,
)
async def cancel_attendance_session(
    session_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    return await _transition_session(
        session_id=session_id,
        request=request,
        current_user=current_user,
        db=db,
        action="cancel",
    )


def _student_attendance_record(
    record: AttendanceRecord,
    session: AttendanceSession,
    offering: CourseOffering,
    period: AcademicPeriod,
    academic_year: AcademicYear,
) -> StudentAttendanceRecordResponse:
    return StudentAttendanceRecordResponse(
        id=record.id,
        session_id=session.id,
        course_code=offering.code,
        course_title=offering.title,
        session_title=session.title,
        academic_year_label=academic_year.label,
        semester=period.semester,
        status=record.status,
        checked_in_at=record.checked_in_at,
        recorded_at=record.created_at,
    )


@student_router.get(
    "/attendance/dashboard",
    response_model=StudentAttendanceDashboardResponse,
)
async def get_student_attendance_dashboard(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_workspace(request, current_user, "student")
    current_period = await db.scalar(
        select(AcademicPeriod)
        .where(AcademicPeriod.is_active.is_(True))
        .order_by(AcademicPeriod.updated_at.desc().nullslast())
        .limit(1)
    )
    if current_period is None:
        return StudentAttendanceDashboardResponse(
            academic_year_label=None,
            semester=None,
            sessions_attended=0,
            sessions_finalised=0,
            attendance_percentage=None,
            live_sessions=[],
            courses=[],
            recent_records=[],
        )

    course_rows = (
        await db.execute(
            select(CourseOffering, Department, AcademicYear)
            .join(
                StudentCourseRegistration,
                StudentCourseRegistration.course_offering_id == CourseOffering.id,
            )
            .join(AcademicPeriod, AcademicPeriod.id == CourseOffering.academic_period_id)
            .join(Department, Department.id == CourseOffering.department_id)
            .join(AcademicYear, AcademicYear.id == AcademicPeriod.academic_year_id)
            .where(
                StudentCourseRegistration.student_id == current_user.id,
                AcademicPeriod.id == current_period.id,
                CourseOffering.status == "active",
            )
            .order_by(CourseOffering.code)
        )
    ).all()
    course_ids = [offering.id for offering, _, _ in course_rows]
    sessions_attended = 0
    sessions_finalised = 0
    courses = []
    if course_ids:
        finalised_sessions = (
            await db.execute(
                select(AttendanceSession.id, AttendanceSession.course_offering_id)
                .where(
                    AttendanceSession.course_offering_id.in_(course_ids),
                    AttendanceSession.status == "finalised",
                )
            )
        ).all()
        finalised_by_course: dict[uuid.UUID, list[uuid.UUID]] = {}
        for session_id, offering_id in finalised_sessions:
            finalised_by_course.setdefault(offering_id, []).append(session_id)
        finalised_ids = [session_id for session_id, _ in finalised_sessions]
        present_by_course: dict[uuid.UUID, int] = {}
        if finalised_ids:
            present_rows = (
                await db.execute(
                    select(
                        AttendanceSession.course_offering_id,
                        func.count(AttendanceRecord.id),
                    )
                    .join(
                        AttendanceRecord,
                        AttendanceRecord.attendance_session_id == AttendanceSession.id,
                    )
                    .where(
                        AttendanceSession.id.in_(finalised_ids),
                        AttendanceRecord.student_id == current_user.id,
                        AttendanceRecord.status == "present",
                    )
                    .group_by(AttendanceSession.course_offering_id)
                )
            ).all()
            present_by_course = dict(present_rows)

        for offering, _, academic_year in course_rows:
            course_finalised = len(finalised_by_course.get(offering.id, []))
            course_attended = present_by_course.get(offering.id, 0)
            sessions_finalised += course_finalised
            sessions_attended += course_attended
            courses.append(
                StudentAttendanceCourseResponse(
                    course_offering_id=offering.id,
                    course_code=offering.code,
                    course_title=offering.title,
                    semester=current_period.semester,
                    academic_year_label=academic_year.label,
                    sessions_attended=course_attended,
                    sessions_finalised=course_finalised,
                    attendance_percentage=(
                        round(course_attended * 100 / course_finalised)
                        if course_finalised
                        else None
                    ),
                )
            )

    now = datetime.now(UTC)
    live_rows = (
        await db.execute(
            select(AttendanceSession, CourseOffering, User, AttendanceRecord)
            .join(
                StudentCourseRegistration,
                StudentCourseRegistration.course_offering_id
                == AttendanceSession.course_offering_id,
            )
            .join(CourseOffering, CourseOffering.id == AttendanceSession.course_offering_id)
            .join(AcademicPeriod, AcademicPeriod.id == CourseOffering.academic_period_id)
            .join(User, User.id == AttendanceSession.lecturer_id)
            .outerjoin(
                AttendanceRecord,
                and_(
                    AttendanceRecord.attendance_session_id == AttendanceSession.id,
                    AttendanceRecord.student_id == current_user.id,
                ),
            )
            .where(
                StudentCourseRegistration.student_id == current_user.id,
                AcademicPeriod.id == current_period.id,
                AttendanceSession.status == "open",
                AttendanceSession.starts_at <= now,
                AttendanceSession.ends_at > now,
            )
            .order_by(AttendanceSession.ends_at)
        )
    ).all()
    live_sessions = [
        StudentLiveSessionResponse(
            id=session.id,
            course_offering_id=offering.id,
            course_code=offering.code,
            course_title=offering.title,
            lecturer_name=_full_name(lecturer),
            title=session.title,
            starts_at=session.starts_at,
            ends_at=session.ends_at,
            room=session.room,
            already_checked_in=record is not None,
        )
        for session, offering, lecturer, record in live_rows
    ]

    recent_rows = (
        await db.execute(
            select(
                AttendanceRecord,
                AttendanceSession,
                CourseOffering,
                AcademicPeriod,
                AcademicYear,
            )
            .join(
                AttendanceSession,
                AttendanceSession.id == AttendanceRecord.attendance_session_id,
            )
            .join(CourseOffering, CourseOffering.id == AttendanceSession.course_offering_id)
            .join(AcademicPeriod, AcademicPeriod.id == CourseOffering.academic_period_id)
            .join(AcademicYear, AcademicYear.id == AcademicPeriod.academic_year_id)
            .where(AttendanceRecord.student_id == current_user.id)
            .order_by(AttendanceRecord.created_at.desc())
            .limit(5)
        )
    ).all()
    recent_records = [_student_attendance_record(*row) for row in recent_rows]
    return StudentAttendanceDashboardResponse(
        academic_year_label=current_period.academic_year.label,
        semester=current_period.semester,
        sessions_attended=sessions_attended,
        sessions_finalised=sessions_finalised,
        attendance_percentage=(
            round(sessions_attended * 100 / sessions_finalised)
            if sessions_finalised
            else None
        ),
        live_sessions=live_sessions,
        courses=courses,
        recent_records=recent_records,
    )


@student_router.get(
    "/attendance/history",
    response_model=StudentAttendanceHistoryResponse,
)
async def get_student_attendance_history(
    request: Request,
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    status_filter: Literal["present", "absent"] | None = Query(default=None, alias="status"),
    course_code: str | None = Query(default=None, min_length=1, max_length=30),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_workspace(request, current_user, "student")
    query = (
        select(
            AttendanceRecord,
            AttendanceSession,
            CourseOffering,
            AcademicPeriod,
            AcademicYear,
        )
        .join(
            AttendanceSession,
            AttendanceSession.id == AttendanceRecord.attendance_session_id,
        )
        .join(CourseOffering, CourseOffering.id == AttendanceSession.course_offering_id)
        .join(AcademicPeriod, AcademicPeriod.id == CourseOffering.academic_period_id)
        .join(AcademicYear, AcademicYear.id == AcademicPeriod.academic_year_id)
        .where(AttendanceRecord.student_id == current_user.id)
    )
    count_query = (
        select(func.count(AttendanceRecord.id))
        .join(
            AttendanceSession,
            AttendanceSession.id == AttendanceRecord.attendance_session_id,
        )
        .join(CourseOffering, CourseOffering.id == AttendanceSession.course_offering_id)
        .where(AttendanceRecord.student_id == current_user.id)
    )
    if status_filter:
        query = query.where(AttendanceRecord.status == status_filter)
        count_query = count_query.where(AttendanceRecord.status == status_filter)
    if course_code:
        query = query.where(CourseOffering.code.ilike(f"%{course_code.strip()}%"))
        count_query = count_query.where(CourseOffering.code.ilike(f"%{course_code.strip()}%"))
    total = await db.scalar(count_query) or 0
    rows = (await db.execute(
        query.order_by(AttendanceRecord.created_at.desc()).offset(offset).limit(limit)
    )).all()
    return StudentAttendanceHistoryResponse(
        records=[_student_attendance_record(*row) for row in rows],
        total=total,
        offset=offset,
        limit=limit,
    )


@student_router.post(
    "/sessions/{session_id}/check-in",
    response_model=StudentCheckInResponse,
)
async def check_in_to_session(
    session_id: uuid.UUID,
    payload: StudentCheckInRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_workspace(request, current_user, "student")
    row = (
        await db.execute(
            select(AttendanceSession, CourseOffering)
            .join(CourseOffering, CourseOffering.id == AttendanceSession.course_offering_id)
            .where(AttendanceSession.id == session_id)
        )
    ).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Attendance session not found.")
    session, offering = row

    registration = await db.scalar(
        select(StudentCourseRegistration.id).where(
            StudentCourseRegistration.student_id == current_user.id,
            StudentCourseRegistration.course_offering_id == offering.id,
        )
    )
    if registration is None:
        raise HTTPException(
            status_code=403,
            detail="You are not registered for this course offering.",
        )

    existing = await db.scalar(
        select(AttendanceRecord).where(
            AttendanceRecord.attendance_session_id == session.id,
            AttendanceRecord.student_id == current_user.id,
        )
    )
    if existing is not None:
        if existing.status != "present":
            raise HTTPException(
                status_code=409,
                detail="This attendance register is finalised and cannot be changed by check-in.",
            )
        return StudentCheckInResponse(
            session_id=session.id,
            attendance_record_id=existing.id,
            course_code=offering.code,
            course_title=offering.title,
            checked_in_at=existing.checked_in_at or existing.created_at,
            already_checked_in=True,
        )

    now = datetime.now(UTC)
    if (
        session.status != "open"
        or now < session.starts_at
        or now >= session.ends_at
    ):
        raise HTTPException(
            status_code=409,
            detail="This attendance session is not currently accepting check-ins.",
        )

    rate_window_start = now - timedelta(minutes=1)
    await db.execute(
        delete(AttendanceCodeAttempt).where(
            AttendanceCodeAttempt.student_id == current_user.id,
            AttendanceCodeAttempt.created_at < rate_window_start,
        )
    )
    recent_failures = await db.scalar(
        select(func.count(AttendanceCodeAttempt.id)).where(
            AttendanceCodeAttempt.student_id == current_user.id,
            AttendanceCodeAttempt.accepted.is_(False),
            AttendanceCodeAttempt.created_at >= rate_window_start,
        )
    ) or 0
    if recent_failures >= MAX_CODE_ATTEMPTS_PER_MINUTE:
        raise HTTPException(
            status_code=429,
            detail="Too many incorrect codes. Wait a minute before trying again.",
        )

    if not verify_code(session.id, payload.code, now):
        db.add(
            AttendanceCodeAttempt(
                attendance_session_id=session.id,
                student_id=current_user.id,
                accepted=False,
            )
        )
        await db.commit()
        raise HTTPException(status_code=400, detail="That code is invalid or has expired.")

    record_id = uuid.uuid4()
    inserted_record_id = await db.scalar(
        pg_insert(AttendanceRecord)
        .values(
            id=record_id,
            attendance_session_id=session.id,
            student_id=current_user.id,
            status="present",
            checked_in_at=now,
        )
        .on_conflict_do_nothing(
            constraint="uq_attendance_records_session_student",
        )
        .returning(AttendanceRecord.id)
    )
    db.add(
        AttendanceCodeAttempt(
            attendance_session_id=session.id,
            student_id=current_user.id,
            accepted=True,
        )
    )
    if inserted_record_id is not None:
        db.add(
            AttendanceAuditEvent(
                attendance_session_id=session.id,
                actor_id=current_user.id,
                subject_student_id=current_user.id,
                action="student_checked_in",
            )
        )
        attendance_record_id = inserted_record_id
        already_checked_in = False
    else:
        existing = await db.scalar(
            select(AttendanceRecord).where(
                AttendanceRecord.attendance_session_id == session.id,
                AttendanceRecord.student_id == current_user.id,
            )
        )
        attendance_record_id = existing.id
        already_checked_in = True
    await db.commit()
    return StudentCheckInResponse(
        session_id=session.id,
        attendance_record_id=attendance_record_id,
        course_code=offering.code,
        course_title=offering.title,
        checked_in_at=now,
        already_checked_in=already_checked_in,
    )

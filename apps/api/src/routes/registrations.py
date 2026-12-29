import base64
import binascii
import csv
import io
import re
import uuid
import zipfile
from typing import Literal
from xml.etree.ElementTree import ParseError

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from openpyxl import load_workbook
from openpyxl.utils.exceptions import InvalidFileException
from sqlalchemy import func, or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from core.auth import get_current_user
from core.database import get_async_db
from models.academic import AcademicPeriod, AcademicYear, CourseOffering, Department
from models.profiles import StudentProfile
from models.registrations import (
    RegistrationImportBatch,
    RegistrationImportRow,
    StudentCourseRegistration,
)
from models.user import User
from routes.academic import _require_admin_role, _resolve_department_admin_dept_id
from schemas.registrations import (
    RegistrationImportBatchResponse,
    RegistrationImportCommitResponse,
    RegistrationImportPreviewRequest,
    RegistrationImportPreviewResponse,
    RegistrationImportRowResponse,
    RegistrationPeriodSummaryResponse,
    RegisteredStudentSummary,
    StudentCourseResponse,
)
from schemas.user import ADMIN_ROLES

admin_router = APIRouter(prefix="/api/admin/registration-imports", tags=["Registration imports"])
student_router = APIRouter(prefix="/api/students", tags=["Student courses"])

MAX_IMPORT_ROWS = 5_000
MAX_IMPORT_BYTES = 5 * 1024 * 1024
MAX_XLSX_UNCOMPRESSED_BYTES = 50 * 1024 * 1024
MATRIC_ALIASES = {"matricnumber", "matricno", "studentid", "studentnumber"}
COURSE_ALIASES = {"coursecode", "course", "offeringcode"}


def _normalize_header(value: str) -> str:
    return re.sub(r"[^a-z0-9]", "", value.strip().lstrip("\ufeff").lower())


def _cell_text(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value).strip()


def _read_csv_content(content: str) -> tuple[list[object], list[tuple[object, ...]]]:
    try:
        reader = csv.reader(io.StringIO(content.lstrip("\ufeff"), newline=""))
        headers = next(reader, None)
        if headers is None:
            return [], []
        rows = []
        for row_number, row in enumerate(reader, start=2):
            if row_number > MAX_IMPORT_ROWS + 1:
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail=f"Imports are limited to {MAX_IMPORT_ROWS:,} data rows per file.",
                )
            rows.append(tuple(row))
        return headers, rows
    except csv.Error as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not parse this CSV. Check the quotes and delimiter, then try again.",
        ) from error


def _read_xlsx_content(encoded_content: str) -> tuple[list[object], list[tuple[object, ...]]]:
    try:
        file_content = base64.b64decode(encoded_content, validate=True)
    except (binascii.Error, ValueError) as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The Excel file could not be decoded. Please upload the original .xlsx file again.",
        ) from error
    if len(file_content) > MAX_IMPORT_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Excel files must be 5 MB or smaller.",
        )

    try:
        with zipfile.ZipFile(io.BytesIO(file_content)) as archive:
            entries = archive.infolist()
            if any(entry.flag_bits & 0x1 for entry in entries):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Password-protected Excel files are not supported. Remove the password and upload the file again.",
                )
            if sum(entry.file_size for entry in entries) > MAX_XLSX_UNCOMPRESSED_BYTES:
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail="This Excel workbook expands beyond the supported size limit.",
                )
        workbook = load_workbook(
            io.BytesIO(file_content),
            read_only=True,
            data_only=True,
        )
    except HTTPException:
        raise
    except (zipfile.BadZipFile, InvalidFileException, OSError, ValueError, KeyError, ParseError) as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This Excel workbook could not be read. Upload a valid, unprotected .xlsx file.",
        ) from error

    try:
        worksheet = workbook.active
        if worksheet is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The workbook has no active worksheet to import.",
            )
        if worksheet.max_row > MAX_IMPORT_ROWS + 1:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"Imports are limited to {MAX_IMPORT_ROWS:,} data rows per file.",
            )
        if worksheet.max_column > 100:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The active worksheet has more than 100 columns. Remove unrelated columns and try again.",
            )
        iterator = worksheet.iter_rows(values_only=True)
        headers = list(next(iterator, ()) or ())
        rows = [tuple(row) for row in iterator]
        return headers, rows
    except HTTPException:
        raise
    except (zipfile.BadZipFile, InvalidFileException, OSError, ValueError, KeyError, ParseError) as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This Excel workbook could not be read. Upload a valid, unprotected .xlsx file.",
        ) from error
    finally:
        workbook.close()


def _parse_registration_file(
    file_name: str,
    file_content: str,
    content_encoding: str,
) -> list[tuple[int, str, str, str | None]]:
    extension = file_name.lower().rsplit(".", 1)[-1] if "." in file_name else ""
    if extension == "csv":
        if content_encoding != "utf-8":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CSV uploads must use UTF-8 text encoding.",
            )
        encoded_bytes = file_content.encode("utf-8")
        if len(encoded_bytes) > MAX_IMPORT_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="CSV files must be 5 MB or smaller.",
            )
        headers, rows = _read_csv_content(file_content)
    elif extension == "xlsx":
        if content_encoding != "base64":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Excel uploads must be sent as an .xlsx workbook.",
            )
        headers, rows = _read_xlsx_content(file_content)
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only CSV and Excel .xlsx files are supported.",
        )

    matric_index = next(
        (index for index, value in enumerate(headers) if _normalize_header(_cell_text(value)) in MATRIC_ALIASES),
        None,
    )
    course_index = next(
        (index for index, value in enumerate(headers) if _normalize_header(_cell_text(value)) in COURSE_ALIASES),
        None,
    )
    if matric_index is None or course_index is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The active sheet must include Matric number and Course code columns.",
        )

    parsed_rows = []
    for row_number, row in enumerate(rows, start=2):
        if row_number > MAX_IMPORT_ROWS + 1:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"Imports are limited to {MAX_IMPORT_ROWS:,} data rows per file.",
            )
        values = tuple(_cell_text(value) for value in row)
        if not any(values):
            continue
        matric = values[matric_index] if matric_index < len(values) else ""
        course = values[course_index] if course_index < len(values) else ""
        has_values_under_blank_headers = any(
            index < len(values) and values[index] and not _cell_text(header)
            for index, header in enumerate(headers)
        )
        has_values_past_header = any(values[len(headers):])
        row_issue = (
            "Row has values under an unnamed column."
            if has_values_under_blank_headers or has_values_past_header
            else None
        )
        parsed_rows.append((row_number, matric, course, row_issue))
    if not parsed_rows:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The file has headers but no registration rows.",
        )
    return parsed_rows


@admin_router.post(
    "/preview",
    response_model=RegistrationImportPreviewResponse,
    status_code=status.HTTP_201_CREATED,
)
async def preview_registration_import(
    payload: RegistrationImportPreviewRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user, ADMIN_ROLES)
    if active_role == "it_admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="IT administrators cannot import student registrations.",
        )

    period = await db.scalar(
        select(AcademicPeriod)
        .options(selectinload(AcademicPeriod.academic_year))
        .where(AcademicPeriod.id == payload.academic_period_id)
    )
    if period is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teaching period not found.")

    department_id = (
        await _resolve_department_admin_dept_id(db, current_user)
        if active_role == "department_admin"
        else None
    )

    file_name = payload.file_name.strip().replace("\\", "/").split("/")[-1]
    if not file_name or file_name.lower().rsplit(".", 1)[-1] not in {"csv", "xlsx"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Upload a CSV or Excel .xlsx file with a valid file name.",
        )

    source_rows = _parse_registration_file(
        file_name,
        payload.file_content,
        payload.content_encoding,
    )

    normalized_matric_numbers = {
        matric.upper() for _, matric, _, issue in source_rows if matric and issue is None
    }
    users = (
        await db.scalars(
            select(User)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .where(
                func.upper(func.trim(StudentProfile.matric_number)).in_(
                    normalized_matric_numbers or {""}
                )
            )
        )
    ).all()
    students_by_matric: dict[str, list[User]] = {}
    for student in users:
        if (
            student.is_active
            and "student" in (student.roles or [])
            and student.student_profile
        ):
            key = (student.student_profile.matric_number or "").strip().upper()
            students_by_matric.setdefault(key, []).append(student)

    offerings_stmt = select(CourseOffering).where(
        CourseOffering.academic_period_id == period.id,
        CourseOffering.status == "active",
    )
    if department_id is not None:
        offerings_stmt = offerings_stmt.where(CourseOffering.department_id == department_id)
    offerings = (await db.scalars(offerings_stmt)).all()
    offerings_by_code = {offering.code.strip().upper(): offering for offering in offerings}
    normalized_course_codes = {
        course.upper() for _, _, course, issue in source_rows if course and issue is None
    }
    existing_offerings = (
        await db.scalars(
            select(CourseOffering).where(
                CourseOffering.academic_period_id == period.id,
                CourseOffering.status == "active",
                func.upper(CourseOffering.code).in_(normalized_course_codes or {""}),
            )
        )
    ).all()
    all_offerings_by_code = {offering.code.strip().upper(): offering for offering in existing_offerings}

    scoped_offering_ids = {offering.id for offering in offerings}
    relevant_student_ids = {
        matches[0].id
        for matric in normalized_matric_numbers
        if len(matches := students_by_matric.get(matric, [])) == 1
    }
    existing_pairs: set[tuple[uuid.UUID, uuid.UUID]] = set()
    if relevant_student_ids and scoped_offering_ids:
        existing_pairs = set(
            (
                student_id,
                offering_id,
            )
            for student_id, offering_id in (
                await db.execute(
                    select(
                        StudentCourseRegistration.student_id,
                        StudentCourseRegistration.course_offering_id,
                    ).where(
                        StudentCourseRegistration.student_id.in_(relevant_student_ids),
                        StudentCourseRegistration.course_offering_id.in_(scoped_offering_ids),
                    )
                )
            ).all()
        )

    staged_rows: list[RegistrationImportRow] = []
    responses: list[RegistrationImportRowResponse] = []
    seen_pairs: set[tuple[uuid.UUID, uuid.UUID]] = set()
    ready_count = 0
    error_count = 0
    for row_number, matric, course_code, parse_issue in source_rows:
        normalized_matric = matric.upper()
        normalized_course = course_code.upper()
        outcome = "error"
        issue = parse_issue
        student_id = None
        offering_id = None

        if issue is None and (not matric or not course_code):
            issue = "Matric number and course code are both required."
        matches = students_by_matric.get(normalized_matric, [])
        if issue is None and not matches:
            issue = "No active student account matches this matric number. Accounts are not created by imports."
        elif issue is None and len(matches) > 1:
            issue = "This matric number matches more than one student account. Resolve the directory duplicate first."
        elif issue is None:
            student_id = matches[0].id

        offering = offerings_by_code.get(normalized_course)
        if issue is None and offering is None:
            if normalized_course in all_offerings_by_code and department_id is not None:
                issue = "This course offering is outside your department scope."
            else:
                issue = "No active course offering with this code exists in the selected semester."
        elif issue is None:
            offering_id = offering.id

        if issue is None and student_id is not None and offering_id is not None:
            pair = (student_id, offering_id)
            if pair in seen_pairs:
                outcome = "duplicate_in_file"
                issue = "This student and course are already listed in another CSV row."
            elif pair in existing_pairs:
                outcome = "already_registered"
                issue = "The student is already registered for this course; no change is needed."
            else:
                outcome = "ready"
                ready_count += 1
                seen_pairs.add(pair)
        else:
            error_count += 1

        staged = RegistrationImportRow(
            row_number=row_number,
            matric_number=matric[:50],
            course_code=course_code[:30],
            student_id=student_id,
            course_offering_id=offering_id,
            outcome=outcome,
            issue=issue,
        )
        staged_rows.append(staged)
        responses.append(
            RegistrationImportRowResponse(
                row_number=row_number,
                matric_number=matric,
                course_code=course_code,
                outcome=outcome,
                issue=issue,
            )
        )

    batch = RegistrationImportBatch(
        id=uuid.uuid4(),
        academic_period_id=period.id,
        uploaded_by_id=current_user.id,
        file_name=file_name,
        status="preview",
        total_rows=len(source_rows),
        ready_rows=ready_count,
        error_rows=error_count,
        rows=staged_rows,
    )
    db.add(batch)
    await db.commit()
    return RegistrationImportPreviewResponse(
        id=batch.id,
        file_name=batch.file_name,
        academic_year_label=period.academic_year.label if period.academic_year else "",
        semester=period.semester,
        total_rows=batch.total_rows,
        ready_rows=batch.ready_rows,
        error_rows=batch.error_rows,
        rows=responses,
    )


@admin_router.post(
    "/{batch_id}/commit",
    response_model=RegistrationImportCommitResponse,
)
async def commit_registration_import(
    batch_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user, ADMIN_ROLES)
    if active_role == "it_admin":
        raise HTTPException(status_code=403, detail="IT administrators cannot import registrations.")
    batch = await db.scalar(
        select(RegistrationImportBatch)
        .options(
            selectinload(RegistrationImportBatch.rows),
            selectinload(RegistrationImportBatch.academic_period),
        )
        .where(
            RegistrationImportBatch.id == batch_id,
            RegistrationImportBatch.uploaded_by_id == current_user.id,
        )
        .with_for_update()
    )
    if batch is None:
        raise HTTPException(status_code=404, detail="Import preview not found.")
    if batch.status != "preview":
        raise HTTPException(status_code=409, detail="This import preview has already been committed.")

    department_id = (
        await _resolve_department_admin_dept_id(db, current_user)
        if active_role == "department_admin"
        else None
    )
    ready_rows = [row for row in batch.rows if row.outcome == "ready"]
    if not ready_rows:
        raise HTTPException(status_code=409, detail="There are no valid new registrations to import.")

    # Check that all staged targets are still valid and within the administrator's scope.
    offering_ids = {row.course_offering_id for row in ready_rows if row.course_offering_id}
    valid_offerings = (
        await db.scalars(
            select(CourseOffering).where(
                CourseOffering.id.in_(offering_ids),
                CourseOffering.academic_period_id == batch.academic_period_id,
                CourseOffering.status == "active",
                *(
                    [CourseOffering.department_id == department_id]
                    if department_id is not None
                    else []
                ),
            )
        )
    ).all()
    valid_offering_ids = {offering.id for offering in valid_offerings}
    if len(valid_offering_ids) != len(offering_ids):
        raise HTTPException(
            status_code=409,
            detail="One or more offerings changed or are no longer in your department scope. Upload and preview the file again.",
        )

    student_ids = {row.student_id for row in ready_rows if row.student_id is not None}
    students = (
        await db.scalars(
            select(User)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .where(User.id.in_(student_ids))
        )
    ).all()
    valid_students = {
        student.id
        for student in students
        if student.is_active
        and "student" in (student.roles or [])
        and student.student_profile is not None
    }
    if len(valid_students) != len(student_ids):
        raise HTTPException(
            status_code=409,
            detail="One or more student accounts changed or became inactive. Upload and preview the file again.",
        )
    current_matric_by_id = {
        student.id: (student.student_profile.matric_number or "").strip().upper()
        for student in students
        if student.student_profile is not None
    }
    if any(
        row.student_id is not None
        and current_matric_by_id.get(row.student_id) != row.matric_number.strip().upper()
        for row in ready_rows
    ):
        raise HTTPException(
            status_code=409,
            detail="One or more student matric numbers changed after preview. Upload and preview the file again.",
        )

    registrations = [
        {
            "student_id": row.student_id,
            "course_offering_id": row.course_offering_id,
            "import_batch_id": batch.id,
        }
        for row in ready_rows
        if row.student_id is not None and row.course_offering_id is not None
    ]
    result = await db.execute(
        insert(StudentCourseRegistration)
        .values(registrations)
        .on_conflict_do_nothing(
            constraint="uq_student_course_registrations_student_offering"
        )
    )
    inserted_count = result.rowcount or 0
    batch.status = "committed"
    batch.created_registrations = inserted_count
    await db.commit()
    return RegistrationImportCommitResponse(
        id=batch.id,
        status="committed",
        created_registrations=inserted_count,
        skipped_rows=batch.total_rows - inserted_count,
    )


@admin_router.get("", response_model=list[RegistrationImportBatchResponse])
async def list_registration_imports(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user, ADMIN_ROLES)
    if active_role == "it_admin":
        raise HTTPException(status_code=403, detail="IT administrators cannot view registration imports.")
    query = (
        select(RegistrationImportBatch)
        .options(
            selectinload(RegistrationImportBatch.academic_period).selectinload(
                AcademicPeriod.academic_year
            )
        )
        .order_by(RegistrationImportBatch.created_at.desc())
        .limit(25)
    )
    if active_role == "department_admin":
        department_id = await _resolve_department_admin_dept_id(db, current_user)
        query = query.where(
            or_(
                RegistrationImportBatch.uploaded_by_id == current_user.id,
                RegistrationImportBatch.id.in_(
                    select(RegistrationImportRow.batch_id)
                    .join(
                        CourseOffering,
                        CourseOffering.id == RegistrationImportRow.course_offering_id,
                    )
                    .where(CourseOffering.department_id == department_id)
                    .distinct()
                )
            )
        )
    batches = (await db.scalars(query)).all()
    return [
        RegistrationImportBatchResponse(
            id=batch.id,
            file_name=batch.file_name,
            academic_year_label=(
                batch.academic_period.academic_year.label
                if batch.academic_period and batch.academic_period.academic_year
                else ""
            ),
            semester=batch.academic_period.semester if batch.academic_period else "",
            status=batch.status,
            total_rows=batch.total_rows,
            ready_rows=batch.ready_rows,
            error_rows=batch.error_rows,
            created_registrations=batch.created_registrations,
            created_at=batch.created_at,
        )
        for batch in batches
    ]


@admin_router.get(
    "/period-summary",
    response_model=RegistrationPeriodSummaryResponse,
)
async def get_registration_period_summary(
    request: Request,
    academic_period_id: uuid.UUID,
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin_role(request, current_user, ADMIN_ROLES)
    if active_role == "it_admin":
        raise HTTPException(status_code=403, detail="IT administrators cannot view registrations.")

    period = await db.scalar(
        select(AcademicPeriod)
        .options(selectinload(AcademicPeriod.academic_year))
        .where(AcademicPeriod.id == academic_period_id)
    )
    if period is None:
        raise HTTPException(status_code=404, detail="Teaching period not found.")

    department_id = (
        await _resolve_department_admin_dept_id(db, current_user)
        if active_role == "department_admin"
        else None
    )
    registration_filters = [
        CourseOffering.academic_period_id == period.id,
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

    course_query = select(func.count(CourseOffering.id)).where(
        CourseOffering.academic_period_id == period.id,
        CourseOffering.status == "active",
    )
    if department_id is not None:
        course_query = course_query.where(CourseOffering.department_id == department_id)
    active_courses = await db.scalar(course_query) or 0

    student_rows = (
        await db.execute(
            select(
                User.id.label("student_id"),
                StudentProfile.matric_number,
                User.first_name,
                User.middle_name,
                User.last_name,
                StudentProfile.department,
                func.count(func.distinct(CourseOffering.id)).label("registration_count"),
            )
            .select_from(StudentCourseRegistration)
            .join(User, User.id == StudentCourseRegistration.student_id)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .join(
                CourseOffering,
                CourseOffering.id == StudentCourseRegistration.course_offering_id,
            )
            .where(*registration_filters)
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
    course_codes_by_student: dict[uuid.UUID, list[str]] = {
        student_id: [] for student_id in student_ids
    }
    if student_ids:
        course_rows = (
            await db.execute(
                select(StudentCourseRegistration.student_id, CourseOffering.code)
                .join(
                    CourseOffering,
                    CourseOffering.id == StudentCourseRegistration.course_offering_id,
                )
                .where(
                    StudentCourseRegistration.student_id.in_(student_ids),
                    *registration_filters,
                )
                .order_by(CourseOffering.code)
            )
        ).all()
        for student_id, course_code in course_rows:
            course_codes_by_student[student_id].append(course_code)

    return RegistrationPeriodSummaryResponse(
        academic_year_label=period.academic_year.label if period.academic_year else "",
        semester=period.semester,
        total_registrations=summary[0] or 0,
        registered_students=summary[1] or 0,
        courses_with_registrations=summary[2] or 0,
        active_courses=active_courses,
        students=[
            RegisteredStudentSummary(
                id=row.student_id,
                matric_number=row.matric_number,
                student_name=" ".join(
                    part
                    for part in (row.first_name, row.middle_name, row.last_name)
                    if part
                )
                or "Unnamed student",
                department=row.department,
                registration_count=row.registration_count,
                course_codes=course_codes_by_student[row.student_id],
            )
            for row in student_rows
        ],
        offset=offset,
        limit=limit,
    )


@student_router.get("/courses", response_model=list[StudentCourseResponse])
async def list_my_registered_courses(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    if (
        "student" not in (current_user.roles or [])
        or getattr(request.state, "active_role", None) != "student"
    ):
        raise HTTPException(status_code=403, detail="Student workspace access is required.")
    current_period = await db.scalar(
        select(AcademicPeriod)
        .where(AcademicPeriod.is_active.is_(True))
        .order_by(
            AcademicPeriod.updated_at.desc().nulls_last(),
            AcademicPeriod.created_at.desc(),
        )
        .limit(1)
    )
    if current_period is None:
        return []
    rows = (
        await db.execute(
            select(StudentCourseRegistration, CourseOffering, AcademicPeriod, Department)
            .join(
                CourseOffering,
                CourseOffering.id == StudentCourseRegistration.course_offering_id,
            )
            .join(AcademicPeriod, AcademicPeriod.id == CourseOffering.academic_period_id)
            .join(Department, Department.id == CourseOffering.department_id)
            .where(
                StudentCourseRegistration.student_id == current_user.id,
                AcademicPeriod.id == current_period.id,
                CourseOffering.status == "active",
            )
            .order_by(CourseOffering.code)
        )
    ).all()
    return [
        StudentCourseResponse(
            id=registration.id,
            course_offering_id=offering.id,
            code=offering.code,
            title=offering.title,
            department_name=department.name,
            academic_year_label=period.academic_year.label,
            semester=period.semester,
        )
        for registration, offering, period, department in rows
    ]

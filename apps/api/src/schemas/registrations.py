import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class RegistrationImportPreviewRequest(BaseModel):
    academic_period_id: uuid.UUID
    file_name: str = Field(min_length=1, max_length=255)
    file_content: str = Field(min_length=1, max_length=7_000_000)
    content_encoding: Literal["utf-8", "base64"] = "utf-8"


class RegistrationImportRowResponse(BaseModel):
    row_number: int
    matric_number: str
    course_code: str
    outcome: Literal["ready", "error", "already_registered", "duplicate_in_file"]
    issue: str | None = None


class RegistrationImportPreviewResponse(BaseModel):
    id: uuid.UUID
    file_name: str
    academic_year_label: str
    semester: str
    total_rows: int
    ready_rows: int
    error_rows: int
    rows: list[RegistrationImportRowResponse]


class RegistrationImportCommitResponse(BaseModel):
    id: uuid.UUID
    status: Literal["committed"]
    created_registrations: int
    skipped_rows: int


class RegistrationImportBatchResponse(BaseModel):
    id: uuid.UUID
    file_name: str
    academic_year_label: str
    semester: str
    status: str
    total_rows: int
    ready_rows: int
    error_rows: int
    created_registrations: int
    created_at: datetime | None = None


class RegistrationOverviewStudentResponse(BaseModel):
    id: uuid.UUID
    matric_number: str | None = None
    student_name: str
    department: str | None = None
    semester_1_registrations: int
    semester_2_registrations: int
    total_credits: int


class RegistrationOverviewResponse(BaseModel):
    academic_year_label: str
    semester_filter: str
    total_registrations: int
    registered_students: int
    courses_with_registrations: int
    active_courses: int
    matching_students: int
    students: list[RegistrationOverviewStudentResponse]
    offset: int
    limit: int


class RegisteredStudentSummary(BaseModel):
    id: uuid.UUID
    matric_number: str | None = None
    student_name: str
    department: str | None = None
    registration_count: int
    course_codes: list[str]


class RegistrationPeriodSummaryResponse(BaseModel):
    academic_year_label: str
    semester: str
    total_registrations: int
    registered_students: int
    courses_with_registrations: int
    active_courses: int
    students: list[RegisteredStudentSummary]
    offset: int
    limit: int


class RegistrationCourseDetailResponse(BaseModel):
    code: str
    title: str
    department_name: str
    level: str
    credit_units: int
    registered_at: datetime | None = None


class RegistrationStudentDetailResponse(BaseModel):
    id: uuid.UUID
    matric_number: str | None = None
    student_name: str
    department: str | None = None
    faculty: str | None = None
    programme: str | None = None
    entry_academic_session: str | None = None
    programme_duration_years: int | None = None
    level_in_selected_year: str | None = None
    expected_graduation_session: str | None = None
    academic_year_label: str
    semester_1_courses: list[RegistrationCourseDetailResponse]
    semester_2_courses: list[RegistrationCourseDetailResponse]
    semester_1_credits: int
    semester_2_credits: int
    total_credits: int


class StudentCourseResponse(BaseModel):
    id: uuid.UUID
    course_offering_id: uuid.UUID
    code: str
    title: str
    department_name: str
    academic_year_label: str
    semester: str

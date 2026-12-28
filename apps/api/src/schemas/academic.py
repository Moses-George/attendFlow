import uuid
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

SemesterName = Literal["Semester 1", "Semester 2"]
OfferingStatus = Literal["active", "archived"]
AssignmentRole = Literal["Lead lecturer", "Co-lecturer", "Teaching assistant"]


class DepartmentSummary(BaseModel):
    id: uuid.UUID
    faculty_id: uuid.UUID
    name: str
    slug: str
    code: str
    description: str | None = None
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class DepartmentResponse(DepartmentSummary):
    faculty_name: str | None = None
    faculty_code: str | None = None


class FacultyResponse(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    code: str
    description: str | None = None
    is_active: bool
    department_count: int = 0
    departments: list[DepartmentSummary] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class AcademicYearCreate(BaseModel):
    label: str = Field(min_length=9, max_length=9, pattern=r"^\d{4}/\d{4}$")
    start_date: date | None = None
    end_date: date | None = None
    is_current: bool = False

    model_config = ConfigDict(str_strip_whitespace=True)

    @model_validator(mode="after")
    def validate_dates(self):
        start_year, end_year = (int(year) for year in self.label.split("/"))
        if end_year != start_year + 1:
            raise ValueError(
                "Academic year must use consecutive years (for example, 2026/2027)."
            )
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("End date must be on or after the start date.")
        return self


class AcademicYearResponse(BaseModel):
    id: uuid.UUID
    label: str
    start_date: date | None = None
    end_date: date | None = None
    is_current: bool
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class AcademicPeriodUpsert(BaseModel):
    academic_year_id: uuid.UUID
    semester: SemesterName
    start_date: date
    end_date: date
    registration_open: bool = True

    @model_validator(mode="after")
    def validate_dates(self):
        if self.end_date < self.start_date:
            raise ValueError("Teaching period end date must be on or after the start date.")
        return self


class AcademicPeriodResponse(BaseModel):
    id: uuid.UUID
    academic_year_id: uuid.UUID
    academic_year_label: str
    semester: str
    start_date: date
    end_date: date
    registration_open: bool
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class ReferenceLecturerResponse(BaseModel):
    id: uuid.UUID
    email: str
    full_name: str
    academic_title: str | None = None
    staff_number: str | None = None
    faculty: str | None = None
    faculty_id: uuid.UUID | None = None
    department: str | None = None
    department_id: uuid.UUID | None = None
    office_location: str | None = None


class ReferenceAdminResponse(BaseModel):
    id: uuid.UUID
    email: str
    full_name: str
    roles: list[str]
    staff_number: str | None = None
    job_title: str | None = None
    faculty: str | None = None
    faculty_id: uuid.UUID | None = None
    department: str | None = None
    department_id: uuid.UUID | None = None


class CourseOfferingLecturerAssignment(BaseModel):
    lecturer_id: uuid.UUID
    role: AssignmentRole = "Lead lecturer"


class CourseOfferingCreate(BaseModel):
    department_id: uuid.UUID | None = None
    academic_period_id: uuid.UUID | None = None
    code: str = Field(min_length=2, max_length=30)
    title: str = Field(min_length=2, max_length=200)
    level: str = Field(min_length=1, max_length=20)
    credit_units: int = Field(default=3, ge=1, le=12)
    lecturer_assignments: list[CourseOfferingLecturerAssignment] = Field(
        default_factory=list
    )
    lecturer_id: uuid.UUID | None = None
    assignment_role: AssignmentRole = "Lead lecturer"

    model_config = ConfigDict(str_strip_whitespace=True)

    @model_validator(mode="after")
    def validate_lecturer_assignments(self):
        if self.lecturer_assignments and self.lecturer_id is not None:
            raise ValueError("Use lecturer_assignments or lecturer_id, not both.")
        lecturer_ids = [
            assignment.lecturer_id for assignment in self.lecturer_assignments
        ]
        if len(lecturer_ids) != len(set(lecturer_ids)):
            raise ValueError("A lecturer can only be assigned once per offering.")
        roles = [assignment.role for assignment in self.lecturer_assignments]
        if len(roles) != len(set(roles)):
            raise ValueError("Each assignment role can only be used once per offering.")
        return self


class CourseOfferingUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    level: str | None = Field(default=None, min_length=1, max_length=20)
    credit_units: int | None = Field(default=None, ge=1, le=12)
    status: OfferingStatus | None = None

    model_config = ConfigDict(str_strip_whitespace=True)


class CourseOfferingAssignmentBrief(BaseModel):
    id: uuid.UUID
    lecturer_id: uuid.UUID
    lecturer_name: str
    role: str


class CourseOfferingResponse(BaseModel):
    id: uuid.UUID
    department_id: uuid.UUID
    department_name: str
    department_code: str
    faculty_id: uuid.UUID
    faculty_name: str
    academic_period_id: uuid.UUID
    academic_year_id: uuid.UUID
    academic_year_label: str
    semester: str
    code: str
    title: str
    level: str
    credit_units: int
    status: str
    assignments: list[CourseOfferingAssignmentBrief] = Field(default_factory=list)
    created_at: datetime | None = None


class LecturerAssignmentCreate(BaseModel):
    course_offering_id: uuid.UUID
    lecturer_id: uuid.UUID
    role: AssignmentRole = "Lead lecturer"
    reason: str | None = Field(default="Semester teaching allocation", max_length=500)

    model_config = ConfigDict(str_strip_whitespace=True)


class LecturerAssignmentUpdate(BaseModel):
    lecturer_id: uuid.UUID | None = None
    role: AssignmentRole | None = None
    reason: str | None = Field(default=None, max_length=500)

    model_config = ConfigDict(str_strip_whitespace=True)


class LecturerAssignmentCarryForwardRequest(BaseModel):
    course_offering_id: uuid.UUID | None = None


class LecturerAssignmentCarryForwardSkipped(BaseModel):
    course_offering_id: uuid.UUID
    course_code: str
    reason: str


class LecturerAssignmentCarryForwardResponse(BaseModel):
    academic_year_label: str
    copied_offerings: int
    copied_assignments: int
    skipped: list[LecturerAssignmentCarryForwardSkipped] = Field(default_factory=list)


class LecturerAssignmentResponse(BaseModel):
    id: uuid.UUID
    course_offering_id: uuid.UUID
    course_code: str
    course_title: str
    department_id: uuid.UUID
    department_name: str
    academic_period_id: uuid.UUID
    academic_year_label: str
    semester: str
    lecturer_id: uuid.UUID
    lecturer_name: str
    lecturer_email: str
    role: str
    reason: str | None = None
    is_active: bool
    assigned_by_name: str | None = None
    revoked_by_name: str | None = None
    revoked_at: datetime | None = None
    updated_at: datetime | None = None
    created_at: datetime | None = None


class AcademicOverviewResponse(BaseModel):
    faculties_count: int
    departments_count: int
    academic_years_count: int
    active_offerings_count: int
    faculties: list[FacultyResponse]
    academic_years: list[AcademicYearResponse]
    current_period: AcademicPeriodResponse | None = None

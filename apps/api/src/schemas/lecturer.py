from datetime import date
from uuid import UUID

from pydantic import BaseModel


class LecturerDashboardCourseResponse(BaseModel):
    id: UUID
    code: str
    title: str
    department_name: str
    level: str
    credit_units: int
    role: str
    registered_students: int
    course_registrations: int


class LecturerDashboardResponse(BaseModel):
    academic_year_label: str | None
    semester: str | None
    period_start_date: date | None
    period_end_date: date | None
    courses_count: int
    registered_students_count: int
    course_registrations_count: int
    courses: list[LecturerDashboardCourseResponse]

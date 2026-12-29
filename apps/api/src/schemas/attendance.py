import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator


SessionStatus = Literal["scheduled", "open", "closed", "finalised", "cancelled"]
AttendanceStatus = Literal["present", "absent", "not_marked"]


class AttendanceSessionCreateRequest(BaseModel):
    course_offering_id: uuid.UUID
    title: str = Field(min_length=1, max_length=200)
    starts_at: datetime
    ends_at: datetime
    room: str | None = Field(default=None, max_length=160)

    @field_validator("title")
    @classmethod
    def title_must_not_be_blank(cls, value: str) -> str:
        clean = value.strip()
        if not clean:
            raise ValueError("Session title cannot be blank.")
        return clean

    @model_validator(mode="after")
    def validate_window(self):
        if self.starts_at.tzinfo is None or self.ends_at.tzinfo is None:
            raise ValueError("Session start and end times must include a timezone.")
        if self.ends_at <= self.starts_at:
            raise ValueError("Session end time must be after its start time.")
        return self


class LecturerSessionResponse(BaseModel):
    id: uuid.UUID
    course_offering_id: uuid.UUID
    course_code: str
    course_title: str
    academic_year_label: str
    semester: str
    title: str
    starts_at: datetime
    ends_at: datetime
    room: str | None
    status: SessionStatus
    registered_count: int
    present_count: int
    absent_count: int
    can_open: bool
    current_code: str | None = None
    code_expires_at: datetime | None = None


class AttendanceRosterEntry(BaseModel):
    student_id: uuid.UUID
    student_name: str
    matric_number: str | None
    status: AttendanceStatus
    checked_in_at: datetime | None


class AttendanceRosterResponse(BaseModel):
    students: list[AttendanceRosterEntry]
    total: int
    offset: int
    limit: int


class StudentLiveSessionResponse(BaseModel):
    id: uuid.UUID
    course_offering_id: uuid.UUID
    course_code: str
    course_title: str
    lecturer_name: str
    title: str
    starts_at: datetime
    ends_at: datetime
    room: str | None
    already_checked_in: bool


class StudentAttendanceCourseResponse(BaseModel):
    course_offering_id: uuid.UUID
    course_code: str
    course_title: str
    semester: str
    academic_year_label: str
    sessions_attended: int
    sessions_finalised: int
    attendance_percentage: int | None


class StudentAttendanceRecordResponse(BaseModel):
    id: uuid.UUID
    session_id: uuid.UUID
    course_code: str
    course_title: str
    session_title: str
    academic_year_label: str
    semester: str
    status: Literal["present", "absent"]
    checked_in_at: datetime | None
    recorded_at: datetime | None


class StudentAttendanceDashboardResponse(BaseModel):
    academic_year_label: str | None
    semester: str | None
    sessions_attended: int
    sessions_finalised: int
    attendance_percentage: int | None
    live_sessions: list[StudentLiveSessionResponse]
    courses: list[StudentAttendanceCourseResponse]
    recent_records: list[StudentAttendanceRecordResponse]


class StudentAttendanceHistoryResponse(BaseModel):
    records: list[StudentAttendanceRecordResponse]
    total: int
    offset: int
    limit: int


class StudentCheckInRequest(BaseModel):
    code: str = Field(pattern=r"^\d{6}$")


class StudentCheckInResponse(BaseModel):
    session_id: uuid.UUID
    attendance_record_id: uuid.UUID
    course_code: str
    course_title: str
    checked_in_at: datetime
    already_checked_in: bool


class AttendanceSessionIdResponse(BaseModel):
    id: uuid.UUID
    status: SessionStatus

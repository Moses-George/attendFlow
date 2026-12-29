import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator

AdminRole = Literal["department_admin", "school_admin", "it_admin"]
ADMIN_ROLES: tuple[AdminRole, ...] = (
    "department_admin",
    "school_admin",
    "it_admin",
)
UserRole = Literal[
    "student",
    "lecturer",
    "department_admin",
    "school_admin",
    "it_admin",
]


def is_admin_role(role: str | None) -> bool:
    return role in ADMIN_ROLES


def has_admin_role(roles: list[str]) -> bool:
    return any(role in ADMIN_ROLES for role in roles)


ConsentType = Literal["class_code_only", "optional_face"]
StudentSetupStep = Literal["device", "consent", "camera"]
AuthNextStep = Literal["student_setup", "workspace_selection", "dashboard"]


class StudentProfileData(BaseModel):
    matric_number: str | None = Field(default=None, max_length=50)
    faculty: str | None = Field(default=None, max_length=160)
    department: str | None = Field(default=None, max_length=120)
    faculty_id: uuid.UUID | None = None
    department_id: uuid.UUID | None = None
    programme: str | None = Field(default=None, max_length=160)
    entry_academic_session: str | None = Field(
        default=None, min_length=9, max_length=9, pattern=r"^\d{4}/\d{4}$"
    )
    programme_duration_years: int | None = Field(default=None, ge=1, le=10)

    model_config = ConfigDict(from_attributes=True, str_strip_whitespace=True)

    @model_validator(mode="after")
    def validate_entry_session(self):
        if self.entry_academic_session:
            start_year, end_year = (
                int(year) for year in self.entry_academic_session.split("/")
            )
            if end_year != start_year + 1:
                raise ValueError(
                    "Entry academic session must use consecutive years (for example, 2025/2026)."
                )
        return self


class LecturerProfileData(BaseModel):
    staff_number: str | None = Field(default=None, max_length=50)
    faculty: str | None = Field(default=None, max_length=160)
    department: str | None = Field(default=None, max_length=120)
    faculty_id: uuid.UUID | None = None
    department_id: uuid.UUID | None = None
    academic_title: str | None = Field(default=None, max_length=80)
    office_location: str | None = Field(default=None, max_length=120)

    model_config = ConfigDict(from_attributes=True, str_strip_whitespace=True)


class AdminProfileData(BaseModel):
    staff_number: str | None = Field(default=None, max_length=50)
    faculty: str | None = Field(default=None, max_length=160)
    department: str | None = Field(default=None, max_length=120)
    faculty_id: uuid.UUID | None = None
    department_id: uuid.UUID | None = None
    job_title: str | None = Field(default=None, max_length=100)

    model_config = ConfigDict(from_attributes=True, str_strip_whitespace=True)


class RoleAssignmentRequest(BaseModel):
    roles: list[UserRole] = Field(min_length=1)
    student_profile: StudentProfileData | None = None
    lecturer_profile: LecturerProfileData | None = None
    admin_profile: AdminProfileData | None = None

    @model_validator(mode="after")
    def validate_profiles_match_roles(self):
        if self.student_profile is not None and "student" not in self.roles:
            raise ValueError("A student profile requires the student role.")
        if self.lecturer_profile is not None and "lecturer" not in self.roles:
            raise ValueError("A lecturer profile requires the lecturer role.")
        if self.admin_profile is not None and not has_admin_role(self.roles):
            raise ValueError("An admin profile requires an administrator role.")
        return self


class AdminUserCreate(RoleAssignmentRequest):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)
    first_name: str | None = Field(default=None, max_length=100)
    middle_name: str | None = Field(default=None, max_length=100)
    last_name: str | None = Field(default=None, max_length=100)


class UserResponse(BaseModel):
    id: uuid.UUID
    email: str
    first_name: str | None = None
    middle_name: str | None = None
    last_name: str | None = None
    student_profile: StudentProfileData | None = None
    lecturer_profile: LecturerProfileData | None = None
    admin_profile: AdminProfileData | None = None
    is_active: bool
    created_at: datetime
    roles: list[UserRole]
    active_role: UserRole | None = None
    student_setup_required: bool = False
    student_setup_step: StudentSetupStep | None = None
    device_linked: bool = False
    consent_type: ConsentType | None = None
    face_setup_completed: bool = False

    model_config = ConfigDict(from_attributes=True)


class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    user: UserResponse
    next_step: AuthNextStep


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=10, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=32, max_length=256)
    new_password: str = Field(min_length=10, max_length=128)


class WorkspaceRequest(BaseModel):
    role: UserRole


class UpdateUserRolesRequest(RoleAssignmentRequest):
    reason: str | None = Field(default=None, max_length=500)


class UpdateUserStatusRequest(BaseModel):
    is_active: bool
    reason: str | None = Field(default=None, max_length=500)


class WorkspaceResponse(BaseModel):
    user: UserResponse
    next_step: AuthNextStep


class StudentConsentRequest(BaseModel):
    consent_type: ConsentType
    consent_version: str = Field(min_length=1, max_length=40)


class WebAuthnRegistrationVerifyRequest(BaseModel):
    challenge_id: uuid.UUID
    credential: dict[str, object]
    device_name: str = Field(default="This phone", min_length=1, max_length=120)


class DeviceRecoveryRequestCreate(BaseModel):
    reason: str | None = Field(default=None, max_length=1000)


class DeviceRecoveryRequestResponse(BaseModel):
    id: uuid.UUID
    email: EmailStr
    reason: str | None
    status: Literal["pending", "approved", "rejected"]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
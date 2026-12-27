from collections.abc import Sequence

from schemas.user import (
    AdminProfileData,
    LecturerProfileData,
    StudentProfileData,
    UserRole,
    has_admin_role,
)
from models.profiles import AdminProfile, LecturerProfile, StudentProfile
from models.user import User


def sync_role_profiles(
    user: User,
    roles: Sequence[UserRole],
    *,
    student_profile: StudentProfileData | None = None,
    lecturer_profile: LecturerProfileData | None = None,
    admin_profile: AdminProfileData | None = None,
) -> None:
    if "student" in roles:
        values = (
            student_profile.model_dump(exclude_unset=True)
            if student_profile is not None
            else {}
        )
        if user.student_profile is None:
            user.student_profile = StudentProfile(**values)
        else:
            for field, value in values.items():
                setattr(user.student_profile, field, value)

    if "lecturer" in roles:
        values = (
            lecturer_profile.model_dump(exclude_unset=True)
            if lecturer_profile is not None
            else {}
        )
        if user.lecturer_profile is None:
            user.lecturer_profile = LecturerProfile(**values)
        else:
            for field, value in values.items():
                setattr(user.lecturer_profile, field, value)

    if has_admin_role(list(roles)):
        values = (
            admin_profile.model_dump(exclude_unset=True)
            if admin_profile is not None
            else {}
        )
        if user.admin_profile is None:
            user.admin_profile = AdminProfile(**values)
        else:
            for field, value in values.items():
                setattr(user.admin_profile, field, value)

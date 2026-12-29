from sqlalchemy import Column, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import relationship

from .base import BaseModel


class StudentProfile(BaseModel):
    __tablename__ = "student_profiles"
    __table_args__ = (
        UniqueConstraint("user_id", name="uq_student_profiles_user_id"),
        UniqueConstraint("matric_number", name="uq_student_profiles_matric_number"),
    )

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    matric_number = Column(String(50), nullable=True)
    faculty = Column(String(160), nullable=True)
    department = Column(String(120), nullable=True)
    faculty_id = Column(ForeignKey("faculties.id", ondelete="SET NULL"), nullable=True)
    department_id = Column(ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    programme = Column(String(160), nullable=True)
    entry_academic_session = Column(String(9), nullable=True)
    programme_duration_years = Column(Integer, nullable=True)

    user = relationship("User", back_populates="student_profile")


class LecturerProfile(BaseModel):
    __tablename__ = "lecturer_profiles"
    __table_args__ = (
        UniqueConstraint("user_id", name="uq_lecturer_profiles_user_id"),
        UniqueConstraint(
            "staff_number", name="uq_lecturer_profiles_staff_number"
        ),
    )

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    staff_number = Column(String(50), nullable=True)
    faculty = Column(String(160), nullable=True)
    department = Column(String(120), nullable=True)
    faculty_id = Column(ForeignKey("faculties.id", ondelete="SET NULL"), nullable=True)
    department_id = Column(ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    academic_title = Column(String(80), nullable=True)
    office_location = Column(String(120), nullable=True)

    user = relationship("User", back_populates="lecturer_profile")


class AdminProfile(BaseModel):
    __tablename__ = "admin_profiles"
    __table_args__ = (
        UniqueConstraint("user_id", name="uq_admin_profiles_user_id"),
        UniqueConstraint("staff_number", name="uq_admin_profiles_staff_number"),
    )

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    staff_number = Column(String(50), nullable=True)
    faculty = Column(String(160), nullable=True)
    department = Column(String(120), nullable=True)
    faculty_id = Column(ForeignKey("faculties.id", ondelete="SET NULL"), nullable=True)
    department_id = Column(ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    job_title = Column(String(100), nullable=True)

    user = relationship("User", back_populates="admin_profile")

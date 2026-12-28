from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from .base import BaseModel


class Faculty(BaseModel):
    __tablename__ = "faculties"

    name = Column(String(160), unique=True, nullable=False)
    slug = Column(String(160), unique=True, nullable=False, index=True)
    code = Column(String(20), unique=True, nullable=False)
    description = Column(String(500), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True, server_default="true")

    departments = relationship(
        "Department",
        back_populates="faculty",
        order_by="Department.name",
    )


class Department(BaseModel):
    __tablename__ = "departments"

    faculty_id = Column(
        ForeignKey("faculties.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    name = Column(String(160), unique=True, nullable=False)
    slug = Column(String(160), unique=True, nullable=False, index=True)
    code = Column(String(20), unique=True, nullable=False)
    description = Column(String(500), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True, server_default="true")

    faculty = relationship("Faculty", back_populates="departments", lazy="selectin")
    course_offerings = relationship("CourseOffering", back_populates="department")


class AcademicYear(BaseModel):
    __tablename__ = "academic_years"

    label = Column(String(30), unique=True, nullable=False)
    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)
    is_current = Column(Boolean, nullable=False, default=False, server_default="false")

    periods = relationship(
        "AcademicPeriod",
        back_populates="academic_year",
        cascade="all, delete-orphan",
        order_by="AcademicPeriod.semester",
    )


class AcademicPeriod(BaseModel):
    __tablename__ = "academic_periods"
    __table_args__ = (
        UniqueConstraint(
            "academic_year_id", "semester", name="uq_academic_periods_year_semester"
        ),
    )

    academic_year_id = Column(
        ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False, index=True
    )
    semester = Column(String(30), nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    registration_open = Column(
        Boolean, nullable=False, default=True, server_default="true"
    )
    is_active = Column(Boolean, nullable=False, default=False, server_default="false")

    academic_year = relationship(
        "AcademicYear", back_populates="periods", lazy="selectin"
    )
    course_offerings = relationship(
        "CourseOffering", back_populates="academic_period"
    )


class CourseOffering(BaseModel):
    __tablename__ = "course_offerings"
    __table_args__ = (
        UniqueConstraint(
            "code", "academic_period_id", name="uq_course_offerings_code_period"
        ),
    )

    department_id = Column(
        ForeignKey("departments.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    academic_period_id = Column(
        ForeignKey("academic_periods.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    code = Column(String(30), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    level = Column(String(20), nullable=False)
    credit_units = Column(Integer, nullable=False, default=3, server_default="3")
    status = Column(
        String(30), nullable=False, default="active", server_default="active"
    )

    department = relationship(
        "Department", back_populates="course_offerings", lazy="selectin"
    )
    academic_period = relationship(
        "AcademicPeriod", back_populates="course_offerings", lazy="selectin"
    )
    assignments = relationship(
        "LecturerAssignment",
        back_populates="course_offering",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class LecturerAssignment(BaseModel):
    __tablename__ = "lecturer_assignments"

    course_offering_id = Column(
        ForeignKey("course_offerings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    lecturer_id = Column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    role = Column(
        String(40),
        nullable=False,
        default="Lead lecturer",
        server_default="Lead lecturer",
    )
    reason = Column(String(500), nullable=True)
    assigned_by_id = Column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    is_active = Column(Boolean, nullable=False, default=True, server_default="true")
    revoked_at = Column(DateTime(timezone=True), nullable=True)
    revoked_by_id = Column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    course_offering = relationship(
        "CourseOffering", back_populates="assignments", lazy="selectin"
    )
    lecturer = relationship("User", foreign_keys=[lecturer_id], lazy="selectin")
    assigned_by = relationship("User", foreign_keys=[assigned_by_id], lazy="selectin")
    revoked_by = relationship("User", foreign_keys=[revoked_by_id], lazy="selectin")

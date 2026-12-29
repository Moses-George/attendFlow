from sqlalchemy import Column, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import relationship

from .base import BaseModel


class RegistrationImportBatch(BaseModel):
    __tablename__ = "registration_import_batches"

    academic_period_id = Column(
        ForeignKey("academic_periods.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    uploaded_by_id = Column(ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    file_name = Column(String(255), nullable=False)
    status = Column(String(20), nullable=False, default="preview", server_default="preview")
    total_rows = Column(Integer, nullable=False, default=0, server_default="0")
    ready_rows = Column(Integer, nullable=False, default=0, server_default="0")
    error_rows = Column(Integer, nullable=False, default=0, server_default="0")
    created_registrations = Column(Integer, nullable=False, default=0, server_default="0")

    academic_period = relationship("AcademicPeriod", lazy="selectin")
    rows = relationship(
        "RegistrationImportRow",
        back_populates="batch",
        cascade="all, delete-orphan",
        lazy="selectin",
        order_by="RegistrationImportRow.row_number",
    )


class RegistrationImportRow(BaseModel):
    __tablename__ = "registration_import_rows"

    batch_id = Column(
        ForeignKey("registration_import_batches.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    row_number = Column(Integer, nullable=False)
    matric_number = Column(String(50), nullable=False)
    course_code = Column(String(30), nullable=False)
    student_id = Column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    course_offering_id = Column(
        ForeignKey("course_offerings.id", ondelete="SET NULL"), nullable=True
    )
    outcome = Column(String(30), nullable=False)
    issue = Column(String(500), nullable=True)

    batch = relationship("RegistrationImportBatch", back_populates="rows")


class StudentCourseRegistration(BaseModel):
    __tablename__ = "student_course_registrations"
    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "course_offering_id",
            name="uq_student_course_registrations_student_offering",
        ),
    )

    student_id = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    course_offering_id = Column(
        ForeignKey("course_offerings.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    import_batch_id = Column(
        ForeignKey("registration_import_batches.id", ondelete="RESTRICT"),
        nullable=False,
    )

    student = relationship("User", lazy="selectin")
    course_offering = relationship("CourseOffering", lazy="selectin")
    import_batch = relationship("RegistrationImportBatch")

import uuid
from .base import BaseModel
from sqlalchemy import Boolean, Column, Integer, JSON, String
from sqlalchemy.orm import relationship


class User(BaseModel):
    __tablename__ = "users"

    email = Column(String(320), unique=True, nullable=False, index=True)
    password = Column(String(255), nullable=False)
    first_name = Column(String(100), nullable=True)
    middle_name = Column(String(100), nullable=True)
    last_name = Column(String(100), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True, server_default="true")
    roles = Column(
        JSON,
        nullable=False,
        default=lambda: ["student"],
        server_default='["student"]',
    )
    token_version = Column(Integer, nullable=False, default=0, server_default="0")
    student_profile = relationship(
        "StudentProfile",
        back_populates="user",
        cascade="all, delete-orphan",
        lazy="selectin",
        uselist=False,
    )
    lecturer_profile = relationship(
        "LecturerProfile",
        back_populates="user",
        cascade="all, delete-orphan",
        lazy="selectin",
        uselist=False,
    )
    admin_profile = relationship(
        "AdminProfile",
        back_populates="user",
        cascade="all, delete-orphan",
        lazy="selectin",
        uselist=False,
    )

from sqlalchemy import (
    BigInteger,
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    JSON,
    String,
    Text,
    UniqueConstraint,
)

from .base import BaseModel


class WebAuthnCredential(BaseModel):
    __tablename__ = "webauthn_credentials"

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    credential_id = Column(String(1024), unique=True, nullable=False)
    public_key = Column(Text, nullable=False)
    sign_count = Column(BigInteger, nullable=False, default=0)
    transports = Column(JSON, nullable=False, default=list)
    device_name = Column(String(120), nullable=False, default="This phone")


class WebAuthnChallenge(BaseModel):
    __tablename__ = "webauthn_challenges"

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    challenge = Column(String(512), nullable=False)
    purpose = Column(String(30), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)


class PasswordResetToken(BaseModel):
    __tablename__ = "password_reset_tokens"

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token_hash = Column(String(64), unique=True, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    used_at = Column(DateTime(timezone=True))


class StudentConsent(BaseModel):
    __tablename__ = "student_consents"
    __table_args__ = (UniqueConstraint("user_id", name="uq_student_consents_user"),)

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    consent_type = Column(String(32), nullable=False)
    consent_version = Column(String(40), nullable=False)
    face_setup_completed = Column(Boolean, nullable=False, default=False)


class ConsentAuditEvent(BaseModel):
    __tablename__ = "student_consent_events"

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    consent_type = Column(String(32), nullable=False)
    consent_version = Column(String(40), nullable=False)
    action = Column(String(20), nullable=False)


class DeviceRecoveryRequest(BaseModel):
    __tablename__ = "device_recovery_requests"

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    reason = Column(Text)
    status = Column(String(20), nullable=False, default="pending")
    resolved_by = Column(ForeignKey("users.id"))
    resolved_at = Column(DateTime(timezone=True))

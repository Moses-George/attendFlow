from .user import User
from .profiles import AdminProfile, LecturerProfile, StudentProfile
from .academic import (
    AcademicPeriod,
    AcademicYear,
    CourseOffering,
    Department,
    Faculty,
    LecturerAssignment,
)
from .auth import (
    ConsentAuditEvent,
    DeviceRecoveryRequest,
    PasswordResetToken,
    StudentConsent,
    WebAuthnChallenge,
    WebAuthnCredential,
)

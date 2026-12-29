from .user import User
from .admin_audit import AdminAuditEvent
from .profiles import AdminProfile, LecturerProfile, StudentProfile
from .academic import (
    AcademicPeriod,
    AcademicYear,
    CourseOffering,
    Department,
    Faculty,
    LecturerAssignment,
)
from .registrations import (
    RegistrationImportBatch,
    RegistrationImportRow,
    StudentCourseRegistration,
)
from .attendance import (
    AttendanceAuditEvent,
    AttendanceCodeAttempt,
    AttendanceRecord,
    AttendanceSession,
)
from .auth import (
    ConsentAuditEvent,
    DeviceRecoveryRequest,
    PasswordResetToken,
    StudentConsent,
    WebAuthnChallenge,
    WebAuthnCredential,
)

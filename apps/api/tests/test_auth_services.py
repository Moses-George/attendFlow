import unittest
import uuid
from datetime import UTC, datetime
from types import SimpleNamespace
from unittest.mock import AsyncMock

from fastapi import HTTPException
from fastapi.responses import Response
from pydantic import ValidationError

from core.auth import hash_password, verify_password
from models.profiles import LecturerProfile, StudentProfile
from models.user import User
from routes.admin import _enforce_department_scope, _require_admin
from routes.auth import login, select_workspace
from schemas.user import (
    AdminProfileData,
    AdminUserCreate,
    LoginRequest,
    LecturerProfileData,
    StudentProfileData,
    UserResponse,
    WorkspaceRequest,
)
from services.auth import get_student_setup_state, login_next_step
from services.profiles import sync_role_profiles


class LoginNextStepTests(unittest.TestCase):
    def test_first_time_student_is_sent_to_setup(self):
        user = SimpleNamespace(roles=["student"])

        result = login_next_step(
            user,
            {"student_setup_required": True},
            "student",
        )

        self.assertEqual(result, "student_setup")

    def test_student_with_completed_setup_goes_to_dashboard(self):
        user = SimpleNamespace(roles=["student"])

        result = login_next_step(
            user,
            {"student_setup_required": False},
            "student",
        )

        self.assertEqual(result, "dashboard")

    def test_multiple_roles_choose_workspace_before_student_setup(self):
        user = SimpleNamespace(roles=["student", "department_admin"])

        result = login_next_step(
            user,
            {"student_setup_required": True},
            None,
        )

        self.assertEqual(result, "workspace_selection")

    def test_selected_non_student_role_goes_to_its_dashboard(self):
        user = SimpleNamespace(roles=["lecturer", "school_admin"])

        result = login_next_step(
            user,
            {"student_setup_required": False},
            "school_admin",
        )

        self.assertEqual(result, "dashboard")

    def test_single_role_is_ready_for_its_dashboard(self):
        user = SimpleNamespace(roles=["lecturer"])

        result = login_next_step(
            user,
            {"student_setup_required": False},
            "lecturer",
        )

        self.assertEqual(result, "dashboard")


class StudentSetupStateTests(unittest.IsolatedAsyncioTestCase):
    async def test_unlinked_student_starts_with_device_setup(self):
        db = SimpleNamespace(scalar=AsyncMock(side_effect=[None, None]))
        user = SimpleNamespace(id="student-1", roles=["student"])

        result = await get_student_setup_state(db, user)

        self.assertEqual(result["student_setup_step"], "device")
        self.assertTrue(result["student_setup_required"])

    async def test_linked_student_without_consent_is_sent_to_consent(self):
        db = SimpleNamespace(
            scalar=AsyncMock(side_effect=[object(), None])
        )
        user = SimpleNamespace(id="student-1", roles=["student"])

        result = await get_student_setup_state(db, user)

        self.assertEqual(result["student_setup_step"], "consent")

    async def test_optional_face_choice_without_enrollment_requires_camera_step(self):
        consent = SimpleNamespace(
            consent_type="optional_face",
            face_setup_completed=False,
        )
        db = SimpleNamespace(scalar=AsyncMock(side_effect=[object(), consent]))
        user = SimpleNamespace(id="student-1", roles=["student"])

        result = await get_student_setup_state(db, user)

        self.assertEqual(result["student_setup_step"], "camera")

    async def test_non_student_does_not_query_student_setup_records(self):
        db = SimpleNamespace(scalar=AsyncMock())
        user = SimpleNamespace(id="lecturer-1", roles=["lecturer"])

        result = await get_student_setup_state(db, user)

        self.assertFalse(result["student_setup_required"])
        db.scalar.assert_not_awaited()


class RoleProfileTests(unittest.TestCase):
    def test_assigned_roles_create_and_serialize_separate_profiles(self):
        user = User(
            id=uuid.uuid4(),
            email="multi-role@example.edu",
            password="stored-password-hash",
            is_active=True,
            roles=["student", "lecturer"],
            token_version=0,
            created_at=datetime.now(UTC),
        )

        sync_role_profiles(
            user,
            user.roles,
            student_profile=StudentProfileData(
                matric_number="AF/2026/0001",
                department="Computer Science",
            ),
            lecturer_profile=LecturerProfileData(
                staff_number="LEC-1001",
                academic_title="Lecturer",
            ),
        )

        self.assertIsInstance(user.student_profile, StudentProfile)
        self.assertIsInstance(user.lecturer_profile, LecturerProfile)
        self.assertIsNone(user.admin_profile)

        response = UserResponse.model_validate(user)
        self.assertEqual(response.student_profile.matric_number, "AF/2026/0001")
        self.assertEqual(response.lecturer_profile.staff_number, "LEC-1001")
        self.assertIsNone(response.admin_profile)

    def test_student_profile_cannot_be_assigned_without_student_role(self):
        with self.assertRaises(ValidationError):
            AdminUserCreate(
                email="lecturer@example.edu",
                password="A-long-password-123",
                roles=["lecturer"],
                student_profile=StudentProfileData(matric_number="AF/2026/0001"),
            )

    def test_admin_profile_is_accepted_for_all_three_admin_roles(self):
        for role in ("department_admin", "school_admin", "it_admin"):
            payload = AdminUserCreate(
                email=f"{role}@example.edu",
                password="A-long-password-123",
                roles=[role],
                admin_profile=AdminProfileData(
                    department="Computer Science",
                    job_title=role,
                ),
            )
            self.assertEqual(payload.roles, [role])

    def test_admin_role_authorization_and_department_scope(self):
        dept_admin = SimpleNamespace(
            roles=["department_admin"],
            admin_profile=SimpleNamespace(department="Computer Science"),
        )
        dept_req = SimpleNamespace(state=SimpleNamespace(active_role="department_admin"))
        school_admin = SimpleNamespace(roles=["school_admin"], admin_profile=None)
        school_req = SimpleNamespace(state=SimpleNamespace(active_role="school_admin"))
        it_admin = SimpleNamespace(roles=["it_admin"], admin_profile=None)
        it_req = SimpleNamespace(state=SimpleNamespace(active_role="it_admin"))

        self.assertEqual(_require_admin(school_req, school_admin, ("school_admin",)), "school_admin")
        with self.assertRaises(HTTPException) as dept_err:
            _require_admin(dept_req, dept_admin, ("school_admin",))
        self.assertEqual(dept_err.exception.status_code, 403)
        with self.assertRaises(HTTPException) as it_err:
            _require_admin(it_req, it_admin, ("school_admin",))
        self.assertEqual(it_err.exception.status_code, 403)

        _enforce_department_scope("department_admin", dept_admin, "Computer Science")
        with self.assertRaises(HTTPException) as scope_err:
            _enforce_department_scope("department_admin", dept_admin, "Physics")
        self.assertEqual(scope_err.exception.status_code, 403)


class LoginEndpointTests(unittest.IsolatedAsyncioTestCase):
    async def test_login_sets_http_only_cookie_and_routes_first_time_student(self):
        user = User(
            id=uuid.uuid4(),
            email="student@example.edu",
            password=hash_password("A-long-password-123"),
            first_name="Alex",
            middle_name="Morgan",
            last_name="Student",
            is_active=True,
            roles=["student"],
            token_version=0,
            created_at=datetime.now(UTC),
        )
        query_result = SimpleNamespace(scalar_one_or_none=lambda: user)
        db = SimpleNamespace(
            execute=AsyncMock(return_value=query_result),
            scalar=AsyncMock(side_effect=[None, None]),
        )
        response = Response()

        result = await login(
            LoginRequest(
                email="student@example.edu",
                password="A-long-password-123",
            ),
            response,
            db,
        )

        self.assertEqual(result.next_step, "student_setup")
        self.assertEqual(result.user.active_role, "student")
        self.assertEqual(result.user.student_setup_step, "device")
        self.assertEqual(result.user.first_name, "Alex")
        self.assertEqual(result.user.middle_name, "Morgan")
        self.assertEqual(result.user.last_name, "Student")
        self.assertIn("httponly", response.headers["set-cookie"].lower())
        self.assertNotIn("access_token", result.model_dump())

    async def test_invalid_credentials_return_unauthorized(self):
        db = SimpleNamespace(
            execute=AsyncMock(
                return_value=SimpleNamespace(scalar_one_or_none=lambda: None)
            ),
            scalar=AsyncMock(),
        )

        with self.assertRaises(HTTPException) as caught:
            await login(
                LoginRequest(
                    email="missing@example.edu",
                    password="A-long-password-123",
                ),
                Response(),
                db,
            )

        self.assertEqual(caught.exception.status_code, 401)

    async def test_workspace_selection_rejects_unassigned_role(self):
        with self.assertRaises(HTTPException) as caught:
            await select_workspace(
                WorkspaceRequest(role="school_admin"),
                Response(),
                SimpleNamespace(roles=["student"]),
                SimpleNamespace(),
            )

        self.assertEqual(caught.exception.status_code, 403)


class PasswordHashTests(unittest.TestCase):
    def test_hash_verifies_only_the_original_password(self):
        stored_hash = hash_password("A-long-password-123")

        self.assertTrue(verify_password("A-long-password-123", stored_hash))
        self.assertFalse(verify_password("a-different-password", stored_hash))


if __name__ == "__main__":
    unittest.main()

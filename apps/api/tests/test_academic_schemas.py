import unittest
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock

from fastapi import HTTPException, Request
from pydantic import ValidationError

from routes.academic import (
    _copy_previous_period_offerings,
    carry_forward_lecturer_assignments,
    create_lecturer_assignment,
    get_academic_overview,
    update_lecturer_assignment,
)
from schemas.academic import (
    AcademicYearCreate,
    CourseOfferingCreate,
    LecturerAssignmentCarryForwardRequest,
    LecturerAssignmentCreate,
    LecturerAssignmentUpdate,
)
from schemas.user import StudentProfileData


def admin_request() -> Request:
    return Request(
        {
            "type": "http",
            "http_version": "1.1",
            "method": "POST",
            "scheme": "http",
            "path": "/",
            "raw_path": b"/",
            "query_string": b"",
            "headers": [],
            "client": ("127.0.0.1", 1),
            "server": ("test", 80),
            "state": {"active_role": "school_admin"},
        }
    )


class CourseOfferingCreateTests(unittest.TestCase):
    def test_accepts_multiple_role_specific_lecturer_assignments(self):
        lead_id = uuid.uuid4()
        assistant_id = uuid.uuid4()

        offering = CourseOfferingCreate(
            code="CSC 409",
            title="Distributed Systems",
            level="400",
            lecturer_assignments=[
                {"lecturer_id": lead_id, "role": "Lead lecturer"},
                {"lecturer_id": assistant_id, "role": "Teaching assistant"},
            ],
        )

        self.assertEqual(len(offering.lecturer_assignments), 2)
        self.assertEqual(offering.lecturer_assignments[1].role, "Teaching assistant")

    def test_rejects_duplicate_lecturer_assignments(self):
        lecturer_id = uuid.uuid4()

        with self.assertRaises(ValidationError):
            CourseOfferingCreate(
                code="CSC 409",
                title="Distributed Systems",
                level="400",
                lecturer_assignments=[
                    {"lecturer_id": lecturer_id},
                    {"lecturer_id": lecturer_id, "role": "Co-lecturer"},
                ],
            )

    def test_rejects_duplicate_assignment_roles(self):
        with self.assertRaises(ValidationError):
            CourseOfferingCreate(
                code="CSC 409",
                title="Distributed Systems",
                level="400",
                lecturer_assignments=[
                    {"lecturer_id": uuid.uuid4(), "role": "Lead lecturer"},
                    {"lecturer_id": uuid.uuid4(), "role": "Lead lecturer"},
                ],
            )

    def test_keeps_legacy_single_lecturer_fields_supported(self):
        lecturer_id = uuid.uuid4()

        offering = CourseOfferingCreate(
            code="CSC 409",
            title="Distributed Systems",
            level="400",
            lecturer_id=lecturer_id,
            assignment_role="Co-lecturer",
        )

        self.assertEqual(offering.lecturer_id, lecturer_id)
        self.assertEqual(offering.assignment_role, "Co-lecturer")


class AcademicYearCreateTests(unittest.TestCase):
    def test_requires_consecutive_year_label(self):
        with self.assertRaises(ValidationError):
            AcademicYearCreate(label="2026/2028")

    def test_accepts_standard_academic_year_label(self):
        year = AcademicYearCreate(label=" 2026/2027 ")

        self.assertEqual(year.label, "2026/2027")

    def test_student_profile_requires_consecutive_entry_session_years(self):
        profile = StudentProfileData(
            entry_academic_session="2025/2026",
            programme_duration_years=4,
        )
        self.assertEqual(profile.entry_academic_session, "2025/2026")
        self.assertEqual(profile.programme_duration_years, 4)

        with self.assertRaises(ValidationError):
            StudentProfileData(entry_academic_session="2025/2027")


class AcademicOverviewTests(unittest.IsolatedAsyncioTestCase):
    async def test_active_offering_count_is_limited_to_current_period(self):
        period_id = uuid.uuid4()
        current_period = SimpleNamespace(
            id=period_id,
            academic_year_id=uuid.uuid4(),
            academic_year=SimpleNamespace(label="2026/2027"),
            semester="Semester 2",
            start_date="2027-01-01",
            end_date="2027-06-30",
            registration_open=True,
            is_active=True,
        )
        db = SimpleNamespace(
            scalars=AsyncMock(
                side_effect=[
                    SimpleNamespace(all=lambda: []),
                    SimpleNamespace(all=lambda: []),
                ]
            ),
            scalar=AsyncMock(side_effect=[current_period, 67]),
        )

        overview = await get_academic_overview(
            admin_request(),
            SimpleNamespace(roles=["school_admin"]),
            db,
        )

        count_query = db.scalar.await_args_list[-1].args[0]
        compiled_query = str(count_query.compile())
        self.assertIn("course_offerings.academic_period_id", compiled_query)
        self.assertIn(period_id, count_query.compile().params.values())
        self.assertEqual(overview.active_offerings_count, 67)


class PeriodOfferingCarryForwardTests(unittest.IsolatedAsyncioTestCase):
    async def test_copies_active_courses_from_same_semester_without_assignments(self):
        target_year = SimpleNamespace(
            id=uuid.uuid4(),
            label="2026/2027",
        )
        previous_year = SimpleNamespace(id=uuid.uuid4(), label="2025/2026")
        previous_period = SimpleNamespace(id=uuid.uuid4(), semester="Semester 2")
        existing_offering = SimpleNamespace(
            department_id=uuid.uuid4(),
            code="CSC 409",
            title="Distributed Systems",
            level="400",
            credit_units=3,
            status="active",
        )
        db = SimpleNamespace(
            get=AsyncMock(return_value=target_year),
            scalar=AsyncMock(side_effect=[previous_year, previous_period]),
            scalars=AsyncMock(
                return_value=SimpleNamespace(all=lambda: [existing_offering])
            ),
            add=Mock(),
        )
        target_period = SimpleNamespace(
            id=uuid.uuid4(),
            academic_year_id=target_year.id,
            semester="Semester 2",
        )

        await _copy_previous_period_offerings(db, target_period)

        carried = db.add.call_args.args[0]
        self.assertEqual(carried.academic_period_id, target_period.id)
        self.assertEqual(carried.department_id, existing_offering.department_id)
        self.assertEqual(carried.code, existing_offering.code)
        self.assertEqual(carried.title, existing_offering.title)
        self.assertEqual(carried.level, existing_offering.level)
        self.assertEqual(carried.credit_units, existing_offering.credit_units)
        self.assertEqual(carried.status, "active")
        self.assertEqual(carried.assignments, [])


class LecturerAssignmentCarryForwardTests(unittest.IsolatedAsyncioTestCase):
    async def test_copies_matching_previous_session_assignment(self):
        offering_id = uuid.uuid4()
        lecturer_id = uuid.uuid4()
        current_year = SimpleNamespace(id=uuid.uuid4(), label="2026/2027")
        previous_year = SimpleNamespace(id=uuid.uuid4(), label="2025/2026")
        previous_period = SimpleNamespace(
            id=uuid.uuid4(),
            semester="Semester 2",
            academic_year=previous_year,
        )
        current_offering = SimpleNamespace(
            id=offering_id,
            code="CSC 408",
            department_id=uuid.uuid4(),
            academic_period=SimpleNamespace(semester="Semester 2"),
            assignments=[],
        )
        previous_assignment = SimpleNamespace(
            lecturer_id=lecturer_id,
            role="Lead lecturer",
            is_active=True,
            lecturer=SimpleNamespace(
                is_active=True,
                roles=["lecturer"],
            ),
        )
        previous_offering = SimpleNamespace(assignments=[previous_assignment])
        db = SimpleNamespace(
            scalar=AsyncMock(
                side_effect=[
                    current_year,
                    previous_year,
                    previous_period,
                    previous_offering,
                ]
            ),
            scalars=AsyncMock(
                return_value=SimpleNamespace(all=lambda: [current_offering])
            ),
            add=Mock(),
            commit=AsyncMock(),
        )

        result = await carry_forward_lecturer_assignments(
            LecturerAssignmentCarryForwardRequest(course_offering_id=offering_id),
            admin_request(),
            SimpleNamespace(id=uuid.uuid4(), roles=["school_admin"]),
            db,
        )

        self.assertEqual(result.copied_offerings, 1)
        self.assertEqual(result.copied_assignments, 1)
        self.assertEqual(result.skipped, [])
        copied = db.add.call_args.args[0]
        self.assertEqual(copied.course_offering_id, offering_id)
        self.assertEqual(copied.lecturer_id, lecturer_id)
        self.assertEqual(copied.role, "Lead lecturer")
        self.assertIn("2025/2026", copied.reason)
        db.commit.assert_awaited_once()


class LecturerAssignmentRoleTests(unittest.IsolatedAsyncioTestCase):
    async def test_create_rejects_role_already_used_for_offering(self):
        offering = SimpleNamespace(id=uuid.uuid4(), department_id=uuid.uuid4())
        lecturer_id = uuid.uuid4()
        db = SimpleNamespace(
            scalar=AsyncMock(side_effect=[offering, None, uuid.uuid4()]),
            get=AsyncMock(return_value=SimpleNamespace(id=lecturer_id, roles=["lecturer"])),
        )

        with self.assertRaises(HTTPException) as error:
            await create_lecturer_assignment(
                payload=LecturerAssignmentCreate(
                    course_offering_id=offering.id,
                    lecturer_id=lecturer_id,
                    role="Lead lecturer",
                ),
                request=admin_request(),
                current_user=SimpleNamespace(id=uuid.uuid4(), roles=["school_admin"]),
                db=db,
            )

        self.assertEqual(error.exception.status_code, 409)

    async def test_update_rejects_role_already_used_for_offering(self):
        assignment = SimpleNamespace(
            id=uuid.uuid4(),
            course_offering_id=uuid.uuid4(),
            course_offering=SimpleNamespace(department_id=uuid.uuid4()),
            role="Co-lecturer",
        )
        db = SimpleNamespace(
            scalar=AsyncMock(
                side_effect=[
                    assignment,
                    assignment.course_offering_id,
                    uuid.uuid4(),
                ]
            )
        )

        with self.assertRaises(HTTPException) as error:
            await update_lecturer_assignment(
                assignment_id=assignment.id,
                payload=LecturerAssignmentUpdate(role="Lead lecturer"),
                request=admin_request(),
                current_user=SimpleNamespace(id=uuid.uuid4(), roles=["school_admin"]),
                db=db,
            )

        self.assertEqual(error.exception.status_code, 409)


if __name__ == "__main__":
    unittest.main()

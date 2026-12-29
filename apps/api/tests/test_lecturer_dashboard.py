import unittest
import uuid
from datetime import date
from types import SimpleNamespace
from unittest.mock import AsyncMock

from fastapi import HTTPException, Request

from routes.lecturer import get_lecturer_dashboard


def lecturer_request(active_role: str = "lecturer") -> Request:
    return Request(
        {
            "type": "http",
            "http_version": "1.1",
            "method": "GET",
            "scheme": "http",
            "path": "/api/lecturers/dashboard",
            "raw_path": b"/api/lecturers/dashboard",
            "query_string": b"",
            "headers": [],
            "client": ("127.0.0.1", 1),
            "server": ("test", 80),
            "state": {"active_role": active_role},
        }
    )


class LecturerDashboardTests(unittest.IsolatedAsyncioTestCase):
    async def test_dashboard_returns_only_assigned_courses_for_active_period(self):
        lecturer_id = uuid.uuid4()
        period_id = uuid.uuid4()
        offering_id = uuid.uuid4()
        offering = SimpleNamespace(
            id=offering_id,
            academic_period_id=period_id,
            code="CSC 401",
            title="Artificial Intelligence",
            level="400 level",
            credit_units=3,
        )
        period = SimpleNamespace(
            id=period_id,
            semester="Semester 2",
            start_date=date(2027, 1, 10),
            end_date=date(2027, 5, 20),
            academic_year=SimpleNamespace(label="2026/2027"),
        )
        db = SimpleNamespace(
            scalar=AsyncMock(side_effect=[period, 2]),
            execute=AsyncMock(
                side_effect=[
                    SimpleNamespace(all=lambda: [(offering, "Computer Science", "Lead lecturer")]),
                    SimpleNamespace(all=lambda: [(offering_id, 2, 2)]),
                ]
            ),
        )

        result = await get_lecturer_dashboard(
            request=lecturer_request(),
            current_user=SimpleNamespace(id=lecturer_id, roles=["lecturer"]),
            db=db,
        )

        self.assertEqual(result.academic_year_label, "2026/2027")
        self.assertEqual(result.semester, "Semester 2")
        self.assertEqual(result.courses_count, 1)
        self.assertEqual(result.registered_students_count, 2)
        self.assertEqual(result.course_registrations_count, 2)
        self.assertEqual(result.courses[0].code, "CSC 401")
        self.assertEqual(result.courses[0].role, "Lead lecturer")
        self.assertEqual(result.courses[0].registered_students, 2)

    async def test_dashboard_requires_the_lecturer_workspace(self):
        db = SimpleNamespace(scalar=AsyncMock())

        with self.assertRaises(HTTPException) as raised:
            await get_lecturer_dashboard(
                request=lecturer_request("student"),
                current_user=SimpleNamespace(id=uuid.uuid4(), roles=["lecturer", "student"]),
                db=db,
            )

        self.assertEqual(raised.exception.status_code, 403)
        db.scalar.assert_not_awaited()


if __name__ == "__main__":
    unittest.main()

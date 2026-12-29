import unittest
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock

from fastapi import Request

from routes.registration_overview import (
    _academic_level_and_graduation,
    get_registration_overview,
)
from services.admin_audit import (
    clear_admin_audit_pending,
    mark_admin_audit_committed,
    record_admin_audit_event,
)


def admin_request() -> Request:
    return Request(
        {
            "type": "http",
            "http_version": "1.1",
            "method": "GET",
            "scheme": "http",
            "path": "/api/admin/registrations/overview",
            "raw_path": b"/api/admin/registrations/overview",
            "query_string": b"",
            "headers": [],
            "client": ("127.0.0.1", 1),
            "server": ("test", 80),
            "state": {"active_role": "school_admin"},
        }
    )


class RegistrationOverviewTests(unittest.IsolatedAsyncioTestCase):
    async def test_semester_filter_and_student_rows_keep_both_semester_totals(self):
        academic_year_id = uuid.uuid4()
        semester_1_id = uuid.uuid4()
        semester_2_id = uuid.uuid4()
        student_id = uuid.uuid4()
        academic_year = SimpleNamespace(id=academic_year_id, label="2026/2027")
        periods = [
            SimpleNamespace(id=semester_1_id, semester="Semester 1"),
            SimpleNamespace(id=semester_2_id, semester="Semester 2"),
        ]
        student_row = SimpleNamespace(
            student_id=student_id,
            matric_number="CSC/2024/0001",
            first_name="Ada",
            middle_name=None,
            last_name="Student",
            department="Computer Science",
        )
        db = SimpleNamespace(
            get=AsyncMock(return_value=academic_year),
            scalars=AsyncMock(return_value=SimpleNamespace(all=lambda: periods)),
            scalar=AsyncMock(side_effect=[4, 1]),
            execute=AsyncMock(
                side_effect=[
                    SimpleNamespace(one=lambda: (1, 1, 1)),
                    SimpleNamespace(all=lambda: [student_row]),
                    SimpleNamespace(
                        all=lambda: [
                            (student_id, "Semester 1", 3),
                            (student_id, "Semester 2", 6),
                        ]
                    ),
                ]
            ),
        )

        result = await get_registration_overview(
            request=admin_request(),
            academic_year_id=academic_year_id,
            semester="Semester 1",
            search=None,
            offset=0,
            limit=10,
            current_user=SimpleNamespace(id=uuid.uuid4(), roles=["school_admin"]),
            db=db,
        )

        summary_query = db.execute.await_args_list[0].args[0]
        self.assertIn(
            semester_1_id,
            summary_query.compile().params["academic_period_id_1"],
        )
        self.assertNotIn(
            semester_2_id,
            summary_query.compile().params["academic_period_id_1"],
        )
        self.assertEqual(result.total_registrations, 1)
        self.assertEqual(result.matching_students, 1)
        self.assertEqual(result.students[0].semester_1_registrations, 1)
        self.assertEqual(result.students[0].semester_2_registrations, 1)
        self.assertEqual(result.students[0].total_credits, 9)

    def test_academic_standing_is_derived_from_entry_session_and_duration(self):
        self.assertEqual(
            _academic_level_and_graduation("2024/2025", 4, "2026/2027"),
            ("300 level", "2028/2029"),
        )
        self.assertEqual(
            _academic_level_and_graduation("not-a-session", 4, "2026/2027"),
            (None, None),
        )


class AdminAuditServiceTests(unittest.TestCase):
    def test_event_is_added_once_and_only_marked_recorded_after_commit(self):
        context = {
            "actor_id": uuid.uuid4(),
            "actor_name": "Ada Admin",
            "actor_email": "ada@example.test",
            "actor_role": "school_admin",
            "method": "POST",
            "action": "create_course",
            "resource": "/api/academic/offerings",
            "target_id": None,
        }
        session = SimpleNamespace(info={"admin_audit_context": context}, added=[])
        session.add = session.added.append

        record_admin_audit_event(session)
        record_admin_audit_event(session)

        self.assertEqual(len(session.added), 1)
        self.assertFalse(session.info.get("admin_audit_recorded", False))
        mark_admin_audit_committed(session)
        record_admin_audit_event(session)
        self.assertEqual(len(session.added), 1)
        self.assertTrue(session.info["admin_audit_recorded"])

    def test_rollback_clears_pending_event(self):
        session = SimpleNamespace(info={"admin_audit_pending": True})

        clear_admin_audit_pending(session)

        self.assertNotIn("admin_audit_pending", session.info)


if __name__ == "__main__":
    unittest.main()

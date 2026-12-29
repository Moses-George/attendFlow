import unittest
import uuid
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock, patch

from fastapi import HTTPException, Request
from pydantic import ValidationError

from routes.attendance import _transition_session, check_in_to_session
from schemas.attendance import AttendanceSessionCreateRequest
from services.attendance_codes import current_code, verify_code


def workspace_request(role: str) -> Request:
    return Request(
        {
            "type": "http",
            "http_version": "1.1",
            "method": "POST",
            "scheme": "http",
            "path": "/api/attendance",
            "raw_path": b"/api/attendance",
            "query_string": b"",
            "headers": [],
            "client": ("127.0.0.1", 1),
            "server": ("test", 80),
            "state": {"active_role": role},
        }
    )


class AttendanceCodeTests(unittest.TestCase):
    def test_code_uses_six_digits_and_accepts_current_and_previous_windows(self):
        instant = datetime(2026, 12, 29, 10, 0, 7, tzinfo=UTC)
        session_id = uuid.uuid4()
        code, expires_at = current_code(session_id, instant)

        self.assertRegex(code, r"^\d{6}$")
        self.assertEqual(expires_at, datetime(2026, 12, 29, 10, 0, 20, tzinfo=UTC))
        self.assertTrue(verify_code(session_id, code, instant))

        previous_code = current_code(
            session_id,
            datetime(2026, 12, 29, 10, 0, 1, tzinfo=UTC),
        )[0]
        self.assertTrue(
            verify_code(
                session_id,
                previous_code,
                datetime(2026, 12, 29, 10, 0, 25, tzinfo=UTC),
            )
        )
        self.assertFalse(verify_code(session_id, "12345x", instant))

    def test_session_window_requires_timezone_and_positive_duration(self):
        offering_id = uuid.uuid4()
        start = datetime(2026, 12, 29, 10, 0, tzinfo=UTC)
        with self.assertRaises(ValidationError):
            AttendanceSessionCreateRequest(
                course_offering_id=offering_id,
                title="Lecture",
                starts_at=start.replace(tzinfo=None),
                ends_at=start + timedelta(minutes=10),
            )
        with self.assertRaises(ValidationError):
            AttendanceSessionCreateRequest(
                course_offering_id=offering_id,
                title="Lecture",
                starts_at=start,
                ends_at=start,
            )
        with self.assertRaises(ValidationError):
            AttendanceSessionCreateRequest(
                course_offering_id=offering_id,
                title="   ",
                starts_at=start,
                ends_at=start + timedelta(minutes=10),
            )


class AttendanceSessionLifecycleTests(unittest.IsolatedAsyncioTestCase):
    async def test_open_requires_explicit_action_and_scheduled_time(self):
        session = SimpleNamespace(
            id=uuid.uuid4(),
            status="scheduled",
            starts_at=datetime.now(UTC) - timedelta(seconds=1),
            ends_at=datetime.now(UTC) + timedelta(minutes=10),
        )
        row = (session, SimpleNamespace(), SimpleNamespace(), SimpleNamespace())
        db = SimpleNamespace(
            execute=AsyncMock(return_value=SimpleNamespace(first=lambda: row)),
            add=lambda _: None,
            commit=AsyncMock(),
        )

        result = await _transition_session(
            session_id=session.id,
            request=workspace_request("lecturer"),
            current_user=SimpleNamespace(id=uuid.uuid4(), roles=["lecturer"]),
            db=db,
            action="open",
        )

        self.assertEqual(result.status, "open")
        db.commit.assert_awaited_once()

    async def test_scheduled_session_cannot_open_early(self):
        session = SimpleNamespace(
            id=uuid.uuid4(),
            status="scheduled",
            starts_at=datetime.now(UTC) + timedelta(minutes=1),
            ends_at=datetime.now(UTC) + timedelta(minutes=10),
        )
        row = (session, SimpleNamespace(), SimpleNamespace(), SimpleNamespace())
        db = SimpleNamespace(
            execute=AsyncMock(return_value=SimpleNamespace(first=lambda: row)),
            add=lambda _: None,
            commit=AsyncMock(),
        )

        with self.assertRaises(HTTPException) as raised:
            await _transition_session(
                session_id=session.id,
                request=workspace_request("lecturer"),
                current_user=SimpleNamespace(id=uuid.uuid4(), roles=["lecturer"]),
                db=db,
                action="open",
            )

        self.assertEqual(raised.exception.status_code, 409)
        db.commit.assert_not_awaited()

    async def test_student_checkin_rejects_unregistered_student(self):
        session = SimpleNamespace(id=uuid.uuid4())
        offering = SimpleNamespace(id=uuid.uuid4())
        db = SimpleNamespace(
            execute=AsyncMock(
                return_value=SimpleNamespace(first=lambda: (session, offering))
            ),
            scalar=AsyncMock(return_value=None),
        )

        with self.assertRaises(HTTPException) as raised:
            await check_in_to_session(
                session_id=session.id,
                payload=SimpleNamespace(code="123456"),
                request=workspace_request("student"),
                current_user=SimpleNamespace(id=uuid.uuid4(), roles=["student"]),
                db=db,
            )

        self.assertEqual(raised.exception.status_code, 403)
        db.scalar.assert_awaited_once()

    async def test_invalid_code_is_recorded_without_persisting_the_submitted_value(self):
        session = SimpleNamespace(
            id=uuid.uuid4(),
            status="open",
            starts_at=datetime.now(UTC) - timedelta(minutes=1),
            ends_at=datetime.now(UTC) + timedelta(minutes=10),
        )
        offering = SimpleNamespace(id=uuid.uuid4(), code="CSC 401", title="AI")
        db = SimpleNamespace(
            execute=AsyncMock(
                return_value=SimpleNamespace(first=lambda: (session, offering))
            ),
            scalar=AsyncMock(side_effect=[uuid.uuid4(), None, 0]),
            add=Mock(),
            commit=AsyncMock(),
        )

        with patch("routes.attendance.verify_code", return_value=False):
            with self.assertRaises(HTTPException) as raised:
                await check_in_to_session(
                    session_id=session.id,
                    payload=SimpleNamespace(code="123456"),
                    request=workspace_request("student"),
                    current_user=SimpleNamespace(id=uuid.uuid4(), roles=["student"]),
                    db=db,
                )

        self.assertEqual(raised.exception.status_code, 400)
        failed_attempt = db.add.call_args.args[0]
        self.assertFalse(failed_attempt.accepted)
        self.assertFalse(hasattr(failed_attempt, "code"))
        db.commit.assert_awaited_once()

    async def test_finalising_creates_absent_records_for_unmarked_registered_students(self):
        session_id = uuid.uuid4()
        first_student = uuid.uuid4()
        second_student = uuid.uuid4()
        offering_id = uuid.uuid4()
        session = SimpleNamespace(
            id=session_id,
            course_offering_id=offering_id,
            status="closed",
        )
        row = (session, SimpleNamespace(), SimpleNamespace(), SimpleNamespace())
        inserted_records = []
        db = SimpleNamespace(
            execute=AsyncMock(return_value=SimpleNamespace(first=lambda: row)),
            scalars=AsyncMock(
                side_effect=[
                    SimpleNamespace(all=lambda: [first_student, second_student]),
                    SimpleNamespace(all=lambda: [first_student]),
                ]
            ),
            add=Mock(),
            add_all=Mock(side_effect=lambda records: inserted_records.extend(records)),
            commit=AsyncMock(),
        )

        result = await _transition_session(
            session_id=session_id,
            request=workspace_request("lecturer"),
            current_user=SimpleNamespace(id=uuid.uuid4(), roles=["lecturer"]),
            db=db,
            action="finalise",
        )

        self.assertEqual(result.status, "finalised")
        self.assertEqual(len(inserted_records), 1)
        self.assertEqual(inserted_records[0].student_id, second_student)
        self.assertEqual(inserted_records[0].status, "absent")
        db.commit.assert_awaited_once()


if __name__ == "__main__":
    unittest.main()

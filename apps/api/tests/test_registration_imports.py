import base64
from io import BytesIO
import unittest
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock

from fastapi import Request
from openpyxl import Workbook

from routes.registrations import (
    commit_registration_import,
    _parse_registration_file,
    get_registration_period_summary,
    preview_registration_import,
)
from schemas.registrations import RegistrationImportPreviewRequest


def admin_request(active_role: str = "school_admin") -> Request:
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
            "state": {"active_role": active_role},
        }
    )


class RegistrationImportPreviewTests(unittest.IsolatedAsyncioTestCase):
    async def test_period_summary_reports_student_course_counts_and_course_codes(self):
        period_id = uuid.uuid4()
        student_id = uuid.uuid4()
        department_id = uuid.uuid4()
        period = SimpleNamespace(
            id=period_id,
            academic_year=SimpleNamespace(label="2026/2027"),
            semester="Semester 1",
        )
        student_row = SimpleNamespace(
            student_id=student_id,
            matric_number="CSC/2024/0002",
            first_name="Ada",
            middle_name=None,
            last_name="Student",
            department="Computer Science",
            registration_count=2,
        )
        db = SimpleNamespace(
            scalar=AsyncMock(side_effect=[period, 4]),
            execute=AsyncMock(
                side_effect=[
                    SimpleNamespace(one=lambda: (2, 1, 2)),
                    SimpleNamespace(all=lambda: [student_row]),
                    SimpleNamespace(
                        all=lambda: [
                            (student_id, "CSC 301"),
                            (student_id, "CSC 302"),
                        ]
                    ),
                ]
            ),
        )

        result = await get_registration_period_summary(
            request=admin_request("department_admin"),
            academic_period_id=period_id,
            offset=0,
            limit=10,
            current_user=SimpleNamespace(
                id=uuid.uuid4(),
                roles=["department_admin"],
                admin_profile=SimpleNamespace(department_id=department_id),
            ),
            db=db,
        )

        self.assertEqual(result.total_registrations, 2)
        self.assertEqual(result.registered_students, 1)
        self.assertEqual(result.courses_with_registrations, 2)
        self.assertEqual(result.active_courses, 4)
        self.assertEqual(result.students[0].student_name, "Ada Student")
        self.assertEqual(result.students[0].course_codes, ["CSC 301", "CSC 302"])
        self.assertTrue(
            all(
                "course_offerings.department_id" in str(call.args[0])
                for call in db.execute.await_args_list
            )
        )

    async def test_preview_stages_valid_rows_and_reports_unknown_students_and_courses(self):
        period_id = uuid.uuid4()
        student_id = uuid.uuid4()
        offering_id = uuid.uuid4()
        period = SimpleNamespace(
            id=period_id,
            academic_year=SimpleNamespace(label="2026/2027"),
            semester="Semester 1",
        )
        student = SimpleNamespace(
            id=student_id,
            is_active=True,
            roles=["student"],
            student_profile=SimpleNamespace(matric_number="CSC/2024/0001"),
        )
        offering = SimpleNamespace(
            id=offering_id,
            code="CSC 401",
            academic_period_id=period_id,
            status="active",
        )
        db = SimpleNamespace(
            scalar=AsyncMock(return_value=period),
            scalars=AsyncMock(
                side_effect=[
                    SimpleNamespace(all=lambda: [student]),
                    SimpleNamespace(all=lambda: [offering]),
                    SimpleNamespace(all=lambda: [offering]),
                ]
            ),
            execute=AsyncMock(return_value=SimpleNamespace(all=lambda: [])),
            add=Mock(),
            commit=AsyncMock(),
            refresh=AsyncMock(),
        )
        user = SimpleNamespace(id=uuid.uuid4(), roles=["school_admin"])
        payload = RegistrationImportPreviewRequest(
            academic_period_id=period_id,
            file_name="registrations.csv",
            file_content=(
                "Matric number,Course code\n"
                "CSC/2024/0001,CSC 401\n"
                "UNKNOWN,CSC 401\n"
                "CSC/2024/0001,CSC 999\n"
            ),
            content_encoding="utf-8",
        )

        result = await preview_registration_import(
            payload,
            admin_request(),
            user,
            db,
        )

        self.assertEqual(result.total_rows, 3)
        self.assertEqual(result.ready_rows, 1)
        self.assertEqual(result.error_rows, 2)
        self.assertEqual(
            [row.outcome for row in result.rows],
            ["ready", "error", "error"],
        )
        batch = db.add.call_args.args[0]
        self.assertEqual(batch.rows[0].student_id, student_id)
        self.assertEqual(batch.rows[0].course_offering_id, offering_id)
        self.assertIsNotNone(batch.rows[1].issue)
        self.assertIsNotNone(batch.rows[2].issue)

    def test_xlsx_parser_reads_registration_rows_from_active_sheet(self):
        workbook = Workbook()
        worksheet = workbook.active
        worksheet.append(["Matric number", "Course code", "Student name"])
        worksheet.append(["CSC/2024/0001", "CSC 401", "Ada Student"])
        worksheet.append(["CSC/2024/0002", "CSC 403", "Ben Student"])
        workbook.create_sheet("Unselected").append(["Unrelated", "Worksheet"])
        file_buffer = BytesIO()
        workbook.save(file_buffer)
        workbook.close()

        rows = _parse_registration_file(
            "registrations.xlsx",
            base64.b64encode(file_buffer.getvalue()).decode("ascii"),
            "base64",
        )

        self.assertEqual(
            rows,
            [
                (2, "CSC/2024/0001", "CSC 401", None),
                (3, "CSC/2024/0002", "CSC 403", None),
            ],
        )

    async def test_commit_inserts_only_staged_valid_rows_and_marks_batch_once(self):
        batch_id = uuid.uuid4()
        student_id = uuid.uuid4()
        offering_id = uuid.uuid4()
        period_id = uuid.uuid4()
        batch = SimpleNamespace(
            id=batch_id,
            uploaded_by_id=uuid.uuid4(),
            academic_period_id=period_id,
            status="preview",
            total_rows=2,
            rows=[
                SimpleNamespace(
                    outcome="ready",
                    student_id=student_id,
                    course_offering_id=offering_id,
                    matric_number="CSC/2024/0001",
                ),
                SimpleNamespace(outcome="error", student_id=None, course_offering_id=None),
            ],
        )
        offering = SimpleNamespace(id=offering_id)
        student = SimpleNamespace(
            id=student_id,
            is_active=True,
            roles=["student"],
            student_profile=SimpleNamespace(matric_number="CSC/2024/0001"),
        )
        db = SimpleNamespace(
            scalar=AsyncMock(return_value=batch),
            scalars=AsyncMock(
                side_effect=[
                    SimpleNamespace(all=lambda: [offering]),
                    SimpleNamespace(all=lambda: [student]),
                ]
            ),
            execute=AsyncMock(return_value=SimpleNamespace(rowcount=1)),
            commit=AsyncMock(),
        )

        result = await commit_registration_import(
            batch_id,
            admin_request(),
            SimpleNamespace(id=batch.uploaded_by_id, roles=["school_admin"]),
            db,
        )

        self.assertEqual(result.created_registrations, 1)
        self.assertEqual(result.skipped_rows, 1)
        self.assertEqual(batch.status, "committed")
        self.assertEqual(batch.created_registrations, 1)
        self.assertEqual(db.execute.await_count, 1)
        db.commit.assert_awaited_once()

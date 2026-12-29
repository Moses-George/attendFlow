# AttendFlow API

## Run

Configure `apps/api/.env` from `.env.example`, then run database migrations and
start the API:

```powershell
uv run alembic upgrade head
uv run fastapi dev src/main.py --port 8000
```

For production, use a strong `SECRET_KEY`, set `SESSION_COOKIE_SECURE=true`,
and configure `WEBAUTHN_RP_ID` and `WEBAUTHN_ORIGIN` for the deployed web
origin. The browser session is an HTTP-only cookie; the API also accepts bearer
tokens for non-browser clients. If the web and API are on different sites, set
`SESSION_COOKIE_SAMESITE=none` together with `SESSION_COOKIE_SECURE=true`.

Password reset email delivery requires SMTP settings. Reset requests return
`503` until delivery is configured. Transient delivery errors are logged and
the response remains generic to prevent account enumeration. Do not expose
reset tokens in API responses or logs.

## Authentication and roles

School administrators provision accounts through `POST /api/admin/users` and
assign `student`, `lecturer`, and/or `admin` roles; unauthenticated users cannot
create accounts or select privileged roles. A multi-role account chooses a
workspace after signing in. Account creation accepts optional `first_name`,
`middle_name`, and `last_name` fields, along with optional profile fields for
each assigned role. Role assignment creates any missing profile records; removing
a role preserves its profile data. Student matric numbers and lecturer/admin
staff numbers are unique. Bootstrap the first administrator once using
`uv run python scripts/bootstrap_admin.py` from `apps/api`.

Student profiles include matric number, faculty, department, programme, entry
academic session, and programme duration in years. Current level is derived from
the entry session and the active academic year; expected graduation session is
derived by adding programme duration to the entry session. Study level is not
stored because it changes over time. Lecturer profiles include staff number,
department, academic title, and office location. Admin profiles include staff
number, department, and job title.

For local development or testing, seed one student, one lecturer, one
administrator, and one lecturer-plus-administrator account with
`uv run python scripts/seed_users.py`. The script asks you to confirm the
configured database and enter a shared password, skips existing accounts
without changing them, and must not be run against production.

After configuring Semester 2 for the current academic year, seed its course
catalog and lecturer assignments with
`uv run python scripts/seed_courses.py --semester 2` from `apps/api`. The script
asks for confirmation and is safe to rerun for existing offerings.

Student first-time setup requires a verified WebAuthn phone credential and a
stored class-code or optional-face consent choice. Optional face setup is not
implemented: camera previews stay in the browser, and no images or templates
are uploaded or stored. Students can continue with class codes.

## Academic years and course offerings

An academic year uses a `YYYY/YYYY` label (for example, `2026/2027`) and
contains separate Semester 1 and Semester 2 teaching periods. Configure each
period's dates and registration window in Academic Setup. Saving a period
configures it without changing the current period; “Save and set as current”
also makes it the active period for the institution.

Course offerings belong to one specific academic year and semester. When a
semester is configured for the first time, active offerings from that same
semester in the immediately previous academic year are copied if that prior
period exists. Lecturer assignments are not copied. Admins can add offerings
to any configured year and semester, whether or not it is currently active.

## Student course registration imports

The registrar-approved list is the source of truth for course registrations.
School and department administrators select a configured teaching period and
upload a CSV or Excel `.xlsx` file with one registration per row and these
columns:

CSV uploads use:

```csv
Matric number,Course code
CSC/2025/0001,CSC 401
```

The importer also accepts Excel `.xlsx` files and reads the workbook's active
worksheet. Password-protected workbooks and legacy `.xls` files are not
supported; save those as an unprotected `.xlsx` or UTF-8 CSV first.

The API matches existing active student accounts by matric number and active
course offerings by code in that exact teaching period. Imports do not create
accounts, change student names, remove registrations, or overwrite existing
records. A preview identifies valid new rows, invalid rows, duplicates, and
already-registered students. Only the valid new rows are committed after
administrator confirmation. Each preview and commit is retained in import
history, and a database uniqueness constraint prevents duplicate
student-offering registrations.

The admin UI accepts CSV or `.xlsx` files up to 5 MB and 5,000 data rows.
Matric numbers should be stored as text in Excel to preserve leading zeroes.

## Routes

- `POST /api/auth/` — sign in and establish a browser session.
- `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/workspace`.
- `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`.
- `POST /api/admin/users`, `PATCH /api/admin/users/{user_id}/roles`.
- `POST /api/students/webauthn/register/options` and `/verify`.
- `PUT /api/students/consent`, `POST /api/students/device-recovery-requests`.
- `/api/admin/device-recovery-requests` — review phone replacement requests.
- `PATCH /api/admin/users/{user_id}/roles` — update school-approved roles.
- `POST /api/admin/registration-imports/preview`,
  `POST /api/admin/registration-imports/{batch_id}/commit`, and
  `GET /api/admin/registration-imports` — validate, commit, and review school
  registration imports.
- `GET /api/admin/registration-imports/period-summary` — view registered
  student/course totals and a paginated student list for a teaching period.
- `GET /api/admin/registrations/overview` — search and paginate registered
  students by academic year and semester; the result includes semester course
  counts and total credits for the selected year.
- `GET /api/admin/registrations/students/{student_id}` — view a student's
  registered courses and credit totals for both semesters in the selected year.
- `GET /api/admin/audit-trail` — search and paginate committed administrator
  changes. Successful state-changing requests under `/api/admin/` and
  `/api/academic/` are recorded with the actor, action, resource, and timestamp;
  read-only requests and request bodies are not recorded.
- `GET /api/students/courses` — list registrations for the active teaching
  period.
- `GET /api/lecturers/dashboard` — list the signed-in lecturer's active course
  assignments for the current teaching period, with per-course registration
  counts and dashboard totals.
- `POST /api/lecturers/sessions`, `GET /api/lecturers/sessions`, and
  `GET /api/lecturers/sessions/{session_id}` — schedule and manage the
  lecturer's assigned course sessions. A scheduled session only starts
  accepting check-ins after the lecturer explicitly opens it.
- `POST /api/lecturers/sessions/{session_id}/open`, `/close`, `/finalise`, and
  `/cancel` — enforce the session lifecycle. Finalisation locks the register
  and records unmarked registered students as absent.
- `GET /api/lecturers/sessions/{session_id}/roster` — view a paginated
  registered-student roster and check-in status.
- `GET /api/students/attendance/dashboard` and
  `GET /api/students/attendance/history` — show active registered courses,
  open eligible sessions, finalised attendance, and paginated history.
- `POST /api/students/sessions/{session_id}/check-in` — accept a rotating code
  for an authenticated student registered for that course offering. Duplicate
  check-ins are idempotent and invalid codes are rate-limited.

Attendance codes are six digits and rotate every 20 seconds; the current and
previous code windows are accepted. Generated codes are not stored. Set a
dedicated, strong `ATTENDANCE_CODE_SECRET` in deployed environments; when it is
unset, code generation uses the application's `SECRET_KEY`. Lecturer and
student pages poll for updates; no Redis or background worker is required.
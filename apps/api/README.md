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

Student profiles include matric number, faculty, department, programme, and
admission year. Study level is not stored on a student profile because it
changes over time. Lecturer profiles include staff number, department, academic
title, and office location. Admin profiles include staff number, department,
and job title.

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

## Routes

- `POST /api/auth/` — sign in and establish a browser session.
- `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/workspace`.
- `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`.
- `POST /api/admin/users`, `PATCH /api/admin/users/{user_id}/roles`.
- `POST /api/students/webauthn/register/options` and `/verify`.
- `PUT /api/students/consent`, `POST /api/students/device-recovery-requests`.
- `/api/admin/device-recovery-requests` — review phone replacement requests.
- `PATCH /api/admin/users/{user_id}/roles` — update school-approved roles.
"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, Plus, Search, Users } from "lucide-react";
import { Notice, PageHeading, Panel, PrimaryLink, StatCard, StatusBadge } from "@/components/workspace-ui";
import { Select } from "@/components/ui/select";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import {
  useCreateAttendanceSessionMutation,
  useGetLecturerSessionsQuery,
} from "@/store/api/attendance-api";
import {
  useGetLecturerDashboardQuery,
  type LecturerDashboardCourse,
} from "@/store/api/lecturer-api";

const EMPTY_COURSES: LecturerDashboardCourse[] = [];

export function CoursesView() {
  const [search, setSearch] = useState("");
  const { currentData: dashboard, isLoading, isError, error } = useGetLecturerDashboardQuery();
  const courses = dashboard?.courses ?? EMPTY_COURSES;
  const visibleCourses = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return courses;
    return courses.filter((course) =>
      [course.code, course.title, course.department_name, course.level, course.role]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [courses, search]);

  return (
    <>
      <PageHeading
        action={
          <PrimaryLink href="/lecturer/sessions/new">
            <Plus aria-hidden="true" size={15} />
            Start session
          </PrimaryLink>
        }
        description={
          dashboard?.academic_year_label && dashboard.semester
            ? `Your active course assignments for ${dashboard.academic_year_label} · ${dashboard.semester}.`
            : "Your active course assignments for the current teaching period."
        }
        eyebrow="Teaching"
        title="My courses"
      />
      {isError ? (
        <Notice title="Unable to load your courses" tone="red">
          {getApiErrorMessage(error, "Your current course assignments could not be loaded.")}
        </Notice>
      ) : isLoading ? (
        <p className="m-0 py-12 text-center text-[13px] text-[#78898c]" role="status">
          Loading your courses…
        </p>
      ) : !dashboard?.academic_year_label ? (
        <Notice title="No current teaching period" tone="amber">
          An administrator needs to set the current academic year and semester before current course assignments can be shown.
        </Notice>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <StatCard
              icon={<BookOpen size={15} />}
              label="Assigned courses"
              note={`${dashboard.academic_year_label} · ${dashboard.semester}`}
              value={String(dashboard.courses_count)}
            />
            <StatCard
              icon={<Users size={15} />}
              label="Registered students"
              note="Unique students across your courses"
              value={String(dashboard.registered_students_count)}
            />
            <StatCard
              icon={<Users size={15} />}
              label="Course registrations"
              note="This semester"
              value={String(dashboard.course_registrations_count)}
            />
          </div>
          <Panel
            description={`${visibleCourses.length} of ${courses.length} active assignments · ${dashboard.academic_year_label} · ${dashboard.semester}`}
            title="Assigned course offerings"
          >
            <label className="mb-4 flex h-10 max-w-md items-center gap-2 rounded-lg border border-[#d6dedd] bg-white px-3 text-[#78898c] focus-within:border-[#0d7c6e] focus-within:ring-2 focus-within:ring-[#0d7c6e]/10">
              <Search aria-hidden="true" size={15} />
              <input
                aria-label="Search my courses"
                className="h-full min-w-0 flex-1 border-0 bg-transparent text-[13px] text-[#0f2426] outline-none placeholder:text-[#9aa8aa]"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search course, department, or role"
                type="search"
                value={search}
              />
            </label>
            {courses.length === 0 ? (
              <p className="m-0 rounded-lg border border-dashed border-[#d6dedd] bg-[#f8faf9] px-4 py-10 text-center text-[12px] text-[#78898c]">
                You have no active course assignments for this teaching period.
              </p>
            ) : visibleCourses.length === 0 ? (
              <p className="m-0 py-8 text-center text-[12px] text-[#78898c]">
                No courses match “{search}”.
              </p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {visibleCourses.map((course) => (
                  <CourseCard course={course} key={course.id} />
                ))}
              </div>
            )}
          </Panel>
        </>
      )}
    </>
  );
}

function CourseCard({ course }: { course: LecturerDashboardCourse }) {
  return (
    <Link
      className="group flex min-w-0 flex-col rounded-xl border border-[#e4e8e7] bg-white p-4 shadow-[0_1px_2px_rgba(12,36,38,0.03)] transition hover:border-[#b9cec9] hover:shadow-[0_6px_18px_rgba(12,36,38,0.06)] sm:p-5"
      href={`/lecturer/courses/${course.code.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#e4e8e7] bg-[#f8faf9] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0f2426]">
          <BookOpen aria-hidden="true" className="text-[#0d7c6e]" size={12} />
          {course.code}
        </span>
        <StatusBadge tone="info">{course.role}</StatusBadge>
      </div>

      <h2 className="m-0 text-[16px] font-semibold tracking-[-0.015em] text-[#0f2426]">
        {course.title}
      </h2>
      <p className="mb-4 mt-1 text-[12px] text-[#5a6d70]">
        {course.department_name} · {course.level} · {course.credit_units} credits
      </p>

      <div className="mb-4 grid grid-cols-2 gap-3 rounded-lg border border-[#edf1f0] bg-[#f8faf9] p-3">
        <div>
          <span className="block text-[11px] text-[#78898c]">Registered students</span>
          <strong className="mt-0.5 block text-[17px] font-semibold text-[#0f2426] tabular-nums">
            {course.registered_students}
          </strong>
        </div>
        <div>
          <span className="block text-[11px] text-[#78898c]">Attendance</span>
          <strong className="mt-0.5 block text-[17px] font-semibold text-[#78898c] tabular-nums">
            —
          </strong>
          <span className="text-[10px] text-[#9aa8aa]">Not tracked yet</span>
        </div>
      </div>
      <p className="mb-3 mt-0 text-[11px] text-[#78898c]">
        {course.course_registrations} course registration{course.course_registrations === 1 ? "" : "s"}
      </p>

      <div className="mt-auto flex items-center justify-between border-t border-[#edf1f0] pt-3 text-[11px] text-[#5a6d70]">
        <span className="font-medium text-[#0d7c6e]">Open course</span>
        <ArrowUpRight
          aria-hidden="true"
          className="shrink-0 text-[#9aa8aa] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0d7c6e]"
          size={15}
        />
      </div>
    </Link>
  );
}

export function AssignedCourseDetailView({ courseSlug }: { courseSlug: string }) {
  const { currentData: dashboard, isLoading, isError, error } = useGetLecturerDashboardQuery();
  const course = dashboard?.courses.find(
    (item) =>
      item.code.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") === courseSlug,
  );
  const {
    currentData: sessions = [],
    isLoading: sessionsLoading,
    isError: sessionsError,
  } = useGetLecturerSessionsQuery(
    { course_offering_id: course?.id ?? "" },
    { skip: !course },
  );

  if (isLoading) {
    return (
      <p className="m-0 py-12 text-center text-[13px] text-[#78898c]" role="status">
        Loading course details…
      </p>
    );
  }
  if (isError) {
    return (
      <Notice title="Unable to load course details" tone="red">
        {getApiErrorMessage(error, "This course could not be loaded.")}
      </Notice>
    );
  }
  if (!course) {
    return (
      <Notice title="Course not found" tone="amber">
        This course is not assigned to you in the current teaching period.
      </Notice>
    );
  }

  return (
    <>
      <PageHeading
        action={
          <PrimaryLink href={`/lecturer/sessions/new?course_id=${encodeURIComponent(course.id)}`}>
            <Plus aria-hidden="true" size={15} />
            Start session
          </PrimaryLink>
        }
        description={`${course.code} · ${course.level} · ${course.department_name} · ${dashboard?.academic_year_label ?? ""} · ${dashboard?.semester ?? ""}`}
        eyebrow="Courses / My course"
        title={course.title}
      />
      <div className="mb-4 grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <StatCard
          label="Registered"
          note="From the registrar's course list"
          value={String(course.registered_students)}
        />
        <StatCard
          label="Course registrations"
          note="This teaching period"
          value={String(course.course_registrations)}
        />
        <StatCard
          label="Credits"
          note="Course credit units"
          value={String(course.credit_units)}
        />
        <StatCard
          label="Your assignment"
          note="Current teaching period"
          value={course.role}
        />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
        <Panel title="Course overview" description="Current offering and imported enrollment.">
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["Course code", course.code],
              ["Department", course.department_name],
              ["Study level", course.level],
              ["Credits", String(course.credit_units)],
            ].map(([label, value]) => (
              <div className="rounded-lg border border-[#edf1f0] bg-[#f8faf9] p-3" key={label}>
                <p className="m-0 text-[10px] font-medium uppercase tracking-wide text-[#78898c]">
                  {label}
                </p>
                <p className="m-0 mt-1 text-[13px] font-medium text-[#0f2426]">{value}</p>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Attendance sessions" description="Create an attendance session for this course.">
          {sessionsError ? (
            <Notice title="Could not load attendance sessions" tone="red">
              Refresh the page and try again.
            </Notice>
          ) : sessionsLoading ? (
            <p className="m-0 text-[12px] text-[#78898c]">Loading sessions…</p>
          ) : sessions.length ? (
            <ul className="m-0 list-none divide-y divide-[#edf1f0] p-0">
              {sessions.map((session) => (
                <li className="flex items-center justify-between gap-3 py-3 first:pt-0" key={session.id}>
                  <div className="min-w-0">
                    <p className="m-0 truncate text-[13px] font-medium text-[#0f2426]">{session.title}</p>
                    <p className="mb-0 mt-1 text-[11px] text-[#5a6d70]">
                      {new Date(session.starts_at).toLocaleString()}
                    </p>
                  </div>
                  <Link
                    className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-[#0d7c6e] hover:underline"
                    href={`/lecturer/sessions/${session.id}`}
                  >
                    <StatusBadge tone={session.status === "open" ? "success" : "neutral"}>
                      {session.status}
                    </StatusBadge>
                    <ArrowRight aria-hidden="true" size={12} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-[12px] text-[#78898c]">No sessions have been created for this offering.</p>
          )}
          <PrimaryLink
            className="mt-4"
            href={`/lecturer/sessions/new?course_id=${encodeURIComponent(course.id)}`}
          >
            <Plus aria-hidden="true" size={14} />
            Set up a session
          </PrimaryLink>
        </Panel>
      </div>
    </>
  );
}

export function SessionStartView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedCourseId = searchParams.get("course_id") ?? "";
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [startsAt, setStartsAt] = useState(() => localDateTimeValue(new Date()));
  const [windowMinutes, setWindowMinutes] = useState("10 minutes");
  const [title, setTitle] = useState("");
  const [room, setRoom] = useState("");
  const [formError, setFormError] = useState("");
  const [createSession, { isLoading: isCreating }] = useCreateAttendanceSessionMutation();
  const {
    currentData: dashboard,
    isLoading: dashboardLoading,
    isError: dashboardError,
    error: dashboardFetchError,
  } = useGetLecturerDashboardQuery();
  const selectedCourse =
    dashboard?.courses.find((course) => course.id === selectedCourseId) ??
    dashboard?.courses.find((course) => course.id === requestedCourseId) ??
    dashboard?.courses[0];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!selectedCourse) {
      setFormError("Select one of your assigned course offerings.");
      return;
    }

    const starts = new Date(startsAt);
    const duration = Number.parseInt(windowMinutes, 10);
    if (Number.isNaN(starts.getTime()) || !Number.isFinite(duration)) {
      setFormError("Enter a valid start time and attendance window.");
      return;
    }

    try {
      const session = await createSession({
        course_offering_id: selectedCourse.id,
        title: title.trim() || `${selectedCourse.code} attendance`,
        starts_at: starts.toISOString(),
        ends_at: new Date(starts.getTime() + duration * 60_000).toISOString(),
        room: room.trim() || null,
      }).unwrap();
      router.push(`/lecturer/sessions/${session.id}`);
    } catch (error) {
      setFormError(getApiErrorMessage(error, "The session could not be created. Please try again."));
    }
  }

  return (
    <>
      <PageHeading
        action={<StatusBadge dot={false} tone="neutral">Scheduled · lecturer opens</StatusBadge>}
        description="Choose the course and attendance window. A scheduled session only starts accepting check-ins after you open it."
        eyebrow={`${selectedCourse?.code ?? "Teaching"} / New session`}
        title="Start an attendance session"
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)]">
        <Panel>
          {dashboardError ? (
            <Notice className="mb-4" title="Unable to load your assigned offerings" tone="red">
              {getApiErrorMessage(dashboardFetchError, "Refresh the page and try again.")}
            </Notice>
          ) : null}
          {dashboardLoading ? (
            <p className="m-0 py-5 text-center text-[12px] text-[#78898c]" role="status">Loading assigned offerings…</p>
          ) : null}
          <form className="grid gap-4" onSubmit={handleSubmit}>
            <label className="grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
              Course offering *
              <Select
                ariaLabel="Course offering"
                disabled={!dashboard?.courses.length}
                onValueChange={setSelectedCourseId}
                options={(dashboard?.courses ?? []).map((course) => ({
                  value: course.id,
                  label: `${course.code} · ${course.title}`,
                }))}
                placeholder="No courses assigned for this teaching period"
                value={selectedCourse?.id ?? ""}
              />
            </label>
            <label className="grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
              Session title
              <input
                className="h-10 rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] font-normal text-[#0f2426] outline-none focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/10"
                maxLength={200}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={`${selectedCourse?.code ?? "Course"} attendance`}
                value={title}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
                Scheduled start *
                <input
                  className="h-10 rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] font-normal text-[#0f2426] outline-none focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/10"
                  onChange={(event) => setStartsAt(event.target.value)}
                  required
                  type="datetime-local"
                  value={startsAt}
                />
              </label>
              <label className="grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
                Attendance window
                <Select
                  ariaLabel="Attendance window"
                  onValueChange={setWindowMinutes}
                  options={["10 minutes", "15 minutes", "20 minutes"]}
                  value={windowMinutes}
                />
              </label>
            </div>
            <label className="grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
              Room (optional)
              <input
                className="h-10 rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] font-normal text-[#0f2426] outline-none focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/10"
                maxLength={160}
                onChange={(event) => setRoom(event.target.value)}
                value={room}
              />
            </label>
            {formError ? (
              <Notice title="Could not create session" tone="red">{formError}</Notice>
            ) : null}
            <button
              className="h-10 rounded-lg bg-[#0d7c6e] px-4 text-[13px] font-medium text-white transition hover:bg-[#096559] disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isCreating || !selectedCourse}
              type="submit"
            >
              {isCreating ? "Creating session…" : "Create scheduled session"}
            </button>
            <p className="-mt-2 mb-0 text-center text-[11px] text-[#78898c]">
              Students can check in only after you open the session and only while its time window is active.
            </p>
          </form>
        </Panel>

        <div className="grid content-start gap-4">
          <Panel title="Before you open">
            <ul className="m-0 list-none space-y-2.5 p-0 text-[12px] text-[#4f6366]">
              {[
                `${selectedCourse?.registered_students ?? 0} registered students`,
                "Only registered students can check in",
                "Six-digit code rotates every 20 seconds",
                "Invalid code attempts are rate limited",
                "Attendance can be finalised after closing",
              ].map((item) => (
                <li className="flex items-center gap-2" key={item}>
                  <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-[#ebf6f3] text-[10px] font-bold text-[#0d7c6e]">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <p className="mb-0 mt-4 border-t border-[#edf1f0] pt-3 text-[11px] text-[#78898c]">
              A rotating code appears only after a real session opens.
            </p>
          </Panel>
          <Notice title="No biometric check">
            This initial flow uses the signed-in student account and rotating class code. No camera or biometric check is requested.
          </Notice>
        </div>
      </div>
    </>
  );
}

function localDateTimeValue(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

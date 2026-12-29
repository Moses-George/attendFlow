"use client";

import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  Plus,
  Radio,
  Users,
} from "lucide-react";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { useGetLecturerDashboardQuery } from "@/store/api/lecturer-api";
import { useGetLecturerSessionsQuery } from "@/store/api/attendance-api";
import { DemoTable, Notice, PageHeading, Panel, PrimaryLink, StatCard, StatusBadge } from "@/components/workspace-ui";

function courseSlug(code: string) {
  return code.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function attendanceForCourse(
  courseId: string,
  sessions: { course_offering_id: string; status: string; registered_count: number; present_count: number }[],
) {
  const completed = sessions.filter(
    (session) => session.course_offering_id === courseId && session.status === "finalised",
  );
  const registered = completed.reduce((total, session) => total + session.registered_count, 0);
  const present = completed.reduce((total, session) => total + session.present_count, 0);
  return registered ? `${Math.round((present / registered) * 100)}%` : "—";
}

export function OverviewView({ lecturerName = "Lecturer" }: { lecturerName?: string }) {
  const {
    currentData: dashboard,
    isLoading,
    isError,
    error,
  } = useGetLecturerDashboardQuery();
  const {
    currentData: sessions = [],
    isLoading: sessionsLoading,
    isError: sessionsError,
  } = useGetLecturerSessionsQuery(undefined, { pollingInterval: 15_000 });
  const periodLabel =
    dashboard?.academic_year_label && dashboard.semester
      ? `${dashboard.academic_year_label} · ${dashboard.semester}`
      : "No active teaching period";
  const courses = dashboard?.courses ?? [];
  const liveSessions = sessions.filter((session) => session.status === "open");
  const completedSessions = sessions.filter((session) => session.status === "finalised");
  const totalRegistered = dashboard?.registered_students_count ?? 0;
  const completedRegistered = completedSessions.reduce(
    (total, session) => total + session.registered_count,
    0,
  );
  const completedPresent = completedSessions.reduce(
    (total, session) => total + session.present_count,
    0,
  );
  const averageAttendance = completedRegistered
    ? `${Math.round((completedPresent / completedRegistered) * 100)}%`
    : "—";
  const featuredSession = liveSessions[0];

  const courseRows = courses.map((course) => {
    const courseSessions = sessions
      .filter((session) => session.course_offering_id === course.id)
      .sort((left, right) => left.starts_at.localeCompare(right.starts_at));
    const nextSession = courseSessions.find(
      (session) => session.status === "open" || session.status === "scheduled",
    );
    return [
      <span className="flex flex-col" key="course">
        <span className="font-medium text-[#0f2426]">
          <span className="mr-1.5 rounded border border-[#e4e8e7] bg-[#f8faf9] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0f2426]">
            {course.code}
          </span>
          {course.title}
        </span>
        <span className="mt-0.5 text-[11px] text-[#78898c]">
          {course.department_name} · {course.credit_units} credits
        </span>
      </span>,
      <span className="text-[12px] text-[#4f6366]" key="next">
        {nextSession
          ? nextSession.status === "open"
            ? "Open now"
            : new Date(nextSession.starts_at).toLocaleString()
          : "Not scheduled"}
      </span>,
      <span className="font-medium tabular-nums" key="enrolled">
        {course.registered_students}
      </span>,
      <span className="text-[12px] text-[#78898c]" key="attendance">
        {attendanceForCourse(course.id, sessions)}
      </span>,
      <StatusBadge key="status" tone={nextSession?.status === "open" ? "success" : "neutral"}>
        {nextSession?.status === "open" ? "Session open" : `Assigned · ${course.role}`}
      </StatusBadge>,
      <Link
        className="whitespace-nowrap text-[12px] font-medium text-[#0d7c6e] hover:underline"
        href={`/lecturer/courses/${courseSlug(course.code)}`}
        key="action"
      >
        Open →
      </Link>,
    ];
  });

  return (
    <>
      <PageHeading
        action={
          <PrimaryLink href="/lecturer/sessions/new">
            <Plus aria-hidden="true" size={15} />
            Start session
          </PrimaryLink>
        }
        description={periodLabel}
        eyebrow="Teaching overview"
        title={`Good morning, ${lecturerName}`}
      />

      {isError ? (
        <Notice className="mb-4" title="Unable to load current course assignments" tone="red">
          {getApiErrorMessage(error, "The current teaching overview could not be loaded.")}
        </Notice>
      ) : null}
      {sessionsError ? (
        <Notice className="mb-4" title="Unable to load attendance sessions" tone="red">
          Refresh the page to retry. Course assignment data remains available.
        </Notice>
      ) : null}
      {!isError && !isLoading && !dashboard?.academic_year_label ? (
        <Notice className="mb-4" title="No current teaching period" tone="amber">
          An administrator needs to set the current academic year and semester before current course assignments can be shown.
        </Notice>
      ) : null}

      <div className="mb-4 grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <StatCard
          icon={<Users size={15} />}
          label="Registered students"
          note={`Across ${dashboard?.courses_count ?? 0} active offerings`}
          value={isLoading || isError ? "—" : String(totalRegistered)}
        />
        <StatCard
          icon={<ClipboardList size={15} />}
          label="Attendance sessions"
          note={`${completedSessions.length} finalised`}
          value={sessionsLoading || sessionsError ? "—" : String(sessions.length)}
        />
        <StatCard
          icon={<Radio size={15} />}
          label="Live sessions"
          note="Accepting student check-ins"
          tone="accent"
          value={sessionsLoading || sessionsError ? "—" : String(liveSessions.length)}
        />
        <StatCard
          icon={<Users size={15} />}
          label="Average attendance"
          note="Finalised rosters only"
          value={sessionsLoading || sessionsError ? "—" : averageAttendance}
        />
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(290px,0.9fr)]">
        <Panel
          action={
            <Link className="text-[12px] font-medium text-[#0d7c6e] hover:underline" href="/lecturer/sessions/live">
              All sessions →
            </Link>
          }
          description="Scheduled, open, and finalised attendance sessions."
          title="Recent sessions"
        >
          {sessionsLoading ? (
            <p className="m-0 py-7 text-center text-[12px] text-[#78898c]" role="status">Loading sessions…</p>
          ) : sessions.length ? (
            <ul className="m-0 list-none divide-y divide-[#edf1f0] p-0">
              {sessions.slice(0, 5).map((session) => (
                <li className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0" key={session.id}>
                  <div>
                    <p className="m-0 text-[13px] font-medium text-[#0f2426]">
                      <span className="font-mono text-[11px] text-[#5a6d70]">{session.course_code}</span> · {session.title}
                    </p>
                    <p className="mb-0 mt-1 text-[11px] text-[#5a6d70]">
                      {new Date(session.starts_at).toLocaleString()} · {session.present_count}/{session.registered_count} present
                    </p>
                  </div>
                  <Link className="inline-flex items-center gap-2 text-[12px] font-medium text-[#0d7c6e] hover:underline" href={`/lecturer/sessions/${session.id}`}>
                    <StatusBadge tone={session.status === "open" ? "success" : "neutral"}>{session.status}</StatusBadge>
                    View <ArrowRight aria-hidden="true" size={12} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 py-7 text-center text-[12px] text-[#78898c]">
              {sessionsError ? "Sessions are unavailable right now." : "No attendance sessions have been created yet."}
            </p>
          )}
        </Panel>

        <section className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#193b3c] bg-[#0c2426] p-5 text-white shadow-[0_4px_20px_rgba(12,36,38,0.12)]">
          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-0.5 text-[11px] font-medium text-[#cde8df]">
                <span className={`size-1.5 rounded-full ${featuredSession ? "bg-[#5cd6b8]" : "bg-[#9bb4b1]"}`} />
                {featuredSession ? "Check-in open" : "No live session"}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#8cbab4]">
                <Radio aria-hidden="true" size={12} /> {periodLabel}
              </span>
            </div>
            <div className="mt-5">
              <p className="m-0 font-mono text-[12px] font-medium text-[#8cbab4]">
                {featuredSession?.course_code ?? "Teaching"}
              </p>
              <h2 className="mb-0 mt-0.5 text-[20px] font-semibold tracking-[-0.02em] text-white">
                {featuredSession?.title ?? "Start an attendance session"}
              </h2>
              <p className="mb-0 mt-1 text-[12px] text-[#a9c7c4]">
                {featuredSession
                  ? `${featuredSession.course_title} · closes ${new Date(featuredSession.ends_at).toLocaleTimeString()}`
                  : "Scheduled sessions wait for you to open them."}
              </p>
            </div>
          </div>
          <Link
            className="relative mt-5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#5cd6b8] px-4 text-[13px] font-semibold text-[#0b2324] transition hover:bg-[#7ce2c9]"
            href={featuredSession ? `/lecturer/sessions/${featuredSession.id}` : "/lecturer/sessions/new"}
          >
            {featuredSession ? "Open live controls" : "Create a session"}
            <ArrowRight aria-hidden="true" size={14} />
          </Link>
          <Link className="relative mt-2 inline-flex h-8 w-full items-center justify-center text-[11px] font-medium text-[#a9c7c4] transition hover:text-white" href="/lecturer/sessions/live">
            View all sessions
          </Link>
        </section>
      </div>

      <Panel
        action={<Link className="text-[12px] font-medium text-[#0d7c6e] hover:underline" href="/lecturer/courses">View all →</Link>}
        description={periodLabel}
        title="Your courses"
      >
        {isLoading ? (
          <p className="m-0 py-7 text-center text-[12px] text-[#78898c]" role="status">Loading assigned courses…</p>
        ) : courses.length ? (
          <DemoTable headers={["Course", "Next session", "Enrolled", "Attendance", "Status", "Action"]} rows={courseRows} />
        ) : (
          <p className="m-0 py-7 text-center text-[12px] text-[#78898c]">
            {isError ? "Assigned courses are unavailable right now." : "No active course assignments for this teaching period."}
          </p>
        )}
        {courses.length ? (
          <p className="mb-0 mt-3 text-[11px] text-[#78898c]">
            Showing {courses.length} active offerings · student totals from imported registrations
          </p>
        ) : null}
      </Panel>
    </>
  );
}

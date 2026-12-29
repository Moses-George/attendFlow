"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  MapPin,
  TrendingUp,
} from "lucide-react";
import { useGetSessionQuery } from "@/features/auth/api/auth-api";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { AttendanceRing } from "@/components/workspace-charts";
import { StatusBadge } from "@/components/workspace-ui";
import {
  useGetStudentAttendanceDashboardQuery,
  type StudentAttendanceCourse,
} from "@/store/api/attendance-api";
import {
  AttendanceMeter,
  PageHeading,
  Panel,
} from "./student-ui";

function CourseCard({ course }: { course: StudentAttendanceCourse }) {
  const percentage = course.attendance_percentage;
  const onTrack = percentage !== null && percentage >= 75;

  return (
    <Link
      className="group flex flex-col rounded-xl border border-[#e4e8e7] bg-white p-4 shadow-[0_1px_2px_rgba(12,36,38,0.03)] transition hover:border-[#b9cec9] hover:shadow-[0_6px_18px_rgba(12,36,38,0.06)]"
      href={`/student/courses/${course.course_offering_id}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center rounded-md border border-[#e4e8e7] bg-[#f8faf9] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0f2426]">
          {course.course_code}
        </span>
        <StatusBadge
          dot
          tone={percentage === null ? "neutral" : onTrack ? "success" : "warning"}
        >
          {percentage === null ? "No finalised sessions" : onTrack ? "On track" : "Below 75%"}
        </StatusBadge>
      </div>
      <h3 className="m-0 text-[14px] font-semibold leading-snug text-[#0f2426] group-hover:text-[#0d7c6e]">
        {course.course_title}
      </h3>
      <p className="mb-4 mt-1 text-[11px] text-[#5a6d70]">
        {course.semester} · {course.academic_year_label}
      </p>
      <div className="mt-auto">
        {percentage !== null ? (
          <>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <span className="text-[22px] font-semibold leading-none tracking-[-0.03em] text-[#0f2426] tabular-nums">
                {percentage}%
              </span>
              <span className="text-[11px] text-[#5a6d70] tabular-nums">
                {course.sessions_attended}/{course.sessions_finalised} sessions
              </span>
            </div>
            <AttendanceMeter value={percentage} />
          </>
        ) : (
          <p className="m-0 text-[12px] text-[#78898c]">
            Attendance appears after a session is finalised.
          </p>
        )}
      </div>
    </Link>
  );
}

export function StudentDashboard() {
  const { data: user } = useGetSessionQuery();
  const {
    currentData: dashboard,
    isLoading,
    isError,
    error,
  } = useGetStudentAttendanceDashboardQuery(undefined, { pollingInterval: 15_000 });
  const firstName = user?.first_name?.trim() || "Student";
  const featuredSession = dashboard?.live_sessions[0];
  const percentage = dashboard?.attendance_percentage ?? 0;

  return (
    <>
      <PageHeading
        action={
          <Link
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#d6dedd] bg-white px-3.5 text-[12px] font-medium text-[#0f2426] transition hover:bg-[#f2f5f4]"
            href="/student/progress"
          >
            <TrendingUp aria-hidden="true" size={14} />
            View progress
          </Link>
        }
        description="Live attendance sessions and your verified semester record."
        eyebrow={
          dashboard?.academic_year_label && dashboard.semester
            ? `${dashboard.semester} · ${dashboard.academic_year_label}`
            : "Current teaching period"
        }
        title={`Welcome, ${firstName}`}
      />

      {isError ? (
        <Panel>
          <p className="m-0 text-[13px] text-[#b42334]">
            {getApiErrorMessage(error, "Your attendance dashboard could not be loaded. Refresh and try again.")}
          </p>
        </Panel>
      ) : isLoading || !dashboard ? (
        <p className="m-0 py-12 text-center text-[13px] text-[#78898c]" role="status">
          Loading your attendance…
        </p>
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,0.9fr)]">
            <section className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#193b3c] bg-[#0c2426] p-5 text-white shadow-[0_4px_20px_rgba(12,36,38,0.12)] sm:p-6">
              <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[radial-gradient(circle,rgba(52,198,165,0.22),transparent_68%)]" />
              {featuredSession ? (
                <>
                  <div className="relative">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34c6a5]/30 bg-[#34c6a5]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#8ef0d6]">
                      <span className="relative flex size-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5cd6b8] opacity-75" />
                        <span className="relative inline-flex size-1.5 rounded-full bg-[#5cd6b8]" />
                      </span>
                      Attendance open
                    </span>
                    <p className="m-0 mt-5 font-mono text-[12px] font-medium text-[#8cbab4]">
                      {featuredSession.course_code} · {featuredSession.title}
                    </p>
                    <h2 className="mb-0 mt-1 text-[22px] font-semibold leading-tight tracking-[-0.02em] text-white sm:text-[26px]">
                      {featuredSession.course_title}
                    </h2>
                    <p className="mb-0 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#a9c7c4]">
                      <span>{featuredSession.lecturer_name}</span>
                      {featuredSession.room ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin aria-hidden="true" size={12} />
                          {featuredSession.room}
                        </span>
                      ) : null}
                    </p>
                    <p className="mb-0 mt-3 flex items-center gap-1.5 text-[12px] text-[#a9c7c4]">
                      <Clock3 aria-hidden="true" size={13} />
                      Check-in closes {new Date(featuredSession.ends_at).toLocaleTimeString()}
                    </p>
                  </div>
                  <div className="relative mt-6 flex flex-wrap items-center gap-3">
                    {featuredSession.already_checked_in ? (
                      <span className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#5cd6b8]/15 px-4 text-[13px] font-semibold text-[#8ef0d6]">
                        <CheckCircle2 aria-hidden="true" size={15} />
                        Attendance recorded
                      </span>
                    ) : (
                      <Link
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#5cd6b8] px-4 text-[13px] font-semibold text-[#0b2324] transition hover:bg-[#7ce2c9]"
                        href={`/student/attendance?session_id=${featuredSession.id}`}
                      >
                        Mark attendance
                        <ArrowRight aria-hidden="true" size={15} />
                      </Link>
                    )}
                    {dashboard.live_sessions.length > 1 ? (
                      <a className="text-[12px] font-medium text-[#cde8df] hover:underline" href="#open-sessions">
                        See all {dashboard.live_sessions.length} open sessions
                      </a>
                    ) : null}
                  </div>
                </>
              ) : (
                <div className="relative">
                  <span className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] text-[#cde8df]">
                    No live check-in
                  </span>
                  <h2 className="mb-0 mt-5 text-[22px] font-semibold text-white">
                    No attendance window is open
                  </h2>
                  <p className="mb-0 mt-2 max-w-lg text-[13px] leading-relaxed text-[#a9c7c4]">
                    When a lecturer opens a session for one of your registered courses, it will appear here.
                  </p>
                </div>
              )}
            </section>

            <Panel className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="m-0 text-[12px] font-medium text-[#5a6d70]">Semester attendance</p>
                  <StatusBadge tone={dashboard.attendance_percentage === null ? "neutral" : "success"}>
                    {dashboard.attendance_percentage === null ? "No finalised sessions" : `${percentage}%`}
                  </StatusBadge>
                </div>
                <div className="mt-4 flex items-center gap-4">
                  <AttendanceRing percentage={percentage} size={92} strokeWidth={8} />
                  <div className="min-w-0 flex-1">
                    <p className="m-0 text-[20px] font-semibold leading-tight tracking-[-0.025em] text-[#0f2426] tabular-nums">
                      {dashboard.sessions_attended}
                      <span className="text-[14px] font-normal text-[#78898c]"> / {dashboard.sessions_finalised}</span>
                    </p>
                    <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">
                      finalised sessions across {dashboard.courses.length} registered courses
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-5 border-t border-[#edf1f0] pt-4 text-[12px] text-[#5a6d70]">
                Counts include finalised sessions only. Open and scheduled sessions do not affect your percentage.
              </div>
            </Panel>
          </div>

          <section className="mt-7">
            <div className="mb-3.5 flex items-center justify-between gap-4">
              <div>
                <h2 className="m-0 text-[15px] font-semibold tracking-[-0.015em] text-[#0f2426]">My courses</h2>
                <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">Courses in your official active-period registration</p>
              </div>
              <Link className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0d7c6e] hover:underline" href="/student/courses">
                View all <ArrowRight aria-hidden="true" size={14} />
              </Link>
            </div>
            {dashboard.courses.length ? (
              <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                {dashboard.courses.map((course) => <CourseCard course={course} key={course.course_offering_id} />)}
              </div>
            ) : (
              <Panel>
                <h3 className="m-0 text-[14px] font-semibold text-[#0f2426]">No registered courses found</h3>
                <p className="mb-0 mt-1 text-[12px] text-[#5a6d70]">Contact your department if your official registration has been submitted.</p>
              </Panel>
            )}
          </section>

          {dashboard.live_sessions.length ? (
            <section className="mt-5" id="open-sessions">
              <h2 className="mb-3 text-[15px] font-semibold text-[#0f2426]">Open attendance sessions</h2>
              <div className="grid gap-3 md:grid-cols-2">
                {dashboard.live_sessions.map((session) => (
                  <Panel className="flex items-center justify-between gap-3" key={session.id}>
                    <div className="min-w-0">
                      <p className="m-0 truncate text-[13px] font-semibold text-[#0f2426]">
                        <span className="font-mono text-[11px] text-[#5a6d70]">{session.course_code}</span> · {session.course_title}
                      </p>
                      <p className="mb-0 mt-1 text-[11px] text-[#5a6d70]">
                        {session.title} · closes {new Date(session.ends_at).toLocaleTimeString()}
                      </p>
                    </div>
                    {session.already_checked_in ? (
                      <StatusBadge tone="success">Recorded</StatusBadge>
                    ) : (
                      <Link className="shrink-0 text-[12px] font-semibold text-[#0d7c6e] hover:underline" href={`/student/attendance?session_id=${session.id}`}>
                        Check in
                      </Link>
                    )}
                  </Panel>
                ))}
              </div>
            </section>
          ) : null}

          <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.9fr)]">
            <Panel>
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h2 className="m-0 text-[14px] font-semibold text-[#0f2426]">Recent attendance</h2>
                  <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">Finalised session records</p>
                </div>
                <Link className="text-[12px] font-medium text-[#0d7c6e] hover:underline" href="/student/history">Full history →</Link>
              </div>
              {dashboard.recent_records.length ? (
                <ul className="m-0 list-none divide-y divide-[#edf1f0] p-0">
                  {dashboard.recent_records.map((record) => (
                    <li className="flex items-center justify-between gap-3 py-2.5" key={record.id}>
                      <div className="min-w-0">
                        <p className="m-0 truncate text-[13px] font-medium text-[#0f2426]">
                          <span className="font-mono text-[11px] text-[#5a6d70]">{record.course_code}</span> · {record.session_title}
                        </p>
                        <p className="m-0 text-[11px] text-[#78898c]">
                          {record.semester} · {record.academic_year_label}
                          {record.checked_in_at ? ` · ${new Date(record.checked_in_at).toLocaleString()}` : ""}
                        </p>
                      </div>
                      <StatusBadge tone={record.status === "present" ? "success" : "warning"}>
                        {record.status}
                      </StatusBadge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="m-0 py-5 text-center text-[12px] text-[#78898c]">
                  Your attendance history will appear after sessions are finalised.
                </p>
              )}
            </Panel>
            <Panel className="flex flex-col justify-between bg-[#f8faf9]">
              <div>
                <h2 className="m-0 text-[14px] font-semibold text-[#0f2426]">Your registration controls eligibility</h2>
                <p className="mb-0 mt-1 text-[12px] leading-relaxed text-[#5a6d70]">
                  Only courses in your official registration can accept an attendance check-in. If a course is missing, contact your department.
                </p>
              </div>
              <Link className="mt-4 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0d7c6e] px-3.5 text-[12px] font-medium text-white transition hover:bg-[#096559]" href="/student/courses">
                Review my courses <ArrowRight aria-hidden="true" size={14} />
              </Link>
            </Panel>
          </div>
        </>
      )}
    </>
  );
}

"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Clock3, MapPin } from "lucide-react";
import { StatusBadge } from "@/components/workspace-ui";
import { useGetMyRegisteredCoursesQuery } from "@/store/api/registration-api";
import { useGetCurrentAcademicPeriodQuery } from "@/store/api/reference-api";
import { useGetStudentAttendanceDashboardQuery } from "@/store/api/attendance-api";
import { AttendanceMeter, PageHeading, Panel } from "./student-ui";

function courseSlug(code: string) {
  return code.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function CoursesView() {
  const { data: courses = [], isLoading, isError } = useGetMyRegisteredCoursesQuery();
  const { data: currentPeriod } = useGetCurrentAcademicPeriodQuery();

  return (
    <>
      <PageHeading
        description="Courses in your official registration for the current teaching period."
        eyebrow={currentPeriod ? `${currentPeriod.semester} · ${currentPeriod.academic_year_label}` : "Current teaching period"}
        title="My courses"
      />
      {isError ? (
        <Panel><p className="m-0 text-[13px] text-[#b42334]">Could not load your registered courses. Refresh the page or contact your department.</p></Panel>
      ) : isLoading ? (
        <Panel><p className="m-0 text-[13px] text-[#5a6d70]">Loading your registered courses…</p></Panel>
      ) : courses.length === 0 ? (
        <Panel>
          <h2 className="m-0 text-[15px] font-semibold text-[#0f2426]">No courses listed yet</h2>
          <p className="mb-0 mt-1 text-[13px] leading-relaxed text-[#5a6d70]">
            No course registrations were found for the current teaching period. If you have submitted your registration, contact your department administrator.
          </p>
        </Panel>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {courses.map((course) => (
            <Link
              className="rounded-xl border border-[#e4e8e7] bg-white p-5 shadow-[0_1px_2px_rgba(12,36,38,0.03)] transition hover:border-[#b9cec9] hover:shadow-[0_6px_18px_rgba(12,36,38,0.06)]"
              href={`/student/courses/${course.course_offering_id}`}
              key={course.id}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <span className="inline-flex rounded-md border border-[#e4e8e7] bg-[#f8faf9] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0f2426]">{course.code}</span>
                  <h2 className="mb-0 mt-2.5 text-[16px] font-semibold tracking-[-0.015em] text-[#0f2426]">{course.title}</h2>
                  <p className="mb-0 mt-1 text-[12px] text-[#5a6d70]">{course.department_name}</p>
                </div>
                <BookOpen aria-hidden="true" className="shrink-0 text-[#0d7c6e]" size={18} />
              </div>
              <p className="mb-0 mt-4 border-t border-[#edf1f0] pt-3 text-[12px] text-[#5a6d70]">
                Officially registered · {course.semester} · {course.academic_year_label}
              </p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

export function CourseDetail({ courseSlug: identifier }: { courseSlug: string }) {
  const { currentData: courses = [], isLoading, isError } = useGetMyRegisteredCoursesQuery();
  const { currentData: attendance } = useGetStudentAttendanceDashboardQuery();
  const course = courses.find((item) =>
    item.course_offering_id === identifier ||
    item.code.toLowerCase() === identifier.toLowerCase() ||
    courseSlug(item.code) === identifier,
  );

  if (isLoading) {
    return <p className="m-0 py-12 text-center text-[13px] text-[#78898c]" role="status">Loading course details…</p>;
  }
  if (isError || !course) {
    return (
      <div className="max-w-2xl">
        <PageHeading description="Course details are available for courses in your current official registration." eyebrow="My courses" title="Course not found" />
        <Link className="inline-flex h-9 items-center rounded-lg border border-[#d6dedd] bg-white px-3.5 text-[13px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]" href="/student/courses">Back to my courses</Link>
      </div>
    );
  }

  const courseAttendance = attendance?.courses.find((item) => item.course_offering_id === course.course_offering_id);
  const liveSessions = attendance?.live_sessions.filter((item) => item.course_offering_id === course.course_offering_id) ?? [];
  const recentRecords = attendance?.recent_records.filter((item) => item.course_code === course.code) ?? [];

  return (
    <>
      <p className="mb-2 text-[12px] text-[#5a6d70]">
        <Link className="hover:text-[#0d7c6e] hover:underline" href="/student/courses">My courses</Link>
        <span className="px-2 text-[#cbd5d3]">/</span>
        <span className="font-mono font-medium text-[#0f2426]">{course.code}</span>
      </p>
      <PageHeading
        description={`${course.department_name} · ${course.semester} · ${course.academic_year_label}`}
        eyebrow="Course details"
        title={course.title}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <p className="m-0 text-[12px] font-medium text-[#5a6d70]">Finalised session attendance</p>
          {courseAttendance?.attendance_percentage !== null && courseAttendance?.attendance_percentage !== undefined ? (
            <>
              <p className="mb-0 mt-1 text-[32px] font-semibold leading-none text-[#0f2426] tabular-nums">{courseAttendance.attendance_percentage}%</p>
              <div className="mt-4"><AttendanceMeter value={courseAttendance.attendance_percentage} /></div>
              <p className="mb-0 mt-2 text-[12px] text-[#5a6d70]">{courseAttendance.sessions_attended} of {courseAttendance.sessions_finalised} sessions attended</p>
            </>
          ) : (
            <p className="mb-0 mt-2 text-[13px] text-[#78898c]">No sessions have been finalised for this course yet.</p>
          )}
        </Panel>
        <Panel>
          <p className="m-0 text-[12px] font-medium text-[#5a6d70]">Registration</p>
          <p className="mb-0 mt-1 text-[14px] font-semibold text-[#0f2426]">Officially registered</p>
          <p className="mb-0 mt-1 text-[12px] text-[#5a6d70]">{course.semester} · {course.academic_year_label}</p>
        </Panel>
      </div>

      <section className="mt-5">
        <h2 className="mb-3 text-[15px] font-semibold text-[#0f2426]">Open attendance</h2>
        {liveSessions.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {liveSessions.map((session) => (
              <Panel className="flex items-center justify-between gap-3" key={session.id}>
                <div>
                  <p className="m-0 text-[13px] font-semibold text-[#0f2426]">{session.title}</p>
                  <p className="mb-0 mt-1 flex items-center gap-1 text-[12px] text-[#5a6d70]">
                    <Clock3 aria-hidden="true" size={12} /> Closes {new Date(session.ends_at).toLocaleTimeString()}
                    {session.room ? <><MapPin aria-hidden="true" size={12} /> {session.room}</> : null}
                  </p>
                </div>
                {session.already_checked_in ? (
                  <StatusBadge tone="success">Recorded</StatusBadge>
                ) : (
                  <Link className="shrink-0 text-[12px] font-semibold text-[#0d7c6e] hover:underline" href={`/student/attendance?session_id=${session.id}`}>Check in</Link>
                )}
              </Panel>
            ))}
          </div>
        ) : (
          <Panel><p className="m-0 text-[12px] text-[#78898c]">No attendance window is currently open for this course.</p></Panel>
        )}
      </section>

      <section className="mt-5">
        <h2 className="mb-3 text-[15px] font-semibold text-[#0f2426]">Recent sessions</h2>
        {recentRecords.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {recentRecords.map((record) => (
              <Panel className="flex items-center justify-between gap-3" key={record.id}>
                <div>
                  <p className="m-0 text-[13px] font-semibold text-[#0f2426]">{record.session_title}</p>
                  <p className="mb-0 mt-1 text-[11px] text-[#5a6d70]">{record.semester} · {record.academic_year_label}</p>
                </div>
                <StatusBadge tone={record.status === "present" ? "success" : "warning"}>{record.status}</StatusBadge>
              </Panel>
            ))}
          </div>
        ) : (
          <Panel><p className="m-0 text-[12px] text-[#78898c]">There are no finalised records for this course yet.</p></Panel>
        )}
      </section>
      <div className="mt-5">
        <Link className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0d7c6e] hover:underline" href="/student/history">View full attendance history <ArrowRight aria-hidden="true" size={14} /></Link>
      </div>
    </>
  );
}

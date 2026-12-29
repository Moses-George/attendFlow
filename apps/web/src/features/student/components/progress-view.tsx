"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StatusBadge } from "@/components/workspace-ui";
import { useGetStudentAttendanceDashboardQuery } from "@/store/api/attendance-api";
import { AttendanceMeter, PageHeading, Panel } from "./student-ui";

export function ProgressView() {
  const { currentData: dashboard, isLoading, isError } = useGetStudentAttendanceDashboardQuery();

  return (
    <>
      <PageHeading
        description="Attendance calculated from finalised session registers only."
        eyebrow={dashboard?.academic_year_label && dashboard.semester ? `${dashboard.semester} · ${dashboard.academic_year_label}` : "Current teaching period"}
        title="My progress"
      />
      {isError ? (
        <Panel><p className="m-0 text-[13px] text-[#b42334]">Could not load attendance progress. Refresh and try again.</p></Panel>
      ) : isLoading || !dashboard ? (
        <p className="m-0 py-12 text-center text-[13px] text-[#78898c]" role="status">Loading attendance progress…</p>
      ) : dashboard.courses.length ? (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {dashboard.courses.map((course) => (
              <Panel key={course.course_offering_id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="rounded-md border border-[#e4e8e7] bg-[#f8faf9] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0f2426]">{course.course_code}</span>
                    <h2 className="mb-0 mt-2 text-[14px] font-semibold text-[#0f2426]">{course.course_title}</h2>
                  </div>
                  <StatusBadge tone={course.attendance_percentage === null ? "neutral" : course.attendance_percentage >= 75 ? "success" : "warning"}>
                    {course.attendance_percentage === null ? "No finalised sessions" : `${course.attendance_percentage}%`}
                  </StatusBadge>
                </div>
                {course.attendance_percentage !== null ? (
                  <>
                    <div className="mt-4"><AttendanceMeter value={course.attendance_percentage} /></div>
                    <p className="mb-0 mt-2 text-[12px] text-[#5a6d70]">
                      {course.sessions_attended} of {course.sessions_finalised} finalised sessions attended
                    </p>
                  </>
                ) : (
                  <p className="mb-0 mt-3 text-[12px] text-[#78898c]">Your percentage will appear after a session is finalised.</p>
                )}
                <Link className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-[#0d7c6e] hover:underline" href={`/student/courses/${course.course_offering_id}`}>
                  Course details <ArrowRight aria-hidden="true" size={13} />
                </Link>
              </Panel>
            ))}
          </div>
          <Panel className="mt-5">
            <h2 className="m-0 text-[14px] font-semibold text-[#0f2426]">Attendance projections</h2>
            <p className="mb-0 mt-1 text-[12px] leading-relaxed text-[#5a6d70]">
              Projections are not available yet. Your attendance percentages above are based only on finalised registers, not estimates.
            </p>
          </Panel>
        </>
      ) : (
        <Panel>
          <h2 className="m-0 text-[15px] font-semibold text-[#0f2426]">No registered courses</h2>
          <p className="mb-0 mt-1 text-[13px] text-[#5a6d70]">Your course progress will appear after official registrations are available.</p>
        </Panel>
      )}
    </>
  );
}

export function ProjectionView() {
  return (
    <div className="max-w-2xl">
      <PageHeading
        description="Estimated attendance forecasting is not part of the current attendance release."
        eyebrow="My progress"
        title="Projections are not available yet"
      />
      <Panel>
        <p className="m-0 text-[13px] leading-relaxed text-[#5a6d70]">
          This page will become available when projections are implemented and clearly separated from official attendance records.
        </p>
        <Link className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0d7c6e] px-4 text-[12px] font-medium text-white hover:bg-[#096559]" href="/student/progress">
          View attendance progress <ArrowRight aria-hidden="true" size={14} />
        </Link>
      </Panel>
    </div>
  );
}

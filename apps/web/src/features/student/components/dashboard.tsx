"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  TrendingUp,
} from "lucide-react";
import { useGetSessionQuery } from "@/features/auth/api/auth-api";
import {
  attendancePercentage,
  demoAttendance,
  demoCourses,
  demoLiveClass,
  overallAttendance,
} from "../data/demo-data";
import { AttendanceRing } from "@/components/workspace-charts";
import { StatusBadge } from "@/components/workspace-ui";
import {
  AttendanceMeter,
  DemoNotice,
  PageHeading,
  Panel,
} from "./student-ui";

function CourseCard({
  course,
}: {
  course: (typeof demoCourses)[number];
}) {
  const attendance = attendancePercentage(course);
  const onTrack = attendance >= course.minimum;

  return (
    <Link
      className="group flex flex-col rounded-xl border border-[#e4e8e7] bg-white p-4 shadow-[0_1px_2px_rgba(12,36,38,0.03)] transition hover:border-[#b9cec9] hover:shadow-[0_6px_18px_rgba(12,36,38,0.06)]"
      href={`/student/courses/${course.slug}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center rounded-md border border-[#e4e8e7] bg-[#f8faf9] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0f2426]">
          {course.code}
        </span>
        <StatusBadge dot tone={onTrack ? "success" : "warning"}>
          {onTrack ? "On track" : "At risk"}
        </StatusBadge>
      </div>

      <h3 className="m-0 text-[14px] font-semibold leading-snug text-[#0f2426] group-hover:text-[#0d7c6e]">
        {course.title}
      </h3>
      <p className="mb-4 mt-0.5 truncate text-[12px] text-[#5a6d70]">
        {course.lecturer}
      </p>

      <div className="mt-auto">
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <span className="text-[22px] font-semibold leading-none tracking-[-0.03em] text-[#0f2426] tabular-nums">
            {attendance}%
          </span>
          <span className="text-[11px] text-[#5a6d70] tabular-nums">
            {course.sessionsAttended}/{course.sessionsTotal} sessions
          </span>
        </div>
        <AttendanceMeter minimum={course.minimum} value={attendance} />
        <p className="mb-0 mt-2.5 flex items-center justify-between text-[11px] text-[#5a6d70]">
          <span className="truncate">{course.nextClass}</span>
          <ArrowUpRight
            aria-hidden="true"
            className="shrink-0 text-[#9aa8aa] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0d7c6e]"
            size={14}
          />
        </p>
      </div>
    </Link>
  );
}

export function StudentDashboard() {
  const { data: user } = useGetSessionQuery();
  const firstName = user?.first_name?.trim() || "Tolu";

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
        description="Here’s your live check-in window and semester standing."
        eyebrow="Monday, 7 December 2026"
        title={`Good morning, ${firstName}`}
      />

      {/* Top row: Live session hero + Semester Pulse ring */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,0.9fr)]">
        <section className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#193b3c] bg-[#0c2426] p-5 text-white shadow-[0_4px_20px_rgba(12,36,38,0.12)] sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[radial-gradient(circle,rgba(52,198,165,0.22),transparent_68%)]"
          />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34c6a5]/30 bg-[#34c6a5]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#8ef0d6]">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5cd6b8] opacity-75" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-[#5cd6b8]" />
                </span>
                Live check-in open
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.08] px-2.5 py-1 font-mono text-[12px] font-medium text-[#d7ece8] tabular-nums">
                <Clock3 aria-hidden="true" size={13} />
                {demoLiveClass.closesIn} left
              </span>
            </div>

            <div className="mt-5">
              <p className="m-0 font-mono text-[12px] font-medium text-[#8cbab4]">
                {demoLiveClass.courseCode} · {demoLiveClass.lecture}
              </p>
              <h2 className="mb-0 mt-1 text-[22px] font-semibold leading-tight tracking-[-0.02em] text-white sm:text-[26px]">
                {demoLiveClass.courseTitle}
              </h2>
              <p className="mb-0 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#a9c7c4]">
                <span>{demoLiveClass.lecturer}</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin aria-hidden="true" size={12} />
                  {demoLiveClass.room}
                </span>
              </p>
            </div>
          </div>

          <div className="relative mt-6 flex flex-wrap items-center gap-3">
            <Link
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#5cd6b8] px-4 text-[13px] font-semibold text-[#0b2324] transition hover:bg-[#7ce2c9]"
              href={`/student/attendance?course=${demoLiveClass.courseSlug}`}
            >
              Mark attendance
              <ArrowRight aria-hidden="true" size={15} />
            </Link>
            <Link
              className="inline-flex h-10 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] px-4 text-[13px] font-medium text-white transition hover:bg-white/[0.12]"
              href={`/student/courses/${demoLiveClass.courseSlug}`}
            >
              Course details
            </Link>
            <span className="ml-auto hidden text-[11px] text-[#8cbab4] sm:inline">
              Sample preview session
            </span>
          </div>
        </section>

        <Panel className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="m-0 text-[12px] font-medium text-[#5a6d70]">Semester pulse</p>
              <StatusBadge tone="success">Above 75%</StatusBadge>
            </div>
            <div className="mt-4 flex items-center gap-4">
              <AttendanceRing percentage={overallAttendance.percentage} size={92} strokeWidth={8} />
              <div className="min-w-0 flex-1">
                <p className="m-0 text-[20px] font-semibold leading-tight tracking-[-0.025em] text-[#0f2426] tabular-nums">
                  {overallAttendance.attended}
                  <span className="text-[14px] font-normal text-[#78898c]">
                    {" "}
                    / {overallAttendance.total}
                  </span>
                </p>
                <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">
                  sessions attended across {demoCourses.length} courses
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#edf1f0] pt-4">
            <div>
              <p className="m-0 text-[11px] text-[#78898c]">Next class</p>
              <p className="mb-0 mt-0.5 text-[13px] font-semibold text-[#0f2426] tabular-nums">
                Today, 10:00
              </p>
            </div>
            <div>
              <p className="m-0 text-[11px] text-[#78898c]">Venue</p>
              <p className="mb-0 mt-0.5 flex items-center gap-1 text-[13px] font-semibold text-[#0f2426]">
                <MapPin aria-hidden="true" className="text-[#0d7c6e]" size={13} />
                LT 2
              </p>
            </div>
          </div>
        </Panel>
      </div>

      {/* Courses grid */}
      <section className="mt-7">
        <div className="mb-3.5 flex items-center justify-between gap-4">
          <div>
            <h2 className="m-0 text-[15px] font-semibold tracking-[-0.015em] text-[#0f2426]">
              My courses
            </h2>
            <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">
              Semester 1 attendance compared to the 75% minimum
            </p>
          </div>
          <Link
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0d7c6e] hover:underline"
            href="/student/courses"
          >
            View all
            <ArrowRight aria-hidden="true" size={14} />
          </Link>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {demoCourses.map((course) => (
            <CourseCard course={course} key={course.slug} />
          ))}
        </div>
      </section>

      {/* Bottom split: Recent check-ins + Support callout */}
      <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.9fr)]">
        <Panel>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="m-0 text-[14px] font-semibold text-[#0f2426]">
                Recent attendance
              </h2>
              <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">
                Latest recorded sessions
              </p>
            </div>
            <Link
              className="text-[12px] font-medium text-[#0d7c6e] hover:underline"
              href="/student/history"
            >
              Full history →
            </Link>
          </div>
          <ul className="m-0 divide-y divide-[#edf1f0] list-none p-0">
            {demoAttendance.map((record) => (
              <li
                className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                key={`${record.courseCode}-${record.date}-${record.session}`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`grid size-8 shrink-0 place-items-center rounded-lg border ${
                      record.status === "Present"
                        ? "border-[#cde8df] bg-[#ecf8f3] text-[#0e6f56]"
                        : "border-[#f0dfb9] bg-[#fef6e6] text-[#905c0f]"
                    }`}
                  >
                    <CheckCircle2 aria-hidden="true" size={14} />
                  </span>
                  <div className="min-w-0">
                    <p className="m-0 truncate text-[13px] font-medium text-[#0f2426]">
                      <span className="font-mono text-[11px] font-semibold text-[#5a6d70]">
                        {record.courseCode}
                      </span>{" "}
                      · {record.session}
                    </p>
                    <p className="m-0 text-[11px] text-[#78898c] tabular-nums">
                      {record.date}, {record.time} · {record.assurance}
                    </p>
                  </div>
                </div>
                <StatusBadge
                  tone={
                    record.status === "Present"
                      ? "success"
                      : record.status === "Absent"
                        ? "warning"
                        : "neutral"
                  }
                >
                  {record.status}
                </StatusBadge>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="flex flex-col justify-between bg-[#f8faf9]">
          <div>
            <span className="grid size-9 place-items-center rounded-lg border border-[#d4e9e3] bg-[#ebf6f3] text-[#0d7c6e]">
              <CalendarDays aria-hidden="true" size={17} />
            </span>
            <h2 className="mb-0 mt-3 text-[14px] font-semibold text-[#0f2426]">
              Stay ahead of the minimum
            </h2>
            <p className="mb-0 mt-1 text-[12px] leading-relaxed text-[#5a6d70]">
              CSC 403 is currently at 70%. Opt in to weekly attendance projections to see what it takes to finish above 75%.
            </p>
          </div>
          <Link
            className="mt-4 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0d7c6e] px-3.5 text-[12px] font-medium text-white transition hover:bg-[#096559]"
            href="/student/progress"
          >
            Open progress &amp; projections
            <ArrowRight aria-hidden="true" size={14} />
          </Link>
        </Panel>
      </div>

      <div className="mt-5">
        <DemoNotice />
      </div>
    </>
  );
}

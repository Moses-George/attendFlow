"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Clock3,
  MapPin,
} from "lucide-react";
import { useGetSessionQuery } from "@/features/auth/api/auth-api";
import {
  attendancePercentage,
  demoCourses,
  demoLiveClass,
  overallAttendance,
} from "../data/demo-data";
import {
  AttendanceMeter,
  DemoNotice,
  PageHeading,
  Panel,
  PrimaryLink,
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
      className="group rounded-2xl border border-[#d9e5e9] bg-white p-4 transition hover:border-[#a7ccc7] hover:shadow-[0_8px_26px_rgba(24,68,70,0.07)] sm:p-5"
      href={`/student/courses/${course.slug}`}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <span className="inline-flex min-w-[82px] items-center justify-center rounded-lg bg-[#e2f3ee] px-3 py-2 text-[10px] font-bold text-[#008577]">
          {course.code}
        </span>
        <span className="text-2xl font-bold leading-none tracking-tight text-[#173b3d]">
          {attendance}%
        </span>
      </div>
      <h3 className="mb-3 mt-0 text-sm font-semibold text-[#173b3d] sm:text-base">
        {course.title}
      </h3>
      <AttendanceMeter value={attendance} minimum={course.minimum} />
      <p
        className={`mb-0 mt-2 text-[11px] ${
          onTrack ? "text-[#567176]" : "font-medium text-[#895b1e]"
        }`}
      >
        {course.sessionsAttended} of {course.sessionsTotal} sessions
        <span className="px-1.5">·</span>
        {onTrack ? "On track" : `Below ${course.minimum}% minimum`}
      </p>
    </Link>
  );
}

export function StudentDashboard() {
  const { data: user } = useGetSessionQuery();
  const firstName = user?.first_name?.trim() || "Tolu";

  return (
    <>
      <PageHeading
        eyebrow="Monday, 7 December / Demo"
        title={`Good morning, ${firstName}.`}
        description="Here’s what’s happening with your classes today."
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.85fr)]">
        <section className="relative isolate min-h-[250px] overflow-hidden rounded-[24px] bg-[linear-gradient(115deg,#103538,#135e58)] p-5 text-white sm:min-h-[270px] sm:p-7">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 -z-10 size-[330px] rounded-full border border-white/10 after:absolute after:inset-8 after:rounded-full after:border after:border-white/10 before:absolute before:inset-16 before:rounded-full before:border before:border-white/10" />
          <span className="inline-flex items-center gap-2 rounded-full bg-[#266b61] px-4 py-2 text-[10px] font-bold uppercase tracking-wide text-[#c7f7e6]">
            <span className="size-2 rounded-full bg-[#a8f3d8]" />
            Live check-in
          </span>
          <h2 className="mb-1 mt-4 max-w-2xl text-2xl font-bold tracking-tight sm:text-[30px]">
            {demoLiveClass.courseTitle}
          </h2>
          <p className="mb-0 text-sm text-[#d4e8e6]">
            {demoLiveClass.courseCode}
            <span className="px-2">/</span>
            {demoLiveClass.lecture}
          </p>
          <p className="mb-4 mt-3 flex items-center gap-2 text-sm font-semibold text-[#aaf0d8]">
            <Clock3 aria-hidden="true" size={16} />
            Closes in {demoLiveClass.closesIn}
          </p>
          <PrimaryLink
            className="relative max-w-[360px] bg-[#acf1d7] text-[#143d3e] hover:bg-[#c1f7e3]"
            href={`/student/attendance?course=${demoLiveClass.courseSlug}`}
            icon={ArrowRight}
          >
            Mark attendance
          </PrimaryLink>
          <p className="mb-0 mt-3 text-[11px] text-[#c3dcda]">
            Sample class for the dashboard preview
          </p>
        </section>

        <Panel className="flex flex-col justify-center">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#008577]">
            Semester pulse
          </p>
          <p className="m-0 text-[27px] font-bold tracking-tight text-[#173b3d] sm:text-3xl">
            {overallAttendance.percentage}% overall
          </p>
          <div className="mt-3">
            <AttendanceMeter value={overallAttendance.percentage} />
          </div>
          <p className="mb-0 mt-2 text-xs text-[#59747a]">
            {overallAttendance.attended} of {overallAttendance.total} sessions attended
            <span className="px-1">·</span>
            {demoCourses.length} courses
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#e8eff0] pt-4">
            <div>
              <p className="mb-1 text-[10px] uppercase tracking-wide text-[#69848a]">
                Next class
              </p>
              <p className="m-0 text-xs font-semibold">Today, 10:00</p>
            </div>
            <div>
              <p className="mb-1 text-[10px] uppercase tracking-wide text-[#69848a]">
                Location
              </p>
              <p className="m-0 flex items-center gap-1 text-xs font-semibold">
                <MapPin aria-hidden="true" size={13} />
                LT 2
              </p>
            </div>
          </div>
        </Panel>
      </div>

      <section className="mt-7 sm:mt-9">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <p className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-[#008577]">
              <BookOpen aria-hidden="true" size={14} />
              Your semester
            </p>
            <h2 className="m-0 text-xl font-bold tracking-tight sm:text-2xl">
              My courses
            </h2>
          </div>
          <Link
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#007f73] hover:underline sm:text-sm"
            href="/student/courses"
          >
            View all <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {demoCourses.map((course) => (
            <CourseCard course={course} key={course.slug} />
          ))}
        </div>
      </section>

      <Panel className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eef6f5] text-[#008577]">
            <CalendarDays aria-hidden="true" size={19} />
          </span>
          <div>
            <h2 className="m-0 text-sm font-semibold">Stay on top of attendance</h2>
            <p className="mb-0 mt-1 text-xs leading-relaxed text-[#59747a]">
              Review each class and see where you stand against the course minimum.
            </p>
          </div>
        </div>
        <Link
          className="shrink-0 text-sm font-semibold text-[#007f73] hover:underline"
          href="/student/progress"
        >
          View my progress <ArrowRight aria-hidden="true" className="inline" size={15} />
        </Link>
      </Panel>
      <div className="mt-5">
        <DemoNotice />
      </div>
    </>
  );
}

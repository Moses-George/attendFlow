import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, Clock3, MapPin, UserRound } from "lucide-react";
import { attendancePercentage, demoCourses } from "../data/demo-data";
import { StatusBadge } from "@/components/workspace-ui";
import { AttendanceMeter, DemoNotice, PageHeading, Panel } from "./student-ui";

export function CoursesView() {
  return (
    <>
      <PageHeading
        description="Your registered courses and attendance standing for this semester."
        eyebrow="Semester 1 · 2026/27"
        title="My courses"
      />
      <div className="mb-5">
        <DemoNotice />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {demoCourses.map((course) => {
          const percentage = attendancePercentage(course);
          const isOnTrack = percentage >= course.minimum;
          return (
            <Link
              className="group flex flex-col rounded-xl border border-[#e4e8e7] bg-white p-5 shadow-[0_1px_2px_rgba(12,36,38,0.03)] transition hover:border-[#b9cec9] hover:shadow-[0_6px_18px_rgba(12,36,38,0.06)]"
              href={`/student/courses/${course.slug}`}
              key={course.slug}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex rounded-md border border-[#e4e8e7] bg-[#f8faf9] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0f2426]">
                      {course.code}
                    </span>
                    <StatusBadge tone={isOnTrack ? "success" : "warning"}>
                      {isOnTrack ? "On track" : "Below minimum"}
                    </StatusBadge>
                  </div>
                  <h2 className="mb-0 mt-2.5 text-[16px] font-semibold tracking-[-0.015em] text-[#0f2426] group-hover:text-[#0d7c6e]">
                    {course.title}
                  </h2>
                  <p className="mb-0 mt-1 flex items-center gap-1.5 text-[12px] text-[#5a6d70]">
                    <UserRound aria-hidden="true" size={13} />
                    {course.lecturer}
                  </p>
                </div>
                <span
                  className={`text-[26px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${
                    isOnTrack ? "text-[#0f2426]" : "text-[#905c0f]"
                  }`}
                >
                  {percentage}%
                </span>
              </div>

              <div className="mt-5">
                <AttendanceMeter minimum={course.minimum} value={percentage} />
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#5a6d70] tabular-nums">
                <span>
                  {course.sessionsAttended} / {course.sessionsTotal} sessions · Min {course.minimum}%
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin aria-hidden="true" size={12} />
                  {course.room}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#edf1f0] pt-3.5 text-[12px]">
                <span className="flex items-center gap-1.5 text-[#5a6d70]">
                  <BookOpen aria-hidden="true" size={14} />
                  Next: <span className="font-medium text-[#0f2426]">{course.nextClass}</span>
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#0d7c6e]">
                  Details
                  <ArrowRight aria-hidden="true" className="transition group-hover:translate-x-0.5" size={14} />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}

export function CourseDetail({ courseSlug }: { courseSlug: string }) {
  const course = demoCourses.find((item) => item.slug === courseSlug);

  if (!course) {
    return (
      <div className="max-w-2xl">
        <PageHeading
          description="This course is not in the current demo schedule."
          eyebrow="My courses"
          title="Course not found"
        />
        <Link
          className="inline-flex h-9 items-center rounded-lg border border-[#d6dedd] bg-white px-3.5 text-[13px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
          href="/student/courses"
        >
          Back to my courses
        </Link>
      </div>
    );
  }

  const percentage = attendancePercentage(course);
  const onTrack = percentage >= course.minimum;

  return (
    <>
      <p className="mb-2 text-[12px] text-[#5a6d70]">
        <Link className="hover:text-[#0d7c6e] hover:underline" href="/student/courses">
          My courses
        </Link>
        <span className="px-2 text-[#cbd5d3]">/</span>
        <span className="font-mono font-medium text-[#0f2426]">{course.code}</span>
      </p>

      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="m-0 text-[22px] font-semibold leading-tight tracking-[-0.025em] text-[#0f2426] sm:text-[26px]">
            {course.title}
          </h1>
          <p className="mb-0 mt-1 text-[13px] text-[#5a6d70]">
            {course.lecturer} · Semester 1, 2026/27 · {course.room}
          </p>
        </div>
        <StatusBadge tone={onTrack ? "success" : "warning"}>
          {onTrack ? "On track" : `Below ${course.minimum}% minimum`}
        </StatusBadge>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.85fr)]">
        <Panel>
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <p className="m-0 text-[12px] font-medium text-[#5a6d70]">Your attendance</p>
              <p className="mb-0 mt-1 text-[32px] font-semibold leading-none tracking-[-0.035em] text-[#0f2426] tabular-nums">
                {percentage}%
              </p>
            </div>
            <span className="rounded-md border border-[#e4e8e7] bg-[#f8faf9] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0f2426]">
              {course.code}
            </span>
          </div>
          <div className="mt-4">
            <AttendanceMeter minimum={course.minimum} value={percentage} />
          </div>
          <p className="mb-0 mt-2.5 text-[12px] text-[#5a6d70] tabular-nums">
            {course.sessionsAttended} / {course.sessionsTotal} sessions attended · Minimum {course.minimum}%
          </p>
        </Panel>

        <section
          className={`flex flex-col justify-center rounded-xl border p-5 ${
            onTrack
              ? "border-[#cde8df] bg-[#ecf8f3]"
              : "border-[#f0dfb9] bg-[#fef9ec]"
          }`}
        >
          <h2 className={`m-0 text-[14px] font-semibold ${onTrack ? "text-[#0e6f56]" : "text-[#8c590c]"}`}>
            {onTrack ? `Above the ${course.minimum}% minimum` : "Attendance needs attention"}
          </h2>
          <p className="mb-0 mt-1.5 text-[13px] leading-relaxed text-[#3a5054]">
            {onTrack
              ? `Keep showing up. You have attended ${course.sessionsAttended} of the ${course.sessionsTotal} recorded sessions.`
              : `Attend the next sessions to move toward the ${course.minimum}% course minimum.`}
          </p>
        </section>
      </div>

      <section className="mt-4 flex flex-col justify-between gap-4 rounded-xl border border-[#193b3c] bg-[#0c2426] p-5 text-white sm:flex-row sm:items-center sm:p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#8ef0d6]">
            <Clock3 aria-hidden="true" size={13} />
            Today · 10:00–12:00 · Open in demo
          </span>
          <h2 className="mb-0 mt-1.5 text-[18px] font-semibold text-white">
            Lecture 21 · Neural networks
          </h2>
          <p className="mb-0 mt-1 flex items-center gap-1.5 text-[12px] text-[#a9c7c4]">
            <MapPin aria-hidden="true" size={12} />
            {course.room}
          </p>
        </div>
        <Link
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#5cd6b8] px-5 text-[13px] font-semibold text-[#0b2324] transition hover:bg-[#7ce2c9]"
          href={`/student/attendance?course=${course.slug}`}
        >
          Mark attendance
          <ArrowRight aria-hidden="true" size={15} />
        </Link>
      </section>

      <section className="mt-7">
        <h2 className="mb-3 text-[15px] font-semibold text-[#0f2426]">Recent sessions</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            ["03 Dec", "Expert systems", "Present", "Standard"],
            ["30 Nov", "Search strategies", "Present", "Enhanced"],
            ["26 Nov", "Knowledge representation", "Absent", "No mark"],
          ].map(([date, topic, status, assurance]) => (
            <Panel className="p-4" key={topic}>
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#5a6d70]">
                  <CalendarDays aria-hidden="true" size={12} />
                  {date}
                </span>
                <StatusBadge tone={status === "Present" ? "success" : "warning"}>
                  {status}
                </StatusBadge>
              </div>
              <p className="mb-0 mt-2.5 text-[14px] font-semibold text-[#0f2426]">{topic}</p>
              <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">{assurance}</p>
            </Panel>
          ))}
        </div>
      </section>

      <div className="mt-5">
        <DemoNotice />
      </div>
    </>
  );
}

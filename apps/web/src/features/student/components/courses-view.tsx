import Link from "next/link";
import { ArrowRight, BookOpen, UserRound } from "lucide-react";
import { attendancePercentage, demoCourses } from "../data/demo-data";
import {
  AttendanceMeter,
  DemoNotice,
  PageHeading,
  Panel,
} from "./student-ui";

export function CoursesView() {
  return (
    <>
      <PageHeading
        eyebrow="Semester 1 · 2026/27"
        title="My courses"
        description="Your registered courses and attendance at a glance."
      />
      <DemoNotice />
      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        {demoCourses.map((course) => {
          const percentage = attendancePercentage(course);
          const isOnTrack = percentage >= course.minimum;
          return (
            <Panel className="p-0" key={course.slug}>
              <Link
                className="block rounded-2xl p-5 transition hover:bg-[#fbfdfd] sm:p-6"
                href={`/student/courses/${course.slug}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex rounded-lg bg-[#e2f3ee] px-3 py-1.5 text-[10px] font-bold text-[#008577]">
                      {course.code}
                    </span>
                    <h2 className="mb-0 mt-3 text-lg font-bold text-[#173b3d]">
                      {course.title}
                    </h2>
                    <p className="mb-0 mt-1 flex items-center gap-1.5 text-xs text-[#59747a]">
                      <UserRound aria-hidden="true" size={14} />
                      {course.lecturer}
                    </p>
                  </div>
                  <span
                    className={`text-2xl font-bold ${
                      isOnTrack ? "text-[#173b3d]" : "text-[#9a651c]"
                    }`}
                  >
                    {percentage}%
                  </span>
                </div>
                <div className="mt-5">
                  <AttendanceMeter value={percentage} minimum={course.minimum} />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#59747a]">
                  <span>
                    {course.sessionsAttended} / {course.sessionsTotal} sessions
                    <span className="px-1.5">·</span>
                    Minimum {course.minimum}%
                  </span>
                  <span className={isOnTrack ? "text-[#007f73]" : "text-[#9a651c]"}>
                    {isOnTrack ? "On track" : "Below course minimum"}
                  </span>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[#e8eff0] pt-4 text-xs text-[#59747a]">
                  <span className="flex items-center gap-2">
                    <BookOpen aria-hidden="true" size={15} />
                    Next: {course.nextClass}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#007f73]">
                    Course details <ArrowRight aria-hidden="true" size={15} />
                  </span>
                </div>
              </Link>
            </Panel>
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
          eyebrow="My courses"
          title="Course not found"
          description="This course is not in the current demo schedule."
        />
        <Link
          className="text-sm font-semibold text-[#007f73] hover:underline"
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
      <p className="mb-3 text-[10px] font-bold uppercase tracking-wide text-[#008577]">
        <Link className="hover:underline" href="/student/courses">
          My courses
        </Link>
        <span className="px-2">/</span>
        {course.code}
      </p>
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="m-0 text-[30px] font-bold leading-tight tracking-tight text-[#173b3d] sm:text-4xl">
            {course.title}
          </h1>
          <p className="mb-0 mt-2 text-sm text-[#59747a]">
            {course.lecturer} <span className="px-1">·</span> Semester 1
          </p>
        </div>
        <span className="w-fit rounded-lg bg-[#e2f3ee] px-3 py-2 text-xs font-bold text-[#008577]">
          {course.code}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.8fr)]">
        <Panel>
          <div className="flex items-center justify-between gap-3">
            <h2 className="m-0 text-base font-semibold">{course.code}</h2>
            <span className="text-xl font-bold">{percentage}%</span>
          </div>
          <p className="mb-3 mt-2 text-xs text-[#59747a]">Your attendance</p>
          <AttendanceMeter value={percentage} minimum={course.minimum} />
          <p className="mb-0 mt-2 text-[11px] text-[#59747a]">
            {course.sessionsAttended} / {course.sessionsTotal} sessions
            <span className="px-1.5">·</span>
            Minimum {course.minimum}%
          </p>
        </Panel>
        <Panel
          className={
            onTrack
              ? "border-[#d0e9e3] bg-[#e5f5f0]"
              : "border-[#f0dfbd] bg-[#fff7e8]"
          }
        >
          <h2 className={`m-0 text-sm font-semibold ${onTrack ? "text-[#007f73]" : "text-[#895b1e]"}`}>
            {onTrack ? `You’re above the ${course.minimum}% minimum` : "Attendance needs attention"}
          </h2>
          <p className="mb-0 mt-2 text-xs leading-relaxed text-[#36565b]">
            {onTrack
              ? `Keep showing up. You have attended ${course.sessionsAttended} of the ${course.sessionsTotal} recorded sessions.`
              : `Attend the next sessions to move toward the ${course.minimum}% course minimum.`}
          </p>
        </Panel>
      </div>

      <Panel className="mt-4">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#008577]">
          Today · 10:00–12:00
        </p>
        <h2 className="m-0 text-lg font-semibold">Lecture 21 · Neural networks</h2>
        <p className="mb-4 mt-2 text-sm text-[#59747a]">
          {course.room} <span className="px-1">·</span> Attendance open in demo
        </p>
        <Link
          className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#008577] px-5 text-sm font-semibold text-white transition hover:bg-[#006f65] sm:w-auto sm:min-w-64"
          href={`/student/attendance?course=${course.slug}`}
        >
          Mark attendance
        </Link>
      </Panel>

      <section className="mt-7">
        <h2 className="mb-3 text-lg font-bold">Recent sessions</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            ["03 Dec · Expert systems", "Present · Standard"],
            ["30 Nov · Search strategies", "Present · Enhanced"],
            ["26 Nov · Knowledge representation", "Absent"],
          ].map(([session, status]) => (
            <Panel className="p-4" key={session}>
              <p className="m-0 text-sm font-medium">{session}</p>
              <p
                className={`mb-0 mt-2 text-xs ${
                  status.startsWith("Absent") ? "text-[#9a651c]" : "text-[#008577]"
                }`}
              >
                {status}
              </p>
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

import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  Plus,
  Radio,
  ShieldAlert,
  TrendingUp,
  Users,
} from "lucide-react";
import { lecturerCourses, attendanceTrend } from "../data/demo-data";
import { AttendanceBarChart } from "@/components/workspace-charts";
import { DemoTable, PageHeading, Panel, PrimaryLink, StatCard, StatusBadge } from "@/components/workspace-ui";

export function OverviewView({ lecturerName = "Dr. Chidi Okafor" }: { lecturerName?: string }) {
  const totalStudents = lecturerCourses.reduce((total, course) => total + course.enrolled, 0);
  const averageAttendance = Math.round(
    lecturerCourses.reduce((total, course) => total + course.attendance, 0) / lecturerCourses.length,
  );
  const liveProgress = Math.round((104 / 120) * 100);

  return (
    <>
      <PageHeading
        action={
          <PrimaryLink href="/lecturer/sessions/new">
            <Plus aria-hidden="true" size={15} />
            Start session
          </PrimaryLink>
        }
        description="Monday, 7 December 2026 · Semester 1"
        eyebrow="Teaching overview"
        title={`Good morning, ${lecturerName}`}
      />

      {/* KPI Strip */}
      <div className="mb-4 grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <StatCard
          icon={<Users size={15} />}
          label="Registered students"
          note="Across 3 active offerings"
          value={String(totalStudents)}
        />
        <StatCard
          icon={<TrendingUp size={15} />}
          label="Average attendance"
          note="+2.1% vs last 4 sessions"
          tone="accent"
          value={`${averageAttendance}%`}
        />
        <StatCard
          icon={<ClipboardList size={15} />}
          label="Needs review"
          note="3 attempts · 2 flags · 4 corrections"
          tone="warning"
          value="9"
        />
        <StatCard
          icon={<ShieldAlert size={15} />}
          label="Support opportunities"
          note="Weekly early-warning list"
          value="12"
        />
      </div>

      {/* Main Analytics + Live Session Control */}
      <div className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(290px,0.9fr)]">
        <Panel
          action={
            <Link
              className="text-[12px] font-medium text-[#0d7c6e] hover:underline"
              href="/lecturer/reports"
            >
              Full report →
            </Link>
          }
          description="Attendance percentage across the last 12 sessions"
          title="Attendance trend"
        >
          <div className="pt-2">
            <AttendanceBarChart
              ariaLabel="Attendance by the last 12 sessions"
              height={210}
              minimum={75}
              values={attendanceTrend}
            />
          </div>
        </Panel>

        <section className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#193b3c] bg-[#0c2426] p-5 text-white shadow-[0_4px_20px_rgba(12,36,38,0.12)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-[radial-gradient(circle,rgba(52,198,165,0.22),transparent_68%)]"
          />
          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34c6a5]/30 bg-[#34c6a5]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#8ef0d6]">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5cd6b8] opacity-75" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-[#5cd6b8]" />
                </span>
                Live now
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#8cbab4]">
                <Radio aria-hidden="true" size={12} />
                LT 2
              </span>
            </div>

            <div className="mt-5">
              <p className="m-0 font-mono text-[12px] font-medium text-[#8cbab4]">CSC 401</p>
              <h2 className="mb-0 mt-0.5 text-[20px] font-semibold tracking-[-0.02em] text-white">
                Artificial Intelligence
              </h2>
              <p className="mb-0 mt-0.5 text-[12px] text-[#a9c7c4]">Lecture 21 · Window open</p>
            </div>

            <div className="mt-5">
              <div className="mb-1.5 flex items-baseline justify-between text-[12px] tabular-nums">
                <span className="text-[#cde8df]">
                  <strong className="text-[18px] font-semibold text-white">104</strong> / 120 marked
                </span>
                <span className="font-mono text-[#8ef0d6]">{liveProgress}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#5cd6b8]"
                  style={{ width: `${liveProgress}%` }}
                />
              </div>
              <p className="mb-0 mt-2 text-[11px] text-[#a9c7c4] tabular-nums">
                8 verifying · 3 queued for human review
              </p>
            </div>
          </div>

          <Link
            className="relative mt-5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#5cd6b8] px-4 text-[13px] font-semibold text-[#0b2324] transition hover:bg-[#7ce2c9]"
            href="/lecturer/sessions/live"
          >
            Open session control
            <ArrowRight aria-hidden="true" size={14} />
          </Link>
        </section>
      </div>

      {/* Courses Table */}
      <Panel
        action={
          <Link
            className="text-[12px] font-medium text-[#0d7c6e] hover:underline"
            href="/lecturer/courses"
          >
            View all →
          </Link>
        }
        description="Assigned offerings for Semester 1, 2026/27"
        title="Your courses"
      >
        <DemoTable
          headers={["Course", "Next session", "Enrolled", "Attendance", "Status", "Action"]}
          rows={lecturerCourses.map((course) => [
            <span className="flex flex-col" key="course">
              <span className="font-medium text-[#0f2426]">
                <span className="mr-1.5 rounded border border-[#e4e8e7] bg-[#f8faf9] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0f2426]">
                  {course.code}
                </span>
                {course.title}
              </span>
              <span className="mt-0.5 text-[11px] text-[#78898c]">{course.room}</span>
            </span>,
            <span className="text-[12px] text-[#4f6366] tabular-nums" key="next">
              {course.nextSession}
            </span>,
            <span className="font-medium tabular-nums" key="enrolled">
              {course.enrolled}
            </span>,
            <span className="inline-flex items-center gap-2 tabular-nums" key="rate">
              <span className="h-1.5 w-14 overflow-hidden rounded-full bg-[#eaefee]">
                <span
                  className="block h-full rounded-full bg-[#0d7c6e]"
                  style={{ width: `${course.attendance}%` }}
                />
              </span>
              <span className="font-semibold text-[#0f2426]">{course.attendance}%</span>
            </span>,
            <StatusBadge
              key="status"
              tone={course.nextSession.includes("Live") ? "success" : "neutral"}
            >
              {course.nextSession.includes("Live") ? "Live" : "Scheduled"}
            </StatusBadge>,
            <Link
              className="whitespace-nowrap text-[12px] font-medium text-[#0d7c6e] hover:underline"
              href={`/lecturer/courses/${course.slug}`}
              key="action"
            >
              Open →
            </Link>,
          ])}
        />
        <p className="mb-0 mt-3 text-[11px] text-[#78898c]">
          Showing {lecturerCourses.length} offerings · Demo dataset
        </p>
      </Panel>
    </>
  );
}

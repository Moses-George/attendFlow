import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { lecturerCourses, attendanceTrend } from "../data/demo-data";
import { DemoTable, PageHeading, Panel, PrimaryLink, StatCard } from "@/components/workspace-ui";

export function OverviewView({ lecturerName = "Dr. Chidi Okafor" }: { lecturerName?: string }) {
  const totalStudents = lecturerCourses.reduce((total, course) => total + course.enrolled, 0);
  const averageAttendance = Math.round(
    lecturerCourses.reduce((total, course) => total + course.attendance, 0) / lecturerCourses.length,
  );

  return (
    <>
      <PageHeading
        action={<PrimaryLink href="/lecturer/sessions/new"><Plus size={16} /> Start a session</PrimaryLink>}
        description="Monday, 7 December 2026 · Semester 1"
        eyebrow="Lecturer overview"
        title={`Good morning, ${lecturerName}`}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Registered students" value={String(totalStudents)} note="Across 3 course offerings" />
        <StatCard label="Average attendance" value={`${averageAttendance}%`} note="Demo course aggregate" />
        <StatCard label="Needs your review" value="9" note="3 attempts · 2 flags · 4 corrections" />
        <StatCard label="Support opportunities" value="12" note="Weekly early-warning list" />
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(250px,0.85fr)]">
        <Panel title="A clearer view of attendance" description="Attendance by session · Percentage present">
          <div aria-label="Attendance by the last 12 sessions" className="flex h-36 items-end gap-2 border-b border-t border-[#e7eeee] px-1 pt-3" role="img">
            {attendanceTrend.map((value, index) => (
              <div className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2" key={index}>
                <div
                  className={`w-full max-w-8 rounded-t-[3px] ${index === attendanceTrend.length - 1 ? "bg-[#008577]" : "bg-[#b4d9d1]"}`}
                  style={{ height: `${value}%` }}
                  title={`Session ${index + 1}: ${value}%`}
                />
                <span className="text-[8px] text-[#71868a]">{index + 1}</span>
              </div>
            ))}
          </div>
        </Panel>

        <section className="rounded-2xl bg-[#102f32] p-5 text-white">
          <p className="m-0 flex items-center gap-1.5 text-[10px] font-semibold uppercase text-[#b6e8dc]"><span className="size-1.5 rounded-full bg-[#9ee3d1]" />Live now</p>
          <p className="mb-0 mt-4 text-2xl font-bold">CSC 401</p>
          <p className="mb-0 mt-1 text-xs leading-relaxed text-[#c1d4d3]">Artificial Intelligence<br />Lecture 21 · LT 2</p>
          <p className="mb-0 mt-4 text-xl font-semibold">104 / 120 marked</p>
          <p className="mb-4 mt-2 text-[10px] text-[#b4ceca]">8 verifying · 3 queued for review</p>
          <PrimaryLink className="w-full" href="/lecturer/sessions/live">Open session control <ArrowRight size={14} /></PrimaryLink>
        </section>
      </div>

      <Panel title="Your courses" className="p-4 sm:p-5">
        <DemoTable
          headers={["Course", "Next session", "Enrolled", "Attendance", "Action"]}
          rows={lecturerCourses.map((course) => [
            <span key="course"><strong className="font-semibold">{course.code}</strong> · {course.title}</span>,
            course.nextSession,
            course.enrolled,
            `${course.attendance}%`,
            <Link className="font-medium text-[#008577] hover:underline" href={`/lecturer/courses/${course.slug}`} key="action">View course →</Link>,
          ])}
        />
        <p className="mb-0 mt-3 text-[10px] text-[#71868a]">Showing 3 records · Demo dataset</p>
      </Panel>
    </>
  );
}

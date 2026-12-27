"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, MapPin, Plus } from "lucide-react";
import type { LecturerCourse } from "../data/demo-data";
import { lecturerCourses } from "../data/demo-data";
import { DemoTable, Notice, PageHeading, Panel, PrimaryLink, StatCard, StatusBadge } from "@/components/workspace-ui";
import { Select } from "@/components/ui/select";

export function CoursesView() {
  return (
    <>
      <PageHeading
        action={
          <PrimaryLink href="/lecturer/sessions/new">
            <Plus aria-hidden="true" size={15} />
            Start session
          </PrimaryLink>
        }
        description="Your assigned course offerings for Semester 1, 2026/27."
        eyebrow="Teaching"
        title="My courses"
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {lecturerCourses.map((course) => (
          <CourseCard course={course} key={course.code} />
        ))}
      </div>
    </>
  );
}

function CourseCard({ course }: { course: LecturerCourse }) {
  const isLive = course.nextSession.includes("Live");
  return (
    <Link
      className="group flex flex-col rounded-xl border border-[#e4e8e7] bg-white p-5 shadow-[0_1px_2px_rgba(12,36,38,0.03)] transition hover:border-[#b9cec9] hover:shadow-[0_6px_18px_rgba(12,36,38,0.06)]"
      href={`/lecturer/courses/${course.slug}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#e4e8e7] bg-[#f8faf9] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0f2426]">
          <BookOpen aria-hidden="true" className="text-[#0d7c6e]" size={12} />
          {course.code}
        </span>
        <StatusBadge tone={isLive ? "success" : "neutral"}>
          {isLive ? "Live now" : course.level}
        </StatusBadge>
      </div>

      <h2 className="m-0 text-[16px] font-semibold tracking-[-0.015em] text-[#0f2426] group-hover:text-[#0d7c6e]">
        {course.title}
      </h2>
      <p className="mb-4 mt-0.5 text-[12px] text-[#5a6d70]">
        {course.department} · {course.sessions} completed sessions
      </p>

      <div className="mb-4 grid grid-cols-2 gap-3 rounded-lg border border-[#edf1f0] bg-[#f8faf9] p-3">
        <div>
          <span className="block text-[11px] text-[#78898c]">Registered</span>
          <strong className="mt-0.5 block text-[17px] font-semibold text-[#0f2426] tabular-nums">
            {course.enrolled}
          </strong>
        </div>
        <div>
          <span className="block text-[11px] text-[#78898c]">Attendance</span>
          <strong className="mt-0.5 block text-[17px] font-semibold text-[#0d7c6e] tabular-nums">
            {course.attendance}%
          </strong>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-[#edf1f0] pt-3 text-[12px] text-[#5a6d70]">
        <span className="flex min-w-0 items-center gap-1 truncate">
          <MapPin aria-hidden="true" size={12} />
          {course.nextSession}
        </span>
        <ArrowUpRight
          aria-hidden="true"
          className="shrink-0 text-[#9aa8aa] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0d7c6e]"
          size={15}
        />
      </div>
    </Link>
  );
}

export function CourseDetailView({ course }: { course: LecturerCourse }) {
  const [activeTab, setActiveTab] = useState("Overview");
  const tabs = ["Overview", "Sessions", "Students", "Registrations", "Policy"];
  const sessions = [
    ["21 · Neural networks", "7 Dec · 10:00", "104 / 120", "Open"],
    ["20 · Expert systems", "3 Dec · 10:00", "106 / 120", "Finalised"],
    ["19 · Search strategies", "30 Nov · 10:00", "102 / 120", "Finalised"],
    ["18 · Knowledge representation", "26 Nov · 10:00", "109 / 120", "Finalised"],
  ];

  return (
    <>
      <PageHeading
        action={
          <PrimaryLink href="/lecturer/sessions/new">
            <Plus aria-hidden="true" size={15} />
            Start session
          </PrimaryLink>
        }
        description={`${course.code} · ${course.level} · ${course.department} · 2026/27`}
        eyebrow={`Courses / ${course.code}`}
        title={course.title}
      />

      <div className="mb-4 grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <StatCard label="Registered" note="Registration synced 6 Dec" value={String(course.enrolled)} />
        <StatCard label="Completed sessions" note="1 session currently open" value="20" />
        <StatCard label="Course attendance" note="Across completed sessions" tone="accent" value={`${course.attendance}%`} />
        <StatCard label="Below 75%" note="Offer support, not sanctions" tone="warning" value="12" />
      </div>

      {/* Segmented tab bar */}
      <div
        aria-label="Course sections"
        className="mb-4 inline-flex max-w-full gap-1 overflow-x-auto rounded-lg border border-[#e4e8e7] bg-[#f2f5f4] p-1"
        role="tablist"
      >
        {tabs.map((tab) => (
          <button
            aria-selected={activeTab === tab}
            className={`shrink-0 rounded-md px-3.5 py-1.5 text-[12px] font-medium transition ${
              activeTab === tab
                ? "bg-white text-[#0f2426] shadow-[0_1px_2px_rgba(12,36,38,0.08)]"
                : "text-[#5a6d70] hover:text-[#0f2426]"
            }`}
            key={tab}
            onClick={() => setActiveTab(tab)}
            role="tab"
            type="button"
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Policy" ? (
        <Notice title="Course policy">
          75% attendance minimum · Adaptive verification enabled · Code &amp; device route always available. Thresholds are managed by an administrator.
        </Notice>
      ) : activeTab === "Students" || activeTab === "Registrations" ? (
        <Panel title={activeTab === "Students" ? "Registered students" : "Course registrations"}>
          <DemoTable
            headers={["Student", "Matric number", "Status", "Attendance"]}
            rows={[
              [
                <span className="font-medium text-[#0f2426]" key="s">Tolu Adeyemi</span>,
                <span className="font-mono text-[12px] text-[#5a6d70]" key="m">CSC/2023/0142</span>,
                <StatusBadge key="st" tone="success">Registered</StatusBadge>,
                <span className="font-semibold tabular-nums" key="a">90%</span>,
              ],
              [
                <span className="font-medium text-[#0f2426]" key="s">Amina Bello</span>,
                <span className="font-mono text-[12px] text-[#5a6d70]" key="m">CSC/2023/0081</span>,
                <StatusBadge key="st" tone="warning">Registered</StatusBadge>,
                <span className="font-semibold text-[#905c0f] tabular-nums" key="a">70%</span>,
              ],
              [
                <span className="font-medium text-[#0f2426]" key="s">Daniel Eze</span>,
                <span className="font-mono text-[12px] text-[#5a6d70]" key="m">CSC/2023/0104</span>,
                <StatusBadge key="st" tone="success">Registered</StatusBadge>,
                <span className="font-semibold tabular-nums" key="a">85%</span>,
              ],
            ]}
          />
          <p className="mb-0 mt-3 text-[11px] text-[#78898c]">
            Showing a sample of {course.enrolled} registered students · Demo data
          </p>
        </Panel>
      ) : (
        <Panel title={activeTab === "Sessions" ? "Session register" : "Recent sessions"}>
          <DemoTable
            headers={["Session", "Date & time", "Marked", "Status", "Action"]}
            rows={sessions.map((row) => [
              <span className="font-medium text-[#0f2426]" key="title">{row[0]}</span>,
              <span className="font-mono text-[12px] text-[#5a6d70] tabular-nums" key="date">{row[1]}</span>,
              <span className="tabular-nums" key="marked">{row[2]}</span>,
              <StatusBadge key="status" tone={row[3] === "Open" ? "success" : "neutral"}>
                {row[3]}
              </StatusBadge>,
              <Link
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0d7c6e] hover:underline"
                href={row[3] === "Open" ? "/lecturer/sessions/live" : "/lecturer/reports"}
                key={row[0]}
              >
                {row[3] === "Open" ? "Live control" : "View report"}
                <ArrowRight aria-hidden="true" size={12} />
              </Link>,
            ])}
          />
          <p className="mb-0 mt-3 text-[11px] text-[#78898c]">Showing 4 records · Demo dataset</p>
        </Panel>
      )}
    </>
  );
}

export function SessionStartView() {
  return (
    <>
      <PageHeading
        action={<StatusBadge dot={false} tone="neutral">Draft preview</StatusBadge>}
        description="Configure the attendance window and verification policy before opening."
        eyebrow="CSC 401 / New session"
        title="Start an attendance session"
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)]">
        <Panel>
          <form className="grid gap-4" onSubmit={(event) => event.preventDefault()}>
            <Field defaultValue="Lecture 21 · Neural networks" label="Session title *" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field defaultValue="7 Dec 2026, 10:00" label="Class starts" />
              <SelectField label="Attendance window" options={["10 minutes", "15 minutes", "20 minutes"]} />
            </div>
            <Field defaultValue="Lecture Theatre 2" label="Room" />
            <SelectField
              label="Verification policy"
              options={["Adaptive verification · Course policy v2.1", "Code and trusted device", "Code only"]}
            />
            <Notice title="Random rechecks">
              Enabled · Students have 60 seconds to respond. A missed recheck creates a review note; it never removes attendance.
            </Notice>
            <button
              className="h-10 cursor-not-allowed rounded-lg bg-[#0d7c6e] px-4 text-[13px] font-medium text-white opacity-60"
              disabled
              type="button"
            >
              Open session now · Demo only
            </button>
            <p className="-mt-2 mb-0 text-center text-[11px] text-[#78898c]">
              Session creation is not connected to the API yet. No attendance window will be opened.
            </p>
          </form>
        </Panel>

        <div className="grid content-start gap-4">
          <Panel title="Before you open">
            <ul className="m-0 list-none space-y-2.5 p-0 text-[12px] text-[#4f6366]">
              {[
                `${lecturerCourses[0].enrolled} registered students`,
                "Course eligibility enforced",
                "Trusted-device proof",
                "Optional biometrics",
                "Human exception review",
              ].map((item) => (
                <li className="flex items-center gap-2" key={item}>
                  <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-[#ebf6f3] text-[10px] font-bold text-[#0d7c6e]">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <p className="mb-0 mt-4 border-t border-[#edf1f0] pt-3 text-[11px] text-[#78898c]">
              A rotating code appears only after a real session opens.
            </p>
          </Panel>
          <Notice title="Students stay in control">
            Non-biometric and lecturer-confirmation routes remain available.
          </Notice>
        </div>
      </div>
    </>
  );
}

function Field({ label, defaultValue }: { label: string; defaultValue: string }) {
  return (
    <label className="grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
      {label}
      <input
        className="h-10 rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] font-normal text-[#0f2426] outline-none focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/10"
        defaultValue={defaultValue}
      />
    </label>
  );
}

function SelectField({ label, options }: { label: string; options: string[] }) {
  return (
    <div className="grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
      <span>{label}</span>
      <Select ariaLabel={label} defaultValue={options[0]} options={options} />
    </div>
  );
}

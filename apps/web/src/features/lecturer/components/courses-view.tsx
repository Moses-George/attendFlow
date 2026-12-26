"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookOpen, Plus } from "lucide-react";
import type { LecturerCourse } from "../data/demo-data";
import { lecturerCourses } from "../data/demo-data";
import { DemoTable, Notice, PageHeading, Panel, PrimaryLink, StatCard } from "@/components/workspace-ui";

export function CoursesView() {
  return (
    <>
      <PageHeading description="Your assigned course offerings for Semester 1." eyebrow="Teaching" title="My courses" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {lecturerCourses.map((course) => <CourseCard course={course} key={course.code} />)}
      </div>
    </>
  );
}

function CourseCard({ course }: { course: LecturerCourse }) {
  return (
    <Panel className="flex flex-col" key={course.code}>
      <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-[#e3f3ef] text-[#008577]"><BookOpen size={19} /></div>
      <p className="m-0 text-xs font-semibold text-[#008577]">{course.code} · {course.level}</p>
      <h2 className="mb-0 mt-1 text-lg font-semibold text-[#24464a]">{course.title}</h2>
      <p className="mb-4 mt-1 text-xs text-[#71868a]">{course.department} · 2026/27</p>
      <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl bg-[#f2f7f7] p-3 text-xs">
        <div><span className="block text-[#71868a]">Registered</span><strong className="mt-1 block text-sm">{course.enrolled}</strong></div>
        <div><span className="block text-[#71868a]">Attendance</span><strong className="mt-1 block text-sm">{course.attendance}%</strong></div>
      </div>
      <p className="mb-4 text-xs text-[#5d777c]">Next: {course.nextSession}</p>
      <Link className="mt-auto inline-flex items-center gap-2 text-xs font-semibold text-[#008577] hover:underline" href={`/lecturer/courses/${course.slug}`}>Open course <ArrowRight size={14} /></Link>
    </Panel>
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
        action={<PrimaryLink href="/lecturer/sessions/new"><Plus size={16} /> Start a session</PrimaryLink>}
        description={`${course.code} · ${course.level} · ${course.department} · 2026/27`}
        eyebrow={`Courses / ${course.code}`}
        title={course.title}
      />
      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Registered" value={String(course.enrolled)} note="Registration synced 6 Dec" />
        <StatCard label="Completed sessions" value="20" note="1 session currently open" />
        <StatCard label="Course attendance" value={`${course.attendance}%`} note="Across completed sessions" />
        <StatCard label="Below 75%" value="12" note="Offer support, not sanctions" />
      </div>
      <div aria-label="Course sections" className="mb-4 flex gap-2 overflow-x-auto rounded-xl border border-[#dce8e9] bg-white p-2" role="tablist">
        {tabs.map((tab) => (
          <button aria-selected={activeTab === tab} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold ${activeTab === tab ? "bg-[#e2f3ee] text-[#008577]" : "text-[#60777b] hover:bg-[#f4f8f8]"}`} key={tab} onClick={() => setActiveTab(tab)} role="tab" type="button">{tab}</button>
        ))}
      </div>
      {activeTab === "Policy" ? (
        <Notice title="Course policy">75% attendance minimum · Adaptive verification enabled · Code &amp; device route always available. Thresholds are managed by an administrator.</Notice>
      ) : activeTab === "Students" || activeTab === "Registrations" ? (
        <Panel title={activeTab === "Students" ? "Registered students" : "Course registrations"}>
          <DemoTable headers={["Student", "Matric number", "Registration status", "Attendance"]} rows={[
            ["Tolu Adeyemi", "CSC/2023/0142", "Registered", "90%"],
            ["Amina Bello", "CSC/2023/0081", "Registered", "70%"],
            ["Daniel Eze", "CSC/2023/0104", "Registered", "85%"],
          ]} />
          <p className="mb-0 mt-3 text-[10px] text-[#71868a]">Showing a sample of {course.enrolled} registered students · Demo data</p>
        </Panel>
      ) : (
        <Panel title={activeTab === "Sessions" ? "Session register" : "Recent sessions"}>
          <DemoTable headers={["Session", "Date & time", "Marked", "Status", "Action"]} rows={sessions.map((row) => [
            row[0], row[1], row[2], row[3],
            <Link className="text-[#008577] hover:underline" href={row[3] === "Open" ? "/lecturer/sessions/live" : "/lecturer/reports"} key={row[0]}>{row[3] === "Open" ? "Live control →" : "View report →"}</Link>,
          ])} />
          <p className="mb-0 mt-3 text-[10px] text-[#71868a]">Showing 4 records · Demo dataset</p>
        </Panel>
      )}
    </>
  );
}

export function SessionStartView() {
  return (
    <>
      <PageHeading action={<span className="inline-flex min-h-10 items-center rounded-lg border border-[#dce8e9] bg-white px-4 text-xs font-semibold text-[#557075]">Draft preview</span>} description="Set the window and checks before students join." eyebrow="CSC 401 / New session" title="Start an attendance session" />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(260px,.85fr)]">
        <Panel>
          <form className="grid gap-4" onSubmit={(event) => event.preventDefault()}>
            <Field label="Session title *" defaultValue="Lecture 21 · Neural networks" />
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Class starts" defaultValue="7 Dec 2026, 10:00" /><SelectField label="Attendance window" options={["10 minutes", "15 minutes", "20 minutes"]} /></div>
            <Field label="Room" defaultValue="Lecture Theatre 2" />
            <SelectField label="Verification policy" options={["Adaptive verification · Course policy v2.1", "Code and trusted device", "Code only"]} />
            <Notice title="Random rechecks">Enabled · Students have 60 seconds to respond. A missed recheck creates a review note; it never removes attendance.</Notice>
            <button className="min-h-11 rounded-lg bg-[#008577] px-4 text-sm font-semibold text-white" disabled type="button">Open session now · Demo only</button>
            <p className="-mt-2 mb-0 text-center text-[11px] text-[#71868a]">Session creation is not connected to the API yet. No attendance window will be opened.</p>
          </form>
        </Panel>
        <div className="grid content-start gap-3">
          <Panel title="Before you open"><ul className="m-0 list-inside list-none space-y-2 p-0 text-xs text-[#647d81]"><li>✓ {lecturerCourses[0].enrolled} registered students</li><li>✓ Course eligibility enforced</li><li>✓ Trusted-device proof</li><li>✓ Optional biometrics</li><li>✓ Human exception review</li></ul><p className="mb-0 mt-5 text-[11px] text-[#71868a]">A rotating code appears only after a real session opens.</p></Panel>
          <Notice title="Students stay in control">Non-biometric and lecturer-confirmation routes remain available.</Notice>
        </div>
      </div>
    </>
  );
}

function Field({ label, defaultValue }: { label: string; defaultValue: string }) {
  return <label className="grid gap-1.5 text-xs font-semibold text-[#29484d]">{label}<input className="min-h-10 rounded-lg border border-[#dce7e9] px-3 font-normal outline-none focus:border-[#008577]" defaultValue={defaultValue} /></label>;
}

function SelectField({ label, options }: { label: string; options: string[] }) {
  return <label className="grid gap-1.5 text-xs font-semibold text-[#29484d]">{label}<select className="min-h-10 rounded-lg border border-[#dce7e9] bg-white px-3 font-normal text-[#617a7e] outline-none focus:border-[#008577]">{options.map((option) => <option key={option}>{option}</option>)}</select></label>;
}

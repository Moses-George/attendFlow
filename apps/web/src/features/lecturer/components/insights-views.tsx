"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Send } from "lucide-react";
import { attendanceTrend, supportStudents } from "../data/demo-data";
import { DemoTable, Notice, PageHeading, Panel, StatCard } from "@/components/workspace-ui";

export function EarlyWarningView() {
  return (
    <>
      <PageHeading description="CSC 403 · Weekly estimate refreshed 6 Dec 2026" eyebrow="Student support" title="A little support, a little earlier" />
      <Notice className="mb-4" title="For outreach—not enforcement">These estimates never trigger a message, change a grade, or impose a sanction. Review the contributing factors and decide whether to offer support.</Notice>
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Students above filter" value="12" note="Filter: probability ≥ 60%" />
        <StatCard label="Current course minimum" value="75%" note="Set by institution policy" />
        <StatCard label="Outreach this week" value="4" note="Sent by a lecturer" />
      </div>
      <Panel title="Students who may benefit from support">
        <DemoTable headers={["Student", "Current rate", "Below-minimum probability", "Contributing factors", "Action"]} rows={supportStudents.map((student) => [
          `${student.name} · ${student.matric}`, `${student.rate} · ${student.sessions}`, student.probability, student.factors,
          <Link className="whitespace-nowrap font-medium text-[#008577] hover:underline" href="/lecturer/early-warning/outreach" key={student.matric}>Draft outreach →</Link>,
        ])} />
        <p className="mb-0 mt-3 text-[10px] text-[#71868a]">Showing 3 records · Demo dataset</p>
      </Panel>
      <p className="mb-0 mt-4 text-[10px] text-[#71868a]">Model ew-v0.3 · Calibrated on simulated demo trajectories · Uncertainty and limits <ArrowUpRight className="inline" size={12} /></p>
    </>
  );
}

export function OutreachView() {
  return (
    <>
      <PageHeading description="CSC 403 · Message draft · Nothing is sent automatically" eyebrow="Early warning / Amina Bello" title="Reach out with care" />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(260px,.85fr)]">
        <Panel>
          <form className="grid gap-4" onSubmit={(event) => event.preventDefault()}>
            <Field label="To" value="Amina Bello · CSC/2023/0081" />
            <label className="grid gap-1.5 text-xs font-semibold">Support action<select className="min-h-10 rounded-lg border border-[#dce7e9] bg-white px-3 font-normal"><option>Offer an office-hours conversation</option><option>Share course support resources</option></select></label>
            <Field label="Subject" value="Checking in about Computer Networks" />
            <label className="grid gap-1.5 text-xs font-semibold">Message *<textarea className="min-h-52 rounded-lg border border-[#dce7e9] p-3 font-normal leading-relaxed" defaultValue={"Hi Amina,\n\nI noticed you’ve missed our last three CSC 403 sessions. I wanted to check in and see if there’s any support that would help you attend.\n\nYou’re welcome to join my office hours on Tuesday, or reply to arrange another time. There’s no need to share personal details here.\n\nBest,\nDr. Chidi Okafor"} /></label>
            <p className="-mt-3 mb-0 text-[10px] text-[#71868a]">AI-assisted draft · Edit before sending · No diagnosis or peer data included</p>
            <button className="min-h-10 cursor-not-allowed rounded-lg bg-[#008577] text-xs font-semibold text-white opacity-60" disabled type="button"><Send className="mr-2 inline" size={13} />Send supportive message · unavailable</button>
            <p className="-mt-2 mb-0 text-center text-[10px] text-[#71868a]">Messaging is not connected. Nothing will be sent.</p>
          </form>
        </Panel>
        <div className="grid content-start gap-3">
          <Panel title="Amina Bello"><p className="mb-0 text-xs leading-relaxed text-[#71868a]">70% attendance<br />14 of 20 completed sessions<br />Missed the last 3 sessions<br />Needs 9 of the 10 remaining</p><p className="mb-0 mt-3 text-[10px] text-[#008577]">Source: get_early_warning_list<br />Course scope: CSC 403</p></Panel>
          <Notice title="A student’s circumstances are their own">Invite a conversation. Avoid assumptions about health, finances, or motivation.</Notice>
        </div>
      </div>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return <label className="grid gap-1.5 text-xs font-semibold">{label}<input className="min-h-10 rounded-lg border border-[#dce7e9] px-3 font-normal" defaultValue={value} /></label>;
}

export function AssistantView() {
  const [question, setQuestion] = useState("");
  return (
    <>
      <PageHeading description="Answers grounded in permitted course reports—not guesses." eyebrow="Read-only intelligence" title="Ask about your attendance data" action={<button className="rounded-lg border border-[#dce8e9] bg-white px-4 py-2.5 text-xs font-semibold" onClick={() => setQuestion("")} type="button">New conversation</button>} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(260px,.85fr)]">
        <Panel>
          <div className="rounded-xl border border-[#d7ebe6] bg-[#e4f4ef] p-4">
            <p className="m-0 text-[9px] font-bold uppercase text-[#008577]">You</p>
            <p className="mb-0 mt-2 text-sm">How is CSC 401 doing, and who might need support?</p>
          </div>
          <p className="mb-0 mt-4 text-[9px] font-bold uppercase text-[#008577]">AttendFlow assistant · demo answer</p>
          <p className="mb-0 mt-2 text-sm font-medium leading-relaxed">CSC 401 has 120 registered students and an average attendance rate of 87% across completed sessions. Twelve students are below the 75% minimum.</p>
          <p className="mb-4 mt-2 text-xs leading-relaxed text-[#71868a]">A useful next step is to review the early-warning list, then choose a supportive action for each student. I haven’t changed records or sent any messages.</p>
          <div className="rounded-xl border border-[#dce8e9] p-3 text-xs text-[#315258]"><p className="m-0 font-semibold text-[#008577]">✓ Numbers matched source reports</p><p className="mb-0 mt-2 text-[10px] leading-relaxed text-[#71868a]">get_course_summary(offering: CSC401-26)<br />list_below_threshold(threshold: 75%)<br />get_early_warning_list(offering: CSC401-26)</p></div>
          <label className="mt-4 grid gap-1.5 text-xs font-semibold">Ask a follow-up<input className="min-h-10 rounded-lg border border-[#dce7e9] px-3 font-normal" onChange={(event) => setQuestion(event.target.value)} placeholder="Compare this with the last four sessions…" value={question} /></label>
          <button className="mt-2 min-h-10 w-full cursor-not-allowed rounded-lg bg-[#008577] text-xs font-semibold text-white opacity-60" disabled type="button">Send question ↑ · unavailable</button>
          <p className="mb-0 mt-2 text-[10px] text-[#71868a]">Assistant endpoint is not connected. No question is sent.</p>
        </Panel>
        <Panel title="Your course data only"><p className="text-xs text-[#71868a]">CSC 401 · CSC 403 · CSC 405</p><p className="text-xs leading-relaxed text-[#71868a]">The assistant can read summaries, session reports, flags, and support lists. It cannot edit attendance, send outreach, or act outside your permissions.</p><Link className="flex min-h-9 items-center justify-center rounded-lg border border-[#dce8e9] text-xs font-semibold" href="/lecturer/review">Explain my current review queue</Link><p className="mb-0 mt-3 text-[10px] text-[#71868a]">If numbers can’t be verified, the source table is shown instead of an AI summary.</p></Panel>
      </div>
    </>
  );
}

export function ReportsView() {
  return (
    <>
      <PageHeading description="CSC 401 · Semester 1 · All sessions" eyebrow="Reporting" title="From attendance to understanding" action={<button className="cursor-not-allowed rounded-lg bg-[#008577] px-4 py-2.5 text-xs font-semibold text-white opacity-60" disabled type="button">Export CSV / PDF</button>} />
      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Average attendance" value="87%" note="Completed-session aggregate" />
        <StatCard label="At or above minimum" value="108" note="Of 120 registered students" />
        <StatCard label="Below minimum" value="12" note="Support follow-up recommended" />
        <StatCard label="Finalised sessions" value="20" note="Locked, traceable records" />
      </div>
      <div className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(260px,.85fr)]">
        <Panel title="Attendance over time" description="Demo data · Percentage attendance · Last 8 sessions">
          <div className="flex h-32 items-end gap-2 border-y border-[#e7eeee] px-1 pt-2">{attendanceTrend.slice(-8).map((value, index) => <div className="flex h-full flex-1 flex-col items-center justify-end gap-2" key={index}><div className={`w-full max-w-12 rounded-t-sm ${index === 7 ? "bg-[#008577]" : "bg-[#b4d9d1]"}`} style={{ height: `${value}%` }} /><span className="text-[8px] text-[#71868a]">{index + 13}</span></div>)}</div>
        </Panel>
        <Panel title="How attendance was verified"><ul className="m-0 list-none space-y-3 p-0 text-xs"><li>Standard · Code &amp; device <strong className="float-right">68%</strong></li><li>Enhanced · Evidence checked <strong className="float-right">24%</strong></li><li>Manual · Lecturer confirmed <strong className="float-right">6%</strong></li><li>Deferred / low assurance <strong className="float-right">2%</strong></li></ul><p className="mb-0 mt-4 text-[10px] leading-relaxed text-[#71868a]">Demo aggregate across finalised records. Assurance describes verification—not academic eligibility.</p></Panel>
      </div>
      <Notice className="mb-4" title="Verified insight">Attendance across completed sessions is 87%. Twelve of the 120 registered students are below the 75% minimum. Review the support list before taking action.</Notice>
      <Panel title="Below-minimum follow-up"><DemoTable headers={["Student", "Present / sessions", "Rate", "Last contact", "Action"]} rows={[
        ["Amina Bello", "14 / 20", "70%", "No outreach yet", <Link className="text-[#008577]" href="/lecturer/early-warning/outreach" key="amina">View support →</Link>],
        ["Samuel Ojo", "13 / 20", "65%", "4 Dec · Office hours offered", <Link className="text-[#008577]" href="/lecturer/early-warning/outreach" key="samuel">View support →</Link>],
      ]} /><p className="mb-0 mt-3 text-[10px] text-[#71868a]">Showing 2 records · Demo dataset</p></Panel>
    </>
  );
}

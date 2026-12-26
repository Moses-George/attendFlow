"use client";

import Link from "next/link";
import { useState } from "react";
import { reviewItems } from "../data/demo-data";
import { DemoTable, Notice, PageHeading, Panel, StatCard } from "@/components/workspace-ui";

export function ReviewQueueView() {
  const [filter, setFilter] = useState("All");
  const filters = [
    { label: `All ${reviewItems.length}`, value: "All" },
    { label: `Verification ${reviewItems.filter((item) => item.type === "Verification").length}`, value: "Verification" },
    { label: `Pattern flags ${reviewItems.filter((item) => item.type === "Pattern flag").length}`, value: "Pattern flag" },
    { label: `Corrections ${reviewItems.filter((item) => item.type === "Correction").length}`, value: "Correction" },
    { label: "Course: CSC 401", value: "Course: CSC 401" },
  ];
  const filteredItems = reviewItems.filter((item) =>
    filter === "All" || item.type === filter || (filter === "Course: CSC 401" && `${item.subject} ${item.reason}`.includes("CSC 401")),
  );

  return (
    <>
      <PageHeading description="Review evidence, hear the student, and leave a reason." eyebrow="Human review" title="Every decision deserves context" />
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Verification attempts" value={String(reviewItems.filter((item) => item.type === "Verification").length)} note="No automatic rejection" />
        <StatCard label="Pattern flags" value={String(reviewItems.filter((item) => item.type === "Pattern flag").length)} note="Evidence across sessions" />
        <StatCard label="Correction requests" value={String(reviewItems.filter((item) => item.type === "Correction").length)} note="Records remain unchanged" />
      </div>
      <Panel className="mb-4 flex flex-wrap gap-x-5 gap-y-2 py-3">
        {filters.map((item) => <button aria-pressed={filter === item.value} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${filter === item.value ? "bg-[#e8f3ef] text-[#087b70]" : "text-[#60777b] hover:bg-[#f2f6f5]"}`} key={item.value} onClick={() => setFilter(item.value)} type="button">{item.label}</button>)}
      </Panel>
      <Panel title="Awaiting your decision">
        <DemoTable headers={["Subject", "Type", "Reason", "Received", "Action"]} rows={filteredItems.map((item) => [
          item.subject, item.type, item.reason, item.received,
          <Link className="whitespace-nowrap font-medium text-[#008577] hover:underline" href={item.href} key={item.href}>Review →</Link>,
        ])} />
        <p className="mb-0 mt-3 text-[10px] text-[#71868a]">Showing {filteredItems.length} records · Demo dataset</p>
      </Panel>
      <Notice className="mt-4" title="A flag is a question—not a finding">AI cannot mark someone absent, change a locked record, or impose a penalty. Your decision and written reason become part of the audit trail.</Notice>
    </>
  );
}

export function AttemptReviewView() {
  const [reviewerNote, setReviewerNote] = useState("");
  const [decision, setDecision] = useState("");

  return (
    <>
      <PageHeading description="Daniel Eze · CSC/2023/0104 · CSC 401, Lecture 21 · Original arrival 10:03" eyebrow="Review / AF-021-104" title="Resolve an uncertain verification" />
      <Notice className="mb-4" title="A score is not a verdict" tone="amber">The camera check was uncertain. Confirm in person, request more information, or record a justified decision. No model has marked this student absent.</Notice>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(270px,.85fr)]">
        <div className="grid content-start gap-4">
          <Panel title="Why this attempt needs a person">
            <p className="mb-3 text-xs leading-relaxed text-[#71868a]">Stage A · risk-v1.3 · Medium band<br />NEW_DEVICE: Device bound less than 1 day ago<br />Stage B · risk-v1.3 · High band<br />LIVENESS_UNCERTAIN: Camera evidence inconclusive</p>
            <div className="grid grid-cols-3 gap-2">{[["0.88", "Face match"], ["0.48", "Liveness"], ["0.42", "Image quality"]].map(([score, label]) => <div className="rounded-xl border border-[#dce8e9] p-3" key={label}><p className="m-0 text-xl font-bold">{score}</p><p className="mb-0 mt-2 text-[10px] text-[#71868a]">{label}</p></div>)}</div>
            <p className="mb-0 mt-3 text-[10px] text-[#71868a]">Demo scores · These are not automatic pass/fail decisions. Raw images were deleted after processing.</p>
          </Panel>
          <Panel title="Attempt timeline"><ul className="m-0 list-none space-y-2 p-0 text-xs text-[#315258]"><li>10:03:02 · Code + device accepted</li><li>10:03:04 · Face evidence uploaded</li><li>10:03:06 · Uncertain check → Review queue</li><li>10:06:12 · Student explanation received</li></ul></Panel>
        </div>
        <Panel title="Student’s explanation">
          <p className="text-sm leading-relaxed text-[#34555a]">“The room was dark. I am seated near the front of LT 2.”</p>
          <label className="grid gap-1.5 text-xs font-semibold">Reviewer note *<textarea className="min-h-20 rounded-lg border border-[#dce7e9] p-3 font-normal" onChange={(event) => setReviewerNote(event.target.value)} placeholder="Record your in-person check and reasoning…" value={reviewerNote} /></label>
          <div className="mt-3 grid gap-2">
            <button className="min-h-10 rounded-lg bg-[#087b70] text-xs font-semibold text-white transition hover:bg-[#06675f] disabled:cursor-not-allowed disabled:opacity-50" disabled={!reviewerNote.trim()} onClick={() => setDecision("Present · manual review")} type="button">Confirm present · Manual</button>
            <button className="min-h-10 rounded-lg border border-[#dce8e9] text-xs font-semibold text-[#315258] transition hover:bg-[#f5f8f7] disabled:cursor-not-allowed disabled:opacity-50" disabled={!reviewerNote.trim()} onClick={() => setDecision("More information requested")} type="button">Request more information</button>
            <button className="min-h-10 rounded-lg border border-[#dce8e9] text-xs font-semibold text-[#315258] transition hover:bg-[#f5f8f7] disabled:cursor-not-allowed disabled:opacity-50" disabled={!reviewerNote.trim()} onClick={() => setDecision("Other decision noted")} type="button">Record other decision</button>
          </div>
          {decision ? <Notice className="mt-3" title="Local review preview">{decision} was staged with your reviewer note. No attendance record was changed.</Notice> : <p className="mb-0 mt-3 text-[10px] leading-relaxed text-[#71868a]">A reviewer note is required. Decisions remain local to this preview and do not alter attendance records.</p>}
        </Panel>
      </div>
    </>
  );
}

export function FlagReviewView() {
  const [reviewNote, setReviewNote] = useState("");
  const [decision, setDecision] = useState("");
  return (
    <>
      <PageHeading action={<Link className="rounded-lg border border-[#dce8e9] bg-white px-4 py-2.5 text-xs font-semibold" href="/lecturer/review">Back to review queue</Link>} description="CSC 401 · 3 students · Detector graph-v1.2 · Unreviewed" eyebrow="Review / Flag FL-024" title="An unusual attendance pattern" />
      <Notice className="mb-4" title="Human review required" tone="amber">Shared-device evidence corroborates repeated co-marking. This is not proof of wrongdoing. Students must be able to see and contest consequential evidence.</Notice>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(260px,.85fr)]">
        <div className="grid content-start gap-4">
          <Panel title="What the detector observed"><p className="mb-0 text-xs leading-relaxed text-[#71868a]">3 accounts used device DEV-7F2 in one session. The same group marked within a short interval in 4 of the last 6 sessions.</p></Panel>
          <Panel title="Evidence timeline"><DemoTable headers={["Session", "Observation", "Source"]} rows={[
            ["7 Dec · Lecture 21", "3 accounts · Same bound device", "Online exact count"],
            ["3 Dec · Lecture 20", "Co-mark within 4 seconds", "Pair lift 5.8× · p = 0.004"],
            ["30 Nov · Lecture 19", "Co-mark within 3 seconds", "Pair lift 5.1× · p = 0.007"],
          ]} /><p className="mb-0 mt-3 text-[10px] text-[#71868a]">Demo evidence · synthetic, not a finding</p></Panel>
          <Panel title="Pair lift across multiple sessions"><div className="grid gap-3 text-xs">{[["Daniel / Chika", "5.8×", 96], ["Daniel / Musa", "5.1×", 84], ["Chika / Musa", "4.7×", 77]].map(([pair, score, width]) => <div className="grid grid-cols-[100px_1fr_30px] items-center gap-2" key={pair as string}><span>{pair}</span><span className="h-2 rounded-full bg-[#edf2f2]"><span className="block h-full rounded-full bg-[#008577]" style={{ width: `${width}%` }} /></span><strong className="text-[#008577]">{score}</strong></div>)}</div><p className="mb-0 mt-3 text-[10px] text-[#71868a]">Baseline = 1× · A pair signal alone creates only a watch note.</p></Panel>
        </div>
        <Panel title="Review note *">
          <p className="mb-3 text-xs leading-relaxed text-[#71868a]">Subjects<br /><strong className="text-[#315258]">Daniel Eze<br />Chika Obi<br />Musa Ibrahim</strong></p>
          <textarea aria-label="Review note" className="min-h-20 w-full rounded-lg border border-[#dce7e9] p-3 text-xs" onChange={(event) => setReviewNote(event.target.value)} placeholder="Describe what you checked and why." value={reviewNote} />
          <button className="mt-3 min-h-10 w-full rounded-lg bg-[#087b70] text-xs font-semibold text-white transition hover:bg-[#06675f] disabled:cursor-not-allowed disabled:opacity-50" disabled={!reviewNote.trim()} onClick={() => setDecision("Pattern confirmed for follow-up")} type="button">Confirm pattern for follow-up</button>
          <button className="mt-2 min-h-10 w-full rounded-lg border border-[#dce8e9] text-xs font-semibold transition hover:bg-[#f5f8f7] disabled:cursor-not-allowed disabled:opacity-50" disabled={!reviewNote.trim()} onClick={() => setDecision("Flag dismissed with reviewer note")} type="button">Dismiss flag</button>
          {decision ? <Notice className="mt-3" title="Local review preview">{decision}. No academic action was taken.</Notice> : <p className="mb-0 mt-3 text-[10px] leading-relaxed text-[#71868a]">A written reason is required. This preview does not take academic action.</p>}
        </Panel>
      </div>
    </>
  );
}

export function CorrectionReviewView() {
  const [decision, setDecision] = useState("Approve correction");
  const [reason, setReason] = useState("Confirmed with in-class participation notes and direct conversation.");
  const [saved, setSaved] = useState(false);
  return (
    <>
      <PageHeading description="Tolu Adeyemi · CSC/2023/0142 · CSC 403 · Session on 2 Dec 2026" eyebrow="Review / COR-032" title="Review an attendance correction" />
      <Notice className="mb-4" title="This register is finalised">Only an approved correction can change this locked record. The original value and your reason remain in the audit trail.</Notice>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(270px,.85fr)]">
        <div className="grid content-start gap-4">
          <Panel><p className="m-0 text-2xl font-semibold">Absent <span className="mx-3 text-[#008577]">→</span> Present</p><p className="mb-0 mt-3 text-xs leading-relaxed text-[#71868a]">Request received 2 Dec, 09:12<br />Session window: 09:00–09:10<br />No accepted live attempt in the register</p></Panel>
          <Panel title="Reason provided"><p className="mb-2 text-sm leading-relaxed">“I attended the lecture but my phone lost its connection before my code was submitted.”</p><p className="mb-0 text-[11px] text-[#71868a]">Supporting reference: Seated in the second row, left side.<br />No camera images are retained.</p></Panel>
        </div>
        <Panel>
          <label className="grid gap-1.5 text-xs font-semibold">Decision *<select className="min-h-10 rounded-lg border border-[#dce7e9] bg-white px-3 font-normal" onChange={(event) => { setDecision(event.target.value); setSaved(false); }} value={decision}><option>Approve correction</option><option>Reject correction</option></select></label>
          <label className="mt-3 grid gap-1.5 text-xs font-semibold">Mandatory reason *<textarea className="min-h-20 rounded-lg border border-[#dce7e9] p-3 font-normal" onChange={(event) => { setReason(event.target.value); setSaved(false); }} value={reason} /></label>
          <p className="mb-3 mt-3 text-[11px] text-[#71868a]">Resulting status: {decision === "Approve correction" ? "Present" : "Absent"}<br />Assurance: Manual<br />Reviewer: Dr. Chidi Okafor</p>
          <button className="min-h-10 w-full rounded-lg bg-[#087b70] text-xs font-semibold text-white transition hover:bg-[#06675f] disabled:cursor-not-allowed disabled:opacity-50" disabled={!reason.trim()} onClick={() => setSaved(true)} type="button">Preview decision</button>
          {saved ? <Notice className="mt-3" title="Decision staged locally">{decision}. No finalised record was changed on the server.</Notice> : <p className="mb-0 mt-3 text-[10px] leading-relaxed text-[#71868a]">The finalised record stays unchanged in this preview. Your reason is required before staging a decision.</p>}
        </Panel>
      </div>
    </>
  );
}


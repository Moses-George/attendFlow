import Link from "next/link";
import { ArrowRight, ExternalLink, Users } from "lucide-react";
import { lecturerRoster } from "../data/demo-data";
import { DemoTable, Notice, PageHeading, Panel, PrimaryLink, StatCard } from "@/components/workspace-ui";

export function LiveSessionView() {
  return (
    <>
      <PageHeading
        action={<PrimaryLink href="/lecturer/projector" className="w-full sm:w-auto">Open projector view <ExternalLink size={14} /></PrimaryLink>}
        description="● Live · 7 Dec 2026, 10:00 · LT 2 · Stream connected"
        eyebrow="CSC 401 / Lecture 21"
        title="Session control"
      />
      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Marked present" value="104" note="Of 120 registered students" />
        <StatCard label="Verifying" value="8" note="Arrival time is preserved" />
        <StatCard label="Review queue" value="3" note="Awaiting a human decision" />
        <StatCard label="Window remaining" value="04:32" note="Closes automatically at 10:10" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(250px,.85fr)]">
        <Panel title="Live roster">
          <DemoTable headers={["Student", "Matric number", "Status", "Assurance"]} rows={lecturerRoster.map((student) => [
            student.name, student.matric, student.status, student.assurance,
          ])} />
          <p className="mb-0 mt-3 text-[10px] text-[#71868a]">Showing 5 records · Demo dataset</p>
        </Panel>
        <Panel>
          <p className="m-0 text-xs text-[#71868a]">Rotating room code · Demo only</p>
          <p className="mb-0 mt-2 text-3xl font-bold tracking-wide text-[#214247]">482 196</p>
          <p className="mb-4 mt-2 text-[11px] text-[#008577]">Static preview · no live code service</p>
          <div className="grid gap-2">
            <PrimaryLink className="w-full" href="/lecturer/review">Review 3 exceptions <ArrowRight size={14} /></PrimaryLink>
            <Link className="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#dce8e9] text-xs font-semibold text-[#315258] hover:bg-[#f5f8f8]" href="/lecturer/headcount"><Users size={14} /> Run a room headcount</Link>
            <Link className="flex min-h-10 items-center justify-center rounded-lg border border-[#dce8e9] text-xs font-semibold text-[#315258] hover:bg-[#f5f8f8]" href="/lecturer/finalise">Close attendance window</Link>
          </div>
          <p className="mb-0 mt-3 text-[10px] leading-relaxed text-[#71868a]">Closing stops new attempts. Pending verification can still complete. Controls are preview-only.</p>
        </Panel>
      </div>
      <Notice title="Privacy-safe projection" className="mt-4">The projector shows only the code and aggregate counts. Names, flags, and risk scores stay in this private workspace.</Notice>
    </>
  );
}

export function ProjectorView() {
  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-[#0d3536] px-5 py-10 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 size-[min(88vw,780px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#ffffff0c] before:absolute before:inset-[8%] before:rounded-full before:border before:border-[#ffffff0c] after:absolute after:inset-[17%] after:rounded-full after:border after:border-[#ffffff0c]" />
      <div className="relative z-10 w-full max-w-[920px] text-center">
        <div className="mb-10 flex justify-between text-sm font-semibold text-[#bfdbd7]"><span>AttendFlow</span><span>CSC 401 · Artificial Intelligence</span></div>
        <p className="m-0 text-xs font-bold uppercase tracking-widest text-[#a6d9cd]">Mark your attendance</p>
        <p className="mb-0 mt-8 text-[clamp(3rem,12vw,7.5rem)] font-bold leading-none tracking-[.06em]">482 196</p>
        <p className="mb-8 mt-6 text-lg text-[#c1d9d6]">Demo room code · not valid for check-in</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {[["104", "Marked"], ["8", "Verifying"], ["3", "Queued"]].map(([count, label]) => (
            <div className="rounded-xl bg-[#ffffff12] px-4 py-5" key={label}><p className="m-0 text-4xl font-bold">{count}</p><p className="mb-0 mt-2 text-sm text-[#c1d9d6]">{label}</p></div>
          ))}
        </div>
        <p className="mb-0 mt-6 text-base text-[#c1d9d6]">Attendance closes in 04:32 · Use your own trusted device</p>
        <p className="mb-0 mt-4 text-xs text-[#9cbab7]">A code-only route is available. Ask your lecturer if you need help.</p>
        <Link className="mt-8 inline-flex rounded-lg border border-[#ffffff35] px-4 py-2 text-xs text-[#c1d9d6] hover:bg-[#ffffff12]" href="/lecturer/sessions/live">Return to session control</Link>
      </div>
    </main>
  );
}

export function RoomHeadcountView() {
  return (
    <>
      <PageHeading action={<Link className="rounded-lg border border-[#dce8e9] bg-white px-4 py-2.5 text-xs font-semibold text-[#315258]" href="/lecturer/sessions/live">Back to session</Link>} description="Optional room headcount · Demo result · Photo deleted after counting" eyebrow="CSC 401 / Lecture 21" title="Count the room, not identities" />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(260px,.85fr)]">
        <Panel title="Add 1–3 room photos" description="Use overlapping views of the room. Include the back rows and avoid capturing unnecessary detail.">
          <label className="grid min-h-36 cursor-not-allowed place-items-center rounded-xl border border-dashed border-[#cddcdd] bg-[#f2f7f7] p-5 text-center text-sm font-semibold text-[#38595e]">
            <span><span className="mb-2 block text-3xl text-[#008577]">↑</span>Photo upload is not connected</span>
            <input accept="image/png,image/jpeg" className="sr-only" disabled multiple type="file" />
          </label>
          <p className="mb-0 mt-3 text-center text-[11px] text-[#71868a]">No photos are uploaded or processed in this demo.</p>
          <Notice className="mt-4" title="No face identification">The detector counts faces; it does not identify students. Photos are deleted after processing and only the count is kept.</Notice>
        </Panel>
        <Panel>
          <p className="m-0 text-5xl font-bold text-[#214247]">100</p>
          <p className="mb-0 mt-2 text-sm text-[#71868a]">Estimated people in the room</p>
          <p className="mb-0 mt-4 text-sm font-semibold text-[#008577]">Likely range: 96–104</p>
          <p className="mb-0 mt-3 text-xs text-[#315258]">104 attendance marks<br />4 more marks than the estimate</p>
          <p className="mb-0 mt-4 text-xs leading-relaxed text-[#71868a]">Back rows and occlusions can be undercounted. A mismatch is a reason to look—not proof of proxying.</p>
        </Panel>
      </div>
    </>
  );
}

export function FinaliseView() {
  return (
    <>
      <PageHeading description="Attendance closed · All verification completed · 7 Dec 2026" eyebrow="CSC 401 / Lecture 21" title="Review, then finalise" />
      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Present" value="112" note="Of 120 registered students" />
        <StatCard label="Absent" value="8" note="No accepted attempt" />
        <StatCard label="Pending reviews" value="0" note="3 resolved by you" />
        <StatCard label="Session duration" value="10 min" note="10:00–10:10" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(260px,.85fr)]">
        <Panel title="Ready to lock this register?">
          <ul className="mb-4 mt-0 list-none space-y-2 p-0 text-sm text-[#34555a]">
            <li>✓ Verification jobs completed</li><li>✓ Exception queue resolved</li><li>✓ Manual decisions include reasons</li><li>✓ Headcount reviewed (advisory only)</li>
          </ul>
          <Notice title="Finalised records are locked" tone="amber">After finalisation, attendance can only change through an approved correction. Every change has an actor, timestamp, and reason.</Notice>
          <label className="mt-4 grid gap-1.5 text-xs font-semibold">Finalisation note (optional)<input className="min-h-10 rounded-lg border border-[#dce7e9] px-3 font-normal" placeholder="Add a note for the register" /></label>
          <button className="mt-3 min-h-10 w-full cursor-not-allowed rounded-lg bg-[#008577] px-4 text-xs font-semibold text-white opacity-60" disabled type="button">Finalise &amp; lock register · unavailable in demo</button>
          <p className="mb-0 mt-2 text-center text-[11px] text-[#71868a]">No attendance record is changed in this demo.</p>
        </Panel>
        <Panel><p className="m-0 text-base font-semibold">20 enhanced<br />84 standard<br />8 manual<br />0 pending</p><p className="mb-0 mt-3 text-xs text-[#71868a]">Finalised by<br />Dr. Chidi Okafor</p><p className="mb-0 mt-3 text-xs text-[#71868a]">Action creates an immutable audit event.</p></Panel>
      </div>
    </>
  );
}

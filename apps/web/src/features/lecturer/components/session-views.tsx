import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardList, Clock3, ExternalLink, Lock, Users } from "lucide-react";
import { lecturerRoster } from "../data/demo-data";
import { DemoTable, Notice, PageHeading, Panel, PrimaryLink, StatCard, StatusBadge } from "@/components/workspace-ui";

export function LiveSessionView() {
  return (
    <>
      <PageHeading
        action={
          <PrimaryLink className="w-full sm:w-auto" href="/lecturer/projector">
            Open projector view
            <ExternalLink aria-hidden="true" size={14} />
          </PrimaryLink>
        }
        description="Live · 7 Dec 2026, 10:00 · LT 2 · Stream connected"
        eyebrow="CSC 401 / Lecture 21"
        title="Session control"
      />

      <div className="mb-4 grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <StatCard icon={<CheckCircle2 size={15} />} label="Marked present" note="Of 120 registered students" tone="accent" value="104" />
        <StatCard icon={<Users size={15} />} label="Verifying" note="Arrival time is preserved" value="8" />
        <StatCard icon={<ClipboardList size={15} />} label="Review queue" note="Awaiting a human decision" tone="warning" value="3" />
        <StatCard icon={<Clock3 size={15} />} label="Window remaining" note="Closes automatically at 10:10" value="04:32" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)]">
        <Panel description="Real-time check-in stream (demo)" title="Live roster">
          <DemoTable
            headers={["Student", "Matric number", "Status", "Assurance"]}
            rows={lecturerRoster.map((student) => [
              <span className="font-medium text-[#0f2426]" key="name">{student.name}</span>,
              <span className="font-mono text-[12px] text-[#5a6d70]" key="matric">{student.matric}</span>,
              <StatusBadge
                key="status"
                tone={
                  student.status === "Present"
                    ? "success"
                    : student.status === "Needs review"
                      ? "warning"
                      : "info"
                }
              >
                {student.status}
              </StatusBadge>,
              <span className="text-[12px] text-[#5a6d70]" key="assurance">{student.assurance}</span>,
            ])}
          />
          <p className="mb-0 mt-3 text-[11px] text-[#78898c]">Showing 5 records · Demo dataset</p>
        </Panel>

        <section className="flex flex-col justify-between rounded-xl border border-[#193b3c] bg-[#0c2426] p-5 text-white shadow-[0_4px_20px_rgba(12,36,38,0.1)]">
          <div>
            <p className="m-0 text-[11px] font-medium text-[#8cbab4]">Rotating room code · Demo</p>
            <p className="mb-0 mt-2 font-mono text-[38px] font-semibold leading-none tracking-[0.08em] text-white tabular-nums">
              482 196
            </p>
            <p className="mb-5 mt-2 text-[11px] text-[#8ef0d6]">Static preview · no live code service</p>
          </div>
          <div className="grid gap-2">
            <Link
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#5cd6b8] text-[13px] font-semibold text-[#0b2324] transition hover:bg-[#7ce2c9]"
              href="/lecturer/review"
            >
              Review 3 exceptions
              <ArrowRight aria-hidden="true" size={14} />
            </Link>
            <Link
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] text-[12px] font-medium text-white transition hover:bg-white/[0.12]"
              href="/lecturer/headcount"
            >
              <Users aria-hidden="true" size={14} />
              Run room headcount
            </Link>
            <Link
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-white/15 bg-transparent text-[12px] font-medium text-[#cde8df] transition hover:bg-white/[0.08]"
              href="/lecturer/finalise"
            >
              <Lock aria-hidden="true" size={13} />
              Close attendance window
            </Link>
            <p className="mb-0 mt-2 text-[11px] leading-relaxed text-[#8cbab4]">
              Closing stops new attempts. Pending verification can still complete. Controls are preview-only.
            </p>
          </div>
        </section>
      </div>

      <Notice className="mt-4" title="Privacy-safe projection">
        The projector shows only the code and aggregate counts. Names, flags, and risk scores stay in this private workspace.
      </Notice>
    </>
  );
}

export function ProjectorView() {
  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-[#0a2022] px-5 py-10 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 size-[min(90vw,820px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(52,198,165,0.12),transparent_65%)]"
      />
      <div className="relative z-10 w-full max-w-[920px] text-center">
        <div className="mb-12 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4 text-[13px] font-medium text-[#b3d1cd]">
          <span>AttendFlow</span>
          <span className="font-mono">CSC 401 · Artificial Intelligence</span>
        </div>
        <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#5cd6b8]">
          Mark your attendance
        </p>
        <p className="mb-0 mt-6 font-mono text-[clamp(3.2rem,12vw,7.5rem)] font-semibold leading-none tracking-[0.06em] tabular-nums">
          482 196
        </p>
        <p className="mb-10 mt-5 text-[15px] text-[#a9c7c4]">
          Demo room code · not valid for check-in
        </p>
        <div className="grid gap-3.5 sm:grid-cols-3">
          {[
            ["104", "Marked"],
            ["8", "Verifying"],
            ["3", "Queued"],
          ].map(([count, label]) => (
            <div className="rounded-xl border border-white/10 bg-white/[0.05] px-4 py-5 backdrop-blur-sm" key={label}>
              <p className="m-0 text-4xl font-semibold tabular-nums">{count}</p>
              <p className="mb-0 mt-1.5 text-[13px] text-[#a9c7c4]">{label}</p>
            </div>
          ))}
        </div>
        <p className="mb-0 mt-8 text-[14px] text-[#c1d9d6]">
          Attendance closes in <span className="font-mono font-semibold text-white">04:32</span> · Use your own trusted device
        </p>
        <p className="mb-0 mt-2 text-[12px] text-[#84a6a3]">
          A code-only route is available. Ask your lecturer if you need help.
        </p>
        <Link
          className="mt-8 inline-flex h-9 items-center rounded-lg border border-white/20 px-4 text-[12px] font-medium text-[#d7ece8] transition hover:bg-white/10"
          href="/lecturer/sessions/live"
        >
          Return to session control
        </Link>
      </div>
    </main>
  );
}

export function RoomHeadcountView() {
  return (
    <>
      <PageHeading
        action={
          <Link
            className="inline-flex h-9 items-center rounded-lg border border-[#d6dedd] bg-white px-3.5 text-[12px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
            href="/lecturer/sessions/live"
          >
            Back to session
          </Link>
        }
        description="Optional room headcount · Demo result · Photo deleted after counting"
        eyebrow="CSC 401 / Lecture 21"
        title="Count the room, not identities"
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)]">
        <Panel
          description="Use overlapping views of the room. Include the back rows and avoid capturing unnecessary detail."
          title="Add 1–3 room photos"
        >
          <label className="grid min-h-40 cursor-not-allowed place-items-center rounded-xl border border-dashed border-[#c7d3d1] bg-[#f8faf9] p-5 text-center text-[13px] font-medium text-[#4f6366]">
            <span>
              <span className="mx-auto mb-2 grid size-10 place-items-center rounded-full bg-[#ebf6f3] text-lg text-[#0d7c6e]">
                ↑
              </span>
              Photo upload is not connected
            </span>
            <input accept="image/png,image/jpeg" className="sr-only" disabled multiple type="file" />
          </label>
          <p className="mb-0 mt-3 text-center text-[11px] text-[#78898c]">
            No photos are uploaded or processed in this demo.
          </p>
          <Notice className="mt-4" title="No face identification">
            The detector counts faces; it does not identify students. Photos are deleted after processing and only the count is kept.
          </Notice>
        </Panel>
        <Panel>
          <p className="m-0 text-[12px] font-medium text-[#5a6d70]">Estimated people in room</p>
          <p className="mb-0 mt-2 text-[44px] font-semibold leading-none tracking-[-0.04em] text-[#0f2426] tabular-nums">
            100
          </p>
          <div className="mt-3">
            <StatusBadge tone="success">Likely range: 96–104</StatusBadge>
          </div>
          <div className="mt-5 border-t border-[#edf1f0] pt-4 text-[13px] text-[#0f2426]">
            <p className="m-0 font-medium tabular-nums">104 attendance marks</p>
            <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">4 more marks than estimate</p>
          </div>
          <p className="mb-0 mt-4 text-[12px] leading-relaxed text-[#5a6d70]">
            Back rows and occlusions can be undercounted. A mismatch is a reason to look—not proof of proxying.
          </p>
        </Panel>
      </div>
    </>
  );
}

export function FinaliseView() {
  return (
    <>
      <PageHeading
        description="Attendance closed · All verification completed · 7 Dec 2026"
        eyebrow="CSC 401 / Lecture 21"
        title="Review, then finalise"
      />
      <div className="mb-4 grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <StatCard label="Present" note="Of 120 registered students" tone="accent" value="112" />
        <StatCard label="Absent" note="No accepted attempt" value="8" />
        <StatCard label="Pending reviews" note="3 resolved by you" value="0" />
        <StatCard label="Session duration" note="10:00–10:10" value="10 min" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)]">
        <Panel title="Ready to lock this register?">
          <ul className="mb-4 mt-0 list-none space-y-2 p-0 text-[13px] text-[#3a5054]">
            {[
              "Verification jobs completed",
              "Exception queue resolved",
              "Manual decisions include reasons",
              "Headcount reviewed (advisory only)",
            ].map((item) => (
              <li className="flex items-center gap-2" key={item}>
                <CheckCircle2 aria-hidden="true" className="text-[#0d7c6e]" size={15} />
                {item}
              </li>
            ))}
          </ul>
          <Notice title="Finalised records are locked" tone="amber">
            After finalisation, attendance can only change through an approved correction. Every change has an actor, timestamp, and reason.
          </Notice>
          <label className="mt-4 grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
            Finalisation note (optional)
            <input
              className="h-10 rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] font-normal outline-none focus:border-[#0d7c6e]"
              placeholder="Add a note for the register"
            />
          </label>
          <button
            className="mt-3 h-10 w-full cursor-not-allowed rounded-lg bg-[#0d7c6e] px-4 text-[13px] font-medium text-white opacity-60"
            disabled
            type="button"
          >
            Finalise &amp; lock register · unavailable in demo
          </button>
          <p className="mb-0 mt-2 text-center text-[11px] text-[#78898c]">
            No attendance record is changed in this demo.
          </p>
        </Panel>

        <Panel title="Breakdown">
          <dl className="m-0 divide-y divide-[#edf1f0] text-[13px]">
            <div className="flex justify-between py-2"><dt className="text-[#5a6d70]">Enhanced</dt><dd className="m-0 font-semibold tabular-nums">20</dd></div>
            <div className="flex justify-between py-2"><dt className="text-[#5a6d70]">Standard</dt><dd className="m-0 font-semibold tabular-nums">84</dd></div>
            <div className="flex justify-between py-2"><dt className="text-[#5a6d70]">Manual</dt><dd className="m-0 font-semibold tabular-nums">8</dd></div>
            <div className="flex justify-between py-2"><dt className="text-[#5a6d70]">Pending</dt><dd className="m-0 font-semibold tabular-nums">0</dd></div>
          </dl>
          <div className="mt-4 border-t border-[#edf1f0] pt-3 text-[12px] text-[#5a6d70]">
            <p className="m-0 font-medium text-[#0f2426]">Dr. Chidi Okafor</p>
            <p className="mb-0 mt-0.5 text-[11px]">Action creates an immutable audit event.</p>
          </div>
        </Panel>
      </div>
    </>
  );
}

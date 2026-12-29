"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight, CheckCircle2, Clock3, ExternalLink, Users } from "lucide-react";
import { Notice, PageHeading, Panel, PrimaryLink, StatCard, StatusBadge } from "@/components/workspace-ui";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { useToast } from "@/components/toast-provider";
import {
  useCancelAttendanceSessionMutation,
  useCloseAttendanceSessionMutation,
  useFinaliseAttendanceSessionMutation,
  useGetAttendanceRosterQuery,
  useGetLecturerSessionQuery,
  useGetLecturerSessionsQuery,
  useOpenAttendanceSessionMutation,
} from "@/store/api/attendance-api";

export function LiveSessionView({ sessionId }: { sessionId?: string }) {
  return sessionId ? <SessionControlView sessionId={sessionId} /> : <SessionListView />;
}

function SessionListView() {
  const { currentData: sessions = [], isLoading, isError } = useGetLecturerSessionsQuery();
  return (
    <>
      <PageHeading
        action={<PrimaryLink href="/lecturer/sessions/new">Create session</PrimaryLink>}
        description="Scheduled and recent attendance sessions for your assigned offerings."
        eyebrow="Teaching"
        title="Attendance sessions"
      />
      {isError ? (
        <Notice title="Unable to load sessions" tone="red">Refresh the page and try again.</Notice>
      ) : isLoading ? (
        <p className="m-0 py-12 text-center text-[13px] text-[#78898c]" role="status">Loading sessions…</p>
      ) : sessions.length ? (
        <Panel>
          <ul className="m-0 list-none divide-y divide-[#edf1f0] p-0">
            {sessions.map((session) => (
              <li className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0" key={session.id}>
                <div>
                  <p className="m-0 text-[13px] font-semibold text-[#0f2426]">
                    <span className="font-mono text-[11px] text-[#5a6d70]">{session.course_code}</span>
                    {" · "}{session.title}
                  </p>
                  <p className="mb-0 mt-1 text-[11px] text-[#5a6d70]">
                    {session.academic_year_label} · {session.semester} · {new Date(session.starts_at).toLocaleString()}
                  </p>
                </div>
                <Link
                  className="inline-flex items-center gap-2 text-[12px] font-medium text-[#0d7c6e] hover:underline"
                  href={`/lecturer/sessions/${session.id}`}
                >
                  <StatusBadge tone={session.status === "open" ? "success" : "neutral"}>{session.status}</StatusBadge>
                  View session <ArrowRight aria-hidden="true" size={13} />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      ) : (
        <Panel>
          <h2 className="m-0 text-[15px] font-semibold text-[#0f2426]">No sessions yet</h2>
          <p className="mb-4 mt-1 text-[13px] text-[#5a6d70]">Create a session for one of your assigned course offerings.</p>
          <PrimaryLink className="sm:w-auto" href="/lecturer/sessions/new">Create session</PrimaryLink>
        </Panel>
      )}
    </>
  );
}

function SessionControlView({ sessionId }: { sessionId: string }) {
  const { showError, showSuccess } = useToast();
  const [offset, setOffset] = useState(0);
  const pageSize = 25;
  const { currentData: session, isLoading, isError, error } = useGetLecturerSessionQuery(
    sessionId,
    { pollingInterval: 5_000 },
  );
  const { currentData: roster, isLoading: rosterLoading, isError: rosterError } = useGetAttendanceRosterQuery(
    { sessionId, offset, limit: pageSize },
    { pollingInterval: 5_000 },
  );
  const [openSession, { isLoading: opening }] = useOpenAttendanceSessionMutation();
  const [closeSession, { isLoading: closing }] = useCloseAttendanceSessionMutation();
  const [finaliseSession, { isLoading: finalising }] = useFinaliseAttendanceSessionMutation();
  const [cancelSession, { isLoading: cancelling }] = useCancelAttendanceSessionMutation();

  async function runAction(action: "open" | "close" | "finalise" | "cancel") {
    try {
      if (action === "open") await openSession(sessionId).unwrap();
      if (action === "close") await closeSession(sessionId).unwrap();
      if (action === "finalise") await finaliseSession(sessionId).unwrap();
      if (action === "cancel") await cancelSession(sessionId).unwrap();
      const completionText = {
        open: "opened",
        close: "closed",
        finalise: "finalised",
        cancel: "cancelled",
      }[action];
      showSuccess(`Session ${completionText}.`);
    } catch (actionError) {
      showError(getApiErrorMessage(actionError, `Could not ${action} this session.`));
    }
  }

  if (isLoading) return <p className="m-0 py-12 text-center text-[13px] text-[#78898c]" role="status">Loading session…</p>;
  if (isError || !session) {
    return <Notice title="Unable to load this session" tone="red">{getApiErrorMessage(error, "The session may not exist or you may not be assigned to its course.")}</Notice>;
  }

  const canOpen = session.can_open;
  const actionBusy = opening || closing || finalising || cancelling;

  return (
    <>
      <PageHeading
        action={
          <PrimaryLink className="sm:w-auto" href={`/lecturer/projector?session_id=${session.id}`}>
            Open projector view <ExternalLink aria-hidden="true" size={14} />
          </PrimaryLink>
        }
        description={`${session.academic_year_label} · ${session.semester} · ${new Date(session.starts_at).toLocaleString()}${session.room ? ` · ${session.room}` : ""}`}
        eyebrow={`${session.course_code} / ${session.title}`}
        title="Session control"
      />
      <div className="mb-4 grid grid-cols-2 gap-3.5 xl:grid-cols-3">
        <StatCard icon={<CheckCircle2 size={15} />} label="Present" note={`Of ${session.registered_count} registered`} tone="accent" value={String(session.present_count)} />
        <StatCard icon={<Users size={15} />} label="Not checked in" note={session.status === "finalised" ? "Recorded absent" : "Window not finalised"} value={String(Math.max(session.registered_count - session.present_count, 0))} />
        <StatCard icon={<Clock3 size={15} />} label="Window status" note={`${new Date(session.ends_at).toLocaleTimeString()}`} value={session.status} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)]">
        <Panel>
          <h2 className="m-0 mb-3 text-[14px] font-semibold text-[#0f2426]">Registered student roster</h2>
          {rosterError ? (
            <p className="m-0 text-[12px] text-[#b42334]">Could not load the roster. Refresh and try again.</p>
          ) : rosterLoading && !roster ? (
            <p className="m-0 text-[12px] text-[#78898c]">Loading roster…</p>
          ) : roster?.students.length ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse text-left text-[12px]">
                  <thead>
                    <tr className="border-b border-[#e4e8e7] text-[11px] text-[#5a6d70]">
                      <th className="py-2 pr-3 font-medium">Student</th>
                      <th className="px-3 py-2 font-medium">Matric number</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="py-2 pl-3 text-right font-medium">Check-in time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf1f0]">
                    {roster.students.map((student) => (
                      <tr key={student.student_id}>
                        <td className="py-2.5 pr-3 font-medium text-[#0f2426]">{student.student_name}</td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-[#5a6d70]">{student.matric_number ?? "—"}</td>
                        <td className="px-3 py-2.5">
                          <StatusBadge tone={student.status === "present" ? "success" : student.status === "absent" ? "warning" : "neutral"}>
                            {student.status.replace("_", " ")}
                          </StatusBadge>
                        </td>
                        <td className="py-2.5 pl-3 text-right text-[#5a6d70]">
                          {student.checked_in_at ? new Date(student.checked_in_at).toLocaleTimeString() : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#edf1f0] pt-3 text-[11px] text-[#5a6d70]">
                <span>{roster.total ? `${offset + 1}–${Math.min(offset + roster.students.length, roster.total)} of ${roster.total}` : "No registered students"}</span>
                <div className="flex gap-2">
                  <button className="rounded-md border border-[#d6dedd] px-2.5 py-1 disabled:opacity-40" disabled={offset === 0} onClick={() => setOffset(Math.max(offset - pageSize, 0))} type="button">Previous</button>
                  <button className="rounded-md border border-[#d6dedd] px-2.5 py-1 disabled:opacity-40" disabled={offset + pageSize >= roster.total} onClick={() => setOffset(offset + pageSize)} type="button">Next</button>
                </div>
              </div>
            </>
          ) : (
            <p className="m-0 text-[12px] text-[#78898c]">No students are registered for this course offering.</p>
          )}
        </Panel>

        <section className="flex flex-col justify-between rounded-xl border border-[#193b3c] bg-[#0c2426] p-5 text-white shadow-[0_4px_20px_rgba(12,36,38,0.1)]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="m-0 text-[11px] font-medium text-[#8cbab4]">Rotating classroom code</p>
              <StatusBadge tone={session.status === "open" ? "success" : "neutral"}>{session.status}</StatusBadge>
            </div>
            <p className="mb-0 mt-3 font-mono text-[38px] font-semibold leading-none tracking-[0.08em] text-white tabular-nums">
              {session.current_code ? `${session.current_code.slice(0, 3)} ${session.current_code.slice(3)}` : "— — —"}
            </p>
            <p className="mb-5 mt-2 text-[11px] text-[#8ef0d6]">
              {session.current_code && session.code_expires_at
                ? `Refreshes at ${new Date(session.code_expires_at).toLocaleTimeString()}`
                : "Code is shown while the session is open."}
            </p>
          </div>
          <div className="grid gap-2">
            {session.status === "scheduled" ? (
              <>
                <button className="h-10 rounded-lg bg-[#5cd6b8] px-4 text-[13px] font-semibold text-[#0b2324] disabled:cursor-not-allowed disabled:opacity-50" disabled={!canOpen || actionBusy} onClick={() => runAction("open")} type="button">
                  {opening ? "Opening…" : canOpen ? "Open attendance session" : "Waiting for scheduled start"}
                </button>
                <button className="h-9 rounded-lg border border-white/20 text-[12px] text-white disabled:opacity-50" disabled={actionBusy} onClick={() => runAction("cancel")} type="button">Cancel scheduled session</button>
              </>
            ) : session.status === "open" ? (
              <button className="h-10 rounded-lg border border-white/20 text-[13px] font-medium text-white disabled:opacity-50" disabled={actionBusy} onClick={() => runAction("close")} type="button">
                {closing ? "Closing…" : "Close attendance window"}
              </button>
            ) : session.status === "closed" ? (
              <button className="h-10 rounded-lg bg-[#5cd6b8] px-4 text-[13px] font-semibold text-[#0b2324] disabled:opacity-50" disabled={actionBusy} onClick={() => runAction("finalise")} type="button">
                {finalising ? "Finalising…" : "Finalise and lock register"}
              </button>
            ) : null}
            <p className="mb-0 mt-1 text-[11px] leading-relaxed text-[#8cbab4]">
              Finalising records registered students without an accepted check-in as absent and locks this register.
            </p>
          </div>
        </section>
      </div>
      <Notice className="mt-4" title="Privacy-safe projector">
        The projector shows the rotating code and aggregate counts only. Names and matric numbers remain in this lecturer view.
      </Notice>
    </>
  );
}

export function ProjectorView() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") ?? "";
  const { currentData: session, isLoading, isError } = useGetLecturerSessionQuery(sessionId, {
    skip: !sessionId,
    pollingInterval: 5_000,
  });

  if (!sessionId) {
    return <main className="grid min-h-svh place-items-center bg-[#0a2022] p-8 text-center text-white">Open the projector from a live session.</main>;
  }
  if (isError) {
    return <main className="grid min-h-svh place-items-center bg-[#0a2022] p-8 text-center text-white">Unable to load this session’s projector view.</main>;
  }
  if (isLoading || !session) {
    return <main className="grid min-h-svh place-items-center bg-[#0a2022] p-8 text-center text-white">Loading projector…</main>;
  }

  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-[#0a2022] px-5 py-10 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 size-[min(90vw,820px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(52,198,165,0.12),transparent_65%)]"
      />
      <div className="relative z-10 w-full max-w-[920px] text-center">
        <div className="mb-12 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4 text-[13px] font-medium text-[#b3d1cd]">
          <span>AttendFlow</span>
          <span className="font-mono">{session.course_code} · {session.course_title}</span>
        </div>
        <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#5cd6b8]">{session.status === "open" ? "Attendance check-in" : "Session not open"}</p>
        <p className="mb-0 mt-6 font-mono text-[clamp(3.2rem,12vw,7.5rem)] font-semibold leading-none tracking-[0.06em] tabular-nums">
          {session.current_code ? `${session.current_code.slice(0, 3)} ${session.current_code.slice(3)}` : "— — —"}
        </p>
        <p className="mb-10 mt-5 text-[15px] text-[#a9c7c4]">
          {session.current_code ? `Present this code before ${new Date(session.ends_at).toLocaleTimeString()}` : "The lecturer must open this session before check-in."}
        </p>
        <div className="grid gap-3.5 sm:grid-cols-3">
          {[
            [String(session.present_count), "Marked present"],
            [String(Math.max(session.registered_count - session.present_count, 0)), "Not checked in"],
            [String(session.registered_count), "Registered"],
          ].map(([count, label]) => (
            <div className="rounded-xl border border-white/10 bg-white/[0.05] px-4 py-5 backdrop-blur-sm" key={label}>
              <p className="m-0 text-4xl font-semibold tabular-nums">{count}</p>
              <p className="mb-0 mt-1.5 text-[13px] text-[#a9c7c4]">{label}</p>
            </div>
          ))}
        </div>
        <p className="mb-0 mt-8 text-[14px] text-[#c1d9d6]">{session.title} · {session.room ?? "Room not specified"}</p>
        <Link
          className="mt-8 inline-flex h-9 items-center rounded-lg border border-white/20 px-4 text-[12px] font-medium text-[#d7ece8] transition hover:bg-white/10"
          href={`/lecturer/sessions/${session.id}`}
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

"use client";

import Link from "next/link";
import { useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  History,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { StatusBadge } from "@/components/workspace-ui";
import {
  useGetStudentAttendanceDashboardQuery,
  useSubmitAttendanceCheckInMutation,
} from "@/store/api/attendance-api";
import { PageHeading, Panel } from "./student-ui";

const CODE_LENGTH = 6;

export function AttendanceFlow({ sessionId }: { sessionId?: string }) {
  const { currentData: dashboard, isLoading, isError } = useGetStudentAttendanceDashboardQuery(
    undefined,
    { pollingInterval: 10_000 },
  );
  const [submitCheckIn, { isLoading: isSubmitting }] = useSubmitAttendanceCheckInMutation();
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [message, setMessage] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const session = dashboard?.live_sessions.find((item) => item.id === sessionId);

  function setDigitAt(index: number, raw: string) {
    const clean = raw.replace(/\D/g, "");
    setMessage("");
    if (!clean) {
      setDigits((previous) => {
        const next = [...previous];
        next[index] = "";
        return next;
      });
      return;
    }

    setDigits((previous) => {
      const next = [...previous];
      clean.slice(0, CODE_LENGTH - index).split("").forEach((character, offset) => {
        next[index + offset] = character;
      });
      return next;
    });
    inputRefs.current[Math.min(index + clean.length, CODE_LENGTH - 1)]?.focus();
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      event.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, CODE_LENGTH);
    if (!pasted) return;
    event.preventDefault();
    setMessage("");
    const next = Array(CODE_LENGTH).fill("");
    pasted.split("").forEach((character, index) => {
      next[index] = character;
    });
    setDigits(next);
    inputRefs.current[Math.min(pasted.length, CODE_LENGTH - 1)]?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!sessionId || !/^\d{6}$/.test(digits.join(""))) {
      setMessage("Enter all six digits shown in the classroom.");
      return;
    }
    try {
      await submitCheckIn({ sessionId, code: digits.join("") }).unwrap();
      setConfirmed(true);
    } catch (error) {
      setMessage(getApiErrorMessage(error, "Check-in failed. Confirm the code and try again."));
    }
  }

  if (!sessionId) {
    return (
      <>
        <PageHeading description="Choose an open class session to check in." eyebrow="Attendance" title="Live check-in" />
        {isError ? (
          <Panel><p className="m-0 text-[13px] text-[#b42334]">Could not load open sessions. Refresh and try again.</p></Panel>
        ) : isLoading ? (
          <p className="m-0 py-12 text-center text-[13px] text-[#78898c]" role="status">Loading open sessions…</p>
        ) : dashboard?.live_sessions.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {dashboard.live_sessions.map((item) => (
              <Panel className="flex items-center justify-between gap-3" key={item.id}>
                <div>
                  <p className="m-0 text-[13px] font-semibold text-[#0f2426]">{item.course_code} · {item.course_title}</p>
                  <p className="mb-0 mt-1 text-[12px] text-[#5a6d70]">{item.title} · closes {new Date(item.ends_at).toLocaleTimeString()}</p>
                </div>
                {item.already_checked_in ? (
                  <StatusBadge tone="success">Recorded</StatusBadge>
                ) : (
                  <Link className="text-[12px] font-semibold text-[#0d7c6e]" href={`/student/attendance?session_id=${item.id}`}>Check in</Link>
                )}
              </Panel>
            ))}
          </div>
        ) : (
          <Panel>
            <h2 className="m-0 text-[15px] font-semibold text-[#0f2426]">No sessions are open</h2>
            <p className="mb-0 mt-1 text-[13px] text-[#5a6d70]">Your registered courses will appear here when a lecturer opens attendance.</p>
          </Panel>
        )}
      </>
    );
  }

  if (isLoading) {
    return <p className="m-0 py-12 text-center text-[13px] text-[#78898c]" role="status">Loading session…</p>;
  }
  if (isError) {
    return <Panel><p className="m-0 text-[13px] text-[#b42334]">Could not load this session. Refresh and try again.</p></Panel>;
  }
  if (!session) {
    return (
      <Panel>
        <h1 className="m-0 text-[17px] font-semibold text-[#0f2426]">This session is not accepting check-ins</h1>
        <p className="mb-4 mt-1 text-[13px] text-[#5a6d70]">It may have closed, or you may not be registered for its course.</p>
        <Link className="text-[13px] font-medium text-[#0d7c6e] hover:underline" href="/student">Back to dashboard</Link>
      </Panel>
    );
  }

  if (confirmed || session.already_checked_in) {
    return (
      <div className="mx-auto max-w-xl">
        <Panel className="border-[#cde8df] bg-[#ecf8f3] text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-white text-[#0d7c6e]">
            <CheckCircle2 aria-hidden="true" size={24} />
          </span>
          <h1 className="mb-0 mt-3 text-[20px] font-semibold text-[#0e6f56]">Attendance recorded</h1>
          <p className="mb-0 mt-1 text-[13px] text-[#3a5054]">{session.course_code} · {session.course_title} · {session.title}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0d7c6e] px-4 text-[12px] font-medium text-white" href="/student/history">
              <History aria-hidden="true" size={14} /> View history
            </Link>
            <Link className="inline-flex h-9 items-center rounded-lg border border-[#b9dad0] bg-white px-4 text-[12px] font-medium text-[#0f2426]" href="/student">
              Dashboard
            </Link>
          </div>
        </Panel>
      </div>
    );
  }

  const code = digits.join("");

  return (
    <div className="mx-auto max-w-[960px]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-[#5a6d70] hover:bg-[#edf1f0] hover:text-[#0f2426]" href="/student">
          <ArrowLeft aria-hidden="true" size={15} /> Dashboard
        </Link>
        <StatusBadge tone="success">Window open</StatusBadge>
      </div>
      <div className="grid overflow-hidden rounded-2xl border border-[#e4e8e7] bg-white shadow-[0_6px_28px_rgba(12,36,38,0.06)] lg:grid-cols-[minmax(280px,0.88fr)_minmax(0,1.25fr)]">
        <aside className="flex flex-col justify-between bg-[#0c2426] p-6 text-white sm:p-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34c6a5]/30 bg-[#34c6a5]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#8ef0d6]">Live check-in</span>
            <p className="mb-0 mt-5 font-mono text-[12px] font-medium text-[#8cbab4]">{session.course_code} · {session.title}</p>
            <h1 className="mb-0 mt-1 text-[22px] font-semibold leading-snug text-white">{session.course_title}</h1>
            <p className="mb-0 mt-1 text-[13px] text-[#a9c7c4]">{session.lecturer_name}</p>
            <div className="mt-6 grid gap-2.5 rounded-xl border border-white/10 bg-white/[0.05] p-3.5 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#a9c7c4]"><Clock3 aria-hidden="true" size={13} /> Closes</span>
                <span className="font-medium text-white">{new Date(session.ends_at).toLocaleTimeString()}</span>
              </div>
              {session.room ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[#a9c7c4]"><MapPin aria-hidden="true" size={13} /> Venue</span>
                  <span className="font-medium text-white">{session.room}</span>
                </div>
              ) : null}
            </div>
          </div>
          <div className="mt-7 border-t border-white/10 pt-5">
            <p className="m-0 text-[12px] leading-relaxed text-[#a9c7c4]">
              Your signed-in student account and official course registration are checked by the server. The rotating code is accepted only during its valid time window.
            </p>
          </div>
        </aside>
        <section className="p-6 sm:p-8">
          <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0d7c6e]">Attendance verification</p>
          <h2 className="mb-0 mt-1 text-[21px] font-semibold tracking-[-0.02em] text-[#0f2426]">Enter the 6-digit class code</h2>
          <p className="mb-6 mt-1 text-[13px] leading-relaxed text-[#5a6d70]">Look at the classroom screen. The code changes every 20 seconds.</p>
          <form className="grid gap-5" onSubmit={handleSubmit}>
            <div>
              <label className="mb-2.5 flex items-center justify-between text-[12px] font-semibold text-[#0f2426]" htmlFor="attendance-code-0">
                <span>Class code</span>
                {code ? (
                  <button className="text-[11px] font-medium text-[#5a6d70] hover:text-[#0d7c6e]" onClick={() => { setDigits(Array(CODE_LENGTH).fill("")); setMessage(""); inputRefs.current[0]?.focus(); }} type="button">Clear</button>
                ) : <span className="font-normal text-[#78898c]">Paste supported</span>}
              </label>
              <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                {digits.map((digit, index) => (
                  <input
                    aria-label={`Digit ${index + 1} of 6`}
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    className={`h-14 w-full rounded-xl border text-center font-mono text-[22px] font-semibold outline-none transition sm:h-16 sm:text-[26px] ${digit ? "border-[#0d7c6e] bg-[#f2faf7] text-[#096559]" : "border-[#d6dedd] bg-[#f8faf9] text-[#0f2426]"} focus:border-[#0d7c6e] focus:bg-white focus:ring-4 focus:ring-[#0d7c6e]/12`}
                    id={`attendance-code-${index}`}
                    inputMode="numeric"
                    key={index}
                    maxLength={CODE_LENGTH}
                    onChange={(event) => setDigitAt(index, event.target.value)}
                    onKeyDown={(event) => handleKeyDown(index, event)}
                    onPaste={handlePaste}
                    placeholder="·"
                    ref={(element) => { inputRefs.current[index] = element; }}
                    value={digit}
                  />
                ))}
              </div>
            </div>
            <button
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0d7c6e] px-5 text-[13px] font-semibold text-white transition hover:bg-[#096559] disabled:cursor-not-allowed disabled:bg-[#e9efee] disabled:text-[#78898c]"
              disabled={code.length !== CODE_LENGTH || isSubmitting}
              type="submit"
            >
              {isSubmitting ? "Verifying…" : "Verify and mark attendance"}
              {!isSubmitting ? <ArrowRight aria-hidden="true" size={15} /> : null}
            </button>
          </form>
          {message ? (
            <p aria-live="polite" className="mt-4 rounded-xl border border-[#f0dfb9] bg-[#fef9ec] px-3.5 py-3 text-[12px] leading-relaxed text-[#82540d]" role="status">{message}</p>
          ) : null}
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#d4e9e3] bg-[#f2faf7] p-3.5">
            <ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0 text-[#0d7c6e]" size={15} />
            <p className="m-0 text-[12px] leading-relaxed text-[#3a5054]">
              Check-in is recorded once per student and session. If a valid check-in is already recorded, submitting again won’t create another.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

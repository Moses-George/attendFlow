"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Lock,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Terminal,
  TrendingUp,
  Users,
} from "lucide-react";
import { attendanceTrend, supportStudents } from "../data/demo-data";
import { AttendanceBarChart, SegmentedMeterBar } from "@/components/workspace-charts";
import { DemoTable, Notice, PageHeading, Panel, StatCard, StatusBadge } from "@/components/workspace-ui";
import { Select } from "@/components/ui/select";

export function EarlyWarningView() {
  return (
    <>
      <PageHeading
        description="CSC 403 · Weekly estimate refreshed 6 Dec 2026"
        eyebrow="Student support"
        title="Early warning"
      />
      <Notice className="mb-4" title="For outreach—not enforcement">
        These estimates never trigger a message, change a grade, or impose a sanction. Review the contributing factors and decide whether to offer support.
      </Notice>
      <div className="mb-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <StatCard icon={<ShieldAlert size={15} />} label="Students above filter" note="Filter: probability ≥ 60%" tone="warning" value="12" />
        <StatCard icon={<TrendingUp size={15} />} label="Course minimum" note="Set by institution policy" value="75%" />
        <StatCard icon={<Send size={15} />} label="Outreach this week" note="Sent by a lecturer" tone="accent" value="4" />
      </div>
      <Panel title="Students who may benefit from support">
        <DemoTable
          headers={["Student", "Current rate", "Probability below min", "Contributing factors", "Action"]}
          rows={supportStudents.map((student) => [
            <span className="flex flex-col" key="student">
              <span className="font-medium text-[#0f2426]">{student.name}</span>
              <span className="font-mono text-[11px] text-[#78898c]">{student.matric}</span>
            </span>,
            <span className="tabular-nums" key="rate">
              <strong className="font-semibold text-[#0f2426]">{student.rate}</strong>{" "}
              <span className="text-[11px] text-[#78898c]">({student.sessions})</span>
            </span>,
            <StatusBadge
              key="prob"
              tone={Number.parseInt(student.probability, 10) >= 75 ? "danger" : "warning"}
            >
              {student.probability}
            </StatusBadge>,
            <span className="text-[12px] text-[#4f6366]" key="factors">{student.factors}</span>,
            <Link
              className="inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-medium text-[#0d7c6e] hover:underline"
              href="/lecturer/early-warning/outreach"
              key={student.matric}
            >
              Draft outreach <ArrowRight aria-hidden="true" size={12} />
            </Link>,
          ])}
        />
        <p className="mb-0 mt-3 text-[11px] text-[#78898c]">Showing 3 records · Demo dataset</p>
      </Panel>
      <p className="mb-0 mt-4 text-[11px] text-[#78898c]">
        Model <span className="font-mono">ew-v0.3</span> · Calibrated on simulated demo trajectories · Uncertainty and limits{" "}
        <ArrowUpRight className="inline" size={12} />
      </p>
    </>
  );
}

export function OutreachView() {
  return (
    <>
      <PageHeading
        action={
          <Link
            className="inline-flex h-9 items-center rounded-lg border border-[#d6dedd] bg-white px-3.5 text-[12px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
            href="/lecturer/early-warning"
          >
            Back to early warning
          </Link>
        }
        description="CSC 403 · Message draft · Nothing is sent automatically"
        eyebrow="Early warning / Amina Bello"
        title="Reach out with care"
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)]">
        <Panel>
          <form className="grid gap-4" onSubmit={(event) => event.preventDefault()}>
            <Field label="To" value="Amina Bello · CSC/2023/0081" />
            <div className="grid gap-1.5 text-[12px] font-semibold text-[#0f2426]">
              <span>Support action</span>
              <Select
                ariaLabel="Support action"
                defaultValue="Offer an office-hours conversation"
                options={[
                  "Offer an office-hours conversation",
                  "Share course support resources",
                ]}
              />
            </div>
            <Field label="Subject" value="Checking in about Computer Networks" />
            <label className="grid gap-1.5 text-[12px] font-semibold text-[#0f2426]">
              Message *
              <textarea
                className="min-h-52 rounded-lg border border-[#d6dedd] bg-white p-3 text-[13px] font-normal leading-relaxed outline-none focus:border-[#0d7c6e]"
                defaultValue={
                  "Hi Amina,\n\nI noticed you’ve missed our last three CSC 403 sessions. I wanted to check in and see if there’s any support that would help you attend.\n\nYou’re welcome to join my office hours on Tuesday, or reply to arrange another time. There’s no need to share personal details here.\n\nBest,\nDr. Chidi Okafor"
                }
              />
            </label>
            <p className="-mt-2 mb-0 text-[11px] text-[#78898c]">
              AI-assisted draft · Edit before sending · No diagnosis or peer data included
            </p>
            <button
              className="inline-flex h-10 cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-[#0d7c6e] text-[13px] font-medium text-white opacity-60"
              disabled
              type="button"
            >
              <Send aria-hidden="true" size={14} />
              Send supportive message · unavailable
            </button>
            <p className="-mt-2 mb-0 text-center text-[11px] text-[#78898c]">
              Messaging is not connected. Nothing will be sent.
            </p>
          </form>
        </Panel>
        <div className="grid content-start gap-4">
          <Panel title="Amina Bello">
            <dl className="m-0 divide-y divide-[#edf1f0] text-[12px]">
              <div className="flex justify-between py-2"><dt className="text-[#5a6d70]">Attendance</dt><dd className="m-0 font-semibold text-[#905c0f] tabular-nums">70%</dd></div>
              <div className="flex justify-between py-2"><dt className="text-[#5a6d70]">Completed</dt><dd className="m-0 font-medium tabular-nums">14 of 20</dd></div>
              <div className="flex justify-between py-2"><dt className="text-[#5a6d70]">Streak</dt><dd className="m-0 font-medium">Missed last 3</dd></div>
              <div className="flex justify-between py-2"><dt className="text-[#5a6d70]">Recovery target</dt><dd className="m-0 font-medium tabular-nums">9 of next 10</dd></div>
            </dl>
            <p className="mb-0 mt-3 border-t border-[#edf1f0] pt-3 font-mono text-[10px] text-[#0d7c6e]">
              Source: get_early_warning_list · CSC 403
            </p>
          </Panel>
          <Notice title="A student’s circumstances are their own">
            Invite a conversation. Avoid assumptions about health, finances, or motivation.
          </Notice>
        </div>
      </div>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <label className="grid gap-1.5 text-[12px] font-semibold text-[#0f2426]">
      {label}
      <input
        className="h-10 rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] font-normal outline-none focus:border-[#0d7c6e]"
        defaultValue={value}
      />
    </label>
  );
}

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  detail?: string;
  sources?: string[];
  time: string;
};

const starterPrompts = [
  "Summarize attendance across all my courses",
  "Who is below the 75% minimum in CSC 403?",
  "Compare the last 4 sessions in CSC 401",
  "Explain what needs my attention in the review queue",
];

const initialMessages: ChatMessage[] = [
  {
    id: "m-1",
    role: "user",
    content: "How is CSC 401 doing, and who might need support?",
    time: "10:04",
  },
  {
    id: "m-2",
    role: "assistant",
    content:
      "CSC 401 has 120 registered students and an average attendance rate of 87% across completed sessions. Twelve students are currently below the 75% minimum.",
    detail:
      "A useful next step is to review the early-warning list, then choose a supportive outreach action for each student. No records have been changed and no messages have been sent.",
    sources: [
      "get_course_summary(offering: CSC401-26)",
      "list_below_threshold(threshold: 75%)",
      "get_early_warning_list(offering: CSC401-26)",
    ],
    time: "10:04",
  },
];

function buildDemoReply(prompt: string): Omit<ChatMessage, "id" | "time"> {
  const lower = prompt.toLowerCase();
  if (lower.includes("review")) {
    return {
      role: "assistant",
      content:
        "You have 4 items in the review queue: 2 verification attempts (Daniel Eze and Maryam Lawal), 1 pattern flag in CSC 401 covering 3 students, and 1 correction request from Tolu Adeyemi.",
      detail:
        "Demo preview only — open Review queue to inspect evidence and record a written reason for any decision.",
      sources: ["list_review_queue(scope: lecturer)"],
    };
  }
  if (lower.includes("csc 403") || lower.includes("below")) {
    return {
      role: "assistant",
      content:
        "In CSC 403 (80% average), 3 demo students appear on the support list: Samuel Ojo (65%, 13/20), Amina Bello (70%, 14/20), and Grace Okon (75%, 15/20).",
      detail:
        "These projections are strictly for supportive outreach and never trigger sanctions or automatic messages.",
      sources: ["get_early_warning_list(offering: CSC403-26)"],
    };
  }
  return {
    role: "assistant",
    content:
      "Across your 3 assigned offerings (348 total registrations), average attendance stands at 84%: CSC 401 is at 87%, CSC 405 at 85%, and CSC 403 at 80%.",
    detail:
      "This is a local preview response using demo figures because the live assistant API endpoint is not connected yet.",
    sources: ["get_course_summary(scope: all_assigned)"],
  };
}

export function AssistantView() {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [question, setQuestion] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  function sendPrompt(rawText: string) {
    const text = rawText.trim();
    if (!text) return;
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const reply = buildDemoReply(text);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", content: text, time: now },
      { id: `a-${Date.now() + 1}`, ...reply, time: now },
    ]);
    setQuestion("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendPrompt(question);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendPrompt(question);
    }
  }

  function copyMessage(id: string, text: string) {
    void navigator.clipboard?.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  }

  function resetChat() {
    setMessages([]);
    setQuestion("");
    textareaRef.current?.focus();
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      {/* Main Chatbot Surface */}
      <section className="flex h-[calc(100svh-140px)] min-h-[560px] flex-col overflow-hidden rounded-2xl border border-[#e4e8e7] bg-white shadow-[0_2px_12px_rgba(12,36,38,0.04)]">
        {/* Chat Header */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#edf1f0] bg-white px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#0c2426] text-[#5cd6b8]">
              <Sparkles aria-hidden="true" size={15} />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="m-0 truncate text-[14px] font-semibold text-[#0f2426]">
                  AttendFlow Assistant
                </h1>
                <StatusBadge dot tone="success">Read-only</StatusBadge>
              </div>
              <p className="m-0 truncate text-[11px] text-[#78898c]">
                Grounded in your permitted course reports · Demo preview
              </p>
            </div>
          </div>
          <button
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#dce3e2] bg-white px-3 text-[12px] font-medium text-[#0f2426] transition hover:bg-[#f2f5f4]"
            onClick={resetChat}
            type="button"
          >
            <Plus aria-hidden="true" size={13} />
            New chat
          </button>
        </header>

        {/* Scrollable Message Thread */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-lg flex-col items-center justify-center text-center">
              <span className="grid size-12 place-items-center rounded-2xl border border-[#d4e9e3] bg-[#ebf6f3] text-[#0d7c6e]">
                <Sparkles aria-hidden="true" size={22} />
              </span>
              <h2 className="mb-0 mt-4 text-[18px] font-semibold tracking-[-0.02em] text-[#0f2426]">
                Ask about your courses
              </h2>
              <p className="mb-6 mt-1.5 text-[13px] leading-relaxed text-[#5a6d70]">
                Get quick summaries, spot attendance trends, or check your review queue using verified read-only reports.
              </p>
              <div className="grid w-full gap-2 sm:grid-cols-2">
                {starterPrompts.map((prompt) => (
                  <button
                    className="rounded-xl border border-[#e4e8e7] bg-[#f8faf9] px-3.5 py-2.5 text-left text-[12px] font-medium text-[#24464a] transition hover:border-[#b9cec9] hover:bg-[#ebf6f3]/60"
                    key={prompt}
                    onClick={() => sendPrompt(prompt)}
                    type="button"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto flex max-w-3xl flex-col gap-5">
              {messages.map((message) =>
                message.role === "user" ? (
                  <div className="flex justify-end" key={message.id}>
                    <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-[#0c2426] px-4 py-3 text-[13px] leading-relaxed text-white shadow-[0_1px_3px_rgba(12,36,38,0.12)]">
                      <p className="m-0">{message.content}</p>
                      <p className="mb-0 mt-1 text-right font-mono text-[10px] text-[#8cbab4]">
                        {message.time}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3" key={message.id}>
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border border-[#d4e9e3] bg-[#ebf6f3] text-[#0d7c6e]">
                      <Sparkles aria-hidden="true" size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="rounded-2xl rounded-tl-sm border border-[#e4e8e7] bg-[#f8faf9] px-4 py-3.5">
                        <p className="m-0 text-[13.5px] leading-relaxed text-[#0f2426]">
                          {message.content}
                        </p>
                        {message.detail ? (
                          <p className="mb-0 mt-2 text-[12.5px] leading-relaxed text-[#5a6d70]">
                            {message.detail}
                          </p>
                        ) : null}

                        {message.sources?.length ? (
                          <div className="mt-3.5 border-t border-[#e4e8e7] pt-3">
                            <p className="m-0 mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#0e6f56]">
                              <CheckCircle2 aria-hidden="true" size={12} />
                              Verified source reports
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {message.sources.map((src) => (
                                <span
                                  className="inline-flex items-center gap-1 rounded-md border border-[#e4e8e7] bg-white px-2 py-0.5 font-mono text-[10px] text-[#4f6366]"
                                  key={src}
                                >
                                  <Terminal aria-hidden="true" size={10} />
                                  {src}
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-1.5 flex items-center gap-3 px-1 text-[11px] text-[#78898c]">
                        <span className="font-mono text-[10px]">{message.time}</span>
                        <button
                          className="inline-flex items-center gap-1 text-[11px] text-[#78898c] transition hover:text-[#0f2426]"
                          onClick={() => copyMessage(message.id, message.content)}
                          type="button"
                        >
                          {copiedId === message.id ? (
                            <>
                              <Check aria-hidden="true" className="text-[#0d7c6e]" size={11} />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy aria-hidden="true" size={11} />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ),
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Modern Chat Composer */}
        <footer className="shrink-0 border-t border-[#edf1f0] bg-white px-4 pb-3.5 pt-3 sm:px-6">
          <form className="mx-auto max-w-3xl" onSubmit={handleSubmit}>
            <div className="flex items-end gap-2 rounded-2xl border border-[#d6dedd] bg-[#f8faf9] p-2 transition focus-within:border-[#0d7c6e] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#0d7c6e]/10">
              <textarea
                aria-label="Message AttendFlow assistant"
                className="max-h-32 min-h-[38px] flex-1 resize-none border-0 bg-transparent px-2.5 py-2 text-[13.5px] leading-relaxed text-[#0f2426] outline-none placeholder:text-[#849598]"
                onChange={(event) => {
                  setQuestion(event.target.value);
                  event.target.style.height = "auto";
                  event.target.style.height = `${Math.min(event.target.scrollHeight, 128)}px`;
                }}
                onKeyDown={handleKeyDown}
                placeholder="Ask about attendance rates, trends, or students needing support…"
                ref={textareaRef}
                rows={1}
                value={question}
              />
              <button
                aria-label="Send message"
                className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#0d7c6e] text-white shadow-[0_1px_2px_rgba(12,36,38,0.14)] transition hover:bg-[#096559] disabled:cursor-not-allowed disabled:bg-[#dfe6e5] disabled:text-[#8c9c9e] disabled:shadow-none"
                disabled={!question.trim()}
                type="submit"
              >
                <ArrowUp aria-hidden="true" size={16} strokeWidth={2.5} />
              </button>
            </div>
            <p className="mb-0 mt-2 text-center text-[11px] text-[#78898c]">
              Demo preview · Responses use sample figures only · Press Enter to send, Shift+Enter for new line
            </p>
          </form>
        </footer>
      </section>

      {/* Right Context Sidebar */}
      <aside className="grid content-start gap-4">
        <Panel title="Suggested prompts">
          <div className="grid gap-1.5">
            {starterPrompts.map((prompt) => (
              <button
                className="flex items-start justify-between gap-2 rounded-lg border border-[#edf1f0] bg-[#f8faf9] px-3 py-2 text-left text-[12px] leading-snug text-[#3a5054] transition hover:border-[#b9cec9] hover:bg-[#ebf6f3]/60 hover:text-[#0f2426]"
                key={prompt}
                onClick={() => sendPrompt(prompt)}
                type="button"
              >
                <span>{prompt}</span>
                <ArrowRight aria-hidden="true" className="mt-0.5 shrink-0 text-[#9aa8aa]" size={12} />
              </button>
            ))}
          </div>
        </Panel>

        <Panel title="Scoped course data">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {["CSC 401", "CSC 403", "CSC 405"].map((code) => (
              <span
                className="rounded-md border border-[#e4e8e7] bg-[#f8faf9] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0f2426]"
                key={code}
              >
                {code}
              </span>
            ))}
          </div>
          <p className="m-0 text-[12px] leading-relaxed text-[#5a6d70]">
            The assistant can read summaries, session reports, flags, and support lists. It cannot edit attendance, send outreach, or act outside your permissions.
          </p>
          <Link
            className="mt-3 flex h-9 items-center justify-center rounded-lg border border-[#d6dedd] bg-white text-[12px] font-medium text-[#0f2426] transition hover:bg-[#f2f5f4]"
            href="/lecturer/review"
          >
            Open review queue
          </Link>
        </Panel>
      </aside>
    </div>
  );
}

export function ReportsView() {
  return (
    <>
      <PageHeading
        action={
          <button
            className="inline-flex h-9 cursor-not-allowed items-center gap-1.5 rounded-lg bg-[#0d7c6e] px-3.5 text-[12px] font-medium text-white opacity-60"
            disabled
            type="button"
          >
            <Download aria-hidden="true" size={14} />
            Export CSV / PDF
          </button>
        }
        description="CSC 401 · Semester 1 · All completed sessions"
        eyebrow="Reporting"
        title="Course attendance reports"
      />

      <div className="mb-4 grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <StatCard icon={<TrendingUp size={15} />} label="Average attendance" note="Completed-session aggregate" tone="accent" value="87%" />
        <StatCard icon={<Users size={15} />} label="At or above min" note="Of 120 registered students" value="108" />
        <StatCard icon={<ShieldAlert size={15} />} label="Below minimum" note="Support follow-up recommended" tone="warning" value="12" />
        <StatCard icon={<Lock size={15} />} label="Finalised sessions" note="Locked, traceable records" value="20" />
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)]">
        <Panel description="Demo data · Percentage attendance · Last 8 sessions" title="Attendance over time">
          <div className="pt-2">
            <AttendanceBarChart
              ariaLabel="Attendance over the last 8 sessions"
              height={200}
              minimum={75}
              startSession={13}
              values={attendanceTrend.slice(-8)}
            />
          </div>
        </Panel>

        <Panel description="Assurance distribution across finalised records" title="How attendance was verified">
          <SegmentedMeterBar
            segments={[
              { label: "Standard · Code & device", value: 68, color: "#0d7c6e" },
              { label: "Enhanced · Evidence checked", value: 24, color: "#58b7a2" },
              { label: "Manual · Lecturer confirmed", value: 6, color: "#d99026" },
              { label: "Deferred / low assurance", value: 2, color: "#cbd5d3" },
            ]}
          />
          <p className="mb-0 mt-4 border-t border-[#edf1f0] pt-3 text-[11px] leading-relaxed text-[#78898c]">
            Assurance describes verification method—not academic eligibility.
          </p>
        </Panel>
      </div>

      <Notice className="mb-4" title="Verified insight">
        Attendance across completed sessions is 87%. Twelve of the 120 registered students are below the 75% minimum. Review the support list before taking action.
      </Notice>

      <Panel title="Below-minimum follow-up">
        <DemoTable
          headers={["Student", "Present / sessions", "Rate", "Last contact", "Action"]}
          rows={[
            [
              <span className="font-medium text-[#0f2426]" key="name">Amina Bello</span>,
              <span className="tabular-nums" key="ps">14 / 20</span>,
              <StatusBadge key="rate" tone="warning">70%</StatusBadge>,
              <span className="text-[12px] text-[#5a6d70]" key="c">No outreach yet</span>,
              <Link className="text-[12px] font-medium text-[#0d7c6e] hover:underline" href="/lecturer/early-warning/outreach" key="amina">
                View support →
              </Link>,
            ],
            [
              <span className="font-medium text-[#0f2426]" key="name">Samuel Ojo</span>,
              <span className="tabular-nums" key="ps">13 / 20</span>,
              <StatusBadge key="rate" tone="danger">65%</StatusBadge>,
              <span className="text-[12px] text-[#5a6d70]" key="c">4 Dec · Office hours offered</span>,
              <Link className="text-[12px] font-medium text-[#0d7c6e] hover:underline" href="/lecturer/early-warning/outreach" key="samuel">
                View support →
              </Link>,
            ],
          ]}
        />
        <p className="mb-0 mt-3 text-[11px] text-[#78898c]">Showing 2 records · Demo dataset</p>
      </Panel>
    </>
  );
}

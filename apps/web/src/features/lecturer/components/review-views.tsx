"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CheckCircle2, ClipboardList, ShieldAlert } from "lucide-react";
import { reviewItems } from "../data/demo-data";
import { DemoTable, Notice, PageHeading, Panel, StatCard, StatusBadge } from "@/components/workspace-ui";
import { Select } from "@/components/ui/select";

export function ReviewQueueView() {
  const [filter, setFilter] = useState("All");
  const filters = [
    { label: `All (${reviewItems.length})`, value: "All" },
    { label: `Verification (${reviewItems.filter((item) => item.type === "Verification").length})`, value: "Verification" },
    { label: `Pattern flags (${reviewItems.filter((item) => item.type === "Pattern flag").length})`, value: "Pattern flag" },
    { label: `Corrections (${reviewItems.filter((item) => item.type === "Correction").length})`, value: "Correction" },
    { label: "CSC 401", value: "Course: CSC 401" },
  ];
  const filteredItems = reviewItems.filter(
    (item) =>
      filter === "All" ||
      item.type === filter ||
      (filter === "Course: CSC 401" && `${item.subject} ${item.reason}`.includes("CSC 401")),
  );

  return (
    <>
      <PageHeading
        description="Review evidence, hear the student, and leave a clear written reason."
        eyebrow="Human review"
        title="Every decision deserves context"
      />
      <div className="mb-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <StatCard
          icon={<ClipboardList size={15} />}
          label="Verification attempts"
          note="No automatic rejection"
          value={String(reviewItems.filter((item) => item.type === "Verification").length)}
        />
        <StatCard
          icon={<ShieldAlert size={15} />}
          label="Pattern flags"
          note="Evidence across sessions"
          tone="warning"
          value={String(reviewItems.filter((item) => item.type === "Pattern flag").length)}
        />
        <StatCard
          icon={<CheckCircle2 size={15} />}
          label="Correction requests"
          note="Records remain unchanged"
          value={String(reviewItems.filter((item) => item.type === "Correction").length)}
        />
      </div>

      <div className="mb-4 inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-[#e4e8e7] bg-[#f2f5f4] p-1">
        {filters.map((item) => (
          <button
            aria-pressed={filter === item.value}
            className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition ${
              filter === item.value
                ? "bg-white text-[#0f2426] shadow-[0_1px_2px_rgba(12,36,38,0.08)]"
                : "text-[#5a6d70] hover:text-[#0f2426]"
            }`}
            key={item.value}
            onClick={() => setFilter(item.value)}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>

      <Panel title="Awaiting your decision">
        <DemoTable
          headers={["Subject", "Type", "Reason", "Received", "Action"]}
          rows={filteredItems.map((item) => [
            <span className="font-medium text-[#0f2426]" key="subject">{item.subject}</span>,
            <StatusBadge
              key="type"
              tone={
                item.type === "Pattern flag"
                  ? "warning"
                  : item.type === "Correction"
                    ? "info"
                    : "neutral"
              }
            >
              {item.type}
            </StatusBadge>,
            <span className="text-[12px] text-[#4f6366]" key="reason">{item.reason}</span>,
            <span className="font-mono text-[11px] text-[#5a6d70] tabular-nums" key="received">{item.received}</span>,
            <Link
              className="inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-medium text-[#0d7c6e] hover:underline"
              href={item.href}
              key={item.href}
            >
              Review <ArrowRight aria-hidden="true" size={12} />
            </Link>,
          ])}
        />
        <p className="mb-0 mt-3 text-[11px] text-[#78898c]">
          Showing {filteredItems.length} records · Demo dataset
        </p>
      </Panel>

      <Notice className="mt-4" title="A flag is a question—not a finding">
        AI cannot mark someone absent, change a locked record, or impose a penalty. Your decision and written reason become part of the audit trail.
      </Notice>
    </>
  );
}

export function AttemptReviewView() {
  const [reviewerNote, setReviewerNote] = useState("");
  const [decision, setDecision] = useState("");

  return (
    <>
      <PageHeading
        action={
          <Link
            className="inline-flex h-9 items-center rounded-lg border border-[#d6dedd] bg-white px-3.5 text-[12px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
            href="/lecturer/review"
          >
            Back to queue
          </Link>
        }
        description="Daniel Eze · CSC/2023/0104 · CSC 401, Lecture 21 · Original arrival 10:03"
        eyebrow="Review / AF-021-104"
        title="Resolve an uncertain verification"
      />
      <Notice className="mb-4" title="A score is not a verdict" tone="amber">
        The camera check was uncertain. Confirm in person, request more information, or record a justified decision. No model has marked this student absent.
      </Notice>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,0.85fr)]">
        <div className="grid content-start gap-4">
          <Panel title="Why this attempt needs a person">
            <div className="mb-4 grid gap-2 rounded-lg border border-[#edf1f0] bg-[#f8faf9] p-3 text-[12px] text-[#4f6366]">
              <p className="m-0">
                <strong className="font-mono text-[11px] text-[#0f2426]">Stage A · risk-v1.3</strong> — Medium band · <span className="font-mono text-[11px] text-[#905c0f]">NEW_DEVICE</span>: Device bound less than 1 day ago
              </p>
              <p className="m-0">
                <strong className="font-mono text-[11px] text-[#0f2426]">Stage B · risk-v1.3</strong> — High band · <span className="font-mono text-[11px] text-[#b42334]">LIVENESS_UNCERTAIN</span>: Camera evidence inconclusive
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                ["0.88", "Face match", "text-[#0d7c6e]"],
                ["0.48", "Liveness", "text-[#905c0f]"],
                ["0.42", "Image quality", "text-[#905c0f]"],
              ].map(([score, label, color]) => (
                <div className="rounded-xl border border-[#e4e8e7] bg-white p-3.5" key={label}>
                  <p className={`m-0 text-[22px] font-semibold leading-none tabular-nums ${color}`}>
                    {score}
                  </p>
                  <p className="mb-0 mt-1.5 text-[11px] text-[#5a6d70]">{label}</p>
                </div>
              ))}
            </div>
            <p className="mb-0 mt-3 text-[11px] text-[#78898c]">
              Demo scores · Not automatic pass/fail decisions. Raw images were deleted after processing.
            </p>
          </Panel>

          <Panel title="Attempt timeline">
            <ol className="m-0 list-none space-y-2.5 p-0 text-[12px] text-[#3a5054]">
              {[
                ["10:03:02", "Code + device accepted"],
                ["10:03:04", "Face evidence uploaded"],
                ["10:03:06", "Uncertain check → Review queue"],
                ["10:06:12", "Student explanation received"],
              ].map(([time, event]) => (
                <li className="flex items-center gap-3" key={time}>
                  <span className="font-mono text-[11px] text-[#78898c] tabular-nums">{time}</span>
                  <span className="size-1.5 rounded-full bg-[#0d7c6e]" />
                  <span>{event}</span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <Panel title="Student’s explanation">
          <blockquote className="m-0 mb-4 rounded-lg border-l-2 border-[#0d7c6e] bg-[#f8faf9] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#3a5054]">
            “The room was dark. I am seated near the front of LT 2.”
          </blockquote>
          <label className="grid gap-1.5 text-[12px] font-semibold text-[#0f2426]">
            Reviewer note *
            <textarea
              className="min-h-24 rounded-lg border border-[#d6dedd] bg-white p-3 text-[13px] font-normal outline-none focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/10"
              onChange={(event) => setReviewerNote(event.target.value)}
              placeholder="Record your in-person check and reasoning…"
              value={reviewerNote}
            />
          </label>
          <div className="mt-3 grid gap-2">
            <button
              className="h-9 rounded-lg bg-[#0d7c6e] text-[12px] font-medium text-white transition hover:bg-[#096559] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!reviewerNote.trim()}
              onClick={() => setDecision("Present · manual review")}
              type="button"
            >
              Confirm present · Manual
            </button>
            <button
              className="h-9 rounded-lg border border-[#d6dedd] bg-white text-[12px] font-medium text-[#0f2426] transition hover:bg-[#f2f5f4] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!reviewerNote.trim()}
              onClick={() => setDecision("More information requested")}
              type="button"
            >
              Request more information
            </button>
            <button
              className="h-9 rounded-lg border border-[#d6dedd] bg-white text-[12px] font-medium text-[#0f2426] transition hover:bg-[#f2f5f4] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!reviewerNote.trim()}
              onClick={() => setDecision("Other decision noted")}
              type="button"
            >
              Record other decision
            </button>
          </div>
          {decision ? (
            <Notice className="mt-3" title="Local review preview">
              {decision} was staged with your reviewer note. No attendance record was changed.
            </Notice>
          ) : (
            <p className="mb-0 mt-3 text-[11px] leading-relaxed text-[#78898c]">
              A reviewer note is required. Decisions remain local to this preview.
            </p>
          )}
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
      <PageHeading
        action={
          <Link
            className="inline-flex h-9 items-center rounded-lg border border-[#d6dedd] bg-white px-3.5 text-[12px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
            href="/lecturer/review"
          >
            Back to review queue
          </Link>
        }
        description="CSC 401 · 3 students · Detector graph-v1.2 · Unreviewed"
        eyebrow="Review / Flag FL-024"
        title="An unusual attendance pattern"
      />
      <Notice className="mb-4" title="Human review required" tone="amber">
        Shared-device evidence corroborates repeated co-marking. This is not proof of wrongdoing. Students must be able to see and contest consequential evidence.
      </Notice>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)]">
        <div className="grid content-start gap-4">
          <Panel title="What the detector observed">
            <p className="m-0 text-[13px] leading-relaxed text-[#4f6366]">
              3 accounts used device <span className="rounded bg-[#f2f5f4] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#0f2426]">DEV-7F2</span> in one session. The same group marked within a short interval in 4 of the last 6 sessions.
            </p>
          </Panel>
          <Panel title="Evidence timeline">
            <DemoTable
              headers={["Session", "Observation", "Source"]}
              rows={[
                ["7 Dec · Lecture 21", "3 accounts · Same bound device", "Online exact count"],
                ["3 Dec · Lecture 20", "Co-mark within 4 seconds", "Pair lift 5.8× · p = 0.004"],
                ["30 Nov · Lecture 19", "Co-mark within 3 seconds", "Pair lift 5.1× · p = 0.007"],
              ]}
            />
            <p className="mb-0 mt-3 text-[11px] text-[#78898c]">Demo evidence · synthetic, not a finding</p>
          </Panel>
          <Panel title="Pair lift across multiple sessions">
            <div className="grid gap-3 text-[12px]">
              {[
                ["Daniel / Chika", "5.8×", 96],
                ["Daniel / Musa", "5.1×", 84],
                ["Chika / Musa", "4.7×", 77],
              ].map(([pair, score, width]) => (
                <div className="grid grid-cols-[110px_1fr_40px] items-center gap-3" key={pair as string}>
                  <span className="font-medium text-[#0f2426]">{pair}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-[#eef2f1]">
                    <span className="block h-full rounded-full bg-[#0d7c6e]" style={{ width: `${width}%` }} />
                  </span>
                  <strong className="text-right font-mono text-[#0d7c6e] tabular-nums">{score}</strong>
                </div>
              ))}
            </div>
            <p className="mb-0 mt-3 text-[11px] text-[#78898c]">
              Baseline = 1× · A pair signal alone creates only a watch note.
            </p>
          </Panel>
        </div>

        <Panel title="Review decision">
          <div className="mb-4 rounded-lg border border-[#edf1f0] bg-[#f8faf9] p-3 text-[12px]">
            <p className="m-0 mb-1 text-[11px] font-medium text-[#78898c]">Subjects</p>
            <p className="m-0 font-semibold text-[#0f2426]">Daniel Eze</p>
            <p className="m-0 font-semibold text-[#0f2426]">Chika Obi</p>
            <p className="m-0 font-semibold text-[#0f2426]">Musa Ibrahim</p>
          </div>
          <label className="grid gap-1.5 text-[12px] font-semibold text-[#0f2426]">
            Review note *
            <textarea
              aria-label="Review note"
              className="min-h-24 w-full rounded-lg border border-[#d6dedd] bg-white p-3 text-[13px] font-normal outline-none focus:border-[#0d7c6e]"
              onChange={(event) => setReviewNote(event.target.value)}
              placeholder="Describe what you checked and why."
              value={reviewNote}
            />
          </label>
          <button
            className="mt-3 h-9 w-full rounded-lg bg-[#0d7c6e] text-[12px] font-medium text-white transition hover:bg-[#096559] disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!reviewNote.trim()}
            onClick={() => setDecision("Pattern confirmed for follow-up")}
            type="button"
          >
            Confirm pattern for follow-up
          </button>
          <button
            className="mt-2 h-9 w-full rounded-lg border border-[#d6dedd] bg-white text-[12px] font-medium text-[#0f2426] transition hover:bg-[#f2f5f4] disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!reviewNote.trim()}
            onClick={() => setDecision("Flag dismissed with reviewer note")}
            type="button"
          >
            Dismiss flag
          </button>
          {decision ? (
            <Notice className="mt-3" title="Local review preview">
              {decision}. No academic action was taken.
            </Notice>
          ) : (
            <p className="mb-0 mt-3 text-[11px] leading-relaxed text-[#78898c]">
              A written reason is required. This preview does not take academic action.
            </p>
          )}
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
      <PageHeading
        action={
          <Link
            className="inline-flex h-9 items-center rounded-lg border border-[#d6dedd] bg-white px-3.5 text-[12px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
            href="/lecturer/review"
          >
            Back to queue
          </Link>
        }
        description="Tolu Adeyemi · CSC/2023/0142 · CSC 403 · Session on 2 Dec 2026"
        eyebrow="Review / COR-032"
        title="Review an attendance correction"
      />
      <Notice className="mb-4" title="This register is finalised">
        Only an approved correction can change this locked record. The original value and your reason remain in the audit trail.
      </Notice>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,0.85fr)]">
        <div className="grid content-start gap-4">
          <Panel>
            <div className="flex flex-wrap items-center gap-3 text-[22px] font-semibold tracking-[-0.02em]">
              <StatusBadge tone="warning">Absent</StatusBadge>
              <ArrowRight aria-hidden="true" className="text-[#0d7c6e]" size={18} />
              <StatusBadge tone="success">Present</StatusBadge>
            </div>
            <p className="mb-0 mt-3 text-[12px] leading-relaxed text-[#5a6d70] tabular-nums">
              Request received 2 Dec, 09:12 · Session window: 09:00–09:10 · No accepted live attempt in the register
            </p>
          </Panel>
          <Panel title="Reason provided">
            <blockquote className="m-0 mb-3 rounded-lg border-l-2 border-[#0d7c6e] bg-[#f8faf9] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#3a5054]">
              “I attended the lecture but my phone lost its connection before my code was submitted.”
            </blockquote>
            <p className="mb-0 text-[12px] text-[#5a6d70]">
              Supporting reference: Seated in the second row, left side. No camera images are retained.
            </p>
          </Panel>
        </div>

        <Panel title="Reviewer decision">
          <div className="grid gap-1.5 text-[12px] font-semibold text-[#0f2426]">
            <span>Decision *</span>
            <Select
              ariaLabel="Decision"
              onValueChange={(nextValue) => {
                setDecision(nextValue);
                setSaved(false);
              }}
              options={["Approve correction", "Reject correction"]}
              value={decision}
            />
          </div>
          <label className="mt-3 grid gap-1.5 text-[12px] font-semibold text-[#0f2426]">
            Mandatory reason *
            <textarea
              className="min-h-24 rounded-lg border border-[#d6dedd] bg-white p-3 text-[13px] font-normal outline-none focus:border-[#0d7c6e]"
              onChange={(event) => {
                setReason(event.target.value);
                setSaved(false);
              }}
              value={reason}
            />
          </label>
          <dl className="my-4 space-y-1.5 rounded-lg border border-[#edf1f0] bg-[#f8faf9] p-3 text-[12px]">
            <div className="flex justify-between"><dt className="text-[#5a6d70]">Resulting status</dt><dd className="m-0 font-semibold text-[#0f2426]">{decision === "Approve correction" ? "Present" : "Absent"}</dd></div>
            <div className="flex justify-between"><dt className="text-[#5a6d70]">Assurance</dt><dd className="m-0 font-medium text-[#0f2426]">Manual</dd></div>
            <div className="flex justify-between"><dt className="text-[#5a6d70]">Reviewer</dt><dd className="m-0 font-medium text-[#0f2426]">Dr. Chidi Okafor</dd></div>
          </dl>
          <button
            className="h-9 w-full rounded-lg bg-[#0d7c6e] text-[12px] font-medium text-white transition hover:bg-[#096559] disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!reason.trim()}
            onClick={() => setSaved(true)}
            type="button"
          >
            Preview decision
          </button>
          {saved ? (
            <Notice className="mt-3" title="Decision staged locally">
              {decision}. No finalised record was changed on the server.
            </Notice>
          ) : (
            <p className="mb-0 mt-3 text-[11px] leading-relaxed text-[#78898c]">
              The finalised record stays unchanged in this preview.
            </p>
          )}
        </Panel>
      </div>
    </>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, CheckCircle2, Circle, ShieldCheck } from "lucide-react";
import { StatusBadge } from "@/components/workspace-ui";
import { Select } from "@/components/ui/select";
import { DemoNotice, PageHeading, Panel } from "./student-ui";

export function CorrectionForm() {
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="max-w-2xl">
      <PageHeading
        description={
          submitted
            ? "This is a local preview only. No request was sent and no attendance record changed."
            : "A lecturer reviews every request. No record changes until it is approved."
        }
        eyebrow="History / New request"
        title={submitted ? "Correction request preview" : "Request a correction"}
      />
      {submitted ? (
        <Panel className="border-[#cde8df] bg-[#ecf8f3]">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-[#0d7c6e]">
              <Check aria-hidden="true" size={18} />
            </span>
            <div>
              <h2 className="m-0 text-[15px] font-semibold text-[#0e6f56]">
                Request preview saved on this page
              </h2>
              <p className="mb-0 mt-1 text-[13px] leading-relaxed text-[#2c524b]">
                Connect the student request API to send this to your lecturer. Your attendance record has not been changed.
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              className="inline-flex h-9 items-center justify-center rounded-lg bg-[#0d7c6e] px-4 text-[13px] font-medium text-white hover:bg-[#096559]"
              href="/student/history/requests"
            >
              View request tracking
            </Link>
            <Link
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#b9dad0] bg-white px-4 text-[13px] font-medium text-[#0f2426] hover:bg-[#f2faf7]"
              href="/student/history"
            >
              Back to history
            </Link>
          </div>
        </Panel>
      ) : (
        <div className="grid gap-4">
          <Panel className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="m-0 font-mono text-[11px] font-semibold text-[#5a6d70]">
                Current record
              </p>
              <h2 className="mb-0 mt-0.5 text-[15px] font-semibold text-[#0f2426]">
                CSC 403 · Computer Networks
              </h2>
              <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70] tabular-nums">
                06 Dec 2026 · 09:00
              </p>
            </div>
            <StatusBadge tone="warning">Absent</StatusBadge>
          </Panel>

          <Panel>
            <form className="grid gap-4" onSubmit={handleSubmit}>
              <div className="grid gap-1.5 text-[12px] font-semibold text-[#0f2426]">
                <label htmlFor="requested-status">Requested status</label>
                <Select
                  defaultValue="Present"
                  id="requested-status"
                  name="requested-status"
                  options={["Present", "Absent"]}
                />
              </div>
              <label className="grid gap-1.5 text-[12px] font-semibold text-[#0f2426]" htmlFor="correction-reason">
                <span>
                  Reason for correction <span className="text-[#b42334]">*</span>
                </span>
                <textarea
                  className="min-h-28 resize-y rounded-lg border border-[#d6dedd] bg-white px-3.5 py-2.5 text-[13px] font-normal leading-relaxed text-[#0f2426] outline-none placeholder:text-[#8c9c9e] focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/10"
                  id="correction-reason"
                  maxLength={1200}
                  name="reason"
                  placeholder="Explain what happened. Avoid including sensitive personal details."
                  required
                />
                <span className="text-[11px] font-normal text-[#78898c]">
                  Be specific. Don’t include medical or other sensitive details.
                </span>
              </label>
              <label className="grid gap-1.5 text-[12px] font-semibold text-[#0f2426]" htmlFor="supporting-reference">
                <span>
                  Supporting reference <span className="font-normal text-[#78898c]">(optional)</span>
                </span>
                <input
                  className="h-10 rounded-lg border border-[#d6dedd] bg-white px-3.5 text-[13px] font-normal text-[#0f2426] outline-none placeholder:text-[#8c9c9e] focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/10"
                  id="supporting-reference"
                  maxLength={200}
                  name="reference"
                  placeholder="e.g. Seat location or lecturer confirmation"
                />
              </label>

              <aside className="flex items-start gap-2.5 rounded-xl border border-[#d4e9e3] bg-[#f2faf7] p-3.5">
                <ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0 text-[#0d7c6e]" size={16} />
                <div>
                  <h2 className="m-0 text-[12px] font-semibold text-[#0e6f56]">A traceable process</h2>
                  <p className="mb-0 mt-0.5 text-[12px] leading-relaxed text-[#3a5054]">
                    Your lecturer can see the decision and reason. Finalised records only change through this workflow.
                  </p>
                </div>
              </aside>

              <DemoNotice>
                Preview form only. Submitting does not contact a lecturer or change an attendance record.
              </DemoNotice>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  className="h-10 flex-1 rounded-lg bg-[#0d7c6e] px-5 text-[13px] font-medium text-white transition hover:bg-[#096559]"
                  type="submit"
                >
                  Preview correction request
                </button>
                <Link
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-[#d6dedd] bg-white px-5 text-[13px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
                  href="/student/history"
                >
                  Cancel
                </Link>
              </div>
            </form>
          </Panel>
        </div>
      )}
    </div>
  );
}

export function RequestTracking() {
  const [noteSent, setNoteSent] = useState(false);

  return (
    <div className="max-w-2xl">
      <PageHeading
        description="You’ll receive an update in your institution inbox."
        eyebrow="Requests / Case-027"
        title="Your request is being reviewed"
      />
      <div className="mb-5">
        <DemoNotice />
      </div>

      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#f0dfb9] bg-[#fef9ec] p-4">
          <div>
            <h2 className="m-0 text-[15px] font-semibold text-[#8c590c]">Awaiting reviewer</h2>
            <p className="mb-0 mt-1 text-[12px] text-[#5a6d70] tabular-nums">
              CSC 401 · Lecture 21 · Submitted 07 Dec, 10:06
            </p>
          </div>
          <StatusBadge tone="warning">Pending</StatusBadge>
        </div>

        <ol className="mb-0 mt-6 grid list-none gap-4 p-0">
          <li className="flex items-start gap-3">
            <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0 text-[#0d7c6e]" size={17} />
            <div>
              <p className="m-0 text-[13px] font-semibold text-[#0f2426]">
                Request received · <span className="font-mono font-medium text-[#5a6d70]">10:06</span>
              </p>
              <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">
                Your explanation was attached to the original attempt.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <Circle aria-hidden="true" className="mt-0.5 shrink-0 text-[#d99026]" size={17} />
            <div>
              <p className="m-0 text-[13px] font-semibold text-[#0f2426]">Lecturer review · Pending</p>
              <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">
                No attendance record has been changed by this request.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <Circle aria-hidden="true" className="mt-0.5 shrink-0 text-[#cbd5d3]" size={17} />
            <div>
              <p className="m-0 text-[13px] font-medium text-[#5a6d70]">Decision &amp; reason · Next</p>
              <p className="mb-0 mt-0.5 text-[12px] text-[#78898c]">
                You can ask for further review under your institution’s process.
              </p>
            </div>
          </li>
        </ol>

        <form
          className="mt-6 grid gap-3 border-t border-[#edf1f0] pt-5"
          onSubmit={(event) => {
            event.preventDefault();
            setNoteSent(true);
          }}
        >
          <label className="grid gap-1.5 text-[12px] font-semibold text-[#0f2426]" htmlFor="request-note">
            Add information
            <input
              className="h-10 rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] font-normal outline-none focus:border-[#0d7c6e]"
              id="request-note"
              maxLength={500}
              placeholder="Share a useful detail for the reviewer…"
              required
            />
          </label>
          <div className="flex flex-wrap gap-2.5">
            <button
              className="h-9 rounded-lg bg-[#0d7c6e] px-4 text-[12px] font-medium text-white hover:bg-[#096559]"
              type="submit"
            >
              Preview note
            </button>
            <Link
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#d6dedd] bg-white px-4 text-[12px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
              href="/student/history"
            >
              Back to attendance history
            </Link>
          </div>
          {noteSent ? (
            <p className="m-0 rounded-lg border border-[#f0dfb9] bg-[#fef9ec] p-2.5 text-[12px] text-[#82540d]" role="status">
              Demo only: the note was not sent to a reviewer.
            </p>
          ) : null}
        </form>
      </Panel>
    </div>
  );
}

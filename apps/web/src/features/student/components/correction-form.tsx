"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, ShieldCheck } from "lucide-react";
import { DemoNotice, PageHeading, Panel } from "./student-ui";

export function CorrectionForm() {
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <>
      <PageHeading
        eyebrow="History / New request"
        title={submitted ? "Correction request preview" : "Request a correction"}
        description={
          submitted
            ? "This is a local preview only. No request was sent and no attendance record changed."
            : "A lecturer reviews every request. No record changes until it is approved."
        }
      />
      {submitted ? (
        <Panel className="max-w-3xl border-[#d0e9e3] bg-[#e5f5f0]">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-[#008577]">
              <Check aria-hidden="true" size={19} />
            </span>
            <div>
              <h2 className="m-0 text-base font-semibold text-[#007f73]">
                Request preview saved on this page
              </h2>
              <p className="mb-0 mt-2 text-sm leading-relaxed">
                Connect the student request API to send this to your lecturer.
                Your attendance record has not been changed.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#008577] px-4 text-sm font-semibold text-white"
              href="/student/history/requests"
            >
              View request tracking
            </Link>
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#cddfdd] bg-white px-4 text-sm font-semibold text-[#007f73]"
              href="/student/history"
            >
              Back to history
            </Link>
          </div>
        </Panel>
      ) : (
        <div className="max-w-3xl">
          <Panel>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#008577]">
              Current record
            </p>
            <h2 className="m-0 text-base font-semibold">CSC 403 · Computer Networks</h2>
            <p className="mb-0 mt-2 text-xs leading-relaxed text-[#59747a]">
              06 Dec 2026 · 09:00
              <br />
              Current status: Absent
            </p>
          </Panel>
          <form className="mt-5 grid gap-4" onSubmit={handleSubmit}>
            <label className="grid gap-2 text-xs font-semibold" htmlFor="requested-status">
              Requested status
              <select
                className="min-h-12 rounded-xl border border-[#d9e5e9] bg-white px-4 text-sm font-normal text-[#59747a] outline-none focus:border-[#008577]"
                id="requested-status"
                name="requested-status"
              >
                <option>Present</option>
                <option>Absent</option>
              </select>
            </label>
            <label className="grid gap-2 text-xs font-semibold" htmlFor="correction-reason">
              Reason for correction <span className="text-[#a23c35]">*</span>
              <textarea
                className="min-h-28 resize-y rounded-xl border border-[#d9e5e9] bg-white px-4 py-3 text-sm font-normal leading-relaxed text-[#173b3d] outline-none placeholder:text-[#82969a] focus:border-[#008577]"
                id="correction-reason"
                maxLength={1200}
                name="reason"
                placeholder="Explain what happened. Avoid including sensitive personal details."
                required
              />
              <span className="font-normal text-[#59747a]">
                Be specific. Don’t include medical or other sensitive details.
              </span>
            </label>
            <label className="grid gap-2 text-xs font-semibold" htmlFor="supporting-reference">
              Supporting reference <span className="font-normal text-[#59747a]">(optional)</span>
              <input
                className="min-h-12 rounded-xl border border-[#d9e5e9] bg-white px-4 text-sm font-normal text-[#173b3d] outline-none placeholder:text-[#82969a] focus:border-[#008577]"
                id="supporting-reference"
                maxLength={200}
                name="reference"
                placeholder="e.g. Seat location or lecturer confirmation"
              />
            </label>
            <aside className="rounded-xl bg-[#e2f3ee] p-4">
              <h2 className="m-0 flex items-center gap-2 text-sm font-semibold text-[#007f73]">
                <ShieldCheck aria-hidden="true" size={17} />
                A traceable process
              </h2>
              <p className="mb-0 mt-2 text-xs leading-relaxed text-[#36565b]">
                Your lecturer can see the decision and reason. Finalised records
                only change through this workflow.
              </p>
            </aside>
            <DemoNotice>
              Preview form only. Submitting does not contact a lecturer or change
              an attendance record.
            </DemoNotice>
            <button
              className="min-h-12 rounded-xl bg-[#008577] px-5 text-sm font-semibold text-white hover:bg-[#006f65] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73]"
              type="submit"
            >
              Preview correction request
            </button>
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#d9e5e9] bg-white px-4 text-sm font-semibold text-[#173b3d]"
              href="/student/history"
            >
              Cancel
            </Link>
          </form>
        </div>
      )}
    </>
  );
}

export function RequestTracking() {
  const [noteSent, setNoteSent] = useState(false);
  return (
    <>
      <PageHeading
        eyebrow="Requests / Case-027"
        title="Your request is being reviewed"
        description="You’ll receive an update in your institution inbox."
      />
      <DemoNotice />
      <Panel className="mt-5 max-w-3xl">
        <div className="rounded-xl bg-[#fff4df] p-4">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#895b1e]">
            Status
          </p>
          <h2 className="m-0 text-lg font-bold text-[#895b1e]">Awaiting reviewer</h2>
          <p className="mb-0 mt-2 text-sm text-[#59747a]">
            CSC 401 · Lecture 21
            <br />
            Contest submitted 07 Dec, 10:06
          </p>
        </div>
        <ol className="mb-0 mt-5 grid list-none gap-5 p-0">
          <li>
            <p className="m-0 text-sm font-semibold">✓ Request received · 10:06</p>
            <p className="mb-0 mt-1 text-xs text-[#59747a]">
              Your explanation was attached to the original attempt.
            </p>
          </li>
          <li>
            <p className="m-0 text-sm font-semibold text-[#59747a]">○ Lecturer review · Pending</p>
            <p className="mb-0 mt-1 text-xs text-[#59747a]">
              No attendance record has been changed by this request.
            </p>
          </li>
          <li>
            <p className="m-0 text-sm font-semibold text-[#59747a]">○ Decision &amp; reason · Next</p>
            <p className="mb-0 mt-1 text-xs text-[#59747a]">
              You can ask for further review under your institution’s process.
            </p>
          </li>
        </ol>
        <form
          className="mt-6 grid gap-3 border-t border-[#e8eff0] pt-5"
          onSubmit={(event) => {
            event.preventDefault();
            setNoteSent(true);
          }}
        >
          <label className="grid gap-2 text-xs font-semibold" htmlFor="request-note">
            Add information
            <input
              className="min-h-11 rounded-xl border border-[#d9e5e9] px-3 text-sm font-normal outline-none focus:border-[#008577]"
              id="request-note"
              maxLength={500}
              placeholder="Share a useful detail for the reviewer…"
              required
            />
          </label>
          <button
            className="min-h-11 rounded-xl bg-[#008577] px-4 text-sm font-semibold text-white"
            type="submit"
          >
            Preview note
          </button>
          {noteSent ? (
            <p className="m-0 rounded-xl bg-[#fff7e8] p-3 text-xs leading-relaxed text-[#77541c]" role="status">
              Demo only: the note was not sent to a reviewer.
            </p>
          ) : null}
        </form>
        <Link
          className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#d9e5e9] text-sm font-semibold text-[#173b3d]"
          href="/student/history"
        >
          Back to attendance history
        </Link>
      </Panel>
    </>
  );
}

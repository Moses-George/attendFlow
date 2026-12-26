"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Clock3, ShieldCheck } from "lucide-react";
import { demoCourses, demoLiveClass } from "../data/demo-data";
import { DemoNotice, PageHeading, Panel, PrimaryLink } from "./student-ui";

export function AttendanceFlow({ courseSlug }: { courseSlug?: string }) {
  const course =
    demoCourses.find((item) => item.slug === courseSlug) ?? demoCourses[0];
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [cameraStep, setCameraStep] = useState(false);

  function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setMessage("Enter all six digits from the classroom screen.");
      return;
    }
    setMessage(
      "Demo only: code validation is not connected. Your attendance was not submitted and no record was changed.",
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        className="mb-6 inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-[#59747a] hover:text-[#007f73]"
        href={`/student/courses/${course.slug}`}
      >
        <ArrowLeft aria-hidden="true" size={17} />
        Back to {course.code}
      </Link>
      <div className="mb-6 grid grid-cols-3 gap-2" aria-label="Attendance steps">
        {["1 Code", "2 Check", "3 Result"].map((step, index) => (
          <div className="text-[11px]" key={step}>
            <span
              className={`mb-1 block h-1 rounded-full ${
                index === 0 ? "bg-[#008577]" : "bg-[#dce7e9]"
              }`}
            />
            <span className={index === 0 ? "font-bold text-[#008577]" : "text-[#607b80]"}>
              {step}
            </span>
          </div>
        ))}
      </div>

      <PageHeading
        eyebrow="Lecture 21 / Live demo"
        title={cameraStep ? "Optional camera check" : "Enter the class code"}
        description={
          cameraStep
            ? "This preview shows the optional route. Camera verification is not connected and no camera will be opened."
            : "Look for the six-digit code on the classroom screen."
        }
      />
      <div className="mb-5 rounded-2xl bg-[#103538] p-4 text-white sm:p-5">
        <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#b9f1dc]">
          <span className="size-2 rounded-full bg-[#a8f3d8]" />
          Attendance open · {demoLiveClass.closesIn} left in demo
        </p>
        <p className="m-0 text-sm font-semibold">
          {course.code} · {course.title}
        </p>
        <p className="mb-0 mt-1 text-xs text-[#c1d9d8]">{demoLiveClass.lecture}</p>
      </div>

      {cameraStep ? (
        <Panel className="mb-5 border-0 bg-[linear-gradient(135deg,#103538,#135e58)] text-center text-white">
          <div className="mx-auto grid aspect-[1.2] max-h-[310px] place-items-center">
            <div className="grid size-52 place-items-center rounded-full border-2 border-dashed border-[#a8f3d8]/60 text-sm text-[#d2e9e3]">
              Camera preview unavailable in demo
            </div>
          </div>
          <p className="mb-0 text-xs text-[#d2e9e3]">
            No images or biometric templates are captured or sent.
          </p>
        </Panel>
      ) : (
        <form className="grid gap-4" onSubmit={submitCode}>
          <label className="grid gap-3 text-sm font-semibold" htmlFor="class-code">
            Six-digit class code
            <input
              autoComplete="one-time-code"
              className="min-h-[64px] w-full rounded-xl border border-[#d9e5e9] bg-white px-4 text-center font-mono text-2xl font-bold tracking-[0.7em] text-[#173b3d] outline-none placeholder:text-[#a9b9bc] focus:border-[#008577] focus:ring-2 focus:ring-[#008577]/15 sm:text-3xl"
              id="class-code"
              inputMode="numeric"
              maxLength={6}
              name="code"
              onChange={(event) => {
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                setMessage("");
              }}
              pattern="[0-9]{6}"
              placeholder="— — — — — —"
              value={code}
            />
          </label>
          <p className="-mt-1 mb-0 text-xs leading-relaxed text-[#59747a]">
            The code refreshes during class. You can type or paste all six digits.
          </p>
          <button
            className="min-h-12 rounded-xl bg-[#008577] px-5 text-sm font-semibold text-white transition hover:bg-[#006f65] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73] disabled:cursor-not-allowed disabled:bg-[#dfe8e9] disabled:text-[#59747a]"
            disabled={code.length !== 6}
            type="submit"
          >
            Submit code
          </button>
        </form>
      )}

      {message ? (
        <p
          aria-live="polite"
          className="mt-4 rounded-xl border border-[#ead8ad] bg-[#fff7e8] px-4 py-3 text-sm leading-relaxed text-[#77541c]"
          role="status"
        >
          {message}
        </p>
      ) : null}

      <div className="mt-5 flex items-start gap-3 rounded-xl bg-[#e2f3ee] p-4">
        <ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0 text-[#008577]" size={18} />
        <p className="m-0 text-xs leading-relaxed text-[#36565b]">
          Attendance can only be recorded after the service verifies the code,
          your linked device, and any required check.
        </p>
      </div>

      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <button
          className="min-h-12 rounded-xl border border-[#d9e5e9] bg-white px-4 text-sm font-semibold text-[#007f73] hover:border-[#008577]"
          onClick={() => {
            setCameraStep((current) => !current);
            setMessage("");
          }}
          type="button"
        >
          {cameraStep ? "Back to class code" : "Continue without camera"}
        </button>
        <Link
          className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#d9e5e9] bg-white px-4 text-sm font-semibold text-[#007f73] hover:border-[#008577]"
          href="/student/history"
        >
          View attendance history
        </Link>
      </div>
      <div className="mt-5">
        <DemoNotice />
      </div>
      <p className="mt-5 flex items-center gap-2 text-xs text-[#59747a]">
        {cameraStep ? <ShieldCheck aria-hidden="true" size={15} /> : <Clock3 aria-hidden="true" size={15} />}
        {cameraStep
          ? "Camera access is never required in this demo."
          : "Use your linked phone for a real check-in when attendance is connected."}
      </p>
      <div className="mt-4">
        <PrimaryLink href="/student">
          Return to dashboard
        </PrimaryLink>
      </div>
    </div>
  );
}
